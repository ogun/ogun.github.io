import { all, one } from "./db.js";
import { display, esc, formatDate, formatNumber } from "./ui.js";

export function renderSidebar() {
  const el = document.getElementById("sidebar");
  if (!el) return;

  const stats = one(`
    SELECT
      (SELECT COUNT(*) FROM Yazilar) AS posts,
      (SELECT COUNT(*) FROM Yazarlar) AS authors,
      (SELECT COUNT(*) FROM Yillik) AS yearbook,
      (SELECT COUNT(*) FROM Fotograflar) AS photos,
      (SELECT COUNT(*) FROM OgretimUyeleri) AS faculty,
      (SELECT COUNT(*) FROM Tezler) AS theses
  `) ?? {};

  const latest = all(`
    SELECT z.YaziID, z.YaziTarih, b.BaslikAdi, y.Nick
    FROM Yazilar z
    LEFT JOIN Basliklar b ON b.BaslikID = z.BaslikID
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    ORDER BY z.YaziTarih DESC, z.YaziID DESC
    LIMIT 10
  `);

  const yearbookPosts = all(`
    SELECT z.YaziID, z.YaziTarih, y.YillikID, y.YillikIsim
    FROM Yazilar z
    JOIN Yillik y ON trim(y.YillikNo) = trim(z.YillikNo)
    WHERE z.BaslikID = 5
    ORDER BY z.YaziTarih DESC, z.YaziID DESC
    LIMIT 6
  `);

  el.innerHTML = `
    <h2>Sitede Olanlar:</h2>
    <img src="images/li.gif" alt=""> ${formatNumber(stats.posts)} yazı<br>
    <img src="images/li.gif" alt=""> ${formatNumber(stats.authors)} yazar<br>
    <img src="images/li.gif" alt=""> ${formatNumber(stats.yearbook)} yıllık kaydı<br>
    <img src="images/li.gif" alt=""> ${formatNumber(stats.photos)} fotoğraf<br>
    <img src="images/li.gif" alt=""> ${formatNumber(stats.faculty)} öğretim üyesi<br>
    <img src="images/li.gif" alt=""> ${formatNumber(stats.theses)} tez<br>

    <hr>

    <h2>Son Yazılanlar :</h2>
    ${latest.map((row) => `
      <img src="images/li.gif" alt="">
      <a href="#/yazi/${row.YaziID}">${esc(display(row.BaslikAdi))} / ${esc(display(row.Nick))}</a><br>
    `).join("")}

    <hr>

    <h2>Son Yıllık Yazıları :</h2>
    ${yearbookPosts.map((row) => `
      <img src="images/li.gif" alt="">
      <a href="#/yillik/${row.YillikID}?msg=${row.YaziID}">${esc(display(row.YillikIsim) || "İsimsiz kayıt")}</a><br>
    `).join("")}

    <hr>

    <h2>Bağlantılar :</h2>
    <img src="images/li.gif" alt=""> <a href="#/konular">Tüm konular</a><br>
    <img src="images/li.gif" alt=""> <a href="#/yazarlar">Yazarlar</a><br>
    <img src="images/li.gif" alt=""> <a href="#/yillik/yazilar">Yıllık yazıları</a><br>
    <img src="images/li.gif" alt=""> <a href="#/hocalar/yazilar">Hoca yazıları</a><br>
    <img src="images/li.gif" alt=""> <a href="#/hakkinda">Hakkımızda</a><br>
    <hr>
    <p class="sidebar-note">Son yazı: ${esc(formatDate(latest[0]?.YaziTarih))}</p>
  `;
}
