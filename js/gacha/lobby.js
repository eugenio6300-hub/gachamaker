/* 대기 화면 배경 + 대기 화면 스탠딩
   lobbyBg  : 배경 (배경색 그라데이션 / 질감 / 배경 이미지 / 블러 프레임). 카드 레이어를 배경용으로 씀
   lobbyArt : 배경 위에 얹는 캐릭터 스탠딩 (투명 PNG). 올릴 때 레이어가 만들어짐 */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const DEF = { c1: '#2c6fd6', c2: '#0c2a6b' }; // 기본 배경색 (위/아래)

  const find = (role) => S.layers.find((l) => l.role === role) || null;
  const bg = () => find('lobbyBg');
  const art = () => find('lobbyArt');

  /* 배경 레이어 보장 + 이전 버전(배너 일러스트) 저장본 정리 */
  function ensure() {
    let b = bg();
    if (!b) {
      b = GM.Layers.makeCard({ name: '대기 화면 배경', role: 'lobbyBg', phase: 'lobby', anim: 'none', shine: false });
      delete b.autoT;
      S.layers.unshift(b);
    }
    if (b.name === '배너 일러스트') b.name = '대기 화면 배경';
    b.placeholder = ''; b.shine = false; // 안내 글자 없이 배경색만
    if (!b.bgFill) b.bgFill = Object.assign({}, DEF);
  }

  function setColors(c1, c2) {
    const b = bg(); if (!b) return;
    b.bgFill = { c1, c2 };
    GM.emit('render');
  }

  /* 캐릭터 화면 테마(화이트/스카이/노을/미드나잇/형광펜)의 배경색을 그대로 가져옴 */
  function applyPreset(key) {
    const T = GM.Char.THEMES[key];
    if (T) { setColors(T.bg[0], T.bg[1]); GM.emit('structure'); }
  }

  /* 스탠딩 올리기/교체: 레이어가 없으면 만들고 화면 높이에 맞춤 */
  function setArt(ref) {
    let a = art();
    if (!a) {
      const { w, h } = S.stage;
      a = GM.Layers.makeChar({ name: '대기 화면 스탠딩', role: 'lobbyArt', phase: 'lobby', anim: 'none', entrance: 'fade', x: Math.round(w * 0.3), y: Math.round(h * 0.52) });
      delete a.autoT;
      const img = GM.Assets.getImage(ref);
      if (img) a.scale = GM.clamp((h * 0.9) / img.naturalHeight, 0.1, 3);
      const i = S.layers.findIndex((l) => l.role === 'lobbyBg');
      S.layers.splice(i + 1, 0, a); // 배경 바로 위
      GM.Layers.ensureHome(a);
    }
    a.ref = ref;
    GM.Reveal.sync(false);
    GM.Layers.select(a.id);
    GM.emit('structure'); GM.emit('render');
  }

  function removeArt() { const a = art(); if (a) GM.Layers.remove(a.id); GM.emit('render'); }

  /* 캐릭터 결과 화면에서 쓰는 스탠딩 일러를 그대로 가져옴 */
  function copyResultArt() {
    const r = find('charArt');
    if (r && r.ref) setArt(r.ref);
    else alert('캐릭터 탭에서 스탠딩 일러를 먼저 올려주세요.');
  }

  GM.Lobby = { bg, art, ensure, setColors, applyPreset, setArt, removeArt, copyResultArt };
})();
