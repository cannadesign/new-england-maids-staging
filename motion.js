/* Motion layer for the home.
   Everything here is extra: without this file, or with reduced motion on, the page shows complete and still.
   One IntersectionObserver for the reveals; nothing is tied to the scroll position. */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  root.classList.add("js-motion");

  /* ---------- reveal on scroll, children one after another ---------- */
  const GROUPS = [
    [".trust-line", ":scope > li"], [".trust-tiles", ":scope > li"],
    [".sv-intro", ":scope > *"], [".sv-list", ":scope > li"], [".sv-list-wrap", ":scope > .btn"],
    [".sec-intro", ":scope > *"],
    [".results-grid", ".card"],
    [".area-cta", ":scope > *"], [".area-box", ":scope > *"], [".regions", ":scope > *"],
    [".rv-head", ".g-card"], [".rv-cards", ":scope > .rv"], [".reviews", ":scope > .btn"],
    [".social-links", ":scope > *"], [".videos", ":scope > .video"],
    [".f-cols", ":scope > *"],
  ];
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

  GROUPS.forEach(([group, kids]) => $$(group).forEach(g => {
    $$(kids, g).forEach((el, i) => {
      if (el.hasAttribute("data-r")) return;
      el.setAttribute("data-r", "");
      el.style.setProperty("--d", Math.min(i, 5) * 0.08 + "s");
      io.observe(el);
    });
  }));

  /* Google stars fill one by one */
  $$(".g-stars img").forEach((s, i) => s.style.setProperty("--i", i));

  /* ---------- numbers count up once the facts strip is in view ---------- */
  const nums = $$(".trust b, .trust span").filter(el => !el.children.length && /^\d/.test(el.textContent.trim()) && !/^20\d\d/.test(el.textContent.trim()));
  const ease = t => 1 - Math.pow(1 - t, 3);
  function countUp(el) {
    const txt = el.textContent, m = txt.match(/^(\d+(?:\.\d+)?)(.*)$/s);
    if (!m) return;
    const to = parseFloat(m[1]), dec = (m[1].split(".")[1] || "").length, rest = m[2], t0 = performance.now(), dur = 1200;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = (to * ease(p)).toFixed(dec) + rest;
      if (p < 1) requestAnimationFrame(tick); else el.textContent = txt;
    };
    requestAnimationFrame(tick);
  }
  const trust = $(".trust");
  if (trust && nums.length) {
    const tio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { nums.forEach(countUp); tio.disconnect(); } }, { threshold: 0.4 });
    tio.observe(trust);
  }

  /* ---------- images below the hero fade in as they arrive ---------- */
  $$('img[loading="lazy"]').forEach(img => {
    if (img.complete && img.naturalWidth) return;
    img.classList.add("img-wait");
    const done = () => img.classList.remove("img-wait");
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });

  /* ---------- header gets a soft shadow once the page moves ---------- */
  const header = $(".site-header");
  let scrolled = false;
  const onScroll = () => { const s = scrollY > 8; if (s !== scrolled) { scrolled = s; header.classList.toggle("is-scrolled", s); } };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- service area: the town dots appear one by one, once ----------
     The town names are already on the page. When the map comes into view its dots appear
     in list order, then everything stays put. Nothing is tied to the scroll position. */
  const mapEl = $(".map"), links = $$(".directory .town-link");
  if (mapEl && links.length) setupTownDots();

  async function setupTownDots() {
    const W = 565.694, H = 442.481, pos = {};
    try {
      const files = $$(".map-layer", mapEl).map(i => i.getAttribute("src"));
      const docs = await Promise.all(files.map(f => fetch(f).then(r => r.text())));
      docs.forEach(t => new DOMParser().parseFromString(t, "image/svg+xml").querySelectorAll("circle[id]").forEach(c => {
        pos[c.id] = { x: +c.getAttribute("cx") / W * 100, y: +c.getAttribute("cy") / H * 100, c: c.getAttribute("fill") };
      }));
    } catch (e) { return; }
    const towns = links.map(l => l.dataset.town).filter(t => pos[t]);
    if (towns.length < 10) return;
    const layer = document.createElement("div");
    layer.className = "town-dots"; layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = towns.map(t => `<i style="left:${pos[t].x}%;top:${pos[t].y}%;--c:${pos[t].c}"></i>`).join("");
    mapEl.appendChild(layer); mapEl.classList.add("is-dots");
    const dots = $$("i", layer);
    const dio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      dio.disconnect();
      let n = 0;
      const timer = setInterval(() => { dots[n++].classList.add("is-on"); if (n >= dots.length) clearInterval(timer); }, 55);
    }, { threshold: 0.45 });
    dio.observe(mapEl);
  }
})();
