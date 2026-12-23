/* Experiments, sub-experiments and the code editor. */
const Lab = (() => {
  const labels = Object.fromEntries(LANGS);
  const STATUS = { success: ["Success", "ok"], compile_error: ["Compilation error", "bad"], runtime_error: ["Runtime error", "bad"], timeout: ["Time limit exceeded", "bad"], output_limit: ["Output limit exceeded", "bad"], unavailable: ["Compiler not installed", "bad"] };

  async function mount(root, owner) {
    const saved = {}, buffer = {};
    for (const [id] of LANGS) saved[id] = await Store.get(`code:${owner}:${id}`);
    let lang = await Store.get(`code:${owner}:_lang`) || "java";
    const initial = l => saved[l] || { code: STARTER[l], stdin: "" };
    const current = l => buffer[l] || (buffer[l] = { ...initial(l) });

    root.innerHTML = `<div class="lab"><div class="row sp labhead"><label class="inline">Language <select class="lang">${LANGS.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>
      <div class="row"><button class="btn primary run">▶ Run Code</button><button class="btn save">Save Code</button><button class="btn clear">Clear Code</button><button class="btn reset">Reset Code</button></div></div>
      <div class="row sp"><span class="saved muted" aria-live="polite"></span><span class="muted">Ctrl+Enter runs · Ctrl+S saves · Esc then Tab leaves the editor</span></div>
      <div class="editor"><pre class="gutter" aria-hidden="true"></pre><div class="codebox"><pre class="paint" aria-hidden="true"><code></code></pre><textarea class="src" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" aria-label="Source code"></textarea></div></div>
      <label>Input (stdin)<textarea class="stdin" rows="3" placeholder="Type everything the program should read, before you run it" spellcheck="false"></textarea></label>
      <div class="row sp"><b class="status" data-k="idle" aria-live="polite">Ready</b><span class="runner muted"></span></div>
      <div class="consoles"><div><h4>Output</h4><pre class="out" tabindex="0"></pre></div><div><h4>Errors</h4><pre class="err" tabindex="0"></pre></div></div></div>`;
    const q = s => root.querySelector(s), src = q(".src"), code = q(".paint code"), gutter = q(".gutter"), stdin = q(".stdin"), sel = q(".lang"), run = q(".run");
    let escaped = false;

    function paint() {
      const text = src.value;
      code.innerHTML = (text.length < 40000 && window.hljs ? hljs.highlight(text, { language: lang }).value : esc(text)) + "\n ";
      gutter.textContent = Array.from({ length: text.split("\n").length }, (_, i) => i + 1).join("\n");
      sync();
      const base = initial(lang), dirty = text !== base.code || stdin.value !== base.stdin;
      q(".saved").textContent = dirty ? "● Unsaved changes" : saved[lang] ? "Saved ✓" : "Starter code";
    }
    function sync() { code.parentElement.scrollTop = src.scrollTop; code.parentElement.scrollLeft = src.scrollLeft; gutter.scrollTop = src.scrollTop; }
    function load() { const c = current(lang); sel.value = lang; src.value = c.code; stdin.value = c.stdin; q(".out").textContent = ""; q(".err").textContent = ""; status("Ready", "idle"); paint(); }
    function keep() { const c = current(lang); c.code = src.value; c.stdin = stdin.value; paint(); }
    function status(text, kind) { const s = q(".status"); s.textContent = text; s.dataset.k = kind; }
    async function save() {
      try {
        saved[lang] = { code: src.value, stdin: stdin.value };
        await Store.set(`code:${owner}:${lang}`, saved[lang]);
        await Store.set(`code:${owner}:_lang`, lang);
        paint(); toast(labels[lang] + " code saved");
      } catch (err) { toast("Could not save: " + err.message); }
    }
    /* insert keeps the browser's undo history */
    const insert = t => { if (!document.execCommand("insertText", false, t)) { src.setRangeText(t, src.selectionStart, src.selectionEnd, "end"); keep(); } };

    sel.onchange = () => { lang = sel.value; load(); };
    src.oninput = keep; stdin.oninput = keep; src.onscroll = sync;
    src.onkeydown = e => {
      if (e.key === "Escape") { escaped = true; return; }
      if (e.key === "Tab" && !escaped) { e.preventDefault(); insert("    "); }
      if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const line = src.value.slice(0, src.selectionStart).split("\n").pop();
        insert("\n" + line.match(/^\s*/)[0] + (/[{:(\[]\s*$/.test(line) ? "    " : ""));
      }
      escaped = false;
    };
    root.addEventListener("keydown", e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === "Enter") { e.preventDefault(); run.click(); }
      if (e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
    });
    q(".save").onclick = save;
    q(".clear").onclick = () => { src.value = ""; keep(); src.focus(); };
    q(".reset").onclick = () => { src.value = STARTER[lang]; stdin.value = ""; keep(); toast("Starter code restored. Press Save Code to keep it."); };

    run.onclick = async () => {
      if (run.disabled) return;
      const asked = lang;
      q(".out").textContent = ""; q(".err").textContent = "";
      if (!src.value.trim()) return status("Write some code first", "bad");
      run.disabled = true; status("Compiling and running…", "busy");
      const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 90000);
      try {
        const response = await fetch("api/run", { method: "POST", headers: { "Content-Type": "application/json", "X-Portal": "1" }, body: JSON.stringify({ language: asked, code: src.value, stdin: stdin.value }), signal: abort.signal });
        const r = await response.json().catch(() => null);
        if (!r || !r.status) throw new Error(r?.error || "no-runner");
        if (asked !== lang) return status("Ready", "idle");
        const [text, kind] = STATUS[r.status] || [r.status, "bad"];
        status(text + (r.exit_code != null && r.status !== "success" ? ` · exit code ${r.exit_code}` : "") + (r.time_ms && r.status === "success" ? ` · ${r.time_ms} ms` : ""), kind);
        q(".out").textContent = r.stdout || (r.status === "success" ? "(program finished with no output)" : "");
        q(".err").textContent = [r.compile_output, r.stderr].filter(Boolean).join("\n").trim();
      } catch (err) {
        status("Could not run", "bad");
        q(".err").textContent = err.name === "AbortError" ? "The runner did not answer in time."
          : err.message === "no-runner" || err instanceof TypeError ? "The code runner is not reachable. Start the portal with “python server.py” (or start.bat) and open http://localhost:8000."
            : err.message;
      } finally { clearTimeout(timer); run.disabled = false; }
    };
    addEventListener("beforeunload", e => {
      if (LANGS.some(([l]) => buffer[l] && (buffer[l].code !== initial(l).code || buffer[l].stdin !== initial(l).stdin))) { e.preventDefault(); e.returnValue = ""; }
    });
    load();
    fetch("api/health").then(r => r.json()).then(h => {
      const missing = LANGS.filter(([l]) => !h.languages[l]).map(x => x[1]);
      q(".runner").textContent = missing.length ? "Runner on · not installed: " + missing.join(", ") : "Runner on · all four languages ready";
    }).catch(() => { q(".runner").textContent = "Runner offline: start server.py to run code"; });
  }
  return { mount };
})();

