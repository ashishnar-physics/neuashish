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
fetch("publications.json")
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
