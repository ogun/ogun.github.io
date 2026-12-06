import { all, one, scalar } from "../db.js";
import {
  avatar,
  breadcrumbs,
  buildHash,
  display,
  emptyState,
  esc,
  formatDate,
  formatNumber,
  pageHead,
  pageInfo,
  pagination,
  statusBadge,
} from "../ui.js";
import { authorName, postCard, topicCard } from "./common.js";

function setTitle(title) {
  document.title = `${title} · istanbulmatematik`;
}

export function topicsView(route) {
  const authorId = Number(route.query.get("yazar")) || null;
  const author = authorId ? one("SELECT * FROM Yazarlar WHERE YazarID = ?", [authorId]) : null;
  if (authorId && !author) {
    document.title = "Yazar bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Yazar bulunamadı", "Bu yazar numarası veritabanında yok.")}</div>`;
  }
  const name = author ? authorName(author) : "";
  document.title = author ? `${name} · Konular` : "Konular · istanbulmatematik arşivi";

  const topics = author
    ? all(`
        SELECT b.BaslikID, b.BaslikAdi, b.BaslikAktif, b.BaslikSiraID,
               COUNT(z.YaziID) AS post_count,
               SUM(CASE WHEN z.YaziAktif = 1 THEN 1 ELSE 0 END) AS active_count,
               MAX(z.YaziTarih) AS last_date,
               ? AS last_nick
        FROM Basliklar b
        JOIN Yazilar z ON z.BaslikID = b.BaslikID AND z.YazarID = ?
        GROUP BY b.BaslikID
        ORDER BY post_count DESC, b.BaslikSiraID
      `, [display(author.Nick), authorId])
    : all(`
        SELECT b.BaslikID, b.BaslikAdi, b.BaslikAktif, b.BaslikSiraID,
               COUNT(z.YaziID) AS post_count,
               SUM(CASE WHEN z.YaziAktif = 1 THEN 1 ELSE 0 END) AS active_count,
               MAX(z.YaziTarih) AS last_date,
               (SELECT y.Nick
                  FROM Yazilar z2
                  LEFT JOIN Yazarlar y ON y.YazarID = z2.YazarID
                 WHERE z2.BaslikID = b.BaslikID
                 ORDER BY z2.YaziTarih DESC LIMIT 1) AS last_nick
        FROM Basliklar b
        LEFT JOIN Yazilar z ON z.BaslikID = b.BaslikID
        GROUP BY b.BaslikID
        ORDER BY b.BaslikSiraID
      `);
  const total = topics.reduce((sum, row) => sum + Number(row.post_count), 0);

  return `<div class="page">
    ${pageHead({
      eyebrow: author ? "Yazarın başlıkları" : "Forum arşivi",
      title: author ? `${name} · Konular` : "Konular",
      intro: author
        ? `${name} tarafından yazılan ${formatNumber(topics.length)} başlık, ${formatNumber(total)} yazı. Bu sayfa yalnızca bu yazarın başlıklarını gösterir.`
        : `${formatNumber(topics.length)} başlık, ${formatNumber(total)} yazı. Arşiv başlıkları da gizlenmeden gösterilir.`,
      aside: author ? `<div class="card-meta" style="margin:0;padding:0;border:0"><a class="button secondary small" href="#/yazar/${authorId}">Profili aç</a><a class="button secondary small" href="#/konular">Tüm konular</a></div>` : "",
    })}
    ${author ? `<div class="notice"><strong>${esc(name)}</strong> filtresi etkin. Başlık kartları yalnızca bu yazarın yazdığı mesajları gösterecek şekilde açılır.</div>` : ""}
    ${topics.length ? `<div class="grid grid-4">${topics.map((topic) => topicCard(topic, { authorId })).join("")}</div>` : emptyState("Bu yazarın başlığı yok", "Yazarın herkese açık arşivde yazısı bulunmuyor.")}
  </div>`;
}

export function topicView(route) {
  const id = Number(route.parts[1]);
  const requestedAuthorId = Number(route.query.get("yazar")) || null;
  const filterAuthor = requestedAuthorId ? one("SELECT * FROM Yazarlar WHERE YazarID = ?", [requestedAuthorId]) : null;
  if (requestedAuthorId && !filterAuthor) {
    document.title = "Yazar bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Yazar bulunamadı", "Bu yazar numarası veritabanında yok.")}</div>`;
  }

  const topic = one(`
    SELECT b.*, COUNT(z.YaziID) AS post_count,
           SUM(CASE WHEN z.YaziAktif = 1 THEN 1 ELSE 0 END) AS active_count,
           MIN(z.YaziTarih) AS first_date, MAX(z.YaziTarih) AS last_date
    FROM Basliklar b
    LEFT JOIN Yazilar z ON z.BaslikID = b.BaslikID
    WHERE b.BaslikID = ?
    GROUP BY b.BaslikID
  `, [id]);
  if (!topic) {
    document.title = "Başlık bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Başlık bulunamadı", "Bu başlık numarası veritabanında yok.")}</div>`;
  }

  const title = display(topic.BaslikAdi) || `Başlık ${topic.BaslikID}`;
  const filterName = filterAuthor ? authorName(filterAuthor) : "";
  setTitle(filterAuthor ? `${title} · ${filterName}` : title);
  const perPage = 25;
  const sort = route.query.get("sort") === "asc" ? "asc" : "desc";
  const filteredStats = filterAuthor
    ? one("SELECT COUNT(*) AS post_count, MIN(YaziTarih) AS first_date, MAX(YaziTarih) AS last_date FROM Yazilar WHERE BaslikID = ? AND YazarID = ?", [id, requestedAuthorId])
    : null;
  const total = Number(filterAuthor ? filteredStats?.post_count : scalar("SELECT COUNT(*) FROM Yazilar WHERE BaslikID = ?", [id])) || 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, Number(route.query.get("page")) || 1), totalPages);
  const offset = (page - 1) * perPage;
  const order = sort === "asc" ? "ASC" : "DESC";
  const where = filterAuthor ? "z.BaslikID = ? AND z.YazarID = ?" : "z.BaslikID = ?";
  const params = filterAuthor ? [id, requestedAuthorId, perPage, offset] : [id, perPage, offset];

  const posts = all(`
    SELECT z.*, y.Nick, y.YazarAdi, b.BaslikAdi, yl.YillikID, yl.YillikIsim, o.OgrtID AS HocaID, o.OgrtIsim
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    LEFT JOIN Basliklar b ON b.BaslikID = z.BaslikID
    LEFT JOIN Yillik yl ON z.BaslikID = 5 AND trim(yl.YillikNo) = trim(z.YillikNo)
    LEFT JOIN OgretimUyeleri o ON z.BaslikID = 8 AND o.OgrtID = z.OgrtID
    WHERE ${where}
    ORDER BY z.YaziTarih ${order}, z.YaziID ${order}
    LIMIT ? OFFSET ?
  `, params);

  const hrefFor = (p) => buildHash(`/konu/${id}`, { yazar: requestedAuthorId, page: p === 1 ? "" : p, sort: sort === "desc" ? "" : sort });
  const sortLink = (value) => buildHash(`/konu/${id}`, { yazar: requestedAuthorId, sort: value === "desc" ? "" : value });
  const active = Number(topic.BaslikAktif) === 1;
  const firstDate = filterAuthor ? filteredStats?.first_date : topic.first_date;
  const lastDate = filterAuthor ? filteredStats?.last_date : topic.last_date;

  return `<div class="page">
    ${breadcrumbs([{ href: "#/konular", label: "Konular" }, ...(filterAuthor ? [{ href: `#/konular?yazar=${requestedAuthorId}`, label: filterName }, { label: title }] : [{ label: title }])])}
    ${pageHead({
      eyebrow: filterAuthor ? `Yazar filtresi · Başlık #${topic.BaslikID}` : `Başlık #${topic.BaslikID}`,
      title,
      intro: filterAuthor
        ? `${filterName} tarafından yazılan ${formatNumber(total)} yazı · ${formatDate(firstDate)} – ${formatDate(lastDate)}`
        : `${formatNumber(total)} yazı${Number(topic.active_count) !== total ? ` (${formatNumber(topic.active_count)} yayında)` : ""} · ${formatDate(firstDate)} – ${formatDate(lastDate)}`,
      aside: `<div class="card-meta" style="margin:0;padding:0;border:0">${statusBadge(active, "aktif başlık", "arşiv başlığı")}<a class="badge ${sort === "desc" ? "active" : ""}" href="${sortLink("desc")}">en yeni</a><a class="badge ${sort === "asc" ? "active" : ""}" href="${sortLink("asc")}">en eski</a></div>`,
    })}
    ${filterAuthor ? `<div class="notice"><strong>${esc(filterName)}</strong> tarafından yazılan yazılar gösteriliyor. <a href="#/konu/${id}">Tüm başlık yazıları</a> · <a href="#/konular?yazar=${requestedAuthorId}">Yazarın konuları</a></div>` : ""}
    ${!active ? `<div class="notice">Bu başlık arşiv durumunda. İçindeki yazılar yine de görüntülenebilir.</div>` : ""}
    ${id === 5 ? `<div class="notice">Bu başlıktaki yazılar <a href="#/yillik/yazilar">yıllık yazıları</a> sayfasında ve ilgili kişilerin yıllık kayıtlarında da gösterilir.</div>` : ""}
    ${id === 8 ? `<div class="notice">Bu başlıktaki yazılar <a href="#/hocalar/yazilar">öğretim üyesi yazıları</a> sayfasında ve ilgili hocaların kayıtlarında da gösterilir.</div>` : ""}
    <div class="post-list">${posts.length ? posts.map((post) => postCard(post)).join("") : emptyState(filterAuthor ? "Bu yazarın bu başlıkta yazısı yok" : "Bu başlıkta yazı yok")}</div>
    ${pagination(page, totalPages, hrefFor)}
    ${pageInfo(page, totalPages, total, "yazı")}
  </div>`;
}

export function postView(route) {
  const id = Number(route.parts[1]);
  const post = one(`
    SELECT z.*, y.Nick, y.YazarAdi, y.YazarKayitTarihi, y.YazarHakkinda,
           b.BaslikAdi, yl.YillikID, yl.YillikIsim, o.OgrtID AS HocaID, o.OgrtIsim
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    LEFT JOIN Basliklar b ON b.BaslikID = z.BaslikID
    LEFT JOIN Yillik yl ON z.BaslikID = 5 AND trim(yl.YillikNo) = trim(z.YillikNo)
    LEFT JOIN OgretimUyeleri o ON z.BaslikID = 8 AND o.OgrtID = z.OgrtID
    WHERE z.YaziID = ?
  `, [id]);
  if (!post) {
    document.title = "Yazı bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Yazı bulunamadı", "Bu yazı numarası veritabanında yok.")}</div>`;
  }

  const topicTitle = display(post.BaslikAdi) || `Başlık ${post.BaslikID}`;
  const name = authorName(post);
  setTitle(`${topicTitle} · ${name}`);
  const authorStats = one("SELECT COUNT(*) AS post_count, MAX(YaziTarih) AS last_date FROM Yazilar WHERE YazarID = ?", [post.YazarID]) ?? {};
  const topicStats = one("SELECT COUNT(*) AS post_count, MAX(YaziTarih) AS last_date FROM Yazilar WHERE BaslikID = ?", [post.BaslikID]) ?? {};
  const previous = one(
    "SELECT YaziID, YaziTarih FROM Yazilar WHERE BaslikID = ? AND (YaziTarih < ? OR (YaziTarih = ? AND YaziID < ?)) ORDER BY YaziTarih DESC, YaziID DESC LIMIT 1",
    [post.BaslikID, post.YaziTarih, post.YaziTarih, post.YaziID]
  );
  const next = one(
    "SELECT YaziID, YaziTarih FROM Yazilar WHERE BaslikID = ? AND (YaziTarih > ? OR (YaziTarih = ? AND YaziID > ?)) ORDER BY YaziTarih ASC, YaziID ASC LIMIT 1",
    [post.BaslikID, post.YaziTarih, post.YaziTarih, post.YaziID]
  );

  return `<div class="page">
    ${breadcrumbs([
      { href: "#/konular", label: "Konular" },
      { href: `#/konu/${post.BaslikID}`, label: topicTitle },
      { label: `Yazı #${post.YaziID}` },
    ])}
    <div class="detail-layout">
      <div class="detail-main">
        ${postCard(post, { showTopic: true })}
        <div class="card-meta" style="margin-top:16px;padding-top:0;border:0">
          ${previous ? `<a href="#/yazi/${previous.YaziID}">← önceki yazı</a>` : ""}
          ${next ? `<a href="#/yazi/${next.YaziID}">sonraki yazı →</a>` : ""}
        </div>
      </div>
      <aside class="detail-side">
        <div class="panel">
          <div class="panel-head">Yazar</div>
          <div class="panel-body">
            <div class="mini-person" style="margin-bottom:12px">
              ${avatar(name, post.YazarID, "lg")}
              <span><strong>${esc(name)}</strong><small>@${esc(display(post.Nick))}</small></span>
            </div>
            <p class="small muted">${esc(display(post.YazarHakkinda) || "Profil açıklaması yok.")}</p>
            <dl class="kv">
              <dt>Yazı</dt><dd>${formatNumber(authorStats.post_count)}</dd>
              <dt>Katılım</dt><dd>${formatDate(post.YazarKayitTarihi)}</dd>
              <dt>Son yazı</dt><dd>${formatDate(authorStats.last_date)}</dd>
            </dl>
            <p style="margin:12px 0 0"><a class="button secondary small" href="#/yazar/${post.YazarID}">Profili aç</a></p>
          </div>
        </div>
        ${post.HocaID ? `<div class="panel">
          <div class="panel-head">Öğretim üyesi kaydı</div>
          <div class="panel-body">
            <p style="margin-bottom:10px"><a href="#/hoca/${post.HocaID}">${esc(display(post.OgrtIsim) || "Hoca kaydını aç")}</a></p>
            <p class="small muted">Bu yazı, öğretim üyesi kaydına bağlı bir hatıra mesajıdır.</p>
          </div>
        </div>` : ""}
        ${post.YillikID ? `<div class="panel">
          <div class="panel-head">Yıllık kaydı</div>
          <div class="panel-body">
            <p style="margin-bottom:10px"><a href="#/yillik/${post.YillikID}">${esc(display(post.YillikIsim) || "Yıllık kaydını aç")}</a></p>
            <p class="small muted">Bu yazı, yıllık kaydına bağlı bir hatıra mesajıdır.</p>
          </div>
        </div>` : ""}
        <div class="panel">
          <div class="panel-head">Başlık</div>
          <div class="panel-body">
            <p style="margin-bottom:10px"><a href="#/konu/${post.BaslikID}">${esc(topicTitle)}</a></p>
            <dl class="kv">
              <dt>Yazı</dt><dd>${formatNumber(topicStats.post_count)}</dd>
              <dt>Son yazı</dt><dd>${formatDate(topicStats.last_date)}</dd>
              <dt>Durum</dt><dd>${statusBadge(post.YaziAktif, "yayında", "arşivde gizli")}</dd>
            </dl>
          </div>
        </div>
      </aside>
    </div>
  </div>`;
}
