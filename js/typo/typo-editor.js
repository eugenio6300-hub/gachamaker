/* 타이포그래피 편집기 화면 (가챠 화면과 분리된 전체 화면 창)
   왼쪽: 타이포 선택/크기, 블록 목록과 순서 / 가운데: 캔버스 / 오른쪽: 선택 블록 속성 */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;
  const TS = () => GM.TypoStore, TC = () => GM.TypoCanvas;
  let root = null, left = null, insp = null;

  const cur = () => TC().state.typo;
  const isOpen = () => !!root && !root.classList.contains('hidden');
  const changed = () => { GM.emit('render'); GM.Store.save(); };

  function addBlock(b) { GM.Layers.ensureHome(b); cur().blocks.push(b); TC().select(b.id); if (b.type === 'text') GM.Fonts.ensure(b); refreshLeft(); changed(); }

  function removeBlock(id) {
    const t = cur(), i = t.blocks.findIndex((b) => b.id === id);
    if (i < 0) return;
    t.blocks.splice(i, 1);
    TC().select(t.blocks.length ? t.blocks[Math.min(i, t.blocks.length - 1)].id : null);
    refreshLeft(); changed();
  }

  function moveBlock(d) { // d: +1 앞으로(위), -1 뒤로
    const t = cur(), i = t.blocks.findIndex((b) => b.id === TC().state.sel), j = i + d;
    if (i < 0 || j < 0 || j >= t.blocks.length) return;
    [t.blocks[i], t.blocks[j]] = [t.blocks[j], t.blocks[i]];
    refreshLeft(); changed();
  }

  function duplicate() {
    const b = TC().selBlock();
    if (!b) return;
    const c = JSON.parse(JSON.stringify(b));
    c.id = GM.uid('b'); c.name = b.name + ' 복사'; c.x += 30; c.y += 30;
    addBlock(c);
  }

  function num(label, get, set, step) {
    const i = el('input', { type: 'number', step: step || 1, value: get() });
    i.addEventListener('change', () => { set(+i.value); TC().fit(); TC().render(); refreshLeft(); changed(); });
    return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: label }), i);
  }
  const btn = (text, fn, title, cls) => el('button', { class: 'btn ' + (cls || 'sm'), text, title, onclick: fn });

  function refreshLeft() {
    if (!left) return;
    const t = cur();
    const sel = el('select', {}, S.typos.map((x) => el('option', { value: x.id, text: x.name })));
    sel.value = t ? t.id : '';
    sel.addEventListener('change', () => { TC().setTypo(TS().get(sel.value)); refreshLeft(); });
    const name = el('input', { type: 'text', value: t ? t.name : '' });
    name.addEventListener('input', () => { t.name = name.value; GM.emit('structure'); });
    const list = el('div', { class: 'layerlist' }, t ? [...t.blocks].reverse().map((b) => el('div', {
      class: 'litem' + (b.id === TC().state.sel ? ' on' : ''), onclick: () => { TC().select(b.id); refreshLeft(); },
    }, el('span', { class: 'ltype', text: b.type === 'text' ? 'T' : '▣' }), el('span', { class: 'lname', text: b.type === 'text' ? (b.text || b.name).split('\n')[0] : b.name }))) : []);

    left.replaceChildren(
      el('h4', { text: '타이포' }), sel,
      el('div', { class: 'btnrow' },
        btn('새로 만들기', () => { TC().setTypo(TS().create()); refreshLeft(); changed(); }),
        btn('복제', () => { const c = JSON.parse(JSON.stringify(t)); c.id = GM.uid('t'); c.name = t.name + ' 복사'; c.blocks.forEach((b) => { b.id = GM.uid('b'); }); S.typos.push(c); TC().setTypo(c); refreshLeft(); changed(); }),
        btn('삭제', () => {
          if (S.typos.length < 2) return alert('타이포가 하나뿐이라 삭제할 수 없습니다.');
          if (S.layers.some((l) => l.type === 'typo' && l.typoId === t.id) && !confirm('가챠 화면에서 쓰는 타이포입니다. 삭제할까요? (화면의 타이포 레이어도 함께 지워집니다)')) return;
          S.layers = S.layers.filter((l) => !(l.type === 'typo' && l.typoId === t.id));
          S.typos.splice(S.typos.indexOf(t), 1); TC().setTypo(S.typos[0]); refreshLeft(); GM.emit('structure'); changed();
        })),
      el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '이름' }), name),
      num('가로(px)', () => t.w, (v) => { t.w = GM.clamp(v, 50, 4000); }),
      num('세로(px)', () => t.h, (v) => { t.h = GM.clamp(v, 50, 4000); }),
      el('h4', { text: '블록 (위가 앞)' }),
      el('div', { class: 'btnrow' },
        btn('+ 텍스트', () => addBlock(TS().makeTextBlock({ text: '텍스트', font: { size: 120 } }))),
        btn('+ 이미지', () => pickFile('image/*', async (f) => addBlock(TS().makeImageBlock('asset:' + (await GM.Assets.addFile(f)), f.name.replace(/\.[^.]+$/, '')))), '외부 타이포 이미지 / 장식 이미지')),
      list,
      el('div', { class: 'btnrow' }, btn('▲ 앞으로', () => moveBlock(1)), btn('▼ 뒤로', () => moveBlock(-1)), btn('복제', duplicate), btn('삭제', () => TC().state.sel && removeBlock(TC().state.sel))),
      el('div', { class: 'hint', text: '드래그: 이동(가운데선에 자석처럼 붙음) · 모서리 네모: 크기 · 위쪽 동그라미: 회전(Shift 누르면 15도 단위) · 더블클릭: 글자 수정 · 방향키: 1px(Shift 10px) · Delete: 삭제' }));
  }

  function build() {
    root = el('div', { id: 'ted', class: 'ted hidden' });
    const canvas = el('canvas', { id: 'ted-canvas' }), wrap = el('div', { class: 'ted-wrap' }, canvas);
    left = el('div', { class: 'ted-left panel' });
    insp = el('div', { id: 'ted-insp', class: 'ted-right' });
    const head = el('header', { class: 'ted-head' },
      el('h2', { text: '타이포그래피 편집기' }), el('div', { class: 'spacer' }),
      btn('투명 PNG 저장', () => cur() && TS().exportPng(cur())),
      btn('가챠 화면에 추가', () => { if (!cur()) return; GM.Layers.add(GM.Layers.makeTypo(cur().id)); close(); }, '이 타이포를 가챠 화면에 레이어로 넣기'),
      btn('닫기', close, '', 'primary'));
    root.append(head, el('div', { class: 'ted-body' }, left, wrap, insp));
    document.body.append(root);
    TC().init(canvas, wrap);
    GM.on('typo-select', () => { refreshLeft(); GM.TypoInspector.build(insp); });
    GM.on('structure', () => { if (isOpen()) GM.TypoInspector.build(insp); });
  }

  /* typoId 없으면 첫 타이포(없으면 새로), fresh=true면 새 타이포를 만들어 엶 */
  function open(typoId, fresh) {
    if (!root) build();
    let t = typoId ? TS().get(typoId) : null;
    if (!t) t = fresh || !S.typos.length ? TS().create() : S.typos[0];
    root.classList.remove('hidden');
    root.style.setProperty('--ted-head', root.querySelector('.ted-head').offsetHeight + 'px'); // 모바일: 캔버스를 머리 바로 아래 고정
    document.body.classList.add('ted-open');
    TC().setTypo(t);
    TS().ensureFonts(t);
    refreshLeft();
  }

  function close() {
    root.classList.add('hidden');
    document.body.classList.remove('ted-open');
    GM.emit('structure'); GM.emit('render'); GM.Store.save();
  }

  GM.TypoEditor = { open, close, isOpen, removeBlock, refreshLeft };
})();