/* ---------- experiment pages ---------- */
async function saveExperiments(change) {
  const list = await getExperiments();   // read fresh, so another open tab is not overwritten
  change(list);
  await Store.set("experiments", list);
  return list;
}
function editNode(node, kind, onSave) {
  formDialog(node ? "Edit " + kind : "Add " + kind, [
    ["name", "Name", "text", node?.name, true],
    ["description", "Description", "textarea", node?.description],
    ["instructions", "Instructions / procedure", "textarea", node?.instructions]
  ], onSave);
}
const addExperiment = then => editNode(null, "experiment", async v => {
  const id = Store.uid();
  await saveExperiments(l => l.push({ id, ...v, subs: [] }));
  await then(id);
});

PAGES.experiments = async app => {
  let list = await getExperiments();
  app.innerHTML = title("Cloud Computing lab", "Experiments", "Starter experiments follow the CHO's Experiential Learning list. Edit them, or add your own.") +
    `<div class="glass filters"><label>Search<input id="q" type="search"></label><button class="btn primary" id="add">+ Add New Experiment</button></div><div class="cards" id="grid"></div>`;
  function draw() {
    const k = $("#q").value.toLowerCase();
    $("#grid").innerHTML = list.map((e, i) => [e, i]).filter(([e]) => (e.name + " " + e.description + " " + e.subs.map(s => s.name).join(" ")).toLowerCase().includes(k))
      .map(([e, i]) => `<article class="glass tilt" data-id="${e.id}"><span class="big">${String(i + 1).padStart(2, "0")}</span><p class="over">Experiment ${i + 1} · ${e.subs.length} sub-experiment${e.subs.length === 1 ? "" : "s"}</p>
      <h3><a href="experiment.html?id=${e.id}">${esc(e.name)}</a></h3><p class="clip">${esc(e.description)}</p>
      <div class="row"><a class="btn primary" href="experiment.html?id=${e.id}">Open lab</a><button class="btn" data-a="edit">Edit</button><button class="btn" data-a="del">Delete</button></div></article>`).join("")
      || `<div class="glass empty">${list.length ? "No experiments match." : "No experiments yet. Add your first one."}</div>`;
  }
  $("#q").oninput = draw;
  $("#add").onclick = () => addExperiment(async () => { list = await getExperiments(); draw(); toast("Experiment added"); });
  $("#grid").onclick = ev => {
    const b = ev.target.closest("[data-a]"); if (!b) return;
    const e = list.find(x => x.id === b.closest("[data-id]").dataset.id);
    if (b.dataset.a === "edit") editNode(e, "experiment", async v => { list = await saveExperiments(l => Object.assign(l.find(x => x.id === e.id), v)); draw(); });
    if (b.dataset.a === "del") confirmDialog(`“${e.name}”, its ${e.subs.length} sub-experiment(s), saved code and PDFs will be removed.`, "Delete", async () => {
      list = await saveExperiments(l => l.splice(l.findIndex(x => x.id === e.id), 1));
      for (const n of [e, ...e.subs]) await Store.purge("exp:" + n.id);
      draw();
    });
  };
  draw();
};

