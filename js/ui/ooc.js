/* OOC 간단 복사 팝업: 카드 모드 / 캐릭터 모드 탭, 항목마다 미리보기 + 복사 버튼 */
(function () {
  const GM = window.GM;
  const { el } = GM.UI;
  let lastGroup = 0;

  function item(it) {
    const pre = el('textarea', { class: 'ooc-text', readonly: true, rows: 9 });
    pre.value = it.text;
    const btn = el('button', { class: 'btn primary ooc-copy', text: '📋 복사하기' });
    btn.addEventListener('click', async () => {
      const ok = await GM.Modal.copy(it.text);
      btn.textContent = ok ? '✓ 복사됨! AI 채팅에 붙여넣으세요' : '복사 실패 — 글자를 길게 눌러 직접 복사하세요';
      btn.classList.toggle('done', ok);
      setTimeout(() => { btn.textContent = '📋 복사하기'; btn.classList.remove('done'); }, 2200);
    });
    return el('section', { class: 'ooc-item' }, el('div', { class: 'ooc-row' }, el('h3', { text: it.title }), btn), pre);
  }

  function open() {
    const D = GM.OOCData;
    const tabs = el('nav', { class: 'ooc-tabs' });
    const list = el('div', { class: 'ooc-list' });
    function show(i) {
      lastGroup = i;
      tabs.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
      list.replaceChildren(el('div', { class: 'hint ooc-note', text: D[i].note || '' }), ...D[i].items.map(item));
    }
    D.forEach((g, i) => tabs.append(el('button', { class: 'help-tab', text: g.title, onclick: () => show(i) })));
    GM.Modal.open({ title: '📋 AI 채팅용 OOC 복사', body: el('div', { class: 'ooc' }, tabs, list) });
    show(GM.State.gacha.game === 'char' ? D.length - 1 : lastGroup); // 캐릭터 모드면 캐릭터 OOC부터
  }

  GM.OOC = { open };
})();
