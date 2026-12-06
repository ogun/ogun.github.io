import { all, one } from "../db.js";
import {
  avatar,
  breadcrumbs,
  buildHash,
  display,
  emptyState,
  esc,
  formatBirthMonth,
  formatNumber,
  normalizeTr,
  pageHead,
  pageInfo,
  pagination,
  photoPlaceholder,
  statusBadge,
} from "../ui.js";
import { facultyCard, numberField, postCard, selectField, thesisCard } from "./common.js";

function facultyTabs(postCount, active = "people", peopleCount = 0) {
  return `<div class="tabs">
    <a class="tab ${active === "people" ? "active" : ""}" href="#/hocalar">Hocalar (${formatNumber(peopleCount)})</a>
    <a class="tab ${active === "posts" ? "active" : ""}" href="#/hocalar/yazilar">Hoca yazıları (${formatNumber(postCount)})</a>
  </div>`;
}

export function facultyView(route) {
  document.title = "Öğretim Üyeleri · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const rutbe = route.query.get("rutbe") || "";
  const postCount = Number(one("SELECT COUNT(*) AS n FROM Yazilar WHERE BaslikID = 8")?.n) || 0;
  const rows = all(`
    SELECT o.*, COALESCE(m.post_count, 0) AS faculty_post_count
    FROM OgretimUyeleri o
    LEFT JOIN (
      SELECT OgrtID, COUNT(*) AS post_count
      FROM Yazilar WHERE BaslikID = 8
      GROUP BY OgrtID
    ) m ON m.OgrtID = o.OgrtID
    ORDER BY o.OgrtRutbeID, o.OgrtIsim
  `);
  const rutbeler = [...new Set(rows.map((row) => display(row.OgrtRutbe)).filter(Boolean))].sort();
  const counts = new Map();
  for (const row of rows) {
    const key = display(row.OgrtRutbe);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const needle = normalizeTr(q);
  const filtered = rows.filter((row) => {
    if (rutbe && display(row.OgrtRutbe) !== rutbe) return false;
    if (!needle) return true;
    return normalizeTr(`${row.OgrtIsim} ${row.OgrtDers} ${row.OgrtRutbe} ${row.OgrtOzgecmis}`).includes(needle);
  });

  return `<div class="page">
    ${pageHead({
      eyebrow: "Akademik kadro",
      title: "Öğretim Üyeleri",
      intro: `${formatNumber(rows.length)} kayıt. Dersler, unvanlar ve emeklilik durumları arşivdeki haliyle gösteriliyor. ${formatNumber(postCount)} hoca yazısı ilgili kayıtlarda gösterilir.`,
    })}
    ${facultyTabs(postCount, "people", rows.length)}
    <form class="filters" data-filter-form data-route="/hocalar">
      ${numberField("q", "İsim veya ders ara", q, "ör. Analiz, Cebir")}
      ${selectField("rutbe", "Unvan", rutbe, [{ value: "", label: "Tüm unvanlar" }, ...rutbeler.map((r) => ({ value: r, label: `${r} (${counts.get(r)})` }))])}
      <button class="button" type="submit">Filtrele</button>
      ${q || rutbe ? `<a class="button secondary" href="#/hocalar">Temizle</a>` : ""}
    </form>
    <p class="result-count">${formatNumber(filtered.length)} öğretim üyesi bulundu.</p>
    ${filtered.length ? `<div class="grid grid-3">${filtered.map(facultyCard).join("")}</div>` : emptyState("Kayıt bulunamadı", "Arama veya unvan filtresini değiştirin.")}
  </div>`;
}

export function facultyPostsView(route) {
  document.title = "Hoca Yazıları · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const rutbe = route.query.get("rutbe") || "";
  const perPage = 20;
  const page = Math.max(1, Number(route.query.get("page")) || 1);
  const peopleCount = Number(one("SELECT COUNT(*) AS n FROM OgretimUyeleri")?.n) || 0;

  const rows = all(`
    SELECT z.*, y.Nick, y.YazarAdi, o.OgrtID AS HocaID, o.OgrtIsim, o.OgrtRutbe
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    JOIN OgretimUyeleri o ON o.OgrtID = z.OgrtID
    WHERE z.BaslikID = 8
    ORDER BY z.YaziTarih DESC, z.YaziID DESC
  `);
  const rutbeler = [...new Set(rows.map((row) => display(row.OgrtRutbe)).filter(Boolean))].sort();
  const counts = new Map();
  for (const row of rows) {
    const key = display(row.OgrtRutbe);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const needle = normalizeTr(q);
  const filtered = rows.filter((row) => {
    if (rutbe && display(row.OgrtRutbe) !== rutbe) return false;
    if (!needle) return true;
    return normalizeTr(`${row.YaziIcerik} ${row.Nick} ${row.YazarAdi} ${row.OgrtIsim} ${row.OgrtRutbe}`).includes(needle);
  });
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const hrefFor = (p) => buildHash("/hocalar/yazilar", { q, rutbe, page: p === 1 ? "" : p });

  return `<div class="page">
    ${pageHead({
      eyebrow: "Akademik hatıralar",
      title: "Hoca Yazıları",
      intro: `${formatNumber(rows.length)} yazı, ${formatNumber(new Set(rows.map((row) => row.HocaID)).size)} öğretim üyesine bağlı. Bu mesajlar “ögr. üye.” başlığındaki OgrtID eşleşmesiyle ilgili hocaların sayfalarına taşındı.`,
    })}
    ${facultyTabs(rows.length, "posts", peopleCount)}
    <form class="filters" data-filter-form data-route="/hocalar/yazilar">
      ${numberField("q", "Yazı veya hoca ara", q, "mesaj, yazar veya hoca ismi")}
      ${selectField("rutbe", "Unvan", rutbe, [{ value: "", label: "Tüm unvanlar" }, ...rutbeler.map((r) => ({ value: r, label: `${r} (${counts.get(r)})` }))])}
      <button class="button" type="submit">Filtrele</button>
      ${q || rutbe ? `<a class="button secondary" href="#/hocalar/yazilar">Temizle</a>` : ""}
    </form>
    <p class="result-count">${formatNumber(total)} yazı bulundu.</p>
    ${slice.length
      ? `<div class="post-list">${slice.map((post) => postCard(post, { excerpt: true })).join("")}</div>`
      : emptyState("Yazı bulunamadı", "Arama veya unvan filtresini değiştirin.")}
    ${pagination(safePage, totalPages, hrefFor)}
    ${pageInfo(safePage, totalPages, total, "yazı")}
  </div>`;
}

export function facultyDetailView(route) {
  const id = Number(route.parts[1]);
  const row = one("SELECT * FROM OgretimUyeleri WHERE OgrtID = ?", [id]);
  if (!row) {
    document.title = "Öğretim üyesi bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Kayıt bulunamadı", "Bu öğretim üyesi numarası veritabanında yok.")}</div>`;
  }
  const name = display(row.OgrtIsim) || `Öğretim üyesi ${row.OgrtID}`;
  document.title = `${name} · Öğretim üyesi · istanbulmatematik`;
  const theses = all("SELECT * FROM Tezler WHERE OgrtID = ? ORDER BY TezYili DESC", [id]);
  const messages = all(`
    SELECT z.*, y.Nick, y.YazarAdi, o.OgrtID AS HocaID, o.OgrtIsim
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    JOIN OgretimUyeleri o ON o.OgrtID = z.OgrtID
    WHERE z.BaslikID = 8 AND z.OgrtID = ?
    ORDER BY z.YaziTarih ASC, z.YaziID ASC
  `, [id]);

  return `<div class="page">
    ${breadcrumbs([{ href: "#/hocalar", label: "Öğretim Üyeleri" }, { label: name }])}
    <div class="detail-layout">
      <div class="detail-main">
        <div class="card card-pad">
          <header class="profile-head">
            ${avatar(name, row.OgrtID, "xl")}
            <div>
              <p class="eyebrow" style="margin-bottom:4px">${esc(display(row.OgrtRutbe) || "Öğretim üyesi")}</p>
              <h1 style="font-family:var(--font-display);font-size:clamp(30px,4vw,44px);margin:0">${esc(name)}</h1>
              <div class="profile-actions">
                ${statusBadge(row.OgrtAktif, "aktif", "arşivde gizli")}
                ${Number(row.OgrtEmekli) === 1 ? `<span class="badge archive">emekli</span>` : ""}
                ${messages.length ? `<a class="button secondary small" href="#/hocalar/yazilar?q=${encodeURIComponent(name)}">${formatNumber(messages.length)} hoca yazısı</a>` : ""}
              </div>
            </div>
          </header>
          <dl class="kv">
            <dt>Unvan</dt><dd>${esc(display(row.OgrtRutbe) || "—")}</dd>
            <dt>Dersler</dt><dd style="white-space:pre-wrap">${esc(display(row.OgrtDers) || "—")}</dd>
            <dt>Doğum</dt><dd>${formatBirthMonth(row.OgrtDogumTarihi)}</dd>
            <dt>Emeklilik</dt><dd>${Number(row.OgrtEmekli) === 1 ? "Emekli" : "Aktif"}</dd>
            <dt>Görsel</dt><dd class="mono">${esc(display(row.OgrtResim) || "—")}</dd>
            <dt>Fotoğraf</dt><dd>${Number(row.OgrtResimAktif) === 1 ? "Aktif" : "Kapalı"}</dd>
          </dl>
          <div class="section" style="margin-top:24px">
            <div class="section-head"><h2 class="section-title">Özgeçmiş</h2></div>
            <p style="white-space:pre-wrap">${esc(display(row.OgrtOzgecmis) || "Özgeçmiş kaydı yok.")}</p>
          </div>
        </div>

        ${messages.length ? `<section class="section">
          <div class="section-head">
            <h2 class="section-title">Hoca yazıları <span class="muted" style="font-family:var(--font-body);font-size:14px">(${formatNumber(messages.length)})</span></h2>
            <a class="section-link" href="#/hocalar/yazilar">Tüm hoca yazıları →</a>
          </div>
          <div class="post-list">${messages.map((message) => postCard(message, { showFaculty: false })).join("")}</div>
        </section>` : ""}

        ${theses.length ? `<section class="section">
          <div class="section-head"><h2 class="section-title">İlgili tezler</h2><a class="section-link" href="#/tezler">Tüm tezler →</a></div>
          <div class="grid grid-2">${theses.map(thesisCard).join("")}</div>
        </section>` : ""}
      </div>
      <aside class="detail-side">
        <div class="panel">
          <div class="panel-head">Hoca yazıları</div>
          <div class="panel-body">
            ${messages.length
              ? `<p class="small muted" style="margin-bottom:10px">${formatNumber(messages.length)} mesaj bu kayda bağlı.</p><a class="button secondary small" href="#/hocalar/yazilar?q=${encodeURIComponent(name)}">Yazıları filtrele</a>`
              : `<p class="small muted" style="margin-bottom:0">Bu kayda bağlı hoca yazısı yok.</p>`}
          </div>
        </div>
        <div class="panel">
          <div class="panel-head">Arşiv notu</div>
          <div class="panel-body">
            <p class="small muted">Orijinal fotoğraf dosyası yedekte yok. Görsel alanı yalnızca dosya adını gösterir.</p>
            ${photoPlaceholder(name, row.OgrtID, "fotoğraf arşivde yok")}
          </div>
        </div>
      </aside>
    </div>
  </div>`;
}
