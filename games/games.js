// Games hub: one card per game listed in games.json; each opens the game's own page.
(() => {
  const base = document.currentScript.src.replace(/games\.js.*$/, "");
  const grid = document.getElementById("games-all");
  if (!grid) return;
  fetch(base + "games.json").then(r => r.json()).then(games => {
    games.forEach(g => {
      const a = document.createElement("a");
      a.className = "game-card";
      a.href = g.slug + "/";
      const icon = document.createElement("span");
      icon.className = "game-icon";
      icon.textContent = g.icon || "▶";
      const h = document.createElement("h3");
      h.textContent = g.title;
      const p = document.createElement("p");
      p.textContent = g.summary || "";
      const meta = document.createElement("span");
      meta.className = "blog-meta";
      meta.textContent = (g.tags || []).join(" · ");
      const play = document.createElement("span");
      play.className = "game-play";
      play.textContent = "Play →";
      a.append(icon, h, meta, p, play);
      grid.append(a);
    });
  });
})();
