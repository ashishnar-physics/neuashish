const toggle = document.querySelector(".menu-toggle");
const links = document.querySelector(".nav-links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
document.getElementById("year").textContent = new Date().getFullYear();

const pubList = document.getElementById("pub-list");
fetch("publications.json")
  .then(r => r.json())
  .then(pubs => {
    if (!pubs.length) { pubList.remove(); return; }
    pubList.innerHTML = "";
    pubs.forEach(p => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = p.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = p.title;
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = [p.authors, p.venue, p.year].filter(Boolean).join(" · ") +
        (p.citations ? ` · cited by ${p.citations}` : "");
      li.append(a, meta);
      pubList.append(li);
    });
  })
  .catch(() => pubList.remove());
