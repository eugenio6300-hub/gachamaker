/* 사용법 팝업: 목차(왼쪽, 모바일은 위) + 내용. 처음 방문하면 한 번 자동으로 열림 */
(function () {
  const GM = window.GM;
  const { el } = GM.UI;
  const SEEN = 'gachamaker-char.helpSeen';

  function para(line) {
    return line.startsWith('- ') ? el('li', { text: line.slice(2) }) : el('p', { text: line });
  }

  function section(s) {
    const out = [el('h3', { text: s.t })];
    let ul = null;
    s.p.forEach((line) => {
      if (line.startsWith('- ')) { if (!ul) { ul = el('ul'); out.push(ul); } ul.append(para(line)); }
      else { ul = null; out.push(para(line)); }
    });
    return out;
  }

  function open(startAt) {
    const D = GM.HelpData;
    const content = el('div', { class: 'help-content' });
    const nav = el('nav', { class: 'help-nav' });
    function show(i) {
      nav.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
      content.replaceChildren(...section(D[i]),
        el('div', { class: 'help-pager' },
          i > 0 ? el('button', { class: 'btn sm', text: '◀ ' + D[i - 1].t, onclick: () => show(i - 1) }) : el('span'),
          i < D.length - 1 ? el('button', { class: 'btn sm primary', text: D[i + 1].t + ' ▶', onclick: () => show(i + 1) }) : el('span')));
      content.scrollTop = 0;
    }
    D.forEach((s, i) => nav.append(el('button', { class: 'help-tab', text: s.t, onclick: () => show(i) })));
    GM.Modal.open({ title: '❓ 가챠메이커 사용법', wide: true, body: el('div', { class: 'help' }, nav, content) });
    show(startAt || 0);
    try { localStorage.setItem(SEEN, '1'); } catch (e) { /* 무시 */ }
  }

  function openFirstTime() {
    let seen = '1';
    try { seen = localStorage.getItem(SEEN); } catch (e) { /* 무시 */ }
    if (!seen) open(0);
  }

  GM.Help = { open, openFirstTime };
})();
