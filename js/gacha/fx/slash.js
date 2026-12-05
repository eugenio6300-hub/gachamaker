/* 연출 4: 사선 베기 - 성급 색 빛이 사선으로 화면을 가르고, 갈라진 틈으로 카드가 드러남 */
(function () {
  const GM = window.GM, R = GM.Reveal, U = R.util;
  const S = GM.State;
  const ANG = -0.42; // 베는 각도(라디안)

  function line(ctx, cx, cy, len, width, color, blur) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(ANG);
    ctx.shadowColor = color; ctx.shadowBlur = blur;
    ctx.fillStyle = color; ctx.fillRect(-len / 2, -width / 2, len, width);
    ctx.restore();
  }

  R.register({
    id: 'slash', name: '사선 베기', dark: true, dur: 1.0,
    back(ctx, t, T, col) {
      U.dark(ctx);
      const { w, h } = S.stage, D = Math.hypot(w, h);
      [[0.0, -0.18], [0.25, 0.2], [0.5, 0]].forEach(([d, off], i) => { // 세 번 베기
        const p = GM.clamp((t - T.fxAt - d) / 0.3, 0, 1); // 베는 동안에도 대사는 화면에 남아 있음
        if (p <= 0 || t > T.cut) return;
        const fade = 1 - GM.clamp((t - T.fxAt - d - 0.3) / 0.4, 0, 1);
        ctx.globalAlpha = Math.max(fade, i === 2 ? 1 : 0);
        line(ctx, w / 2 + off * w * 0.3, h / 2 + off * h, D * p, i === 2 ? 14 : 8, i === 2 ? '#ffffff' : col.c1, 30);
        ctx.globalAlpha = 1;
      });
    },
    /* 카드 공개: 어두운 화면이 두 조각으로 갈라져 밀려남 */
    front(ctx, t, T, col) {
      const { w, h } = S.stage, D = Math.hypot(w, h);
      const p = GM.clamp((t - T.cut) / 0.55, 0, 1);
      if (t < T.cut || p >= 1) return;
      const e = U.easeOut(p), gap = e * D * 0.6;
      ctx.save();
      ctx.translate(w / 2, h / 2); ctx.rotate(ANG);
      [-1, 1].forEach((s) => {
        ctx.save(); ctx.translate(0, s * gap);
        ctx.fillStyle = '#05060f'; ctx.fillRect(-D, s > 0 ? 0 : -D, D * 2, D);
        ctx.fillStyle = GM.hexA(col.c1, 1 - e); ctx.shadowColor = col.c2; ctx.shadowBlur = 40;
        ctx.fillRect(-D, s > 0 ? 0 : -10, D * 2, 10); // 베인 단면의 빛
        ctx.restore();
      });
      ctx.restore();
      U.flash(ctx, t, T, col, 0.6);
    },
  });
})();
