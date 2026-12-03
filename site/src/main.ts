import "./styles.css";
import { Favorites } from "./storage";
import type { Filters, SortOption, Team, UiState, View } from "./types";

const app = document.querySelector<HTMLElement>("#app")!;
const favorites = new Favorites();
const params = new URLSearchParams(window.location.search);

let teams: Team[] = [];
let state: UiState = { status: "loading" };
let filters: Filters = { query: "", league: "all", sort: "rating", favoritesOnly: false };
let view: View = "home";
let teamId = 1;
let debounce: number | undefined;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char] ?? char));
}

function money(value: number): string {
  return value.toLocaleString("ru-RU");
}

function isLight(hex: string): boolean {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] > 0.55;
}

function updateFavCount(): void {
  document.querySelectorAll<HTMLElement>("[data-fav-count]").forEach((el) => {
    el.textContent = String(favorites.count());
  });
}

function leagues(): string[] {
  return [...new Set(teams.map((team) => team.league))].sort();
}

function teamCard(team: Team): string {
  const active = favorites.has(team.id);
  return `
    <article class="card" data-team="${team.id}" tabindex="0" role="button" aria-label="Открыть ${escapeHtml(team.name)}">
      <div class="card__cover${isLight(team.colors.primary) ? " is-light" : ""}" style="--club:${team.colors.primary};--club2:${team.colors.secondary}">
        <span class="card__initials">${team.shortName}</span>
        <button class="card__fav${active ? " is-active" : ""}" type="button" data-favorite="${team.id}" aria-label="${active ? "Убрать из избранного" : "Добавить в избранное"}" aria-pressed="${active}">♥</button>
        <span class="card__league">${escapeHtml(team.league)}</span>
      </div>
      <div class="card__body">
        <div class="card__top"><h3>${escapeHtml(team.name)}</h3><span class="rating">${team.rating.toFixed(1)}</span></div>
        <p>${escapeHtml(team.city)}, ${escapeHtml(team.country)}</p>
        <div class="card__foot"><span>${team.titles} титулов</span><span>${team.founded}</span></div>
      </div>
    </article>`;
}

function controls(): string {
  return `
    <div class="controls">
      <label class="search"><span>⌕</span><input id="search" type="search" placeholder="Найти клуб" value="${escapeHtml(filters.query)}" /></label>
      <label class="select"><span>Лига</span><select id="league"><option value="all">Все лиги</option>${leagues().map((l) => `<option value="${escapeHtml(l)}"${filters.league === l ? " selected" : ""}>${escapeHtml(l)}</option>`).join("")}</select></label>
      <label class="select"><span>Сортировка</span><select id="sort"><option value="rating"${filters.sort === "rating" ? " selected" : ""}>По рейтингу</option><option value="titles"${filters.sort === "titles" ? " selected" : ""}>По титулам</option><option value="name"${filters.sort === "name" ? " selected" : ""}>По имени</option></select></label>
      <button class="filter${filters.favoritesOnly ? " is-active" : ""}" type="button" id="favoritesOnly">♥ Избранное</button>
    </div>`;
}

function filtered(): Team[] {
  const query = filters.query.trim().toLowerCase();
  const list = teams.filter((team) => {
    const matchQuery = !query || team.name.toLowerCase().includes(query);
    const matchLeague = filters.league === "all" || team.league === filters.league;
    const matchFav = !filters.favoritesOnly || favorites.has(team.id);
    return matchQuery && matchLeague && matchFav;
  });
  return list.sort((a, b) => {
    if (filters.sort === "name") return a.name.localeCompare(b.name);
    if (filters.sort === "titles") return b.titles - a.titles;
    return b.rating - a.rating;
  });
}

function skeleton(): string {
  return `<div class="grid">${Array.from({ length: 6 }).map(() => `<div class="card card--skeleton"><div class="skeleton skeleton--cover"></div><div class="card__body"><div class="skeleton skeleton--line"></div><div class="skeleton skeleton--line short"></div></div></div>`).join("")}</div>`;
}

