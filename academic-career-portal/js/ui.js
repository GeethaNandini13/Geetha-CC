/* Shared helpers: escaping, icons, toast, frosted modals, confirm dialog, reveal-on-scroll, 3D tilt. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => { try { const x = new URL(String(u || "").trim()); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
const fmtDate = d => { if (!d) return ""; const x = new Date(d + "T00:00:00"); return isNaN(x) ? "" : x.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); };
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const bytes = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

const P = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10", book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6",
  trophy: "M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 14v4M8 21h8M10 18h4",
  folder: "M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  briefcase: "M3 8h18v11H3zM9 8V5h6v3M3 13h18", cloud: "M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.5 4.3 4.3 0 0 0 7 18z",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2", award: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14L7 22l5-3 5 3-1.5-8",
  plus: "M12 5v14M5 12h14", edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1",
  github: "M9 19c-4 1.5-4-2-6-2m12 4v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.7 11.7 0 0 0-6.2 0C6.5 2.8 5.5 3.1 5.5 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21",
  download: "M12 3v12M7 11l5 5 5-5M4 21h16", calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", check: "M5 12l5 5 9-10",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16", sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z", menu: "M4 7h16M4 12h16M4 17h16", chev: "M6 9l6 6 6-6", x: "M6 6l12 12M18 6L6 18",
  file: "M6 3h8l5 5v13H6zM14 3v5h5", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5", flask: "M9 3h6M10 3v6L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-10V3",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01", code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16", cap: "M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5",
  pin: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", arrow: "M5 12h14M13 6l6 6-6 6"
};
const ico = (n, c = "") => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.file}"/></svg>`;

let toastT;
function toast(msg, bad) {
  let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg; t.classList.toggle("bad", !!bad); requestAnimationFrame(() => t.classList.add("on"));
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), bad ? 5200 : 2600);
}

/* Frosted modal. Returns {el, close}. Esc, scrim click and focus return are handled. */
function sheet(html, { wide = false, onClose } = {}) {
  const prev = document.activeElement, m = document.createElement("div");
  m.className = "modal"; m.innerHTML = `<div class="sheet ${wide ? "wide" : ""}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(m); document.body.style.overflow = "hidden"; requestAnimationFrame(() => m.classList.add("open"));
  const close = () => {
    document.removeEventListener("keydown", key); m.classList.remove("open"); document.body.style.overflow = "";
    setTimeout(() => m.remove(), 320); if (prev && prev.focus) prev.focus(); onClose && onClose();
  };
  const key = e => { if (e.key === "Escape" && [...document.querySelectorAll(".modal")].pop() === m) close(); };
  document.addEventListener("keydown", key);
  m.addEventListener("mousedown", e => { if (e.target === m) close(); });
  m.addEventListener("click", e => { if (e.target.closest("[data-close]")) close(); });
  const f = $("input,select,textarea,button", m); f && setTimeout(() => f.focus({ preventScroll: true }), 60);
  return { el: m, close };
}
const confirmBox = (title, text, ok = "Delete") => new Promise(res => {
  let done = false;
  const s = sheet(`<h2>${esc(title)}</h2><p class="mu" style="margin:8px 0 22px">${esc(text)}</p>
    <div class="row end"><button class="btn" data-close>Cancel</button><button class="btn primary" id="cfOk" style="background:linear-gradient(180deg,#fb7185,#be123c)">${esc(ok)}</button></div>`,
    { onClose: () => !done && res(false) });
  $("#cfOk", s.el).onclick = () => { done = true; res(true); s.close(); };
});

/* 3D tilt on pointer move for .tilt elements (skipped on touch and reduced motion) */
function bindTilt(root = document) {
  if (matchMedia("(pointer:coarse),(prefers-reduced-motion:reduce)").matches) return;
  $$(".tilt", root).forEach(el => {
    if (el._t) return; el._t = 1;
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateY(-4px)`;
    });
    el.addEventListener("pointerleave", () => el.style.transform = "");
  });
}
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .08 }) : null;
function bindReveal(root = document) { $$(".reveal", root).forEach((el, i) => { el.style.transitionDelay = Math.min(i % 6, 5) * 60 + "ms"; io ? io.observe(el) : el.classList.add("in"); }); }
const enhance = root => { bindTilt(root); bindReveal(root); };
