/* 10연 결과 격자 레이어: 10장의 가로 카드가 지정한 순서대로 하나씩 등장
   카드마다 성급 색 테두리 + 별 줄, 최고 성급 카드는 빛남 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const CW = 320, CH = 180, GX = 32, STAR_H = 70, GY = 40, COLS = 5; // 카드 크기와 간격 (1920x1080 기준)

  const ten = () => S.gacha.ten;
  const topStars = () => Math.max(...ten().slots.map((s) => s.stars));

  function measure() {
    const rows = Math.ceil(ten().slots.length / COLS);
    return { w: COLS * CW + (COLS - 1) * GX, h: rows * (CH + STAR_H) + (rows - 1) * GY };
  }

  /* 카드 i의 일러: 직접 지정 > 성급 기본 일러 > 없음 */
  const artOf = (s) => GM.Assets.getImage(s.art) || GM.Assets.getImage(ten().art[s.stars]);

  function drawCard(ctx, s, x, y, col, top, t, ti) {
    ctx.save();
    if (top) { ctx.shadowColor = col.c1; ctx.shadowBlur = 30 + 15 * Math.sin(t * 5); }
    ctx.fillStyle = col.c2; ctx.beginPath(); ctx.roundRect(x - 6, y - 6, CW + 12, CH + 12, 18); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, CW, CH, 12); ctx.clip();
    const img = artOf(s);
    if (img) {
      const k = Math.max(CW / img.naturalWidth, CH / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      ctx.drawImage(img, x + (CW - iw) / 2, y + (CH - ih) / 2, iw, ih);
    } else {
      const g = ctx.createLinearGradient(x, y, x + CW, y + CH);
      g.addColorStop(0, col.c1); g.addColorStop(1, col.c2);
      ctx.fillStyle = g; ctx.fillRect(x, y, CW, CH);
      ctx.font = `700 56px "${GM.FontList.defaults.body}", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = col.c2; ctx.strokeText(s.stars + '★', x + CW / 2, y + CH / 2);
      ctx.fillStyle = '#ffffff'; ctx.fillText(s.stars + '★', x + CW / 2, y + CH / 2);
    }
    if (top) { // 최고 성급 카드: 등장 후 빛이 훑고 지나감 (반복)
      const p = ((t - ti) % 1.8) / 0.7;
      if (p > 0 && p < 1) {
        const sx = x + CW * (p * 1.6 - 0.3), g = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(x, y, CW, CH);
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, CW, CH, 12); ctx.stroke();

    const star = GM.Assets.getImage('slot:star' + s.stars), size = 46;
    if (!star) return;
    for (let j = 0; j < s.stars; j++) {
      ctx.drawImage(star, x + CW / 2 + (j - (s.stars - 1) / 2) * (size + 2) - size / 2, y + CH + 12, size, size);
    }
  }

  /* 원점(0,0)이 격자 중심 */
  function draw(ctx, l, t) {
    const T = ten(), b = measure(), top = topStars();
    const base = ctx.globalAlpha;
    T.slots.forEach((s, i) => {
      const ti = l.t0 + 0.5 + i * T.per; // 카드 i 등장 시각
      const p = GM.clamp((t - ti) / 0.35, 0, 1);
      if (p <= 0) return;
      const r = Math.floor(i / COLS), c = i % COLS;
      const x = -b.w / 2 + c * (CW + GX), y = -b.h / 2 + r * (CH + STAR_H + GY);
      const k = easeOutBack(p);
      ctx.save();
      ctx.globalAlpha = base * Math.min(1, p * 3);
      ctx.translate(x + CW / 2, y + CH / 2); ctx.scale(k, k); ctx.translate(-(x + CW / 2), -(y + CH / 2));
      drawCard(ctx, s, x, y, GM.Rarity.get(s.stars), s.stars === top, t, ti);
      ctx.restore();
    });
    return b;
  }

  /* 10연 진행 길이: 카드 공개 후 등장 시간 + 감상 시간 */
  const showTime = () => 0.5 + ten().slots.length * ten().per + 0.4 + 2.2;

  /* 10연 결과 레이어가 없으면 단발 카드 바로 위에 추가 */
  function ensureLayer() {
    if (S.layers.some((l) => l.type === 'tengrid')) return;
    const L = GM.Layers.makeTen({ x: S.stage.w / 2, y: S.stage.h / 2 + 20 });
    const i = S.layers.findIndex((l) => l.type === 'card' && l.role !== 'lobbyBg');
    S.layers.splice(i >= 0 ? i + 1 : S.layers.length, 0, L);
  }

  GM.Ten = { draw, measure, topStars, showTime, ensureLayer };
})();
