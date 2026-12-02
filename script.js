const toggle = document.querySelector(".menu-toggle");
const links = document.querySelector(".nav-links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
document.getElementById("year").textContent = new Date().getFullYear();

const pubList = document.getElementById("pub-list");
const pubMore = document.getElementById("pub-more");
const SHOWN = 5;
const link = (href, text) => {
  const a = document.createElement("a");
  a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text;
  return a;
};
if (pubList) fetch("publications.json")
  .then(r => r.json())
  .then(pubs => {
    if (!pubs.length) { pubList.remove(); return; }
    pubs.forEach((p, i) => {
      const li = document.createElement("li");
      if (i >= SHOWN) li.hidden = true;
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = [p.authors, p.venue, p.year].filter(Boolean).join(" · ") +
        (p.citations ? ` · cited by ${p.citations}` : "");
      const extra = document.createElement("div");
      extra.className = "meta";
      if (p.arxiv) extra.append(link(p.arxiv, "arXiv"), " ");
      if (p.doi) extra.append(link(p.doi, "DOI"));
      li.append(link(p.url, p.title), meta, extra);
      pubList.append(li);
    });
    if (pubs.length > SHOWN) {
      pubMore.hidden = false;
      pubMore.textContent = `Show all ${pubs.length} publications`;
      pubMore.addEventListener("click", () => {
        pubList.querySelectorAll("li[hidden]").forEach(li => (li.hidden = false));
        pubMore.remove();
      });
    }
  })
  .catch(() => pubList.remove());

// Animated neutrino-telescope background, in the style of an IceCube event display.
// The medium is ice with no magnetic field, so every track is straight. Neutrinos are invisible
// until they interact. Charged particles faster than light in ice (n ≈ 1.33) emit Cherenkov light:
// photons leave at θc = arccos(1/n) ≈ 41° to the track, so the light front trails the particle
// as a cone at 90° − 41° = 49°. Detector modules (DOMs) on vertical strings light up when that
// light reaches them, coloured by arrival time (red = early → blue = late), sized by brightness.
(() => {
  const canvas = document.getElementById("circuit-bg");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N_ICE = 1.33;
  const THETA_C = Math.acos(1 / N_ICE);          // ≈ 41.2° photon emission angle
  const FRONT = Math.PI / 2 - THETA_C;           // ≈ 48.8° half-angle of the light front
  const C_ICE = 230;                             // light speed in ice, px/s (sets the animation pace)
  const V_MU = C_ICE * N_ICE * 0.99;             // relativistic muon: faster than light in ice
  const STRING_GAP = 92, DOM_GAP = 30, HIT_FADE = 2.6;
  let w, h, dpr, doms = [], events = [], spawnT = 0.3, last = 0, clock = 0;

  function setup() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    doms = [];
    const x0 = ((w % STRING_GAP) + STRING_GAP) / 2;
    for (let x = x0, k = 0; x < w; x += STRING_GAP, k++)
      for (let y = 18 + (k % 2) * DOM_GAP / 2; y < h; y += DOM_GAP)
        doms.push({ x, y, hitAt: -1e9, q: 0 });
  }

  // ---- events ----
  const randDir = () => Math.random() * Math.PI * 2;
  const inside = (m = 0.15) => [w * (m + Math.random() * (1 - 2 * m)), h * (m + Math.random() * (1 - 2 * m))];

  function track(x, y, ang, len, t0, opts = {}) {
    return { kind: "track", x0: x, y0: y, dx: Math.cos(ang), dy: Math.sin(ang), len, t0,
             col: opts.col || [120, 200, 255], v: opts.v || V_MU, losses: [] };
  }
  function cascade(x, y, ang, t0, energy) {
    return { kind: "cascade", x, y, dx: Math.cos(ang), dy: Math.sin(ang), t0, energy, rMax: 90 + energy * 90 };
  }

  function spawn() {
    const r = Math.random(), t = clock, parts = [];
    if (r < 0.4) {
      // atmospheric muon: enters from above (down-going), straight through the detector
      const ang = Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const x = Math.random() * w - Math.cos(ang) * 60, y = -40;
      parts.push(track(x, y, ang, Math.hypot(w, h) * 1.3, t));
    } else if (r < 0.7) {
      // ν_μ charged current, starting inside: hadronic cascade at the vertex + outgoing muon
      const [x, y] = inside(), ang = randDir();
      parts.push(cascade(x, y, ang, t, 0.5 + Math.random() * 0.5));
      parts.push(track(x, y, ang + (Math.random() - 0.5) * 0.3, 500 + Math.random() * 700, t));
    } else if (r < 0.95) {
      // ν_e charged current or neutral current: a single, nearly spherical cascade
      const [x, y] = inside();
      parts.push(cascade(x, y, randDir(), t, 0.7 + Math.random() * 0.8));
    } else {
      // ν_τ "double bang": cascade, short τ track, second cascade when the τ decays
      const [x, y] = inside(0.25), ang = randDir(), L = 110 + Math.random() * 90;
      parts.push(cascade(x, y, ang, t, 0.6));
      parts.push(track(x, y, ang, L, t, { col: [255, 160, 220] }));
      parts.push(cascade(x + Math.cos(ang) * L, y + Math.sin(ang) * L, ang, t + L / V_MU, 0.8));
    }
    // duration of the event's light, used to spread the time colours from red to blue
    const span = Math.max(...parts.map(p => p.kind === "track"
      ? Math.min(p.len, Math.hypot(w, h)) / p.v : (p.t0 - t) + p.rMax / C_ICE));
    events.push({ parts, born: t, span: Math.max(0.6, span) });
  }

  function lightDOMs(px, py, radius, q, ev) {
    for (const d of doms) {
      const dist = Math.hypot(d.x - px, d.y - py);
      if (dist < radius && clock - d.hitAt > HIT_FADE) {
        d.hitAt = clock; d.q = q * (1 - dist / radius);
        d.f = (clock - ev.born) / ev.span;     // arrival time within this event, 0 → 1
      }
    }
  }

  function step(dt) {
    clock += dt;
    spawnT -= dt;
    if (spawnT <= 0 && events.length < 7) { spawn(); spawnT = 0.7 + Math.random() * 1.4; }
    for (const ev of events) {
      for (const p of ev.parts) {
        const age = clock - p.t0;
        if (age < 0) continue;
        if (p.kind === "track") {
          const s = Math.min(p.len, age * p.v);
          p.s = s; p.done = s >= p.len;
          const hx = p.x0 + p.dx * s, hy = p.y0 + p.dy * s;
          if (!p.done) {
            lightDOMs(hx, hy, 70, 0.8, ev);
            // occasional stochastic energy loss (bremsstrahlung / pair production) → small cascade
            if (Math.random() < dt * 0.5) p.losses.push({ x: hx, y: hy, t: clock });
          }
        } else {
          const r = Math.min(p.rMax, age * C_ICE);
          p.r = r; p.done = age * C_ICE > p.rMax + 40;
          if (!p.done) lightDOMs(p.x + p.dx * r * 0.35, p.y + p.dy * r * 0.35, r * 0.9, p.energy, ev);
        }
      }
      ev.over = ev.parts.every(p => p.done) && clock - ev.born > 1;
    }
    events = events.filter(ev => !(ev.over && clock - ev.born > 8));
  }

  // red (early) → yellow → green → blue (late), as in IceCube event displays
  function timeColour(f) {
    const hue = Math.max(0, Math.min(1, f)) * 230;
    return `hsl(${hue},95%,60%)`;
  }

  function drawTrack(p) {
    if (p.s == null) return;
    const hx = p.x0 + p.dx * p.s, hy = p.y0 + p.dy * p.s, [r, g, b] = p.col;
    const tail = Math.max(0, p.s - 420), tx = p.x0 + p.dx * tail, ty = p.y0 + p.dy * tail;
    const grd = ctx.createLinearGradient(tx, ty, hx, hy);
    grd.addColorStop(0, `rgba(${r},${g},${b},0)`); grd.addColorStop(1, `rgba(${r},${g},${b},0.75)`);
    ctx.strokeStyle = grd; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    for (const l of p.losses) {
      const a = Math.max(0, 1 - (clock - l.t) / 1.5);
      if (a <= 0) continue;
      const g2 = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 16);
      g2.addColorStop(0, `rgba(160,210,255,${0.5 * a})`); g2.addColorStop(1, "rgba(160,210,255,0)");
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(l.x, l.y, 16, 0, 7); ctx.fill();
    }
    if (p.done) return;
    // Cherenkov light front: cone with its apex on the particle, half-angle ≈ 49° to the track
    const back = Math.atan2(-p.dy, -p.dx), len = 85;
    const cg = ctx.createRadialGradient(hx, hy, 0, hx, hy, len);
    cg.addColorStop(0, "rgba(80,160,255,0.32)"); cg.addColorStop(1, "rgba(80,160,255,0)");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(hx, hy);
    ctx.arc(hx, hy, len, back - FRONT, back + FRONT); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(130,190,255,0.4)"; ctx.lineWidth = 1;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(back + s * FRONT) * len, hy + Math.sin(back + s * FRONT) * len); ctx.stroke();
    }
    const head = ctx.createRadialGradient(hx, hy, 0, hx, hy, 8);
    head.addColorStop(0, `rgba(${r},${g},${b},0.95)`); head.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = head; ctx.beginPath(); ctx.arc(hx, hy, 8, 0, 7); ctx.fill();
  }

  function drawCascade(p) {
    if (p.r == null) return;
    const age = clock - p.t0, a = Math.max(0, 1 - age * C_ICE / (p.rMax + 40));
    // vertex flash
    const fl = Math.max(0, 1 - age * 2.2);
    if (fl > 0) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 30);
      g.addColorStop(0, `rgba(255,255,255,${0.9 * fl})`); g.addColorStop(0.35, `rgba(120,190,255,${0.5 * fl})`); g.addColorStop(1, "rgba(120,190,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, 7); ctx.fill();
    }
    if (a <= 0) return;
    // expanding Cherenkov light from the shower: nearly spherical, slightly forward-shifted
    const cx = p.x + p.dx * p.r * 0.35, cy = p.y + p.dy * p.r * 0.35;
    const g = ctx.createRadialGradient(cx, cy, p.r * 0.6, cx, cy, p.r);
    g.addColorStop(0, "rgba(80,160,255,0)"); g.addColorStop(1, `rgba(80,160,255,${0.16 * a})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, p.r, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(140,200,255,${0.35 * a})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, p.r, 0, 7); ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    // strings and idle DOMs
    ctx.fillStyle = "rgba(150,180,230,0.13)";
    for (const d of doms) { ctx.beginPath(); ctx.arc(d.x, d.y, 1.3, 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = "lighter";
    for (const ev of events) for (const p of ev.parts) (p.kind === "track" ? drawTrack : drawCascade)(p);
    // hit DOMs, coloured by arrival time within their event, sized by charge
    for (const d of doms) {
      const age = clock - d.hitAt;
      if (age > HIT_FADE) continue;
      const a = 1 - age / HIT_FADE, R = 2 + d.q * 6;
      const col = timeColour(d.f);
      ctx.globalAlpha = 0.85 * a; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(d.x, d.y, R, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.25 * a; ctx.beginPath(); ctx.arc(d.x, d.y, R * 2.4, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    step(dt); draw();
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { setup(); if (reduceMotion) draw(); }, 200);
  });
  setup();
  if (reduceMotion) { for (let i = 0; i < 300; i++) step(1 / 60); draw(); }
  else requestAnimationFrame(frame);
})();

// Immersive touches: cover parallax and scroll-reveal of section content.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  const hero = document.querySelector(".hero");
  if (hero && window.matchMedia("(hover: hover)").matches) {
    hero.addEventListener("mousemove", e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5) * -24 + "px");
      hero.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5) * -16 + "px");
    });
    hero.addEventListener("mouseleave", () => { hero.style.setProperty("--px", "0px"); hero.style.setProperty("--py", "0px"); });
  }
  if (!("IntersectionObserver" in window)) return;
  const targets = document.querySelectorAll(
    "main > section > h2, main > section > p, main > section > figure, .about-text > p, .cards > *, .timeline > li, .tags, .profile-links, .contact > li, .masonry-preview, .blog-list, .pubs, .pub-disclaimer");
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  targets.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.matches(el.tagName.toLowerCase() + (el.className ? "" : "")));
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 0.08 + "s");
    el.classList.add("reveal");
    io.observe(el);
  });
})();

// Title-only cards: centre each title vertically in its card until hovered.
(() => {
  const cards = document.querySelectorAll(".reveal-card");
  if (!cards.length || !window.matchMedia("(hover: hover)").matches) return;
  const place = () => cards.forEach(c => {
    const h = c.querySelector("h3"), cs = getComputedStyle(c);
    c.style.setProperty("--title-h", h.offsetHeight + "px");   // space the details below a title of any length
    const inner2 = c.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    c.style.setProperty("--center", Math.max(0, (inner2 - h.offsetHeight) / 2) + "px");
  });
  place();
  window.addEventListener("resize", place);
  if (document.fonts) document.fonts.ready.then(place);
})();

// Home page: when status/status.json is "active", show a banner linking to the Status page.
(() => {
  const hero = document.querySelector("header.hero");
  if (!hero) return;
  fetch("status/status.json", { cache: "no-cache" }).then(r => r.json()).then(st => {
    if (!st.active) return;
    const a = document.createElement("a");
    a.className = "status-banner"; a.href = "status/";
    a.textContent = st.banner || "📍 See where to find me this week";
    hero.prepend(a);
  }).catch(() => {});
})();
