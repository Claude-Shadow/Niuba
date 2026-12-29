const { characters, guides } = window.GUIDE_ARCHIVE;
const picker = document.getElementById("season-select");
const grid = document.getElementById("character-grid");
const seasons = [...new Set(guides.map(g => g.season))]
  .sort((a, b) => b.localeCompare(a, "zh-CN", { numeric: true }));
for (const season of seasons) picker.add(new Option(season, season));

function render() {
  document.getElementById("hero-version").textContent = picker.value;
  grid.replaceChildren();
  for (const c of characters) {
    const guide = guides.filter(g => g.season === picker.value && g.character === c.id)
      .sort((a, b) => b.version - a.version)[0];
    const card = document.createElement(guide ? "a" : "article");
    card.className = "character-card";
    if (guide) card.href = guide.url;
    card.style.setProperty("--portrait-bg", c.color);
    card.innerHTML = '<div class="portrait"><img alt=""></div><div class="character-info"><div><strong></strong><small></small></div></div>';
    const img = card.querySelector("img");
    img.className = c.id;
    img.src = c.portrait;
    card.querySelector("strong").textContent = c.name;
    card.querySelector("small").textContent = guide ? guide.title.split(" · ").pop() : "敬请期待";
    if (guide) card.lastElementChild.insertAdjacentHTML("beforeend", '<span class="card-arrow" aria-hidden="true">→</span>');
    grid.append(card);
  }
}
picker.addEventListener("change", render);
render();
