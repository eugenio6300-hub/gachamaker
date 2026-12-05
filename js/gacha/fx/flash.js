/* 연출 1: 화이트 섬광 - 대사 화면에서 바로 하얗게 번쩍이며 카드 공개 */
(function () {
  const GM = window.GM, R = GM.Reveal, U = R.util;

  R.register({
    id: 'flash', name: '화이트 섬광', dur: 0.3,
    back(ctx) { ctx.fillStyle = GM.State.gacha.quote.on ? GM.State.gacha.quote.bg : '#ffffff'; ctx.fillRect(0, 0, GM.State.stage.w, GM.State.stage.h); },
    front(ctx, t, T, col) { U.flash(ctx, t, T, col); },
  });
})();
