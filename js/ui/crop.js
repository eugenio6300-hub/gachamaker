/* 일러스트 자르기 창
   사각형 안을 드래그 = 이동, 모서리 네모 = 크기, 비율 고정(자유/원본/16:9/4:3/1:1/3:4/9:16)
   잘린 결과는 새 이미지(PNG, 투명 유지)로 저장되고 콜백으로 'asset:새id' 를 돌려줌 */
(function () {
  const GM = window.GM;
  const { el } = GM.UI;

  const RATIOS = [['free', '자유'], ['orig', '원본'], ['16:9', '16:9'], ['4:3', '4:3'], ['1:1', '1:1'], ['3:4', '3:4'], ['9:16', '9:16']];

  /* ref: 'asset:id' 이미지, done(newRef): 자른 뒤 호출 */
  function open(ref, done, startRatio) {
    const img = GM.Assets.getImage(ref);
    if (!img) { alert('자를 이미지가 없습니다. 먼저 일러스트를 올려주세요.'); return; }
    const IW = img.naturalWidth, IH = img.naturalHeight;
    let ratio = startRatio || 'free';
    let R = { x: 0, y: 0, w: IW, h: IH }; // 자를 영역 (이미지 픽셀 기준)
    const cv = el('canvas', { class: 'crop-canvas' }), ctx = cv.getContext('2d');
    const sizeEl = el('span', { class: 'hint' });
    let k = 1, drag = null;

    const want = () => ratio === 'free' ? 0 : ratio === 'orig' ? IW / IH : (([a, b]) => a / b)(ratio.split(':').map(Number));

    function fitRatio() { // 현재 영역을 비율에 맞게 가운데 기준으로 줄임
      const r = want(); if (!r) return;
      let w = R.w, h = w / r;
      if (h > R.h) { h = R.h; w = h * r; }
      R = { x: R.x + (R.w - w) / 2, y: R.y + (R.h - h) / 2, w, h };
    }

    function layout() {
      const maxW = Math.min(820, window.innerWidth - 40), maxH = Math.max(200, window.innerHeight * 0.58);
      k = Math.min(maxW / IW, maxH / IH, 1);
      cv.width = Math.round(IW * k); cv.height = Math.round(IH * k);
      draw();
    }

    function draw() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const x = R.x * k, y = R.y * k, w = R.w * k, h = R.h * k;
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.rect(0, 0, cv.width, cv.height); ctx.rect(x, y, w, h); ctx.fill('evenodd'); ctx.restore();
      ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); // 3분할 안내선
      for (let i = 1; i < 3; i++) { ctx.moveTo(x + (w * i) / 3, y); ctx.lineTo(x + (w * i) / 3, y + h); ctx.moveTo(x, y + (h * i) / 3); ctx.lineTo(x + w, y + (h * i) / 3); }
      ctx.stroke();
      ctx.fillStyle = '#fff';
      corners().forEach(([cx, cy]) => { ctx.fillRect(cx * k - 7, cy * k - 7, 14, 14); ctx.strokeStyle = '#00e5ff'; ctx.strokeRect(cx * k - 7, cy * k - 7, 14, 14); });
      sizeEl.textContent = `잘린 크기: ${Math.round(R.w)} × ${Math.round(R.h)} px (원본 ${IW} × ${IH})`;
    }
    const corners = () => [[R.x, R.y], [R.x + R.w, R.y], [R.x + R.w, R.y + R.h], [R.x, R.y + R.h]];

    const pt = (e) => { const b = cv.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * IW, y: ((e.clientY - b.top) / b.height) * IH }; };
    cv.addEventListener('pointerdown', (e) => {
      const p = pt(e), tol = 16 / k;
      const ci = corners().findIndex(([cx, cy]) => Math.abs(p.x - cx) < tol && Math.abs(p.y - cy) < tol);
      if (ci >= 0) drag = { mode: 'corner', ci, ox: ci === 0 || ci === 3 ? R.x + R.w : R.x, oy: ci < 2 ? R.y + R.h : R.y }; // 반대쪽 모서리 고정
      else if (p.x > R.x && p.x < R.x + R.w && p.y > R.y && p.y < R.y + R.h) drag = { mode: 'move', sx: p.x, sy: p.y, rx: R.x, ry: R.y };
      if (drag) cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = pt(e);
      if (drag.mode === 'move') {
        R.x = GM.clamp(drag.rx + p.x - drag.sx, 0, IW - R.w); R.y = GM.clamp(drag.ry + p.y - drag.sy, 0, IH - R.h);
      } else {
        const px = GM.clamp(p.x, 0, IW), py = GM.clamp(p.y, 0, IH);
        let w = Math.max(10, Math.abs(px - drag.ox)), h = Math.max(10, Math.abs(py - drag.oy));
        const r = want();
        if (r) { if (w / h > r) w = h * r; else h = w / r; }
        const right = px >= drag.ox, down = py >= drag.oy;
        let x = right ? drag.ox : drag.ox - w, y = down ? drag.oy : drag.oy - h;
        if (x < 0 || y < 0 || x + w > IW || y + h > IH) return; // 이미지 밖으로는 못 나감
        R = { x, y, w, h };
      }
      draw();
    });
    cv.addEventListener('pointerup', () => { drag = null; });

    const ratioBtns = el('div', { class: 'btnrow' }, RATIOS.map(([v, t]) => el('button', { class: 'btn sm crop-ratio' + (v === ratio ? ' on' : ''), text: t, 'data-v': v, onclick: (e) => {
      ratio = v; ratioBtns.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
      R = { x: 0, y: 0, w: IW, h: IH }; fitRatio(); draw();
    } })));

    const ok = el('button', { class: 'btn primary', text: '✂ 이대로 자르기', onclick: async () => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(R.w)); c.height = Math.max(1, Math.round(R.h));
      c.getContext('2d').drawImage(img, R.x, R.y, R.w, R.h, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
      const name = (GM.Assets.nameOf(ref.replace('asset:', '')) || 'image').replace(/\.[^.]+$/, '') + '_crop.png';
      const id = await GM.Assets.addFile(new File([blob], name, { type: 'image/png' }));
      GM.Modal.close();
      done('asset:' + id);
      GM.emit('structure'); GM.emit('render'); GM.Store.save();
    } });

    fitRatio();
    GM.Modal.open({ title: '✂ 일러스트 자르기', wide: true, body: el('div', { class: 'crop' },
      el('div', { class: 'crop-tools' }, el('span', { class: 'flabel', text: '비율' }), ratioBtns),
      el('div', { class: 'crop-stage' }, cv),
      el('div', { class: 'crop-foot' }, sizeEl, el('div', { class: 'btnrow' }, el('button', { class: 'btn', text: '처음 영역으로', onclick: () => { R = { x: 0, y: 0, w: IW, h: IH }; fitRatio(); draw(); } }), ok)),
      el('div', { class: 'hint', text: '사각형 안을 끌면 이동, 모서리 네모를 끌면 크기 조절. 원본은 그대로 두고 잘린 이미지가 새로 저장됩니다. 투명 배경은 유지됩니다.' })) });
    layout();
  }

  /* "✂ 자르기" 버튼 만들기: get() = 현재 ref, set(newRef) = 바꿔 넣기 */
  function button(get, set, label) {
    return el('button', { class: 'btn sm', text: label || '✂ 자르기', title: '일러스트 자르기', onclick: () => {
      const ref = get();
      if (!ref || !String(ref).startsWith('asset:')) { alert('먼저 일러스트를 올려주세요.'); return; }
      open(ref, set);
    } });
  }

  /* 인스펙터용: 레이어 종류별 일러스트 칸 */
  function sectionFor(l) {
    const keys = l.type === 'card' ? [['art', '일러스트']] : l.type === 'image' ? [['ref', '이미지']] : l.type === 'char' ? [['ref', '스탠딩 일러']] : [];
    const usable = keys.filter(([k]) => String(l[k] || '').startsWith('asset:'));
    if (!usable.length) return null;
    return GM.UI.section('✂ 일러스트 자르기', false,
      el('div', { class: 'btnrow' }, usable.map(([k, t]) => button(() => l[k], (r) => { l[k] = r; }, '✂ ' + t + ' 자르기'))));
  }

  GM.Crop = { open, button, sectionFor };
})();
