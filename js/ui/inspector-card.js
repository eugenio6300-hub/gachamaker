/* 인스펙터: 카드 / 별 줄 레이어 전용 섹션 */
(function () {
  const GM = window.GM;
  const { el, section, pickFile } = GM.UI;

  function sections(F, l) {
    const upload = (label, key) => el('button', { class: 'btn sm', text: label, onclick: () => pickFile('image/*', async (f) => {
      l[key] = 'asset:' + (await GM.Assets.addFile(f)); GM.emit('render'); GM.emit('structure');
    }) });
    const clear = (label, key) => el('button', { class: 'btn sm', text: label, onclick: () => { l[key] = null; GM.emit('render'); GM.emit('structure'); } });

    return [
      section(l.role === 'lobbyBg' ? '대기 화면 배경 이미지' : '카드 일러스트 (화면 가득)', true,
        el('div', { class: 'btnrow' }, upload('일러스트 교체', 'art'), clear('제거', 'art')),
        F.num('확대', { step: 0.05, min: 0.3, max: 4, get: () => l.artScale, set: (v) => { l.artScale = v; } }),
        F.num('X 이동', { get: () => l.artX, set: (v) => { l.artX = v; } }),
        F.num('Y 이동', { get: () => l.artY, set: (v) => { l.artY = v; } }),
        el('button', { class: 'btn sm', text: '↺ 일러 위치·확대 초기화', onclick: () => { l.artScale = 1; l.artX = 0; l.artY = 0; F.refresh(); GM.emit('render'); } }),
        l.role === 'lobbyBg' ? null : F.check('반짝임(샤인)', { get: () => l.shine, set: (v) => { l.shine = v; } }),
        el('div', { class: 'hint', text: '일러스트는 화면 비율에 맞춰 꽉 채워집니다. 가로 16:9 이미지를 권장합니다.' })),
      section('내 프레임 이미지(선택)', false,
        el('div', { class: 'btnrow' }, upload('프레임 PNG 올리기', 'frameRef'), clear('제거', 'frameRef')),
        el('div', { class: 'hint', text: '투명 PNG를 화면 크기로 맞춰 일러스트 위에 덮습니다.' })),
    ];
  }

  function starSections(F, l) {
    return [
      section('별 줄', true,
        F.num('별 크기(px)', { min: 20, max: 400, get: () => l.size, set: (v) => { l.size = v; } }),
        F.num('별 간격(px)', { min: -40, max: 120, get: () => l.gap, set: (v) => { l.gap = v; } }),
        F.num('별 등장 간격(초)', { step: 0.05, min: 0, max: 2, get: () => l.per, set: (v) => { l.per = v; } }),
        el('div', { class: 'hint', text: '별 개수와 색은 왼쪽 "카드 모드" 탭의 별 개수를 따릅니다.' })),
    ];
  }

  GM.InspectorCard = { sections, starSections };
})();
