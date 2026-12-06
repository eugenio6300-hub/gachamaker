/* 화면 탭 안의 "배경 이미지" 섹션: 내 배경 목록 + 적용할 곳 + 조정 */
(function () {
  const GM = window.GM;
  const { el, pickFile } = GM.UI;
  const S = GM.State;
  const B = () => GM.BgImage;
  let target = 'char';

  function build() {
    const box = el('div', { class: 'bgpanel' });
    // 질감 오버레이: 대기 화면 / 캐릭터 결과 배경에만 (배경 레이어가 있는 곳)
    const texBox = GM.PanelFx.texture(() => (target === 'lobby' || target === 'char') ? B().TARGETS[target].obj() : null);
    let ups = [];

    function slider(label, get, set, min, max, step) {
      const r = el('input', { type: 'range', min, max, step: step || 1 }), n = el('input', { type: 'number', min, max, step: step || 1, class: 'snum' });
      const put = (v) => { if (isNaN(v)) return; set(v); GM.emit('render'); };
      r.addEventListener('input', () => { n.value = r.value; put(+r.value); });
      n.addEventListener('input', () => { r.value = n.value; put(+n.value); });
      ups.push(() => { const v = get(); r.value = v; if (document.activeElement !== n) n.value = Math.round(v * 100) / 100; });
      return el('label', { class: 'frow' }, el('span', { class: 'flabel', text: label }), el('div', { class: 'srow' }, r, n));
    }

    function refresh() {
      ups = [];
      const T = B().TARGETS[target], o = T.obj();
      const cur = o && o[T.ref] ? o[T.ref].replace('asset:', '') : null;

      const tsel = el('select', {}, Object.entries(B().TARGETS).map(([k, t]) => el('option', { value: k, text: t.name })));
      tsel.value = target; tsel.addEventListener('change', () => { target = tsel.value; refresh(); });

      const upload = el('button', { class: 'btn sm', text: '+ 배경 이미지 올리기 (여러 장 가능)', onclick: () => pickFile('image/*', async (f) => {
        const id = await B().addToLibrary(f);
        if (!(T.obj() && T.obj()[T.ref])) B().apply(target, id); // 아직 배경이 없으면 바로 적용
        refresh(); GM.Store.save();
      }, true) });

      const lib = S.bgLib.filter((id) => GM.Assets.getUrl('asset:' + id));
      const grid = el('div', { class: 'bggrid' }, lib.map((id) => el('div', { class: 'bgthumb' + (id === cur ? ' on' : '') },
        el('img', { src: GM.Assets.getUrl('asset:' + id), title: GM.Assets.nameOf(id), onclick: () => { if (B().apply(target, id)) refresh(); } }),
        el('button', { class: 'bgdel', text: '✕', title: '목록에서 빼기', onclick: () => {
          if (!confirm('이 이미지를 내 배경 목록에서 뺄까요? (이미 적용된 곳은 그대로 남습니다)')) return;
          B().removeFromLibrary(id); refresh(); GM.Store.save();
        } }))));

      const fitSel = el('select', {}, [['cover', '채우기 (화면을 꽉 채움)'], ['contain', '맞추기 (전체가 보이게)'], ['stretch', '늘이기']].map(([v, t]) => el('option', { value: v, text: t })));

      const parts = [
        el('h4', { text: '배경 이미지' }),
        el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '적용할 곳' }), tsel),
        upload,
        lib.length ? grid : el('div', { class: 'hint', text: '올린 배경 이미지가 여기에 모입니다. 썸네일을 누르면 "적용할 곳"에 들어갑니다.' }),
      ];
      if (!o) parts.push(el('div', { class: 'hint', text: '이 화면의 배경 레이어가 없습니다. (레이어를 지웠다면 "초기화"로 되돌릴 수 있습니다)' }));
      if (o && (target === 'lobby' || target === 'char')) { texBox.refresh(); parts.push(texBox); }
      else if (cur) {
        fitSel.value = o[T.fit] || 'cover';
        fitSel.addEventListener('change', () => { o[T.fit] = fitSel.value; GM.emit('render'); });
        parts.push(
          el('div', { class: 'btnrow' },
            GM.Crop.button(() => o[T.ref], (r) => { S.bgLib.push(r.replace('asset:', '')); B().apply(target, r.replace('asset:', '')); }), // 자른 이미지도 내 배경 목록에
            el('button', { class: 'btn sm', text: '이 화면에서 배경 이미지 빼기', onclick: () => { B().apply(target, null); refresh(); } })),
          el('label', { class: 'frow' }, el('span', { class: 'flabel', text: '맞춤' }), fitSel),
          slider('확대', () => o[T.scale] || 1, (v) => { o[T.scale] = v; }, 0.5, 3, 0.01),
          slider('가로 이동', () => o[T.x] || 0, (v) => { o[T.x] = v; }, -S.stage.w / 2, S.stage.w / 2),
          slider('세로 이동', () => o[T.y] || 0, (v) => { o[T.y] = v; }, -S.stage.h / 2, S.stage.h / 2),
          el('button', { class: 'btn sm', text: '↺ 위치·확대 초기화', onclick: () => { o[T.scale] = 1; o[T.x] = 0; o[T.y] = 0; ups.forEach((u) => u()); GM.emit('render'); } }),
          slider('어둡게(%)', () => o.dim || 0, (v) => { o.dim = v; }, 0, 90),
          slider('흐리게', () => o.blur || 0, (v) => { o.blur = v; }, 0, 40),
          el('div', { class: 'hint', text: '어둡게/흐리게는 캐릭터나 글자가 배경에 묻힐 때 쓰면 좋습니다. 이미지가 없을 때는 각 화면의 배경 색이 보입니다.' }));
      }
      box.replaceChildren(...parts);
      ups.forEach((u) => u());
    }

    GM.on('structure', refresh);
    refresh();
    return box;
  }

  /* 다른 탭에서 "이 곳의 배경을 고르러 가기"용 */
  const setTarget = (k) => { target = k; GM.emit('structure'); };

  GM.PanelBg = { build, setTarget };
})();
