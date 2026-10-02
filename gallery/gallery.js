// Gallery: masonry grid of photos from photos.json, captions on hover, lightbox on click.
(() => {
  const base = document.currentScript.src.replace(/gallery\.js.*$/, "");
  const full = document.getElementById("gallery-all");
  const preview = document.getElementById("gallery-preview");
  if (!full && !preview) return;

  let lightbox;
  function openLightbox(photos, index) {
    if (!lightbox) {
      lightbox = document.createElement("div");
      lightbox.className = "lightbox";
      lightbox.innerHTML = '<button class="lb-close" aria-label="Close">×</button>' +
        '<button class="lb-prev" aria-label="Previous">‹</button><figure><img alt=""><figcaption></figcaption></figure>' +
        '<button class="lb-next" aria-label="Next">›</button>';
      document.body.append(lightbox);
      lightbox.addEventListener("click", e => { if (e.target === lightbox || e.target.classList.contains("lb-close")) close(); });
      document.addEventListener("keydown", e => {
        if (!lightbox.classList.contains("open")) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      });
      lightbox.querySelector(".lb-prev").addEventListener("click", () => step(-1));
      lightbox.querySelector(".lb-next").addEventListener("click", () => step(1));
    }
    const show = i => {
      lightbox.index = (i + photos.length) % photos.length;
      const p = photos[lightbox.index];
      lightbox.querySelector("img").src = base + p.src;
      lightbox.querySelector("img").alt = p.caption;
      lightbox.querySelector("figcaption").textContent = p.caption;
    };
    const step = d => show(lightbox.index + d);
    const close = () => { lightbox.classList.remove("open"); document.body.style.overflow = ""; };
    lightbox.querySelectorAll(".lb-prev,.lb-next").forEach(b => (b.hidden = photos.length < 2));
    show(index);
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function tile(photos, i, link) {
    const p = photos[i];
    const fig = document.createElement(link ? "a" : "button");
    fig.className = "tile";
    if (link) fig.href = link; else { fig.type = "button"; fig.addEventListener("click", () => openLightbox(photos, i)); }
    const img = document.createElement("img");
    img.src = base + p.src; img.alt = p.caption; img.loading = "lazy";
    if (p.w && p.h) { img.width = p.w; img.height = p.h; }
    const cap = document.createElement("span");
    cap.className = "tile-caption";
    cap.textContent = p.caption;
    fig.append(img, cap);
    return fig;
  }

  fetch(base + "photos.json").then(r => r.json()).then(photos => {
    if (full) photos.forEach((_, i) => full.append(tile(photos, i)));
    if (preview) photos.slice(0, 3).forEach((_, i) => preview.append(tile(photos, i, "gallery/")));
  });
})();
