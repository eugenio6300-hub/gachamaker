/* 웹폰트(Google Fonts) 로딩 + 내 폰트 파일 업로드 */
(function () {
  const GM = window.GM;
  const S = GM.State;

  const GOOGLE = GM.FontList.list; // 폰트 목록은 js/typo/font-list.js 에서 관리


  const links = {};

  /* 목록의 폰트 불러오기: faces(@font-face) / css(웹폰트 CSS 주소) / file(폰트 파일 경로) / 아무것도 없으면 구글 폰트 */
  function addLink(family) {
    if (links[family]) return links[family];
    const e = GOOGLE.find((g) => g.f === family);
    if (!e) return Promise.resolve();
    let p;
    if (e.faces) { // @font-face 를 그대로 옮긴 방식
      p = Promise.all(e.faces.map((fc) => new FontFace(family, `url("${/[^\x00-\x7f]/.test(fc.url) ? encodeURI(fc.url) : fc.url}")`, // 한글 파일 이름은 주소용으로 변환
 { weight: String(fc.weight || 400), display: 'swap' })
        .load().then((f) => document.fonts.add(f)).catch(() => console.warn('폰트를 못 불러옴:', fc.url))));
    } else if (e.file) {
      const face = new FontFace(family, `url("${e.file}")`, { weight: e.w ? e.w.join(' ') : '400' });
      p = face.load().then((f) => document.fonts.add(f)).catch(() => console.warn('폰트 파일을 못 불러옴:', e.file));
    } else {
      let href = e.css;
      if (!href) {
        let q = encodeURIComponent(family).replace(/%20/g, '+');
        if (e.w) q += ':wght@' + e.w.join(';');
        href = `https://fonts.googleapis.com/css2?family=${q}&display=swap`;
      }
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = href;
      p = new Promise((res) => { link.onload = res; link.onerror = res; });
      document.head.append(link);
    }
    links[family] = p;
    return p;
  }

  const weightsFor = (family) => {
    const e = GOOGLE.find((g) => g.f === family);
    return e && e.w ? e.w : [400];
  };

  const snapWeight = (family, w) => {
    const ws = weightsFor(family);
    return ws.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a), ws[0]);
  };

  /* 레이어의 폰트와 글자를 캔버스에서 쓸 수 있도록 미리 로드 */
  async function ensure(layer) {
    const f = layer.font;
    if (!S.localFonts.some((x) => x.family === f.family)) await addLink(f.family);
    const txt = (layer.text || 'A') + (layer.cost || '');
    try { await document.fonts.load(`${f.weight} 40px "${f.family}"`, txt); } catch (e) { /* 무시 */ }
    GM.emit('render');
  }

  const ensureAll = () => Promise.all(S.layers.filter((l) => l.type === 'text' || l.type === 'button').map(ensure).concat([GM.TypoStore.ensureAll()]));

  async function registerLocal(rec) {
    const face = new FontFace(rec.family, await rec.blob.arrayBuffer());
    await face.load();
    document.fonts.add(face);
  }

  async function addLocalFile(file) {
    const family = file.name.replace(/\.[^.]+$/, '').replace(/["']/g, '');
    const rec = { id: GM.uid('f'), family, name: file.name, blob: file };
    await registerLocal(rec);
    await GM.DB.put('fonts', rec);
    S.localFonts.push({ id: rec.id, family, name: file.name });
    GM.emit('structure');
    return family;
  }

  async function restoreLocal() {
    const rows = await GM.DB.all('fonts');
    for (const r of rows) { try { await registerLocal(r); } catch (e) { /* 무시 */ } }
  }

  /* 폰트 선택용 전체 목록 */
  /* 목록에 없는 폰트(이전 버전의 내장 폰트 등)는 기본 폰트로 바꿈. 바꾼 개수를 돌려줌 */
  function migrate(font, kind) {
    if (!font || GOOGLE.some((g) => g.f === font.family) || S.localFonts.some((x) => x.family === font.family)) return 0;
    font.family = GM.FontList.defaults[kind] || GM.FontList.defaults.title;
    font.weight = snapWeight(font.family, font.weight || 400);
    return 1;
  }

  const allFamilies = () => GOOGLE.map((g) => g.f).concat(S.localFonts.map((x) => x.family));

  document.fonts && document.fonts.addEventListener('loadingdone', () => GM.emit('render'));

  GM.Fonts = { GOOGLE, weightsFor, snapWeight, migrate, ensure, ensureAll, addLocalFile, restoreLocal, allFamilies };
})();
