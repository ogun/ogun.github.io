export function parseRoute() {
  const raw = (window.location.hash || "#/").replace(/^#/, "");
  const [pathPart, queryPart = ""] = raw.split("?");
  const parts = pathPart
    .split("/")
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
  return {
    path: "/" + parts.join("/"),
    parts,
    query: new URLSearchParams(queryPart),
  };
}

export function navigate(hash) {
  if (window.location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = hash;
  }
}

export function startRouter(render) {
  const run = () => {
    render(parseRoute());
  };
  window.addEventListener("hashchange", run);
  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/");
  }
  run();
}

export const NAV_SECTION = {
  "": "home",
  konular: "topics",
  konu: "topics",
  yazi: "topics",
  yazarlar: "authors",
  yazar: "authors",
  yillik: "yearbook",
  fotograflar: "photos",
  hocalar: "faculty",
  hoca: "faculty",
  tezler: "theses",
  tez: "theses",
  hakkinda: "about",
};

export function updateActiveNav(route) {
  const section = NAV_SECTION[route.parts[0] ?? ""] ?? null;
  for (const link of document.querySelectorAll("[data-nav]")) {
    link.classList.toggle("active", Boolean(section) && link.dataset.nav === section);
  }
  const topicId = route.parts[0] === "konu" ? route.parts[1] : null;
  for (const link of document.querySelectorAll("[data-topic]")) {
    link.classList.toggle("current", Boolean(topicId) && link.dataset.topic === topicId);
  }
}

export function sectionFor(route) {
  return NAV_SECTION[route.parts[0] ?? ""] ?? null;
}
