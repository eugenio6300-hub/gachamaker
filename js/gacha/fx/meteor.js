/* 연출 2: 별똥별 - 밤하늘에 성급 색 별똥별이 떨어져 중앙에서 터지며 카드 공개 */
(function () {
  const GM = window.GM, R = GM.Reveal, U = R.util;
  const S = GM.State;

  function sky(ctx, t) {
    U.dark(ctx, '#1b2458');
    const { w, h } = S.stage;
    for (let i = 0; i < 90; i++) { // 반짝이는 작은 별
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + i);
      ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * tw * U.rnd(i + 7)})`;
      ctx.beginPath(); ctx.arc(U.rnd(i) * w, U.rnd(i + 99) * h, 1 + U.rnd(i + 3) * 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  R.register({
    id: 'meteor', name: '별똥별', dark: true, quoteY: 0.82, dur: 1.7,
    back(ctx, t, T, col) {
      sky(ctx, t);
      const { w, h } = S.stage;
      const p = GM.clamp((t - T.fxAt - 0.2) / (T.cut - T.fxAt - 0.5), 0, 1), e = U.easeOut(p);
      if (p <= 0) return;
      const sx = -w * 0.1, sy = h * 0.05, ex = w / 2, ey = h / 2;
      const x = sx + (ex - sx) * e, y = sy + (ey - sy) * e;
      const tx = x - (ex - sx) * 0.35, ty = y - (ey - sy) * 0.35; // 꼬리 끝
      const g = ctx.createLinearGradient(tx, ty, x, y);
      g.addColorStop(0, GM.hexA(col.c2, 0)); g.addColorStop(1, GM.hexA(col.c1, 1));
      ctx.save();
      ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = 26;
      ctx.shadowColor = col.c2; ctx.shadowBlur = 40;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
      const r = 30 + (t > T.cut - 0.3 ? (t - (T.cut - 0.3)) * 900 : 0); // 도착 후 커지는 빛
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
      rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, GM.hexA(col.c1, 0.9)); rg.addColorStop(1, GM.hexA(col.c2, 0));
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    },
    front(ctx, t, T, col) { U.flash(ctx, t, T, col); },
  });
})();
