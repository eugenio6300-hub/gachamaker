/* 전역 네임스페이스 GM + 상태 + 이벤트 버스 + 공용 유틸 */
(function () {
  const GM = (window.GM = window.GM || {});
  const listeners = {};

  GM.on = (evt, fn) => { (listeners[evt] = listeners[evt] || []).push(fn); };
  GM.emit = (evt, data) => { (listeners[evt] || []).forEach((f) => f(data)); };
  GM.uid = (p) => (p || 'id') + '_' + Math.random().toString(36).slice(2, 9);

  /* 이벤트 종류
     render    : 캔버스만 다시 그리기
     props     : 인스펙터 입력값 동기화 (드래그 중 등)
     select    : 선택 레이어 변경
     structure : 레이어 목록/슬롯/폰트 목록 등 구조 변경 (패널 재생성)
     names     : 레이어 이름만 변경
     time      : 타임라인 시간 변경 */

  GM.defaultState = () => ({
    stage: { w: 1920, h: 1080 },
    bg: { c1: '#1b1f3a', c2: '#5b3a8e', angle: 160, imageRef: null, fit: 'cover' },
    layers: [],
    slots: {},        // 슬롯키 -> 에셋 id (업로드로 교체한 경우)
    // 내장 아이콘 팩 선택 (starStyle: 'builtin'이면 기본 단순 별)
    iconPack: {
      starStyle: '01_classic',
      starColors: { star3: '파랑', star4: '보라', star5: '금색', star6: '분홍' },
      // 심플 별(오각/사각)용 직접 지정 색: mode 'solid' 단색 / 'gradient' 위→아래
      custom: { star3: { mode: 'solid', c1: '#7cc4f4', c2: '#3a74b0' }, star4: { mode: 'solid', c1: '#b06cf2', c2: '#6a2cc4' },
        star5: { mode: 'solid', c1: '#ffc53a', c2: '#f08a00' }, star6: { mode: 'solid', c1: '#ff6f9a', c2: '#d01f55' } },
      cur: { cur1: '01_diamond', cur2: '02_crystal_cluster', cur3: '04_ticket', cur4: '03_gold_coin', cur5: '05_mana_orb' },
    },
    localFonts: [],   // {id, family, name}
    typos: [],
    bgLib: [],
    texLib: [],       // 내가 올린 질감 이미지 (에셋 id, js/gacha/bgfx.js)
    theme: null,      // 마지막으로 적용한 전체 테마 프리셋 (js/gacha/themes.js)        // 내 배경 목록 (에셋 id, js/core/bgimage.js)        // 타이포그래피 편집기에서 만든 타이포들 (js/typo/typo-store.js)
    duration: 3,
    // stars: 별 개수(3~6) / lobby: 대기 화면(켜기, 버튼 누르기 전 대기 시간(초)) / quote: 대사 화면(켜기, 유지 시간, 배경색)
    // mode: 'single' 단발 / 'ten' 10연
    // ten: 최저/최고 성급, 카드 등장 간격(초), 성급별 기본 일러(art[성급]), 10장(나오는 순서대로 성급/일러)
    // solo: 최고 성급 카드 단독 공개, soloDur: 한 장당 공개 시간(초) / 카드별 name: 단독 공개 때 이름
    // fxColor: 연출 색 ('auto' 성급 따라감 / 파랑·보라·금색·분홍 / 'custom' 직접 지정 fxCustom)
    // game: 'card' 카드형(가로 카드 일러) / 'char' 캐릭터형(투명 스탠딩 일러), charTheme: 캐릭터 모드 테마
    gacha: { game: 'card', charTheme: 'white', mode: 'single', fxColor: 'auto', fxCustom: { c1: '#ffffff', c2: '#7cc4f4' },
      ten: { min: 3, max: 5, per: 0.18, art: {}, solo: true, soloDur: 2.8,
        slots: [3, 4, 3, 3, 4, 3, 3, 4, 3, 5].map((n) => ({ id: GM.uid('r'), stars: n, art: null, name: '' })) },
      fx: 'flash', stars: 5, lobby: { on: true, hold: 1.5 }, quote: { on: true, hold: 1.8, bg: '#ffffff' } },
  });

  GM.State = Object.assign(GM.defaultState(), {
    selectedId: null,
    time: 3,
    playing: false,
    tryMode: false, // 체험 모드(대기 화면에서 버튼 클릭 대기)
  });

  GM.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  GM.hexA = (hex, a) => {
    const h = (hex || '#000000').replace('#', '');
    const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
})();
