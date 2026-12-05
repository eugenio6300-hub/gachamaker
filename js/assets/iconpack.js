/* 내장 아이콘 팩: 성급 스타일 10종 x 색, 재화 10종
   슬롯 결정 순서: 직접 올린 이미지 > 아이콘 팩 선택 > 기본 아이콘 */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const D = GM.IconPackData;
  const cache = {};

  const COLORS = Object.keys(D.palettes); // 파랑, 보라, 금색, 분홍

  function fromSvg(id, svg) {
    if (!cache[id]) {
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      const img = new Image();
      img.onload = () => GM.emit('render');
      img.src = url;
      cache[id] = { img, url };
    }
    return cache[id];
  }

  function starIcon(styleKey, color) {
    const st = D.stars.find((s) => s.key === styleKey), p = D.palettes[color];
    if (!st || !p) return null;
    const svg = st.tpl.split('{L}').join(p[0]).split('{M}').join(p[1]).split('{D}').join(p[2]).split('{O}').join(p[3]);
    return fromSvg('s_' + styleKey + '_' + color, svg);
  }

  function curIcon(key) {
    const c = D.cur.find((x) => x.key === key);
    return c ? fromSvg('c_' + key, c.svg) : null;
  }

  /* 슬롯 키(star3, cur1 ...)에 대한 아이콘 팩 이미지. 'builtin'이면 null */
  function get(slotKey) {
    const P = S.iconPack;
    if (/^star[3-6]$/.test(slotKey)) return P.starStyle === 'builtin' ? null : starIcon(P.starStyle, P.starColors[slotKey]);
    if (/^cur/.test(slotKey)) return P.cur[slotKey] && P.cur[slotKey] !== 'builtin' ? curIcon(P.cur[slotKey]) : null;
    return null;
  }

  /* 슬롯 색 이름 → 팔레트 (성급 색 연동용) */
  const palette = (slotKey) => D.palettes[S.iconPack.starColors[slotKey]] || null;

  GM.IconPack = { COLORS, get, palette, starIcon, curIcon };
})();
