/* 인스펙터: 뽑기 버튼 레이어 전용 섹션 */
(function () {
  const GM = window.GM;
  const { el, section } = GM.UI;
  const S = GM.State;

  function buttonSections(F, l) {
    const curSlots = GM.Icons.SLOTS.filter((s) => s.group === 'cur').map((s) => ({ v: s.key, l: s.label }));
    const fonts = GM.Fonts.GOOGLE.map((g) => ({ v: g.f, l: g.n })).concat(S.localFonts.map((x) => ({ v: x.family, l: x.family })));
    return [
      section('뽑기 버튼', true,
        F.text('버튼 글자', { get: () => l.text, set: (v) => { l.text = v; GM.Fonts.ensure(l); } }),
        F.text('가격', { get: () => l.cost, set: (v) => { l.cost = v; GM.Fonts.ensure(l); } }),
        F.select('재화 아이콘', { str: true, items: curSlots, get: () => l.costSlot, set: (v) => { l.costSlot = v; } }),
        F.check('누르는 버튼', { get: () => l.press, set: (v) => {
          S.layers.forEach((x) => { if (x.type === 'button') x.press = false; });
          l.press = v; GM.emit('structure');
        } }),
        el('div', { class: 'hint', text: '"누르는 버튼"은 연출에서 눌리는 버튼입니다. 하나만 지정됩니다.' })),
      section('버튼 모양', false,
        F.num('가로(px)', { min: 80, max: 1200, get: () => l.w, set: (v) => { l.w = v; } }),
        F.num('세로(px)', { min: 40, max: 600, get: () => l.h, set: (v) => { l.h = v; } }),
        F.num('모서리 둥글기', { min: 0, max: 300, get: () => l.radius, set: (v) => { l.radius = v; } }),
        F.color('색 1(위)', { get: () => l.c1, set: (v) => { l.c1 = v; } }),
        F.color('색 2(아래)', { get: () => l.c2, set: (v) => { l.c2 = v; } }),
        F.color('글자색', { get: () => l.tc, set: (v) => { l.tc = v; } }),
        F.select('폰트', { str: true, items: fonts, get: () => l.font.family, set: (v) => { l.font.family = v; GM.Fonts.ensure(l); } })),
    ];
  }

  GM.InspectorLobby = { buttonSections };
})();
