import { all } from "../db.js";
import {
  badge,
  buildHash,
  emptyState,
  esc,
  formatBirthMonth,
  formatDate,
  formatNumber,
  normalizeTr,
  pageHead,
  pageInfo,
  pagination,
  plainText,
} from "../ui.js";

const KINDS = [
  { key: "", label: "Tümü" },
  { key: "post", label: "Gönderi" },
  { key: "topic", label: "Başlık" },
  { key: "author", label: "Yazar" },
  { key: "yearbook", label: "Yıllık" },
  { key: "yearbook_post", label: "Yıllık yazısı" },
  { key: "faculty_post", label: "Hoca yazısı" },
  { key: "photo", label: "Fotoğraf" },
  { key: "faculty", label: "Öğretim üyesi" },
  { key: "thesis", label: "Tez" },
];

const KIND_LABEL = new Map(KINDS.map((item) => [item.key, item.label]));

export function searchView(route) {
  document.title = "Arama · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const kind = route.query.get("tur") || "";
  const page = Math.max(1, Number(route.query.get("page")) || 1);
  const perPage = 30;
  const needle = normalizeTr(q);
  const pattern = needle ? `%${needle}%` : "";

  let counts = new Map();
  let grandTotal = 0;
  let total = 0;
  let rows = [];
  let totalPages = 1;
  let safePage = 1;

  if (needle) {
    for (const row of all("SELECT kind_key, COUNT(*) AS n FROM _search WHERE haystack LIKE ? GROUP BY kind_key", [pattern])) {
      counts.set(row.kind_key, Number(row.n));
    }
    grandTotal = [...counts.values()].reduce((sum, n) => sum + n, 0);
    total = kind ? counts.get(kind) || 0 : grandTotal;
    totalPages = Math.max(1, Math.ceil(total / perPage));
    safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * perPage;
    const whereKind = kind ? "AND kind_key = ?" : "";
    const params = kind ? [pattern, kind, perPage, offset] : [pattern, perPage, offset];
    rows = all(`SELECT * FROM _search WHERE haystack LIKE ? ${whereKind}
      ORDER BY CASE kind_key
        WHEN 'post' THEN 0 WHEN 'yearbook_post' THEN 1 WHEN 'faculty_post' THEN 2
        WHEN 'topic' THEN 3 WHEN 'author' THEN 4 WHEN 'yearbook' THEN 5
        WHEN 'photo' THEN 6 WHEN 'faculty' THEN 7 WHEN 'thesis' THEN 8 ELSE 9 END,
        COALESCE(date, '') DESC, id DESC
      LIMIT ? OFFSET ?`, params);
  }

  const hrefFor = (p) => buildHash("/arama", { q, tur: kind, page: p === 1 ? "" : p });
  const chip = (item) => {
    const n = item.key ? (counts.get(item.key) || 0) : grandTotal;
    return `<a class="chip ${kind === item.key ? "active" : ""}" href="${buildHash("/arama", { q, tur: item.key })}">${esc(item.label)}${needle ? `<span class="chip-count">${formatNumber(n)}</span>` : ""}</a>`;
  };

  return `<div class="page">
    ${pageHead({
      eyebrow: "Arşiv araması",
      title: "Arama",
      intro: "Gönderiler, başlıklar, yazarlar, yıllık, fotoğraflar, hocalar ve tezler içinde tek aramada gezinin.",
    })}
    <form class="filters" data-filter-form data-route="/arama">
      <div class="field grow"><label for="f-q">Arama ifadesi</label><input class="input" id="f-q" name="q" type="search" value="${esc(q)}" placeholder="ör. analiz, Ogün, 2008, Riemann" autofocus></div>
      ${kind ? `<input type="hidden" name="tur" value="${esc(kind)}">` : ""}
      <button class="button" type="submit">Ara</button>
      ${q ? `<a class="button secondary" href="#/arama">Temizle</a>` : ""}
    </form>

    ${!needle ? `<div class="empty"><strong>Ne arıyorsunuz?</strong><span>Bir konu, yazar, yıllık kaydı, hoca veya tez metni yazın.</span></div>` : `
      <p class="result-count">${formatNumber(total)} sonuç bulundu${kind ? ` · ${esc(KIND_LABEL.get(kind) || kind)}` : ""}.</p>
      <div class="chips">${KINDS.map(chip).join("")}</div>
      ${rows.length ? `<div>${rows.map((row) => `<article class="search-result">
        <div class="result-top">
          ${badge(KIND_LABEL.get(row.kind_key) || row.kind, "active")}
          ${row.date ? `<span class="tiny muted">${["yearbook", "faculty", "author"].includes(row.kind_key) ? formatBirthMonth(row.date) : formatDate(row.date)}</span>` : ""}
        </div>
        <h3><a href="${esc(row.route)}">${esc(plainText(row.title || "(başlıksız)"))}</a></h3>
        ${row.snippet ? `<p>${esc(plainText(row.snippet))}</p>` : ""}<div class="result-meta">${esc(row.subtitle || "")}</div>
      </article>`).join("")}</div>` : emptyState("Sonuç bulunamadı", "Farklı bir kelime veya daha genel bir ifade deneyin.")}
      ${pagination(safePage, totalPages, hrefFor)}
      ${pageInfo(safePage, totalPages, total, "sonuç")}
    `}
  </div>`;
}
