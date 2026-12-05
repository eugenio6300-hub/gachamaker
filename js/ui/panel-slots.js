/* 왼쪽 탭: 성급 아이콘 / 재화 아이콘 슬롯 (내장 아이콘 팩 선택 + 직접 교체) */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;
  const D = GM.IconPackData;

  function sel(options, value, onChange) {
    const s = el('select', { class: 'slotsel' }, options.map((o) => el('option', { value: o.v, text: o.l })));
    s.value = value;
    s.addEventListener('change', () => onChange(s.value));
    return s;
  }

  const changed = () => { GM.emit('structure'); GM.emit('render'); };

  function build() {
    const root = el('div', { class: 'panel' });
    const P = S.iconPack;

    function packPicker(slot) {
      if (/^star[3-6]$/.test(slot.key)) {
        if (P.starStyle === 'builtin') return null;
        if (GM.IconPack.isCustom(P.starStyle)) return customPicker(slot.key);
        return sel(GM.IconPack.COLORS.map((c) => ({ v: c, l: c })), P.starColors[slot.key], (v) => { P.starColors[slot.key] = v; changed(); });
      }
      if (slot.group === 'cur') {
        const opts = [{ v: 'builtin', l: '기본' }].concat(D.cur.map((c) => ({ v: c.key, l: c.name })));
        return sel(opts, P.cur[slot.key] || 'builtin', (v) => { P.cur[slot.key] = v; changed(); });
      }
      return null;
    }

    /* 심플 별: 단색/그라데이션 + 색 1·2 */
    function customPicker(key) {
      const cc = P.custom[key];
      const col = (k) => { const i = el('input', { type: 'color', value: cc[k], class: 'slotcol' }); i.addEventListener('input', () => { cc[k] = i.value; GM.emit('render'); }); i.addEventListener('change', changed); return i; };
      return el('div', { class: 'slotcustom' },
        sel([{ v: 'solid', l: '단색' }, { v: 'gradient', l: '그라데이션' }], cc.mode, (v) => { cc.mode = v; changed(); }),
        el('div', { class: 'srow' }, col('c1'), cc.mode === 'gradient' ? col('c2') : null));
    }

    function tile(slot) {
      const ref = 'slot:' + slot.key;
      const custom = !!S.slots[slot.key];
      const b = (t, fn, title) => el('button', { class: 'btn xs', text: t, title, onclick: fn });
      return el('div', { class: 'slot' },
        el('div', { class: 'slotimg' }, el('img', { src: GM.Assets.getUrl(ref), alt: slot.label })),
        el('div', { class: 'slotname', text: slot.label + (custom ? ' ·직접 올림' : '') }),
        custom ? null : packPicker(slot),
        el('div', { class: 'btnrow tight' },
          b('추가', () => GM.Layers.add(GM.Layers.makeImage(ref, slot.label + ' 아이콘')), '스테이지에 추가'),
          b('교체', () => pickFile('image/*', async (f) => GM.Assets.setSlot(slot.key, await GM.Assets.addFile(f))), '내 이미지로 교체'),
          custom ? b('↺', () => GM.Assets.setSlot(slot.key, null), '아이콘 팩 선택으로 되돌리기') : null));
    }

    function refresh() {
      root.replaceChildren();
      const styleOpts = D.stars.map((s) => ({ v: s.key, l: s.key.slice(0, 2) + ' ' + s.name }))
        .concat(GM.IconPack.CUSTOM.map((c) => ({ v: c.key, l: c.name + ' (색 직접 지정)' })))
        .concat([{ v: 'builtin', l: '기본(단순 별)' }]);
      root.append(
        el('h4', { text: '성급 아이콘' }),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '별 스타일' }),
          sel(styleOpts, P.starStyle, (v) => { P.starStyle = v; changed(); })),
        el('div', { class: 'slotgrid' }, GM.Icons.SLOTS.filter((s) => s.group === 'star').map(tile)),
        el('h4', { text: '가챠 재화 아이콘' }),
        el('div', { class: 'slotgrid' }, GM.Icons.SLOTS.filter((s) => s.group === 'cur').map(tile)),
        el('div', { class: 'hint', text: '성급 슬롯의 색을 바꾸면 카드 공개 섬광 등 연출 색도 그 색을 따라갑니다. "교체"로 내 이미지를 올리면 아이콘 팩보다 우선합니다.' }));
    }

    GM.on('structure', refresh);
    refresh();
    return { root, refresh };
  }

  GM.PanelSlots = { build };
})();
