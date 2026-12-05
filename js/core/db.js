/* IndexedDB 래퍼: 업로드한 이미지/폰트 파일을 브라우저에 보관 */
(function () {
  const GM = window.GM;
  let dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB 없음'));
      const r = indexedDB.open('gachamaker', 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        ['images', 'fonts'].forEach((s) => {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
        });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }

  async function tx(store, mode, fn) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  }

  GM.DB = {
    put: (store, rec) => tx(store, 'readwrite', (s) => s.put(rec)).catch(() => {}),
    del: (store, id) => tx(store, 'readwrite', (s) => s.delete(id)).catch(() => {}),
    all: (store) => tx(store, 'readonly', (s) => s.getAll()).catch(() => []),
  };
})();
