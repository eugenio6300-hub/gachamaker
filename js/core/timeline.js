/* 타임라인 엔진: 재생/정지/시크. 이후 연출과 GIF 내보내기가 이 엔진 위에서 동작 */
(function () {
  const GM = window.GM;
  const S = GM.State;
  let raf = 0, last = 0;

  function frame(now) {
    if (!S.playing) return;
    const dt = (now - last) / 1000;
    last = now;
    S.time = Math.min(S.duration, S.time + dt);
    GM.emit('render'); GM.emit('time');
    if (S.time >= S.duration) return pause();
    raf = requestAnimationFrame(frame);
  }

  function play() {
    S.tryMode = false;
    if (S.time >= S.duration) S.time = 0;
    S.playing = true;
    last = performance.now();
    GM.emit('time');
    raf = requestAnimationFrame(frame);
  }

  function pause() {
    S.playing = false;
    cancelAnimationFrame(raf);
    GM.emit('time'); GM.emit('render');
  }

  function seek(t) {
    S.tryMode = false;
    if (S.playing) pause();
    S.time = GM.clamp(t, 0, S.duration);
    GM.emit('render'); GM.emit('time');
  }

  GM.Timeline = { play, pause, seek, toggle: () => (S.playing ? pause() : play()) };
})();
