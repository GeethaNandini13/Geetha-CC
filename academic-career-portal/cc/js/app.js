/* Shell, shared helpers and the Home, Modules, Module and Student pages. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const params = new URLSearchParams(location.search);
const page = document.body.dataset.page;
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u : "";
const local = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }
};
const PAGES = {};

/* ---------- icons (own simple line drawings) ---------- */
const PATHS = {
  cloud: "M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.5 4.3 4.3 0 0 0 7 18z",
  server: "M4 4h16v6H4zM4 14h16v6H4zM7 7h.01M7 17h.01M11 7h6M11 17h6",
  database: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5",
  gauge: "M4 18a9 9 0 1 1 16 0M12 14l4-5M11 14h2",
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  window: "M3 5h18v14H3zM3 9h18M6 7h.01M9 7h.01",
  bucket: "M4 6h16l-2 14H6zM4 6c0-1.5 3.6-2.5 8-2.5S20 4.500 20 6",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  signal: "M12 13a1.5 1.5 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM8 15.500a5.500 5.500 0 0 1 0-8M16 7.500a5.500 5.500 0 0 1 0 8M5 18.500a10 10 0 0 1 0-14M19 4.500a10 10 0 0 1 0 14",
  book: "M4 5a3 3 0 0 1 3-2h13v15H7a3 3 0 0 0-3 3zM4 5v16M20 18v3H7",
  play: "M8 5l11 7-11 7z",
  link: "M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500",
  file: "M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h6",
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  flask: "M9 3h6M10 3v6l-6 10a1.500 1.500 0 0 0 1.300 2h13.400a1.500 1.500 0 0 0 1.300-2L14 9V3M7 15h10",
  wrench: "M14 7a4 4 0 0 1 5-4l-2.500 2.500 2 2L21 5a4 4 0 0 1-5.500 5L7 19a2 2 0 0 1-3-3l8.500-8.500",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.600-6 8-6s8 2 8 6"
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n] || PATHS.cloud}"/></svg>`;

