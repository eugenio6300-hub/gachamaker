/* 타이포그래피 렌더링: 다중 줄, 자간, 기울기, 그라데이션, 이중 외곽선, 그림자, 글자 배경(형광펜) */
(function () {
  const GM = window.GM;

  function setFont(ctx, l) {
    const f = l.font;
    ctx.font = `${f.weight} ${f.size}px "${f.family}", sans-serif`;
    ctx.textBaseline = 'middle';
  }

  function lineWidth(ctx, line, letter) {
    if (!letter) return ctx.measureText(line).width;
    const chars = [...line];
    return chars.reduce((s, c) => s + ctx.measureText(c).width, 0) + letter * Math.max(0, chars.length - 1);
  }

  function layout(ctx, l) {
    setFont(ctx, l);
    const lines = String(l.text || '').split('\n');
    const lh = l.font.size * l.font.lineH;
    const widths = lines.map((ln) => lineWidth(ctx, ln, l.font.letter));
    const pad = Math.max(l.stroke1.on ? l.stroke1.w : 0, l.stroke2.on ? l.stroke2.w : 0);
    const L = { lines, lh, widths, w: Math.max(40, ...widths) + pad, h: Math.max(lh, lines.length * lh) + pad,
      bw: Math.max(0, ...widths), bh: lines.length * lh };
    if (l.bg && l.bg.on) { const b = bgRects(L, l).bound; L.w = Math.max(L.w, b.w); L.h = Math.max(L.h, b.h); }
    return L;
  }

  /* 글자 배경 사각형들: 'line' 줄마다 / 'all' 전체를 하나로. 글자 높이 = 크기 x 1.1 */
  function bgRects(L, l) {
    const g = l.bg, gh = l.font.size * 1.1, rows = [];
    L.lines.forEach((ln, i) => {
      if (g.mode === 'line' && !ln.trim()) return;
      const cy = -L.bh / 2 + (i + 0.5) * L.lh;
      rows.push({ x: -L.widths[i] / 2 - g.px, y: cy - gh / 2 - g.py, w: L.widths[i] + g.px * 2, h: gh + g.py * 2 });
    });
    const top = -L.bh / 2 + L.lh / 2 - gh / 2 - g.py, hAll = (L.lines.length - 1) * L.lh + gh + g.py * 2;
    const all = { x: -L.bw / 2 - g.px, y: top, w: L.bw + g.px * 2, h: hAll };
    return { rects: g.mode === 'all' ? [all] : rows, bound: { w: all.w, h: Math.max(all.h, L.bh) } };
  }

  function drawBg(ctx, L, l) {
    const g = l.bg;
    ctx.save();
    ctx.globalAlpha *= 1 - GM.clamp(g.t, 0, 100) / 100; // 투명도(%) 0 = 불투명
    ctx.fillStyle = g.c;
    bgRects(L, l).rects.forEach((r) => { ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, Math.min(g.r, r.h / 2)); ctx.fill(); });
    ctx.restore();
  }

  function drawLines(ctx, L, l, kind) {
    if (l._reveal != null) return drawTyped(ctx, L, l, kind);
    L.lines.forEach((ln, i) => {
      const y = -L.bh / 2 + (i + 0.5) * L.lh;
      const fn = kind === 'fill' ? 'fillText' : 'strokeText';
      if (!l.font.letter) { ctx.textAlign = 'center'; ctx[fn](ln, 0, y); return; }
      ctx.textAlign = 'left';
      let x = -L.widths[i] / 2;
      for (const ch of ln) { ctx[fn](ch, x, y); x += ctx.measureText(ch).width + l.font.letter; }
    });
  }

  /* 타이핑 연출: 전체 문장 위치는 그대로 두고 앞에서부터 l._reveal 글자만 그림. l._cursor면 끝에 '_' */
  function drawTyped(ctx, L, l, kind) {
    const fn = kind === 'fill' ? 'fillText' : 'strokeText';
    let left = l._reveal, cx = null, cy = 0;
    ctx.textAlign = 'left';
    L.lines.forEach((ln, i) => {
      const y = -L.bh / 2 + (i + 0.5) * L.lh;
      let x = -L.widths[i] / 2;
      if (left <= 0 && cx === null) { cx = x; cy = y; }
      for (const ch of ln) {
        if (left <= 0) break;
        ctx[fn](ch, x, y); x += ctx.measureText(ch).width + (l.font.letter || 0); left--;
        cx = x; cy = y;
      }
    });
    if (l._cursor && cx !== null) ctx[fn]('_', cx + 2, cy);
  }

  function measure(ctx, l) { const L = layout(ctx, l); return { w: L.w, h: L.h }; }

  /* 원점(0,0)을 중심으로 그림. 위치/회전/배율은 호출 쪽 변환에 맡김 */
  function draw(ctx, l) {
    const L = layout(ctx, l);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    if (l.font.skew) ctx.transform(1, 0, -Math.tan((l.font.skew * Math.PI) / 180), 1, 0, 0);
    if (l.bg && l.bg.on) drawBg(ctx, L, l); // 배경이 먼저, 글자가 그 위에

    const passes = [];
    if (l.stroke2.on) passes.push({ k: 'stroke', w: l.stroke2.w, c: l.stroke2.c });
    if (l.stroke1.on) passes.push({ k: 'stroke', w: l.stroke1.w, c: l.stroke1.c });
    passes.push({ k: 'fill' });

    passes.forEach((p, i) => {
      ctx.save();
      if (i === 0 && l.shadow.on) { // 그림자는 가장 바깥 패스에만 적용
        ctx.shadowColor = GM.hexA(l.shadow.c, l.shadow.a);
        ctx.shadowBlur = l.shadow.blur;
        ctx.shadowOffsetX = l.shadow.x; ctx.shadowOffsetY = l.shadow.y;
      }
      if (p.k === 'stroke') { ctx.strokeStyle = p.c; ctx.lineWidth = p.w; }
      else if (l.fill.mode === 'gradient') {
        const g = ctx.createLinearGradient(0, -L.bh / 2, 0, L.bh / 2);
        g.addColorStop(0, l.fill.c1); g.addColorStop(1, l.fill.c2);
        ctx.fillStyle = g;
      } else ctx.fillStyle = l.fill.c1;
      drawLines(ctx, L, l, p.k);
      ctx.restore();
    });
    ctx.restore();
    return { w: L.w, h: L.h };
  }

  /* 글자 배경 기본값: 꺼짐, 노란 형광펜, 투명도 0%(불투명), 여백, 모서리, 줄마다 */
  const defaultBg = () => ({ on: false, c: '#ffe14d', t: 0, px: 18, py: 4, r: 6, mode: 'line' });

  GM.Typo = { draw, measure, defaultBg };
})();
