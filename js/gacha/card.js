/* 카드 레이어: 가로 일러스트가 화면을 가득 채움 (+ 선택: 내 프레임 PNG, 샤인) */
(function () {
  const GM = window.GM;
  const S = GM.State;

  function drawArt(ctx, l, x, y, W, H) {
    const art = GM.Assets.getImage(l.art);
    if (art) { // 맞춤/확대/이동/어둡게/흐리게 (js/core/bgimage.js)
      GM.BgImage.draw(ctx, art, x, y, W, H, { fit: l.bfit || 'cover', scale: l.artScale, ox: l.artX, oy: l.artY, dim: l.dim, blur: l.blur });
      return;
    }
    const f = l.bgFill || { c1: '#2c6fd6', c2: '#0c2a6b' }; // 캐릭터 모드 배경은 테마 색
    const g = ctx.createLinearGradient(x, y, x + W, y + H);
    g.addColorStop(0, f.c1); g.addColorStop(1, f.c2);
    ctx.fillStyle = g; ctx.fillRect(x, y, W, H);
    if (l.placeholder === '') return;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `500 52px "${GM.FontList.defaults.body}", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(l.placeholder || '가로형 카드 일러스트를 올려주세요', x + W / 2, y + H / 2 - 20);
  }

  function drawShine(ctx, l, t, x, y, W, H) {
    const p = (t - l.t0 - 0.4) / 0.9;
    if (p <= 0 || p >= 1) return;
    ctx.save();
    ctx.translate(x + W * (p * 1.6 - 0.3), 0);
    ctx.rotate(0.35);
    const g = ctx.createLinearGradient(-120, 0, 120, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-120, -H, 240, H * 2);
    ctx.restore();
  }

  /* 원점(0,0)이 스테이지 중심. 크기는 스테이지와 같음 */
  function draw(ctx, l, t) {
    const W = S.stage.w, H = S.stage.h, x = -W / 2, y = -H / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, W, H); ctx.clip();
    if (GM.BgFx.needsComposite(l)) { // 질감 / 블러 프레임 / 흐리게가 있으면 합성한 결과를 그림 (js/gacha/bgfx.js)
      ctx.drawImage(GM.BgFx.composite(l, W, H, (c) => drawArt(c, l, 0, 0, W, H)), x, y, W, H);
    } else drawArt(ctx, l, x, y, W, H);
    GM.BgFx.vignette(ctx, l, x, y, W, H); // 원형 그라데이션
    if (l.shine) drawShine(ctx, l, t === undefined ? 99 : t, x, y, W, H);
    ctx.restore();
    const frame = GM.Assets.getImage(l.frameRef);
    if (frame) ctx.drawImage(frame, x, y, W, H);
    return { w: W, h: H };
  }

  GM.Card = { draw };
})();
