/* 가챠 연출 진행 관리. 조정 가능한 것: 연출 종류(5종) + 별 개수
   0) 대기 화면(배너 + 뽑기 버튼, 버튼이 눌림)  1) 대사 화면
   2) 전환 연출(종류별, js/gacha/fx/*.js)  3) 가로 카드 공개  4) 카드 이름  5) 별이 하나씩 */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const FX = {};    // id -> 연출 정의
  const ORDER = []; // 등록 순서

  /* 연출 정의: { id, name, dur(전환 길이, 초), dark, back(ctx,t,T,col), front(ctx,t,T,col) }
     quoteY: (선택) 대사를 화면 높이의 이 비율 위치로 옮김 (가운데 빛과 겹치지 않게). 레이어 Y를 바꾼 만큼은 그대로 반영
     dark : true면 대사 화면부터 이 연출의 배경 위에 흰 글씨 대사가 뜸 (false면 대사 화면 배경색 사용)
     back : 레이어 아래, 배경을 그림 (dark면 대사 시작부터, 아니면 fxAt부터 카드가 다 나타날 때까지)
     front: 레이어 위, 카드 공개 순간의 효과 */
  function register(fx) { FX[fx.id] = fx; ORDER.push(fx.id); }
  const current = () => FX[S.gacha.fx] || FX[ORDER[0]];

  function timing() {
    const ten = S.gacha.mode === 'ten';
    const n = GM.clamp(ten ? GM.Ten.topStars() : S.gacha.stars, 3, 6), q = S.gacha.quote, lb = S.gacha.lobby; // 10연은 결과 중 최고 성급 색
    const pressAt = lb.on ? Math.max(0.3, lb.hold) : 0;   // 버튼이 눌리는 시각
    const lobbyEnd = lb.on ? pressAt + 0.7 : 0;           // 대기 화면이 사라지는 시각
    const quoteAt = lobbyEnd;
    const fxAt = quoteAt + (q.on ? 0.9 + Math.max(0.3, q.hold) : 0); // 전환 연출 시작
    const cut = fxAt + current().dur;                     // 카드 공개
    const starsAt = cut + 0.9;
    const gridAt = ten ? cut + GM.TenSolo.cards().length * S.gacha.ten.soloDur : cut; // 10연: 단독 공개 뒤 격자 시작
    let end = ten ? gridAt + GM.Ten.showTime() : starsAt + 0.2 * (n - 1) + 0.4 + 1.6;
    if (!ten && S.gacha.game === 'char') end = Math.max(end, cut + GM.Char.lineEnd() + 1.4); // 캐릭터 대사가 다 나온 뒤 1.4초
    return { n, pressAt, lobbyEnd, quoteAt, fxAt, cut, cardAt: cut, gridAt, starsAt, end };
  }

  /* 자동 타이밍 레이어의 시각을 맞춤
     autoT  : 기준 시각(anchor: 'quote' 대사 시작 / 기본 'card' 카드 공개) + 이 값에 등장
     autoEnd: 카드 공개 시각 + 이 값에 사라짐 (대사 레이어는 전환 연출 시작 때 사라짐)
     phase 'lobby': 대기 화면이 끝날 때 사라짐 (대기 화면을 끄면 숨김) */
  function sync(setDuration) {
    GM.Ten.ensureLayer();
    GM.Char.ensureLayers();
    GM.RoleIcon.ensureLayer();
    GM.Char.ensureLine();
    S.layers.forEach(GM.Layers.ensureHome); // 처음 위치 기억 (위치 초기화용)
    S.typos.forEach((t) => t.blocks.forEach(GM.Layers.ensureHome));
    S.layers.forEach((l) => { // 단발 전용 / 카드형 전용 레이어 표시 (이전 버전 저장본 대응)
      if ((l.type === 'card' && l.role !== 'lobbyBg') || l.type === 'stars' || l.role === 'name') l.mode = 'single';
      if (!l.game && ((l.type === 'card' && !l.role) || l.role === 'name' || l.type === 'stars')) l.game = 'card';
    });
    const T = timing(), base = { lobby: 0, quote: T.quoteAt, card: S.gacha.mode === 'ten' ? T.gridAt : T.cardAt };
    S.layers.forEach((l) => {
      if (l.autoT !== undefined) l.t0 = base[l.anchor || 'card'] + l.autoT;
      if (l.role === 'quote') l.tEnd = T.cut + 0.05; // 대사는 카드 공개 직전까지 유지
      else if (l.autoEnd !== undefined) l.tEnd = T.cardAt + l.autoEnd;
      if (l.phase === 'lobby') l.tEnd = S.gacha.lobby.on ? T.lobbyEnd : -1;
    });
    if (setDuration) { S.duration = Math.round(T.end * 10) / 10; S.time = S.duration; }
  }

  /* 연출 색: 자동이면 성급 색, 아니면 고른 색 */
  function color(T) {
    const c = S.gacha.fxColor;
    if (c === 'custom') return S.gacha.fxCustom;
    const p = GM.IconPackData.palettes[c];
    return p ? { c1: p[0], c2: p[1] } : GM.Rarity.get((T || timing()).n);
  }

  function drawBack(ctx, t) {
    const T = timing(), q = S.gacha.quote;
    const fx = current();
    if (!fx.dark && q.on && t < T.fxAt + 0.2) { // 대사 화면 배경 (색 + 이미지)
      ctx.fillStyle = q.bg; ctx.fillRect(0, 0, S.stage.w, S.stage.h);
      const qi = GM.Assets.getImage(q.img);
      if (qi) GM.BgImage.draw(ctx, qi, 0, 0, S.stage.w, S.stage.h, GM.BgImage.opts('quote', q));
    }
    const until = S.gacha.mode === 'ten' ? T.cut : T.cut + 1; // 10연은 공개 순간부터 스테이지 배경 위에 결과가 깔림
    if (t >= (fx.dark ? T.quoteAt : T.fxAt) && t < until) fx.back(ctx, t, T, color(T));
  }

  function drawFront(ctx, t) {
    const T = timing();
    if (t >= T.fxAt - 0.1 && t < T.cut + 1.2) current().front(ctx, t, T, color(T));
    if (S.gacha.mode === 'ten' && T.gridAt > T.cut && t >= T.gridAt - 0.12 && t < T.gridAt + 0.6) { // 단독 공개 → 격자 넘어갈 때 섬광
      util.flash(ctx, t, Object.assign({}, T, { cut: T.gridAt }), color(T), 0.8);
    }
  }

  /* ---- 연출들이 같이 쓰는 도구 ---- */
  const util = {
    rnd: (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); },
    easeOut: (p) => 1 - Math.pow(1 - p, 3),
    /* 카드 공개 순간 섬광: 직전 0.12초 밝아지고 0.55초 동안 사라짐 */
    flash(ctx, t, T, col, k) {
      const a = (t < T.cut ? GM.clamp((t - (T.cut - 0.12)) / 0.12, 0, 1) : 1 - GM.clamp((t - T.cut) / 0.55, 0, 1)) * (k || 1);
      if (a <= 0) return;
      ctx.fillStyle = `rgba(255,255,255,${a * 0.7})`; ctx.fillRect(0, 0, S.stage.w, S.stage.h);
      ctx.fillStyle = GM.hexA(col.c1, a * 0.35); ctx.fillRect(0, 0, S.stage.w, S.stage.h);
    },
    dark(ctx, c) {
      const { w, h } = S.stage, g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
      g.addColorStop(0, c || '#1a1f45'); g.addColorStop(1, '#05060f');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    },
  };

  /* 어두운 연출에서는 대사를 흰 글씨 + 그림자로 바꿔서 그림 (레이어 설정은 그대로 둠) */
  function quoteLayer(l) {
    const fx = current();
    if (!fx.dark) return l;
    const dy = fx.quoteY ? (fx.quoteY - 0.5) * S.stage.h : 0;
    return Object.assign({}, l, { y: l.y + dy, fill: { mode: 'solid', c1: '#ffffff', c2: '#ffffff' },
      shadow: { on: true, c: '#000000', a: 0.6, blur: 18, x: 0, y: 4 } });
  }

  const list = () => ORDER.map((id) => ({ v: id, l: FX[id].name }));

  GM.Reveal = { register, list, quoteLayer, color, timing, sync, drawBack, drawFront, util };
})();
