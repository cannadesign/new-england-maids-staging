/* Home draft 3. Plain JS. The quote form itself is Jobber's, in quote.html. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  /* Quote button: the arrow starts on the left. A click slides it across, then the quote page opens. It can be dragged too. */
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $$(".slide").forEach(a => {
    const k = a.querySelector(".ar"), end = () => a.clientWidth - k.offsetWidth - 16;
    const bar = !!a.closest(".bar");
    let x0 = null, y0 = 0, x = 0, far = 0, dragged = false, own = false;
    const at = v => { x = v; a.style.setProperty("--x-k", v + "px"); a.style.setProperty("--p-k", v / end()); };
    const leave = () => { if (a.classList.contains("go")) return; a.classList.add("go"); at(end()); setTimeout(() => location.assign(a.href), still ? 0 : 460); };
    a.addEventListener("click", e => {
      if (dragged) { dragged = false; return e.preventDefault(); }
      if (still || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); leave();
    });
    const hold = (cx, cy) => { x0 = cx; y0 = cy; far = 0; dragged = false; a.classList.add("held"); };
    const drag = (cx, cy) => {
      far = Math.max(far, Math.hypot(cx - x0, cy - y0));
      const d = Math.max(0, Math.min(end(), cx - x0));
      if (d > 4) { dragged = true; a.classList.add("drag"); }
      if (dragged) at(d);
    };
    const drop = () => {
      if (x0 === null) return;
      x0 = null; a.classList.remove("drag"); setTimeout(() => { if (x0 === null) a.classList.remove("held"); }, 600);
      if (dragged) { x > end() * .45 ? leave() : at(0); setTimeout(() => { dragged = false; }, 50); }
    };
    /* Mouse and pen: the arrow is dragged */
    k.addEventListener("pointerdown", e => { if (e.button || e.pointerType === "touch") return; hold(e.clientX, e.clientY); k.setPointerCapture(e.pointerId); });
    k.addEventListener("pointermove", e => { if (x0 !== null && e.pointerType !== "touch") drag(e.clientX, e.clientY); });
    ["pointerup", "pointercancel"].forEach(t => k.addEventListener(t, e => { if (e.pointerType !== "touch") drop(); }));
    /* Finger: the whole button is dragged. A finger is never straight, so the gesture must not turn into a page scroll:
       "own" keeps it here, on the fixed phone bar and on every arrow. Text of a button inside the page still lets the page scroll. */
    a.addEventListener("touchstart", e => { if (e.touches.length > 1) return; own = bar || k.contains(e.target); hold(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    a.addEventListener("touchmove", e => {
      if (x0 === null) return;
      if ((own || dragged) && e.cancelable) e.preventDefault();
      drag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    a.addEventListener("touchend", e => {
      /* a tap on the bar counts even while the page is still gliding, when the browser gives no click */
      const tap = bar && x0 !== null && !dragged && far < 10;
      if (tap && e.cancelable) e.preventDefault();
      drop(); if (tap) leave();
    });
    a.addEventListener("touchcancel", drop);
    /* coming back with the browser's back button: arrow on the left again */
    addEventListener("pageshow", () => { a.classList.remove("go", "held"); at(0); });
  });

  const b = $(".burger"), menu = $("#menu");
  const setMenu = o => { menu.hidden = !o; b.setAttribute("aria-expanded", o); };
  b.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", e => e.target.closest("a") && setMenu(false));
  addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); b.focus(); } });

  /* Phone: tabs of the visit and of the services */
  const pick = (box, bs, key, i) => { box.dataset[key] = i + 1; bs.forEach((o, n) => o.setAttribute("aria-pressed", n === i)); };
  const tabs = (box, bs, key) => bs.forEach((t, i) => t.addEventListener("click", () => pick(box, bs, key, i)));

  /* The visit plays by itself on the plan, 1, 2, 3 and again, only while the plan is on screen.
     Wide screens show the walk alone, with shorter rests: no numbers, the three steps stay readable beside it. On the phone:
     Each step: the dot walks, arrives with one soft ring, and rests so the text can be read. The number fills as time passes.
     A tap on a number goes there and rests longer, then it goes on. Reduced motion: nothing plays, a tap just changes the step. */
  const plan = $(".plan"), trail = $(".trail"), here = $(".here"), ring = $(".ring"), walks = $(".walks"), nums = $$(".tabs button"), len = trail.getTotalLength();
  const near = (x, y) => { let b = 0, d = 1e9; for (let l = 0; l <= len; l += 2) { const p = trail.getPointAtLength(l), q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; b = l; } } return b; };
  const stops = [near(250, 340), near(444, 236), near(410, 450)], OUT = 450;
  const wide = matchMedia("(min-width: 900px)"), rest = n => (wide.matches ? [900, 900, 2400] : [2600, 2200, 3200])[n];
  let at = 0, cur = 0, from = 0, t = 0, ms = 0, hold = 0, out = 0, raf = 0, last = null;
  const place = l => { at = l; const p = trail.getPointAtLength(l), m = `translate(${p.x} ${p.y})`; here.setAttribute("transform", m); ring.setAttribute("transform", m); trail.style.strokeDasharray = `${l} ${len}`; };
  const go = (n, stay) => {
    cur = n; from = at; t = 0; hold = stay; ms = Math.max(700, Math.abs(stops[n] - at) * 4.2);
    pick($(".bento"), nums, "step", n); nums.forEach(b => b.style.setProperty("--p", 0)); ring.style.opacity = 0;
  };
  const tick = now => {
    raf = requestAnimationFrame(tick);
    const dt = last === null ? 0 : Math.min(50, now - last); last = now;
    if (out) { /* from 3 back to the door: fade, then start again */
      out = Math.max(0, out - dt); if (out) return;
      place(0); walks.classList.remove("away"); go(0, rest(0)); return;
    }
    t += dt;
    if (t < ms || at !== stops[cur]) { const k = Math.min(1, t / ms); place(k < 1 ? from + (stops[cur] - from) * (1 - Math.cos(Math.PI * k)) / 2 : stops[cur]); }
    const r = (t - ms) / 900;
    ring.style.opacity = r > 0 && r < 1 ? .35 * (1 - r) : 0; if (r > 0 && r < 1) ring.setAttribute("r", (16 + 40 * (1 - (1 - r) ** 3)) * (wide.matches ? .65 : 1));
    nums[cur].style.setProperty("--p", Math.min(1, t / (ms + hold)));
    if (t < ms + hold) return;
    if (cur < 2) go(cur + 1, rest(cur + 1)); else { out = OUT; walks.classList.add("away"); }
  };
  place(still ? stops[0] : 0); go(0, rest(0));
  nums.forEach((b, n) => b.addEventListener("click", () => {
    if (out) { out = 0; walks.classList.remove("away"); }
    go(n, 6000); if (still) place(stops[n]);
  }));
  if (!still) new IntersectionObserver(es => {
    cancelAnimationFrame(raf); last = null;
    if (es[es.length - 1].intersectionRatio >= .5) raf = requestAnimationFrame(tick);
  }, { threshold: [0, .5] }).observe(plan);

  tabs($(".sv"), $$(".groups button"), "g");
  /* Phone: every question starts closed */
  if (matchMedia("(max-width: 899px)").matches) $$(".faq details").forEach(d => { d.open = false; });
  /* The answer slides open and shut. Click again halfway and it turns back from where it is. */
  $$(".faq details").forEach(d => {
    const w = document.createElement("div"); w.className = "ans"; w.append(d.querySelector("p")); d.append(w);
    if (still || !w.animate) return;
    let an = null;
    d.querySelector("summary").addEventListener("click", e => {
      e.preventDefault();
      const from = d.open ? w.offsetHeight : 0, open = !d.open || d.classList.contains("shut");
      if (an) an.cancel();
      d.classList.toggle("shut", !open); if (open) d.open = true;
      const to = open ? w.scrollHeight : 0;
      an = w.animate([{ height: from + "px", opacity: from ? 1 : 0 }, { height: to + "px", opacity: open ? 1 : 0 }], { duration: open ? 320 : 240, easing: "cubic-bezier(.22,1,.36,1)" });
      an.onfinish = () => { an = null; if (!open) { d.open = false; d.classList.remove("shut"); } };
    });
  });

  /* Phone: before and after. Tap to switch, or drag the handle. Stops are the ones drawn in Figma. */
  const duo = $(".duo"), cmp = $(".cmp"), kn = $(".cmp button"), lo = 12.6, hi = 87.4;
  let c = 50, sx = null, moved = false;
  const put = (v, ease) => { c = Math.max(lo, Math.min(hi, v)); duo.classList.toggle("ease", !!ease); duo.style.setProperty("--c", c); kn.setAttribute("aria-valuenow", Math.round(c)); };
  cmp.addEventListener("click", () => { if (moved) { moved = false; return; } put(c > lo + 1 ? lo : hi, true); });
  kn.addEventListener("pointerdown", e => { if (e.button) return; sx = e.clientX - c / 100 * cmp.clientWidth; moved = false; kn.setPointerCapture(e.pointerId); });
  kn.addEventListener("pointermove", e => { if (sx === null) return; const v = (e.clientX - sx) / cmp.clientWidth * 100; if (Math.abs(v - c) > 1 || moved) { moved = true; put(v); } });
  ["pointerup", "pointercancel"].forEach(t => kn.addEventListener(t, () => { sx = null; setTimeout(() => { moved = false; }, 50); }));
  kn.addEventListener("keydown", e => { const d = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (d) { e.preventDefault(); put(c + d, true); } });


  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js");
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
    $$("[data-r]").forEach(el => { const sib = [...el.parentElement.children].filter(c => c.hasAttribute("data-r")); el.style.setProperty("--d", Math.min(sib.indexOf(el), 4) * .07 + "s"); io.observe(el); });

    /* what keeps moving only moves while it is on screen */
    const seen = (el, f, o) => el && new IntersectionObserver(es => f(es[es.length - 1].isIntersecting), o).observe(el);
    $$(".slide").forEach(a => seen(a, v => a.classList.toggle("live", v), { threshold: .9 }));

    /* the five stars light up from left to right, once */
    const score = $(".score"), stars = score && score.querySelector("span");
    if (stars) { [...stars.children].forEach((s, i) => s.style.setProperty("--n", i)); seen(stars, v => v && score.classList.add("lit"), { rootMargin: "0px 0px -25% 0px" }); }

    /* chrome card: hold the colors still on the screen while the card scrolls over them */
    const card = $(".vivid"), glow = card && card.querySelector(".holo i");
    if (glow) {
      let on = false, wait = false;
      const paint = () => { wait = false; glow.style.transform = `translate3d(0,${(-card.getBoundingClientRect().top).toFixed(1)}px,0)`; };
      const ask = () => { if (on && !wait) { wait = true; requestAnimationFrame(paint); } };
      addEventListener("scroll", ask, { passive: true, capture: true }); addEventListener("resize", ask);
      seen(card, v => { on = v; ask(); }, { rootMargin: "20% 0px" });
    }
  }
})();

/* The header sits on the hero tint, and turns white once the page moves. A state, not a scroll effect. */
(() => {
  const m = document.createElement("div");
  m.style.cssText = "position:absolute;top:0;height:8px;width:1px";
  document.body.prepend(m);
  new IntersectionObserver(([e]) => document.querySelector(".top").classList.toggle("on", !e.isIntersecting)).observe(m);
})();
