/* 배경 효과 설정 칸 (캐릭터 탭 / 화면 탭에서 재사용)
   texture(getLayer): 질감 오버레이 / frame(getLayer): 블러 프레임 + 원형 그라데이션 */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;
  const X = () => GM.BgFx;

  /* 슬라이더 + 숫자 (값 동기화 함수는 ups에 모음) */
  function slider(ups, label, get, set, min, max, step) {
    const r = el('input', { type: 'range', min, max, step: step || 1 }), n = el('input', { type: 'number', min, max, step: step || 1, class: 'snum' });
    const put = (v) => { if (isNaN(v)) return; set(v); GM.emit('render'); };
    r.addEventListener('input', () => { n.value = r.value; put(+r.value); });
    n.addEventListener('input', () => { r.value = n.value; put(+n.value); });
    ups.push(() => { const v = get(); r.value = v; if (document.activeElement !== n) n.value = Math.round(v * 100) / 100; });
    return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: label }), el('div', { class: 'srow' }, r, n));
  }
  const check = (label, get, set) => { const c = el('input', { type: 'checkbox' }); c.checked = !!get(); c.addEventListener('change', () => { set(c.checked); GM.emit('structure'); GM.emit('render'); }); return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: label }), c); };

  /* ---------- 질감 오버레이 ---------- */
  function texture(getLayer) {
    const box = el('div', { class: 'fxbox' });
    function refresh() {
      const l = getLayer(), ups = [];
      if (!l) { box.replaceChildren(); return; }
      if (!l.tex) l.tex = X().defaultTex();
      const tx = l.tex;
      const thumb = (key, name) => el('button', { class: 'texthumb' + (tx.key === key ? ' on' : ''), title: name, onclick: () => X().setTexture(l, key) },
        key === 'none' ? el('span', { text: '없음' }) : el('img', { src: X().texUrl(key), alt: name }), el('small', { text: name }));
      const mine = S.texLib.filter((id) => GM.Assets.getUrl('asset:' + id)).map((id, i) => thumb('asset:' + id, '내 질감 ' + (i + 1)));
      const upload = el('button', { class: 'texthumb add', title: '내 질감 이미지 올리기', onclick: () => pickFile('image/*', async (f) => {
        const id = await GM.Assets.addFile(f); S.texLib.push(id); X().setTexture(l, 'asset:' + id); GM.Store.save();
      }) }, el('span', { text: '+' }), el('small', { text: '내 질감' }));
      const parts = [
        el('h4', { text: '질감 오버레이' }),
        el('div', { class: 'texgrid' }, thumb('none', '없음'), X().TEXTURES.map((t) => thumb(t.key, t.name)), mine, upload),
      ];
      if (tx.key !== 'none') {
        const bsel = el('select', {}, X().BLENDS.map(([v, t]) => el('option', { value: v, text: t })));
        bsel.value = tx.blend; bsel.addEventListener('change', () => { tx.blend = bsel.value; GM.emit('render'); });
        parts.push(el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '합성 방식' }), bsel),
          slider(ups, '진하기(%)', () => tx.amount, (v) => { tx.amount = v; }, 0, 100),
          slider(ups, '확대', () => tx.scale || 1, (v) => { tx.scale = v; }, 1, 3, 0.05),
          el('div', { class: 'hint', text: '종이는 "곱하기", 빛·파티클은 "스크린", 물결은 "소프트 라이트"가 잘 어울립니다. 질감을 고르면 어울리는 방식으로 자동 설정됩니다.' }));
      }
      box.replaceChildren(...parts);
      ups.forEach((u) => u());
    }
    GM.on('structure', refresh);
    refresh();
    box.refresh = refresh; // 대상이 바뀌면 밖에서 다시 그리게
    return box;
  }

  /* ---------- 블러 프레임 + 원형 그라데이션 ---------- */
  function frame(getLayer, getCenterTarget) {
    const box = el('div', { class: 'fxbox' });
    function refresh() {
      const l = getLayer(), ups = [];
      if (!l) { box.replaceChildren(); return; }
      if (!l.frame) l.frame = X().defaultFrame();
      const fr = l.frame;
      const parts = [
        el('h4', { text: '블러 프레임 / 원형 그라데이션' }),
        check('가장자리 흐림', () => fr.blurOn, (v) => { fr.blurOn = v; }),
      ];
      if (fr.blurOn) parts.push(slider(ups, '흐림 정도', () => fr.blur, (v) => { fr.blur = v; }, 2, 80));
      parts.push(check('원형 그라데이션', () => fr.colorOn, (v) => { fr.colorOn = v; }));
      if (fr.colorOn) {
        const col = el('input', { type: 'color', value: fr.color });
        col.addEventListener('input', () => { fr.color = col.value; GM.emit('render'); });
        const SW = ['#000000', '#ffffff', '#1b1f3a', '#ff6f9a', '#ffc53a', '#7cc4f4'];
        parts.push(el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '가장자리 색' }), col),
          el('div', { class: 'swatches' }, SW.map((c) => el('button', { class: 'sw', style: `background:${c}`, title: c, onclick: () => { fr.color = c; col.value = c; GM.emit('render'); } }))),
          slider(ups, '진하기(%)', () => fr.strength, (v) => { fr.strength = v; }, 0, 100));
      }
      if (fr.blurOn || fr.colorOn) {
        parts.push(
          slider(ups, '선명한 영역(%)', () => fr.size, (v) => { fr.size = v; }, 0, 100),
          slider(ups, '부드러움(%)', () => fr.soft, (v) => { fr.soft = v; }, 1, 100),
          slider(ups, '중심 가로(%)', () => Math.round(fr.cx * 100), (v) => { fr.cx = v / 100; }, 0, 100),
          slider(ups, '중심 세로(%)', () => Math.round(fr.cy * 100), (v) => { fr.cy = v / 100; }, 0, 100),
          el('div', { class: 'btnrow' },
            getCenterTarget ? el('button', { class: 'btn sm', text: '캐릭터 쪽으로 중심 맞추기', onclick: () => {
              const t = getCenterTarget(); if (!t) return;
              fr.cx = GM.clamp(t.x / S.stage.w, 0, 1); fr.cy = GM.clamp(t.y / S.stage.h, 0, 1); ups.forEach((u) => u()); GM.emit('render');
            } }) : null,
            el('button', { class: 'btn sm', text: '↺ 기본값', onclick: () => { l.frame = Object.assign(X().defaultFrame(), { blurOn: fr.blurOn, colorOn: fr.colorOn }); GM.emit('structure'); GM.emit('render'); } })),
          el('div', { class: 'hint', text: '가운데(선명한 영역)는 그대로 두고 바깥으로 갈수록 흐려지거나 색이 진해집니다. 캐릭터가 오른쪽에 있으면 "캐릭터 쪽으로 중심 맞추기"를 눌러보세요.' }));
      }
      box.replaceChildren(...parts);
      ups.forEach((u) => u());
    }
    GM.on('structure', refresh);
    refresh();
    return box;
  }

  GM.PanelFx = { texture, frame };
})();
