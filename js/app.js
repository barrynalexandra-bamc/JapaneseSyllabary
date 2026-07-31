import { renderHome } from "./views/home.js";
import { renderDetail } from "./views/detail.js";
import { renderWrite } from "./views/write.js";
import { renderQuiz } from "./views/quiz.js";
import { renderProgress } from "./views/progress.js";
import { unlockAudio } from "./tts.js";

const appRoot = document.getElementById("view-root");

const routes = [
  { pattern: /^#\/home$/, tab: "home", render: (root) => renderHome(root) },
  {
    pattern: /^#\/detail\/(hiragana|katakana)\/(.+)$/,
    tab: "",
    render: (root, m) => renderDetail(root, m[1], decodeURIComponent(m[2])),
  },
  {
    pattern: /^#\/write\/(hiragana|katakana)\/(.+)$/,
    tab: "",
    render: (root, m) => renderWrite(root, m[1], decodeURIComponent(m[2])),
  },
  { pattern: /^#\/quiz$/, tab: "quiz", render: (root) => renderQuiz(root) },
  { pattern: /^#\/progress$/, tab: "progress", render: (root) => renderProgress(root) },
];

function matchRoute(hash) {
  for (const route of routes) {
    const m = hash.match(route.pattern);
    if (m) return { route, m };
  }
  return null;
}

function renderCurrentRoute() {
  const hash = location.hash || "#/home";
  const matched = matchRoute(hash) || matchRoute("#/home");
  matched.route.render(appRoot, matched.m || []);
  appRoot.scrollTop = 0;
}

function initTabbar() {
  document.querySelectorAll("#tabbar button[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      location.hash = `#/${btn.dataset.tab}`;
    });
  });
}

function initBackButton() {
  document.getElementById("header-back").addEventListener("click", () => {
    history.back();
  });
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker 註冊失敗", e));
    });
  }
}

window.addEventListener("hashchange", renderCurrentRoute);
document.addEventListener(
  "click",
  () => unlockAudio(),
  { once: true, capture: true }
);

initTabbar();
initBackButton();
registerServiceWorker();
if (!location.hash) location.hash = "#/home";
else renderCurrentRoute();
