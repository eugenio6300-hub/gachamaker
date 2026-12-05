/* 왼쪽 탭 1: 레이어 목록 + 추가(텍스트 / 외부 타이포 이미지 / 일러스트) */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;

  function build() {
    const list = el('div', { class: 'layerlist' });
    const btn = (t, fn, title) => el('button', { class: 'btn sm', text: t, title, onclick: fn });
    const sel = () => S.selectedId;

    const bar = el('div', { class: 'btnrow' },
      btn('+ 텍스트', () => GM.Layers.add(GM.Layers.makeText()), '간단한 텍스트 한 줄'),
      btn('+ 타이포', () => GM.TypoEditor.open(null, true), '타이포그래피 편집기에서 새로 만들기'),
      btn('+ 이미지', () => pickFile('image/*', async (f) => {
        const id = await GM.Assets.addFile(f);
        GM.Layers.add(GM.Layers.makeImage('asset:' + id, f.name.replace(/\.[^.]+$/, '')));
      }, true), '외부 타이포그래피 이미지 / 일러스트 불러오기'));
    const ops = el('div', { class: 'btnrow' },
      btn('▲', () => sel() && GM.Layers.move(sel(), 1), '앞으로'),
      btn('▼', () => sel() && GM.Layers.move(sel(), -1), '뒤로'),
      btn('복제', () => sel() && GM.Layers.duplicate(sel())),
      btn('삭제', () => sel() && GM.Layers.remove(sel())));

    function refresh() {
      list.replaceChildren();
      [...S.layers].reverse().forEach((l) => {
        list.append(el('div', {
          class: 'litem' + (l.id === S.selectedId ? ' on' : ''),
          onclick: () => GM.Layers.select(l.id),
        }, el('span', { class: 'ltype', text: { text: 'T', card: '▤', stars: '★', button: '◉', tengrid: '▦', typo: 'Ŧ', image: '▣' }[l.type] }), el('span', { class: 'lname', text: l.name })));
      });
      if (!S.layers.length) list.append(el('div', { class: 'hint', text: '레이어가 없습니다. 위 버튼으로 추가하세요.' }));
    }

    GM.on('structure', refresh); GM.on('select', refresh); GM.on('names', refresh);
    const root = el('div', { class: 'panel' }, bar, list, ops,
      el('div', { class: 'hint', text: '캔버스에서 드래그로 이동 · 방향키 미세 이동(Shift=10px) · Delete 삭제' }));
    return { root, refresh };
  }

  GM.PanelLayers = { build };
})();
