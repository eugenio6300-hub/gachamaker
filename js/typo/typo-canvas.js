/* 타이포 편집기 캔버스: PPT처럼 블록을 드래그 이동 / 모서리로 크기 / 위쪽 손잡이로 회전
   Shift: 회전 15도 단위, 이동 시 가운데선에 붙음(스냅) */
(function () {
  const GM = window.GM;
  const TS = () => GM.TypoStore;
  let canvas, ctx, wrap, k = 1, queued = false, drag = null, guide = null;
  const E = { typo: null, sel: null }; // 현재 타이포, 선택 블록 id

  /* 캔버스는 타이포 영역보다 사방으로 M만큼 넓음 (손잡이가 밖으로 나가도 잡을 수 있게). 바깥은 어둡게 = 저장 안 되는 곳 */
  const margin = (t) => Math.round(Math.max(t.w, t.h) * 0.18);
  const CW = (t) => t.w + margin(t) * 2, CH = (t) => t.h + margin(t) * 2;

  const selBlock = () => (E.typo && E.typo.blocks.find((b) => b.id === E.sel)) || null;

  function fit() {
    if (!E.typo) return;
    const pad = wrap.clientWidth < 600 ? 8 : 30;
    const t = E.typo;
    k = Math.max(0.05, Math.min((wrap.clientWidth - pad * 2) / CW(t), (wrap.clientHeight - pad * 2) / CH(t)));
    canvas.style.width = CW(t) * k + 'px'; canvas.style.height = CH(t) * k + 'px';
  }

  /* 블록 로컬 좌표 → 타이포 좌표 */
  function toWorld(b, lx, ly) {
    const r = (b.rotation * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    return { x: b.x + b.scale * (lx * c - ly * s), y: b.y + b.scale * (lx * s + ly * c) };
  }
  function geom(b) {
    const m = TS().blockSize(ctx, b), hw = m.w / 2, hh = m.h / 2;
    return {
      m, corners: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => toWorld(b, x, y)),
      top: toWorld(b, 0, -hh), knob: toWorld(b, 0, -hh - 46 / (k * b.scale)),
    };
  }
  function inside(b, p) {
    const m = TS().blockSize(ctx, b), r = (-b.rotation * Math.PI) / 180;
    const dx = p.x - b.x, dy = p.y - b.y;
    const lx = (dx * Math.cos(r) - dy * Math.sin(r)) / b.scale, ly = (dx * Math.sin(r) + dy * Math.cos(r)) / b.scale;
    return Math.abs(lx) <= m.w / 2 && Math.abs(ly) <= m.h / 2;
  }

  function draw() {
    queued = false;
    const t = E.typo;
    if (!t) return;
    if (canvas.width !== CW(t) || canvas.height !== CH(t)) { canvas.width = CW(t); canvas.height = CH(t); fit(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(CW(t) / 2, CH(t) / 2);
    TS().draw(ctx, t);
    ctx.save(); // 타이포 영역 바깥을 어둡게
    ctx.beginPath(); ctx.rect(-CW(t) / 2, -CH(t) / 2, CW(t), CH(t)); ctx.rect(-t.w / 2, -t.h / 2, t.w, t.h);
    ctx.fillStyle = 'rgba(10,11,18,0.6)'; ctx.fill('evenodd'); ctx.restore();
    const u = 1 / k; // 화면 1px
    ctx.setLineDash([]); ctx.lineWidth = 2 * u; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.strokeRect(-t.w / 2, -t.h / 2, t.w, t.h);
    ctx.setLineDash([8 * u, 8 * u]); ctx.lineWidth = u; ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(0, -t.h / 2); ctx.lineTo(0, t.h / 2); ctx.moveTo(-t.w / 2, 0); ctx.lineTo(t.w / 2, 0); ctx.stroke();
    if (guide) { ctx.strokeStyle = '#ff4dd2'; ctx.lineWidth = 2 * u; ctx.setLineDash([]); ctx.beginPath();
      if (guide.x) { ctx.moveTo(0, -t.h / 2); ctx.lineTo(0, t.h / 2); } if (guide.y) { ctx.moveTo(-t.w / 2, 0); ctx.lineTo(t.w / 2, 0); } ctx.stroke(); }
    ctx.setLineDash([]);
    const b = selBlock();
    if (!b) return;
    const g = geom(b);
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); g.corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(g.top.x, g.top.y); ctx.lineTo(g.knob.x, g.knob.y); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    g.corners.forEach((p) => { ctx.fillRect(p.x - 7 * u, p.y - 7 * u, 14 * u, 14 * u); ctx.strokeRect(p.x - 7 * u, p.y - 7 * u, 14 * u, 14 * u); });
    ctx.beginPath(); ctx.arc(g.knob.x, g.knob.y, 9 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  function render() { if (!queued && E.typo) { queued = true; requestAnimationFrame(draw); } }

  function toTypo(e) {
    const r = canvas.getBoundingClientRect(), t = E.typo;
    return { x: ((e.clientX - r.left) / r.width) * CW(t) - CW(t) / 2, y: ((e.clientY - r.top) / r.height) * CH(t) - CH(t) / 2 };
  }
  const near = (a, b, px) => Math.hypot(a.x - b.x, a.y - b.y) <= px / k;

  function down(e) {
    if (!E.typo) return;
    const p = toTypo(e), b = selBlock();
    if (b) { // 선택된 블록의 손잡이 먼저
      const g = geom(b);
      if (near(p, g.knob, 16)) drag = { mode: 'rotate', b, a0: Math.atan2(p.y - b.y, p.x - b.x), r0: b.rotation };
      else if (g.corners.some((c) => near(p, c, 14))) drag = { mode: 'scale', b, d0: Math.hypot(p.x - b.x, p.y - b.y), s0: b.scale };
    }
    if (!drag) {
      const hit = [...E.typo.blocks].reverse().find((x) => inside(x, p));
      select(hit ? hit.id : null);
      if (hit) drag = { mode: 'move', b: hit, sx: p.x, sy: p.y, ox: hit.x, oy: hit.y };
    }
    if (drag) canvas.setPointerCapture(e.pointerId);
  }

  function move(e) {
    if (!drag) return;
    const p = toTypo(e), b = drag.b;
    if (drag.mode === 'move') {
      let x = drag.ox + p.x - drag.sx, y = drag.oy + p.y - drag.sy;
      guide = { x: Math.abs(x) < 10 / k, y: Math.abs(y) < 10 / k }; // 가운데선 스냅
      if (guide.x) x = 0; if (guide.y) y = 0;
      b.x = Math.round(x); b.y = Math.round(y);
    } else if (drag.mode === 'scale') {
      b.scale = Math.max(0.05, Math.round((drag.s0 * Math.hypot(p.x - b.x, p.y - b.y)) / Math.max(1, drag.d0) * 100) / 100);
    } else {
      let r = drag.r0 + ((Math.atan2(p.y - b.y, p.x - b.x) - drag.a0) * 180) / Math.PI;
      r = ((r + 540) % 360) - 180;
      b.rotation = Math.round(e.shiftKey ? Math.round(r / 15) * 15 : r);
    }
    render(); GM.emit('typo-props'); GM.emit('render');
  }
  function up() { if (drag) { drag = null; guide = null; render(); GM.Store.save(); } }

  function select(id) { E.sel = id; GM.emit('typo-select'); render(); }

  function key(e) {
    if (!GM.TypoEditor.isOpen() || GM.Modal.isOpen()) return; // 자르기 창 등 팝업이 떠 있으면 무시
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    const b = selBlock();
    if (!b) return;
    const st = e.shiftKey ? 10 : 1, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
    if (mv) { b.x += mv[0]; b.y += mv[1]; e.preventDefault(); render(); GM.emit('typo-props'); GM.emit('render'); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { GM.TypoEditor.removeBlock(b.id); e.preventDefault(); }
  }

  function init(c, w) {
    canvas = c; wrap = w; ctx = canvas.getContext('2d');
    new ResizeObserver(fit).observe(wrap);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('dblclick', () => { const ta = document.querySelector('#ted-insp textarea'); if (ta) { ta.focus(); ta.select(); } });
    document.addEventListener('keydown', key);
    GM.on('render', render);
  }

  function setTypo(t) { E.typo = t; E.sel = t && t.blocks.length ? t.blocks[t.blocks.length - 1].id : null; fit(); render(); GM.emit('typo-select'); }

  /* 화면 좌표 계산(테스트/확장용): 타이포 좌표 → 브라우저 화면 좌표 */
  function toScreen(x, y) { const r = canvas.getBoundingClientRect(), t = E.typo; return { x: r.left + (x + CW(t) / 2) * k, y: r.top + (y + CH(t) / 2) * k }; }

  GM.TypoCanvas = { init, setTypo, select, selBlock, render, fit, geom: (b) => geom(b), toScreen, state: E };
})();
