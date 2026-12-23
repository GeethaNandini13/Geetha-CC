/* Dark mode is locked on every page */
(function(){var d=document.documentElement,f=function(){if(d.dataset.theme!=="dark")d.dataset.theme="dark"};f();new MutationObserver(f).observe(d,{attributes:true,attributeFilter:["data-theme"]})})();
/* Portal bridge: runs inside Data Science and Cloud Computing projects.
   1) Gives each project its own localStorage namespace.
   2) Injects the unified Prism Glass theme + animated 3D background.
   3) Injects a clearly visible Home button inside the navigation bar (no browser Back button needed). */
(function () {
  var NS = (document.currentScript && document.currentScript.dataset.ns) || "proj";
  try {
    var P = NS + ":", S = Storage.prototype;
    var g = S.getItem, s = S.setItem, r = S.removeItem;
    S.getItem = function (k) { return this === window.localStorage ? g.call(this, P + k) : g.call(this, k); };
    S.setItem = function (k, v) { return this === window.localStorage ? s.call(this, P + k, v) : s.call(this, k, v); };
    S.removeItem = function (k) { return this === window.localStorage ? r.call(this, P + k) : r.call(this, k); };
  } catch (e) { /* storage blocked */ }

  function ensureThemeCSS() {
    if (document.getElementById("portal-unified-theme")) return;
    var link = document.createElement("link");
    link.id = "portal-unified-theme";
    link.rel = "stylesheet";
    link.href = "../shared/theme.css";
    document.head.appendChild(link);
  }

  function inject3DBg() {
    if (document.querySelector(".bgfx-3d")) return;
    var bg = document.createElement("div");
    bg.className = "bgfx-3d";
    bg.setAttribute("aria-hidden", "true");
    bg.innerHTML =
      '<i class="orb a"></i><i class="orb b"></i><i class="orb c"></i>' +
      '<i class="shape3d s1"></i><i class="shape3d s2"></i><i class="shape3d s3"></i><i class="shape3d s4"></i>' +
      '<i class="particle p1"></i><i class="particle p2"></i><i class="particle p3"></i><i class="particle p4"></i>';
    document.body.prepend(bg);

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var ticking = false;
    window.addEventListener("mousemove", function (e) {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var x = (e.clientX / window.innerWidth - 0.5) * 20;
        var y = (e.clientY / window.innerHeight - 0.5) * 20;
        var shapes = bg.querySelectorAll(".shape3d");
        for (var i = 0; i < shapes.length; i++) {
          var f = (i + 1) * 0.4;
          shapes[i].style.marginLeft = (x * f) + "px";
          shapes[i].style.marginTop = (y * f) + "px";
        }
        ticking = false;
      });
    }, { passive: true });
  }

  function injectNavHome() {
    if (document.getElementById("portal-home-nav-btn")) return;
    var nav = document.querySelector("header nav") || document.querySelector("nav#nav") || document.querySelector("header");
    if (!nav) return;
    var a = document.createElement("a");
    a.id = "portal-home-nav-btn";
    a.className = "portal-nav-home";
    a.href = "../index.html#/home";
    a.setAttribute("aria-label", "Return to Academic Career Portal Home");
    a.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"></path><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path></svg><span>Portal Home</span>';
    nav.prepend(a);
  }

  function init() {
    ensureThemeCSS();
    inject3DBg();
    injectNavHome();
    // Retry shortly after in case CC/DS JS builds the header asynchronously
    setTimeout(injectNavHome, 120);
    setTimeout(injectNavHome, 500);
  }

  ensureThemeCSS();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();


