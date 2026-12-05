/* 내장 아이콘 팩: 성급 스타일 10종 x 색, 재화 10종
   슬롯 결정 순서: 직접 올린 이미지 > 아이콘 팩 선택 > 기본 아이콘 */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const D = GM.IconPackData;
  const cache = {};

  const COLORS = Object.keys(D.palettes); // 파랑, 보라, 금색, 분홍

  /* 심플 별 2종: 색을 성급마다 직접 지정 (단색 / 위→아래 그라데이션) */
  const CUSTOM = [{ key: 'simple5', name: '심플 오각별' }, { key: 'simple4', name: '심플 사각별' }];
  const isCustom = (style) => CUSTOM.some((c) => c.key === style);

  function starPath(kind) {
    if (kind === 'simple4') { // 네 꼭지 별 (안쪽으로 오목한 곡선)
      const c = 128, r = 116, k = 0.16;
      return `M${c},${c - r} Q${c + r * k},${c - r * k} ${c + r},${c} Q${c + r * k},${c + r * k} ${c},${c + r} Q${c - r * k},${c + r * k} ${c - r},${c} Q${c - r * k},${c - r * k} ${c},${c - r}Z`;
    }
    const p = []; // 다섯 꼭지 별
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 46 : 104;
      p.push((128 + rr * Math.cos(a)).toFixed(1) + ',' + (136 + rr * Math.sin(a)).toFixed(1));
    }
    return 'M' + p.join(' L') + 'Z';
  }

  function customStar(style, cc) {
    const grad = cc.mode === 'gradient';
    const fill = grad ? 'url(#g)' : cc.c1;
    const defs = grad ? `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cc.c1}"/><stop offset="1" stop-color="${cc.c2}"/></linearGradient>` : '';
    const round = style === 'simple5' ? `stroke="${fill}" stroke-width="18" stroke-linejoin="round"` : ''; // 오각별 모서리를 살짝 둥글게
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><defs>${defs}</defs><path d="${starPath(style)}" fill="${fill}" ${round}/></svg>`;
    return fromSvg(['x', style, cc.mode, cc.c1, cc.c2].join('_'), svg);
  }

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
    if (/^star[3-6]$/.test(slotKey)) {
      if (P.starStyle === 'builtin') return null;
      if (isCustom(P.starStyle)) return customStar(P.starStyle, P.custom[slotKey]);
      return starIcon(P.starStyle, P.starColors[slotKey]);
    }
    if (/^cur/.test(slotKey)) return P.cur[slotKey] && P.cur[slotKey] !== 'builtin' ? curIcon(P.cur[slotKey]) : null;
    return null;
  }

  /* 슬롯 색 이름 → 팔레트 (성급 색 연동용) */
  function palette(slotKey) {
    if (isCustom(S.iconPack.starStyle)) { // 직접 지정 색: [밝은 색, 대표 색]
      const cc = S.iconPack.custom[slotKey];
      return cc ? [cc.mode === 'gradient' ? cc.c1 : mix(cc.c1, '#ffffff', 0.6), cc.mode === 'gradient' ? cc.c2 : cc.c1] : null;
    }
    return D.palettes[S.iconPack.starColors[slotKey]] || null;
  }
  function mix(a, b, t) {
    const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
    const A = h(a), B = h(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }

  GM.IconPack = { COLORS, CUSTOM, isCustom, get, palette, starIcon, curIcon };
})();
