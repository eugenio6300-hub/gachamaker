/* 타이포그래피 작품 데이터 + 그리기
   타이포 = { id, name, w, h, blocks: [블록...] }  (블록 좌표는 타이포 중심이 0,0)
   블록 = 텍스트 블록(글자 설정 전부) 또는 이미지 블록(외부 타이포 이미지) + 위치/크기/회전/투명도/반전 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  const get = (id) => S.typos.find((t) => t.id === id) || null;
  const base = (type, name) => ({ id: GM.uid('b'), type, name, x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, flip: false });

  function makeTextBlock(over) {
    const l = GM.Layers.makeText();
    const b = Object.assign(base('text', '텍스트'), { text: '텍스트', font: l.font, fill: l.fill, stroke1: l.stroke1, stroke2: l.stroke2, shadow: l.shadow, bg: l.bg });
    return deepAssign(b, over || {});
  }
  const makeImageBlock = (ref, name, over) => Object.assign(base('image', name || '이미지'), { ref }, over || {});

  function deepAssign(t, o) { // font/fill 같은 묶음은 일부만 바꿀 수 있게
    for (const k in o) t[k] = o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && t[k] ? Object.assign({}, t[k], o[k]) : o[k];
    return t;
  }

  function create(name, blocks) {
    const t = { id: GM.uid('t'), name: name || '타이포 ' + (S.typos.length + 1), w: 1200, h: 400, blocks: blocks || [makeTextBlock({ name: '타이틀', text: '타이틀' })] };
    t.blocks.forEach(GM.Layers.ensureHome); // 처음 위치 기억
    S.typos.push(t);
    ensureFonts(t);
    return t;
  }

  function blockSize(ctx, b) {
    if (b.type === 'text') { ctx.save(); const m = GM.Typo.measure(ctx, b); ctx.restore(); return m; }
    const img = GM.Assets.getImage(b.ref);
    return img ? { w: img.naturalWidth, h: img.naturalHeight } : { w: 200, h: 200 };
  }

  function place(ctx, b) {
    ctx.translate(b.x, b.y);
    ctx.rotate((b.rotation * Math.PI) / 180);
    ctx.scale(b.scale * (b.flip ? -1 : 1), b.scale);
  }

  function drawBlock(ctx, b) {
    ctx.save();
    ctx.globalAlpha *= GM.clamp(b.opacity, 0, 1);
    place(ctx, b);
    if (b.type === 'text') GM.Typo.draw(ctx, b);
    else {
      const img = GM.Assets.getImage(b.ref);
      if (img) ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    }
    ctx.restore();
  }

  /* 원점(0,0)이 타이포 중심. 아래 블록부터 차례로 그림 */
  function draw(ctx, t) { t.blocks.forEach((b) => drawBlock(ctx, b)); return { w: t.w, h: t.h }; }

  const ensureFonts = (t) => Promise.all(t.blocks.filter((b) => b.type === 'text').map((b) => GM.Fonts.ensure(b)));
  const ensureAll = () => Promise.all(S.typos.map(ensureFonts));

  /* 텍스트 레이어를 타이포로 변환 (글자 설정 그대로, 레이어 위치/애니메이션은 유지) */
  function fromTextLayer(l) {
    const keep = ['text', 'font', 'fill', 'stroke1', 'stroke2', 'shadow', 'bg'];
    const b = makeTextBlock(JSON.parse(JSON.stringify(Object.fromEntries(keep.map((k) => [k, l[k]])))));
    b.name = l.name;
    const c = document.createElement('canvas').getContext('2d'), m = blockSize(c, b);
    const t = create(l.name, [b]);
    t.w = Math.ceil(m.w + 200); t.h = Math.ceil(m.h + 160);
    return t;
  }

  /* 투명 배경 PNG로 저장 */
  async function exportPng(t) {
    await ensureFonts(t);
    const c = document.createElement('canvas');
    c.width = t.w; c.height = t.h;
    const ctx = c.getContext('2d');
    ctx.translate(t.w / 2, t.h / 2);
    draw(ctx, t);
    c.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = (t.name || 'typo') + '.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  }

  /* 샘플: 대기 화면 타이틀 (블록 3개를 겹치고 기울임) */
  function sample() {
    return create('가챠 타이틀', [
      makeTextBlock({ name: '배경 영문', text: 'PICK UP', x: 90, y: -40, opacity: 0.35,
        font: { family: GM.FontList.defaults.accent, size: 240, letter: 12 }, fill: { mode: 'solid', c1: '#ffffff', c2: '#ffffff' },
        stroke1: { on: false }, stroke2: { on: false }, shadow: { on: false } }),
      makeTextBlock({ name: '메인', text: '픽업 가챠', x: 40, y: 20, font: { size: 150 } }),
      makeTextBlock({ name: '배지', text: '한정', x: -300, y: -90, rotation: -12,
        font: { size: 80 }, fill: { mode: 'gradient', c1: '#ffe0ec', c2: '#ff4d8d' }, stroke1: { c: '#7a0f33', w: 10 } }),
    ]);
  }

  GM.TypoStore = { get, create, makeTextBlock, makeImageBlock, blockSize, place, drawBlock, draw, ensureFonts, ensureAll, fromTextLayer, exportPng, sample };
})();
