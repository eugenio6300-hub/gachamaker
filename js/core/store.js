/* 프로젝트 자동 저장/불러오기 (설정 JSON은 localStorage, 이미지/폰트 파일은 IndexedDB) */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const KEY = 'gachamaker.project.v4';
  let timer = 0;

  function sample() {
    // 레이어 순서(아래→위): 카드 일러스트 / 대사 / 카드 이름 / 별 줄. 위치는 1920x1080 기준
    const card = GM.Layers.makeCard();

    const quote = GM.Layers.makeText({ name: '대사', role: 'quote', text: '“캐릭터 한마디”', anim: 'fade', dur: 0.6, anchor: 'quote', autoT: 0.3, autoEnd: 0 });
    Object.assign(quote.font, { family: GM.FontList.defaults.body, weight: 400, size: 84 });
    quote.fill = { mode: 'solid', c1: '#111111', c2: '#111111' };
    quote.stroke1.on = false; quote.stroke2.on = false; quote.shadow.on = false;

    const name = GM.Layers.makeText({ name: '카드 이름', role: 'name', text: '「캐릭터」카드 이름', x: 1380, y: 750, anim: 'slideUp', dur: 0.5, autoT: 0.5 });
    Object.assign(name.font, { family: GM.FontList.defaults.body, weight: 700, size: 66 });
    name.fill = { mode: 'solid', c1: '#ffffff', c2: '#ffffff' };
    name.stroke1.on = false; name.stroke2.on = false;
    Object.assign(name.shadow, { on: true, a: 0.5, blur: 8, x: 0, y: 3 });

    const stars = GM.Layers.makeStars({ x: 1400, y: 880 });
    S.layers = [...lobbySample(), card, quote, name, stars];
    GM.Reveal.sync(true);
  }

  /* 대기 화면 샘플: 배너 / 타이틀 / 보유 재화 / 뽑기 버튼 2개 */
  function lobbySample() {
    const lob = { phase: 'lobby', anim: 'none' };
    const bg = GM.Layers.makeCard(Object.assign({ name: '배너 일러스트', role: 'lobbyBg', shine: false, placeholder: '대기 화면 배너 일러스트를 올려주세요' }, lob));
    delete bg.autoT;
    const title = GM.Layers.makeTypo(GM.TypoStore.sample().id, Object.assign({ name: '배너 타이틀', x: 560, y: 190, scale: 0.85 }, lob));
    const icon = GM.Layers.makeImage('slot:cur1', '보유 재화 아이콘', Object.assign({ x: 1530, y: 70, scale: 0.26 }, lob));
    const amount = GM.Layers.makeText(Object.assign({ name: '보유 재화', text: '12,000', x: 1690, y: 72 }, lob));
    Object.assign(amount.font, { family: GM.FontList.defaults.body, weight: 700, size: 52 });
    amount.fill = { mode: 'solid', c1: '#ffffff', c2: '#ffffff' }; amount.stroke2.on = false;
    Object.assign(amount.stroke1, { w: 8, c: '#1b1f3a' }); amount.shadow.on = false;
    const b1 = GM.Layers.makeButton({ name: '1회 뽑기 버튼', x: 1280, y: 950, press: true });
    const b10 = GM.Layers.makeButton({ name: '10회 뽑기 버튼', text: '10회 뽑기', cost: '3,000', x: 1690, y: 950, c1: '#ffe27a', c2: '#ff9d1a', tc: '#5a2a00' });
    return [bg, title, icon, amount, b1, b10];
  }

  function snapshot() {
    return JSON.stringify({ stage: S.stage, bg: S.bg, layers: S.layers, slots: S.slots, iconPack: S.iconPack, typos: S.typos, bgLib: S.bgLib, texLib: S.texLib, theme: S.theme, localFonts: S.localFonts, duration: S.duration, gacha: S.gacha });
  }

  function save() {
    if (S.playing) return;
    clearTimeout(timer);
    timer = setTimeout(() => { try { localStorage.setItem(KEY, snapshot()); } catch (e) { /* 용량 초과 등 무시 */ } }, 500);
  }

  async function init() {
    await GM.Assets.restore();
    await GM.Fonts.restoreLocal();
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* 무시 */ }
    if (raw) {
      try {
        const d = JSON.parse(raw);
        const base = GM.defaultState();
        Object.assign(S, base, d);
        const ip = d.iconPack || {};
        S.iconPack = { starStyle: ip.starStyle || base.iconPack.starStyle, starColors: Object.assign(base.iconPack.starColors, ip.starColors), cur: Object.assign(base.iconPack.cur, ip.cur), custom: Object.assign(base.iconPack.custom, ip.custom) };
        const dg = d.gacha || {};
        const ten = Object.assign({}, base.gacha.ten, dg.ten);
        ten.slots.forEach((s) => { if (s.name === undefined) s.name = ''; });
        S.gacha = Object.assign({}, base.gacha, dg, { quote: Object.assign({}, base.gacha.quote, dg.quote), lobby: Object.assign({}, base.gacha.lobby, dg.lobby), ten });
        GM.Reveal.sync(false);
        S.time = S.duration;
        S.selectedId = null;
        // 폰트 목록이 바뀌었을 때: 목록에 없는 폰트는 기본 폰트로
        S.layers.forEach((l) => { if (l.font) GM.Fonts.migrate(l.font, l.role || l.type === 'button' ? 'body' : 'title'); });
        S.typos.forEach((t) => t.blocks.forEach((b) => b.font && GM.Fonts.migrate(b.font, 'title')));
        return;
      } catch (e) { /* 깨진 저장본이면 샘플로 */ }
    }
    sample();
    S.time = S.duration;
  }

  function reset() { try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ } location.reload(); }

  GM.on('render', save); GM.on('structure', save);
  GM.Store = { init, save, reset };
})();
