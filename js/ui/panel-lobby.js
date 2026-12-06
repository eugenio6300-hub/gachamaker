/* 연출 탭 안의 "대기 화면" 섹션: 사용/대기 시간, 배경(색·질감·이미지), 스탠딩, 뽑기 버튼 */
(function () {
  const GM = window.GM;
  const { el, Fields, pickFile } = GM.UI;
  const S = GM.State;
  const Lb = () => GM.Lobby;
  const btn = (t, fn) => el('button', { class: 'btn sm', text: t, onclick: fn });

  function sync() { GM.Reveal.sync(true); GM.emit('structure'); GM.emit('time'); GM.emit('render'); }

  /* 대기 화면 배경: 배경색 / 배경 이미지 / 질감 / 블러 프레임 */
  function bgBox() {
    const box = el('div', { class: 'fxbox' });
    const tex = GM.PanelFx.texture(() => Lb().bg());
    const frame = GM.PanelFx.frame(() => Lb().bg(), () => Lb().art());
    function refresh() {
      const b = Lb().bg();
      if (!b) { box.replaceChildren(); return; }
      const fill = b.bgFill, color = (k) => { const i = el('input', { type: 'color', value: fill[k] }); i.addEventListener('input', () => { Lb().setColors(k === 'c1' ? i.value : b.bgFill.c1, k === 'c2' ? i.value : b.bgFill.c2); }); return i; };
      box.replaceChildren(
        el('h4', { text: '대기 화면 배경' }),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '배경색 (위/아래)' }), el('div', { class: 'srow' }, color('c1'), color('c2'))),
        el('div', { class: 'btnrow' }, Object.entries(GM.Char.THEMES).map(([k, t]) => btn(t.name, () => Lb().applyPreset(k)))),
        el('div', { class: 'btnrow' },
          btn('배경 이미지 불러오기', () => pickFile('image/*', async (f) => { GM.BgImage.apply('lobby', await GM.BgImage.addToLibrary(f)); })),
          btn('내 배경에서 고르기·조정', () => { GM.PanelBg.setTarget('lobby'); document.querySelector('.tab[data-id=stage]').click(); }),
          b.art ? btn('배경 이미지 제거', () => GM.BgImage.apply('lobby', null)) : null),
        tex, frame,
        el('div', { class: 'hint', text: '배경색만 써도 되고, 배경 이미지·질감을 얹을 수도 있습니다. 이미지의 확대·이동·어둡게·흐리게는 "내 배경에서 고르기·조정"에서 합니다.' }));
    }
    GM.on('structure', refresh);
    refresh();
    return box;
  }

  /* 대기 화면 스탠딩: 배경 위에 얹는 캐릭터 */
  function artBox() {
    const box = el('div', { class: 'fxbox' });
    let F = null;
    function refresh() {
      const a = Lb().art();
      F = Fields();
      const parts = [
        el('h4', { text: '대기 화면 스탠딩' }),
        el('div', { class: 'btnrow' },
          btn(a ? '스탠딩 교체 (투명 PNG)' : '스탠딩 올리기 (투명 PNG)', () => pickFile('image/*', async (f) => Lb().setArt('asset:' + (await GM.Assets.addFile(f))))),
          btn('캐릭터 결과의 스탠딩 가져오기', () => Lb().copyResultArt()),
          a && a.ref ? GM.Crop.button(() => a.ref, (r) => { a.ref = r; }) : null,
          a ? btn('제거', () => Lb().removeArt()) : null),
      ];
      if (a) parts.push(
        F.num('가로 위치', { get: () => a.x, set: (v) => { a.x = v; } }),
        F.num('세로 위치', { get: () => a.y, set: (v) => { a.y = v; } }),
        F.num('크기', { step: 0.01, min: 0.1, max: 4, get: () => a.scale, set: (v) => { a.scale = v; } }),
        F.check('좌우 반전', { get: () => a.flip, set: (v) => { a.flip = v; } }),
        btn('↺ 위치 초기화', () => { GM.Layers.resetPos(a); F.refresh(); }));
      parts.push(el('div', { class: 'hint', text: '스탠딩은 배경 바로 위에 놓이고 타이틀·버튼보다 뒤에 있습니다. 캔버스에서 직접 드래그해도 되고, 겹침 순서는 레이어 탭에서 바꿉니다.' }));
      box.replaceChildren(...parts);
    }
    GM.on('structure', refresh);
    GM.on('props', () => F && F.refresh());
    refresh();
    return box;
  }

  function items(F) {
    const lb = S.gacha.lobby;
    const addBtn = btn('+ 뽑기 버튼', () => {
      const b = GM.Layers.makeButton({ x: S.stage.w / 2, y: S.stage.h * 0.85 });
      GM.Layers.add(b);
      const i = S.layers.indexOf(b), cardIdx = S.layers.findIndex((l) => l.type === 'card' && l.role !== 'lobbyBg');
      if (cardIdx >= 0 && cardIdx < i) { S.layers.splice(i, 1); S.layers.splice(cardIdx, 0, b); }
      sync();
    });
    const tryBtn = el('button', { class: 'btn', text: '🎮 대기 화면에서 직접 눌러보기', onclick: () => GM.Button.startTry() });

    return [
      el('h4', { text: '대기 화면' }),
      F.check('대기 화면 사용', { get: () => lb.on, set: (v) => { lb.on = v; sync(); } }),
      F.num('누르기 전 대기(초)', { step: 0.1, min: 0.3, max: 10, get: () => lb.hold, set: (v) => { lb.hold = v; sync(); } }),
      bgBox(),
      artBox(),
      el('div', { class: 'btnrow' }, addBtn),
      tryBtn,
      el('div', { class: 'hint', text: '연출 재생 시 대기 시간이 지나면 "누르는 버튼"으로 지정된 버튼이 눌리고 연출이 시작됩니다. 직접 눌러보기에서는 클릭한 버튼이 눌리는 버튼이 됩니다.' }),
    ];
  }

  GM.PanelLobby = { items };
})();
