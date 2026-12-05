/* 전체 테마 프리셋: 뽑기 버튼 색 + 화면 모든 글자의 글씨체 + 타이틀 글자 색을 한 번에 바꿈
   (이미지·배경·아이콘은 그대로) 적용 직전 상태를 기억해 한 번 되돌릴 수 있음 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  /* title = 타이틀·큰 글자 / body = 대사·이름·버튼·숫자 / accent = 타이포의 장식 글자
     btn1 = 1회(첫 번째) 버튼, btn2 = 10회(두 번째) 버튼: [위 색, 아래 색, 글자색]
     titleFill = 타이틀 글자 [위, 아래], stroke1 = 안쪽 외곽선, stroke2 = 바깥 외곽선 */
  const THEMES = [
    { key: 'basic', name: '기본', title: 'Ria', body: 'NexonMaplestory', accent: 'ClimateCrisisKorean',
      btn1: ['#7fd3ff', '#2f6fe0', '#ffffff'], btn2: ['#ffe27a', '#ff9d1a', '#5a2a00'], titleFill: ['#ffffff', '#ffd34d'], stroke1: '#3b1a78', stroke2: '#ffffff' },
    { key: 'cute', name: '큐트 팝', title: 'YFavorite', body: 'YFavorite', accent: 'RixInuaridurine',
      btn1: ['#b8f3e4', '#4fd1b0', '#ffffff'], btn2: ['#ffc2dc', '#ff6fa8', '#ffffff'], titleFill: ['#ffffff', '#ffd0e4'], stroke1: '#ff5c9a', stroke2: '#ffffff' },
    { key: 'fantasy', name: '판타지', title: 'PyeongchangPeace', body: 'NexonMaplestory', accent: 'SchoolSafetyStarrySky',
      btn1: ['#b9a2ff', '#5b3cc4', '#fff6d8'], btn2: ['#ffe9a8', '#d49a1e', '#3d2400'], titleFill: ['#fffbe8', '#f4c95d'], stroke1: '#4a2a7a', stroke2: '#fff3c4' },
    { key: 'cyber', name: '사이버 네온', title: 'ClimateCrisisKorean', body: 'Mona10', accent: 'Mona10',
      btn1: ['#3ff3ff', '#1a6cff', '#0a0a1a'], btn2: ['#ff7af0', '#b51cff', '#ffffff'], titleFill: ['#e8fdff', '#3ff3ff'], stroke1: '#ff3fd8', stroke2: '#120028' },
    { key: 'pixel', name: '레트로 픽셀', title: 'Mona10', body: 'Mona10', accent: 'Mona10',
      btn1: ['#8be36b', '#3c9a2e', '#ffffff'], btn2: ['#ffb347', '#e0661a', '#ffffff'], titleFill: ['#fff07a', '#ffb000'], stroke1: '#3a1f00', stroke2: '#ffffff' },
    { key: 'mono', name: '시크 모노', title: 'PartialSans', body: 'EllisDigitalCoding', accent: 'PartialSans',
      btn1: ['#ffffff', '#d9d9d9', '#111111'], btn2: ['#3a3a3a', '#0e0e0e', '#ffffff'], titleFill: ['#ffffff', '#cfcfcf'], stroke1: '#111111', stroke2: '#ffffff' },
    { key: 'military', name: '밀리터리', title: 'ClimateCrisisKorean', body: 'EllisDigitalCoding', accent: 'EllisDigitalCoding',
      btn1: ['#a8b36a', '#5a6332', '#f4f1d8'], btn2: ['#f2d24a', '#b08a10', '#1a1a10'], titleFill: ['#f4f1d8', '#c9c28a'], stroke1: '#2c3318', stroke2: '#f2d24a' },
  ];

  let undo = null; // 적용 직전 상태 (한 번만 되돌리기)

  const setFont = (font, family) => { font.family = family; font.weight = GM.Fonts.snapWeight(family, font.weight || 400); };

  /* 텍스트 레이어가 타이틀(큰 글자)인지 본문인지 */
  const isBody = (l) => !!l.role || (l.font && l.font.size < 70);

  function apply(key) {
    const T = THEMES.find((t) => t.key === key);
    if (!T) return;
    undo = JSON.stringify({ layers: S.layers, typos: S.typos });
    // 뽑기 버튼: 1회(첫 번째), 10회(두 번째) 색 + 글씨체
    S.layers.filter((l) => l.type === 'button').forEach((b, i) => {
      const c = i === 0 ? T.btn1 : T.btn2;
      b.c1 = c[0]; b.c2 = c[1]; b.tc = c[2];
      b.font.family = T.body; b.font.weight = GM.Fonts.snapWeight(T.body, 700);
    });
    // 화면의 글자 레이어
    S.layers.filter((l) => l.type === 'text').forEach((l) => {
      if (isBody(l)) { setFont(l.font, T.body); return; }
      setFont(l.font, T.title);
      l.fill = { mode: 'gradient', c1: T.titleFill[0], c2: T.titleFill[1] };
      if (l.stroke1) l.stroke1.c = T.stroke1;
      if (l.stroke2) l.stroke2.c = T.stroke2;
    });
    // 타이포 편집기의 글자 블록: 반투명 장식 글자는 accent, 나머지는 title
    S.typos.forEach((t) => t.blocks.filter((b) => b.type === 'text').forEach((b) => {
      if (b.opacity < 1) { setFont(b.font, T.accent); return; }
      setFont(b.font, T.title);
      if (b.fill && b.fill.mode === 'gradient' && b.name !== '배지') { b.fill.c1 = T.titleFill[0]; b.fill.c2 = T.titleFill[1]; }
      if (b.stroke1) b.stroke1.c = T.stroke1;
    }));
    S.theme = key;
    GM.Fonts.ensureAll();
    GM.emit('structure'); GM.emit('render'); GM.Store.save();
  }

  function revert() {
    if (!undo) return false;
    const d = JSON.parse(undo);
    S.layers = d.layers; S.typos = d.typos; undo = null; S.theme = null;
    GM.Fonts.ensureAll();
    GM.emit('structure'); GM.emit('select'); GM.emit('render'); GM.Store.save();
    return true;
  }

  GM.Themes = { THEMES, apply, revert, canUndo: () => !!undo };
})();
