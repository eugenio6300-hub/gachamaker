/* 왼쪽 탭: 10연 모드 - 성급 범위, 성급별 별 색/기본 일러, 10장의 성급·일러·나오는 순서 */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;

  const T = () => S.gacha.ten;
  const range = () => { const r = []; for (let n = T().min; n <= T().max; n++) r.push(n); return r; };

  function apply() { GM.Reveal.sync(true); GM.emit('structure'); GM.emit('time'); GM.emit('render'); }

  function select(items, value, onChange, disabled) {
    const s = el('select', { disabled: disabled || null }, items.map((o) => el('option', { value: o.v, text: o.l })));
    s.value = value;
    s.addEventListener('change', () => onChange(s.value));
    return s;
  }
  const starItems = (list) => list.map((n) => ({ v: n, l: n + '성' }));
  const btn = (text, fn, cls, title) => el('button', { class: 'btn ' + (cls || 'xs'), text, title, onclick: fn });
  const upload = (cb) => pickFile('image/*', async (f) => { cb('asset:' + (await GM.Assets.addFile(f))); apply(); });

  function thumb(ref, n) {
    const url = GM.Assets.getUrl(ref);
    if (url) return el('img', { class: 'tthumb', src: url });
    return el('div', { class: 'tthumb empty', text: n + '★', style: `background:${GM.Rarity.get(n).c2}` });
  }

  /* 뽑기 방식 변경 (카드 모드 탭에서도 씀) */
  function setMode(v) {
    S.gacha.mode = v;
    if (v === 'ten') S.gacha.game = 'card'; // 10연은 카드형만
    const btns = S.layers.filter((l) => l.type === 'button');
    const want = btns.find((b) => (v === 'ten' ? /10/ : /^1회|^1 /).test(b.text)); // 맞는 뽑기 버튼을 누르는 버튼으로
    if (want) btns.forEach((b) => { b.press = b === want; });
    apply();
  }

  function setRange(key, v) {
    T()[key] = +v;
    if (T().min > T().max) { if (key === 'min') T().max = T().min; else T().min = T().max; }
    T().slots.forEach((s) => { s.stars = GM.clamp(s.stars, T().min, T().max); });
    apply();
  }

  function rarityRows() {
    const pack = S.iconPack.starStyle !== 'builtin';
    return range().map((n) => el('div', { class: 'trow' },
      el('img', { class: 'ticon', src: GM.Assets.getUrl('slot:star' + n) }),
      el('span', { class: 'tlab', text: n + '성' }),
      GM.IconPack.isCustom(S.iconPack.starStyle)
        ? (() => { const cc = S.iconPack.custom['star' + n], i = el('input', { type: 'color', value: cc.c1, class: 'tcol', title: '심플 별 색 (그라데이션은 아이콘 탭에서)' });
          i.addEventListener('input', () => { cc.c1 = i.value; GM.emit('render'); }); i.addEventListener('change', apply); return i; })()
        : select(GM.IconPack.COLORS.map((c) => ({ v: c, l: c })), S.iconPack.starColors['star' + n], (v) => { S.iconPack.starColors['star' + n] = v; apply(); }, !pack),
      thumb(T().art[n], n),
      btn('일러', () => upload((r) => { T().art[n] = r; }), 'xs', n + '성 카드에 공통으로 쓸 일러'),
      T().art[n] ? GM.Crop.button(() => T().art[n], (r) => { T().art[n] = r; apply(); }, '✂') : null,
      T().art[n] ? btn('✕', () => { delete T().art[n]; apply(); }) : null));
  }

  function slotRows() {
    const S10 = T().slots, move = (i, d) => { const j = i + d; if (j < 0 || j >= S10.length) return; [S10[i], S10[j]] = [S10[j], S10[i]]; apply(); };
    return S10.map((s, i) => el('div', { class: 'trow' },
      el('span', { class: 'tnum', text: String(i + 1) }),
      select(starItems(range()), s.stars, (v) => { s.stars = +v; apply(); }),
      thumb(s.art || T().art[s.stars], s.stars),
      btn('일러', () => upload((r) => { s.art = r; }), 'xs', '이 카드만의 일러'),
      s.art ? GM.Crop.button(() => s.art, (r) => { s.art = r; apply(); }, '✂') : null,
      s.art ? btn('✕', () => { s.art = null; apply(); }, 'xs', '성급 기본 일러로 되돌리기') : null,
      btn('▲', () => move(i, -1)), btn('▼', () => move(i, 1))));
  }

  /* 단독 공개 설정 + 공개될 카드 이름 */
  function soloRows() {
    const t = T(), dur = el('input', { type: 'number', min: 1, max: 10, step: 0.1, value: t.soloDur });
    dur.addEventListener('change', () => { t.soloDur = GM.clamp(+dur.value || 2.8, 1, 10); apply(); });
    const on = el('input', { type: 'checkbox' });
    on.checked = t.solo;
    on.addEventListener('change', () => { t.solo = on.checked; apply(); });
    const rows = [
      el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '최고 성급 단독 공개' }), on),
      el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '한 장당 시간(초)' }), dur),
    ];
    if (!t.solo) return rows;
    GM.TenSolo.cards().forEach((c) => {
      const inp = el('input', { type: 'text', value: c.name || '', placeholder: '비우면 단발 모드의 카드 이름' });
      inp.addEventListener('input', () => { c.name = inp.value; GM.Fonts.ensure({ font: (S.layers.find((l) => l.role === 'name') || { font: { family: GM.FontList.defaults.body, weight: 700 } }).font, text: inp.value }); GM.emit('render'); });
      inp.addEventListener('change', () => GM.Store.save());
      rows.push(el('label', { class: 'frow' }, el('span', { class: 'flabel', text: (T().slots.indexOf(c) + 1) + '번 이름' }), inp));
    });
    rows.push(el('div', { class: 'hint', text: '최고 성급 카드가 나오는 순서대로 한 장씩 화면 가득 공개된 뒤 격자로 넘어갑니다. 이름/별의 위치와 글꼴은 단발 모드의 "카드 이름", "별 줄" 레이어를 따릅니다.' }));
    return rows;
  }

  function build() {
    const root = el('div', { class: 'panel' });

    function refresh() {
      const all = [3, 4, 5, 6], t = T();
      const sortUp = () => { t.slots.sort((a, b) => a.stars - b.stars); apply(); };
      const shuffle = () => { for (let i = t.slots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t.slots[i], t.slots[j]] = [t.slots[j], t.slots[i]]; } apply(); };
      const topLast = () => { const top = GM.Ten.topStars(); t.slots.sort((a, b) => (a.stars === top) - (b.stars === top)); apply(); };
      const per = el('input', { type: 'number', min: 0.05, max: 1, step: 0.01, value: t.per });
      per.addEventListener('change', () => { t.per = GM.clamp(+per.value || 0.18, 0.05, 1); apply(); });

      root.replaceChildren(...[
        el('h4', { text: '뽑기 방식' }),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '방식' }),
          select([{ v: 'single', l: '단발 (1장)' }, { v: 'ten', l: '10연 (10장)' }], S.gacha.mode, setMode)),
        btn('▶ 처음부터 재생', () => { GM.Timeline.pause(); S.time = 0; GM.Timeline.play(); }, 'primary'),
        el('h4', { text: '성급 범위' }),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '최저 성급' }), select(starItems(all), t.min, (v) => setRange('min', v))),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '최고 성급' }), select(starItems(all), t.max, (v) => setRange('max', v))),
        el('h4', { text: '성급별 별 색 / 기본 일러' }),
        ...rarityRows(),
        S.iconPack.starStyle === 'builtin' ? el('div', { class: 'hint', text: '별 색을 고르려면 아이콘 탭에서 별 스타일을 아이콘 팩으로 바꿔주세요.' }) : null,
        el('h4', { text: '결과 10장 (위에서부터 나오는 순서)' }),
        ...slotRows(),
        el('div', { class: 'btnrow' }, btn('낮은 성급부터', sortUp, 'sm'), btn('무작위 섞기', shuffle, 'sm'), btn('최고 성급 맨 뒤로', topLast, 'sm')),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '카드 등장 간격(초)' }), per),
        el('h4', { text: '단독 공개' }),
        ...soloRows(),
        el('div', { class: 'hint', text: '카드 일러는 "이 카드 일러 > 성급 기본 일러" 순으로 쓰입니다. 전환 연출의 색은 결과 중 가장 높은 성급의 색을 따라갑니다. 격자 위치/크기는 레이어 탭의 "10연 결과" 레이어로 조정합니다. 10연 결과 화면의 배경은 화면 탭의 배경(색/이미지)을 씁니다.' }),
      ].filter(Boolean));
    }

    GM.on('structure', refresh);
    refresh();
    return { root, refresh };
  }

  GM.PanelTen = { build, setMode };
})();
