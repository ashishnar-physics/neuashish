// Recommended content: cards from items.json with search, topic and format filters.
// Item fields: title, url, format (Paper/Video/Article/Talk…), source, date (YYYY or YYYY-MM),
// authors, topics [..], why, youtube (optional video id, shows a thumbnail).
(() => {
  const base = document.currentScript.src.replace(/recommended\.js.*$/, "");
  const grid = document.getElementById("rec-grid");
  if (!grid) return;
  const q = document.getElementById("rec-q"), topicSel = document.getElementById("rec-topic"),
        formatSel = document.getElementById("rec-format"), count = document.getElementById("rec-count");
  const fmtDate = d => {
    if (!d) return "";
    const [y, m] = d.split("-");
    return m ? new Date(+y, +m - 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : y;
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let items = [];

  function card(it) {
    const a = el("a", "rec-card"); a.href = it.url; a.target = "_blank"; a.rel = "noopener";
    if (it.youtube) {
      const img = el("img", "rec-thumb"); img.loading = "lazy"; img.alt = "";
      img.src = `https://img.youtube.com/vi/${encodeURIComponent(it.youtube)}/hqdefault.jpg`;
      a.append(img);
    }
    const body = el("div", "rec-body");
    const meta = el("div", "rec-meta");
    meta.append(el("span", "rec-badge", it.format || "Link"), el("span", "", it.source || ""));
    body.append(meta);
    if (it.date) body.append(el("div", "rec-date", fmtDate(it.date)));
    body.append(el("h3", "rec-card-title", it.title));
    if (it.authors) body.append(el("div", "rec-authors", "by " + it.authors));
    if (it.why) { body.append(el("div", "rec-why-label", "Why I recommend it")); body.append(el("p", "rec-why", it.why)); }
    a.append(body);
    return a;
  }

  function render() {
    const text = q.value.trim().toLowerCase(), t = topicSel.value, f = formatSel.value;
    const shown = items.filter(it =>
      (!t || (it.topics || []).includes(t)) && (!f || it.format === f) &&
      (!text || [it.title, it.authors, it.source, it.why, ...(it.topics || [])].join(" ").toLowerCase().includes(text)));
    grid.innerHTML = "";
    shown.forEach(it => grid.append(card(it)));
    if (!shown.length) grid.append(el("p", "blog-empty", items.length ? "Nothing matches your search." : "Recommendations coming soon."));
    count.textContent = `${shown.length} item${shown.length === 1 ? "" : "s"}`;
  }

  fetch(base + "items.json").then(r => r.json()).then(data => {
    items = data.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const opts = (sel, vals) => [...new Set(vals)].sort().forEach(v => sel.append(new Option(v, v)));
    opts(topicSel, items.flatMap(it => it.topics || []));
    opts(formatSel, items.map(it => it.format).filter(Boolean));
    [q, topicSel, formatSel].forEach(c => c.addEventListener("input", render));
    render();
  }).catch(() => { items = []; render(); });
})();
