// Status page: renders status.json (headline, event, links with QR codes, featured work).
(() => {
  const base = document.currentScript.src.replace(/status\.js.*$/, "");
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const abs = u => new URL(u, base).href;   // relative paths in status.json are relative to /status/

  fetch(base + "status.json", { cache: "no-cache" }).then(r => r.json()).then(st => {
    if (st.headline) { $("st-headline").textContent = st.headline; document.title = st.headline + " | Ashish Narayan"; }
    if (st.message) $("st-message").textContent = st.message;
    $("st-eyebrow").textContent = st.active ? "Status · live now" : "Status";

    const ev = st.event;
    if (ev && ev.name) {
      const box = $("st-event"); box.hidden = false;
      const name = ev.url ? Object.assign(el("a", "st-event-name", ev.name), { href: ev.url, target: "_blank", rel: "noopener" }) : el("span", "st-event-name", ev.name);
      box.append(name);
      const meta = [ev.place, ev.dates].filter(Boolean).join(" · ");
      if (meta) box.append(el("div", "st-event-meta", meta));
      if (ev.where) box.append(el("div", "st-event-where", "📍 " + ev.where));
    }

    const links = st.links || [];
    if (links.length) {
      $("st-links-wrap").hidden = false;
      links.forEach(l => {
        const card = el("a", "st-link"); card.href = abs(l.url); card.target = "_blank"; card.rel = "noopener";
        let code = null;
        if (typeof l.qr === "string") { code = el("img"); code.src = abs(l.qr); code.alt = "QR code for " + l.label; }
        else if (l.qr !== false && window.QRious) {
          code = el("canvas");
          new QRious({ element: code, value: abs(l.url), size: 400, level: "M", background: "#ffffff", foreground: "#03060f", padding: 16 });
          code.setAttribute("role", "img"); code.setAttribute("aria-label", "QR code for " + l.label);
        }
        if (code) { const qr = el("div", "st-qr"); qr.append(code); card.append(qr); }
        card.append(el("div", "st-link-label", l.label + " ↗"));
        if (l.note) card.append(el("div", "st-link-note", l.note));
        $("st-links").append(card);
      });
    }

    const work = st.work || [];
    if (work.length) {
      $("st-work-wrap").hidden = false;
      work.forEach(w => {
        const card = el(w.url ? "a" : "div", "st-work-card");
        if (w.url) { card.href = abs(w.url); card.target = "_blank"; card.rel = "noopener"; }
        if (w.image) { const img = el("img", "st-work-img"); img.src = abs(w.image); img.alt = w.title || ""; img.loading = "lazy"; card.append(img); }
        const body = el("div", "st-work-body");
        if (w.kind) body.append(el("span", "rec-badge", w.kind));
        body.append(el("h3", "", w.title || ""));
        if (w.summary) body.append(el("p", "", w.summary));
        card.append(body);
        $("st-work").append(card);
      });
    }
  }).catch(() => { $("st-message").textContent = "Status unavailable right now."; });
})();
