/* 포지션 아이콘 레이어 (캐릭터 모드): 아이콘형(아이콘 색) / 배지형(원 색 + 흰 아이콘) */
(function () {
  const GM = window.GM;
  const S = GM.State;
  const D = GM.RoleIconData;
  const cache = {};

  const ROLES = Object.keys(D).map((k) => ({ v: k, l: D[k].name })); // ranged, melee, tank, healer, support

  function svgFor(role, style, color) {
    const tpl = D[role].tpl;
    if (style !== 'badge') return tpl.split('{C}').join(color);
    const inner = tpl.slice(tpl.indexOf('>') + 1, tpl.lastIndexOf('</svg>')).split('{C}').join('#ffffff');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">'
      + `<circle cx="128" cy="128" r="124" fill="${color}"/><circle cx="128" cy="128" r="112" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="6"/>`
      + `<g transform="translate(128 128) scale(.62) translate(-128 -128)">${inner}</g></svg>`;
  }

  function image(role, style, color) {
    if (!D[role]) return null;
    const key = role + '|' + style + '|' + color;
    if (!cache[key]) {
      const img = new Image();
      img.onload = () => GM.emit('render');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgFor(role, style, color));
      cache[key] = img;
    }
    const img = cache[key];
    return img.complete && img.naturalWidth ? img : null;
  }

  /* 원점이 아이콘 중심. role이 'none'이면 아무것도 안 그림 */
  function draw(ctx, l) {
    const s = l.size;
    if (l.pos === 'none') return { w: s, h: s };
    const img = image(l.pos, l.style, l.color);
    if (img) {
      ctx.save();
      if (l.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; }
      ctx.drawImage(img, -s / 2, -s / 2, s, s);
      ctx.restore();
    }
    return { w: s, h: s };
  }

  /* 캐릭터 이름 왼쪽에 붙이기 */
  function snapToName(l) {
    const nm = S.layers.find((x) => x.role === 'charName');
    if (!nm || !l) return;
    const c = document.createElement('canvas').getContext('2d'), m = GM.Typo.measure(c, nm);
    l.x = Math.round(nm.x - (m.w / 2) * nm.scale - (l.size * l.scale) / 2 - 16);
    l.y = Math.round(nm.y);
    GM.emit('props'); GM.emit('render');
  }

  const find = () => S.layers.find((l) => l.type === 'roleicon') || null;

  /* 캐릭터 모드에 포지션 아이콘 레이어가 없으면 이름 레이어 위에 추가 */
  function ensureLayer() {
    if (find()) return;
    const nm = S.layers.find((x) => x.role === 'charName');
    if (!nm) return;
    const l = GM.Layers.makeRoleIcon({ game: 'char', mode: 'single', autoT: nm.autoT });
    S.layers.splice(S.layers.indexOf(nm) + 1, 0, l);
    snapToName(l);
  }

  GM.RoleIcon = { ROLES, draw, image, snapToName, ensureLayer, find };
})();
