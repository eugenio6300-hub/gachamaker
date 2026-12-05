/* 뽑기 버튼 레이어 + 대기 화면 체험 모드
   press:true 인 버튼이 연출에서 눌립니다 (대기 시간이 끝나는 순간) */
(function () {
  const GM = window.GM;
  const S = GM.State;

  const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

  /* 눌림 효과: 0~0.1초 눌려 작아짐 → 0.35초까지 튕겨 돌아옴 */
  function pressState(l, t) {
    if (!l.press || !S.gacha.lobby.on) return { k: 1, glow: 0, ring: -1 };
    const dt = t - GM.Reveal.timing().pressAt;
    if (dt < 0) return { k: 1, glow: 0, ring: -1 };
    const k = dt < 0.1 ? 1 - 0.1 * (dt / 0.1) : 0.9 + 0.1 * easeOutBack(GM.clamp((dt - 0.1) / 0.25, 0, 1));
    return { k, glow: GM.clamp(1 - dt / 0.5, 0, 1), ring: dt < 0.6 ? dt / 0.6 : -1 };
  }

  function draw(ctx, l, t) {
    const W = l.w, H = l.h, P = pressState(l, t);
    ctx.save();
    ctx.scale(P.k, P.k);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    g.addColorStop(0, l.c1); g.addColorStop(1, l.c2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-W / 2, -H / 2, W, H, l.radius); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-W / 2 + 6, -H / 2 + 6, W - 12, H - 12, Math.max(0, l.radius - 6)); ctx.stroke();

    ctx.fillStyle = l.tc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${l.font.weight} ${H * 0.3}px "${l.font.family}", sans-serif`;
    ctx.fillText(l.text, 0, -H * 0.14);

    const icon = GM.Assets.getImage('slot:' + l.costSlot), is = H * 0.26;
    ctx.font = `${l.font.weight} ${H * 0.2}px "${l.font.family}", sans-serif`;
    const cw = ctx.measureText(l.cost).width, total = (icon ? is + 8 : 0) + cw, x0 = -total / 2, cy = H * 0.24;
    if (icon) ctx.drawImage(icon, x0, cy - is / 2, is, is);
    ctx.textAlign = 'left'; ctx.fillText(l.cost, x0 + (icon ? is + 8 : 0), cy);

    if (P.glow > 0) {
      ctx.fillStyle = `rgba(255,255,255,${P.glow * 0.55})`;
      ctx.beginPath(); ctx.roundRect(-W / 2, -H / 2, W, H, l.radius); ctx.fill();
    }
    ctx.restore();
    if (P.ring >= 0) { // 누른 자리에서 퍼지는 링
      ctx.strokeStyle = `rgba(255,255,255,${(1 - P.ring) * 0.9})`; ctx.lineWidth = 10 * (1 - P.ring) + 2;
      ctx.beginPath(); ctx.arc(0, 0, H * 0.3 + P.ring * W * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
    return { w: W, h: H };
  }

  /* 체험 모드 안내 (편집 화면에만 보이고 내보내기에는 안 나옴) */
  function drawTryHint(ctx) {
    const { w } = S.stage;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.roundRect(w / 2 - 330, 24, 660, 72, 36); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `700 34px "${GM.FontList.defaults.body}", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('체험 모드 · 뽑기 버튼을 눌러보세요', w / 2, 60);
    ctx.restore();
  }

  /* 체험 모드 시작: 대기 화면에서 멈춰 클릭을 기다림 */
  function startTry() {
    if (!S.gacha.lobby.on) { S.gacha.lobby.on = true; GM.Reveal.sync(true); GM.emit('structure'); }
    GM.Timeline.pause();
    S.time = Math.max(0, GM.Reveal.timing().pressAt - 0.01);
    S.tryMode = true;
    GM.emit('render'); GM.emit('time');
  }

  /* 클릭한 버튼을 "누르는 버튼"으로 지정하고 연출 재생 */
  function press(btn) {
    S.layers.forEach((l) => { if (l.type === 'button') l.press = l.id === btn.id; });
    S.time = GM.Reveal.timing().pressAt;
    GM.Timeline.play();
  }

  GM.Button = { draw, drawTryHint, startTry, press };
})();