/* ---------- toast, dialogs, forms ---------- */
function toast(msg) {
  const d = document.createElement("div");
  d.className = "toast"; d.setAttribute("role", "status"); d.textContent = msg;
  ($("dialog[open]") || document.body).append(d);
  setTimeout(() => d.remove(), 3200);
}
function dialog(html) {
  const d = document.createElement("dialog");
  d.className = "glass";
  d.innerHTML = html;
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
  document.body.append(d);
  d.showModal();
  return d;
}
/* fields: [name, label, type, value, options|required] ; onSave(values) */
function formDialog(title, fields, onSave) {
  const d = dialog(`<form><h2>${esc(title)}</h2>${fields.map(([n, label, type, value, extra]) => {
    const v = esc(value ?? ""), req = extra === true ? "required" : "";
    const input = type === "textarea" ? `<textarea name="${n}" rows="4">${v}</textarea>`
      : type === "select" ? `<select name="${n}">${extra.map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === String(value ?? "") ? "selected" : ""}>${esc(ol)}</option>`).join("")}</select>`
        : type === "file" ? `<input name="${n}" type="file" accept="application/pdf,.pdf">`
          : `<input name="${n}" type="${type}" value="${v}" ${req}>`;
    return `<label>${esc(label)}${input}</label>`;
  }).join("")}<div class="row end"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`);
  $("form", d).addEventListener("submit", async e => {
    e.preventDefault();
    const data = new FormData(e.target), values = {};
    for (const [n, , type] of fields) values[n] = type === "file" ? data.get(n) : String(data.get(n) || "").trim();
    const missing = fields.find(f => f[4] === true && !values[f[0]]);
    if (missing) return toast(missing[1] + " is required");
    const save = $(".primary", d); save.disabled = true;
    try { if (await onSave(values) !== false) d.close(); }
    catch (err) { toast(err.name === "QuotaExceededError" ? "Not enough browser storage for this file" : "Could not save: " + err.message); }
    save.disabled = false;
  });
}
function confirmDialog(text, label, action) {
  const d = dialog(`<h2>${esc(label)}?</h2><p>${esc(text)}</p><div class="row end"><button class="btn" data-close>Cancel</button><button class="btn danger" id="yes">${esc(label)}</button></div>`);
  $("#yes", d).onclick = async () => {
    try { await action(); d.close(); } catch (err) { toast("Failed: " + err.message); }
  };
}

/* ---------- shell ---------- */
const NAV = [["index.html", "Home", "home", ["home"]], ["modules.html", "Modules", "grid", ["modules", "module"]],
["experiments.html", "Experiments", "flask", ["experiments", "experiment", "sub"]], ["resources.html", "Resources", "book", ["resources"]],
["tools.html", "Tools", "wrench", ["tools"]], ["student.html", "Student", "user", ["student"]]];
function shell() {
  document.body.insertAdjacentHTML("afterbegin", `<div class="sky" aria-hidden="true"><i></i><i></i><i></i><b></b></div>
  <a class="skip" href="#app">Skip to content</a>
  <header class="top"><a class="brand" href="index.html"><span class="logo"><img src="assets/images/mbu-logo.png" alt="Mohan Babu University"></span><span class="bn">Cloud<em>Computing</em></span></a>
  <button class="btn burger" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">${NAV.map(([h, t, i, on]) => `<a href="${h}" ${on.includes(page) ? 'class="on" aria-current="page"' : ""}>${icon(i)}<span>${t}</span></a>`).join("")}</nav>
  <button class="btn mode" aria-label="Switch light or dark theme" title="Light / dark">◐</button></header>`);
  const burger = $(".burger"), nav = $("#nav");
  burger.onclick = () => burger.setAttribute("aria-expanded", nav.classList.toggle("open"));
  addEventListener("keydown", e => { if (e.key === "Escape") { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
  $(".mode").onclick = () => {
    const t = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = t; local.set("cc_theme", t);
  };
}
function reveal() {
  const items = $$("#app .reveal:not(.in)");
  if (!("IntersectionObserver" in window)) return items.forEach(i => i.classList.add("in"));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .05 });
  items.forEach(i => io.observe(i));
}
function tilt() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let last = null;
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    const t = e.target.closest?.(".tilt");
    if (last && last !== t) { last.style.transform = ""; last = null; }
    if (!t) return;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    t.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
    last = t;
  });
}
const crumbs = list => `<nav class="crumbs" aria-label="Breadcrumb">${list.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join("<i>›</i>")}</nav>`;
const title = (over, h, sub) => `<div class="intro"><p class="over">${esc(over)}</p><h1>${esc(h)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}</div>`;
const moduleOptions = [["", "All modules"], ...MODULES.map(m => [m.id, "Module " + m.id])];

/* ---------- experiments data (shared with Home search) ---------- */
const getExperiments = () => Store.list("experiments", () => SEED_EXPERIMENTS.map(([name, description, instructions, subs], i) => ({
  id: "e" + (i + 1), name, description, instructions,
  subs: subs.map(([n, d], j) => ({ id: `e${i + 1}s${j + 1}`, name: n, description: d, instructions: "" }))
})));
const getResources = () => Store.list("resources", () => SEED_RESOURCES.map(([type, title, details, url, module], i) => ({ id: "r" + (i + 1), type, title, details, url, module })));
const getTools = () => Store.list("tools", () => SEED_TOOLS.map(([name, icon, description, url, module, learn], i) => ({ id: "t" + (i + 1), name, icon, description, url, module, learn })));
const letter = i => (i >= 26 ? letter(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + i % 26);

/* ---------- Home ---------- */
const scene = () => `<div class="scene" aria-hidden="true"><div class="world">
  <div class="ring r1"></div><div class="ring r2"></div><div class="plate"></div>
  <svg class="bigcloud" viewBox="0 0 220 140"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfffee"/><stop offset=".45" stop-color="#35ff9a"/><stop offset="1" stop-color="#5cffae"/></linearGradient></defs>
  <path fill="url(#cg)" d="M58 122h108c24 0 42-16 42-38s-17-37-39-37c-6-24-28-39-54-39-29 0-52 20-56 47-24 1-43 15-43 34 0 20 18 33 42 33z"/>
  <path fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="2" d="M66 72c5-22 22-37 48-39"/></svg>
  <div class="rack k1">${"<s></s>".repeat(5)}</div><div class="rack k2">${"<s></s>".repeat(4)}</div>
  <div class="db d1"><s></s><s></s><s></s></div><div class="db d2"><s></s><s></s></div>
  <div class="cube"><u>IaaS</u><u>PaaS</u><u>SaaS</u><u>VM</u><u></u><u></u></div>
  <div class="beam b1"></div><div class="beam b2"></div><div class="beam b3"></div></div></div>`;

PAGES.home = async app => {
  const [exps, res, tools] = await Promise.all([getExperiments(), getResources(), getTools()]);
  app.innerHTML = `<section class="hero"><div><p class="over">${COURSE.code} · ${COURSE.semester} · Mohan Babu University</p>
    <h1 class="mega">Cloud<br>Computing</h1><p class="sub">${esc(COURSE.intro)}</p>
    <div class="row"><a class="btn primary" href="modules.html">Explore Modules</a><a class="btn" href="experiments.html">Open the Lab</a></div>
    <label class="search">Search modules, topics, experiments<input id="gs" type="search" placeholder="Try “virtualization” or “S3”" autocomplete="off"></label><div id="gr" class="results"></div></div>${scene()}</section>

  <section class="reveal"><div class="head"><div><p class="over">${COURSE.hours} periods</p><h2>Explore Modules</h2></div><a href="modules.html">All modules →</a></div>
    <div class="orbit">${MODULES.map(m => `<a class="glass tilt pod" href="module.html?id=${m.id}">${icon(m.icon)}<b>0${m.id}</b><span>${esc(m.title)}</span></a>`).join("")}</div></section>

  <section class="reveal"><div class="head"><div><p class="over">${exps.length} experiments</p><h2>Explore Experiments</h2></div><a href="experiments.html">Open the lab →</a></div>
    <div class="cards">${exps.slice(0, 3).map((e, i) => `<a class="glass tilt" href="experiment.html?id=${e.id}"><p class="over">Experiment ${i + 1}</p><h3>${esc(e.name)}</h3><p class="clip">${esc(e.description)}</p></a>`).join("") || `<div class="glass empty">No experiments yet. <a href="experiments.html">Add one</a>.</div>`}</div></section>

  <section class="reveal duo"><a class="glass tilt portal" href="resources.html">${icon("book")}<h2>Resources</h2><p>${res.length} textbooks, videos, links and materials</p></a>
    <a class="glass tilt portal" href="tools.html">${icon("wrench")}<h2>Tools</h2><p>${tools.length} cloud tools with official links</p></a></section>
  <section class="reveal glass"><h2>Course outcomes</h2><ol class="co">${COURSE.outcomes.map((c, i) => `<li><b>CO${i + 1}</b>${esc(c)}</li>`).join("")}</ol><p class="muted">Instructor: ${esc(COURSE.instructor)} · ${esc(COURSE.email)}</p></section>`;

  const index = [];
  MODULES.forEach(m => {
    index.push([`Module ${m.id} · ${m.title}`, "module.html?id=" + m.id]);
    m.groups.forEach(([g, t]) => [...new Set([g, ...t])].forEach(x => index.push([`${x} (Module ${m.id})`, "module.html?id=" + m.id])));
  });
  exps.forEach((e, i) => {
    index.push([`Experiment ${i + 1} · ${e.name}`, "experiment.html?id=" + e.id]);
    e.subs.forEach((s, j) => index.push([`${i + 1}${letter(j)} · ${s.name}`, `subexperiment.html?experiment=${e.id}&sub=${s.id}`]));
  });
  $("#gs").oninput = ev => {
    const k = ev.target.value.trim().toLowerCase(), hits = k ? index.filter(x => x[0].toLowerCase().includes(k)).slice(0, 8) : [];
    $("#gr").innerHTML = hits.map(h => `<a href="${h[1]}">${esc(h[0])}</a>`).join("") || (k ? "<p>No results.</p>" : "");
  };
};

/* ---------- Modules ---------- */
PAGES.modules = async app => {
  app.innerHTML = title("Course content", "Modules", "The five modules of the Course Hand Out. Open one to read its topics and study materials.") +
    `<div class="cards">${MODULES.map(m => `<a class="glass tilt reveal modcard" href="module.html?id=${m.id}"><span class="big">0${m.id}</span>${icon(m.icon)}<h3>${esc(m.title)}</h3><p>${m.groups.map(g => esc(g[0])).join(" · ")}</p><p class="tags"><span>${m.periods} periods</span><span>${m.co}</span></p></a>`).join("")}</div>`;
};
PAGES.module = async app => {
  const m = MODULES.find(x => x.id === params.get("id")) || MODULES[0], i = MODULES.indexOf(m);
  const res = (await getResources()).filter(r => r.module === m.id);
  document.title = `Module ${m.id} · Cloud Computing`;
  app.innerHTML = crumbs([["Modules", "modules.html"], ["Module " + m.id]]) +
    title(`Module ${m.id} · ${m.periods} periods · ${m.co}`, m.title) +
    `<section class="glass"><h2>3D study book</h2><div id="materials"></div></section>
    <section class="reveal"><h2>Topics</h2><div class="cards topics">${m.groups.map(([g, t]) => `<div class="glass"><h3>${esc(g)}</h3><ul>${t.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div></section>
    <section class="reveal glass"><div class="head"><h2>Resources for this module</h2><a href="resources.html?module=${m.id}">Manage →</a></div>
    ${res.length ? `<ul class="links">${res.map(r => `<li><b>${esc(r.title)}</b> <span class="muted">${esc(r.type)}</span> ${safeUrl(r.url) ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">Open ↗</a>` : ""}</li>`).join("")}</ul>` : `<p class="muted">No module-specific resources yet.</p>`}</section>
    <div class="row sp">${i ? `<a class="btn" href="module.html?id=${MODULES[i - 1].id}">← Module ${MODULES[i - 1].id}</a>` : "<span></span>"}${i < 4 ? `<a class="btn" href="module.html?id=${MODULES[i + 1].id}">Module ${MODULES[i + 1].id} →</a>` : "<span></span>"}</div>`;
  Materials.mount($("#materials"), "module:" + m.id, { label: `Module ${m.id}` });
};

/* ---------- Student ---------- */
function profileData() {
  /* keeps the photo and links you saved in the previous version (same browser and address) */
  let old = {};
  try { old = JSON.parse(local.get("mbu_student")) || {}; } catch { /* ignore */ }
  const s = { ...STUDENT, social: { ...STUDENT.social } };
  if (old.rollNo === undefined || old.rollNo === STUDENT.rollNo) {
    for (const k of ["name", "department", "section", "faculty", "designation"]) if (old[k]) s[k] = old[k];
    if (old.img) s.photo = old.img;
    for (const k in s.social) if (!safeUrl(s.social[k]) && safeUrl(old.social?.[k])) s.social[k] = old.social[k];
  }
  const own = local.get("cc_photo"); if (own) s.photo = own;
  return s;
}
PAGES.student = async app => {
  const s = profileData(), initials = s.name.split(/\s+/).map(w => w[0]).join("").slice(0, 3);
  const social = [["website", "Portfolio / Website"]];
  app.innerHTML = title("Profile", "Student") + `<div class="idwrap"><article class="glass idcard tilt">
    <div class="row sp"><span class="logo"><img src="assets/images/mbu-logo.png" alt="Mohan Babu University"></span><span class="over">${esc(s.university)}</span></div>
    <button class="avatar" aria-label="View profile photo"><span>${esc(initials)}</span></button>
    <h2>${esc(s.name)}</h2><p class="muted">${esc(s.degree)} · ${esc(s.year)}</p>
    <dl>${[["Roll No", s.rollNo], ["Department", s.department], ["Section", s.section], ["Subject", s.subject], ["Faculty", s.faculty], ["Designation", s.designation]].map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
    <div class="social">${social.map(([k, t]) => safeUrl(s.social[k]) ? `<a class="btn" href="${esc(s.social[k])}" target="_blank" rel="noopener">${t} ↗</a>` : `<span class="btn off" title="Add this link in web/js/data.js">${t}: not added</span>`).join("")}</div>
    <button class="btn" id="photo">Change photo</button></article></div>`;
  const av = $(".avatar");
  if (s.photo) {
    const img = new Image();
    img.alt = "Profile photo of " + s.name;
    img.onload = () => av.replaceChildren(img);
    img.src = s.photo;
  }
  av.onclick = () => { const img = $("img", av); if (img) dialog(`<img class="full" src="${esc(img.src)}" alt="${esc(img.alt)}"><div class="row end"><button class="btn" data-close>Close</button></div>`); };
  $("#photo").onclick = () => {
    const f = document.createElement("input"); f.type = "file"; f.accept = "image/*";
    f.onchange = async () => {
      try {
        const bmp = await createImageBitmap(f.files[0]), k = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas"); c.width = bmp.width * k; c.height = bmp.height * k;
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        if (!local.set("cc_photo", c.toDataURL("image/jpeg", .9))) return toast("Browser storage is full");
        location.reload();
      } catch { toast("That file is not a readable image"); }
    };
    f.click();
  };
};

/* ---------- start ---------- */
document.documentElement.dataset.theme = local.get("cc_theme") || "dark";
addEventListener("DOMContentLoaded", async () => {
  shell();
  const app = $("#app");
  try {
    await PAGES[page](app);
    reveal(); tilt();
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="glass empty"><h2>This page could not load</h2><p>${esc(err.message)}</p><p>If you opened the file directly, start the portal with <code>python server.py</code> instead.</p></div>`;
  }
});
