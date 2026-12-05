/* 이미지 에셋 관리. ref 문자열: 'asset:<id>' 또는 'slot:<슬롯키>' */
(function () {
  const GM = window.GM;
  const imgs = {}; // id -> {id, name, blob, url, img}

  const loadImg = (src) => new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

  async function addBlob(blob, name, id) {
    id = id || GM.uid('a');
    const url = URL.createObjectURL(blob);
    const img = await loadImg(url);
    imgs[id] = { id, name, blob, url, img };
    return id;
  }

  async function addFile(file) {
    const id = await addBlob(file, file.name);
    await GM.DB.put('images', { id, name: file.name, blob: file });
    return id;
  }

  async function restore() {
    const rows = await GM.DB.all('images');
    for (const r of rows) { try { await addBlob(r.blob, r.name, r.id); } catch (e) { /* 깨진 항목 무시 */ } }
  }

  function resolve(ref) {
    if (!ref) return null;
    const [kind, key] = ref.split(':');
    if (kind === 'asset') return imgs[key] ? { img: imgs[key].img, url: imgs[key].url } : null;
    if (kind === 'slot') {
      const aid = GM.State.slots[key];
      if (aid && imgs[aid]) return { img: imgs[aid].img, url: imgs[aid].url };
      const packed = GM.IconPack.get(key);
      if (packed) return packed;
      return GM.Icons.getDefault(key);
    }
    return null;
  }

  const getImage = (ref) => { const r = resolve(ref); return r && r.img && r.img.complete && r.img.naturalWidth ? r.img : null; };
  const getUrl = (ref) => { const r = resolve(ref); return r ? r.url : ''; };

  function setSlot(key, assetId) {
    if (assetId) GM.State.slots[key] = assetId; else delete GM.State.slots[key];
    GM.emit('structure');
  }

  GM.Assets = { addFile, restore, getImage, getUrl, setSlot, nameOf: (id) => (imgs[id] ? imgs[id].name : '') };
})();
