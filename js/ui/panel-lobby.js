/* 카드 모드 탭 안의 "대기 화면" 섹션 */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;

  function sync() { GM.Reveal.sync(true); GM.emit('structure'); GM.emit('time'); GM.emit('render'); }

  function items(F) {
    const lb = S.gacha.lobby;

    const bannerBtn = el('button', { class: 'btn sm', text: '배너 일러스트 올리기', onclick: () => pickFile('image/*', async (f) => {
      const id = await GM.BgImage.addToLibrary(f); // 내 배경 목록에도 들어감
      let bg = S.layers.find((l) => l.role === 'lobbyBg');
      if (!bg) {
        bg = GM.Layers.makeCard({ name: '배너 일러스트', role: 'lobbyBg', phase: 'lobby', anim: 'none', shine: false });
        delete bg.autoT;
        GM.Layers.add(bg); S.layers.splice(S.layers.indexOf(bg), 1); S.layers.unshift(bg); // 맨 아래로
      }
      bg.art = 'asset:' + id;
      sync();
    }) });

    const addBtn = el('button', { class: 'btn sm', text: '+ 뽑기 버튼', onclick: () => {
      const b = GM.Layers.makeButton({ x: S.stage.w / 2, y: S.stage.h * 0.85 });
      GM.Layers.add(b);
      const i = S.layers.indexOf(b), cardIdx = S.layers.findIndex((l) => l.type === 'card' && l.role !== 'lobbyBg');
      if (cardIdx >= 0 && cardIdx < i) { S.layers.splice(i, 1); S.layers.splice(cardIdx, 0, b); } // 카드 아래(대기 화면 쪽)에 두기
      sync();
    } });

    const tryBtn = el('button', { class: 'btn', text: '🎮 대기 화면에서 직접 눌러보기', onclick: () => GM.Button.startTry() });

    return [
      el('h4', { text: '대기 화면' }),
      F.check('대기 화면 사용', { get: () => lb.on, set: (v) => { lb.on = v; sync(); } }),
      F.num('누르기 전 대기(초)', { step: 0.1, min: 0.3, max: 10, get: () => lb.hold, set: (v) => { lb.hold = v; sync(); } }),
      el('div', { class: 'btnrow' }, bannerBtn, addBtn),
      tryBtn,
      el('div', { class: 'hint', text: '연출 재생 시 대기 시간이 지나면 "누르는 버튼"으로 지정된 버튼이 눌리고 연출이 시작됩니다. 직접 눌러보기에서는 클릭한 버튼이 눌리는 버튼이 됩니다.' }),
    ];
  }

  GM.PanelLobby = { items };
})();
