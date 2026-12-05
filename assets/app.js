// Router, theme and language switching. Hash routing keeps this a single page.

import { LANG_IDS, langDir, setLang, t } from "./i18n.js";
import * as store from "./store.js";
import { loadAiStatus } from "./ui.js";
import { flashcards, home, practice, setup, summarize, tutor } from "./views.js";

const ROUTES = {
  "/": home,
  "/start": setup,
  "/tutor": tutor,
  "/summarize": summarize,
  "/flashcards": flashcards,
  "/practice": practice,
};

const view = document.getElementById("view");
const html = document.documentElement;

function currentPath() {
  const path = (window.location.hash || "#/").slice(1).split("?")[0] || "/";
  return ROUTES[path] ? path : "/";
}

function markActive(path) {
  document.querySelectorAll("[data-route]").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === path);
  });
}

function render() {
  const path = currentPath();
  markActive(path);
  ROUTES[path](view);
  window.scrollTo({ top: 0 });
}

// ---------- language ----------

function applyLang(lang) {
  const id = LANG_IDS.includes(lang) ? lang : "en";
  setLang(id);
  html.lang = id;
  html.dir = langDir(id);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("#lang [data-lang]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === id);
  });
}

// ---------- theme ----------

function applyTheme(theme) {
  const dark =
    theme === "dark" ||
    (theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  html.dataset.theme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#101119" : "#4b44e8");
}

function init() {
  store.loadAll();
  applyLang(store.state.profile.lang);
  applyTheme(store.state.profile.theme);

  document.querySelectorAll("#lang [data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.state.profile.lang = btn.dataset.lang;
      store.saveProfile();
      applyLang(btn.dataset.lang);
      render();
    });
  });

  document.getElementById("theme").addEventListener("click", () => {
    const next = html.dataset.theme === "dark" ? "light" : "dark";
    store.state.profile.theme = next;
    store.saveProfile();
    applyTheme(next);
  });

  window.addEventListener("hashchange", render);
  render();
}

async function boot() {
  init();
  store.state.ai = await loadAiStatus();
  render();
}

boot();
