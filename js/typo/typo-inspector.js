/* 타이포 관련 속성 패널
   - 편집기 오른쪽: 선택한 블록의 위치/크기/회전 + (텍스트면) 글자 설정 전부
   - 가챠 화면 인스펙터: 타이포 레이어(어떤 타이포를 쓸지, 편집기 열기), 텍스트 레이어 → 타이포 변환 */
(function () {
  const GM = window.GM;
  const { el, Fields, section } = GM.UI;
  const S = GM.State;
  let F = null;

  function build(host) {
    host.replaceChildren();
    const b = GM.TypoCanvas.selBlock();
    if (!b) { F = null; host.append(el('div', { class: 'hint pad', text: '블록을 선택하면 속성이 여기에 표시됩니다.' })); return; }
    F = Fields();
    const rerender = () => GM.TypoCanvas.render();
    host.append(
      el('h3', { class: 'insp-title', text: (b.type === 'text' ? '텍스트 블록' : '이미지 블록') }),
      section('위치 / 크기 / 회전', true,
        F.text('이름', { silent: true, get: () => b.name, set: (v) => { b.name = v; GM.TypoEditor.refreshLeft(); } }),
        F.num('X', { get: () => b.x, set: (v) => { b.x = v; rerender(); } }),
        F.num('Y', { get: () => b.y, set: (v) => { b.y = v; rerender(); } }),
        F.num('크기 배율', { step: 0.05, min: 0.05, get: () => b.scale, set: (v) => { b.scale = v; rerender(); } }),
        F.num('회전(°)', { get: () => b.rotation, set: (v) => { b.rotation = v; rerender(); } }),
        F.num('투명도', { step: 0.05, min: 0, max: 1, get: () => b.opacity, set: (v) => { b.opacity = v; rerender(); } }),
        F.check('좌우 반전', { get: () => b.flip, set: (v) => { b.flip = v; rerender(); } }),
        el('div', { class: 'btnrow' },
          el('button', { class: 'btn sm', text: '가로 가운데', onclick: () => { b.x = 0; F.refresh(); rerender(); GM.emit('render'); } }),
          el('button', { class: 'btn sm', text: '세로 가운데', onclick: () => { b.y = 0; F.refresh(); rerender(); GM.emit('render'); } }),
          el('button', { class: 'btn sm', text: '회전 0°', onclick: () => { b.rotation = 0; F.refresh(); rerender(); GM.emit('render'); } }),
          el('button', { class: 'btn sm', text: '↺ 위치 초기화', onclick: () => { GM.Layers.ensureHome(b); GM.Layers.resetPos(b); F.refresh(); rerender(); } }))),
      ...(b.type === 'text' ? GM.Inspector.textSecs(F, b) : [section('이미지', true, el('div', { class: 'btnrow' }, GM.Crop.button(() => b.ref, (r) => { b.ref = r; GM.TypoCanvas.render(); })))]));
  }

  GM.on('typo-props', () => F && F.refresh());

  /* 가챠 화면 인스펙터: 타이포 레이어 */
  function layerSections(Fm, l) {
    return [section('타이포', true,
      Fm.select('사용할 타이포', { str: true, items: S.typos.map((t) => ({ v: t.id, l: t.name })), get: () => l.typoId,
        set: (v) => { l.typoId = v; GM.emit('structure'); } }),
      el('button', { class: 'btn', text: '✏️ 타이포 편집기에서 열기', onclick: () => GM.TypoEditor.open(l.typoId) }),
      el('div', { class: 'hint', text: '편집기에서 고친 내용은 이 타이포를 쓰는 모든 레이어에 바로 반영됩니다.' }))];
  }

  /* 가챠 화면 인스펙터: 텍스트 레이어를 타이포로 바꾸기 */
  function convertSection(l) {
    return section('타이포 편집기로 보내기', false,
      el('div', { class: 'hint', text: '이 텍스트를 타이포로 바꾸면 편집기에서 글자 블록을 여러 개 겹치고 회전할 수 있습니다. 위치와 등장 모션은 그대로 유지됩니다.' }),
      el('button', { class: 'btn', text: '타이포로 변환해서 편집', onclick: () => {
        const t = GM.TypoStore.fromTextLayer(l);
        const keep = ['x', 'y', 'scale', 'rotation', 'opacity', 'flip', 'anim', 't0', 'dur', 'tEnd', 'autoT', 'autoEnd', 'anchor', 'phase', 'mode', 'name'];
        const nl = GM.Layers.makeTypo(t.id, Object.fromEntries(keep.filter((k) => l[k] !== undefined).map((k) => [k, l[k]])));
        S.layers[S.layers.indexOf(l)] = nl;
        S.selectedId = nl.id;
        GM.emit('structure'); GM.emit('select');
        GM.TypoEditor.open(t.id);
      } }));
  }

  GM.TypoInspector = { build };
  Object.assign(GM.TypoEditor, { layerSections, convertSection }); // 가챠 화면 인스펙터에서 GM.TypoEditor.xxx 로 씀
})();
