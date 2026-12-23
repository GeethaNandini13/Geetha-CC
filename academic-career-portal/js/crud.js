/* Generic, schema-driven manager used by Hackathons, Projects, Hands-On, Certificates and Career.
   One config object per section: fields, categories, card layout. Add / edit / delete / view / upload, all persisted in IndexedDB. */
function Section(cfg) {
  const MAXF = 80 * 1048576;
  let items = [], covers = {}, custom = [], filter = "All", query = "", urls = [], box;
  const allCats = () => [...cfg.cats, ...custom];
  const url = blob => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
  const freeUrls = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
  const F = k => cfg.fields.find(f => f.k === k);
  const fileFields = () => cfg.fields.filter(f => f.t === "image" || f.t === "files");

  async function load() {
    custom = await Db.kget("cats:" + cfg.key, []);
    items = await Db.list(cfg.key);
    if (cfg.sort) items.sort(cfg.sort);
    covers = {};
    for (const it of items) { const fs = await Db.files(it.id); it._files = fs; if (cfg.cover) { const c = fs.find(f => f.field === cfg.cover); if (c) covers[it.id] = c; } }
  }

  /* ---------- list page ---------- */
  async function render(el, params) {
    box = el; freeUrls();
    el.innerHTML = `<div class="loader"><i></i></div>`;
    try { await load(); } catch (e) { el.innerHTML = `<div class="glass pad empty"><h2>Storage unavailable</h2><p>${esc(e.message)}</p></div>`; return; }
    paint();
    if (params && params.get("add")) { history.replaceState(null, "", "#/" + cfg.route); openForm(); }
  }

  function visible() {
    const k = query.trim().toLowerCase();
    return items.filter(i => (filter === "All" || i[cfg.catField] === filter) &&
      (!k || cfg.fields.some(f => ["text", "textarea", "tags", "cat", "select"].includes(f.t) && String(i[f.k] || "").toLowerCase().includes(k))));
  }

  function paint() {
    freeUrls();
    const list = visible();
    const counts = c => items.filter(i => i[cfg.catField] === c).length;
    box.innerHTML = `<div class="view">
      <div class="head"><div><p class="over">${esc(cfg.eyebrow)}</p><h1>${esc(cfg.title)}</h1><p class="mu">${esc(cfg.blurb)}</p></div>
        <button class="btn primary" id="addNew">${ico("plus")} Add New ${esc(cfg.singular)}</button></div>
      ${items.length ? `<div class="toolbar">
        <input type="search" id="q" placeholder="Search ${esc(cfg.title.toLowerCase())}…" aria-label="Search" value="${esc(query)}">
        <div class="chips" role="group" aria-label="Filter by ${esc(cfg.catLabel)}">
          ${["All", ...allCats().filter(c => counts(c) || cfg.cats.includes(c) && items.length < 40)].map(c => `<button class="chip ${filter === c ? "on" : ""}" data-f="${esc(c)}">${esc(c)}${c === "All" ? ` · ${items.length}` : counts(c) ? ` · ${counts(c)}` : ""}</button>`).join("")}
          <button class="chip" id="mgCats">${ico("tag")} Categories</button></div></div>` : ""}
      <div id="list">${!items.length ? emptyState() : !list.length ? `<div class="glass pad empty"><h3>No matches</h3><p class="mu">Nothing matches this filter. Try another category or clear the search.</p><button class="btn" id="clr">Clear filters</button></div>` : cfg.group ? grouped(list) : `<div class="grid">${list.map(card).join("")}</div>`}</div></div>`;
    $("#addNew").onclick = () => openForm();
    const e = $("#clr"); if (e) e.onclick = () => { filter = "All"; query = ""; paint(); };
    const qi = $("#q"); if (qi) qi.oninput = () => { query = qi.value; const pos = qi.selectionStart; paintList(); };
    $$("[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f; paint(); });
    const mg = $("#mgCats"); if (mg) mg.onclick = manageCats;
    const em = $("#emptyAdd"); if (em) em.onclick = () => openForm();
    wireCards(); enhance(box);
  }
  function paintList() {   /* re-render only the list so the search box keeps focus */
    freeUrls(); const list = visible(), l = $("#list");
    l.innerHTML = !list.length ? `<div class="glass pad empty"><h3>No matches</h3><p class="mu">Nothing matches your search.</p></div>` : cfg.group ? grouped(list) : `<div class="grid">${list.map(card).join("")}</div>`;
    wireCards(); enhance(l);
  }
  const emptyState = () => `<div class="glass pad empty reveal"><div class="orbi">${ico(cfg.icon)}</div><h2>${esc(cfg.emptyTitle)}</h2><p class="mu">${esc(cfg.emptyText)}</p>
    <button class="btn primary" id="emptyAdd">${ico("plus")} Add New ${esc(cfg.singular)}</button></div>`;

  function grouped(list) {
    const g = {}; list.forEach(i => (g[i[cfg.catField] || "Uncategorised"] ||= []).push(i));
    return Object.keys(g).sort().map(k => {
      const done = cfg.progress ? g[k].filter(i => i.status === "Completed").length : 0, pct = Math.round(done / g[k].length * 100);
      return `<div class="group reveal"><h3>${esc(k)}</h3><span class="tag">${g[k].length} ${g[k].length === 1 ? "activity" : "activities"}</span>
        ${cfg.progress ? `<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><small class="mu">${done}/${g[k].length} done</small>` : ""}</div>
        <div class="grid">${g[k].map(card).join("")}</div>`;
    }).join("");
  }

  function badge(i) {
    return (cfg.badges ? cfg.badges(i) : []).filter(Boolean).map(b => `<span class="tag ${b[1] || ""}">${esc(b[0])}</span>`).join(" ");
  }
  function linkBtns(i, cls = "btn sm") {
    return (cfg.links || []).map(l => safeUrl(i[l.f]) ? `<a class="${cls}" href="${esc(safeUrl(i[l.f]))}" target="_blank" rel="noopener noreferrer">${ico(l.icon || "link")} ${esc(l.l)}</a>` : "").join("");
  }
  function card(i) {
    const c = covers[i.id];
    return `<article class="glass tilt shine card reveal" data-id="${i.id}">
      ${cfg.cover ? `<div class="cover">${c ? `<img src="${url(c.blob)}" alt="" loading="lazy">` : ico(cfg.icon)}</div>` : ""}
      <div class="body"><div class="row">${badge(i)}</div><h3>${esc(cfg.titleOf(i))}</h3>
        ${cfg.subOf && cfg.subOf(i) ? `<div class="mu" style="font-weight:600">${esc(cfg.subOf(i))}</div>` : ""}
        ${i[cfg.descField] ? `<p class="clip">${esc(i[cfg.descField])}</p>` : ""}
        <div class="meta">${(cfg.metaOf ? cfg.metaOf(i) : []).filter(Boolean).map(m => `<span>${esc(m)}</span>`).join("")}</div>
        <div class="foot"><div class="row" style="margin-bottom:10px">${linkBtns(i)}${quickBtns(i)}</div>
          <div class="row"><button class="btn sm primary" data-a="view">${ico("eye")} View</button>
          ${cfg.progress ? `<button class="btn sm" data-a="toggle">${ico("check")} ${i.status === "Completed" ? "Reopen" : "Mark done"}</button>` : ""}
          <button class="btn sm" data-a="edit" aria-label="Edit ${esc(cfg.titleOf(i))}">${ico("edit")}</button>
          <button class="btn sm danger" data-a="del" aria-label="Delete ${esc(cfg.titleOf(i))}">${ico("trash")}</button></div></div></div></article>`;
  }
  function quickBtns(i) {
    return (cfg.quick || []).map(q => { const f = firstFile(i, q.fields); return f ? `<button class="btn sm" data-q="${q.a}" data-fid="${f.id}">${ico(q.a === "download" ? "download" : "eye")} ${esc(q.l)}</button>` : ""; }).join("");
  }
  const firstFile = (i, fields) => { for (const k of fields) { const f = (i._files || []).find(x => x.field === k); if (f) return f; } return null; };

  function wireCards(root = box) {
    $$("article[data-id]", root).forEach(a => {
      const id = a.dataset.id, it = () => items.find(x => x.id === id);
      a.onclick = e => {
        const b = e.target.closest("[data-a],[data-q]"); if (!b) return;
        if (b.dataset.q) { const f = it()._files.find(x => x.id === b.dataset.fid); return b.dataset.q === "download" ? download(f) : viewFile(f); }
        ({ view: () => openView(it()), edit: () => openForm(it()), del: () => remove(it()), toggle: () => toggleDone(it()) })[b.dataset.a]();
      };
    });
  }

  /* ---------- file helpers ---------- */
  function download(f) {
    const u = URL.createObjectURL(f.blob), a = document.createElement("a");
    a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  function viewFile(f) {
    const u = URL.createObjectURL(f.blob), pdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name), img = /^image\//.test(f.type);
    const s = sheet(`<div class="row sp" style="margin-bottom:12px"><div><h2 style="font-size:19px">${esc(f.name)}</h2><span class="mu">${bytes(f.size)}</span></div>
      <div class="row"><button class="btn sm" id="dlf">${ico("download")} Download</button><button class="btn sm" data-close>${ico("x")} Close</button></div></div>
      ${pdf ? `<iframe class="viewer" src="${u}" title="${esc(f.name)}"></iframe>` : img ? `<img class="viewer-img" src="${u}" alt="${esc(f.name)}">` : `<p class="mu">This file type cannot be previewed in the browser. Use Download to open it.</p>`}`,
      { wide: true, onClose: () => URL.revokeObjectURL(u) });
    $("#dlf", s.el).onclick = () => download(f);
  }

  /* ---------- details ---------- */
  function openView(i) {
    const rows = cfg.fields.filter(f => f.t !== "image" && f.t !== "files" && i[f.k] && !(cfg.tasks === f.k) && f.k !== cfg.titleField)
      .map(f => `<dt>${esc(f.l)}</dt><dd>${f.t === "url" ? (safeUrl(i[f.k]) ? `<a href="${esc(safeUrl(i[f.k]))}" target="_blank" rel="noopener noreferrer">${esc(i[f.k])}</a>` : esc(i[f.k])) : f.t === "date" ? esc(fmtDate(i[f.k])) : f.t === "tags" ? i[f.k].map(t => `<span class="tag">${esc(t)}</span>`).join(" ") : esc(i[f.k])}</dd>`).join("");
    const fl = (i._files || []).filter(f => f.field !== cfg.cover || cfg.coverInView);
    const tasks = cfg.tasks && i[cfg.tasks] ? i[cfg.tasks].split("\n").map(t => t.trim()).filter(Boolean) : [];
    const done = i.done || [], hasTasks = tasks.length > 0;
    const s = sheet(`<div class="row sp"><div><p class="over">${esc(cfg.singular)}</p><h2>${esc(cfg.titleOf(i))}</h2></div><button class="btn sm" data-close aria-label="Close">${ico("x")}</button></div>
      <div class="row" style="margin-top:8px">${badge(i)}</div>
      ${covers[i.id] ? `<img src="${url(covers[i.id].blob)}" alt="" style="width:100%;max-height:260px;object-fit:cover;border-radius:18px;margin-top:14px">` : ""}
      <dl class="dl">${rows}</dl>
      ${tasks.length ? `<h3 style="font-size:16px;margin-top:6px">Practice tasks <span class="mu" id="tcount"></span></h3><div id="tasks">${tasks.map((t, n) => `<label class="todo ${done[n] ? "done" : ""}" style="margin:0"><input type="checkbox" data-n="${n}" ${done[n] ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>` : ""}
      ${fl.length ? `<h3 style="font-size:16px;margin:16px 0 8px">Files</h3><div class="files">${fl.map(f => `<div class="file">${ico("file")}<span>${esc(f.name)} · ${bytes(f.size)}</span><button class="btn sm" data-v="${f.id}">View</button><button class="btn sm" data-d="${f.id}">${ico("download")}</button></div>`).join("")}</div>` : ""}
      <div class="row" style="margin-top:20px">${linkBtns(i, "btn")}<span style="flex:1"></span><button class="btn" id="vEdit">${ico("edit")} Edit</button><button class="btn danger" id="vDel">${ico("trash")} Delete</button></div>`, { wide: true, onClose: () => { if (hasTasks) refresh(); } });
    const el = s.el, upd = () => { const t = $("#tcount", el); if (t) t.textContent = `· ${(i.done || []).filter(Boolean).length}/${tasks.length} done`; }; upd();
    $$("[data-v]", el).forEach(b => b.onclick = () => viewFile(fl.find(f => f.id === b.dataset.v)));
    $$("[data-d]", el).forEach(b => b.onclick = () => download(fl.find(f => f.id === b.dataset.d)));
    $$("#tasks input", el).forEach(c => c.onchange = async () => {
      const d = tasks.map((_, n) => $(`#tasks [data-n="${n}"]`, el).checked), all = d.every(Boolean), some = d.some(Boolean);
      c.closest(".todo").classList.toggle("done", c.checked);
      try {
        const patch = { done: d }; if (cfg.progress) patch.status = all ? "Completed" : some ? "In progress" : (i.status === "Completed" ? "In progress" : i.status);
        Object.assign(i, await Db.patch(i.id, patch)); upd(); toast("Progress saved");
      } catch (e) { toast(e.message, true); c.checked = !c.checked; }
    });
    $("#vEdit", el).onclick = () => { s.close(); setTimeout(() => openForm(i), 340); };
    $("#vDel", el).onclick = async () => { if (await remove(i)) s.close(); };
  }
  async function refresh() { if (box && $("#list")) { await load(); paint(); } }

  async function toggleDone(i) {
    try { await Db.patch(i.id, { status: i.status === "Completed" ? "In progress" : "Completed" }); await refresh(); toast("Updated"); } catch (e) { toast(e.message, true); }
  }
  async function remove(i) {
    if (!await confirmBox(`Delete this ${cfg.singular.toLowerCase()}?`, `“${cfg.titleOf(i)}” and its uploaded files will be permanently removed from this browser.`)) return false;
    try { await Db.del(i.id); await refresh(); toast("Deleted"); return true; } catch (e) { toast(e.message, true); return false; }
  }

  /* ---------- categories ---------- */
  function manageCats() {
    const s = sheet(`<h2>${esc(cfg.catLabel)} categories</h2><p class="mu">Add your own categories. A category that is in use cannot be removed.</p>
      <div class="row" style="margin:14px 0"><input id="nc" placeholder="New category name" maxlength="40" style="flex:1"><button class="btn primary" id="ncAdd">${ico("plus")} Add</button></div>
      <div id="cl" class="files"></div><div class="row end" style="margin-top:18px"><button class="btn" data-close>Done</button></div>`, { onClose: () => paint() });
    const paintC = () => { $("#cl", s.el).innerHTML = allCats().map(c => { const n = items.filter(i => i[cfg.catField] === c).length, own = custom.includes(c);
      return `<div class="file"><span>${esc(c)}</span><small class="mu">${n} used</small>${own ? `<button ${n ? "disabled style='opacity:.4'" : ""} data-rm="${esc(c)}" aria-label="Remove ${esc(c)}">✕</button>` : `<small class="mu">built-in</small>`}</div>`; }).join(""); };
    paintC();
    const add = async () => {
      const v = $("#nc", s.el).value.trim(); if (!v) return;
      if (allCats().some(c => c.toLowerCase() === v.toLowerCase())) return toast("That category already exists", true);
      try { custom.push(v); await Db.kset("cats:" + cfg.key, custom); $("#nc", s.el).value = ""; paintC(); toast("Category added"); } catch (e) { custom.pop(); toast(e.message, true); }
    };
    $("#ncAdd", s.el).onclick = add; $("#nc", s.el).onkeydown = e => { if (e.key === "Enter") add(); };
    s.el.addEventListener("click", async e => { const b = e.target.closest("[data-rm]"); if (!b) return;
      custom = custom.filter(c => c !== b.dataset.rm); await Db.kset("cats:" + cfg.key, custom); paintC(); });
  }

  /* ---------- add / edit form ---------- */
  function fieldHtml(f, i) {
    const v = i ? i[f.k] : undefined, id = "f_" + f.k, req = f.req ? " *" : "", cl = f.full || f.t === "textarea" || f.t === "files" || f.t === "image" ? " full" : "";
    let inner;
    if (f.t === "textarea") inner = `<textarea id="${id}" maxlength="4000" placeholder="${esc(f.ph || "")}">${esc(v || "")}</textarea>`;
    else if (f.t === "select") inner = `<select id="${id}">${f.opts.map(o => `<option ${v === o || (!v && o === f.def) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    else if (f.t === "cat") inner = `<select id="${id}">${allCats().map(o => `<option ${v === o ? "selected" : ""}>${esc(o)}</option>`).join("")}<option value="__new__">＋ New category…</option></select>
        <input id="${id}_new" placeholder="New category name" maxlength="40" hidden style="margin-top:8px">`;
    else if (f.t === "files" || f.t === "image") inner = `<label class="drop-zone" id="${id}_dz" tabindex="0">${ico("upload")}<b>${f.t === "image" ? "Choose an image" : "Choose files"}</b><span class="mu">${esc(f.hint || (f.t === "image" ? "PNG, JPG, WebP" : "Any file type"))} · up to 80 MB each · or drop here</span>
        <input type="file" id="${id}" ${f.t === "files" ? "multiple" : ""} accept="${esc(f.accept || (f.t === "image" ? "image/*" : ""))}"></label><div class="files" id="${id}_list"></div>`;
    else inner = `<input id="${id}" type="${f.t === "date" ? "date" : f.t === "url" ? "url" : "text"}" maxlength="${f.t === "text" ? 160 : 500}" placeholder="${esc(f.ph || "")}" value="${esc(f.t === "tags" ? (v || []).join(", ") : v || "")}" ${f.t === "url" ? 'inputmode="url"' : ""}>`;
    return `<div class="${cl.trim()}"><label for="${id}">${esc(f.l)}${req}</label>${inner}<div class="err" id="${id}_err" role="alert"></div></div>`;
  }

  function openForm(i) {
    const edit = !!i, st = {};
    const s = sheet(`<h2>${edit ? "Edit" : "Add New"} ${esc(cfg.singular)}</h2><p class="mu">Fields marked * are required.</p>
      <form id="frm" novalidate><div class="fgrid">${cfg.fields.map(f => fieldHtml(f, i)).join("")}</div>
      <div class="row end" style="margin-top:22px"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary" id="sv">${ico("check")} ${edit ? "Save changes" : "Save " + esc(cfg.singular.toLowerCase())}</button></div></form>`);
    const el = s.el;
    cfg.fields.forEach(f => {
      if (f.t === "cat") { const sel = $("#f_" + f.k, el), n = $("#f_" + f.k + "_new", el); sel.onchange = () => { n.hidden = sel.value !== "__new__"; if (!n.hidden) n.focus(); }; }
      if (f.t === "files" || f.t === "image") {
        const keep = edit ? (i._files || []).filter(x => x.field === f.k) : [], add = []; st[f.k] = { keep, add, drop: [] };
        const list = $("#f_" + f.k + "_list", el), inp = $("#f_" + f.k, el), dz = $("#f_" + f.k + "_dz", el);
        const paintF = () => { list.innerHTML = [...keep.map((x, n) => [x.name, x.size, "k" + n]), ...add.map((x, n) => [x.name, x.size, "a" + n])]
          .map(([nm, sz, ref]) => `<div class="file">${ico("file")}<span>${esc(nm)} · ${bytes(sz)}</span><button type="button" data-rm="${ref}" aria-label="Remove ${esc(nm)}">✕</button></div>`).join(""); };
        const take = fl => { for (const x of fl) {
          if (x.size > MAXF) { $("#f_" + f.k + "_err", el).textContent = `“${x.name}” is larger than 80 MB.`; continue; }
          if (f.t === "image" && !/^image\//.test(x.type)) { $("#f_" + f.k + "_err", el).textContent = "Please choose an image file."; continue; }
          $("#f_" + f.k + "_err", el).textContent = "";
          if (f.t === "image") { st[f.k].drop.push(...keep.splice(0)); add.length = 0; }
          add.push(x); } paintF(); };
        inp.onchange = () => { take([...inp.files]); inp.value = ""; };
        dz.ondragover = e => { e.preventDefault(); dz.classList.add("over"); }; dz.ondragleave = () => dz.classList.remove("over");
        dz.ondrop = e => { e.preventDefault(); dz.classList.remove("over"); take([...e.dataTransfer.files]); };
        dz.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.click(); } };
        list.onclick = e => { const b = e.target.closest("[data-rm]"); if (!b) return; const n = +b.dataset.rm.slice(1);
          if (b.dataset.rm[0] === "k") st[f.k].drop.push(...keep.splice(n, 1)); else add.splice(n, 1); paintF(); };
        paintF();
      }
    });
    $("#frm", el).onsubmit = async e => {
      e.preventDefault(); $$(".err", el).forEach(x => x.textContent = ""); let bad = null;
      const fail = (k, m) => { $("#f_" + k + "_err", el).textContent = m; bad = bad || $("#f_" + k, el); };
      const data = {}; let newCat = null;
      for (const f of cfg.fields) {
        if (f.t === "files" || f.t === "image") { if (f.req && !st[f.k].keep.length && !st[f.k].add.length) fail(f.k, "Please add a file."); continue; }
        let v = $("#f_" + f.k, el).value.trim();
        if (f.t === "cat" && v === "__new__") { v = $("#f_" + f.k + "_new", el).value.trim(); if (!v) fail(f.k, "Enter a name for the new category."); else { newCat = v; const ex = allCats().find(c => c.toLowerCase() === v.toLowerCase()); if (ex) { v = ex; newCat = null; } } }
        if (f.req && !v) fail(f.k, `${f.l} is required.`);
        else if (f.t === "url" && v && !safeUrl(v)) fail(f.k, "Enter a full link starting with http:// or https://");
        else if (f.t === "tags") v = v ? [...new Set(v.split(",").map(t => t.trim()).filter(Boolean))] : [];
        data[f.k] = v;
      }
      const msg = bad ? "" : cfg.validate && cfg.validate(data); if (msg) { const [k, m] = msg; fail(k, m); }
      if (bad) { bad.focus(); return; }
      const sv = $("#sv", el); sv.disabled = true; sv.textContent = "Saving…";
      try {
        if (newCat) { custom.push(newCat); await Db.kset("cats:" + cfg.key, custom); }
        const rec = await Db.put(cfg.key, data, i && i.id);
        for (const k in st) { for (const d of st[k].drop) await Db.delFile(d.id); for (const f of st[k].add) await Db.putFile(rec.id, k, f); }
        s.close(); await refresh(); toast(edit ? "Changes saved" : cfg.singular + " added");
      } catch (err) { sv.disabled = false; sv.innerHTML = "Try again"; toast("Could not save: " + err.message, true); }
    };
  }
  return { render, cfg };
}
