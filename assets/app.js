// Router and boot. Hash routing keeps the app a single static page.

import * as store from "./store.js";
import { loadAiStatus } from "./ui.js";
import { dashboard, flashcards, practice, summarize, tutor } from "./views.js";

const ROUTES = {
  "/": dashboard,
  "/tutor": tutor,
  "/summarize": summarize,
  "/flashcards": flashcards,
  "/practice": practice,
};

const view = document.getElementById("view");

function currentPath() {
  const hash = window.location.hash || "#/";
  const path = hash.slice(1).split("?")[0] || "/";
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
  view.scrollIntoView({ block: "start" });
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

async function boot() {
  store.loadAll();
  store.state.ai = await loadAiStatus();
  render();
}

window.addEventListener("hashchange", render);
boot();
