/* 포지션 아이콘 추가분 (총 / 스태프 / 망치 / 창 / 레티클)
   role-icons-data.js 뒤에 불러와서 같은 목록에 이어 붙입니다.
   tpl: 256x256 SVG, {C} 자리에 색이 들어감. 새 아이콘은 이 파일에 한 줄 추가하면 됩니다. */
(function () {
  const H = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">';
  const add = {
    gun: {
      name: '총',
      tpl: H
        + '<rect x="24" y="72" width="204" height="50" rx="9" fill="{C}"/>'
        + '<rect x="40" y="122" width="116" height="20" rx="6" fill="{C}"/>'
        + '<path d="M136 128 H194 L178 214 a9 9 0 0 1 -9 8 H138 a9 9 0 0 1 -9 -11 Z" fill="{C}"/>'
        + '<path d="M100 142 V158 Q100 172 114 172 H128" fill="none" stroke="{C}" stroke-width="12" stroke-linecap="round"/>'
        + '<rect x="60" y="86" width="96" height="9" rx="4.5" fill="#000" fill-opacity=".28"/>'
        + '<rect x="216" y="62" width="14" height="14" rx="3" fill="{C}"/>'
        + '<rect x="24" y="62" width="14" height="14" rx="3" fill="{C}"/></svg>'
    },
    staff: {
      name: '스태프',
      tpl: H + '<g transform="rotate(45 128 128)">'
        + '<rect x="120" y="90" width="16" height="150" rx="8" fill="{C}"/>'
        + '<path d="M92 48 Q92 102 128 102 Q164 102 164 48" fill="none" stroke="{C}" stroke-width="14" stroke-linecap="round"/>'
        + '<circle cx="128" cy="56" r="28" fill="{C}"/>'
        + '<circle cx="119" cy="47" r="8" fill="#fff" fill-opacity=".55"/>'
        + '</g></svg>'
    },
    hammer: {
      name: '망치',
      tpl: H + '<g transform="rotate(45 128 128)">'
        + '<rect x="119" y="78" width="18" height="162" rx="8" fill="{C}"/>'
        + '<rect x="60" y="22" width="136" height="66" rx="12" fill="{C}"/>'
        + '<rect x="60" y="22" width="22" height="66" rx="8" fill="#000" fill-opacity=".28"/>'
        + '<rect x="174" y="22" width="22" height="66" rx="8" fill="#000" fill-opacity=".28"/>'
        + '</g></svg>'
    },
    spear: {
      name: '창',
      tpl: H + '<g transform="rotate(45 128 128)">'
        + '<rect x="121" y="86" width="14" height="154" rx="7" fill="{C}"/>'
        + '<path d="M128 6 Q162 40 152 86 L128 78 L104 86 Q94 40 128 6 Z" fill="{C}"/>'
        + '<path d="M128 22 Q140 48 136 74 L128 70 Z" fill="#000" fill-opacity=".28"/>'
        + '<rect x="108" y="86" width="40" height="14" rx="7" fill="{C}"/>'
        + '</g></svg>'
    },
    reticle: {
      name: '레티클',
      tpl: H
        + '<circle cx="128" cy="128" r="80" fill="none" stroke="{C}" stroke-width="14"/>'
        + '<circle cx="128" cy="128" r="12" fill="{C}"/>'
        + '<g stroke="{C}" stroke-width="14" stroke-linecap="round">'
        + '<line x1="128" y1="20" x2="128" y2="78"/><line x1="128" y1="178" x2="128" y2="236"/>'
        + '<line x1="20" y1="128" x2="78" y2="128"/><line x1="178" y1="128" x2="236" y2="128"/></g></svg>'
    }
  };
  Object.assign(window.GM.RoleIconData, add);
})();
