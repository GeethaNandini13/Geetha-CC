/* Router, navigation and Home dashboard. */
const ROUTES = { home: 0, hackathons: "hackathons", projects: "projects", "hands-on": "handson", certificates: "certificates", career: "career" };
const NAVMAP = { home: "home", hackathons: "hackathons", projects: "projects", "hands-on": "skill", certificates: "skill", career: "career" };
const main = $("#view"); let current = "", busy = 0;

/* ---------- theme ---------- */
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
function setTheme(t) { document.documentElement.dataset.theme = t; LS.set("portal:theme", t); $("#theme").innerHTML = ico(t === "dark" ? "sun" : "moon"); $("#theme").setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme"); }

/* ---------- dropdowns (Subjects / SkillLearn stay hidden until clicked) ---------- */
const drops = { sub: ["#navSub", "#dropSub"], skill: ["#navSkill", "#dropSkill"] };
function closeDrops(except) {
  for (const k in drops) if (k !== except) { $(drops[k][0]).setAttribute("aria-expanded", "false"); $(drops[k][1]).classList.remove("open"); }
  if (!except) $("#scrim").classList.remove("on");
}
function toggleDrop(k) {
  const [b, d] = drops[k], open = $(b).getAttribute("aria-expanded") !== "true";
  closeDrops(open ? k : null); $(b).setAttribute("aria-expanded", open); $(d).classList.toggle("open", open); $("#scrim").classList.toggle("on", open);
  if (open) { enhance($(d)); if (matchMedia("(max-width:980px)").matches) closeMenu(); setTimeout(() => { const f = $(".sub", $(d)); f && f.focus({ preventScroll: true }); }, 120); }
}
const closeMenu = () => { $("#nav").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false"); };

/* ---------- routing ---------- */
const recents = () => { try { return JSON.parse(LS.get("portal:recent")) || []; } catch { return []; } };
function remember(r) {
  if (r === "home") return;
  const t = { hackathons: "Hackathons", projects: "Projects", "hands-on": "Hands-On", certificates: "Certificates", career: "Career" }[r];
  LS.set("portal:recent", JSON.stringify([{ r, t, at: Date.now() }, ...recents().filter(x => x.r !== r)].slice(0, 4)));
}
async function route() {
  const [name, qs] = location.hash.replace(/^#\/?/, "").split("?"), r = name in ROUTES ? name : "home", my = ++busy;
  closeDrops(); closeMenu();
  if (current) { main.classList.add("leaving"); await new Promise(x => setTimeout(x, 170)); main.classList.remove("leaving"); }
  if (my !== busy) return;
  current = r; window.scrollTo({ top: 0 });
  $$("#nav [data-nav]").forEach(a => { const on = a.dataset.nav === NAVMAP[r]; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  document.title = (r === "home" ? "Home" : SECTIONS[ROUTES[r]].cfg.title) + " · Geetha's Digital Library";
  try { r === "home" ? await home() : await SECTIONS[ROUTES[r]].render(main, new URLSearchParams(qs || "")); }
  catch (e) { console.error(e); main.innerHTML = `<div class="glass pad empty"><h2>Something went wrong</h2><p class="mu">${esc(e.message)}</p><a class="btn" href="#/home">Back to Home</a></div>`; }
  if (r !== "home") remember(r);
  enhance(main);
}

/* ---------- home ---------- */
async function home() {
  main.innerHTML = `<div class="loader"><i></i></div>`;
  const D = {}; for (const k in SECTIONS) D[k] = await Db.list(k);
  const prof = await Db.kget("profile", { name: "Pujala Geetha Nandini" }), t = today();
  const hr = new Date().getHours(), greet = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const acts = D.handson, done = acts.filter(a => a.status === "Completed").length, pct = acts.length ? Math.round(done / acts.length * 100) : 0;
  const upcoming = D.hackathons.filter(h => h.eventDate >= t && h.status !== "Missed").sort((a, b) => a.eventDate.localeCompare(b.eventDate)).slice(0, 3);
  const feat = D.projects.slice(0, 3);
  const opps = D.career.filter(c => c.deadline && c.deadline >= t).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 3);
  const rec = recents();
  const empty = (txt, href, label) => `<div class="mu" style="padding:8px 4px 4px">${txt}</div><a class="btn sm" href="${href}" style="margin-top:10px">${ico("plus")} ${label}</a>`;
  const mini = (ic, title, sub, href) => `<a class="mini" href="${href}"><span class="dot">${ico(ic)}</span><span><b>${esc(title)}</b><small>${esc(sub)}</small></span></a>`;
  main.innerHTML = `<div class="view">
    <section class="glass deep hero shine"><div><p class="over">ACADEMIC RESOURCE HUB</p>
      <h1>GEETHA'S DIGITAL LIBRARY</h1>
      <p>A centralized hub for Data Science modules, research labs, learning resources, and tools at Mohan Babu University.</p>
      <p>Explore curated subjects, hands-on lab experiments, and practical tools designed to support your learning journey.</p>
      <p>${greet}, <span id="nm">${esc(prof.name)}</span></p>
      <div class="row"><a class="btn primary" href="#/projects?add=1">${ico("plus")} Add a Project</a><button class="btn" id="chName" style="color:#064023">${ico("edit")} Edit name</button></div></div>
      <div class="stage" aria-hidden="true"><div class="pane p1">${ico("layers")}</div><div class="pane p2">${ico("cap")}</div><div class="pane p3">${ico("bolt")}</div></div></section>
    <section class="sect reveal"><div class="stats">
      ${[["Hackathons", D.hackathons.length, "#/hackathons", "trophy"], ["Projects", D.projects.length, "#/projects", "folder"], ["Hands-On done", `${done}/${acts.length}`, "#/hands-on", "bolt"], ["Certificates", D.certificates.length, "#/certificates", "award"], ["Career entries", D.career.length, "#/career", "briefcase"]]
        .map(([l, n, h, ic]) => `<a class="glass tilt stat" href="${h}"><span class="mu">${ico(ic)} ${l}</span><b>${n}</b></a>`).join("")}</div></section>
    <div class="two-col sect">
      <section class="glass tilt pad reveal"><div class="head" style="margin:0 0 8px"><h2>Featured projects</h2><a class="btn sm" href="#/projects">All projects ${ico("arrow")}</a></div>
        ${feat.length ? feat.map(p => mini("folder", p.title, [p.category, p.status].filter(Boolean).join(" · "), "#/projects")).join("") : empty("Projects you add will be featured here.", "#/projects?add=1", "Add Project")}</section>
      <section class="glass tilt pad reveal"><div class="head" style="margin:0 0 8px"><h2>Skill progress</h2><a class="btn sm" href="#/hands-on">Hands-On ${ico("arrow")}</a></div>
        ${acts.length ? `<div class="row" style="gap:20px;flex-wrap:nowrap"><div class="ring" style="--p:${pct}" role="img" aria-label="${pct} percent complete"><b>${pct}%</b></div>
          <div style="flex:1"><b>${done} of ${acts.length}</b> activities completed<div class="bar" style="margin:10px 0"><i style="width:${pct}%"></i></div><span class="mu">${acts.filter(a => a.status === "In progress").length} in progress</span></div></div>`
          : empty("Track practical learning activities and see your progress here.", "#/hands-on?add=1", "Add Activity")}</section></div>
    <div class="two-col sect">
      <section class="glass tilt pad reveal"><div class="head" style="margin:0 0 8px"><h2>Upcoming hackathons</h2><a class="btn sm" href="#/hackathons">All ${ico("arrow")}</a></div>
        ${upcoming.length ? upcoming.map(h => mini("trophy", h.name, `${fmtDate(h.eventDate)} · ${h.mode}`, "#/hackathons")).join("") : empty("No upcoming hackathons saved.", "#/hackathons?add=1", "Add Hackathon")}</section>
      <section class="glass tilt pad reveal"><div class="head" style="margin:0 0 8px"><h2>Career highlights</h2><a class="btn sm" href="#/career">All ${ico("arrow")}</a></div>
        ${opps.length ? opps.map(c => mini("briefcase", c.title, `${c.company ? c.company + " · " : ""}due ${fmtDate(c.deadline)}`, "#/career")).join("") : empty("Opportunities with deadlines will be highlighted here.", "#/career?add=1", "Add Opportunity")}</section></div>
    ${rec.length ? `<section class="sect reveal"><div class="head"><h2>Recently opened</h2></div><div class="chips">${rec.map(x => `<a class="chip" href="#/${x.r}">${esc(x.t)}</a>`).join("")}</div></section>` : ""}
  </div>`;
  $("#chName").onclick = () => {
    const s = sheet(`<h2>Your name</h2><label for="pn">Shown in the welcome panel</label><input id="pn" maxlength="60" value="${esc(prof.name)}">
      <div class="row end" style="margin-top:20px"><button class="btn" data-close>Cancel</button><button class="btn primary" id="pnS">Save</button></div>`);
    $("#pnS", s.el).onclick = async () => { const v = $("#pn", s.el).value.trim(); if (!v) return toast("Please enter a name", true);
      try { await Db.kset("profile", { name: v }); $("#nm").textContent = v; s.close(); toast("Saved"); } catch (e) { toast(e.message, true); } };
  };
}

/* ---------- boot ---------- */
$("#navSub").onclick = () => toggleDrop("sub");
$("#navSkill").onclick = () => toggleDrop("skill");
$("#scrim").onclick = () => closeDrops();
$("#theme").onclick = () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
$("#burger").onclick = () => { const o = $("#nav").classList.toggle("open"); $("#burger").setAttribute("aria-expanded", o); closeDrops(); };
$$("#nav a, .drop a[href^='#']").forEach(a => a.addEventListener("click", () => { closeDrops(); closeMenu(); }));
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDrops(); closeMenu(); } });
document.addEventListener("click", e => { if (!e.target.closest(".drop,#navSub,#navSkill")) closeDrops(); });
window.addEventListener("hashchange", route);
setTheme("dark");
route();
