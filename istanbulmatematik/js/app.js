import { initDb } from "./db.js";
import { parseRoute, startRouter, updateActiveNav, navigate } from "./router.js";
import { buildHash, esc } from "./ui.js";
import { homeView } from "./views/home.js";
import { topicsView, topicView, postView } from "./views/topics.js";
import { authorsView, authorView } from "./views/authors.js";
import { yearbookView, yearbookEntryView, yearbookPostsView } from "./views/yearbook.js";
import { photosView } from "./views/photos.js";
import { facultyView, facultyDetailView, facultyPostsView } from "./views/faculty.js";
import { thesesView, thesisDetailView } from "./views/theses.js";
import { searchView } from "./views/search.js";
import { aboutView } from "./views/about.js";
import { notFoundView } from "./views/notfound.js";
import { renderSidebar } from "./sidebar.js";
import { initBridgeSlider } from "./bridge-slider.js";

const app = document.getElementById("app");
const header = document.querySelector(".site-header");
const menuToggle = document.getElementById("menu-toggle");
const globalSearch = document.querySelector("[data-global-search]");
const globalInput = document.getElementById("global-q");
let currentRoute = parseRoute();

const days = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
function setTopDate() {
  const el = document.getElementById("top-date");
  if (!el) return;
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  el.textContent = `${days[now.getDay()]}, ${dd}.${mm}.${now.getFullYear()}`;
}
setTopDate();
initBridgeSlider();

function viewFor(route) {
  const [section, id] = route.parts;
  switch (section) {
    case undefined:
      return homeView(route);
    case "konular":
      return topicsView(route);
    case "konu":
      return id ? topicView(route) : topicsView(route);
    case "yazi":
      return id ? postView(route) : topicsView(route);
    case "yazarlar":
      return authorsView(route);
    case "yazar":
      return id ? authorView(route) : authorsView(route);
    case "yillik":
      if (id === "yazilar") return yearbookPostsView(route);
      return id ? yearbookEntryView(route) : yearbookView(route);
    case "fotograflar":
      return photosView(route);
    case "hocalar":
      if (id === "yazilar") return facultyPostsView(route);
      return facultyView(route);
    case "hoca":
      return id ? facultyDetailView(route) : facultyView(route);
    case "tezler":
      return thesesView(route);
    case "tez":
      return id ? thesisDetailView(route) : thesesView(route);
    case "arama":
      return searchView(route);
    case "hakkinda":
      return aboutView(route);
    default:
      return notFoundView(route);
  }
}

function render(route) {
  currentRoute = route;
  updateActiveNav(route);
  if (header) header.classList.remove("nav-open");
  if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
  for (const open of document.querySelectorAll(".nav-drop[open]")) open.removeAttribute("open");
  if (globalInput) {
    globalInput.value = route.parts[0] === "arama" ? route.query.get("q") || "" : "";
  }
  try {
    app.innerHTML = viewFor(route);
    window.scrollTo(0, 0);
    const messageRoute = (route.parts[0] === "yillik" && route.parts[1] !== "yazilar")
      || route.parts[0] === "hoca";
    if (messageRoute && route.query.get("msg")) {
      requestAnimationFrame(() => {
        const target = document.getElementById(`yazi-${route.query.get("msg")}`);
        if (target) target.scrollIntoView({ block: "center" });
      });
    }
  } catch (error) {
    console.error(error);
    app.innerHTML = `<div class="page"><div class="error"><strong>Sayfa yüklenemedi.</strong><br>${esc(error.message || String(error))}</div></div>`;
  }
}

if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    const open = header.classList.toggle("nav-open");
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
}

if (globalSearch) {
  globalSearch.addEventListener("submit", (event) => {
    event.preventDefault();
    const q = new FormData(globalSearch).get("q")?.toString().trim() || "";
    navigate(buildHash("/arama", { q }));
  });
}

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-filter-form]");
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form);
  const params = new URLSearchParams();
  for (const [key, value] of data.entries()) {
    const text = String(value ?? "").trim();
    if (text) params.set(key, text);
  }
  const query = params.toString();
  navigate(`#${form.dataset.route}${query ? "?" + query : ""}`);
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (link && header) {
    header.classList.remove("nav-open");
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
  }
  const details = event.target.closest(".nav-drop");
  if (!details) {
    for (const open of document.querySelectorAll(".nav-drop[open]")) open.removeAttribute("open");
  }
});

async function boot() {
  const progress = document.getElementById("boot-progress");
  const detail = document.getElementById("boot-detail");
  try {
    await initDb((ratio, label) => {
      if (progress) progress.style.width = `${Math.round(ratio * 100)}%`;
      if (detail) detail.textContent = label;
    });
    if (detail) detail.textContent = "arşiv hazır";
    renderSidebar();
    startRouter(render);
  } catch (error) {
    console.error(error);
    app.innerHTML = `<div class="boot-screen">
      <div class="boot-mark" aria-hidden="true">!</div>
      <h1>Arşiv açılamadı</h1>
      <p>${esc(error.message || String(error))}</p>
      <p class="small muted">Dosyayı bir HTTP sunucusu üzerinden açtığınızdan emin olun. <code>file://</code> adresi çalışmaz.</p>
    </div>`;
  }
}

boot();
