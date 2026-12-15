/* New England Maids · prototype behavior. Plain JS, no build step. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mqMobile = matchMedia("(max-width: 899px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const isMobile = () => mqMobile.matches;

  /* ---------------- content (owner-confirmed facts only) ---------------- */
  const SERVICES = [
    { name: "Traditional cleaning", short: "Every week, two weeks, month, or just once", long: "Every week, every two weeks, every month, or just once." },
    { name: "Deep cleaning", short: "Oven, cabinets, baseboards and vents", long: "Oven, cabinets, baseboards, vents and hard-to-reach spots." },
    { name: "Vacation rentals", short: "Guest turnovers, with or without laundry", long: "Airbnb and Vrbo turnovers, with or without laundry." },
    { name: "Move in or out", short: "An empty home, cleaned top to bottom", long: "An empty home, cleaned top to bottom before the keys change hands." },
    { name: "Offices and job sites", short: "Regular cleaning, or dust after construction", long: "Regular office cleaning, and the dust left after construction." },
  ];
  const FREQS = [
    { name: "Every week", short: "Costs less per visit than monthly" },
    { name: "Every two weeks", short: "" },
    { name: "Every month", short: "" },
    { name: "Just once", short: "" },
  ];
  const REGIONS = [
    { name: "Plymouth to Taunton", key: "key-1.svg", towns: "Bridgewater, Brockton, Carver, Halifax, Kingston, Lakeville, Middleborough, Plymouth, Plympton, Raynham, Taunton" },
    { name: "South Shore", key: "key-2.svg", towns: "Abington, Braintree, Cohasset, Duxbury, Hanover, Hingham, Marshfield, Norwell, Pembroke, Quincy, Rockland, Scituate, Weymouth, Whitman" },
    { name: "South Coast", key: "key-3.svg", towns: "Acushnet, Fairhaven, Freetown, Marion, Mattapoisett, New Bedford, Rochester, Wareham" },
    { name: "Cape Cod", key: "key-4.svg", towns: "Barnstable, Bourne, Buzzards Bay, Falmouth, Sagamore Beach, Sandwich" },
  ];
  const TOWNS = REGIONS.flatMap(r => r.towns.split(", ")).sort();
  const OFFICES = ["Plymouth", "Carver"];
  const POPULAR = ["Plymouth", "Carver", "Kingston", "Duxbury", "Marshfield"];

  /* ---------------- state ---------------- */
  const state = { town: "", service: "", freq: "" };
  const PLACEHOLDER = { town: ["Enter town or ZIP", "Add town"], service: ["Choose a clean", "Choose a clean"], freq: ["Choose frequency", "Choose frequency"] };
  function renderValues() {
    $$("[data-val]").forEach(el => {
      const k = el.dataset.val, v = state[k];
      const inSheet = !!el.closest(".sheet");
      el.textContent = v || PLACEHOLDER[k][inSheet ? 1 : 0];
      el.classList.toggle("is-set", !!v);
    });
    $$('.option-list[data-options="service"] .opt').forEach(o => o.setAttribute("aria-selected", o.dataset.value === state.service));
    $$('.option-list[data-options="freq"] .opt').forEach(o => o.setAttribute("aria-selected", o.dataset.value === state.freq));
  }
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const opt = (value, title, sub) => `<button class="opt" type="button" role="option" data-value="${esc(value)}"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</button>`;

  /* ---------------- static renders ---------------- */
  $$('[data-options="service"]').forEach(l => { l.setAttribute("role", "listbox"); l.innerHTML = SERVICES.map(s => opt(s.name, s.name, s.short)).join(""); });
  $$('[data-options="freq"]').forEach(l => { l.setAttribute("role", "listbox"); l.innerHTML = FREQS.map(f => opt(f.name, f.name, f.short)).join(""); });
  $("[data-service-list]").innerHTML = SERVICES.map(s => `<li class="sv-item"><div class="sv-btn"><span class="sv-t"><b>${esc(s.name)}</b><span>${esc(s.long)}</span></span></div></li>`).join("");
  $("[data-regions]").innerHTML = REGIONS.map((r, i) => `<div class="region"><button class="region-btn" type="button" aria-expanded="false" aria-controls="rl-${i}"><img class="key" src="assets/${r.key}" alt=""><span>${r.name}</span><img class="chev" src="assets/chevron-down.svg" alt=""></button><p class="region-list" id="rl-${i}"><span>${r.towns.split(", ").map(t => `<span class="town-link" data-town="${esc(t)}">${esc(t)}</span>`).join(", ")}</span></p></div>`).join("");
  $$(".region-btn").forEach(b => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", open); b.parentElement.classList.toggle("is-open", open);
  }));

  /* ---------------- town search (shared by desktop + sheet) ---------------- */
  function townResults(q) {
    q = q.trim();
    if (!q) return { list: POPULAR, label: "Popular" };
    if (/^\d+$/.test(q)) return { zip: true };
    const ql = q.toLowerCase();
    const list = TOWNS.filter(t => t.toLowerCase().startsWith(ql)).concat(TOWNS.filter(t => !t.toLowerCase().startsWith(ql) && t.toLowerCase().includes(ql))).slice(0, 5);
    if (!list.length && q.length >= 3) return { out: q };
    return { list };
  }
  function renderTowns(box, q) {
    const r = townResults(q);
    if (r.zip) { box.innerHTML = `<div class="out-of-list"><p>Type your town name. The real site looks up ZIP codes.</p></div>`; return 0; }
    if (r.out) {
      const name = r.out.replace(/^\w/, c => c.toUpperCase());
      box.innerHTML = `<div class="out-of-list"><b>${esc(name)} isn’t on our list</b><p>We clean from Quincy to Barnstable. Ask us about your town.</p><a href="tel:+16174602921">Call or text (617) 460-2921</a></div>`;
      return 0;
    }
    box.innerHTML = r.list.map(t => opt(t, t, OFFICES.includes(t) ? "We have an office here" : "We clean here")).join("");
    box.setAttribute("role", "listbox");
    return r.list.length;
  }
  function setupTownInput(input, box, onPick) {
    let active = -1;
    const mark = () => $$(".opt", box).forEach((o, i) => o.classList.toggle("is-active", i === active));
    input.addEventListener("input", () => { active = renderTowns(box, input.value) ? 0 : -1; mark(); onTypeChange(); });
    input.addEventListener("keydown", e => {
      const opts = $$(".opt", box);
      if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(opts.length - 1, active + 1); mark(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(0, active - 1); mark(); }
      else if (e.key === "Enter" && opts[active]) { e.preventDefault(); onPick(opts[active].dataset.value); }
    });
    box.addEventListener("click", e => { const o = e.target.closest(".opt"); if (o) onPick(o.dataset.value); });
  }
  let onTypeChange = () => {};

  /* ---------------- desktop quote bar ---------------- */
  const bar = $("#quote-bar");
  const segs = { town: $('[data-seg="town"]', bar), service: $('[data-seg="service"]', bar), freq: $('[data-seg="freq"]', bar) };
  const barInput = $("[data-town-input]", segs.town), barResults = $("[data-town-results]", segs.town);
  let openKey = null;
  function openSeg(key) {
    closeSeg();
    openKey = key;
    const seg = segs[key];
    seg.classList.add("is-open");
    $(".seg-btn", seg).setAttribute("aria-expanded", "true");
    $(".dropdown", seg).hidden = false;
    clearHint();
    if (key === "town") {
      $(".seg-btn", seg).hidden = true; $(".seg-input-wrap", seg).hidden = false;
      barInput.value = state.town; renderTowns(barResults, ""); barInput.focus(); barInput.select();
    } else {
      const first = $('.opt[aria-selected="true"]', seg) || $(".opt", seg); first && first.focus({ preventScroll: true });
    }
    fitDropdown();
  }
  /* keep the open dropdown inside the window: cap its height, open upward when there is more room above */
  function fitDropdown() {
    if (!openKey) return;
    const dd = $(".dropdown", segs[openKey]);
    dd.classList.remove("is-up"); dd.style.removeProperty("--dd-max");
    const r = segs[openKey].getBoundingClientRect(), gapPx = 12, edge = 16;
    const below = innerHeight - r.bottom - gapPx - edge, above = r.top - 72 - gapPx - edge;
    const want = dd.scrollHeight;
    const up = below < Math.min(want, 280) && above > below;
    dd.classList.toggle("is-up", up);
    dd.style.setProperty("--dd-max", Math.max(160, Math.min(want, up ? above : below)) + "px");
  }
  addEventListener("resize", fitDropdown);
  addEventListener("scroll", fitDropdown, { passive: true });

  /* "Get a quote" with fields missing opens the first missing one instead of leaving the page */
  let hintTimer;
  function clearHint() { clearTimeout(hintTimer); const h = $(".bar-hint", bar); h && h.remove(); }
  function barCta() {
    const missing = ["town", "service", "freq"].find(k => !state[k]);
    if (!missing) return goQuote();
    const labels = { town: "your town", service: "a service", freq: "how often" };
    openSeg(missing);
    const seg = segs[missing];
    seg.classList.remove("is-missing"); void seg.offsetWidth; seg.classList.add("is-missing");
    const h = document.createElement("p"); h.className = "bar-hint"; h.setAttribute("role", "status");
    h.textContent = "Add " + labels[missing] + " to get your quote.";
    bar.appendChild(h); hintTimer = setTimeout(clearHint, 2600);
  }
  function closeSeg() {
    if (!openKey) return;
    const seg = segs[openKey];
    seg.classList.remove("is-open");
    $(".seg-btn", seg).setAttribute("aria-expanded", "false");
    $(".dropdown", seg).hidden = true;
    if (openKey === "town") { $(".seg-btn", seg).hidden = false; $(".seg-input-wrap", seg).hidden = true; }
    openKey = null;
  }
  function nextAfter(key) {
    const order = ["town", "service", "freq"];
    const nxt = order.slice(order.indexOf(key) + 1).find(k => !state[k]);
    if (nxt) openSeg(nxt);
    else { closeSeg(); const cta = $(".bar-cta"); cta.classList.remove("is-ready"); void cta.offsetWidth; cta.classList.add("is-ready"); cta.focus({ preventScroll: true }); }
  }
  Object.entries(segs).forEach(([key, seg]) => {
    $(".seg-btn", seg).addEventListener("click", () => openKey === key ? closeSeg() : openSeg(key));
    const list = $(".option-list", seg);
    list && list.addEventListener("click", e => { const o = e.target.closest(".opt"); if (!o) return; state[key] = o.dataset.value; renderValues(); nextAfter(key); });
    list && list.addEventListener("keydown", e => {
      const opts = $$(".opt", list), i = opts.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); (opts[i + 1] || opts[0]).focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); (opts[i - 1] || opts.at(-1)).focus(); }
    });
  });
  setupTownInput(barInput, barResults, t => { state.town = t; renderValues(); nextAfter("town"); });
  document.addEventListener("pointerdown", e => { if (openKey && !(e.target.closest && e.target.closest(".quote-bar"))) closeSeg(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { if (openKey) { const k = openKey; closeSeg(); $(".seg-btn", segs[k]).focus(); } else if (sheetOpen) closeSheet(); } });
  $(".bar-cta").addEventListener("click", barCta);
  barInput.addEventListener("input", () => requestAnimationFrame(fitDropdown));

  function startDesktopQuote() {
    const go = () => openSeg(state.town ? (state.service ? (state.freq ? "town" : "freq") : "service") : "town");
    if (scrollY > 40) { scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" }); setTimeout(go, reduced.matches ? 0 : 450); } else go();
  }

  /* ---------------- mobile sheet ---------------- */
  const sheet = $("#sheet");
  const STEPS = ["town", "service", "freq"];
  let step = 0, sheetOpen = false, lastFocus = null;
  const sheetInput = $("[data-town-input]", sheet), sheetResults = $("[data-town-results]", sheet), nextBtn = $(".sheet-next", sheet);
  function renderSheet() {
    $$(".q-step", sheet).forEach((el, i) => el.classList.toggle("is-active", i === step));
    $$(".progress i", sheet).forEach((b, i) => b.classList.toggle("on", i <= step));
    nextBtn.textContent = step === 2 ? "Get a free quote" : "Next";
    nextBtn.disabled = step < 2 && !state[STEPS[step]];
    if (STEPS[step] === "town") { sheetInput.value = state.town; renderTowns(sheetResults, ""); }
  }
  function openSheet(at) {
    step = typeof at === "number" ? at : Math.max(0, STEPS.findIndex(k => !state[k]));
    if (step < 0) step = 0;
    lastFocus = document.activeElement;
    renderSheet();
    sheet.hidden = false; sheetOpen = true;
    document.body.style.overflow = "hidden";
    hideSlide(true);
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add("is-open")));
    setTimeout(() => { if (STEPS[step] === "town") sheetInput.focus({ preventScroll: true }); else $(".sheet-close", sheet).focus(); }, reduced.matches ? 0 : 420);
  }
  function closeSheet() {
    sheetOpen = false;
    sheet.classList.remove("is-open");
    document.body.style.overflow = "";
    setTimeout(() => { sheet.hidden = true; resetSlide(); updateSlideVisibility(); }, reduced.matches ? 0 : 450);
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  function advance() {
    if (step < 2) { step++; renderSheet(); } else { closeSheetThen(goQuote); }
  }
  function closeSheetThen(fn) { sheetOpen = false; sheet.classList.remove("is-open"); document.body.style.overflow = ""; sheet.hidden = true; resetSlide(); fn(); }
  $(".sheet-close", sheet).addEventListener("click", closeSheet);
  nextBtn.addEventListener("click", advance);
  $(".clear-all", sheet).addEventListener("click", () => { state.town = state.service = state.freq = ""; renderValues(); step = 0; renderSheet(); sheetInput.focus(); });
  $$(".q-row", sheet).forEach((r, i) => r.addEventListener("click", () => { step = i; renderSheet(); if (i === 0) sheetInput.focus(); }));
  $$(".option-list", sheet).forEach(list => list.addEventListener("click", e => {
    const o = e.target.closest(".opt"); if (!o) return;
    state[list.dataset.options] = o.dataset.value; renderValues(); renderSheet();
    setTimeout(advance, reduced.matches ? 0 : 220);
  }));
  setupTownInput(sheetInput, sheetResults, t => { state.town = t; renderValues(); renderSheet(); setTimeout(advance, reduced.matches ? 0 : 180); });
  onTypeChange = () => { if (sheetOpen && STEPS[step] === "town") nextBtn.disabled = !state.town; };
  // simple focus trap
  sheet.addEventListener("keydown", e => {
    if (e.key !== "Tab") return;
    const f = $$("button:not([disabled]),input,a[href]", sheet).filter(el => el.offsetParent);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  });

  /* ---------------- entry points ---------------- */
  function startQuote() { isMobile() ? openSheet() : startDesktopQuote(); }
  function fromAnywhere(fn) { if (onQuotePage()) { location.hash = "#/"; setTimeout(fn, 60); } else fn(); }
  $$("[data-open-quote]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); closeMenu(); fromAnywhere(startQuote); }));
  $$("[data-open-sheet]").forEach(b => b.addEventListener("click", () => openSheet()));

  /* ---------------- slide to get a quote ---------------- */
  const slideBar = $("#slide-bar"), track = $("#slide-track"), knob = $(".knob", track);
  const PAD = 4, KNOB = 56;
  let x = PAD, dragging = false, startX = 0, startPX = 0, moved = 0, completing = false, slideAllowed = false;
  const maxX = () => track.clientWidth - KNOB - PAD - 2;
  function setX(v) { x = Math.max(PAD, Math.min(maxX(), v)); track.style.setProperty("--x", x + "px"); track.style.setProperty("--p", ((x - PAD) / (maxX() - PAD)).toFixed(3)); }
  function resetSlide() { completing = false; track.classList.remove("is-done", "is-dragging"); track.classList.add("is-snapping"); setX(PAD); setTimeout(() => track.classList.remove("is-snapping"), 460); }
  function snapTo(v, cb) { track.classList.add("is-snapping"); setX(v); setTimeout(() => { track.classList.remove("is-snapping"); cb && cb(); }, reduced.matches ? 0 : 450); }
  function complete() {
    if (completing) return; completing = true;
    navigator.vibrate && navigator.vibrate(12);
    snapTo(maxX(), () => { track.classList.add("is-done"); setTimeout(playSplash, reduced.matches ? 0 : 220); });
  }
  let pressed = false, startY = 0;
  track.addEventListener("pointerdown", e => {
    if (completing || (e.pointerType === "mouse" && e.button !== 0)) return;
    pressed = true; moved = 0; startX = e.clientX; startY = e.clientY; startPX = x;
    const k = knob.getBoundingClientRect();
    dragging = e.clientX >= k.left - 16 && e.clientX <= k.right + 16;
    if (dragging) { try { track.setPointerCapture(e.pointerId); } catch (_) {} }
  });
  track.addEventListener("pointermove", e => {
    if (!pressed) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    moved = Math.max(moved, Math.hypot(dx, dy));
    if (dragging && moved > 6) { track.classList.add("is-dragging"); setX(startPX + dx); }
  });
  const endDrag = () => {
    pressed = false;
    if (!dragging) return; dragging = false;
    track.classList.remove("is-dragging");
    if (moved <= 6) return; // treated as a tap by the click handler
    if ((x - PAD) / (maxX() - PAD) > 0.82) complete(); else snapTo(PAD);
  };
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", () => { pressed = false; if (!dragging) return; dragging = false; track.classList.remove("is-dragging"); if (!completing) snapTo(PAD); });
  addEventListener("resize", () => { if (!completing && !dragging) setX(PAD); });
  // Tap, Enter or Space: the handle slides on its own (accessibility + people who just tap)
  track.addEventListener("click", e => { if (moved > 6) { moved = 0; return; } complete(); });

  function hideSlide(force) { slideBar.classList.remove("is-shown"); slideBar.setAttribute("aria-hidden", "true"); track.tabIndex = -1; }
  function updateSlideVisibility() {
    const show = slideAllowed && isMobile() && !sheetOpen && !location.hash.startsWith("#/pedido");
    slideBar.classList.toggle("is-shown", show);
    slideBar.setAttribute("aria-hidden", String(!show));
    track.tabIndex = show ? 0 : -1;
  }
  new IntersectionObserver(([en]) => { slideAllowed = !en.isIntersecting && en.boundingClientRect.top < 0; updateSlideVisibility(); }, { threshold: 0 }).observe($("#hero"));
  mqMobile.addEventListener("change", () => { closeSeg(); updateSlideVisibility(); });

  /* ---------------- splash ---------------- */
  const splash = $("#splash");
  function playSplash() {
    if (reduced.matches) { openSheet(0); return; }
    const r = knob.getBoundingClientRect();
    splash.style.setProperty("--cx", (r.left + r.width / 2) + "px");
    splash.style.setProperty("--cy", (r.top + r.height / 2) + "px");
    splash.hidden = false; splash.classList.remove("is-out");
    requestAnimationFrame(() => requestAnimationFrame(() => splash.classList.add("is-in")));
    // ~0.55s reveal + ~2s on screen to read it, then the sheet is already underneath and the splash fades out
    setTimeout(() => {
      sheet.style.transition = "none"; openSheet(0); requestAnimationFrame(() => { sheet.classList.add("is-open"); requestAnimationFrame(() => { sheet.style.transition = ""; }); });
      splash.classList.add("is-out");
      setTimeout(() => { splash.hidden = true; splash.classList.remove("is-in", "is-out"); }, 320);
    }, 2600);
  }

  /* ---------------- mobile menu ---------------- */
  const menuBtn = $(".menu-btn"), menu = $("#mobile-menu");
  function closeMenu() { menuBtn.setAttribute("aria-expanded", "false"); menu.hidden = true; }
  menuBtn.addEventListener("click", () => { const o = menuBtn.getAttribute("aria-expanded") !== "true"; menuBtn.setAttribute("aria-expanded", o); menu.hidden = !o; });
  menu.addEventListener("click", e => { if (e.target.closest("a")) closeMenu(); });
  document.addEventListener("pointerdown", e => { if (!menu.hidden && !(e.target.closest && e.target.closest("#mobile-menu, .menu-btn"))) closeMenu(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { closeMenu(); menuBtn.focus(); } });
  mqMobile.addEventListener("change", closeMenu);

  /* ---------------- in-page links ----------------
     "#/" is home, "#/pedido" the quote page, "#services" etc. are sections of home.
     Section links work from any page and never reset the scroll. */
  const toast = $("#toast"); let toastTimer;
  function showToast(msg) {
    toast.textContent = msg; toast.hidden = false; toast.classList.remove("is-out");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.classList.add("is-out"); setTimeout(() => { toast.hidden = true; }, 250); }, 2400);
  }
  function scrollToId(id) { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" }); }
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href^='#'], [data-proto]");
    if (!a || e.defaultPrevented) return;
    if (a.hasAttribute("data-proto")) { e.preventDefault(); showToast(a.dataset.proto); return; }
    if (a.hasAttribute("data-open-quote")) return;
    const href = a.getAttribute("href");
    if (href === "#/" || href === "#") {
      e.preventDefault(); closeMenu();
      if (onQuotePage()) location.hash = "#/"; else scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
      return;
    }
    if (href.startsWith("#/")) return;
    const id = href.slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault(); closeMenu();
    if (onQuotePage()) { location.hash = "#/"; setTimeout(() => scrollToId(id), 60); } else scrollToId(id);
  });

  /* ---------------- quote page (Jobber embed, simulated) ---------------- */
  const home = $("#home"), quote = $("#quote");
  let jb = 1;
  function goQuote() { closeSeg(); location.hash = "#/pedido"; }
  function onQuotePage() { return location.hash.startsWith("#/pedido"); }
  /* Rule: what was chosen in the search (town, service, how often) arrives filled in.
     The form only asks for what is still missing. */
  let prefilledCity = "";
  function prefillForm() {
    if (state.freq) $$('[name="jb-freq"]', quote).forEach(r => { r.checked = r.value === state.freq; });
    const city = $('[name="city"]', quote);
    if (state.town && (!city.value || city.value === prefilledCity)) { city.value = state.town; prefilledCity = state.town; }
  }
  function renderSummary() {
    prefillForm();
    const t = $(".sum-txt"), has = state.town && state.service;
    $("[data-sum-title]").textContent = has ? state.service : "Your quote";
    $("[data-sum-sub]").textContent = has ? [state.freq, state.town].filter(Boolean).join(", ") : "Add town and service";
    t.classList.toggle("is-empty", !has);
    $("[data-change]").textContent = has ? "Change" : "Add";
  }
  function renderJobber() {
    $$(".jb-step", quote).forEach(s => s.hidden = +s.dataset.jb !== jb);
    $$(".jb-bars i", quote).forEach((b, i) => b.classList.toggle("on", i < Math.min(jb, 4)));
    $("[data-jb-n]").textContent = Math.min(jb, 4);
    $(".jb-progress", quote).hidden = jb === 5;
    $(".jb-back").hidden = jb === 1 || jb === 5;
    $(".jb-next").textContent = jb === 4 ? "Send request" : "Next";
    $(".jb-foot", quote).hidden = jb === 5;
    if (jb === 4) renderReview();
  }
  function val(n) { const el = $(`[name="${n}"]`, quote); return el ? el.value.trim() : ""; }
  function validate() {
    const form = $(`.jb-step[data-jb="${jb}"]`, quote);
    let ok = true;
    $$(".is-invalid", form).forEach(e => e.classList.remove("is-invalid"));
    if (jb === 1 && !$('[name="jb-freq"]:checked', form)) { $(".jb-radios", form).classList.add("is-invalid"); ok = false; }
    $$("input[required]:not([type=radio])", form).forEach(i => {
      const bad = !i.value.trim() || (i.type === "email" && !/^\S+@\S+\.\S+$/.test(i.value)) || (i.type === "tel" && i.value.replace(/\D/g, "").length < 10);
      if (bad) { i.classList.add("is-invalid"); ok = false; }
    });
    if (!ok) { const f = $(".is-invalid input, input.is-invalid", form); f && f.focus(); }
    return ok;
  }
  function renderReview() {
    const f = $('[name="jb-freq"]:checked', quote);
    const rows = [
      ["Contact details", [`${val("first")} ${val("last")}`.trim(), val("email"), val("phone")].filter(Boolean).join("\n")],
      ["Address", [[val("street"), val("unit")].filter(Boolean).join(", "), [[val("city") || state.town, val("state")].filter(Boolean).join(", "), val("zip")].filter(Boolean).join(" ")].filter(Boolean).join("\n")],
      ["Service details", [`${state.service || "Cleaning"}${f ? ", " + f.value.toLowerCase() : ""}.`, val("notes"), [val("beds") && val("beds") + " bedrooms", val("baths") && val("baths") + " bathrooms"].filter(Boolean).join(", "), val("size")].filter(Boolean).join("\n")],
    ];
    $("[data-review]").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || "Not filled in")}</dd></div>`).join("");
  }
  $(".jb-next").addEventListener("click", () => { if (jb >= 5 || (jb < 4 && !validate())) return; jb++; renderJobber(); $("#jobber").scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" }); });
  $$('[name="jb-freq"]', quote).forEach(r => r.addEventListener("change", () => { state.freq = r.value; renderValues(); renderSummary(); }));
  $(".jb-back").addEventListener("click", () => { jb = Math.max(1, jb - 1); renderJobber(); });
  $("[data-change]").addEventListener("click", () => { location.hash = "#/"; setTimeout(startQuote, 60); });
  // phone mask
  const phone = $('[name="phone"]', quote);
  phone.addEventListener("input", () => { const d = phone.value.replace(/\D/g, "").slice(0, 10); phone.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d; });

  function route() {
    const onQuote = onQuotePage();
    const was = home.hidden;
    home.hidden = onQuote; quote.hidden = !onQuote;
    if (onQuote) {
      renderSummary();
      if (jb === 5) { jb = 1; $$("form", quote).forEach(f => f.reset()); }
      // Jobber cannot be prefilled (city, service, frequency): the summary card above carries the choice
      renderJobber(); scrollTo(0, 0);
    } else if (was) scrollTo(0, 0);
    updateSlideVisibility();
  }
  addEventListener("hashchange", route);

  renderValues();
  route();
})();
