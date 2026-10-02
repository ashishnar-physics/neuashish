// Blog: list posts from posts.json and render a single Markdown post.
(() => {
  const base = document.currentScript.src.replace(/blog\.js.*$/, "");
  const fmtDate = d => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  function card(p, href) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = href; a.className = "blog-card";
    a.lang = p.lang || "en";
    const meta = document.createElement("span");
    meta.className = "blog-meta";
    meta.textContent = [fmtDate(p.date), LANG_LABEL[p.lang || "en"], ...(p.tags || [])].join(" · ");
    const h = document.createElement("h3");
    h.textContent = p.title;
    const sum = document.createElement("p");
    sum.textContent = p.summary || "";
    a.append(meta, h, sum);
    li.append(a);
    return li;
  }

  const LANG_LABEL = { en: "English", hi: "हिंदी" };

  function emptyNote(list) {
    const li = document.createElement("li");
    li.className = "blog-empty";
    li.textContent = "First posts coming soon.";
    list.append(li);
  }

  const posts = fetch(base + "posts.json").then(r => r.json())
    // Newest first; posts with the same date keep reverse file order (last added first).
    .then(ps => ps.map((p, i) => ({ ...p, i })).sort((a, b) => b.date.localeCompare(a.date) || b.i - a.i));

  // Home page: latest three posts in any language.
  const latest = document.getElementById("blog-latest");
  if (latest) posts.then(ps => {
    if (!ps.length) return emptyNote(latest);
    ps.slice(0, 3).forEach(p => latest.append(card(p, "blog/post.html?p=" + encodeURIComponent(p.slug))));
  }).catch(() => emptyNote(latest));

  // Blog page: English / Hindi tabs (?lang=hi), English by default.
  const all = document.getElementById("blog-all");
  if (all) {
    const tabs = [...document.querySelectorAll(".lang-tabs button")];
    const show = lang => {
      tabs.forEach(t => t.setAttribute("aria-selected", t.dataset.lang === lang));
      const url = new URL(location.href);
      if (lang === "en") url.searchParams.delete("lang"); else url.searchParams.set("lang", lang);
      history.replaceState(null, "", url);
      posts.then(ps => {
        all.innerHTML = "";
        const mine = ps.filter(p => (p.lang || "en") === lang);
        if (!mine.length) return emptyNote(all);
        mine.forEach(p => all.append(card(p, "post.html?p=" + encodeURIComponent(p.slug))));
      }).catch(() => { all.innerHTML = ""; emptyNote(all); });
    };
    tabs.forEach(t => t.addEventListener("click", () => show(t.dataset.lang)));
    show(new URLSearchParams(location.search).get("lang") === "hi" ? "hi" : "en");
  }

  // Single post page.
  const body = document.getElementById("post-body");
  if (!body) return;
  const slug = new URLSearchParams(location.search).get("p");
  const title = document.getElementById("post-title");
  posts.then(ps => {
    const p = ps.find(x => x.slug === slug);
    if (!p) throw new Error("not found");
    document.querySelector(".post").lang = p.lang || "en";
    if (p.lang === "hi") Object.assign(document.querySelector(".post .back"), { href: "./?lang=hi", textContent: "← सभी लेख" });
    title.textContent = p.title;
    document.title = `${p.title} | Ashish Narayan`;
    document.getElementById("post-meta").textContent = [fmtDate(p.date), LANG_LABEL[p.lang || "en"], ...(p.tags || [])].join(" · ");
    return fetch(`${base}posts/${encodeURIComponent(p.slug)}.md`).then(r => r.ok ? r.text() : Promise.reject());
  }).then(md => {
    body.innerHTML = window.marked ? marked.parse(md) : "";
    if (!window.marked) { const pre = document.createElement("pre"); pre.textContent = md; body.append(pre); }
  }).catch(() => {
    title.textContent = "Post not found";
    body.innerHTML = '<p><a href="./">Back to all posts</a></p>';
  });
})();
