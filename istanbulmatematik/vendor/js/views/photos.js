import { all } from "../db.js";
import {
  buildHash,
  display,
  emptyState,
  esc,
  formatDate,
  formatNumber,
  normalizeTr,
  pageHead,
  pageInfo,
  pagination,
  photoPlaceholder,
  statusBadge,
} from "../ui.js";
import { numberField, photoCard, selectField } from "./common.js";

export function photosView(route) {
  document.title = "Fotoğraflar · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const year = route.query.get("yil") || "";
  const perPage = 36;
  const page = Math.max(1, Number(route.query.get("page")) || 1);

  const rows = all(`
    SELECT f.*, y.Nick, y.YazarAdi, k.KategoriAdi
    FROM Fotograflar f
    LEFT JOIN Yazarlar y ON y.YazarID = f.FotoEkleyen
    LEFT JOIN FotografKategoriler k ON k.KategoriID = f.FotoKategoriID
    ORDER BY f.FotoTarih DESC, f.FotoID DESC
  `);
  const years = [...new Set(rows.map((row) => String(row.FotoTarih || "").slice(0, 4)).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const yearCounts = new Map();
  for (const row of rows) {
    const y = String(row.FotoTarih || "").slice(0, 4);
    if (y) yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
  }
  const needle = normalizeTr(q);
  const filtered = rows.filter((row) => {
    if (year && String(row.FotoTarih || "").slice(0, 4) !== year) return false;
    if (!needle) return true;
    return normalizeTr(`${row.FotoAdi} ${row.FotoAciklama} ${row.Nick} ${row.YazarAdi} ${row.KategoriAdi}`).includes(needle);
  });
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const hrefFor = (p) => buildHash("/fotograflar", { q, yil: year, page: p === 1 ? "" : p });

  const modalId = Number(route.query.get("foto"));
  const modalRow = modalId ? rows.find((row) => Number(row.FotoID) === modalId) : null;
  const closeHref = buildHash("/fotograflar", { q, yil: year, page: page === 1 ? "" : page });

  return `<div class="page">
    ${pageHead({
      eyebrow: "Görsel arşiv",
      title: "Fotoğraflar",
      intro: `${formatNumber(rows.length)} fotoğraf kaydı. Orijinal görseller yedekte bulunmadığı için başlık ve açıklamalarla monogram kartları gösteriliyor.`,
    })}
    <form class="filters" data-filter-form data-route="/fotograflar">
      ${numberField("q", "Fotoğraf ara", q, "başlık, açıklama veya yükleyen")}
      ${selectField("yil", "Yıl", year, [{ value: "", label: "Tüm yıllar" }, ...years.map((y) => ({ value: y, label: `${y} (${yearCounts.get(y)})` }))])}
      <button class="button" type="submit">Filtrele</button>
      ${q || year ? `<a class="button secondary" href="#/fotograflar">Temizle</a>` : ""}
    </form>
    <div class="chips">
      <a class="chip ${!year ? "active" : ""}" href="${buildHash("/fotograflar", { q })}">Tümü</a>
      ${years.map((y) => `<a class="chip ${year === y ? "active" : ""}" href="${buildHash("/fotograflar", { q, yil: y })}">${esc(y)}</a>`).join("")}
    </div>
    <p class="result-count">${formatNumber(total)} fotoğraf bulundu.</p>
    ${slice.length ? `<div class="photo-grid">${slice.map(photoCard).join("")}</div>` : emptyState("Fotoğraf bulunamadı", "Arama veya yıl filtresini değiştirin.")}
    ${pagination(safePage, totalPages, hrefFor)}
    ${pageInfo(safePage, totalPages, total, "fotoğraf")}
    ${modalRow ? photoModal(modalRow, closeHref) : ""}
  </div>`;
}

function photoModal(row, closeHref) {
  const title = display(row.FotoAdi) || `Fotoğraf ${row.FotoID}`;
  const uploader = display(row.YazarAdi) || display(row.Nick) || "Bilinmeyen";
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="photo-modal-title">
    <div class="modal-card">
      <div class="modal-top">
        <span>Fotoğraf #${row.FotoID}</span>
        <a class="button secondary small" href="${closeHref}">Kapat ×</a>
      </div>
      <div class="modal-body">
        ${photoPlaceholder(title, row.FotoID, "orijinal görsel arşivde yok")}
        <h2 id="photo-modal-title">${esc(title)}</h2>
        <p class="muted">${formatDate(row.FotoTarih)} · ${statusBadge(row.FotoAktifMi, "aktif", "arşivde gizli")}</p>
        ${row.FotoAciklama ? `<p style="white-space:pre-wrap">${esc(display(row.FotoAciklama))}</p>` : `<p class="muted">Açıklama yok.</p>`}
        <dl class="kv">
          <dt>Yükleyen</dt><dd>${row.FotoEkleyen ? `<a href="#/yazar/${row.FotoEkleyen}">${esc(uploader)}</a>` : esc(uploader)}</dd>
          <dt>Kategori</dt><dd>${esc(display(row.KategoriAdi) || `Kategori ${row.FotoKategoriID}`)}</dd>
          <dt>Dosya</dt><dd class="mono">${esc(display(row.FotoURL) || "—")}</dd>
        </dl>
      </div>
    </div>
  </div>`;
}
