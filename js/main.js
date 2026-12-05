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
  ];
  const nav = $('tabs'), body = $('tabbody');
  let show = function (id) {
    nav.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    body.replaceChildren(tabs.find((t) => t.id === id).panel.root);
    tabs.find((t) => t.id === id).panel.refresh();
  }
  tabs.forEach((t) => {
    const b = GM.UI.el('button', { class: 'tab', text: t.label, 'data-id': t.id, onclick: () => show(t.id) });
    nav.append(b);
  });
  show('card');

  /* 모바일: 캔버스에서 레이어를 누르면 레이어 탭으로 가서 그 레이어의 속성을 펼침 */
  let current = 'card';
  const showRaw = show;
  show = (id) => { current = id; showRaw(id); };
  GM.on('canvas-select', () => {
    if (!GM.PanelLayers.isMobile() || !GM.Layers.selected()) return;
    tabs.find((t) => t.id === 'layers').panel.open();
    if (current !== 'layers') show('layers'); else tabs.find((t) => t.id === 'layers').panel.refresh();
    GM.PanelLayers.scrollToOpen();
  });

  GM.Inspector.build($('inspector'));
  GM.TimelineBar.build($('timeline'));

  $('btn-png').addEventListener('click', () => GM.Export.png());
  $('btn-typo').addEventListener('click', () => GM.TypoEditor.open(GM.Layers.selected() && GM.Layers.selected().typoId));
  $('btn-reset').addEventListener('click', () => { if (confirm('저장된 프로젝트 설정을 초기화할까요? (업로드한 이미지/폰트 파일은 유지됩니다)')) GM.Store.reset(); });

  GM.emit('stage');
  GM.emit('select');
  GM.Fonts.ensureAll();
})();
