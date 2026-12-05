/* GIF 인코더 (외부 라이브러리 없음)
   - 팔레트: 여러 장면에서 뽑은 색으로 미디언컷 256색 (모든 장면이 같은 팔레트 사용)
   - 디더링(선택): 4x4 규칙 무늬로 그라데이션 줄무늬를 줄임
   - 압축: GIF 표준 LZW */
(function () {
  const GM = window.GM;

  /* ---------- 팔레트 ---------- */
  function sample(data, step, out) { // RGBA 픽셀에서 step 간격으로 색을 모음
    for (let i = 0; i < data.length; i += 4 * step) out.push((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
  }

  function medianCut(colors, max) {
    const ch = (c, k) => (c >> (16 - k * 8)) & 255;
    const range = (arr) => {
      const lo = [255, 255, 255], hi = [0, 0, 0];
      for (const c of arr) for (let k = 0; k < 3; k++) { const v = ch(c, k); if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
      const r = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], k = r.indexOf(Math.max(...r));
      return { k, size: r[k] };
    };
    let boxes = [{ arr: colors, ...range(colors) }];
    while (boxes.length < max) {
      let bi = -1, best = 0;
      boxes.forEach((b, i) => { const score = b.size * Math.sqrt(b.arr.length); if (b.arr.length > 1 && score > best) { best = score; bi = i; } });
      if (bi < 0) break;
      const b = boxes[bi];
      b.arr.sort((x, y) => ch(x, b.k) - ch(y, b.k));
      const mid = b.arr.length >> 1, A = b.arr.slice(0, mid), B = b.arr.slice(mid);
      boxes.splice(bi, 1, { arr: A, ...range(A) }, { arr: B, ...range(B) });
    }
    const pal = boxes.map((b) => {
      let r = 0, g = 0, bl = 0;
      for (const c of b.arr) { r += (c >> 16) & 255; g += (c >> 8) & 255; bl += c & 255; }
      const n = Math.max(1, b.arr.length);
      return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)];
    });
    while (pal.length < 256) pal.push([0, 0, 0]);
    return pal;
  }

  /* ---------- 색 → 팔레트 번호 (5비트 단위로 결과를 기억해서 빠르게) ---------- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function makeMapper(pal) {
    const memo = new Int16Array(32768).fill(-1);
    function nearest(key) {
      const r = ((key >> 10) << 3) + 4, g = (((key >> 5) & 31) << 3) + 4, b = ((key & 31) << 3) + 4;
      let bi = 0, bd = 1e9;
      for (let i = 0; i < 256; i++) {
        const p = pal[i], dr = p[0] - r, dg = p[1] - g, db = p[2] - b, d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
        if (d < bd) { bd = d; bi = i; }
      }
      return bi;
    }
    return function map(data, w, h, dither) {
      const out = new Uint8Array(w * h);
      for (let y = 0, i = 0, p = 0; y < h; y++) {
        for (let x = 0; x < w; x++, i += 4, p++) {
          const o = dither ? (BAYER[((y & 3) << 2) | (x & 3)] - 7.5) : 0; // -7.5 ~ +7.5 (한 칸 = 8)
          const r = Math.min(255, Math.max(0, data[i] + o)), g = Math.min(255, Math.max(0, data[i + 1] + o)), b = Math.min(255, Math.max(0, data[i + 2] + o));
          const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
          let v = memo[key];
          if (v < 0) { v = nearest(key); memo[key] = v; }
          out[p] = v;
        }
      }
      return out;
    };
  }

  /* ---------- 바이트 버퍼 ---------- */
  function Bytes() {
    let buf = new Uint8Array(1 << 20), n = 0;
    const need = (k) => { if (n + k > buf.length) { const nb = new Uint8Array(Math.max(buf.length * 2, n + k)); nb.set(buf); buf = nb; } };
    return {
      byte(v) { need(1); buf[n++] = v; },
      bytes(a) { need(a.length); buf.set(a, n); n += a.length; },
      u16(v) { need(2); buf[n++] = v & 255; buf[n++] = (v >> 8) & 255; },
      str(s) { for (let i = 0; i < s.length; i++) this.byte(s.charCodeAt(i)); },
      get size() { return n; },
      result() { return buf.slice(0, n); },
    };
  }

  /* ---------- LZW (최소 코드 크기 8) ---------- */
  function lzw(idx, out) {
    const CLEAR = 256, EOI = 257;
    let size = 9, next = 258, cur = 0, bits = 0, dict = new Map();
    const block = new Uint8Array(255); let bl = 0;
    const flushByte = (v) => { block[bl++] = v; if (bl === 255) { out.byte(255); out.bytes(block); bl = 0; } };
    const emit = (code) => { cur |= code << bits; bits += size; while (bits >= 8) { flushByte(cur & 255); cur >>= 8; bits -= 8; } };
    out.byte(8);
    emit(CLEAR);
    let prefix = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], key = (prefix << 8) | k, code = dict.get(key);
      if (code !== undefined) { prefix = code; continue; }
      emit(prefix);
      if (next === 4096) { emit(CLEAR); dict = new Map(); size = 9; next = 258; }
      else { if (next >= (1 << size)) size++; dict.set(key, next++); }
      prefix = k;
    }
    emit(prefix); emit(EOI);
    if (bits > 0) flushByte(cur & 255);
    if (bl) { out.byte(bl); out.bytes(block.subarray(0, bl)); }
    out.byte(0); // 블록 끝
  }

  /* ---------- GIF 파일 ---------- */
  function Encoder(w, h, pal, loop) {
    const out = Bytes();
    out.str('GIF89a'); out.u16(w); out.u16(h);
    out.byte(0xf7); out.byte(0); out.byte(0); // 전역 팔레트 256색
    pal.forEach((c) => { out.byte(c[0]); out.byte(c[1]); out.byte(c[2]); });
    if (loop) { out.byte(0x21); out.byte(0xff); out.byte(11); out.str('NETSCAPE2.0'); out.byte(3); out.byte(1); out.u16(0); out.byte(0); } // 무한 반복
    return {
      frame(idx, delayCs) {
        out.byte(0x21); out.byte(0xf9); out.byte(4); out.byte(0x04); out.u16(Math.max(2, Math.round(delayCs))); out.byte(0); out.byte(0);
        out.byte(0x2c); out.u16(0); out.u16(0); out.u16(w); out.u16(h); out.byte(0);
        lzw(idx, out);
      },
      get size() { return out.size; },
      finish() { out.byte(0x3b); return new Blob([out.result()], { type: 'image/gif' }); },
    };
  }

  GM.GifEncoder = { sample, medianCut, makeMapper, Encoder };
})();
