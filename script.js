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

// Animated particle-physics background: particles stream in from random directions; some
// interact, producing secondary tracks, photons (wavy lines) and blue Cherenkov light cones.
(() => {
  const canvas = document.getElementById("circuit-bg");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TYPES = {
    nu:    { col: [180, 225, 255], speed: 170, curve: 0,    width: 1.1, dash: true },
    mu:    { col: [75, 227, 138],  speed: 150, curve: 0.12, width: 1.6, cherenkov: true },
    p:     { col: [255, 150, 90],  speed: 110, curve: 0.25, width: 1.8 },
    pi:    { col: [255, 92, 160],  speed: 130, curve: 0.5,  width: 1.3 },
    e:     { col: [70, 170, 255],  speed: 140, curve: 1.6,  width: 1.3, slows: true },
    gamma: { col: [255, 214, 110], speed: 200, curve: 0,    width: 1.2, wavy: true },
  };
  const CHERENKOV = 41 * Math.PI / 180;   // Cherenkov angle in ice/water (cos θ = 1/n, n ≈ 1.33)
  let w, h, dpr, stars, parts = [], flashes = [], spawnT = 0, last = 0;

  function setup() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // faint static starfield, drawn once
    stars = document.createElement("canvas");
    stars.width = canvas.width; stars.height = canvas.height;
    const s = stars.getContext("2d");
    s.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let i = 0; i < (w * h) / 5000; i++) {
      const r = Math.random() * 1.1 + 0.2;
      s.fillStyle = `rgba(200,220,255,${Math.random() * 0.35 + 0.05})`;
      s.beginPath(); s.arc(Math.random() * w, Math.random() * h, r, 0, 7); s.fill();
    }
  }

  function add(type, x, y, angle, opts = {}) {
    const T = TYPES[type];
    const speed = T.speed * (0.75 + Math.random() * 0.5) * (opts.boost || 1);
    parts.push({
      type, T, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      sign: opts.sign || (Math.random() < 0.5 ? -1 : 1), trail: [], age: 0, dead: false, fade: 1,
      // primaries may interact somewhere along their path
      interactIn: opts.primary && Math.random() < 0.6 ? 1.2 + Math.random() * 3.5 : Infinity,
      phase: Math.random() * 6,
    });
  }

  function spawnPrimary() {
    // enter from a random edge, heading roughly across the screen
    const edge = Math.floor(Math.random() * 4), m = 20;
    const x = edge === 0 ? -m : edge === 1 ? w + m : Math.random() * w;
    const y = edge === 2 ? -m : edge === 3 ? h + m : Math.random() * h;
    const toward = Math.atan2(h * (0.25 + Math.random() * 0.5) - y, w * (0.25 + Math.random() * 0.5) - x);
    const r = Math.random();
    add(r < 0.55 ? "nu" : r < 0.8 ? "mu" : "p", x, y, toward + (Math.random() - 0.5) * 0.5, { primary: true });
  }

  function interact(p) {
    const dir = Math.atan2(p.vy, p.vx);
    const cone = () => dir + (Math.random() - 0.5) * 1.4;
    flashes.push({ x: p.x, y: p.y, t: 0, col: p.T.col });
    if (p.type === "nu") {                 // charged-current: outgoing muon + hadronic shower
      add("mu", p.x, p.y, dir + (Math.random() - 0.5) * 0.3, { boost: 1.2 });
      for (let i = 0; i < 2 + Math.random() * 3; i++) add(Math.random() < 0.5 ? "pi" : "gamma", p.x, p.y, cone());
    } else if (p.type === "p") {           // hadronic interaction: pions and photons (π⁰ → γγ)
      for (let i = 0; i < 3 + Math.random() * 3; i++) add(Math.random() < 0.6 ? "pi" : "gamma", p.x, p.y, cone());
    } else if (p.type === "mu") {          // bremsstrahlung photon
      add("gamma", p.x, p.y, cone());
      p.interactIn = Infinity; return;
    } else if (p.type === "gamma") {       // pair production: e⁺e⁻ curving opposite ways
      add("e", p.x, p.y, dir - 0.15, { sign: 1 }); add("e", p.x, p.y, dir + 0.15, { sign: -1 });
    }
    p.dead = true;
  }

  function step(dt) {
    spawnT -= dt;
    if (spawnT <= 0 && parts.length < 60) { spawnPrimary(); spawnT = 0.3 + Math.random() * 0.6; }
    for (const p of parts) {
      if (p.dead) { p.fade -= dt * 0.9; continue; }
      p.age += dt;
      if (p.T.curve) {                     // charged particles bend in a "magnetic field"
        const a = p.T.curve * p.sign * dt, c = Math.cos(a), s = Math.sin(a);
        [p.vx, p.vy] = [p.vx * c - p.vy * s, p.vx * s + p.vy * c];
      }
      if (p.T.slows) { p.vx *= Math.pow(0.55, dt); p.vy *= Math.pow(0.55, dt); }  // electrons spiral in
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.trail.push([p.x, p.y]); if (p.trail.length > 70) p.trail.shift();
      if (p.age > p.interactIn) interact(p);
      else if (p.type === "gamma" && p.age > 0.6 && Math.random() < dt * 0.6) interact(p);
      const speed = Math.hypot(p.vx, p.vy);
      if (p.x < -80 || p.x > w + 80 || p.y < -80 || p.y > h + 80 || speed < 12) p.dead = true;
    }
    parts = parts.filter(p => p.fade > 0);
    for (const f of flashes) f.t += dt;
    flashes = flashes.filter(f => f.t < 1.4);
  }

  function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

  function drawTrack(p) {
    const n = p.trail.length; if (n < 2) return;
    const [r, g, b] = p.T.col;
    ctx.lineWidth = p.T.width; ctx.setLineDash(p.T.dash ? [2, 6] : []);
    for (let i = 1; i < n; i++) {
      let [x0, y0] = p.trail[i - 1], [x1, y1] = p.trail[i];
      if (p.T.wavy) {                       // photons: draw as a wiggle across the path
        const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, k = Math.sin(p.phase + i * 0.9) * 3;
        x1 += -dy / L * k; y1 += dx / L * k;
        const k0 = Math.sin(p.phase + (i - 1) * 0.9) * 3; x0 += -dy / L * k0; y0 += dx / L * k0;
      }
      ctx.strokeStyle = `rgba(${r},${g},${b},${(i / n) * 0.75 * p.fade})`;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (!p.dead) {                          // glowing head
      const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9);
      grd.addColorStop(0, rgba(p.T.col, 0.9)); grd.addColorStop(1, rgba(p.T.col, 0));
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.fill();
    }
  }

  function drawCherenkov(p) {
    // blue light cone trailing a fast charged particle at the Cherenkov angle
    if (p.dead || !p.T.cherenkov || Math.hypot(p.vx, p.vy) < 120) return;
    const back = Math.atan2(-p.vy, -p.vx), len = 70;
    const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, len);
    grd.addColorStop(0, "rgba(90,170,255,0.35)"); grd.addColorStop(1, "rgba(90,170,255,0)");
    ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, len, back - CHERENKOV, back + CHERENKOV); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(120,190,255,0.35)"; ctx.lineWidth = 1;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(back + s * CHERENKOV) * len, p.y + Math.sin(back + s * CHERENKOV) * len); ctx.stroke();
    }
  }

  function drawFlash(f) {
    const a = 1 - f.t / 1.4, R = 6 + f.t * 70;
    const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 26);
    grd.addColorStop(0, `rgba(255,255,255,${0.9 * a})`); grd.addColorStop(0.3, rgba(f.col, 0.5 * a)); grd.addColorStop(1, rgba(f.col, 0));
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(f.x, f.y, 26, 0, 7); ctx.fill();
    ctx.strokeStyle = rgba(f.col, 0.45 * a); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(stars, 0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    parts.forEach(drawCherenkov);
    parts.forEach(drawTrack);
    flashes.forEach(drawFlash);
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
  if (reduceMotion) {                       // still frame: pre-run the simulation, then draw once
    for (let i = 0; i < 400; i++) step(1 / 60);
    draw();
  } else requestAnimationFrame(frame);
})();
