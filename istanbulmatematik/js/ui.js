const decoder = document.createElement("textarea");

export function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function decodeEntities(value) {
  if (value === null || value === undefined) return "";
  decoder.innerHTML = String(value);
  return decoder.value;
}

export function display(value) {
  return decodeEntities(value)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u0000/g, "")
    .replaceAll("Hayýr", "Hayır");
}

export function text(value) {
  return esc(display(value));
}

function stripCodeTags(value) {
  return String(value ?? "")
    .replace(/&lt;\/?kod&gt;/gi, "")
    .replace(/&lt;\/?kod&(?:hellip;|#8230;)/gi, "");
}

export function plainText(value) {
  return display(stripCodeTags(value));
}

export function richText(value) {
  const source = String(value ?? "");
  const codeBlock = /&lt;kod&gt;([\s\S]*?)&lt;\/kod&gt;/gi;
  const parts = [];
  let last = 0;
  for (const match of source.matchAll(codeBlock)) {
    const before = display(source.slice(last, match.index)).replace(/^\n+/, "").replace(/\n+$/, "");
    parts.push(esc(before));
    const code = display(match[1]).replace(/^\n+/, "").replace(/\n+$/, "");
    parts.push(`<pre class="kod"><code>${esc(code)}</code></pre>`);
    last = match.index + match[0].length;
  }
  const after = display(source.slice(last)).replace(/^\n+/, "").replace(/\n+$/, "");
  parts.push(esc(after));
  return parts.join("");
}

export function oneLine(value) {
  return display(value).replace(/\s+/g, " ").trim();
}

export function snippet(value, limit = 230) {
  const s = plainText(value).replace(/\s+/g, " ").trim();
  return s.length > limit ? s.slice(0, limit - 1).trimEnd() + "…" : s;
}

export function truncate(value, limit = 80) {
  const s = String(value ?? "");
  return s.length > limit ? s.slice(0, limit - 1).trimEnd() + "…" : s;
}

export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("tr-TR").format(n);
}

export function formatDate(value, { time = true } = {}) {
  if (!value) return "—";
  const s = String(value);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return esc(s);
  const date = new Date(+m[1], +m[2] - 1, +m[3]);
  const dateText = new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  if (!time || !m[4] || (m[4] === "00" && m[5] === "00")) return dateText;
  return `${dateText} · ${m[4]}:${m[5]}`;
}

export function formatNumericDateTime(value) {
  if (!value) return "";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!match) return esc(String(value));
  const [, year, month, day, hour = "00", minute = "00", second = "00"] = match;
  return `${day}.${month}.${year} ${hour}:${minute}:${second}`;
}

export function formatBirthMonth(value) {
  if (!value) return "—";
  const match = String(value).match(/^(\d{4})-(\d{2})/);
  if (!match) return esc(String(value));
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric" }).format(date);
}

export function formatShortDate(value) {
  if (!value) return "—";
  const s = String(value);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return esc(s);
  return `${m[3]}.${m[2]}.${m[1]}`;
}

export function initials(name) {
  const words = oneLine(name)
    .split(/\s+/)
    .filter((word) => /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(word));
  if (!words.length) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toLocaleUpperCase("tr-TR");
  const first = words[0][0];
  const last = words[words.length - 1][0];
  return (first + last).toLocaleUpperCase("tr-TR");
}

export function hueFor(value) {
  let hash = 0;
  for (const ch of String(value ?? "")) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return 12 + (hash % 330);
}

export function avatar(name, seed = "", size = "") {
  const label = initials(name);
  const hue = hueFor(seed || name);
  return `<span class="avatar ${size}" style="--hue:${hue}" aria-hidden="true">${esc(label)}</span>`;
}

export function badge(label, tone = "") {
  return `<span class="badge ${tone}">${esc(label)}</span>`;
}

export function statusBadge(active, activeLabel = "yayında", passiveLabel = "gizli") {
  return badge(active ? activeLabel : passiveLabel, active ? "active" : "off");
}

export function pageStart(page, perPage) {
  return (page - 1) * perPage;
}

