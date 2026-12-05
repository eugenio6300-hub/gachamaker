/* 캔버스 아래 타임라인 바 */
(function () {
  const GM = window.GM;
  const { el } = GM.UI;
  const S = GM.State;

  function build(host) {
    const play = el('button', { class: 'btn', text: '▶ 재생', onclick: () => GM.Timeline.toggle() });
    const range = el('input', { type: 'range', min: 0, max: 1000, value: 1000 });
    const label = el('span', { class: 'tlabel' });
    range.addEventListener('input', () => GM.Timeline.seek((range.value / 1000) * S.duration));
    host.append(play, range, label);

    function sync() {
      play.textContent = S.playing ? '⏸ 정지' : '▶ 재생';
      if (document.activeElement !== range) range.value = S.duration ? (S.time / S.duration) * 1000 : 0;
      label.textContent = `${S.time.toFixed(2)} / ${S.duration.toFixed(1)}s`;
    }
    GM.on('time', sync); sync();
  }

  GM.TimelineBar = { build };
})();
