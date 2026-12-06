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
  statusBadge,
} from "../ui.js";
import { authorName, numberField, personRow, postCard } from "./common.js";

export function authorsView(route) {
  document.title = "Yazarlar · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const perPage = 48;
  const page = Math.max(1, Number(route.query.get("page")) || 1);
  const needle = normalizeTr(q);

  const rows = all(`
    SELECT y.*, COUNT(z.YaziID) AS post_count,
           MAX(z.YaziTarih) AS last_date,
           SUM(CASE WHEN z.YaziAktif = 1 THEN 1 ELSE 0 END) AS active_count
    FROM Yazarlar y
    LEFT JOIN Yazilar z ON z.YazarID = y.YazarID
    GROUP BY y.YazarID
    ORDER BY post_count DESC, y.Nick COLLATE NOCASE
  `);
  const filtered = needle
    ? rows.filter((row) => normalizeTr(`${row.Nick} ${row.YazarAdi} ${row.YazarHakkinda}`).includes(needle))
    : rows;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const writers = rows.filter((row) => row.post_count > 0).length;
  const hrefFor = (p) => buildHash("/yazarlar", { q, page: p === 1 ? "" : p });

  return `<div class="page">
    ${pageHead({
      eyebrow: "Topluluk",
      title: "Yazarlar",
      intro: `${formatNumber(rows.length)} herkese açık yazar profili; ${formatNumber(writers)} kişi en az bir yazı yazmış. Arama nick, isim ve profil açıklamasında çalışır.`,
    })}
    <form class="filters" data-filter-form data-route="/yazarlar">
      ${numberField("q", "Yazar ara", q, "nick, isim veya açıklama")}
      <button class="button" type="submit">Ara</button>
      ${q ? `<a class="button secondary" href="#/yazarlar">Temizle</a>` : ""}
    </form>
    <p class="result-count">${formatNumber(total)} yazar bulundu.</p>
    <div class="grid grid-3">${slice.map((row) => personRow(row)).join("")}</div>
    ${pagination(safePage, totalPages, hrefFor)}
    ${pageInfo(safePage, totalPages, total, "yazar")}
  </div>`;
}

