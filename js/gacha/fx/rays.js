/* 연출 3: 빛줄기 - 어두운 화면에 성급 색 빛줄기가 회전하며 점점 강해지다 카드 공개 */
(function () {
  const GM = window.GM, R = GM.Reveal, U = R.util;
  const S = GM.State;

  function rays(ctx, rot, hex, alpha, count) {
    const { w, h } = S.stage, R0 = Math.hypot(w, h) * 0.6;
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R0);
    g.addColorStop(0, GM.hexA(hex, alpha)); g.addColorStop(1, GM.hexA(hex, 0));
    ctx.fillStyle = g;
    const half = (Math.PI / count) * 0.45;
    for (let i = 0; i < count; i++) {
      const a = rot + (i * 2 * Math.PI) / count;
      ctx.beginPath(); ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 + Math.cos(a - half) * R0, h / 2 + Math.sin(a - half) * R0);
      ctx.lineTo(w / 2 + Math.cos(a + half) * R0, h / 2 + Math.sin(a + half) * R0);
      ctx.closePath(); ctx.fill();
    }
  }

  R.register({
    id: 'rays', name: '빛줄기', dark: true, quoteY: 0.82, dur: 1.8,
    back(ctx, t, T, col) {
      U.dark(ctx);
      const p = GM.clamp((t - T.fxAt) / (T.cut - T.fxAt), 0, 1), k = 0.15 + p * 0.7;
      rays(ctx, t * (0.4 + p), col.c2, k, 16);
      rays(ctx, -t * 0.3, col.c1, k * 0.6, 10);
      const { w, h } = S.stage, r = 60 + p * 260; // 중앙 빛 덩어리
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, GM.hexA(col.c1, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.fill();
    },
    front(ctx, t, T, col) { U.flash(ctx, t, T, col); },
  });
})();
