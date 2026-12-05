/* 왼쪽 탭 3: 스테이지 크기 / 배경 / 연출 길이 */
(function () {
  const GM = window.GM;
  const { el, Fields, pickFile } = GM.UI;
  const S = GM.State;

  const SIZES = [
    { v: '1920x1080', l: '가로 1920×1080 (16:9)' },
    { v: '1280x720', l: '가로 1280×720 (16:9)' },
    { v: '1080x1920', l: '세로 1080×1920 (9:16)' },
    { v: '1080x1080', l: '정사각 1080×1080' },
  ];

  function build() {
    const F = Fields();
    const root = el('div', { class: 'panel' });

    const sizeSel = F.select('해상도', {
      items: SIZES, str: true,
      get: () => `${S.stage.w}x${S.stage.h}`,
      set: (v) => {
        const [w, h] = v.split('x').map(Number);
        const kx = w / S.stage.w, ky = h / S.stage.h;
        S.layers.forEach((l) => { l.x = Math.round(l.x * kx); l.y = Math.round(l.y * ky); }); // 위치를 비율대로 이동
        S.stage.w = w; S.stage.h = h;
        GM.emit('stage'); GM.emit('structure');
      },
    });

    const bgImg = el('div', { class: 'btnrow' },
      el('button', { class: 'btn sm', text: '배경 이미지', onclick: () => pickFile('image/*', async (f) => {
        S.bg.imageRef = 'asset:' + (await GM.Assets.addFile(f)); GM.emit('render'); GM.emit('structure');
      }) }),
      el('button', { class: 'btn sm', text: '배경 이미지 제거', onclick: () => { S.bg.imageRef = null; GM.emit('render'); GM.emit('structure'); } }));

    root.append(
      el('h4', { text: '스테이지' }), sizeSel,
      F.num('연출 길이(초)', { min: 0.5, max: 30, step: 0.5, get: () => S.duration, set: (v) => { S.duration = v; S.time = Math.min(S.time, v); GM.emit('time'); } }),
      el('h4', { text: '배경' }),
      F.color('색 1', { get: () => S.bg.c1, set: (v) => { S.bg.c1 = v; } }),
      F.color('색 2', { get: () => S.bg.c2, set: (v) => { S.bg.c2 = v; } }),
      F.num('각도', { min: 0, max: 360, get: () => S.bg.angle, set: (v) => { S.bg.angle = v; } }),
      bgImg,
      F.select('이미지 맞춤', { str: true, items: [{ v: 'cover', l: '채우기(cover)' }, { v: 'contain', l: '맞추기(contain)' }, { v: 'stretch', l: '늘이기' }],
        get: () => S.bg.fit, set: (v) => { S.bg.fit = v; } }));

    GM.on('structure', F.refresh);
    return { root, refresh: F.refresh };
  }

  GM.PanelStage = { build };
})();
