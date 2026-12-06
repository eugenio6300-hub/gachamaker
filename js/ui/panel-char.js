/* 왼쪽 탭: 캐릭터 모드 - 성급, 테마, 스탠딩 위치/크기, 캐릭터 이름, 별 줄, 배치 프리셋 */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;
  const C = () => GM.Char;

  function setGame(v) {
    S.gacha.game = v;
    if (v === 'char') S.gacha.mode = 'single'; // 캐릭터형은 단발
    GM.Reveal.sync(true);
    GM.emit('structure'); GM.emit('time'); GM.emit('render');
  }

  function build() {
    const root = el('div', { class: 'panel' });
    // 배경 효과 칸은 한 번만 만들고 다시 그릴 때 그대로 붙임 (js/ui/panel-fx.js)
    const texBox = GM.PanelFx.texture(() => C().find('charBg'));
    const frameBox = GM.PanelFx.frame(() => C().find('charBg'), () => C().find('charArt'));
    let ups = []; // 값 동기화 함수들 (캔버스에서 드래그할 때 숫자 갱신)

    /* 슬라이더 + 숫자 칸 한 줄 */
    function slider(label, get, set, min, max, step) {
      const r = el('input', { type: 'range', min, max, step: step || 1 }), n = el('input', { type: 'number', min, max, step: step || 1, class: 'snum' });
      const put = (v) => { if (isNaN(v)) return; set(v); GM.emit('render'); };
      r.addEventListener('input', () => { n.value = r.value; put(+r.value); });
      n.addEventListener('input', () => { r.value = n.value; put(+n.value); });
      ups.push(() => { const v = get(); if (v === undefined) return; r.value = v; if (document.activeElement !== n) n.value = Math.round(v * 100) / 100; });
      return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: label }), el('div', { class: 'srow' }, r, n));
    }
    const btn = (t, fn, cls) => el('button', { class: 'btn ' + (cls || 'sm'), text: t, onclick: fn });
    const resetBtn = (getL) => btn('↺ 위치 초기화', () => { GM.Layers.resetPos(getL()); ups.forEach((u) => u()); });
    const L = (role) => C().find(role) || {};
    const ST = () => C().charStars() || {};

    /* 포지션 아이콘: 종류 / 아이콘형·배지형 / 색 / 크기 / 위치 */
    function roleSection() {
      const R = GM.RoleIcon.find();
      if (!R) return [];
      const sel = (items, val, on) => { const s = el('select', {}, items.map(([v, t]) => el('option', { value: v, text: t }))); s.value = val; s.addEventListener('change', () => on(s.value)); return s; };
      const posSel = sel([['none', '없음']].concat(GM.RoleIcon.ROLES.map((r) => [r.v, r.l])), R.pos, (v) => { R.pos = v; GM.emit('structure'); GM.emit('render'); });
      const styleSel = sel([['badge', '배지형 (원 + 흰 아이콘)'], ['glyph', '아이콘형 (아이콘만)']], R.style, (v) => { R.style = v; GM.emit('render'); });
      const col = el('input', { type: 'color', value: R.color });
      col.addEventListener('input', () => { R.color = col.value; GM.emit('render'); });
      const SW = ['#e8453c', '#3a8fe0', '#f2b705', '#3fc06a', '#9b5de5', '#333a55', '#ffffff', '#111111'];
      const sw = el('div', { class: 'swatches' }, SW.map((c) => el('button', { class: 'sw', title: c, style: `background:${c}`, onclick: () => { R.color = c; col.value = c; GM.emit('render'); } })));
      const shadow = el('input', { type: 'checkbox' }); shadow.checked = !!R.shadow;
      shadow.addEventListener('change', () => { R.shadow = shadow.checked; GM.emit('render'); });
      const out = [el('h4', { text: '포지션 아이콘' }), el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '포지션' }), posSel)];
      if (R.pos === 'none') return out;
      return out.concat([
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '모양' }), styleSel),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: R.style === 'badge' ? '원 색' : '아이콘 색' }), col), sw,
        slider('크기', () => R.size, (v) => { R.size = v; }, 30, 400),
        slider('가로 위치', () => R.x, (v) => { R.x = v; }, 0, S.stage.w),
        slider('세로 위치', () => R.y, (v) => { R.y = v; }, 0, S.stage.h),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '그림자' }), shadow),
        el('div', { class: 'btnrow' }, btn('이름 왼쪽에 붙이기', () => GM.RoleIcon.snapToName(R)), resetBtn(() => R)),
      ]);
    }

    /* 캐릭터 대사: 사용 / 내용 / 연출(기본·타이핑·페이드) / 타이핑 속도 / 위치 / 크기 */
    function lineSection() {
      const ln = C().find('charLine');
      if (!ln) return [];
      const on = el('input', { type: 'checkbox' }); on.checked = !ln.off;
      on.addEventListener('change', () => { ln.off = !on.checked; GM.Reveal.sync(true); GM.emit('structure'); GM.emit('time'); GM.emit('render'); });
      const out = [el('h4', { text: '캐릭터 대사' }), el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '대사 사용' }), on)];
      if (ln.off) return out;
      const ta = el('textarea', { rows: 2 }); ta.value = ln.text;
      ta.addEventListener('input', () => { ln.text = ta.value; GM.Fonts.ensure(ln); GM.emit('render'); });
      ta.addEventListener('change', () => { GM.Reveal.sync(true); GM.emit('time'); }); // 타이핑 길이에 맞춰 연출 길이 갱신
      const fx = el('select', {}, Object.entries(C().LINE_FX).map(([k, f]) => el('option', { value: k, text: f.name })));
      fx.value = ln.lineFx || 'basic'; fx.addEventListener('change', () => C().setLineFx(ln, fx.value));
      return out.concat([
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '대사' }), ta),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '대사 연출' }), fx),
        ln.lineFx === 'typing' ? slider('타이핑 속도(글자/초)', () => ln.cps || 14, (v) => { ln.cps = v; S.duration = Math.round(GM.Reveal.timing().end * 10) / 10; GM.emit('time'); }, 3, 40) : null,
        slider('가로 위치', () => ln.x, (v) => { ln.x = v; }, 0, S.stage.w),
        slider('세로 위치', () => ln.y, (v) => { ln.y = v; }, 0, S.stage.h),
        slider('글자 크기', () => ln.font.size, (v) => { ln.font.size = v; }, 16, 200),
        resetBtn(() => ln),
        btn('▶ 대사 장면 보기', () => { GM.Timeline.pause(); S.time = Math.max(0, ln.t0 - 0.3); GM.Timeline.play(); }),
        el('div', { class: 'hint', text: '대사는 별이 다 나온 뒤에 시작합니다. 폰트·색·형광펜 배경 등은 레이어 탭의 "캐릭터 대사"에서 바꿉니다. 타이핑 속도를 바꾸면 연출 길이도 맞춰집니다.' }),
      ].filter(Boolean));
    }

    function refresh() {
      ups = [];
      const { w, h } = S.stage, nm = L('charName'), bg = L('charBg');
      const gameSel = el('select', {}, [el('option', { value: 'card', text: '카드형 (가로 카드 일러)' }), el('option', { value: 'char', text: '캐릭터형 (스탠딩 일러)' })]);
      gameSel.value = S.gacha.game; gameSel.addEventListener('change', () => setGame(gameSel.value));
      const starSel = el('select', {}, [3, 4, 5, 6].map((n) => el('option', { value: n, text: n + '성 (★' + n + ')' })));
      starSel.value = S.gacha.stars; starSel.addEventListener('change', () => { S.gacha.stars = +starSel.value; GM.Reveal.sync(true); GM.emit('structure'); GM.emit('time'); });
      const nameIn = el('input', { type: 'text', value: nm.text || '' });
      nameIn.addEventListener('input', () => { nm.text = nameIn.value; GM.Fonts.ensure(nm); GM.emit('render'); });
      const color = (k) => { const i = el('input', { type: 'color', value: bg.bgFill ? bg.bgFill[k] : '#ffffff' }); i.addEventListener('input', () => { bg.bgFill = Object.assign({}, bg.bgFill, { [k]: i.value }); S.gacha.charTheme = 'custom'; GM.emit('render'); }); return i; };

      root.replaceChildren(...[
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '게임 방식' }), gameSel),
        S.gacha.game !== 'char' ? el('div', { class: 'hint', text: '지금은 카드형입니다. "캐릭터형"으로 바꾸면 아래 설정이 화면에 나옵니다.' }) : null,
        btn('▶ 처음부터 재생', () => { GM.Timeline.pause(); S.time = 0; GM.Timeline.play(); }, 'primary'),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '성급' }), starSel),

        el('h4', { text: '테마 (배경 + 이름 표시 방식)' }),
        el('div', { class: 'btnrow' }, Object.entries(C().THEMES).map(([k, t]) => btn((S.gacha.charTheme === k ? '✓ ' : '') + t.name, () => C().applyTheme(k)))),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '배경 색 (위/아래)' }), el('div', { class: 'srow' }, color('c1'), color('c2'))),
        el('div', { class: 'btnrow' },
          btn('배경 이미지', () => pickFile('image/*', async (f) => { GM.BgImage.apply('char', await GM.BgImage.addToLibrary(f)); })),
          btn('내 배경에서 고르기·조정', () => { GM.PanelBg.setTarget('char'); document.querySelector('.tab[data-id=stage]').click(); }),
          bg.art ? btn('배경 이미지 제거', () => { bg.art = null; GM.emit('structure'); GM.emit('render'); }) : null),

        texBox, frameBox,

        el('h4', { text: '배치 프리셋' }),
        el('div', { class: 'btnrow' }, Object.entries(C().LAYOUTS).map(([k, t]) => btn(t.name, () => C().applyLayout(k)))),

        el('h4', { text: '캐릭터 등장 연출' }),
        (() => { const a = L('charArt'), s = el('select', {}, Object.entries(C().ENTRANCES).map(([k, e]) => el('option', { value: k, text: e.name })));
          s.value = a.entrance || 'slideR'; s.addEventListener('change', () => C().setEntrance(a, s.value));
          return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '등장 방식' }), s); })(),
        slider('등장 시간(초)', () => L('charArt').dur, (v) => { L('charArt').dur = v; }, 0.2, 3, 0.05),
        btn('▶ 등장 장면만 다시 보기', () => { GM.Timeline.pause(); S.time = Math.max(0, GM.Reveal.timing().cut - 0.1); GM.Timeline.play(); }),

        el('h4', { text: '캐릭터 스탠딩' }),
        el('div', { class: 'btnrow' },
          btn('스탠딩 일러 올리기 (투명 PNG)', () => pickFile('image/*', async (f) => { const a = L('charArt'); a.ref = 'asset:' + (await GM.Assets.addFile(f)); GM.emit('structure'); GM.emit('render'); })),
          L('charArt').ref ? GM.Crop.button(() => L('charArt').ref, (r) => { L('charArt').ref = r; }) : null,
          L('charArt').ref ? btn('제거', () => { L('charArt').ref = null; GM.emit('structure'); GM.emit('render'); }) : null),
        slider('가로 위치', () => L('charArt').x, (v) => { L('charArt').x = v; }, 0, w),
        slider('세로 위치', () => L('charArt').y, (v) => { L('charArt').y = v; }, 0, h),
        slider('크기', () => L('charArt').scale, (v) => { L('charArt').scale = v; }, 0.1, 3, 0.01),
        resetBtn(() => C().find('charArt')),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '좌우 반전' }),
          (() => { const c = el('input', { type: 'checkbox' }); c.checked = !!L('charArt').flip; c.addEventListener('change', () => { L('charArt').flip = c.checked; GM.emit('render'); }); return c; })()),

        ...roleSection(),

        el('h4', { text: '캐릭터 이름' }),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '이름' }), nameIn),
        slider('가로 위치', () => nm.x, (v) => { nm.x = v; }, 0, w),
        slider('세로 위치', () => nm.y, (v) => { nm.y = v; }, 0, h),
        slider('글자 크기', () => nm.font && nm.font.size, (v) => { nm.font.size = v; }, 20, 300),
        resetBtn(() => C().find('charName')),

        ...lineSection(),

        el('h4', { text: '별 줄' }),
        slider('가로 위치', () => ST().x, (v) => { ST().x = v; }, 0, w),
        slider('세로 위치', () => ST().y, (v) => { ST().y = v; }, 0, h),
        slider('별 크기', () => ST().size, (v) => { ST().size = v; }, 20, 300),
        slider('별 간격', () => ST().gap, (v) => { ST().gap = v; }, -60, 80),
        resetBtn(() => C().charStars()),
        el('div', { class: 'hint', text: '캔버스에서 캐릭터, 이름, 별을 직접 드래그해도 됩니다. 폰트, 색, 외곽선, 그림자, 형광펜 배경 같은 세부 설정은 레이어 탭에서 "캐릭터 이름"을 선택해 바꿉니다.' }),
      ].filter(Boolean));
      ups.forEach((u) => u());
    }

    GM.on('structure', refresh);
    GM.on('props', () => ups.forEach((u) => u()));
    refresh();
    return { root, refresh };
  }

  /* 인스펙터: 캐릭터 스탠딩 레이어 */
  function artSections(F, l) {
    return [GM.UI.section('스탠딩 일러', true,
      el('div', { class: 'btnrow' },
        el('button', { class: 'btn sm', text: '일러 교체 (투명 PNG)', onclick: () => pickFile('image/*', async (f) => { l.ref = 'asset:' + (await GM.Assets.addFile(f)); GM.emit('structure'); GM.emit('render'); }) })),
      el('div', { class: 'hint', text: '배경이 투명한 PNG를 권장합니다. 위치·크기는 위 "위치 / 변형"이나 캐릭터 탭에서 조정합니다.' }))];
  }

  GM.PanelChar = { build, setGame, artSections };
})();
