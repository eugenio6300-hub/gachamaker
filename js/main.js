/* 시작점: 모듈 조립 */
(async function () {
  const GM = window.GM;
  const $ = (id) => document.getElementById(id);

  await GM.Store.init();

  GM.Stage.init($('stage'), $('stagewrap'));

  const tabs = [
    { id: 'card', label: '카드 모드', panel: GM.PanelCard.build() },
    { id: 'ten', label: '10연', panel: GM.PanelTen.build() },
    { id: 'layers', label: '레이어', panel: GM.PanelLayers.build() },
    { id: 'slots', label: '아이콘', panel: GM.PanelSlots.build() },
    { id: 'stage', label: '스테이지', panel: GM.PanelStage.build() },
    // 모바일 전용 탭: 오른쪽 속성창을 보여줌 (PC에서는 숨김)
    { id: 'props', label: '속성', panel: { root: GM.UI.el('div'), refresh() {} } },
  ];
  const nav = $('tabs'), body = $('tabbody');
  function show(id) {
    nav.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    document.body.classList.toggle('props-on', id === 'props');
    body.replaceChildren(tabs.find((t) => t.id === id).panel.root);
    tabs.find((t) => t.id === id).panel.refresh();
  }
  tabs.forEach((t) => {
    const b = GM.UI.el('button', { class: 'tab', text: t.label, 'data-id': t.id, onclick: () => show(t.id) });
    nav.append(b);
  });
  show('card');

  /* 모바일: 속성 탭 이름에 선택한 레이어 표시 */
  const propsTab = nav.querySelector('[data-id=props]');
  GM.on('select', () => { const l = GM.Layers.selected(); propsTab.textContent = l ? '속성 · ' + l.name : '속성'; });
  /* 화면이 넓어지면(PC) 속성 탭 상태를 풀어줌 */
  matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches && document.body.classList.contains('props-on')) show('card'); });

  GM.Inspector.build($('inspector'));
  GM.TimelineBar.build($('timeline'));

  $('btn-png').addEventListener('click', () => GM.Export.png());
  $('btn-typo').addEventListener('click', () => GM.TypoEditor.open(GM.Layers.selected() && GM.Layers.selected().typoId));
  $('btn-reset').addEventListener('click', () => { if (confirm('저장된 프로젝트 설정을 초기화할까요? (업로드한 이미지/폰트 파일은 유지됩니다)')) GM.Store.reset(); });

  GM.emit('stage');
  GM.emit('select');
  GM.Fonts.ensureAll();
})();
