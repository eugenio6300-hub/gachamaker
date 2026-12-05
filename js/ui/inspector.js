/* 오른쪽: 선택 레이어 속성 편집 (공통 / 등장 모션 / 글자 / 채우기 / 외곽선 / 그림자) */
(function () {
  const GM = window.GM;
  const { el, Fields, section } = GM.UI;
  const S = GM.State;

  const ANIMS = [
    { v: 'none', l: '없음(항상 표시)' }, { v: 'fade', l: '페이드 인' }, { v: 'pop', l: '팝(튀어나옴)' },
    { v: 'slideUp', l: '아래서 올라옴' }, { v: 'zoomOut', l: '크게 → 제자리' },
    { v: 'settle', l: '살짝 줌아웃(카드 공개용)' },
    { v: 'slideIn', l: '오른쪽에서 들어옴' }, { v: 'slideInL', l: '왼쪽에서 들어옴' }, { v: 'dash', l: '멀리서 빠르게 들어옴' },
    { v: 'riseUp', l: '아래에서 솟아오름' }, { v: 'drop', l: '위에서 떨어져 튕김' }, { v: 'zoomSoft', l: '살짝 크게 → 제자리' },
  ];

  function commonSecs(F, l) {
    return [
      section('위치 / 변형', !GM.PanelLayers.isMobile(), // 모바일은 접어서 글자 편집이 바로 보이게
        F.text('이름', { silent: true, get: () => l.name, set: (v) => { l.name = v; GM.emit('names'); } }),
        F.num('X', { get: () => l.x, set: (v) => { l.x = v; } }),
        F.num('Y', { get: () => l.y, set: (v) => { l.y = v; } }),
        F.num('크기 배율', { step: 0.05, min: 0.05, get: () => l.scale, set: (v) => { l.scale = v; } }),
        F.num('회전(°)', { get: () => l.rotation, set: (v) => { l.rotation = v; } }),
        F.num('투명도', { step: 0.05, min: 0, max: 1, get: () => l.opacity, set: (v) => { l.opacity = v; } }),
        F.check('좌우 반전', { get: () => l.flip, set: (v) => { l.flip = v; } }),
        el('button', { class: 'btn sm', text: '↺ 위치 초기화', title: '처음 위치·크기·회전으로', onclick: () => { GM.Layers.resetPos(l); F.refresh(); } })),
      section('등장 모션', false,
        F.select('종류', { str: true, items: ANIMS, get: () => l.anim, set: (v) => { l.anim = v; } }),
        F.num('시작(초)', { step: 0.1, min: 0, get: () => l.t0, set: (v) => { l.t0 = v; delete l.autoT; } }), // 직접 바꾸면 연출 자동 타이밍 해제
        F.num('길이(초)', { step: 0.1, min: 0.1, get: () => l.dur, set: (v) => { l.dur = v; } })),
    ];
  }

  function fontRow(F, l) {
    const groups = [{ label: '폰트 목록', items: GM.Fonts.GOOGLE.map((g) => ({ v: g.f, l: g.n })) }];
    if (S.localFonts.length) groups.push({ label: '내 폰트(업로드)', items: S.localFonts.map((x) => ({ v: x.family, l: x.family })) });
    const sel = F.select('폰트', { str: true, groups, get: () => l.font.family, set: (v) => setFamily(v) });
    function setFamily(v) {
      l.font.family = v;
      l.font.weight = GM.Fonts.snapWeight(v, l.font.weight);
      GM.Fonts.ensure(l);
      GM.emit('structure'); // 굵기 목록 갱신을 위해 인스펙터 재생성
    }
    const step = (d) => {
      const all = GM.Fonts.allFamilies();
      const i = all.indexOf(l.font.family);
      setFamily(all[(i + d + all.length) % all.length]);
    };
    const nav = el('div', { class: 'btnrow' },
      el('button', { class: 'btn sm', text: '◀ 이전 폰트', onclick: () => step(-1) }),
      el('button', { class: 'btn sm', text: '다음 폰트 ▶', onclick: () => step(1) }),
      el('button', { class: 'btn sm', text: '내 폰트 올리기', onclick: () => GM.UI.pickFile('.ttf,.otf,.woff,.woff2', async (f) => {
        const fam = await GM.Fonts.addLocalFile(f);
        l.font.family = fam; l.font.weight = 400; GM.emit('structure');
      }) }));
    return [sel, nav];
  }

  function textSecs(F, l) {
    let timer = 0;
    const ensureSoon = () => { clearTimeout(timer); timer = setTimeout(() => GM.Fonts.ensure(l), 250); };
    const color = (label, o) => F.color(label, o);
    if (!l.bg) l.bg = GM.Typo.defaultBg(); // 이전 버전에서 만든 글자
    /* 자주 쓰는 색 바로 고르기 (단색으로 바뀜) */
    const SW = ['#ffffff', '#111111', '#ffe14d', '#ff9d1a', '#ff4d8d', '#b06cf2', '#5cb3f5', '#3fc06a'];
    const swatches = el('div', { class: 'swatches' }, SW.map((c) => el('button', { class: 'sw', title: c, style: `background:${c}`,
      onclick: () => { l.fill.mode = 'solid'; l.fill.c1 = c; F.refresh(); GM.emit('render'); } })));
    return [
      section('글자', true,
        F.area('내용', { get: () => l.text, set: (v) => { l.text = v; ensureSoon(); } }),
        ...fontRow(F, l),
        F.select('굵기', { items: GM.Fonts.weightsFor(l.font.family).map((w) => ({ v: w, l: String(w) })),
          get: () => l.font.weight, set: (v) => { l.font.weight = v; GM.Fonts.ensure(l); } }),
        F.num('크기(px)', { min: 10, max: 600, get: () => l.font.size, set: (v) => { l.font.size = v; } }),
        F.num('자간', { min: -20, max: 100, get: () => l.font.letter, set: (v) => { l.font.letter = v; } }),
        F.num('줄 간격', { step: 0.05, min: 0.5, max: 3, get: () => l.font.lineH, set: (v) => { l.font.lineH = v; } }),
        F.num('기울기(°)', { min: -45, max: 45, get: () => l.font.skew, set: (v) => { l.font.skew = v; } })),
      section('글자 색', true,
        swatches,
        F.select('방식', { str: true, items: [{ v: 'solid', l: '단색' }, { v: 'gradient', l: '위→아래 그라데이션' }],
          get: () => l.fill.mode, set: (v) => { l.fill.mode = v; } }),
        color('색 (위)', { get: () => l.fill.c1, set: (v) => { l.fill.c1 = v; } }),
        color('색 2 (아래, 그라데이션)', { get: () => l.fill.c2, set: (v) => { l.fill.c2 = v; } })),
      section('외곽선 (안쪽)', false,
        F.check('사용', { get: () => l.stroke1.on, set: (v) => { l.stroke1.on = v; } }),
        F.num('굵기', { min: 0, max: 80, get: () => l.stroke1.w, set: (v) => { l.stroke1.w = v; } }),
        color('색', { get: () => l.stroke1.c, set: (v) => { l.stroke1.c = v; } })),
      section('외곽선 (바깥, 더 굵게)', false,
        F.check('사용', { get: () => l.stroke2.on, set: (v) => { l.stroke2.on = v; } }),
        F.num('굵기', { min: 0, max: 120, get: () => l.stroke2.w, set: (v) => { l.stroke2.w = v; } }),
        color('색', { get: () => l.stroke2.c, set: (v) => { l.stroke2.c = v; } })),
      section('그림자', true,
        F.check('사용', { get: () => l.shadow.on, set: (v) => { l.shadow.on = v; } }),
        color('색', { get: () => l.shadow.c, set: (v) => { l.shadow.c = v; } }),
        F.num('진하기', { step: 0.05, min: 0, max: 1, get: () => l.shadow.a, set: (v) => { l.shadow.a = v; } }),
        F.num('번짐', { min: 0, max: 80, get: () => l.shadow.blur, set: (v) => { l.shadow.blur = v; } }),
        F.num('X 이동', { get: () => l.shadow.x, set: (v) => { l.shadow.x = v; } }),
        F.num('Y 이동', { get: () => l.shadow.y, set: (v) => { l.shadow.y = v; } })),
      section('글자 배경 (형광펜)', true,
        F.check('사용', { get: () => l.bg.on, set: (v) => { l.bg.on = v; } }),
        color('색', { get: () => l.bg.c, set: (v) => { l.bg.c = v; } }),
        F.num('투명도(%)', { min: 0, max: 100, get: () => l.bg.t, set: (v) => { l.bg.t = GM.clamp(v, 0, 100); } }),
        F.select('감싸는 방식', { str: true, items: [{ v: 'line', l: '줄마다 따로' }, { v: 'all', l: '전체를 하나로' }], get: () => l.bg.mode, set: (v) => { l.bg.mode = v; } }),
        F.num('가로 여백', { min: 0, max: 200, get: () => l.bg.px, set: (v) => { l.bg.px = v; } }),
        F.num('세로 여백', { min: -40, max: 200, get: () => l.bg.py, set: (v) => { l.bg.py = v; } }),
        F.num('모서리 둥글기', { min: 0, max: 200, get: () => l.bg.r, set: (v) => { l.bg.r = v; } }),
        el('div', { class: 'hint', text: '글자 뒤에 사각형을 깔아 형광펜처럼 감쌉니다. 글자는 항상 사각형 위에 옵니다. 투명도 0% = 불투명.' })),
    ];
  }

  function build(host) {
    let F = null;
    function rebuild() {
      host.replaceChildren();
      const l = GM.Layers.selected();
      if (!l) { F = null; host.append(el('div', { class: 'hint pad', text: '레이어를 선택하면 속성이 여기에 표시됩니다.' })); return; }
      F = Fields();
      const typeName = { text: '텍스트', typo: '타이포', char: '캐릭터 스탠딩', roleicon: '포지션 아이콘', card: '카드', stars: '별 줄', button: '뽑기 버튼', tengrid: '10연 결과', image: '이미지' }[l.type];
      host.append(el('h3', { class: 'insp-title', text: typeName + ' · ' + l.name }));
      const extra = l.type === 'text' ? [...textSecs(F, l), l.role ? null : GM.TypoEditor.convertSection(l)].filter(Boolean) // 대사/카드 이름은 연출 기능이 있어 변환 안 함
        : l.type === 'typo' ? GM.TypoEditor.layerSections(F, l)
        : l.type === 'char' ? GM.PanelChar.artSections(F, l) : l.type === 'card' ? GM.InspectorCard.sections(F, l)
        : l.type === 'stars' ? GM.InspectorCard.starSections(F, l)
        : l.type === 'button' ? GM.InspectorLobby.buttonSections(F, l) : [];
      const secs = [...commonSecs(F, l), ...extra, GM.Crop.sectionFor(l)].filter(Boolean);
      secs.forEach((s) => host.append(s));
    }
    GM.on('select', rebuild); GM.on('structure', rebuild);
    GM.on('props', () => F && F.refresh());
    rebuild();
  }

  GM.Inspector = { build, textSecs };
})();