export function pageNumbers(current, total, radius = 2) {
  if (total <= 1) return [];
  const pages = new Set([1, total]);
  for (let i = current - radius; i <= current + radius; i++) {
    if (i >= 1 && i <= total) pages.add(i);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const out = [];
  let last = 0;
  for (const p of sorted) {
    if (last && p - last > 1) out.push("…");
    out.push(p);
    last = p;
  }
  return out;
}

export function pagination(page, totalPages, hrefFor) {
  if (!totalPages || totalPages <= 1) return "";
  const parts = [`<nav class="pagination" aria-label="Sayfalar">`];
  if (page > 1) {
    parts.push(`<a href="${hrefFor(page - 1)}" rel="prev" aria-label="Önceki sayfa">‹</a>`);
  } else {
    parts.push(`<span class="disabled" aria-hidden="true">‹</span>`);
  }
  for (const p of pageNumbers(page, totalPages)) {
    if (p === "…") {
      parts.push(`<span class="ellipsis" aria-hidden="true">…</span>`);
    } else if (p === page) {
      parts.push(`<span class="current" aria-current="page">${p}</span>`);
    } else {
      parts.push(`<a href="${hrefFor(p)}">${p}</a>`);
    }
  }
  if (page < totalPages) {
    parts.push(`<a href="${hrefFor(page + 1)}" rel="next" aria-label="Sonraki sayfa">›</a>`);
  } else {
    parts.push(`<span class="disabled" aria-hidden="true">›</span>`);
  }
  parts.push(`</nav>`);
  return parts.join("");
}

export function pageInfo(page, totalPages, totalRows, label = "kayıt") {
  if (!totalRows) return "";
  return `<p class="page-info">Sayfa ${formatNumber(page)} / ${formatNumber(totalPages)} · ${formatNumber(totalRows)} ${esc(label)}</p>`;
}

export function normalizeTr(value) {
  let s = display(value).toLocaleLowerCase("tr-TR").replaceAll("ı", "i");
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  return s.replace(/[^a-z0-9]+/g, " ").trim();
}

export function likePattern(value) {
  const normalized = normalizeTr(value).replace(/[\\%_]/g, (c) => "\\" + c);
  return `%${normalized}%`;
}

export function buildHash(path, params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  }
  const qs = search.toString();
  return `#${path}${qs ? "?" + qs : ""}`;
}

export function breadcrumbs(items) {
  return `<nav class="breadcrumbs" aria-label="Sayfa yolu">${items
    .map((item, index) => {
      if (index === items.length - 1) return `<span>${esc(item.label)}</span>`;
      return `<a href="${item.href}">${esc(item.label)}</a>`;
    })
    .join('<span class="sep">/</span>')}</nav>`;
}

export function pageHead({ eyebrow, title, intro, aside = "" }) {
  return `<header class="page-head">
    <div>
      ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ""}
      <h1 class="page-title">${esc(title)}</h1>
      ${intro ? `<p class="page-intro">${esc(intro)}</p>` : ""}
    </div>
    ${aside ? `<div>${aside}</div>` : ""}
  </header>`;
}

export function sectionHead(title, link = "") {
  return `<div class="section-head">
    <h2 class="section-title">${esc(title)}</h2>
    ${link ? `<a class="section-link" href="${link.href}">${esc(link.label)} →</a>` : ""}
  </div>`;
}

export function emptyState(title, message = "") {
  return `<div class="empty"><strong>${esc(title)}</strong>${message ? `<span>${esc(message)}</span>` : ""}</div>`;
}

export function notice(html, tone = "") {
  return `<div class="notice ${tone}">${html}</div>`;
}

export function photoPlaceholder(title, seed, subtitle = "görsel arşivde yok") {
  const hue = hueFor(seed ?? title);
  return `<div class="photo-ph" style="--hue:${hue}">
    <span class="ph-monogram" aria-hidden="true">${esc(initials(title))}</span>
    <span class="ph-icon" aria-hidden="true">◌</span>
    <span class="ph-mark">${esc(subtitle)}</span>
  </div>`;
}
