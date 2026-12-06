/* 배경 이미지: 그리기 도우미 + 적용할 곳 + 내 배경 목록
   조정값: 맞춤(cover/contain/stretch), 확대, 가로/세로 이동, 어둡게(%), 흐리게(px) */
(function () {
  const GM = window.GM;
  const S = GM.State;

  /* (x,y,W,H) 영역에 이미지를 맞춰 그림. o = { fit, scale, ox, oy, dim, blur } */
  const blurCache = new Map();
  function draw(ctx, img, x, y, W, H, o) {
    o = o || {};
    const blur = Math.max(0, o.blur || 0);
    if (blur) { // 흐리게: 흐린 결과를 한 번 만들어 두고 재사용 (ctx.filter 없이 → 사파리에서도 동작)
      const key = JSON.stringify([img.src, W, H, o]);
      let c = blurCache.get(key);
      if (!c) {
        const base = document.createElement('canvas'); base.width = Math.round(W); base.height = Math.round(H);
        draw(base.getContext('2d'), img, 0, 0, W, H, Object.assign({}, o, { blur: 0, dim: 0, _grow: blur }));
        c = GM.BgFx.blurred(base, blur);
        if (blurCache.size > 12) blurCache.clear();
        blurCache.set(key, c);
      }
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, W, H); ctx.clip(); ctx.drawImage(c, x, y, W, H);
      if (o.dim > 0) { ctx.fillStyle = `rgba(0,0,0,${GM.clamp(o.dim, 0, 100) / 100})`; ctx.fillRect(x, y, W, H); }
      ctx.restore();
      return;
    }
    const grow = o._grow || 0; // 흐리게 할 때 가장자리가 비지 않게 살짝 키움
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, W, H); ctx.clip();
    if (o.fit === 'stretch') ctx.drawImage(img, x - grow * 2, y - grow * 2, W + grow * 4, H + grow * 4);
    else {
      let k = o.fit === 'contain' ? Math.min(W / img.naturalWidth, H / img.naturalHeight) : Math.max(W / img.naturalWidth, H / img.naturalHeight);
      k *= (o.scale || 1) * (grow ? 1 + (grow * 4) / Math.min(W, H) : 1);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      ctx.drawImage(img, x + (W - iw) / 2 + (o.ox || 0), y + (H - ih) / 2 + (o.oy || 0), iw, ih);
    }
    if (o.dim > 0) { ctx.fillStyle = `rgba(0,0,0,${GM.clamp(o.dim, 0, 100) / 100})`; ctx.fillRect(x, y, W, H); }
    ctx.restore();
  }

  /* 적용할 곳: 각 대상의 이미지/조정값이 어느 객체의 어떤 이름에 저장되는지 */
  const layer = (role) => () => S.layers.find((l) => l.role === role) || null;
  const TARGETS = {
    lobby: { name: '대기 화면 배경', obj: layer('lobbyBg'), ref: 'art', fit: 'bfit', scale: 'artScale', x: 'artX', y: 'artY' },
    quote: { name: '대사 화면 배경 (화이트 섬광)', obj: () => S.gacha.quote, ref: 'img', fit: 'bfit', scale: 'bscale', x: 'bx', y: 'by' },
    char: { name: '캐릭터 결과 배경', obj: layer('charBg'), ref: 'art', fit: 'bfit', scale: 'artScale', x: 'artX', y: 'artY' },
    stage: { name: '10연 결과 / 기본 배경', obj: () => S.bg, ref: 'imageRef', fit: 'fit', scale: 'bscale', x: 'bx', y: 'by' },
  };

  /* 대상의 조정값을 draw()에 넘길 모양으로 */
  function opts(key, o) {
    const T = TARGETS[key];
    return { fit: o[T.fit] || 'cover', scale: o[T.scale] || 1, ox: o[T.x] || 0, oy: o[T.y] || 0, dim: o.dim || 0, blur: o.blur || 0 };
  }

  /* 내 배경 목록 (에셋 id). 파일은 브라우저(IndexedDB)에 저장됨 */
  async function addToLibrary(file) {
    const id = await GM.Assets.addFile(file);
    S.bgLib.push(id);
    return id;
  }
  function removeFromLibrary(id) { S.bgLib = S.bgLib.filter((x) => x !== id); }

  function apply(key, id) {
    const T = TARGETS[key], o = T.obj();
    if (!o) return false;
    o[T.ref] = id ? 'asset:' + id : null;
    GM.emit('structure'); GM.emit('render');
    return true;
  }

  GM.BgImage = { draw, TARGETS, opts, addToLibrary, removeFromLibrary, apply };
})();
