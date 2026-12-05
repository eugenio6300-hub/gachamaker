/* 10연 단독 공개: 최고 성급 카드를 한 장씩 화면 가득 공개 (일러 → 이름 → 별) 후 격자로
   이름/별 위치와 글자 모양은 단발 모드의 "카드 이름" / "별 줄" 레이어를 그대로 따름 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

  /* 단독 공개할 카드들 (나오는 순서대로, 최고 성급만) */
  function cards() {
    const t = S.gacha.ten;
    if (!t.solo) return [];
    const top = GM.Ten.topStars();
    return t.slots.filter((s) => s.stars === top);
  }

  function drawArt(ctx, s, u) {
    const { w, h } = S.stage, col = GM.Rarity.get(s.stars);
    const img = GM.Assets.getImage(s.art) || GM.Assets.getImage(S.gacha.ten.art[s.stars]);
    const k = 1 + (1 - easeOut(GM.clamp(u / 0.7, 0, 1))) * 0.12; // 살짝 줌아웃
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2);
    if (img) {
      const c = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * c, ih = img.naturalHeight * c;
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    } else {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, col.c1); g.addColorStop(1, col.c2);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = `500 52px "${GM.FontList.defaults.body}", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.stars + '성 일러스트를 올려주세요 (10연 탭)', w / 2, h / 2);
    }
    ctx.restore();
  }

  function drawName(ctx, s, u) {
    const L = S.layers.find((l) => l.role === 'name');
    const text = s.name || (L ? L.text : '');
    if (!L || !text) return;
    const p = GM.clamp((u - 0.5) / 0.5, 0, 1);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p * L.opacity;
    ctx.translate(L.x, L.y + (1 - easeOut(p)) * 120);
    ctx.scale(L.scale, L.scale);
    GM.Typo.draw(ctx, Object.assign({}, L, { text }));
    ctx.restore();
  }

  function drawStars(ctx, s, u) {
    const L = S.layers.find((l) => l.type === 'stars' && l.game !== 'char') || { x: S.stage.w * 0.73, y: S.stage.h * 0.81, size: 130, gap: 12, per: 0.2, scale: 1 };
    const img = GM.Assets.getImage('slot:star' + s.stars);
    if (!img) return;
    const n = s.stars, total = n * L.size + (n - 1) * L.gap;
    for (let i = 0; i < n; i++) {
      const p = GM.clamp((u - 0.9 - i * L.per) / 0.35, 0, 1);
      if (p <= 0) continue;
      const sz = L.size * easeOutBack(p) * L.scale;
      const cx = L.x + (-total / 2 + L.size / 2 + i * (L.size + L.gap)) * L.scale;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 3);
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      ctx.drawImage(img, cx - sz / 2, L.y - sz / 2, sz, sz);
      ctx.restore();
    }
  }

  /* 레이어 위, 연출 섬광 아래에 그림 */
  function draw(ctx, t) {
    if (S.gacha.mode !== 'ten') return;
    const T = GM.Reveal.timing(), list = cards(), D = S.gacha.ten.soloDur;
    if (!list.length || t < T.cut || t >= T.gridAt) return;
    const k = Math.min(list.length - 1, Math.floor((t - T.cut) / D)), u = t - T.cut - k * D, s = list[k];
    ctx.save();
    ctx.globalAlpha = 1 - GM.clamp((u - (D - 0.3)) / 0.3, 0, 1); // 마지막 0.3초 페이드 아웃
    drawArt(ctx, s, u); drawName(ctx, s, u); drawStars(ctx, s, u);
    ctx.restore();
    if (k > 0 && u < 0.45) { // 다음 카드로 넘어갈 때 섬광
      const col = GM.Reveal.color(T);
      ctx.fillStyle = GM.hexA('#ffffff', 0.8 * (1 - u / 0.45)); ctx.fillRect(0, 0, S.stage.w, S.stage.h);
      ctx.fillStyle = GM.hexA(col.c1, 0.3 * (1 - u / 0.45)); ctx.fillRect(0, 0, S.stage.w, S.stage.h);
    }
  }

  GM.TenSolo = { cards, draw };
})();
