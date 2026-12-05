/* 별 줄 레이어: 별 개수(S.gacha.stars)만큼 성급 아이콘을 한 줄로, 하나씩 팝 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

  function measure(l) {
    const n = S.gacha.stars;
    return { w: n * l.size + (n - 1) * l.gap, h: l.size };
  }

  function draw(ctx, l, t) {
    const n = S.gacha.stars, b = measure(l);
    const img = GM.Assets.getImage('slot:star' + n);
    const base = ctx.globalAlpha;
    if (img) {
      for (let i = 0; i < n; i++) {
        const p = GM.clamp((t - l.t0 - i * l.per) / 0.35, 0, 1);
        if (p <= 0) continue;
        const s = l.size * easeOutBack(p);
        const cx = -b.w / 2 + l.size / 2 + i * (l.size + l.gap);
        ctx.save();
        ctx.globalAlpha = base * Math.min(1, p * 3);
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
        ctx.drawImage(img, cx - s / 2, -s / 2, s, s);
        ctx.restore();
      }
    }
    return b;
  }

  GM.StarRow = { draw, measure };
})();
