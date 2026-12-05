/* 스테이지: 고정 해상도 캔버스, 화면 맞춤, 드래그 이동, 키보드 이동 */
(function () {
  const GM = window.GM;
  const S = GM.State;
  let canvas, ctx, wrap, cssScale = 1, queued = false, drag = null;

  function fit() {
    const pad = wrap.clientWidth < 600 ? 6 : 24; // 모바일은 여백을 줄임
    const aw = wrap.clientWidth - pad * 2, ah = wrap.clientHeight - pad * 2;
    cssScale = Math.max(0.05, Math.min(aw / S.stage.w, ah / S.stage.h));
    canvas.style.width = S.stage.w * cssScale + 'px';
    canvas.style.height = S.stage.h * cssScale + 'px';
  }

  function resizeCanvas() {
    document.body.classList.toggle('portrait', S.stage.h > S.stage.w); // 모바일: 세로형 화면이면 캔버스 칸을 더 높게
    canvas.width = S.stage.w; canvas.height = S.stage.h;
    fit(); requestRender();
  }

  function draw() {
    queued = false;
    GM.Renderer.render(ctx, S.time, { guides: !S.playing });
    canvas.style.cursor = S.tryMode ? 'pointer' : 'grab';
  }
  function requestRender() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

  function toStage(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * S.stage.w, y: ((e.clientY - r.top) / r.height) * S.stage.h };
  }

  function bindPointer() {
    canvas.addEventListener('pointerdown', (e) => {
      const p = toStage(e);
      if (S.tryMode) { // 체험 모드: 뽑기 버튼만 반응
        const b = GM.Renderer.hitTest(p.x, p.y, (l) => l.type === 'button');
        if (b) GM.Button.press(b);
        return;
      }
      const hit = GM.Renderer.hitTest(p.x, p.y);
      const changed = (hit ? hit.id : null) !== S.selectedId;
      GM.Layers.select(hit ? hit.id : null);
      if (hit && changed) GM.emit('canvas-select'); // 모바일: 레이어 탭에서 속성 펼치기
      if (!hit) return;
      drag = { l: hit, sx: p.x, sy: p.y, ox: hit.x, oy: hit.y };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = toStage(e);
      drag.l.x = Math.round(drag.ox + p.x - drag.sx);
      drag.l.y = Math.round(drag.oy + p.y - drag.sy);
      GM.emit('render'); GM.emit('props');
    });
    const end = () => { drag = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || S.tryMode || GM.TypoEditor.isOpen() || GM.Modal.isOpen()) return;
      const l = GM.Layers.selected();
      if (!l) return;
      const step = e.shiftKey ? 10 : 1;
      const map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (map[e.key]) { l.x += map[e.key][0]; l.y += map[e.key][1]; e.preventDefault(); GM.emit('render'); GM.emit('props'); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { GM.Layers.remove(l.id); }
    });
  }

  function init(c, w) {
    canvas = c; wrap = w; ctx = canvas.getContext('2d');
    new ResizeObserver(fit).observe(wrap);
    GM.on('render', requestRender);
    GM.on('stage', resizeCanvas);
    bindPointer();
    resizeCanvas();
    GM.Stage.canvas = canvas; GM.Stage.ctx = ctx;
  }

  GM.Stage = { init, requestRender, canvas: null, ctx: null };
})();
