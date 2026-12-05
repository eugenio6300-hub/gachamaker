/* 연출 5: 원형 확산 - 중앙의 빛 구슬이 맥박치듯 커지다 원형으로 퍼지며 카드 공개 */
(function () {
  const GM = window.GM, R = GM.Reveal, U = R.util;
  const S = GM.State;

  R.register({
    id: 'iris', name: '원형 확산', dark: true, quoteY: 0.82, dur: 1.4,
    back(ctx, t, T, col) {
      U.dark(ctx, '#2a1748');
      const { w, h } = S.stage, cx = w / 2, cy = h / 2;
      const p = GM.clamp((t - T.fxAt) / (T.cut - T.fxAt), 0, 1);
      for (let i = 0; i < 3; i++) { // 퍼져 나가는 파동 링
        const q = ((((t - T.fxAt) * 1.4 + i / 3) % 1) + 1) % 1;
        ctx.strokeStyle = GM.hexA(col.c1, (1 - q) * 0.7); ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, cy, 80 + q * h * 0.6, 0, Math.PI * 2); ctx.stroke();
      }
      const r = (50 + p * 130) * (1 + 0.08 * Math.sin(t * 18)); // 맥박치는 구슬
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.8);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, GM.hexA(col.c1, 0.95)); g.addColorStop(1, GM.hexA(col.c2, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2); ctx.fill();
    },
    /* 카드 공개: 어두운 화면에 원형 구멍이 커지며 카드가 드러남 */
    front(ctx, t, T, col) {
      const { w, h } = S.stage, cx = w / 2, cy = h / 2, maxR = Math.hypot(w, h) / 2 + 40;
      const p = GM.clamp((t - T.cut) / 0.6, 0, 1);
      if (t < T.cut || p >= 1) return;
      const r = U.easeOut(p) * maxR;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      ctx.fillStyle = '#05060f'; ctx.fill('evenodd');
      ctx.strokeStyle = GM.hexA(col.c1, 1 - p); ctx.lineWidth = 24; ctx.shadowColor = col.c2; ctx.shadowBlur = 50;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      U.flash(ctx, t, T, col, 0.5);
    },
  });
})();
