import { all, one } from "../db.js";
import {
  avatar,
  display,
  esc,
  formatDate,
  formatNumber,
  sectionHead,
} from "../ui.js";
import { facultyCard, photoCard, postCard, topicCard, yearbookTile } from "./common.js";

export function homeView() {
  document.title = "istanbulmatematik · 2006–2010 arşivi";
  const stats = one(`
    SELECT
      (SELECT COUNT(*) FROM Yazilar) AS posts,
      (SELECT COUNT(*) FROM Yazilar WHERE YaziAktif = 1) AS active_posts,
      (SELECT COUNT(*) FROM Yazarlar) AS authors,
      (SELECT COUNT(*) FROM Yillik) AS yearbook,
      (SELECT COUNT(*) FROM Fotograflar) AS photos,
      (SELECT COUNT(*) FROM OgretimUyeleri) AS faculty,
      (SELECT COUNT(*) FROM Tezler) AS theses,
      (SELECT COUNT(*) FROM Basliklar) AS topics
  `);

  const latest = all(`
    SELECT z.*, y.Nick, y.YazarAdi, b.BaslikAdi, yl.YillikID, yl.YillikIsim, o.OgrtID AS HocaID, o.OgrtIsim
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    LEFT JOIN Basliklar b ON b.BaslikID = z.BaslikID
    LEFT JOIN Yillik yl ON z.BaslikID = 5 AND trim(yl.YillikNo) = trim(z.YillikNo)
    LEFT JOIN OgretimUyeleri o ON z.BaslikID = 8 AND o.OgrtID = z.OgrtID
    WHERE z.YaziAktif = 1
    ORDER BY z.YaziTarih DESC
    LIMIT 6
  `);

  const topics = all(`
    SELECT b.BaslikID, b.BaslikAdi, b.BaslikAktif, b.BaslikSiraID,
           COUNT(z.YaziID) AS post_count,
           MAX(z.YaziTarih) AS last_date,
           (SELECT y.Nick
              FROM Yazilar z2
              LEFT JOIN Yazarlar y ON y.YazarID = z2.YazarID
             WHERE z2.BaslikID = b.BaslikID
             ORDER BY z2.YaziTarih DESC LIMIT 1) AS last_nick
    FROM Basliklar b
    LEFT JOIN Yazilar z ON z.BaslikID = b.BaslikID
    GROUP BY b.BaslikID
    ORDER BY post_count DESC, b.BaslikSiraID
  `);

  const yearbook = all(`
    SELECT * FROM Yillik
    WHERE YillikAktif = 1 AND trim(coalesce(YillikIsim, '')) <> ''
    ORDER BY YillikSene DESC, YillikIsim
    LIMIT 8
  `);

  const photos = all(`
    SELECT f.*, y.Nick FROM Fotograflar f
    LEFT JOIN Yazarlar y ON y.YazarID = f.FotoEkleyen
    WHERE f.FotoAktifMi = 1
    ORDER BY f.FotoTarih DESC LIMIT 3
  `);

  const faculty = all(`
    SELECT * FROM OgretimUyeleri
    WHERE OgrtAktif = 1
    ORDER BY OgrtRutbeID, OgrtIsim
    LIMIT 4
  `);

  return `
  <div class="page">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">İstanbul Üniversitesi · Matematik</p>
        <h1>Bir dönemin<br><em>matematik mahallesi.</em></h1>
        <p>
          2006–2010 yılları arasında İstanbul Üniversitesi matematik öğrencilerinin
          buluştuğu forum, yıllık, fotoğraf ve hatıra arşivi. Bu sürüm yalnızca
          herkese açık kayıtları tarayıcıda gösterir.
        </p>
        <div class="hero-actions">
          <a class="button ghost" href="#/konular">Konulara bak</a>
          <a class="button ghost" href="#/yillik">Yıllığı keşfet</a>
          <a class="button ghost" href="#/arama">Arşivde ara</a>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><strong>${formatNumber(stats.posts)}</strong><span>yazı</span></div>
        <div class="hero-stat"><strong>${formatNumber(stats.authors)}</strong><span>yazar</span></div>
        <div class="hero-stat"><strong>${formatNumber(stats.yearbook)}</strong><span>yıllık kaydı</span></div>
        <div class="hero-stat"><strong>${formatNumber(stats.photos)}</strong><span>fotoğraf</span></div>
      </div>
    </section>

    <section class="section" style="margin-top:0">
      <div class="home-split">
        <div>
          ${sectionHead("Son yazılanlar", { href: "#/konular", label: "Tüm konular" })}
          <div class="post-list">${latest.map((post) => postCard(post, { showTopic: true, excerpt: true })).join("")}</div>
        </div>
        <aside class="detail-side">
          <div class="panel">
            <div class="panel-head">Arşiv özeti</div>
            <div class="panel-body">
              <dl class="kv">
                <dt>Dönem</dt><dd>2006 – 2010</dd>
                <dt>Başlık</dt><dd>${formatNumber(stats.topics)}</dd>
                <dt>Yayındaki yazı</dt><dd>${formatNumber(stats.active_posts)}</dd>
                <dt>Fotoğraf</dt><dd>${formatNumber(stats.photos)}</dd>
                <dt>Öğretim üyesi</dt><dd>${formatNumber(stats.faculty)}</dd>
                <dt>Tez</dt><dd>${formatNumber(stats.theses)}</dd>
              </dl>
            </div>
          </div>
          <div class="panel">
            <div class="panel-head">Yıllıktan</div>
            <div class="panel-body">
              <div class="mini-people">
                ${yearbook
                  .slice(0, 6)
                  .map((row) => {
                    const name = display(row.YillikIsim) || "İsimsiz kayıt";
                    return `<a class="mini-person" href="#/yillik/${row.YillikID}">
                      ${avatar(name, row.YillikID, "sm")}
                      <span><strong>${esc(name)}</strong><small>${esc(display(row.YillikSene))}</small></span>
                    </a>`;
                  })
                  .join("")}
              </div>
              <a class="section-link" href="#/yillik">Tüm yıllık →</a>
            </div>
          </div>
          <div class="panel">
            <div class="panel-head">Herkese açık arşiv</div>
            <div class="panel-body">
              <p class="small muted" style="margin-bottom:0">
                Özel mesajlar, e-posta adresleri, şifreler, IP adresleri, transkript
                kayıtları ve başvurular bu sürümden çıkarılmıştır.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <section class="section">
      ${sectionHead("Başlıklar", { href: "#/konular", label: "Tümü" })}
      <div class="grid grid-4">${topics.slice(0, 8).map(topicCard).join("")}</div>
    </section>

    <section class="section">
      ${sectionHead("Fotoğraf arşivi", { href: "#/fotograflar", label: "Galeri" })}
      <div class="grid grid-3">${photos.map(photoCard).join("")}</div>
    </section>

    <section class="section">
      ${sectionHead("Öğretim üyeleri", { href: "#/hocalar", label: "Tümü" })}
      <div class="grid grid-4">${faculty.map(facultyCard).join("")}</div>
    </section>

    <section class="section">
      ${sectionHead("Yıllıktan son kayıtlar", { href: "#/yillik", label: "Yıllık" })}
      <div class="year-grid">${yearbook.map(yearbookTile).join("")}</div>
    </section>
  </div>`;
}
