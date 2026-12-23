/* Resources and Tools: add, edit, delete, organise by module. */
const TYPES = ["Textbook", "Reference book", "Video", "Web", "PDF"];
const TYPE_ICON = { Textbook: "book", "Reference book": "book", Video: "play", Web: "link", PDF: "file" };

async function openPdf(owner, download) {
  const f = (await Store.files(owner))[0];
  if (!f) return toast("No PDF stored for this item");
  const url = URL.createObjectURL(f.blob), a = document.createElement("a");
  a.href = url;
  if (download) a.download = f.name; else { a.target = "_blank"; a.rel = "noopener"; }
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

PAGES.resources = async app => {
  let items = await getResources(), stored = new Set();
  app.innerHTML = title("Learning library", "Resources", "Textbooks, videos and web references from the CHO. Add your own links and PDFs.") +
    `<div class="glass filters"><label>Search<input id="q" type="search"></label>
    <label>Type<select id="ft"><option value="">All types</option>${TYPES.map(t => `<option>${t}</option>`).join("")}</select></label>
    <label>Module<select id="fm">${moduleOptions.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>
    <button class="btn primary" id="add">+ Add resource</button></div><div class="cards" id="grid"></div>`;
  $("#fm").value = params.get("module") || "";

  async function draw() {
    stored = new Set();
    for (const r of items) if ((await Store.files("res:" + r.id)).length) stored.add(r.id);
    const k = $("#q").value.toLowerCase(), t = $("#ft").value, m = $("#fm").value;
    const list = items.filter(r => (!t || r.type === t) && (!m || r.module === m) && (r.title + " " + r.details).toLowerCase().includes(k));
    $("#grid").innerHTML = list.map(r => `<article class="glass tilt" data-id="${r.id}"><div class="badge">${icon(TYPE_ICON[r.type])}</div>
      <p class="over">${esc(r.type)} · ${r.module ? "Module " + esc(r.module) : "All modules"}</p><h3>${esc(r.title)}</h3><p>${esc(r.details)}</p>
      <div class="row">${safeUrl(r.url) ? `<a class="btn primary" href="${esc(r.url)}" target="_blank" rel="noopener">Open ↗</a>` : ""}
      ${stored.has(r.id) ? `<button class="btn primary" data-a="open">Open PDF</button><button class="btn" data-a="dl">Download</button>` : ""}
      <button class="btn" data-a="edit">Edit</button></div></article>`).join("")
      || `<div class="glass empty">No resources match.</div>`;
  }
  function edit(r) {
    formDialog(r ? "Edit resource" : "Add resource", [
      ["title", "Title", "text", r?.title, true],
      ["type", "Type", "select", r?.type || "Web", TYPES.map(t => [t, t])],
      ["module", "Module", "select", r?.module ?? $("#fm").value, moduleOptions],
      ["details", "Details", "textarea", r?.details],
      ["url", "Link (website or YouTube, starting with https://)", "text", r?.url],
      ["pdf", r && stored.has(r.id) ? "Replace the attached PDF" : "Attach a PDF (optional)", "file"]
    ], async v => {
      const { pdf, ...data } = v;
      if (data.url && !safeUrl(data.url)) { toast("The link must start with http:// or https://"); return false; }
      const id = r?.id || Store.uid();
      if (pdf && pdf.size) {
        const head = await pdf.slice(0, 1024).text();
        if (!head.includes("%PDF-")) { toast("That file is not a PDF"); return false; }
        await Store.putFile("res:" + id, pdf, pdf.name, (await Store.files("res:" + id))[0]?.id);
      } else if (data.type === "PDF" && !data.url && !stored.has(id)) { toast("Attach a PDF or add a link"); return false; }
      items = await getResources();
      const i = items.findIndex(x => x.id === id), item = { id, ...data };
      i < 0 ? items.unshift(item) : items[i] = item;
      await Store.set("resources", items);
      await draw(); toast("Resource saved");
    });
  }
  $("#add").onclick = () => edit();
  ["q", "ft", "fm"].forEach(id => $("#" + id).addEventListener("input", draw));
  $("#grid").onclick = e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = items.find(x => x.id === b.closest("[data-id]").dataset.id);
    if (b.dataset.a === "edit") edit(r);
    if (b.dataset.a === "open") openPdf("res:" + r.id);
    if (b.dataset.a === "dl") openPdf("res:" + r.id, true);
  };
  await draw();
};

const TOOL_ICONS = ["cloud", "server", "database", "layers", "window", "bucket", "bolt", "signal", "code", "gauge", "wrench"];
PAGES.tools = async app => {
  let items = await getTools();
  app.innerHTML = title("Toolbox", "Tools", "Each button opens the provider's own website. The portal does not connect to your cloud accounts.") +
    `<div class="glass filters"><label>Search<input id="q" type="search"></label><button class="btn primary" id="add">+ Add tool</button></div><div class="cards" id="grid"></div>`;
  const modName = id => id ? "Module " + id : "Across modules";
  function draw() {
    const k = $("#q").value.toLowerCase();
    $("#grid").innerHTML = items.filter(t => (t.name + " " + t.description).toLowerCase().includes(k)).map(t => `<article class="glass tilt" data-id="${t.id}">
      <div class="badge">${icon(t.icon)}</div><p class="over">${esc(modName(t.module))}</p><h3>${esc(t.name)}</h3><p>${esc(t.description)}</p>
      <div class="row">${safeUrl(t.url) ? `<a class="btn primary" href="${esc(t.url)}" target="_blank" rel="noopener">Website ↗</a>` : ""}<button class="btn" data-a="learn">Learn more</button><button class="btn" data-a="edit">Edit</button></div></article>`).join("")
      || `<div class="glass empty">No tools match.</div>`;
  }
  function edit(t) {
    formDialog(t ? "Edit tool" : "Add tool", [
      ["name", "Tool name", "text", t?.name, true],
      ["icon", "Icon", "select", t?.icon || "cloud", TOOL_ICONS.map(i => [i, i])],
      ["description", "Short description", "text", t?.description],
      ["url", "Official website (https://…)", "text", t?.url, true],
      ["module", "Related module", "select", t?.module, [["", "Across modules"], ...moduleOptions.slice(1)]],
      ["learn", "Learn more notes", "textarea", t?.learn]
    ], async v => {
      if (!safeUrl(v.url)) { toast("The website must start with http:// or https://"); return false; }
      items = await getTools();
      const item = { id: t?.id || Store.uid(), ...v }, i = items.findIndex(x => x.id === item.id);
      i < 0 ? items.unshift(item) : items[i] = item;
      await Store.set("tools", items); draw(); toast("Tool saved");
    });
  }
  $("#add").onclick = () => edit();
  $("#q").oninput = draw;
  $("#grid").onclick = e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const t = items.find(x => x.id === b.closest("[data-id]").dataset.id);
    if (b.dataset.a === "edit") edit(t);
    if (b.dataset.a === "learn") {
      const m = MODULES.find(x => x.id === t.module);
      dialog(`<h2>${esc(t.name)}</h2><p>${esc(t.learn || t.description || "No notes yet.")}</p><p class="muted">${m ? `Related: Module ${m.id}, ${esc(m.title)}` : "Used across modules"}</p>
      <div class="row end">${m ? `<a class="btn" href="module.html?id=${m.id}">Open module</a>` : ""}<a class="btn primary" href="${esc(safeUrl(t.url))}" target="_blank" rel="noopener">Official website ↗</a><button class="btn" data-close>Close</button></div>`);
    }
  };
  draw();
};
