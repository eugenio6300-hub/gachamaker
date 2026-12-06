/* 배경 효과: 질감 오버레이 + 블러 프레임(가장자리 흐림) + 원형 그라데이션(가장자리 색)
   - 흐림은 ctx.filter 대신 "작게 줄였다 키우기" 방식 → 아이폰 사파리 등 모든 브라우저에서 동작
   - 결과는 설정이 바뀔 때만 다시 만들고(캐시) 평소엔 그대로 그림 */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const D = GM.TextureData;
  const texImgs = {};

  const BLENDS = [['multiply', '곱하기 (어둡게 스며듦)'], ['screen', '스크린 (밝게)'], ['overlay', '오버레이'], ['soft-light', '소프트 라이트'], ['source-over', '일반']];

  /* 질감 이미지: 내장 key 또는 'asset:id' (내가 올린 질감) */
  function texImage(key) {
    if (!key || key === 'none') return null;
    if (key.startsWith('asset:')) return GM.Assets.getImage(key);
    const t = D.find((x) => x.key === key);
    if (!t) return null;
    if (!texImgs[key]) { const i = new Image(); i.onload = () => GM.emit('render'); i.src = t.src; texImgs[key] = i; }
    const i = texImgs[key];
    return i.complete && i.naturalWidth ? i : null;
  }
  const texUrl = (key) => (key.startsWith('asset:') ? GM.Assets.getUrl(key) : (D.find((x) => x.key === key) || {}).src);

  /* ---------- 흐림 (모든 브라우저) ---------- */
  function blurred(src, radius) {
    const W = src.width, H = src.height;
    if (radius < 1) return src;
    const f = Math.min(64, Math.max(1.5, radius / 2.5)); // 줄일 배율
    let cur = src, w = W, h = H;
    const steps = [];
    while (w / 2 >= W / f && w > 8) { w = Math.round(w / 2); h = Math.round(h / 2); steps.push([w, h]); }
    steps.push([Math.max(2, Math.round(W / f)), Math.max(2, Math.round(H / f))]);
    for (const [sw, sh] of steps) { const c = cv(sw, sh); c.getContext('2d').drawImage(cur, 0, 0, sw, sh); cur = c; }
    for (let i = steps.length - 2; i >= 0; i--) { const [sw, sh] = steps[i], c = cv(sw, sh); c.getContext('2d').drawImage(cur, 0, 0, sw, sh); cur = c; } // 단계적으로 키워 부드럽게
    const out = cv(W, H), o = out.getContext('2d');
    o.imageSmoothingQuality = 'high'; o.drawImage(cur, 0, 0, W, H);
    return out;
  }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ---------- 질감 ---------- */
  function drawTexture(ctx, tx, W, H) {
    const img = texImage(tx && tx.key);
    if (!img || !(tx.amount > 0)) return;
    ctx.save();
    ctx.globalCompositeOperation = tx.blend || 'source-over';
    ctx.globalAlpha = GM.clamp(tx.amount / 100, 0, 1);
    const k = Math.max(W / img.naturalWidth, H / img.naturalHeight) * (tx.scale || 1);
    const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
    ctx.restore();
  }

  /* 원형 영역: 중심(cx,cy 0~1), 선명한 반지름 size%, 부드러움 soft% (화면 대각선 절반 기준) */
  function rings(fr, W, H) {
    const R = Math.hypot(W, H) / 2, x = W * (fr.cx ?? 0.5), y = H * (fr.cy ?? 0.5);
    const r0 = R * GM.clamp(fr.size ?? 45, 0, 100) / 100, r1 = r0 + Math.max(1, R * GM.clamp(fr.soft ?? 35, 0, 100) / 100);
    return { x, y, r0, r1 };
  }

  /* ---------- 배경 합성 (일러 + 질감 + 블러 프레임) : 캐시 ---------- */
  const cache = new Map();
  function composite(l, W, H, drawBase) {
    const fr = l.frame || {}, tx = l.tex || {};
    const art = GM.Assets.getImage(l.art), ti = texImage(tx.key);
    const key = JSON.stringify([W, H, l.art, !!art, l.bfit, l.artScale, l.artX, l.artY, l.dim, l.blur, l.bgFill, tx, !!ti, fr.blurOn && [fr.blur, fr.size, fr.soft, fr.cx, fr.cy]]);
    const hit = cache.get(l.id);
    if (hit && hit.key === key) return hit.canvas;
    const c = cv(W, H), x = c.getContext('2d');
    drawBase(x);                 // 일러(또는 배경 색)
    drawTexture(x, tx, W, H);    // 질감
    if (fr.blurOn && fr.blur > 0) { // 가장자리 흐림: 흐린 사본을 바깥쪽만 보이게 덮음
      const b = blurred(c, fr.blur), m = cv(W, H), mx = m.getContext('2d'), g = rings(fr, W, H);
      mx.drawImage(b, 0, 0);
      const grad = mx.createRadialGradient(g.x, g.y, g.r0, g.x, g.y, g.r1);
      grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,1)');
      mx.globalCompositeOperation = 'destination-in'; mx.fillStyle = grad; mx.fillRect(0, 0, W, H);
      x.drawImage(m, 0, 0);
    }
    cache.set(l.id, { key, canvas: c });
    return c;
  }

  /* 원형 그라데이션: 가장자리로 갈수록 색이 진해짐 (레이어 위에 바로 그림) */
  function vignette(ctx, l, x0, y0, W, H) {
    const fr = l.frame;
    if (!fr || !fr.colorOn || !(fr.strength > 0)) return;
    const g = rings(fr, W, H), grad = ctx.createRadialGradient(x0 + g.x, y0 + g.y, g.r0, x0 + g.x, y0 + g.y, g.r1);
    grad.addColorStop(0, GM.hexA(fr.color || '#000000', 0));
    grad.addColorStop(1, GM.hexA(fr.color || '#000000', GM.clamp(fr.strength / 100, 0, 1)));
    ctx.save(); ctx.fillStyle = grad; ctx.fillRect(x0, y0, W, H); ctx.restore();
  }

  const needsComposite = (l) => (l.tex && l.tex.key && l.tex.key !== 'none') || (l.frame && l.frame.blurOn) || l.blur > 0;

  /* 기본값 */
  const defaultTex = () => ({ key: 'none', blend: 'multiply', amount: 60, scale: 1 });
  const defaultFrame = () => ({ blurOn: false, blur: 18, colorOn: false, color: '#000000', strength: 55, size: 40, soft: 40, cx: 0.5, cy: 0.5 });

  function setTexture(l, key) { // 내장 질감이면 그 질감에 어울리는 합성 방식·진하기로
    l.tex = Object.assign(defaultTex(), l.tex, { key });
    const t = D.find((x) => x.key === key);
    if (t) { l.tex.blend = t.blend; l.tex.amount = t.amount; }
    GM.emit('structure'); GM.emit('render');
  }

  GM.BgFx = { TEXTURES: D, BLENDS, texImage, texUrl, blurred, composite, vignette, needsComposite, defaultTex, defaultFrame, setTexture };
})();