async function experimentPage(app, isSub) {
  const list = await getExperiments();
  const e = list.find(x => x.id === params.get(isSub ? "experiment" : "id"));
  const j = isSub && e ? e.subs.findIndex(s => s.id === params.get("sub")) : -1;
  if (!e || (isSub && j < 0)) { app.innerHTML = `<div class="glass empty"><h2>Not found</h2><p>This experiment may have been deleted.</p><a class="btn primary" href="experiments.html">All experiments</a></div>`; return; }
  const i = list.indexOf(e), node = isSub ? e.subs[j] : e, num = i + 1 + (isSub ? letter(j) : "");
  const subUrl = s => `subexperiment.html?experiment=${e.id}&sub=${s.id}`;
  document.title = `Experiment ${num} · Cloud Computing`;
  app.innerHTML = crumbs([["Experiments", "experiments.html"], isSub ? ["Experiment " + (i + 1), "experiment.html?id=" + e.id] : ["Experiment " + (i + 1)], ...(isSub ? [[num]] : [])]) +
    title((isSub ? "Sub-experiment " : "Experiment ") + num, node.name) +
    `<div class="row actions"><button class="btn" id="edit">Edit / rename</button><button class="btn danger" id="del">Delete</button></div>
    <div class="cards two"><section class="glass"><h2>Description</h2><p class="pre">${esc(node.description) || '<span class="muted">No description yet.</span>'}</p></section>
    <section class="glass"><h2>Instructions</h2><p class="pre">${esc(node.instructions) || '<span class="muted">No instructions yet. Use Edit to add your steps.</span>'}</p></section></div>
    <section class="glass"><div class="head"><h2>Sub-experiments</h2>${`<button class="btn primary" id="addsub">+ Add Sub-Experiment</button>`}</div>
      <div class="subs">${e.subs.map((s, k) => `<a class="chip ${k === j ? "on" : ""}" href="${subUrl(s)}"><b>${i + 1}${letter(k)}</b><span>${esc(s.name)}</span></a>`).join("") || '<p class="muted">None yet.</p>'}</div></section>
    <section class="glass"><h2>Code editor and compiler</h2><div id="lab"></div></section>
    <section class="glass"><h2>Experiment PDFs</h2><div id="materials"></div></section>
    ${isSub ? `<div class="row sp">${j ? `<a class="btn" href="${subUrl(e.subs[j - 1])}">← Previous</a>` : "<span></span>"}${j < e.subs.length - 1 ? `<a class="btn" href="${subUrl(e.subs[j + 1])}">Next →</a>` : "<span></span>"}</div>` : ""}`;

  $("#edit").onclick = () => editNode(node, isSub ? "sub-experiment" : "experiment", async v => {
    await saveExperiments(l => { const x = l.find(y => y.id === e.id); Object.assign(isSub ? x.subs.find(s => s.id === node.id) : x, v); });
    location.reload();
  });
  $("#del").onclick = () => confirmDialog(`“${node.name}”${isSub ? "" : " and all its sub-experiments"}, saved code and PDFs will be removed.`, "Delete", async () => {
    await saveExperiments(l => {
      const k = l.findIndex(y => y.id === e.id);
      isSub ? l[k].subs = l[k].subs.filter(s => s.id !== node.id) : l.splice(k, 1);
    });
    for (const n of isSub ? [node] : [e, ...e.subs]) await Store.purge("exp:" + n.id);
    location.href = isSub ? "experiment.html?id=" + e.id : "experiments.html";
  });
  $("#addsub").onclick = () => editNode(null, "sub-experiment", async v => {
    const id = Store.uid();
    await saveExperiments(l => l.find(y => y.id === e.id).subs.push({ id, ...v }));
    location.href = subUrl({ id });
  });
  await Lab.mount($("#lab"), "exp:" + node.id);
  Materials.mount($("#materials"), "exp:" + node.id, { label: "experiment" });
}
PAGES.experiment = app => experimentPage(app, false);
PAGES.sub = app => experimentPage(app, true);
