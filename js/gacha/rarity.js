/* 성급(3~6)별 대표 색상. 카드 프레임과 연출이 함께 사용 */
(function () {
  const GM = window.GM;

  const TABLE = {
    3: { c1: '#e6f6ff', c2: '#7cc4f4' },
    4: { c1: '#e6c8ff', c2: '#8a3fe0' },
    5: { c1: '#fff3a8', c2: '#ff9d1a' },
    6: { c1: '#ffc2d4', c2: '#ff3a6e' },
  };

  /* 아이콘 팩을 쓰는 중이면 그 성급 슬롯에 고른 색(파랑/보라/금색/분홍)을 따라감 */
  function get(n) {
    n = GM.clamp(n, 3, 6);
    const p = GM.State.iconPack.starStyle !== 'builtin' && !GM.State.slots['star' + n] && GM.IconPack.palette('star' + n);
    return p ? { c1: p[0], c2: p[1] } : TABLE[n];
  }

  GM.Rarity = { get, MIN: 3, MAX: 6 };
})();