export function authorView(route) {
  const id = Number(route.parts[1]);
  const author = one("SELECT * FROM Yazarlar WHERE YazarID = ?", [id]);
  if (!author) {
    document.title = "Yazar bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Yazar bulunamadı", "Bu yazar numarası veritabanında yok.")}</div>`;
  }

  const name = authorName(author);
  document.title = `${name} · istanbulmatematik arşivi`;
  const stats = one(`
    SELECT COUNT(*) AS post_count,
           SUM(CASE WHEN YaziAktif = 1 THEN 1 ELSE 0 END) AS active_count,
           MIN(YaziTarih) AS first_date,
           MAX(YaziTarih) AS last_date
    FROM Yazilar WHERE YazarID = ?
  `, [id]) ?? {};
  const totalPosts = Number(stats.post_count) || 0;
  const topicCount = Number(one("SELECT COUNT(DISTINCT BaslikID) AS n FROM Yazilar WHERE YazarID = ?", [id])?.n) || 0;
  const yearbook = author.YazarAdi
    ? all("SELECT * FROM Yillik WHERE trim(YillikIsim) = ? ORDER BY YillikSene", [display(author.YazarAdi)])
    : [];

  const perPage = 20;
  const totalPages = Math.max(1, Math.ceil(totalPosts / perPage));
  const page = Math.min(Math.max(1, Number(route.query.get("page")) || 1), totalPages);
  const offset = (page - 1) * perPage;
  const posts = totalPosts
    ? all(`
        SELECT z.*, y.Nick, y.YazarAdi, b.BaslikAdi, yl.YillikID, yl.YillikIsim,
               o.OgrtID AS HocaID, o.OgrtIsim
        FROM Yazilar z
        LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
        LEFT JOIN Basliklar b ON b.BaslikID = z.BaslikID
        LEFT JOIN Yillik yl ON z.BaslikID = 5 AND trim(yl.YillikNo) = trim(z.YillikNo)
        LEFT JOIN OgretimUyeleri o ON z.BaslikID = 8 AND o.OgrtID = z.OgrtID
        WHERE z.YazarID = ?
        ORDER BY z.YaziTarih DESC, z.YaziID DESC
        LIMIT ? OFFSET ?
      `, [id, perPage, offset])
    : [];
  const hrefFor = (p) => buildHash(`/yazar/${id}`, { page: p === 1 ? "" : p });
  const topicsHref = buildHash("/konular", { yazar: id });

  return `<div class="page">
    ${breadcrumbs([{ href: "#/yazarlar", label: "Yazarlar" }, { label: name }])}
    <div id="kimlik">
      <div id="kimlik_resim">${avatar(name, author.YazarID, "xl")}</div>
      <div id="kimlik_adsoyad">${esc(name)}</div>
      <div id="kimlik_fakulte">İstanbul Üniversitesi</div>
      <div id="kimlik_bolum">Matematik Bölümü</div>
      <div id="kimlik_ogrno">${esc(display(author.OkulNo) || "—")}</div>
      <div id="kimlik_dogum">${formatBirthMonth(author.DogumTarihi)}</div>
      <div id="kimlik_mezuniyet">${yearbook.length ? esc(display(yearbook[0].YillikSene)) : "—"}</div>
    </div>
    <div class="profile-actions" style="margin:10px 0 12px">
      <a class="button secondary small" href="${topicsHref}">Konular (${formatNumber(topicCount)})</a>
      <a class="button secondary small" href="#/yazarlar">Tüm yazarlar</a>
    </div>

    <div class="stat-row">
      <div class="stat-box"><strong>${formatNumber(totalPosts)}</strong><span>yazı</span></div>
      <div class="stat-box"><strong>${formatNumber(topicCount)}</strong><span>konu</span></div>
      <div class="stat-box"><strong>${formatNumber(yearbook.length)}</strong><span>yıllık eşleşmesi</span></div>
      <div class="stat-box"><strong>${esc(display(author.Nick))}</strong><span>nick</span></div>
    </div>

    <div class="detail-layout">
      <div class="detail-main">
        <div class="panel">
          <div class="panel-head">Hakkında</div>
          <div class="panel-body">
            <p style="white-space:pre-wrap;margin-bottom:0">${esc(display(author.YazarHakkinda) || "Profil açıklaması yok.")}</p>
          </div>
        </div>
        <div class="section" style="margin-top:24px">
          <div class="section-head">
            <h2 class="section-title">Yazıları <span class="muted" style="font-family:var(--font-body);font-size:14px">(${formatNumber(totalPosts)})</span></h2>
            <a class="section-link" href="${topicsHref}">Konular (${formatNumber(topicCount)}) →</a>
          </div>
          <div class="post-list">${posts.length ? posts.map((post) => postCard(post, { showTopic: true, excerpt: true })).join("") : emptyState("Henüz yazı yok")}</div>
          ${pagination(page, totalPages, hrefFor)}
          ${pageInfo(page, totalPages, totalPosts, "yazı")}
        </div>
      </div>
      <aside class="detail-side">
        <div class="panel">
          <div class="panel-head">Profil bilgileri</div>
          <div class="panel-body">
            <dl class="kv">
              <dt>Nick</dt><dd>@${esc(display(author.Nick))}</dd>
              <dt>Okul no</dt><dd>${esc(display(author.OkulNo) || "—")}</dd>
              <dt>Doğum</dt><dd>${formatBirthMonth(author.DogumTarihi)}</dd>
              <dt>Katılım</dt><dd>${formatBirthMonth(author.YazarKayitTarihi)}</dd>
              <dt>Durum</dt><dd>${statusBadge(author.YazarAktif, "aktif", "pasif")}</dd>
            </dl>
          </div>
        </div>
        ${yearbook.length ? `<div class="panel">
          <div class="panel-head">Yıllıkta aynı isim</div>
          <div class="panel-body">
            ${yearbook.map((row) => `<a class="mini-person" href="#/yillik/${row.YillikID}" style="margin-bottom:10px">
              ${avatar(display(row.YillikIsim), row.YillikID, "sm")}
              <span><strong>${esc(display(row.YillikIsim) || "İsimsiz kayıt")}</strong><small>${esc(display(row.YillikSene))} · ${esc(display(row.Mezun) || "—")}</small></span>
            </a>`).join("")}
          </div>
        </div>` : ""}
      </aside>
    </div>
  </div>`;
}
