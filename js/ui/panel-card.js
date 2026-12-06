/* 왼쪽 탭 0: 카드 모드 - 별 개수, 대사 화면, 빠른 편집, 재생 */
(function () {
  const GM = window.GM;
  const { el, Fields, pickFile } = GM.UI;
  const S = GM.State;

  const find = (role) => S.layers.find((l) => l.role === role);

  function applySync() { // 별 개수/대사 설정이 바뀌면 연출 타이밍과 길이를 다시 맞춤
    GM.Reveal.sync(true);
    GM.emit('structure'); GM.emit('time'); GM.emit('render');
  }

  function roleText(label, role) {
    return { label, get: () => (find(role) || {}).text || '', set: (v) => { const l = find(role); if (l) { l.text = v; GM.Fonts.ensure(l); } } };
  }

  function build() {
    const F = Fields();
    const q = S.gacha.quote;
    const root = el('div', { class: 'panel' });

    const playBtn = el('button', { class: 'btn primary', text: '▶ 연출 처음부터 재생', onclick: () => { GM.Timeline.pause(); S.time = 0; GM.Timeline.play(); } });

    const artBtn = el('button', { class: 'btn', text: '카드 일러스트 올리기 (가로형)', onclick: () => pickFile('image/*', async (f) => {
      const id = await GM.Assets.addFile(f);
      let card = S.layers.find((l) => l.type === 'card');
      if (!card) { card = GM.Layers.makeCard(); GM.Layers.add(card); GM.Reveal.sync(false); }
      card.art = 'asset:' + id;
      GM.emit('render'); GM.emit('structure');
    }) });

    const starsBtn = el('button', { class: 'btn sm', text: '+ 별 줄 추가', onclick: () => { GM.Layers.add(GM.Layers.makeStars({ x: S.stage.w / 2, y: S.stage.h * 0.8 })); GM.Reveal.sync(false); } });

    root.append(
      el('h4', { text: '가챠 연출 (5종 · 최고 성급 연출)' }),
      F.select('게임 방식', { str: true, items: [{ v: 'card', l: '카드형 (가로 카드 일러)' }, { v: 'char', l: '캐릭터형 (스탠딩 일러, 캐릭터 탭)' }], get: () => S.gacha.game, set: (v) => GM.PanelChar.setGame(v) }),
      F.select('뽑기 방식', { str: true, items: [{ v: 'single', l: '단발 (1장)' }, { v: 'ten', l: '10연 (10장, 10연 탭에서 설정)' }], get: () => S.gacha.mode, set: (v) => GM.PanelTen.setMode(v) }),
      F.select('연출 종류', { str: true, items: GM.Reveal.list(), get: () => S.gacha.fx, set: (v) => { S.gacha.fx = v; applySync(); } }),
      F.select('연출 색', { str: true, items: [{ v: 'auto', l: '자동 (성급 색 따라감)' }].concat(GM.IconPack.COLORS.map((c) => ({ v: c, l: c }))).concat([{ v: 'custom', l: '직접 지정' }]),
        get: () => S.gacha.fxColor, set: (v) => { S.gacha.fxColor = v; } }),
      F.color('직접 색 1(밝은)', { get: () => S.gacha.fxCustom.c1, set: (v) => { S.gacha.fxCustom.c1 = v; S.gacha.fxColor = 'custom'; GM.emit('structure'); } }),
      F.color('직접 색 2(진한)', { get: () => S.gacha.fxCustom.c2, set: (v) => { S.gacha.fxCustom.c2 = v; S.gacha.fxColor = 'custom'; GM.emit('structure'); } }),
      F.select('별 개수(단발)', { items: [3, 4, 5, 6].map((n) => ({ v: n, l: n + '성 (★' + n + ')' })), get: () => S.gacha.stars, set: (v) => { S.gacha.stars = v; applySync(); } }),
      playBtn,
      el('div', { class: 'hint', text: '대기 화면(버튼 누름) → 대사 화면 → 전환 연출(종류별) → 가로 카드가 화면 가득 공개 → 카드 이름 → 별이 하나씩 등장. 연출 색은 기본적으로 성급 색을 따라가고, "연출 색"에서 성급과 관계없이 정할 수 있습니다. 직접 색을 고르면 자동으로 "직접 지정"이 됩니다.' }),

      ...GM.PanelLobby.items(F),

      el('h4', { text: '대사 화면' }),
      F.check('대사 화면 사용', { get: () => q.on, set: (v) => { q.on = v; applySync(); } }),
      F.num('대사 유지(초)', { step: 0.1, min: 0.3, max: 10, get: () => q.hold, set: (v) => { q.hold = v; applySync(); } }),
      F.color('배경색', { get: () => q.bg, set: (v) => { q.bg = v; } }),
      el('div', { class: 'hint', text: '배경색은 화이트 섬광 연출에서 쓰입니다. 다른 연출에서는 그 연출의 배경 위에 흰 글씨로 대사가 나옵니다.' }),

      el('h4', { text: '빠른 편집' }),
      F.text('대사', roleText('대사', 'quote')),
      F.text('카드 이름', roleText('카드 이름', 'name')),
      artBtn,
      GM.Crop.button(() => (S.layers.find((l) => l.type === 'card' && !l.role) || {}).art, (r) => { S.layers.find((l) => l.type === 'card' && !l.role).art = r; }, '✂ 카드 일러 자르기'),
      starsBtn,
      el('div', { class: 'hint', text: '글꼴, 크기, 위치, 외곽선 등은 "레이어" 탭에서 해당 레이어를 선택해 오른쪽에서 조정합니다. "시작(초)"을 직접 바꾸지 않은 레이어는 카드 공개 시점에 맞춰 자동으로 등장합니다.' }));

    GM.on('structure', F.refresh);
    return { root, refresh: F.refresh };
  }

  GM.PanelCard = { build };
})();
