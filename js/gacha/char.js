/* 캐릭터 모드 (게임 방식 'char'): 배경 + 투명 배경 스탠딩 일러 + 캐릭터 이름 + 별 줄
   레이어 4개(role: charBg / charArt / charName / 별 줄)는 위치·크기를 자유롭게 조정 가능 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  /* 스탠딩 일러가 없을 때 보여줄 실루엣 (저장/내보내기 때도 보이므로 안내 글자 포함) */
  function drawPlaceholder(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(120,130,160,0.35)';
    ctx.beginPath(); ctx.arc(0, -330, 90, 0, Math.PI * 2); ctx.fill();               // 머리
    ctx.beginPath(); ctx.roundRect(-140, -220, 280, 330, 70); ctx.fill();           // 몸
    ctx.beginPath(); ctx.roundRect(-110, 90, 95, 330, 40); ctx.roundRect(15, 90, 95, 330, 40); ctx.fill(); // 다리
    ctx.fillStyle = 'rgba(60,70,100,0.8)'; ctx.font = `700 34px "${GM.FontList.defaults.body}", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('스탠딩 일러스트', 0, -40); ctx.fillText('(투명 배경 PNG)', 0, 10);
    ctx.restore();
    return { w: 300, h: 860 };
  }

  /* 등장 연출: anim(위치/크기 움직임, renderer.js) + fx(색 덮기/잔상, 여기서 그림) + 기본 길이(초) */
  const ENTRANCES = {
    slideR: { name: '오른쪽에서 슬라이드', anim: 'slideIn', dur: 0.6 },
    slideL: { name: '왼쪽에서 슬라이드', anim: 'slideInL', dur: 0.6 },
    rise: { name: '아래에서 솟아오름', anim: 'riseUp', dur: 0.7 },
    drop: { name: '위에서 떨어져 착지', anim: 'drop', dur: 0.9 },
    silhouette: { name: '실루엣 → 공개', anim: 'fade', dur: 1.3, fx: 'silhouette' },
    flash: { name: '섬광 줌', anim: 'zoomSoft', dur: 0.8, fx: 'flash' },
    ghost: { name: '잔상 슬라이드', anim: 'dash', dur: 0.55, fx: 'ghost' },
    fade: { name: '페이드 인', anim: 'fade', dur: 0.8 },
  };

  function setEntrance(l, key) {
    const E = ENTRANCES[key];
    if (!E) return;
    l.entrance = key; l.anim = E.anim; l.dur = E.dur;
    // 이름과 별은 캐릭터가 거의 다 나타난 뒤에 나오게 타이밍을 맞춤
    const nm = find('charName'), st = charStars(), base = (l.autoT || 0) + E.dur * 0.75;
    if (nm && nm.autoT !== undefined) nm.autoT = Math.round(base * 100) / 100;
    const ri = GM.RoleIcon.find(); if (ri && nm) ri.autoT = nm.autoT; // 포지션 아이콘은 이름과 같이
    if (st && st.autoT !== undefined) st.autoT = Math.round((base + 0.35) * 100) / 100;
    const ln = find('charLine'); if (ln && st) ln.autoT = Math.round((st.autoT + 0.2 * S.gacha.stars + 0.3) * 100) / 100;
    GM.Reveal.sync(true);
    GM.emit('structure'); GM.emit('time'); GM.emit('render');
  }

  /* 일러에 색을 덮어 그리기 (투명한 곳은 그대로) */
  let tintCv = null;
  function tinted(img, color, a) {
    tintCv = tintCv || document.createElement('canvas');
    const w = img.naturalWidth, h = img.naturalHeight;
    if (tintCv.width !== w || tintCv.height !== h) { tintCv.width = w; tintCv.height = h; }
    const c = tintCv.getContext('2d');
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.drawImage(img, 0, 0);
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    return tintCv;
  }

  /* 캐릭터 레이어 그리기: 원점이 일러 중심 */
  function draw(ctx, l, t) {
    const img = GM.Assets.getImage(l.ref);
    if (!img) return drawPlaceholder(ctx);
    const w = img.naturalWidth, h = img.naturalHeight, fx = (ENTRANCES[l.entrance] || {}).fx;
    const p = t === undefined ? 1 : GM.clamp((t - l.t0) / Math.max(l.dur, 0.01), 0, 1);
    if (fx === 'ghost' && p < 1) { // 뒤로 남는 잔상 3개
      for (let k = 3; k >= 1; k--) {
        ctx.save(); ctx.globalAlpha *= 0.22 / k * (1 - p);
        ctx.drawImage(img, -w / 2 + k * 90 * (1 - p) / Math.max(0.2, l.scale), -h / 2); ctx.restore();
      }
    }
    if (fx === 'silhouette' && p < 1) { // 검은 실루엣으로 나타났다가 뒤쪽 절반 동안 색이 드러남
      const k = 1 - GM.clamp((p - 0.45) / 0.55, 0, 1);
      ctx.save(); ctx.shadowColor = 'rgba(255,255,255,0.6)'; ctx.shadowBlur = 30 * k;
      ctx.drawImage(tinted(img, '#0b0b14', k), -w / 2, -h / 2); ctx.restore();
    } else if (fx === 'flash' && p < 1) { // 하얗게 빛나다가 원래 색으로
      ctx.drawImage(tinted(img, '#ffffff', 1 - GM.clamp(p / 0.8, 0, 1)), -w / 2, -h / 2);
    } else ctx.drawImage(img, -w / 2, -h / 2);
    return { w, h };
  }
  const measure = (l) => { const img = GM.Assets.getImage(l.ref); return img ? { w: img.naturalWidth, h: img.naturalHeight } : { w: 300, h: 860 }; };

  /* 테마: 배경 색 + 이름 표시 방식 묶음 */
  const THEMES = {
    white: { name: '화이트', bg: ['#ffffff', '#ffffff'], fill: '#111111', stroke: null, shadow: false, hl: null },
    sky: { name: '스카이', bg: ['#bfe6ff', '#5c9cf5'], fill: '#ffffff', stroke: null, shadow: true, hl: null },
    sunset: { name: '노을', bg: ['#ffd29a', '#ff6f9a'], fill: '#ffffff', stroke: '#7a1f55', shadow: false, hl: null },
    night: { name: '미드나잇', bg: ['#2a3a7a', '#0b1030'], fill: '#ffffff', stroke: null, shadow: true, hl: null },
    marker: { name: '형광펜', bg: ['#fffdf2', '#fff3c4'], fill: '#111111', stroke: null, shadow: false, hl: '#ffe14d' },
  };

  const find = (role) => S.layers.find((l) => l.role === role);
  const charStars = () => S.layers.find((l) => l.type === 'stars' && l.game === 'char');

  function applyTheme(key) {
    const T = THEMES[key], bg = find('charBg'), nm = find('charName');
    if (!T) return;
    S.gacha.charTheme = key;
    if (bg) bg.bgFill = { c1: T.bg[0], c2: T.bg[1] };
    if (nm) {
      nm.fill = { mode: 'solid', c1: T.fill, c2: T.fill };
      nm.stroke1 = { on: !!T.stroke, w: 10, c: T.stroke || '#000000' }; nm.stroke2.on = false;
      Object.assign(nm.shadow, { on: T.shadow, c: '#000000', a: 0.45, blur: 12, x: 0, y: 4 });
      nm.bg = Object.assign(nm.bg || GM.Typo.defaultBg(), { on: !!T.hl, c: T.hl || '#ffe14d', mode: 'line' });
    }
    const ln = find('charLine');
    if (ln) { ln.fill = { mode: 'solid', c1: T.fill, c2: T.fill }; Object.assign(ln.shadow, { on: T.shadow, c: '#000000', a: 0.45, blur: 12, x: 0, y: 4 }); }
    GM.emit('structure'); GM.emit('render');
  }

  /* 배치 프리셋 (1920x1080 기준 비율로 계산) */
  const LAYOUTS = {
    right: { name: '캐릭터 오른쪽', art: [0.73, 0.52], name_: [0.6, 0.68], stars: [0.56, 0.8], line: [0.4, 0.3] }, // 보내주신 예시
    left: { name: '캐릭터 왼쪽', art: [0.27, 0.52], name_: [0.5, 0.68], stars: [0.5, 0.8], line: [0.62, 0.3] },
    center: { name: '가운데', art: [0.5, 0.48], name_: [0.5, 0.82], stars: [0.5, 0.92], line: [0.5, 0.1] },
  };
  function applyLayout(key) {
    const L = LAYOUTS[key], { w, h } = S.stage, art = find('charArt'), nm = find('charName'), st = charStars();
    if (!L) return;
    if (art) { art.x = Math.round(w * L.art[0]); art.y = Math.round(h * L.art[1]); }
    if (nm) { nm.x = Math.round(w * L.name_[0]); nm.y = Math.round(h * L.name_[1]); }
    if (st) { st.x = Math.round(w * L.stars[0]); st.y = Math.round(h * L.stars[1]); }
    GM.RoleIcon.snapToName(GM.RoleIcon.find()); // 포지션 아이콘은 이름 왼쪽으로
    placeLine(L); // 대사 위치
    GM.emit('props'); GM.emit('render');
  }

  /* 캐릭터 모드 레이어가 없으면 만들어 넣음 (단발 카드 레이어 바로 위) */
  function ensureLayers() {
    if (find('charBg')) return;
    const g = { game: 'char', mode: 'single' };
    const bg = GM.Layers.makeCard(Object.assign({ name: '캐릭터 배경', role: 'charBg', shine: false, placeholder: '', anim: 'fade', dur: 0.3, autoT: 0 }, g));
    const art = Object.assign(GM.Layers.makeChar(), g);
    const nm = GM.Layers.makeText(Object.assign({ name: '캐릭터 이름', role: 'charName', text: '캐릭터 이름', anim: 'slideUp', dur: 0.5, autoT: 0.55 }, g));
    Object.assign(nm.font, { family: GM.FontList.defaults.body, weight: 700, size: 96 });
    nm.stroke2.on = false;
    const st = GM.Layers.makeStars(Object.assign({ name: '캐릭터 별 줄', size: 110, gap: -8, autoT: 0.9 }, g));
    const i = S.layers.findIndex((l) => l.type === 'card' && !l.role);
    S.layers.splice(i >= 0 ? i + 1 : S.layers.length, 0, bg, art, nm, st);
    applyLayout('right');
    applyTheme('white');
  }

  /* ===== 캐릭터 대사 ===== lineFx: basic(그냥 나타남) / typing(한 글자씩 + _ ) / fade(페이드) */
  const LINE_FX = { basic: { name: '기본 (바로 나타남)', anim: 'fade', dur: 0.01 }, typing: { name: '타이핑 (한 글자씩 + _)', anim: 'fade', dur: 0.01 }, fade: { name: '페이드', anim: 'fade', dur: 0.8 } };
  const lineLen = (l) => [...String(l.text || '').replace(/\n/g, '')].length;

  function setLineFx(l, key) {
    const F = LINE_FX[key]; if (!F) return;
    l.lineFx = key; l.anim = F.anim; l.dur = F.dur;
    GM.Reveal.sync(true); GM.emit('structure'); GM.emit('time'); GM.emit('render');
  }

  /* 그릴 때 쓰는 모습: 타이핑이면 보일 글자 수와 커서 */
  function lineView(l, t) {
    if (l.lineFx !== 'typing') return l;
    const n = lineLen(l), shown = Math.floor(Math.max(0, t - l.t0) * (l.cps || 14));
    const done = shown >= n, blink = Math.floor(t * 2.5) % 2 === 0;
    return Object.assign({}, l, { _reveal: Math.min(n, shown), _cursor: !done || blink });
  }

  /* 카드 공개 시각 기준, 대사가 다 나오는 데 걸리는 시간 */
  function lineEnd() {
    const l = find('charLine');
    if (!l || l.off) return 0;
    const typing = l.lineFx === 'typing' ? lineLen(l) / (l.cps || 14) : l.dur;
    return (l.autoT || 0) + typing;
  }

  /* 대사 레이어가 없으면 캐릭터 이름 위에 추가 */
  function ensureLine() {
    if (find('charLine') || !find('charName')) return;
    const nm = find('charName'), st = charStars();
    const l = GM.Layers.makeText({ name: '캐릭터 대사', role: 'charLine', text: '“앞으로 잘 부탁해!”', game: 'char', mode: 'single',
      lineFx: 'typing', cps: 14, anim: 'fade', dur: 0.01, autoT: (st && st.autoT || 0.9) + 0.2 * S.gacha.stars + 0.3 });
    Object.assign(l.font, { family: GM.FontList.defaults.body, weight: 400, size: 52 });
    l.stroke1.on = false; l.stroke2.on = false;
    l.fill = JSON.parse(JSON.stringify(nm.fill)); l.shadow = JSON.parse(JSON.stringify(nm.shadow));
    S.layers.splice(S.layers.indexOf(nm) + 1, 0, l);
    placeLine(LAYOUTS.right);
  }

  function placeLine(L) {
    const l = find('charLine'), { w, h } = S.stage;
    if (l && L && L.line) { l.x = Math.round(w * L.line[0]); l.y = Math.round(h * L.line[1]); }
  }

  GM.Char = { draw, measure, LINE_FX, setLineFx, lineView, lineEnd, ensureLine, ENTRANCES, setEntrance, THEMES, LAYOUTS, applyTheme, applyLayout, ensureLayers, find, charStars };
})();
