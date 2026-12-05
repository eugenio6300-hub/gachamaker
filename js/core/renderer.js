/* 렌더러: 배경 + 레이어 + (편집용) 가이드. 내보내기 때는 guides:false */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const bounds = new Map(); // layerId -> {w,h} (로컬 좌표계 크기)
  const shown = new Set();  // 현재 시간에 보이는 레이어 (클릭 판정용)

  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

  function animState(l, t) {
    const r = baseAnim(l, t);
    if (l.tEnd != null) r.a *= GM.clamp((l.tEnd - t) / 0.25, 0, 1); // 사라지는 시각 앞 0.25초는 페이드 아웃
    return r;
  }

  function baseAnim(l, t) {
    if (!l.anim || l.anim === 'none') return { a: 1, s: 1, dy: 0 };
    const p = GM.clamp((t - l.t0) / Math.max(l.dur, 0.01), 0, 1);
    if (p <= 0) return { a: 0, s: 1, dy: 0 };
    switch (l.anim) {
      case 'fade': return { a: p, s: 1, dy: 0 };
      case 'pop': return { a: Math.min(1, p * 3), s: easeOutBack(p), dy: 0 };
      case 'slideUp': return { a: p, s: 1, dy: (1 - easeOut(p)) * 120 };
      case 'zoomOut': return { a: p, s: 1 + (1 - easeOut(p)) * 1.2, dy: 0 };
      case 'settle': return { a: p, s: 1 + (1 - easeOut(p)) * 0.12, dy: 0 };
      default: return { a: 1, s: 1, dy: 0 };
    }
  }

  function drawBg(ctx) {
    const { w, h } = S.stage, b = S.bg;
    const r = (b.angle * Math.PI) / 180;
    const dx = Math.sin(r) * w / 2, dy = -Math.cos(r) * h / 2;
    const g = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
    g.addColorStop(0, b.c1); g.addColorStop(1, b.c2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const img = GM.Assets.getImage(b.imageRef);
    if (!img) return;
    const k = b.fit === 'contain' ? Math.min(w / img.naturalWidth, h / img.naturalHeight)
      : b.fit === 'stretch' ? 0 : Math.max(w / img.naturalWidth, h / img.naturalHeight);
    if (!k) { ctx.drawImage(img, 0, 0, w, h); return; }
    const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
  }

  function placeLayer(ctx, l, s, dy) {
    ctx.translate(l.x, l.y + dy);
    ctx.rotate((l.rotation * Math.PI) / 180);
    ctx.scale(l.scale * s * (l.flip ? -1 : 1), l.scale * s);
  }

  /* 대사 레이어는 연출에 따라 색/위치가 바뀌므로 그릴 때와 클릭 판정 때 같은 값을 씀 */
  const view = (l) => (l && l.role === 'quote' ? GM.Reveal.quoteLayer(l) : l);

  function drawLayer(ctx, l0, t) {
    const l = view(l0);
    const st = animState(l, t);
    const offMode = l.mode && l.mode !== S.gacha.mode; // 단발/10연 전용 레이어
    if (st.a <= 0 || offMode || (l.role === 'quote' && !S.gacha.quote.on)) { shown.delete(l.id); measureOnly(ctx, l); return; }
    shown.add(l.id);
    ctx.save();
    ctx.globalAlpha = GM.clamp(l.opacity * st.a, 0, 1);
    placeLayer(ctx, l, st.s, st.dy);
    if (l.type === 'text') {
      bounds.set(l.id, GM.Typo.draw(ctx, l));
    } else if (l.type === 'card') {
      bounds.set(l.id, GM.Card.draw(ctx, l, t));
    } else if (l.type === 'stars') {
      bounds.set(l.id, GM.StarRow.draw(ctx, l, t));
    } else if (l.type === 'button') {
      bounds.set(l.id, GM.Button.draw(ctx, l, t));
    } else if (l.type === 'tengrid') {
      bounds.set(l.id, GM.Ten.draw(ctx, l, t));
    } else if (l.type === 'typo') {
      const ty = GM.TypoStore.get(l.typoId);
      bounds.set(l.id, ty ? GM.TypoStore.draw(ctx, ty) : { w: 300, h: 120 });
    } else {
      const img = GM.Assets.getImage(l.ref);
      if (img) {
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        bounds.set(l.id, { w: img.naturalWidth, h: img.naturalHeight });
      } else bounds.set(l.id, { w: 200, h: 200 });
    }
    ctx.restore();
  }

  function measureOnly(ctx, l) {
    if (l.type === 'text') { ctx.save(); bounds.set(l.id, GM.Typo.measure(ctx, l)); ctx.restore(); }
    else if (l.type === 'card') bounds.set(l.id, { w: S.stage.w, h: S.stage.h });
    else if (l.type === 'stars') bounds.set(l.id, GM.StarRow.measure(l));
    else if (l.type === 'button') bounds.set(l.id, { w: l.w, h: l.h });
    else if (l.type === 'tengrid') bounds.set(l.id, GM.Ten.measure());
    else if (l.type === 'typo') { const ty = GM.TypoStore.get(l.typoId); bounds.set(l.id, ty ? { w: ty.w, h: ty.h } : { w: 300, h: 120 }); }
    else { const img = GM.Assets.getImage(l.ref); if (img) bounds.set(l.id, { w: img.naturalWidth, h: img.naturalHeight }); }
  }

  function drawGuides(ctx) {
    const { w, h } = S.stage;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([12, 12]);
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.restore();
    const l = view(GM.Layers.selected());
    const b = l && bounds.get(l.id);
    if (!b) return;
    ctx.save();
    placeLayer(ctx, l, 1, 0);
    const k = 1 / Math.max(0.2, l.scale);
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 3 * k; ctx.setLineDash([10 * k, 8 * k]);
    ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.restore();
  }

  function render(ctx, t, opts) {
    const { w, h } = S.stage;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawBg(ctx);
    GM.Reveal.drawBack(ctx, t);
    S.layers.forEach((l) => drawLayer(ctx, l, t));
    GM.TenSolo.draw(ctx, t);
    GM.Reveal.drawFront(ctx, t);
    if (opts && opts.guides) { if (S.tryMode) GM.Button.drawTryHint(ctx); else drawGuides(ctx); }
  }

  /* filter(l)이 주어지면 그 조건에 맞는 레이어만 판정. 지금 안 보이는 레이어는 건너뜀 */
  function hitTest(px, py, filter) {
    for (let i = S.layers.length - 1; i >= 0; i--) {
      const l0 = S.layers[i], l = view(l0), b = bounds.get(l.id);
      if (!b || !shown.has(l.id) || (filter && !filter(l0))) continue;
      let dx = px - l.x, dy = py - l.y;
      const r = (-l.rotation * Math.PI) / 180;
      const rx = dx * Math.cos(r) - dy * Math.sin(r), ry = dx * Math.sin(r) + dy * Math.cos(r);
      const lx = rx / l.scale, ly = ry / l.scale;
      if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return l0;
    }
    return null;
  }

  GM.Renderer = { render, hitTest };
})();
