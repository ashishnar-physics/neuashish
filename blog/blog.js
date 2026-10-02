// Blog: list posts from posts.json and render a single Markdown post.
(() => {
  const base = document.currentScript.src.replace(/blog\.js.*$/, "");
  const fmtDate = d => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  function card(p, href) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = href; a.className = "blog-card";
    const meta = document.createElement("span");
    meta.className = "blog-meta";
    meta.textContent = [fmtDate(p.date), ...(p.tags || [])].join(" · ");
    const h = document.createElement("h3");
    h.textContent = p.title;
    const sum = document.createElement("p");
    sum.textContent = p.summary || "";
    a.append(meta, h, sum);
    li.append(a);
    return li;
  }

  function emptyNote(list) {
    const li = document.createElement("li");
    li.className = "blog-empty";
    li.textContent = "First posts coming soon.";
    list.append(li);
  }

  const posts = fetch(base + "posts.json", { cache: "no-cache" }).then(r => r.json())
    .then(ps => ps.sort((a, b) => b.date.localeCompare(a.date)));

  // Lists: full list on the blog page, latest three on the home page.
  [["blog-all", Infinity, "post.html?p="], ["blog-latest", 3, "blog/post.html?p="]].forEach(([id, n, prefix]) => {
    const list = document.getElementById(id);
    if (!list) return;
    posts.then(ps => {
      if (!ps.length) return emptyNote(list);
      ps.slice(0, n).forEach(p => list.append(card(p, prefix + encodeURIComponent(p.slug))));
    }).catch(() => emptyNote(list));
  });

  // Single post page.
  const body = document.getElementById("post-body");
  if (!body) return;
  const slug = new URLSearchParams(location.search).get("p");
  const title = document.getElementById("post-title");
  posts.then(ps => {
    const p = ps.find(x => x.slug === slug);
    if (!p) throw new Error("not found");
    title.textContent = p.title;
    document.title = `${p.title} | Ashish Narayan`;
    document.getElementById("post-meta").textContent = [fmtDate(p.date), ...(p.tags || [])].join(" · ");
    return fetch(`${base}posts/${encodeURIComponent(p.slug)}.md`, { cache: "no-cache" }).then(r => r.ok ? r.text() : Promise.reject());
  }).then(md => {
    body.innerHTML = window.marked ? marked.parse(md) : "";
    if (!window.marked) { const pre = document.createElement("pre"); pre.textContent = md; body.append(pre); }
  }).catch(() => {
    title.textContent = "Post not found";
    body.innerHTML = '<p><a href="./">Back to all posts</a></p>';
  });
})();
