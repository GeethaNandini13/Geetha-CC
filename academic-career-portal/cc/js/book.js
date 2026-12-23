/* Study materials: upload / replace / delete PDFs, 3D flipbook and vertical reader.
   The page-turn is the hinged two-sided sheet from the original project, extended with
   on-demand sharp rendering, zoom, full screen and a one-page layout for phones. */
const Materials = (() => {
  let lib;
  const pdfjs = () => lib || (lib = import(new URL("vendor/pdfjs/pdf.min.mjs", document.baseURI).href).then(m => {
    m.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.mjs", document.baseURI).href;
    return m;
  }).catch(e => { lib = null; throw e; }));
  async function loadPdf(blob) {
    const P = await pdfjs(), dir = n => new URL(`vendor/pdfjs/${n}/`, document.baseURI).href;
    const task = P.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: dir("cmaps"), cMapPacked: true, standardFontDataUrl: dir("standard_fonts"), wasmUrl: dir("wasm") });
    return { pdf: await task.promise, destroy: () => task.destroy() };
  }
  /* Render a page to a canvas at the screen's real pixel density, never stretched. */
  async function paint(pdf, number, cssWidth) {
    const page = await pdf.getPage(number), one = page.getViewport({ scale: 1 });
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    let scale = cssWidth * Math.max(dpr, 1.5) / one.width;
    scale = Math.min(scale, Math.sqrt(8e6 / (one.width * one.height)));   // memory ceiling
    const vp = page.getViewport({ scale }), canvas = document.createElement("canvas");
    canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
    await page.render({ canvas, canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
    return canvas;
  }
  const fmtSize = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1) + " MB";

  function mount(root, owner, opt = {}) {
    let files = [], active = null, doc = null, view = "book", zoom = 1, current = 1, token = 0, observer = null, book = null;
    root.classList.add("materials");
    root.innerHTML = `<div class="row mbar"><button class="btn primary" data-a="upload">⬆ Upload PDF</button><div class="chips" role="list"></div></div>
      <div class="reader"><div class="row toolbar">
        <div class="seg" role="group" aria-label="Viewing mode"><button class="btn on" data-v="book">3D book</button><button class="btn" data-v="vertical">Vertical view</button></div>
        <div class="row"><button class="btn" data-a="zout" aria-label="Zoom out">−</button><span class="zoom">100%</span><button class="btn" data-a="zin" aria-label="Zoom in">＋</button><button class="btn" data-a="full">⛶ Full screen</button></div>
        <div class="row"><button class="btn" data-a="download">⬇ Download</button><button class="btn" data-a="replace">Replace</button><button class="btn danger" data-a="delete">Delete</button></div></div>
      <div class="stage" tabindex="0" aria-label="PDF pages. Use the left and right arrow keys to turn pages."></div>
      <div class="row pager"><button class="btn" data-a="first">⇤ First</button><button class="btn" data-a="prev">← Previous</button>
        <span class="where" aria-live="polite"></span><label class="goto">Go to <input type="number" min="1" aria-label="Page number"></label>
        <button class="btn" data-a="next">Next →</button><button class="btn" data-a="last">Last ⇥</button></div></div>
      <div class="empty nofile"><div class="ghost" aria-hidden="true"><i></i><i></i></div><h3>No PDF yet</h3><p>Upload your ${esc(opt.label || "")} notes or study material. It is stored in this browser and opens as a 3D book.</p><button class="btn primary" data-a="upload">⬆ Upload PDF</button></div>`;
    const stage = $(".stage", root), reader = $(".reader", root), where = $(".where", root), go = $(".goto input", root);

    /* ----- files ----- */
    async function refresh(selectId) {
      files = await Store.files(owner);
      reader.hidden = !files.length; $(".nofile", root).hidden = !!files.length; $(".mbar", root).hidden = !files.length;
      $(".chips", root).innerHTML = files.map(f => `<button class="chip" role="listitem" data-id="${f.id}" title="${esc(f.name)}">${icon("file")}<span>${esc(f.name)}</span><small>${fmtSize(f.size)}</small></button>`).join("");
      if (!files.length) { close(); active = null; return; }
      await select(files.find(f => f.id === selectId) || files[0]);
    }
    function close() { token++; observer?.disconnect(); book = null; stage.replaceChildren(); doc?.destroy(); doc = null; }
    async function select(f) {
      close(); const mine = token;
      active = f; current = 1; zoom = 1;
      $$(".chip", root).forEach(c => c.classList.toggle("on", c.dataset.id === f.id));
      stage.innerHTML = `<p class="loading">Opening ${esc(f.name)}…</p>`; where.textContent = "";
      try {
        const loaded = await loadPdf(f.blob);
        if (mine !== token) return loaded.destroy();
        doc = loaded; go.max = doc.pdf.numPages;
        await build();
      } catch (err) {
        if (mine === token) stage.innerHTML = `<p class="loading">Could not display this PDF: ${esc(err.message)}. You can still download it, or replace it.</p>`;
      }
    }
    function pick(replaceId) {
      const input = document.createElement("input");
      input.type = "file"; input.accept = "application/pdf,.pdf"; input.multiple = !replaceId; input.className = "filepick"; input.hidden = true;
      root.querySelector(".filepick")?.remove(); root.append(input);
      input.onchange = async () => {
        let last;
        for (const file of input.files) {
          try {
            const test = await loadPdf(file); test.destroy();      // refuses damaged or locked files
          } catch (err) { toast(`${file.name}: ${err.name === "PasswordException" ? "password-protected PDFs are not supported" : "not a readable PDF"}`); continue; }
          try { last = await Store.putFile(owner, file, file.name, replaceId); toast(`${file.name} saved`); }
          catch (err) { toast(err.name === "QuotaExceededError" ? "Browser storage is full" : "Could not save: " + err.message); }
        }
        input.remove();
        if (last) await refresh(last.id);
      };
      input.click();
    }

    /* ----- layout ----- */
    async function build() {
      if (!doc) return;
      observer?.disconnect(); book = null;
      $$("[data-v]", root).forEach(b => b.classList.toggle("on", b.dataset.v === view));
      $(".zoom", root).textContent = Math.round(zoom * 100) + "%";
      const first = (await doc.pdf.getPage(1)).getViewport({ scale: 1 });
      stage.replaceChildren(); stage.dataset.view = view;
      view === "book" ? buildBook(first.width / first.height) : await buildVertical();
      update();
    }
    function buildBook(ratio) {
      const N = doc.pdf.numPages, mine = ++token;
      const width = stage.clientWidth || 800, single = width < 620;
      const full = document.fullscreenElement === reader || reader.classList.contains("max");
      const maxH = full ? innerHeight - 190 : Math.min(560, Math.max(320, innerHeight * .7));
      const spread = single ? 1 : 2;
      const fit = Math.min((width - 40) / spread, maxH * ratio, full ? 900 : 430);
      const pageW = Math.round(fit * zoom), pageH = Math.round(pageW / ratio);
      const per = single ? 1 : 2, count = Math.ceil(N / per), max = single ? N - 1 : Math.floor(N / 2);
      const wrap = document.createElement("div"); wrap.className = "bookwrap";
      const el = document.createElement("div"); el.className = "book" + (single ? " single" : "");
      el.style.width = pageW * spread + "px"; el.style.height = pageH + "px";
      wrap.append(el); stage.append(wrap);
      const sheets = [];
      for (let i = 0; i < count; i++) {
        const s = document.createElement("div"); s.className = "sheet";
        const nums = single ? [i + 1, 0] : [2 * i + 1, 2 * i + 2];
        s.innerHTML = nums.map((n, side) => `<div class="face ${side ? "back" : "front"}" ${n && n <= N ? `data-page="${n}"` : ""}></div>`).join("");
        el.append(s); sheets.push(s);
      }
      if (!single) el.insertAdjacentHTML("beforeend", `<div class="spine"></div>`);
      const cur0 = single ? current - 1 : Math.min(max, Math.floor(current / 2));
      const b = book = { el, cur: cur0, max, single, pageW, count, N };

      b.place = moving => {
        sheets.forEach((s, i) => {
          const flipped = i < b.cur;
          s.classList.toggle("flip", flipped);
          s.style.setProperty("--z", (flipped ? i + 1 : count - i) * .4 + "px");
          s.style.zIndex = i === moving ? count + 2 : flipped ? i + 1 : count - i;
          s.hidden = Math.abs(i - b.cur) > 3;
        });
        el.dataset.pos = b.single ? "mid" : b.cur === 0 ? "start" : b.cur === count ? "end" : "mid";
      };
      b.paint = async () => {
        const near = i => i >= b.cur - 2 && i <= b.cur + 2;
        const order = sheets.map((_, i) => i).filter(near).sort((x, y) => Math.abs(x - b.cur + .5) - Math.abs(y - b.cur + .5));
        sheets.forEach((s, i) => { if (!near(i)) $$(".face", s).forEach(f => { f.replaceChildren(); delete f.dataset.done; }); });
        for (const i of order) for (const face of $$(".face[data-page]", sheets[i])) {
          if (mine !== token) return;
          if (face.dataset.done) continue;
          face.dataset.done = "1";
          try {
            const canvas = await paint(doc.pdf, +face.dataset.page, pageW);
            if (mine !== token) return;
            face.replaceChildren(canvas);
          } catch { delete face.dataset.done; if (mine === token) face.textContent = "This page could not be drawn."; }
        }
      };
      b.turn = n => {
        n = Math.max(0, Math.min(b.max, n));
        if (n === b.cur) return;
        const moving = n > b.cur ? n - 1 : n;
        b.cur = n;
        current = b.single ? n + 1 : Math.max(1, Math.min(N, n * 2));
        b.place(moving);
        const s = sheets[moving];
        s.classList.remove("turning"); void s.offsetWidth; s.classList.add("turning");
        clearTimeout(s._t);
        s._t = setTimeout(() => { s.classList.remove("turning"); if (book === b) b.place(); }, 950);
        b.paint(); update();
      };
      sheets.forEach((s, i) => s.onclick = () => { if (!dragged) b.turn(i === b.cur ? b.cur + 1 : b.cur - 1); });
      b.place(); b.paint();
    }
    /* swipe to turn */
    let startX = null, dragged = false;
    stage.addEventListener("pointerdown", e => { startX = e.clientX; dragged = false; });
    stage.addEventListener("pointerup", e => {
      if (book && startX !== null && zoom <= 1 && Math.abs(e.clientX - startX) > 45) {
        dragged = true; book.turn(book.cur + (e.clientX < startX ? 1 : -1));
      }
      startX = null;
    });

    async function buildVertical() {
      const mine = ++token, N = doc.pdf.numPages;
      const base = Math.min((stage.clientWidth || 800) - 36, 860), w = Math.round(base * zoom);
      const column = document.createElement("div"); column.className = "column";
      const one = (await doc.pdf.getPage(1)).getViewport({ scale: 1 });
      if (mine !== token) return;
      for (let n = 1; n <= N; n++) {
        const d = document.createElement("div"); d.className = "vpage"; d.dataset.page = n;
        d.style.width = w + "px"; d.style.aspectRatio = `${one.width} / ${one.height}`;
        column.append(d);
      }
      stage.append(column);
      observer = new IntersectionObserver(entries => entries.forEach(async en => {
        const d = en.target;
        if (!en.isIntersecting) { d.replaceChildren(); delete d.dataset.done; return; }
        if (d.dataset.done) return;
        d.dataset.done = "1";
        try {
          const p = (await doc.pdf.getPage(+d.dataset.page)).getViewport({ scale: 1 });
          d.style.aspectRatio = `${p.width} / ${p.height}`;
          const canvas = await paint(doc.pdf, +d.dataset.page, w);
          if (mine === token && d.dataset.done) d.replaceChildren(canvas);
        } catch { if (mine === token) d.textContent = "This page could not be drawn."; }
      }), { root: stage, rootMargin: "700px" });
      $$(".vpage", column).forEach(d => observer.observe(d));
      scrollToPage(current, false);
    }
    function scrollToPage(n, smooth = true) {
      const d = $(`.vpage[data-page="${n}"]`, stage);
      if (d) stage.scrollTo({ top: d.offsetTop - 12, behavior: smooth ? "smooth" : "auto" });
    }
    stage.addEventListener("scroll", () => {
      if (view !== "vertical" || !doc) return;
      const mid = stage.scrollTop + stage.clientHeight / 3;
      const pages = $$(".vpage", stage), i = pages.findIndex(p => p.offsetTop + p.offsetHeight > mid);
      current = i < 0 ? pages.length : i + 1; update();
    });

    function update() {
      if (!doc) return;
      const N = doc.pdf.numPages;
      let text = `Page ${current} of ${N}`;
      if (view === "book" && book && !book.single && book.cur > 0 && 2 * book.cur + 1 <= N) text = `Pages ${2 * book.cur}–${2 * book.cur + 1} of ${N}`;
      else if (view === "book" && book && !book.single) text = `Page ${book.cur ? 2 * book.cur : 1} of ${N}`;
      where.textContent = text;
      const atStart = view === "book" && book ? book.cur === 0 : current === 1;
      const atEnd = view === "book" && book ? book.cur === book.max : current === N;
      $('[data-a="prev"]', root).disabled = $('[data-a="first"]', root).disabled = atStart;
      $('[data-a="next"]', root).disabled = $('[data-a="last"]', root).disabled = atEnd;
    }
    function jump(n) {
      if (!doc) return;
      n = Math.max(1, Math.min(doc.pdf.numPages, n));
      if (view === "book" && book) { book.turn(book.single ? n - 1 : Math.floor(n / 2)); current = n; }
      else { current = n; scrollToPage(n); update(); }
    }
    function step(d) {
      if (view === "book" && book) return book.turn(book.cur + d);
      jump(current + d);
    }
    function toggleFull() {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (reader.classList.contains("max")) { reader.classList.remove("max"); return build(); }
      const fallback = () => { reader.classList.add("max"); build(); };   // e.g. iPhone
      reader.requestFullscreen ? reader.requestFullscreen().catch(fallback) : fallback();
    }

    root.addEventListener("click", e => {
      const chip = e.target.closest(".chip");
      if (chip) return select(files.find(f => f.id === chip.dataset.id));
      const v = e.target.closest("[data-v]");
      if (v) { view = v.dataset.v; return build(); }
      const a = e.target.closest("[data-a]")?.dataset.a;
      if (!a) return;
      if (a === "upload") pick();
      if (a === "replace" && active) pick(active.id);
      if (a === "delete" && active) confirmDialog(`“${active.name}” will be removed from this browser.`, "Delete", async () => { await Store.delFile(active.id); await refresh(); });
      if (a === "download" && active) {
        const url = URL.createObjectURL(active.blob), link = Object.assign(document.createElement("a"), { href: url, download: active.name });
        document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
      if (a === "zin" || a === "zout") { zoom = Math.max(.6, Math.min(2.4, +(zoom + (a === "zin" ? .2 : -.2)).toFixed(2))); build(); }
      if (a === "full") toggleFull();
      if (a === "prev") step(-1);
      if (a === "next") step(1);
      if (a === "first") jump(1);
      if (a === "last") jump(doc?.pdf.numPages || 1);
    });
    go.addEventListener("change", () => { if (go.value) jump(+go.value); go.value = ""; });
    addEventListener("keydown", e => {
      if (e.key === "Escape" && reader.classList.contains("max")) { reader.classList.remove("max"); build(); }
      if (!doc || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $("dialog[open]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    document.addEventListener("fullscreenchange", () => setTimeout(build, 60));
    let lastW = innerWidth, timer;
    addEventListener("resize", () => {
      if (innerWidth === lastW) return;      // ignore mobile address-bar height changes
      lastW = innerWidth; clearTimeout(timer); timer = setTimeout(build, 200);
    });
    refresh().catch(err => { root.textContent = "Storage is not available in this browser: " + err.message; });
  }
  return { mount };
})();
