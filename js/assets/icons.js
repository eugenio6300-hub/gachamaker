/* 성급 아이콘 / 재화 아이콘 슬롯. 기본은 내장 SVG, 업로드하면 슬롯 교체 */
(function () {
  const GM = window.GM;

  const SLOTS = [
    { key: 'star3', label: '3성', group: 'star' },
    { key: 'star4', label: '4성', group: 'star' },
    { key: 'star5', label: '5성', group: 'star' },
    { key: 'star6', label: '6성', group: 'star' },
    { key: 'starOff', label: '빈 별', group: 'star' },
    { key: 'cur1', label: '유료재화', group: 'cur' },
    { key: 'cur2', label: '무료재화', group: 'cur' },
    { key: 'cur3', label: '뽑기권', group: 'cur' },
    { key: 'cur4', label: '코인', group: 'cur' },
    { key: 'cur5', label: '기타재화', group: 'cur' },
  ];

  const svg = (inner, defs) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><defs>${defs || ''}</defs>${inner}</svg>`;
  const grad = (id, a, b) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

  function starPts() {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 48 : 112, a = -Math.PI / 2 + (i * Math.PI) / 5;
      p.push((128 + r * Math.cos(a)).toFixed(1) + ',' + (132 + r * Math.sin(a)).toFixed(1));
    }
    return p.join(' ');
  }
  const star = (a, b, line) =>
    svg(`<polygon points="${starPts()}" fill="url(#g)" stroke="${line}" stroke-width="10" stroke-linejoin="round"/>`, grad('g', a, b));

  const BUILD = {
    star3: () => star('#e6f6ff', '#7cc4f4', '#3a74b0'),
    star4: () => star('#e6c8ff', '#8a3fe0', '#4a1d8c'),
    star5: () => star('#fff3a8', '#ff9d1a', '#9a4d00'),
    star6: () => star('#ffc2d4', '#ff3a6e', '#8f1138'),
    starOff: () => star('#8a8a99', '#4b4b5a', '#2a2a35'),
    cur1: () => svg(`<polygon points="128,20 216,96 128,236 40,96" fill="url(#g)" stroke="#0b5b7a" stroke-width="10" stroke-linejoin="round"/><polygon points="128,20 160,96 128,236 96,96" fill="#ffffff" opacity=".35"/>`, grad('g', '#b8f5ff', '#18a8e0')),
    cur2: () => svg(`<polygon points="128,24 208,70 208,168 128,232 48,168 48,70" fill="url(#g)" stroke="#1f6b3a" stroke-width="10" stroke-linejoin="round"/><polygon points="128,24 208,70 128,116 48,70" fill="#fff" opacity=".35"/>`, grad('g', '#c8ffc9', '#2fbf5a')),
    cur3: () => svg(`<path d="M24 80 H232 V112 A16 16 0 0 0 232 144 V176 H24 V144 A16 16 0 0 0 24 112 Z" fill="url(#g)" stroke="#8a2a55" stroke-width="10" stroke-linejoin="round"/><line x1="96" y1="86" x2="96" y2="170" stroke="#fff" stroke-width="6" stroke-dasharray="10 10" opacity=".8"/>`, grad('g', '#ffc2de', '#ee4d98')),
    cur4: () => svg(`<circle cx="128" cy="128" r="104" fill="url(#g)" stroke="#8a5a00" stroke-width="10"/><circle cx="128" cy="128" r="76" fill="none" stroke="#b27a00" stroke-width="8"/><text x="128" y="152" font-size="84" font-weight="900" text-anchor="middle" fill="#b27a00" font-family="Arial,sans-serif">C</text>`, grad('g', '#fff0a0', '#f2a800')),
    cur5: () => svg(`<circle cx="128" cy="128" r="104" fill="url(#g)" stroke="#3b2a8a" stroke-width="10"/><ellipse cx="98" cy="90" rx="40" ry="24" fill="#fff" opacity=".45"/>`, '<radialGradient id="g" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#e2d4ff"/><stop offset="1" stop-color="#6a3de0"/></radialGradient>'),
  };

  const cache = {};
  function getDefault(key) {
    if (!BUILD[key]) return null;
    if (!cache[key]) {
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(BUILD[key]());
      const img = new Image();
      img.onload = () => GM.emit('render');
      img.src = url;
      cache[key] = { img, url };
    }
    return cache[key];
  }

  GM.Icons = { SLOTS, getDefault };
})();
