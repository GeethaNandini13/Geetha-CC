/* IndexedDB layer: "items" (records per section), "files" (uploaded blobs), "kv" (settings, custom categories). */
const Db = (() => {
  let opening;
  const open = () => opening || (opening = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error("This browser has no IndexedDB, so nothing can be saved."));
    const r = indexedDB.open("academic-portal", 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("items", { keyPath: "id" }).createIndex("section", "section");
      d.createObjectStore("files", { keyPath: "id" }).createIndex("owner", "owner");
      d.createObjectStore("kv");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error || new Error("Could not open storage"));
    r.onblocked = () => rej(new Error("Storage is blocked by another tab. Close other portal tabs and reload."));
  }));
  /* resolves only after the transaction commits, so "Saved" means saved */
  async function tx(store, mode, work) {
    const db = await open();
    return new Promise((res, rej) => {
      let out; const t = db.transaction(store, mode);
      try { out = work(t.objectStore(store)); } catch (e) { return rej(e); }
      t.oncomplete = () => res(out && out.result);
      t.onerror = t.onabort = () => rej(t.error || new Error("Storage failed (the disk may be full)"));
    });
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const list = async section => (await tx("items", "readonly", s => s.index("section").getAll(section))).sort((a, b) => b.updated - a.updated);
  const get = id => tx("items", "readonly", s => s.get(id));
  async function put(section, data, id) {
    const old = id ? await get(id) : null, now = Date.now();
    const rec = { ...(old || {}), ...data, id: old ? old.id : uid(), section, created: old ? old.created : now, updated: now };
    await tx("items", "readwrite", s => s.put(rec));
    return rec;
  }
  const patch = async (id, data) => { const o = await get(id); if (!o) throw new Error("Item no longer exists"); return put(o.section, data, id); };
  const files = async owner => (await tx("files", "readonly", s => s.index("owner").getAll(owner))).sort((a, b) => a.added - b.added);
  const file = id => tx("files", "readonly", s => s.get(id));
  async function putFile(owner, field, f) {
    const rec = { id: uid(), owner, field, name: f.name, type: f.type || "application/octet-stream", size: f.size, added: Date.now(), blob: f };
    await tx("files", "readwrite", s => s.put(rec));
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* optional */ }
    return rec;
  }
  const delFile = id => tx("files", "readwrite", s => s.delete(id));
  async function del(id) {
    for (const f of await files(id)) await delFile(f.id);
    await tx("items", "readwrite", s => s.delete(id));
  }
  const kget = async (k, d) => { const v = await tx("kv", "readonly", s => s.get(k)); return v === undefined ? d : v; };
  const kset = (k, v) => tx("kv", "readwrite", s => s.put(v, k));
  return { list, get, put, patch, del, files, file, putFile, delFile, kget, kset, uid };
})();
