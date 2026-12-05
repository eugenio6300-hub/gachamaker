/* 화면 탭 맨 위 "전체 테마 프리셋": 미리보기 카드(버튼 색 + 글씨체 견본)를 누르면 적용 */
(function () {
  const GM = window.GM;
  const { el } = GM.UI;
  const S = GM.State;

  function card(T) {
    // 글씨체 견본이 실제 폰트로 보이도록 미리 불러옴
    [T.title, T.body].forEach((f) => GM.Fonts.ensure({ font: { family: f, weight: 700 }, text: '가챠 픽업 GACHA 1회 10회' }));
    const btn = (c, t) => el('span', { class: 'th-btn', text: t, style: `background:linear-gradient(${c[0]},${c[1]});color:${c[2]};font-family:"${T.body}"` });
    return el('button', { class: 'th-card' + (S.theme === T.key ? ' on' : ''), title: T.name + ' 테마 적용', onclick: () => {
      if (!confirm(`"${T.name}" 테마를 적용할까요?\n뽑기 버튼 색, 모든 글자의 글씨체, 타이틀 글자 색이 바뀝니다. (바로 아래 "되돌리기"로 한 번 취소할 수 있습니다)`)) return;
      GM.Themes.apply(T.key);
    } },
      el('span', { class: 'th-title', text: '픽업 가챠', style: `font-family:"${T.title}";background:linear-gradient(${T.titleFill[0]},${T.titleFill[1]});-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:1px ${T.stroke1}` }),
      el('span', { class: 'th-btns' }, btn(T.btn1, '1회'), btn(T.btn2, '10회')),
      el('span', { class: 'th-name', text: T.name }));
  }

  function build() {
    const box = el('div', { class: 'th-panel' });
    function refresh() {
      box.replaceChildren(...[
        el('h4', { text: '전체 테마 프리셋 (버튼 색 · 글씨체)' }),
        el('div', { class: 'th-grid' }, GM.Themes.THEMES.map(card)),
        GM.Themes.canUndo() ? el('button', { class: 'btn sm', text: '↺ 테마 적용 되돌리기', onclick: () => GM.Themes.revert() }) : null,
        el('div', { class: 'hint', text: '이미지, 배경, 아이콘은 그대로 두고 버튼 색과 글자만 바꿉니다. 적용한 뒤에도 레이어마다 따로 고칠 수 있습니다.' }),
      ].filter(Boolean));
    }
    GM.on('structure', refresh);
    refresh();
    return box;
  }

  GM.PanelTheme = { build };
})();
