/* PNG 내보내기: 현재 시간의 프레임을 가이드 없이 저장 (4단계에서 본격 확장 예정) */
(function () {
  const GM = window.GM;
  const S = GM.State;

  async function png() {
    await GM.Fonts.ensureAll(); // 폰트가 로드된 뒤에 그려야 글꼴이 깨지지 않음
    const c = document.createElement('canvas');
    c.width = S.stage.w; c.height = S.stage.h;
    GM.Renderer.render(c.getContext('2d'), S.time, { guides: false });
    c.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'gacha-screen.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  }

  GM.Export = { png };
})();
