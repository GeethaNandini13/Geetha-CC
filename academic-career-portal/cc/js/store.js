/* Persistent storage in IndexedDB. "kv" holds lists and saved code, "files" holds PDFs. */
const Store = (() => {
  let opening;
  const open = () => opening || (opening = new Promise((res, rej) => {
    const r = indexedDB.open("cloud-portal", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("kv");
      r.result.createObjectStore("files", { keyPath: "id" }).createIndex("owner", "owner");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  /* resolves only after the transaction has committed, so "Saved" really means saved */
  async function tx(name, mode, work) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(name, mode), req = work(t.objectStore(name));
      t.oncomplete = () => res(req && req.result);
      t.onerror = t.onabort = () => rej(t.error || new Error("Storage failed"));
    });
  }
  const get = k => tx("kv", "readonly", s => s.get(k));
  const set = (k, v) => tx("kv", "readwrite", s => s.put(v, k));
  const del = k => tx("kv", "readwrite", s => s.delete(k));
  const keys = () => tx("kv", "readonly", s => s.getAllKeys());
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* list(key, seed): the saved list, or the seed the first time */
  async function list(key, seed) {
    let v = await get(key);
    if (v === undefined) { v = seed(); await set(key, v); }
    return v;
  }

  const files = async owner => (await tx("files", "readonly", s => s.index("owner").getAll(owner))).sort((a, b) => a.added - b.added);
  const file = id => tx("files", "readonly", s => s.get(id));
  async function putFile(owner, blob, name, replaceId) {
    const old = replaceId && await file(replaceId);
    const rec = { id: old ? old.id : uid(), owner, name, size: blob.size, added: old ? old.added : Date.now(), blob };
    await tx("files", "readwrite", s => s.put(rec));
    navigator.storage?.persist?.().catch(() => {});
    return rec;
  }
  const delFile = id => tx("files", "readwrite", s => s.delete(id));
  /* remove everything attached to an experiment / sub-experiment / resource */
  async function purge(owner) {
    for (const f of await files(owner)) await delFile(f.id);
    for (const k of await keys()) if (String(k).startsWith("code:" + owner + ":")) await del(k);
  }
  return { get, set, del, list, uid, files, file, putFile, delFile, purge };
})();
