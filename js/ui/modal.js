/* 팝업(모달) 공용 틀: 제목 + 내용 + 닫기. 바깥 누르기 / Esc 로도 닫힘. 모바일은 전체 화면 */
(function () {
  const GM = window.GM;
  const { el } = GM.UI;
  let cur = null;

  function close() {
    if (!cur) return;
    cur.remove(); cur = null;
    document.body.classList.remove('modal-open');
  }

  /* opts: { title, body(요소), wide } */
  function open(opts) {
    close();
    const box = el('div', { class: 'modal' + (opts.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' },
      el('header', { class: 'modal-head' }, el('h2', { text: opts.title }), el('button', { class: 'btn', text: '닫기 ✕', onclick: close })),
      el('div', { class: 'modal-body' }, opts.body));
    cur = el('div', { class: 'modal-back', onclick: (e) => { if (e.target === cur) close(); } }, box);
    document.body.append(cur);
    document.body.classList.add('modal-open');
  }

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  /* 글자를 클립보드로 복사 (안 되는 환경이면 예전 방식으로) */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 아래 방식으로 */ }
    const ta = el('textarea', { style: 'position:fixed;left:-9999px;top:0' });
    ta.value = text; document.body.append(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  GM.Modal = { open, close, copy, isOpen: () => !!cur };
})();
