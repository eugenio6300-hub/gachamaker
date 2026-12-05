/* GIF 내보내기 창: 옵션 → 장면을 하나씩 그려 GIF로 묶음 → 저장
   같은 장면이 이어지면(대기, 마지막 장면 등) 한 장으로 합쳐 용량을 줄임 */
(function () {
  const GM = window.GM;
  const { el } = GM.UI;
  const S = GM.State;
  const E = () => GM.GifEncoder;
  const opt = { scale: 0.5, fps: 12, range: 'all', loop: true, hold: 1.5, dither: true };
  let cancel = false;

  const wait = () => new Promise((r) => setTimeout(r, 0));

  function rangeOf(o) {
    const T = GM.Reveal.timing();
    const start = o.range === 'result' ? Math.max(0, T.cut - 0.2) : o.range === 'quote' ? T.quoteAt : 0;
    return { start, end: S.duration };
  }

  function sameFrame(a, b) { if (!a || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }

  async function make(o, progress) {
    cancel = false;
    const keepTime = S.time, wasPlaying = S.playing;
    GM.Timeline.pause();
    await GM.Fonts.ensureAll();
    const W = S.stage.w, H = S.stage.h, ow = Math.max(16, Math.round(W * o.scale)), oh = Math.max(16, Math.round(H * o.scale));
    const full = document.createElement('canvas'); full.width = W; full.height = H;
    const fctx = full.getContext('2d');
    const small = document.createElement('canvas'); small.width = ow; small.height = oh;
    const sctx = small.getContext('2d', { willReadFrequently: true });
    const { start, end } = rangeOf(o), n = Math.max(1, Math.ceil((end - start) * o.fps) + 1);
    const grab = (t) => { GM.Renderer.render(fctx, t, { guides: false }); sctx.drawImage(full, 0, 0, ow, oh); return sctx.getImageData(0, 0, ow, oh).data; };

    progress(0, '색 분석 중…');
    const colors = [], picks = Math.min(14, n), step = Math.max(1, Math.floor((ow * oh) / 9000));
    for (let k = 0; k < picks; k++) { E().sample(grab(start + ((end - start) * k) / Math.max(1, picks - 1)), step, colors); await wait(); if (cancel) return null; }
    const pal = E().medianCut(colors, 256), map = E().makeMapper(pal);

    const enc = E().Encoder(ow, oh, pal, o.loop), cs = 100 / o.fps;
    let prev = null, prevDelay = 0;
    for (let i = 0; i < n; i++) {
      const t = Math.min(end, start + i / o.fps);
      const idx = map(grab(t), ow, oh, o.dither);
      if (sameFrame(prev, idx)) prevDelay += cs;
      else { if (prev) enc.frame(prev, prevDelay); prev = idx; prevDelay = cs; }
      if (i % 2 === 0) { progress((i + 1) / n, `장면 ${i + 1} / ${n} · ${(enc.size / 1048576).toFixed(1)}MB`); await wait(); }
      if (cancel) break;
    }
    if (!cancel && prev) enc.frame(prev, prevDelay + o.hold * 100);
    S.time = keepTime; GM.emit('render'); GM.emit('time');
    if (wasPlaying) GM.Timeline.play();
    return cancel ? null : enc.finish();
  }

  function save(blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'gacha.gif'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function open() {
    const sel = (label, key, items) => {
      const s = el('select', {}, items.map(([v, t]) => el('option', { value: String(v), text: t })));
      s.value = String(opt[key]);
      s.addEventListener('change', () => { const v = s.value; opt[key] = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v; info(); });
      return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: label }), s);
    };
    const infoEl = el('div', { class: 'hint' });
    function info() {
      const { start, end } = rangeOf(opt), n = Math.ceil((end - start) * opt.fps) + 1;
      infoEl.textContent = `결과: ${Math.round(S.stage.w * opt.scale)}×${Math.round(S.stage.h * opt.scale)} · ${(end - start).toFixed(1)}초 · 장면 최대 ${n}장. 크기가 클수록, 장면이 많을수록 파일이 커지고 오래 걸립니다.`;
    }
    const bar = el('div', { class: 'gif-bar' }, el('div', { class: 'gif-fill' }));
    const status = el('div', { class: 'hint', text: '' });
    const go = el('button', { class: 'btn primary', text: '🎞 GIF 만들기' });
    const stop = el('button', { class: 'btn', text: '취소', style: 'display:none' });
    stop.addEventListener('click', () => { cancel = true; });
    go.addEventListener('click', async () => {
      go.disabled = true; stop.style.display = ''; bar.style.display = 'block';
      const blob = await make(opt, (p, msg) => { bar.firstChild.style.width = Math.round(p * 100) + '%'; status.textContent = msg; });
      go.disabled = false; stop.style.display = 'none';
      if (!blob) { status.textContent = '취소했습니다.'; return; }
      bar.firstChild.style.width = '100%';
      status.textContent = `완료! ${(blob.size / 1048576).toFixed(1)}MB · 저장했습니다. (다운로드 폴더 확인)`;
      save(blob);
    });
    const body = el('div', { class: 'panel gif-panel' },
      sel('크기', 'scale', [[0.25, '25% (가장 가벼움)'], [0.33, '33%'], [0.5, '50% (추천)'], [1, '100% (원본, 무거움)']]),
      sel('초당 장면', 'fps', [[10, '10 (가벼움)'], [12, '12 (추천)'], [15, '15'], [20, '20 (부드러움)']]),
      sel('범위', 'range', [['all', '전체 연출 (대기 화면부터)'], ['quote', '대사부터'], ['result', '결과 화면만']]),
      sel('반복', 'loop', [[true, '무한 반복'], [false, '1회 재생']]),
      sel('마지막 장면 유지', 'hold', [[0, '없음'], [1.5, '1.5초'], [3, '3초'], [5, '5초']]),
      sel('부드럽게(디더링)', 'dither', [[true, '켜기 (그라데이션 줄무늬 줄임)'], [false, '끄기 (용량 조금 작음)']]),
      infoEl, el('div', { class: 'btnrow' }, go, stop), bar, status,
      el('div', { class: 'hint', text: 'GIF는 최대 256색이라 원본보다 색이 조금 거칠 수 있습니다. 만드는 동안 이 창을 닫지 마세요. 휴대폰에서는 크기 25~33%를 추천합니다.' }));
    info();
    GM.Modal.open({ title: '🎞 GIF 내보내기', body });
  }

  GM.Gif = { open, make };
})();
