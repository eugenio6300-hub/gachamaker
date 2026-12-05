/* 왼쪽 탭: 레이어 목록 + 추가(텍스트 / 타이포 / 이미지)
   모바일: 레이어를 누르면 바로 아래에 속성 편집이 펼쳐짐(토글). PC는 오른쪽 속성창 그대로 */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;

  const mq = matchMedia('(max-width: 760px), (max-height: 500px) and (max-width: 1000px)'); // css/mobile.css 와 같은 조건
  const isMobile = () => mq.matches;
  const ICON = { text: 'T', card: '▤', stars: '★', button: '◉', tengrid: '▦', typo: 'Ŧ', char: '☺', roleicon: '⚔', image: '▣' };
  let open = true; // 모바일: 선택한 레이어의 속성을 펼쳐둘지
  let INSP = null, RIGHT = null; // 속성창과 PC 오른쪽 자리 (처음에 한 번 잡아둠: 옮긴 뒤엔 id로 못 찾을 수 있음)

  /* 속성창(#inspector)을 제자리(PC 오른쪽)로 돌려놓기 */
  function homeInspector() {
    if (INSP && RIGHT && INSP.parentNode !== RIGHT) RIGHT.append(INSP);
  }

  function build() {
    INSP = document.getElementById('inspector'); RIGHT = document.getElementById('right');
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

    function tap(l) {
      if (isMobile() && l.id === S.selectedId) { open = !open; refresh(); return; } // 같은 레이어를 다시 누르면 접기/펼치기
      open = true;
      GM.Layers.select(l.id);
    }

    function refresh() {
      const mobile = isMobile();
      list.replaceChildren();
      let slot = null;
      [...S.layers].reverse().forEach((l) => {
        const on = l.id === S.selectedId;
        list.append(el('div', { class: 'litem' + (on ? ' on' : ''), 'data-id': l.id, onclick: () => tap(l) },
          el('span', { class: 'ltype', text: ICON[l.type] || '▣' }), el('span', { class: 'lname', text: l.name }),
          mobile ? el('span', { class: 'ltog', text: on && open ? '▾' : '▸' }) : null));
        if (mobile && on && open) { slot = el('div', { class: 'linsp' }); list.append(slot); }
      });
      if (!S.layers.length) list.append(el('div', { class: 'hint', text: '레이어가 없습니다. 위 버튼으로 추가하세요.' }));
      if (slot && INSP) slot.append(INSP);
      else homeInspector();
    }

    /* 이름만 바뀔 때는 목록을 다시 만들지 않음 (입력 중인 칸이 닫히지 않게) */
    function renameOnly() {
      S.layers.forEach((l) => { const n = list.querySelector(`.litem[data-id="${l.id}"] .lname`); if (n) n.textContent = l.name; });
    }

    GM.on('structure', refresh); GM.on('select', refresh); GM.on('names', renameOnly);
    mq.addEventListener('change', refresh);
    const root = el('div', { class: 'panel' }, bar, list, ops,
      el('div', { class: 'hint', text: '캔버스에서 드래그로 이동 · 방향키 미세 이동(Shift=10px) · Delete 삭제 · 모바일: 레이어를 누르면 속성이 펼쳐지고, 다시 누르면 접힙니다' }));
    return { root, refresh, open: () => { open = true; } };
  }

  /* 모바일: 펼쳐진 속성창이 캔버스 아래로 보이게 스크롤 */
  function scrollToOpen() {
    requestAnimationFrame(() => {
      const box = document.querySelector('.linsp') || document.querySelector('.litem.on');
      if (!box) return;
      const top = box.previousElementSibling ? box.previousElementSibling.getBoundingClientRect().top : box.getBoundingClientRect().top;
      const center = document.getElementById('center').getBoundingClientRect().bottom;
      window.scrollBy({ top: top - center - 8, behavior: 'smooth' });
    });
  }

  GM.PanelLayers = { build, isMobile, scrollToOpen };
})();
