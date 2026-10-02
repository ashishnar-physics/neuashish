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

// Animated circuit-board background: faint traces with glowing signal pulses.
(() => {
  const canvas = document.getElementById("circuit-bg");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GRID = 28;
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let traces = [], pulses = [], board, w, h, dpr;

  function buildTrace() {
    let x = Math.floor(Math.random() * (w / GRID)) * GRID;
    let y = Math.floor(Math.random() * (h / GRID)) * GRID;
    let d = Math.floor(Math.random() * 4);
    const pts = [[x, y]];
    const segs = 3 + Math.floor(Math.random() * 6);
    for (let i = 0; i < segs; i++) {
      const len = (2 + Math.floor(Math.random() * 6)) * GRID;
      const [dx, dy] = DIRS[d];
      x += dx * len; y += dy * len;
      pts.push([x, y]);
      // turn by 45 or 90 degrees, like PCB routing
      d = (d + (Math.random() < 0.5 ? 4 : 1) + (Math.random() < 0.5 ? 0 : 2)) % 8;
    }
    let length = 0;
    for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, length };
  }

  function pointAt(t, dist) {
    for (let i = 1; i < t.pts.length; i++) {
      const [x0, y0] = t.pts[i - 1], [x1, y1] = t.pts[i];
      const seg = Math.hypot(x1 - x0, y1 - y0);
      if (dist <= seg) return [x0 + (x1 - x0) * dist / seg, y0 + (y1 - y0) * dist / seg];
      dist -= seg;
    }
    return t.pts[t.pts.length - 1];
  }

  function setup() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round((w * h) / 22000);
    traces = Array.from({ length: count }, buildTrace);
    // Draw the static board once into an offscreen canvas.
    board = document.createElement("canvas");
    board.width = canvas.width; board.height = canvas.height;
    const b = board.getContext("2d");
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.strokeStyle = "rgba(0,229,255,0.09)"; b.lineWidth = 1.2;
    b.fillStyle = "rgba(0,229,255,0.22)";
    traces.forEach(t => {
      b.beginPath(); b.moveTo(...t.pts[0]);
      t.pts.slice(1).forEach(p => b.lineTo(...p));
      b.stroke();
      [t.pts[0], t.pts[t.pts.length - 1]].forEach(([px, py]) => { b.beginPath(); b.arc(px, py, 2.4, 0, 7); b.fill(); });
    });
    pulses = traces.filter(() => Math.random() < 0.45).map(t => ({
      t, dist: Math.random() * t.length, speed: 0.6 + Math.random() * 1.4,
      hue: Math.random() < 0.75 ? "0,229,255" : "139,92,246",
    }));
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(board, 0, 0, w, h);
    pulses.forEach(p => {
      p.dist += p.speed;
      if (p.dist > p.t.length) p.dist = 0;
      for (let k = 0; k < 6; k++) {
        const [x, y] = pointAt(p.t, Math.max(0, p.dist - k * 5));
        ctx.fillStyle = `rgba(${p.hue},${0.85 - k * 0.14})`;
        ctx.beginPath(); ctx.arc(x, y, 2.2 - k * 0.25, 0, 7); ctx.fill();
      }
    });
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { setup(); if (reduceMotion) frame(); }, 200);
  });
  setup();
  frame();
})();
