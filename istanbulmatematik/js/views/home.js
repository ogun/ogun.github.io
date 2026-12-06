import { all } from "../db.js";
import { postCard } from "./common.js";

export function homeView() {
  document.title = "istanbulmatematik · 2006–2010 arşivi";

  const latest = all(`
    SELECT z.*, y.Nick, y.YazarAdi, b.BaslikAdi, yl.YillikID, yl.YillikIsim,
           o.OgrtID AS HocaID, o.OgrtIsim
    FROM Yazilar z
    LEFT JOIN Yazarlar y ON y.YazarID = z.YazarID
    LEFT JOIN Basliklar b ON b.BaslikID = z.BaslikID
    LEFT JOIN Yillik yl ON z.BaslikID = 5 AND trim(yl.YillikNo) = trim(z.YillikNo)
    LEFT JOIN OgretimUyeleri o ON z.BaslikID = 8 AND o.OgrtID = z.OgrtID
    WHERE z.YaziAktif = 1
    ORDER BY z.YaziTarih DESC, z.YaziID DESC
    LIMIT 10
  `);

  return `<div class="page">
    <table class="center-head" border="0" width="100%">
      <tr>
        <td><h2><a href="#/konular">Son Yazılanlar</a></h2></td>
        <td align="right"><a class="sayfaliste" href="#/konular">tüm konular &gt;&gt;</a></td>
      </tr>
    </table>
    <div class="post-list">
      ${latest.map((post) => postCard(post, { showTopic: true })).join("")}
    </div>
    <p class="page-info">Arşivdeki en son ${latest.length} yazı gösteriliyor.</p>
  </div>`;
}
