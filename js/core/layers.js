/* 레이어 생성/선택/정렬 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  const common = (type, name) => ({
    id: GM.uid('l'), type, name,
    x: S.stage.w / 2, y: S.stage.h / 2,
    scale: 1, rotation: 0, opacity: 1, flip: false,
    anim: 'none', t0: 0, dur: 0.6,
  });

  function makeText(over) {
    return Object.assign(common('text', '텍스트'), {
      text: 'GACHA',
      font: { family: GM.FontList.defaults.title, weight: 400, size: 160, letter: 0, lineH: 1.15, skew: 0 },
      fill: { mode: 'gradient', c1: '#ffffff', c2: '#ffd34d' },
      stroke1: { on: true, w: 12, c: '#3b1a78' },
      stroke2: { on: true, w: 26, c: '#ffffff' },
      shadow: { on: true, c: '#000000', a: 0.5, blur: 14, x: 0, y: 8 },
      bg: GM.Typo.defaultBg(), // 글자 배경(형광펜)
      anim: 'pop',
    }, over || {});
  }

  function makeImage(ref, name, over) {
    const l = Object.assign(common('image', name || '이미지'), { ref });
    const img = GM.Assets.getImage(ref);
    if (img) l.scale = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
    return Object.assign(l, over || {});
  }

  function makeCard(over) {
    return Object.assign(common('card', '카드 일러스트'), {
      art: null, artScale: 1, artX: 0, artY: 0, frameRef: null, shine: true,
      anim: 'settle', dur: 0.7, autoT: 0, // autoT: 연출의 카드 공개 시각 + 이 값
    }, over || {});
  }

  function makeStars(over) {
    return Object.assign(common('stars', '별 줄'), { size: 130, gap: 12, per: 0.2, anim: 'none', autoT: 0.9 }, over || {});
  }

  function makeButton(over) {
    return Object.assign(common('button', '뽑기 버튼'), {
      text: '1회 뽑기', cost: '300', costSlot: 'cur1',
      w: 380, h: 140, radius: 28, c1: '#7fd3ff', c2: '#2f6fe0', tc: '#ffffff',
      font: { family: GM.FontList.defaults.body, weight: 700 }, press: false,
      anim: 'none', phase: 'lobby',
    }, over || {});
  }

  function makeTen(over) {
    return Object.assign(common('tengrid', '10연 결과'), { anim: 'none', autoT: 0, mode: 'ten' }, over || {});
  }

  function makeTypo(typoId, over) {
    const t = GM.TypoStore.get(typoId);
    return Object.assign(common('typo', t ? t.name : '타이포'), { typoId, anim: 'pop' }, over || {});
  }

  function makeChar(over) {
    return Object.assign(common('char', '캐릭터 스탠딩'), { ref: null, role: 'charArt', entrance: 'slideR', anim: 'slideIn', dur: 0.6, autoT: 0.15 }, over || {});
  }

  /* 포지션 아이콘: pos = ranged/melee/tank/healer/support/none, style = glyph(아이콘형)/badge(배지형) */
  function makeRoleIcon(over) {
    return Object.assign(common('roleicon', '포지션 아이콘'), { pos: 'ranged', style: 'badge', color: '#e8453c', size: 110, shadow: true, anim: 'pop', dur: 0.4, autoT: 0.55 }, over || {});
  }

  /* ===== 위치 초기화 =====
     home = 처음 위치(위치/크기/회전/반전). 레이어·타이포 블록 공통 */
  const POS = ['x', 'y', 'scale', 'rotation', 'flip'];
  function ensureHome(l) { if (l && !l.home) l.home = Object.fromEntries(POS.map((k) => [k, l[k]])); }
  function resetPos(l) {
    if (!l || !l.home) return;
    POS.forEach((k) => { if (l.home[k] !== undefined) l[k] = l.home[k]; });
    GM.emit('props'); GM.emit('typo-props'); GM.emit('render');
  }

  const get = (id) => S.layers.find((l) => l.id === id) || null;
  const selected = () => get(S.selectedId);

  function select(id) {
    if (S.selectedId !== id) { S.selectedId = id; GM.emit('select'); }
    GM.emit('render');
  }

  function add(layer) {
    S.layers.push(layer);
    ensureHome(layer);
    S.selectedId = layer.id;
    GM.emit('structure');
    GM.emit('select');
    if (layer.type === 'text' || layer.type === 'button') GM.Fonts.ensure(layer);
  }

  function remove(id) {
    const i = S.layers.findIndex((l) => l.id === id);
    if (i < 0) return;
    S.layers.splice(i, 1);
    S.selectedId = S.layers.length ? S.layers[Math.min(i, S.layers.length - 1)].id : null;
    GM.emit('structure'); GM.emit('select');
  }

  function move(id, dir) { // dir: +1 위로(앞), -1 아래로(뒤)
    const i = S.layers.findIndex((l) => l.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= S.layers.length) return;
    [S.layers[i], S.layers[j]] = [S.layers[j], S.layers[i]];
    GM.emit('structure');
  }

  function duplicate(id) {
    const l = get(id);
    if (!l) return;
    const c = JSON.parse(JSON.stringify(l));
    c.id = GM.uid('l'); c.name = l.name + ' 복사'; c.x += 40; c.y += 40;
    add(c);
  }

  GM.Layers = { makeText, makeImage, makeCard, makeStars, makeButton, makeTen, makeTypo, makeChar, makeRoleIcon, ensureHome, resetPos, get, selected, select, add, remove, move, duplicate };
})();
