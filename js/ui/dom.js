/* DOM 헬퍼 + 입력 필드 빌더 */
(function () {
  const GM = window.GM;

  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  }

  const round = (v) => Math.round(v * 100) / 100;

  /* 필드 그룹: refresh()로 모든 입력값을 현재 상태에 맞춰 동기화 */
  function Fields() {
    const items = [];
    const row = (label, input, refresh) => {
      items.push({ refresh }); refresh();
      return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: label }), input);
    };
    const changed = (o) => (v) => { o.set(v); if (!o.silent) GM.emit('render'); };

    const api = {
      refresh: () => items.forEach((i) => i.refresh()),
      num(label, o) {
        const i = el('input', { type: 'number', min: o.min, max: o.max, step: o.step || 1 });
        i.addEventListener('input', () => { const v = parseFloat(i.value); if (!isNaN(v)) changed(o)(v); });
        return row(label, i, () => { if (document.activeElement !== i) i.value = round(o.get()); });
      },
      text(label, o) {
        const i = el('input', { type: 'text' });
        i.addEventListener('input', () => changed(o)(i.value));
        return row(label, i, () => { if (document.activeElement !== i) i.value = o.get(); });
      },
      area(label, o) {
        const i = el('textarea', { rows: 2 });
        i.addEventListener('input', () => changed(o)(i.value));
        return row(label, i, () => { if (document.activeElement !== i) i.value = o.get(); });
      },
      color(label, o) {
        const i = el('input', { type: 'color' });
        i.addEventListener('input', () => changed(o)(i.value));
        return row(label, i, () => { i.value = o.get(); });
      },
      check(label, o) {
        const i = el('input', { type: 'checkbox' });
        i.addEventListener('change', () => changed(o)(i.checked));
        return row(label, i, () => { i.checked = !!o.get(); });
      },
      /* o.items: [{v,l}] 또는 o.groups: [{label, items}] */
      select(label, o) {
        const i = el('select');
        const opt = (x) => el('option', { value: x.v, text: x.l });
        if (o.groups) o.groups.forEach((g) => i.append(el('optgroup', { label: g.label }, g.items.map(opt))));
        else o.items.forEach((x) => i.append(opt(x)));
        i.addEventListener('change', () => changed(o)(isNaN(+i.value) || i.value === '' ? i.value : (o.str ? i.value : +i.value)));
        return row(label, i, () => { i.value = o.get(); });
      },
    };
    return api;
  }

  const section = (title, open, ...kids) =>
    el('details', { class: 'sec', open: open ? '' : null }, el('summary', { text: title }), ...kids);

  const pickFile = (accept, cb, multiple) => {
    const i = el('input', { type: 'file', accept, multiple: multiple ? '' : null });
    i.addEventListener('change', () => { [...i.files].forEach(cb); });
    i.click();
  };

  GM.UI = { el, Fields, section, pickFile };
})();
