import { all, one } from "../db.js";
import {
  avatar,
  breadcrumbs,
  buildHash,
  display,
  emptyState,
  esc,
  formatBirthMonth,
  formatDate,
  formatNumber,
  normalizeTr,
  pageHead,
  pageInfo,
  pagination,
  badge,
  statusBadge,
} from "../ui.js";
import { numberField, postCard, selectField, yearbookTile } from "./common.js";

function yearbookTabs(postCount, active = "people", peopleCount = 0) {
  return `<div class="tabs">
    <a class="tab ${active === "people" ? "active" : ""}" href="#/yillik">Kişiler (${formatNumber(peopleCount)})</a>
    <a class="tab ${active === "posts" ? "active" : ""}" href="#/yillik/yazilar">Yıllık yazıları (${formatNumber(postCount)})</a>
  </div>`;
}

export function yearbookView(route) {
  document.title = "Yıllık · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const year = route.query.get("yil") || "";
  const perPage = 60;
  const page = Math.max(1, Number(route.query.get("page")) || 1);
  const postCount = Number(one("SELECT COUNT(*) AS n FROM Yazilar WHERE BaslikID = 5")?.n) || 0;

  const rows = all(`
    SELECT y.*, COALESCE(m.post_count, 0) AS yillik_post_count
    FROM Yillik y
    LEFT JOIN (
      SELECT trim(YillikNo) AS no, COUNT(*) AS post_count
      FROM Yazilar WHERE BaslikID = 5
      GROUP BY trim(YillikNo)
    ) m ON m.no = trim(y.YillikNo)
    ORDER BY y.YillikSene DESC, y.YillikIsim COLLATE NOCASE
  `);
  const years = [...new Set(rows.map((row) => display(row.YillikSene)).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const yearCounts = new Map();
  for (const row of rows) {
    const y = display(row.YillikSene);
    yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
  }
  const needle = normalizeTr(q);
  const filtered = rows.filter((row) => {
    if (year && display(row.YillikSene) !== year) return false;
    if (!needle) return true;
    return normalizeTr(`${row.YillikIsim} ${row.YillikSene} ${row.YillikNo} ${row.Mezun}`).includes(needle);
  });
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const hrefFor = (p) => buildHash("/yillik", { q, yil: year, page: p === 1 ? "" : p });

  return `<div class="page">
    ${pageHead({
      eyebrow: "1983 – 2008",
      title: "Yıllık",
      intro: `${formatNumber(rows.length)} kayıt. Sınıf yılına göre filtreleyin, isim veya okul numarasıyla arayın. ${formatNumber(postCount)} yıllık yazısı ilgili kişilerin kayıtlarında gösterilir.`,
    })}
    ${yearbookTabs(postCount, "people", rows.length)}
    <form class="filters" data-filter-form data-route="/yillik">
      ${numberField("q", "İsim / okul no", q, "ör. 0401080100")}
      ${selectField("yil", "Sınıf yılı", year, [{ value: "", label: "Tüm yıllar" }, ...years.map((y) => ({ value: y, label: `${y} (${yearCounts.get(y)})` }))])}
      <button class="button" type="submit">Filtrele</button>
      ${q || year ? `<a class="button secondary" href="#/yillik">Temizle</a>` : ""}
    </form>
    <div class="chips">
      <a class="chip ${!year ? "active" : ""}" href="${buildHash("/yillik", { q })}">Tümü</a>
      ${years.map((y) => `<a class="chip ${year === y ? "active" : ""}" href="${buildHash("/yillik", { q, yil: y })}">${esc(y)}</a>`).join("")}
    </div>
    <p class="result-count">${formatNumber(total)} kayıt bulundu.</p>
    ${slice.length ? `<div class="year-grid">${slice.map(yearbookTile).join("")}</div>` : emptyState("Kayıt bulunamadı", "Arama veya yıl filtresini değiştirin.")}
    ${pagination(safePage, totalPages, hrefFor)}
    ${pageInfo(safePage, totalPages, total, "kayıt")}
  </div>`;
}

export function yearbookPostsView(route) {
  document.title = "Yıllık Yazıları · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const year = route.query.get("yil") || "";
  const perPage = 20;
  const page = Math.max(1, Number(route.query.get("page")) || 1);

  const peopleCount = Number(one("SELECT COUNT(*) AS n FROM Yillik")?.n) || 0;

  const rows = all(`
    SELECT z.*, y.Nick, y.YazarAdi, yl.YillikID, yl.YillikIsim, yl.YillikSene
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    JOIN Yillik yl ON trim(yl.YillikNo) = trim(z.YillikNo)
    WHERE z.BaslikID = 5
    ORDER BY z.YaziTarih DESC, z.YaziID DESC
  `);
  const years = [...new Set(rows.map((row) => display(row.YillikSene)).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const yearCounts = new Map();
  for (const row of rows) {
    const y = display(row.YillikSene);
    yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
  }
  const needle = normalizeTr(q);
  const filtered = rows.filter((row) => {
    if (year && display(row.YillikSene) !== year) return false;
    if (!needle) return true;
    return normalizeTr(`${row.YaziIcerik} ${row.Nick} ${row.YazarAdi} ${row.YillikIsim}`).includes(needle);
  });
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const hrefFor = (p) => buildHash("/yillik/yazilar", { q, yil: year, page: p === 1 ? "" : p });

  return `<div class="page">
    ${pageHead({
      eyebrow: "Yıllık hatıraları",
      title: "Yıllık Yazıları",
      intro: `${formatNumber(rows.length)} yazı, ${formatNumber(new Set(rows.map((row) => row.YillikID)).size)} yıllık kaydına bağlı. Bu mesajlar “yıllık” başlığındaki YillikNo eşleşmesiyle ilgili kişilerin sayfalarına taşındı.`,
    })}
    ${yearbookTabs(rows.length, "posts", peopleCount)}
    <form class="filters" data-filter-form data-route="/yillik/yazilar">
      ${numberField("q", "Yazı veya kişi ara", q, "mesaj, yazar veya yıllık ismi")}
      ${selectField("yil", "Sınıf yılı", year, [{ value: "", label: "Tüm yıllar" }, ...years.map((y) => ({ value: y, label: `${y} (${yearCounts.get(y)})` }))])}
      <button class="button" type="submit">Filtrele</button>
      ${q || year ? `<a class="button secondary" href="#/yillik/yazilar">Temizle</a>` : ""}
    </form>
    <div class="chips">
      <a class="chip ${!year ? "active" : ""}" href="${buildHash("/yillik/yazilar", { q })}">Tümü</a>
      ${years.map((y) => `<a class="chip ${year === y ? "active" : ""}" href="${buildHash("/yillik/yazilar", { q, yil: y })}">${esc(y)}</a>`).join("")}
    </div>
    <p class="result-count">${formatNumber(total)} yazı bulundu.</p>
    ${slice.length
      ? `<div class="post-list">${slice.map((post) => postCard(post, { excerpt: true })).join("")}</div>`
      : emptyState("Yazı bulunamadı", "Arama veya yıl filtresini değiştirin.")}
    ${pagination(safePage, totalPages, hrefFor)}
    ${pageInfo(safePage, totalPages, total, "yazı")}
  </div>`;
}

export function yearbookEntryView(route) {
  const id = Number(route.parts[1]);
  const row = one("SELECT * FROM Yillik WHERE YillikID = ?", [id]);
  if (!row) {
    document.title = "Yıllık kaydı bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Kayıt bulunamadı", "Bu yıllık numarası veritabanında yok.")}</div>`;
  }
  const name = display(row.YillikIsim) || "İsimsiz kayıt";
  document.title = `${name} · Yıllık · istanbulmatematik`;
  const previous = one("SELECT YillikID, YillikIsim FROM Yillik WHERE YillikSene = ? AND YillikID < ? ORDER BY YillikID DESC LIMIT 1", [row.YillikSene, row.YillikID]);
  const next = one("SELECT YillikID, YillikIsim FROM Yillik WHERE YillikSene = ? AND YillikID > ? ORDER BY YillikID ASC LIMIT 1", [row.YillikSene, row.YillikID]);
  const messages = all(`
    SELECT z.*, y.Nick, y.YazarAdi, yl.YillikID, yl.YillikIsim
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    JOIN Yillik yl ON trim(yl.YillikNo) = trim(z.YillikNo)
    WHERE z.BaslikID = 5 AND trim(z.YillikNo) = ?
    ORDER BY z.YaziTarih ASC, z.YaziID ASC
  `, [display(row.YillikNo)]);

  return `<div class="page">
    ${breadcrumbs([{ href: "#/yillik", label: "Yıllık" }, { label: name }])}
    <div class="detail-layout">
      <div class="detail-main">
        <div class="card card-pad">
          <header class="profile-head">
            ${avatar(name, row.YillikID, "xl")}
            <div>
              <p class="eyebrow" style="margin-bottom:4px">${esc(display(row.YillikSene))} sınıfı</p>
              <h1 style="font-family:var(--font-display);font-size:clamp(30px,4vw,44px);margin:0">${esc(name)}</h1>
              <div class="profile-actions">
                ${badge(display(row.Mezun) || "Mezuniyet bilinmiyor", display(row.Mezun) === "Evet" ? "active" : "archive")}
                ${statusBadge(row.YillikAktif, "yayında", "arşivde gizli")}
                ${messages.length ? `<a class="button secondary small" href="#/yillik/yazilar?q=${encodeURIComponent(name)}">${formatNumber(messages.length)} yıllık yazısı</a>` : ""}
              </div>
            </div>
          </header>
          <div class="notice">
            Bu kayıt bir yıllık girişidir. Orijinal fotoğraf dosyası arşivde bulunmadığı için
            monogram gösteriliyor.
          </div>
          <dl class="kv">
            <dt>Sınıf</dt><dd>${esc(display(row.YillikSene) || "—")}</dd>
            <dt>Okul no</dt><dd>${esc(display(row.YillikNo) || "—")}</dd>
            <dt>Doğum</dt><dd>${formatBirthMonth(row.YillikDogum)}</dd>
            <dt>Mezun</dt><dd>${esc(display(row.Mezun) || "—")}</dd>
            <dt>Görsel</dt><dd class="mono">${esc(display(row.YillikResim) || "—")}</dd>
          </dl>
          <div class="card-meta">
            ${previous ? `<a href="#/yillik/${previous.YillikID}">← ${esc(display(previous.YillikIsim) || "önceki")}</a>` : ""}
            ${next ? `<a href="#/yillik/${next.YillikID}">${esc(display(next.YillikIsim) || "sonraki")} →</a>` : ""}
            <a href="#/yillik?yil=${encodeURIComponent(display(row.YillikSene))}">${esc(display(row.YillikSene))} sınıfı</a>
          </div>
        </div>

        ${messages.length ? `<section class="section">
          <div class="section-head">
            <h2 class="section-title">Yıllık yazıları <span class="muted" style="font-family:var(--font-body);font-size:14px">(${formatNumber(messages.length)})</span></h2>
            <a class="section-link" href="#/yillik/yazilar">Tüm yıllık yazıları →</a>
          </div>
          <div class="post-list">${messages.map((message) => postCard(message, { showYearbook: false })).join("")}</div>
        </section>` : ""}
      </div>
      <aside class="detail-side">
        <div class="panel">
          <div class="panel-head">Yıllık bilgisi</div>
          <div class="panel-body">
            <p class="small muted">Yıllık, 1983–2008 arası mezunları ve öğrencileri bir araya getiren kayıtları içerir.</p>
            <a class="button secondary small" href="#/yillik">Tüm yıllığa dön</a>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head">Yıllık yazıları</div>
          <div class="panel-body">
            ${messages.length
              ? `<p class="small muted" style="margin-bottom:10px">${formatNumber(messages.length)} mesaj bu kayda bağlı.</p><a class="button secondary small" href="#/yillik/yazilar?q=${encodeURIComponent(name)}">Yazıları filtrele</a>`
              : `<p class="small muted" style="margin-bottom:0">Bu kayda bağlı yıllık yazısı yok.</p>`}
          </div>
        </div>
        <div class="panel">
          <div class="panel-head">Aynı sınıftan</div>
          <div class="panel-body">
            ${all("SELECT YillikID, YillikIsim FROM Yillik WHERE YillikSene = ? AND YillikID <> ? ORDER BY YillikIsim LIMIT 6", [row.YillikSene, row.YillikID])
              .map((p) => `<a class="mini-person" href="#/yillik/${p.YillikID}" style="margin-bottom:8px">${avatar(display(p.YillikIsim), p.YillikID, "sm")}<span><strong>${esc(display(p.YillikIsim) || "İsimsiz")}</strong><small>${esc(display(row.YillikSene))}</small></span></a>`)
              .join("")}
          </div>
        </div>
      </aside>
    </div>
  </div>`;
}