function homeView(): string {
  const top = [...teams].sort((a, b) => b.rating - a.rating).slice(0, 3);
  return `
    <section class="hero">
      <div class="container hero__inner">
        <div class="hero__copy">
          <p class="eyebrow"><span></span>Спортивный портал · сезон 2026</p>
          <h1>Спорт<br /><em>начинается здесь</em></h1>
          <p>Клубы, рейтинги и история. Выбирайте любимую команду и собирайте своё избранное.</p>
          <div class="hero__actions"><button class="btn btn--primary" type="button" data-nav="catalog">Смотреть клубы <span>↗</span></button><button class="btn btn--ghost" type="button" data-nav="profile">Мой профиль</button></div>
        </div>
        <aside class="match-card">
          <span class="match-card__tag">Матч дня · 21:45</span>
          <div class="match-card__teams"><span>RMA</span><i>VS</i><span>BAR</span></div>
          <p>El Clásico · Бернабеу</p>
          <div class="match-card__bar"><span></span></div>
          <small>До начала 2 дня 06:12</small>
        </aside>
      </div>
      <div class="container stats"><div><strong>12</strong><span>клубов</span></div><div><strong>7</strong><span>лиг</span></div><div><strong>217</strong><span>титулов</span></div><div><strong>8.6</strong><span>средний рейтинг</span></div></div>
    </section>
    <section class="section container">
      <div class="section__head"><div><p class="eyebrow"><span></span>01 — Топ клуба</p><h2>Лучшие<br /><em>по рейтингу</em></h2></div><button class="link" type="button" data-nav="catalog">Все клубы →</button></div>
      <div class="grid">${top.map(teamCard).join("")}</div>
    </section>`;
}

function catalogView(): string {
  return `
    <section class="section container">
      <div class="section__head"><div><p class="eyebrow"><span></span>02 — Каталог</p><h2>Все клубы</h2></div><p class="section__text">Поиск по названию, фильтр по лиге и сортировка. Избранное сохраняется в браузере.</p></div>
      ${controls()}
      <div class="toolbar"><span id="count">${filtered().length} клубов</span><span>${filters.favoritesOnly ? "Только избранное" : "Все клубы"}</span></div>
      <div id="grid">${filtered().length ? `<div class="grid">${filtered().map(teamCard).join("")}</div>` : emptyView()}</div>
    </section>`;
}

function emptyView(): string {
  return `<div class="empty"><span>⌕</span><h2>Ничего не найдено</h2><p>Измените запрос, лигу или сбросьте фильтр избранного.</p><button class="btn btn--secondary" type="button" data-reset>Сбросить фильтры</button></div>`;
}

function detailView(): string {
  const team = teams.find((item) => item.id === teamId);
  if (!team) return emptyView();
  const active = favorites.has(team.id);
  return `
    <section class="detail container">
      <button class="back" type="button" data-nav="catalog">← Назад к клубам</button>
      <div class="detail__hero${isLight(team.colors.primary) ? " is-light" : ""}" style="--club:${team.colors.primary};--club2:${team.colors.secondary}">
        <div><p class="eyebrow"><span></span>${escapeHtml(team.league)}</p><h1>${escapeHtml(team.name)}</h1><p>${escapeHtml(team.city)}, ${escapeHtml(team.country)} · основан в ${team.founded}</p></div>
        <div class="detail__mark">${team.shortName}</div>
      </div>
      <div class="detail__grid">
        <div class="detail__content">
          <h2>О клубе</h2><p>${escapeHtml(team.description)}</p>
          <h2>Стадион</h2><p>${escapeHtml(team.stadium)} — домашняя арена клуба.</p>
          <div class="form"><span>Форма</span>${team.form.map((result) => `<b class="form__${result.toLowerCase()}">${result}</b>`).join("")}</div>
        </div>
        <aside class="detail__side">
          <div><span>Рейтинг</span><strong>${team.rating.toFixed(1)}</strong></div>
          <div><span>Титулы</span><strong>${team.titles}</strong></div>
          <div><span>Основан</span><strong>${team.founded}</strong></div>
          <button class="btn ${active ? "btn--secondary" : "btn--primary"} btn--full" type="button" data-favorite="${team.id}">${active ? "♥ В избранном" : "♥ В избранное"}</button>
        </aside>
      </div>
    </section>`;
}

function profileView(): string {
  const name = localStorage.getItem("arena-name") ?? "";
  const email = localStorage.getItem("arena-email") ?? "";
  const favTeams = teams.filter((team) => favorites.has(team.id));
  return `
    <section class="section container">
      <div class="section__head"><div><p class="eyebrow"><span></span>03 — Профиль</p><h2>Мой ARENA</h2></div><p class="section__text">Настройки хранятся локально в браузере.</p></div>
      <div class="profile">
        <form class="profile__form" data-profile>
          <label class="field"><span>Имя</span><input name="name" value="${escapeHtml(name)}" placeholder="Андрей" required /></label>
          <label class="field"><span>Email</span><input name="email" type="email" value="${escapeHtml(email)}" placeholder="you@example.com" required /></label>
          <button class="btn btn--primary" type="submit">Сохранить</button>
          <p class="profile__ok" data-profile-ok hidden>Сохранено</p>
        </form>
        <div class="profile__favorites">
          <div class="profile__count"><span>Избранные клубы</span><strong>${favTeams.length}</strong></div>
          ${favTeams.length ? `<div class="mini-list">${favTeams.map((team) => `<button type="button" data-team="${team.id}"><span style="background:${team.colors.primary}">${team.shortName}</span>${escapeHtml(team.name)}<i>→</i></button>`).join("")}</div>` : `<p class="muted">Пока пусто. Добавьте клубы из каталога.</p>`}
        </div>
      </div>
    </section>`;
}