/* === Geetha's Digital Library — 3D Crystal BG & Social Links Enhancer === */
(function () {
  const SOCIAL = {
    github: 'https://github.com/GeethaNandini13/',
    linkedin: 'https://www.linkedin.com/feed/',
    instagram: 'https://www.instagram.com/_.quiet._.girl_._/'
  };

  function injectCrystalBackground() {
    if (document.getElementById('gdl-crystal-bg')) return;
    const bg = document.createElement('div');
    bg.id = 'gdl-crystal-bg';
    bg.setAttribute('aria-hidden', 'true');

    const orbs = [
      { w: 320, h: 320, l: '6%', t: '14%', c: '#10b965', d: '16s' },
      { w: 260, h: 260, l: '74%', t: '58%', c: '#05964e', d: '22s' },
      { w: 220, h: 220, l: '45%', t: '78%', c: '#34d384', d: '19s' }
    ];
    orbs.forEach(o => {
      const el = document.createElement('div');
      el.className = 'gdl-orb';
      el.style.cssText = `width:${o.w}px;height:${o.h}px;left:${o.l};top:${o.t};background:${o.c};animation-duration:${o.d};`;
      bg.appendChild(el);
    });

    for (let i = 0; i < 10; i++) {
      const el = document.createElement('div');
      const size = 24 + Math.random() * 44;
      el.className = `gdl-crystal ${i % 2 === 0 ? 'diamond' : 'hex'}`;
      el.style.cssText = `width:${size}px;height:${size}px;left:${Math.random()*94}%;top:${Math.random()*90}%;animation-duration:${14+Math.random()*16}s;animation-delay:-${Math.random()*12}s;`;
      bg.appendChild(el);
    }

    for (let i = 0; i < 12; i++) {
      const el = document.createElement('div');
      const size = 12 + Math.random() * 28;
      el.className = 'gdl-bubble';
      el.style.cssText = `width:${size}px;height:${size}px;left:${Math.random()*96}%;animation-duration:${12+Math.random()*14}s;animation-delay:-${Math.random()*18}s;`;
      bg.appendChild(el);
    }

    for (let i = 0; i < 24; i++) {
      const el = document.createElement('div');
      el.className = 'gdl-particle';
      el.style.cssText = `left:${Math.random()*98}%;top:${Math.random()*98}%;animation-duration:${4+Math.random()*6}s;animation-delay:-${Math.random()*6}s;`;
      bg.appendChild(el);
    }

    document.body.prepend(bg);

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.addEventListener('pointermove', (e) => {
        const x = (e.clientX / window.innerWidth - 0.5) * 14;
        const y = (e.clientY / window.innerHeight - 0.5) * 14;
        bg.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
      }, { passive: true });
    }
  }

  function replaceGreetingAndTitle() {
    document.title = document.title.replace(/Geetha's Digital Library/gi, "Geetha's Digital Library");
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (/good\s+morning\s+geetha/i.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(/good\s+morning\s+geetha/gi, "Geetha's Digital Library");
        const parent = node.parentElement;
        if (parent) parent.classList.add('gdl-hero-title');
      }
    }
  }

  function updateAllGitHubLinks() {
    document.querySelectorAll('a').forEach(a => {
      const href = (a.getAttribute('href') || '').toLowerCase();
      const text = (a.textContent || '').toLowerCase();
      if (href.includes('github.com') || text.includes('github')) {
        a.setAttribute('href', SOCIAL.github);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      }
    });
  }

  function createSocialBar() {
    const bar = document.createElement('div');
    bar.className = 'gdl-social-bar';
    bar.innerHTML = `
      <a class="gdl-social-link github" href="${SOCIAL.github}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.11.79-.25.79-.55v-1.94c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.06.78 2.13v3.16c0 .31.21.67.8.55A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z"/></svg>
        GitHub
      </a>
      <a class="gdl-social-link linkedin" href="${SOCIAL.linkedin}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
        <svg viewBox="0 0 24 24" fill="#0ac266"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68zm1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
        LinkedIn
      </a>
      <a class="gdl-social-link instagram" href="${SOCIAL.instagram}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
        <svg viewBox="0 0 24 24" fill="#30e189"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25zM12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/></svg>
        Instagram
      </a>
    `;
    return bar;
  }

  function injectSocialBars() {
    if (document.querySelector('.gdl-social-bar')) return;
    const footer = document.querySelector('footer');
    if (footer) {
      footer.prepend(createSocialBar());
    } else {
      const wrap = document.createElement('footer');
      wrap.style.cssText = 'text-align:center;padding:24px 16px;';
      wrap.appendChild(createSocialBar());
      document.body.appendChild(wrap);
    }
  }

  function init() {
    injectCrystalBackground();
    replaceGreetingAndTitle();
    updateAllGitHubLinks();
    injectSocialBars();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* Cursor glow and ID card flip */
document.addEventListener("pointermove",function(e){var s=document.documentElement.style;s.setProperty("--mx",e.clientX+"px");s.setProperty("--my",e.clientY+"px")},{passive:true});
document.addEventListener("click",function(e){var c=e.target.closest(".idc,.idcard");if(!c||e.target.closest("a,button,input,select,label"))return;c.classList.remove("gdl-flip");void c.offsetWidth;c.classList.add("gdl-flip")});