function render(): void {
  document.querySelectorAll<HTMLElement>("[data-nav]").forEach((el) => el.classList.toggle("is-active", el.dataset.nav === view));
  updateFavCount();

  if (state.status === "loading") {
    app.innerHTML = `<section class="section container"><p class="eyebrow"><span></span>Загрузка</p><h2>Собираем клубы…</h2>${skeleton()}</section>`;
    return;
  }
  if (state.status === "error") {
    app.innerHTML = `<div class="empty"><span>!</span><h2>Не удалось загрузить данные</h2><p>${escapeHtml(state.message)}</p><button class="btn btn--primary" type="button" data-retry>Повторить</button></div>`;
    return;
  }
  if (state.status === "empty") {
    app.innerHTML = emptyView();
    return;
  }

  if (view === "home") app.innerHTML = homeView();
  else if (view === "catalog") app.innerHTML = catalogView();
  else if (view === "team") app.innerHTML = detailView();
  else app.innerHTML = profileView();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function setView(next: View, id?: number): void {
  view = next;
  if (id) teamId = id;
  window.location.hash = next === "team" ? `team-${teamId}` : next;
  render();
}

function applySearch(): void {
  if (state.status !== "success") return;
  const grid = document.querySelector("#grid");
  const count = document.querySelector("#count");
  const list = filtered();
  if (grid) grid.innerHTML = list.length ? `<div class="grid">${list.map(teamCard).join("")}</div>` : emptyView();
  if (count) count.textContent = `${list.length} клубов`;
}

async function load(): Promise<void> {
  state = { status: "loading" };
  render();
  try {
    await new Promise((resolve) => setTimeout(resolve, 350));
    if (params.get("state") === "error") throw new Error("Демонстрация ошибки: сервер недоступен.");
    const response = await fetch("/data/teams.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    teams = (await response.json()) as Team[];
    state = { status: "success", teams };
  } catch (error) {
    state = { status: "error", message: error instanceof Error ? error.message : "Неизвестная ошибка" };
  }
  render();
}

app.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const nav = target.closest<HTMLElement>("[data-nav]");
  if (nav) {
    setView(nav.dataset.nav as View);
    return;
  }
  if (target.closest("#favoritesOnly")) {
    filters.favoritesOnly = !filters.favoritesOnly;
    render();
    return;
  }
  const favorite = target.closest<HTMLButtonElement>("[data-favorite]");
  if (favorite) {
    event.stopPropagation();
    favorites.toggle(Number(favorite.dataset.favorite));
    if (view === "catalog") applySearch();
    else render();
    updateFavCount();
    return;
  }
  const team = target.closest<HTMLElement>("[data-team]");
  if (team) {
    setView("team", Number(team.dataset.team));
    return;
  }
  if (target.closest("[data-retry]")) void load();
  if (target.closest("[data-reset]")) {
    filters = { query: "", league: "all", sort: "rating", favoritesOnly: false };
    render();
  }
});

app.addEventListener("input", (event) => {
  const target = event.target as HTMLInputElement;
  if (target.id === "search") {
    window.clearTimeout(debounce);
    debounce = window.setTimeout(() => {
      filters.query = target.value;
      applySearch();
    }, 250);
  }
});

app.addEventListener("change", (event) => {
  const target = event.target as HTMLSelectElement;
  if (target.id === "league") {
    filters.league = target.value;
    applySearch();
  }
  if (target.id === "sort") {
    filters.sort = target.value as SortOption;
    applySearch();
  }
});

app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target as HTMLFormElement;
  if (!form.matches("[data-profile]")) return;
  const data = new FormData(form);
  localStorage.setItem("arena-name", String(data.get("name") ?? ""));
  localStorage.setItem("arena-email", String(data.get("email") ?? ""));
  const ok = form.querySelector<HTMLElement>("[data-profile-ok]");
  if (ok) {
    ok.hidden = false;
    setTimeout(() => (ok.hidden = true), 1800);
  }
});

window.addEventListener("hashchange", () => {
  const hash = window.location.hash.replace("#", "");
  if (hash.startsWith("team-")) {
    view = "team";
    teamId = Number(hash.split("-")[1]);
    render();
  } else if (["home", "catalog", "profile"].includes(hash)) {
    view = hash as View;
    render();
  }
});

document.querySelector(".header")?.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const nav = target.closest<HTMLElement>("[data-nav]");
  if (nav) setView(nav.dataset.nav as View);
});

const initialHash = window.location.hash.replace("#", "");
if (initialHash.startsWith("team-")) {
  view = "team";
  teamId = Number(initialHash.split("-")[1]);
} else if (["home", "catalog", "profile"].includes(initialHash)) {
  view = initialHash as View;
}

void load();
