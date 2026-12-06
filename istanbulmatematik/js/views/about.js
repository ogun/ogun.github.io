import { all, one } from "../db.js";
import { display, esc, formatNumber, pageHead } from "../ui.js";

const TABLES = [
  ["Basliklar", "Forum başlıkları"],
  ["Yazilar", "Yayındaki gönderiler"],
  ["Yazarlar", "Üye profilleri"],
  ["Yillik", "Yıllık kayıtları"],
  ["Fotograflar", "Fotoğraf kayıtları"],
  ["FotografKategoriler", "Fotoğraf kategorileri"],
  ["OgretimUyeleri", "Öğretim üyeleri"],
  ["Tezler", "Tezler"],
];

export function aboutView() {
  document.title = "Arşiv Hakkında · istanbulmatematik";
  const meta = Object.fromEntries(all("SELECT key, value FROM _meta").map((row) => [row.key, row.value]));
  const counts = new Map(TABLES.map(([name]) => [name, Number(one(`SELECT COUNT(*) AS n FROM ${name}`)?.n) || 0]));
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const range = one("SELECT MIN(YaziTarih) AS min_date, MAX(YaziTarih) AS max_date FROM Yazilar") ?? {};

  return `<div class="page">
    ${pageHead({
      eyebrow: "Arşiv notları",
      title: "istanbulmatematik arşivi",
      intro: "İstanbul Üniversitesi matematik öğrencilerinin 2006–2010 dönemine ait forum, yıllık, fotoğraf ve akademik kayıtlarından oluşan herkese açık dijital arşiv.",
    })}

    <div class="detail-layout">
      <div class="detail-main">
        <div class="card card-pad">
          <h2 style="font-family:var(--font-display);font-size:26px">Bu arşiv nedir?</h2>
          <p>
            Veriler, 2010 yılında alınmış bir SQL Server yedeğinden çevrildi. Site bir dönem
            <strong>istanbulmatematik.com</strong> ve <strong>iumat.net</strong> adreslerinde
            yayındaydı. Arşiv; forum gönderilerini, üye profillerini, yıllık kayıtlarını, fotoğraf
            açıklamalarını, öğretim üyelerini ve tezleri bir arada tutuyor.
          </p>
          <p class="muted">
            Kayıtlar ${esc(range.min_date ? display(range.min_date).slice(0, 10) : "—")} –
            ${esc(range.max_date ? display(range.max_date).slice(0, 10) : "—")} aralığında. Yıllık
            kayıtları 1983–2008 sınıflarını kapsıyor.
          </p>
          <p>
            “yıllık” başlığındaki mesajlar, <code>Yazilar.YillikNo</code> ile
            <code>Yillik.YillikNo</code> eşleştirilerek ilgili kişinin yıllık sayfasına
            bağlanır. Yıllık bölümündeki <a href="#/yillik/yazilar">Yıllık yazıları</a>
            sekmesinden bütün mesajlar topluca görülebilir.
          </p>
          <p>
            Aynı şekilde “ögr. üye.” başlığındaki mesajlar,
            <code>Yazilar.OgrtID</code> ile <code>OgretimUyeleri.OgrtID</code>
            eşleştirilerek ilgili hocanın sayfasına bağlanır. Bütün hoca yazıları
            <a href="#/hocalar/yazilar">Hoca yazıları</a> sekmesinde toplanır.
          </p>
          <h2 style="font-family:var(--font-display);font-size:26px;margin-top:26px">Herkese açık sürüm</h2>
          <p>
            Bu sürüm yalnızca herkese açık arşiv kayıtlarını içerir. Özel mesajlar,
            e-posta adresleri, şifreler, IP adresleri, transkript kayıtları, başvurular,
            yönetici bilgileri ve son giriş/hareket kayıtları yayından çıkarılmıştır.
          </p>
          <p>
            Gönderi, profil, fotoğraf, özgeçmiş ve tez metinlerinde bulunan e-posta adresleri
            <code>[e-posta gizlendi]</code> ifadesiyle değiştirilmiştir. Doğum ve katılım
            tarihleri gün bilgisi olmadan, yalnızca ay ve yıl olarak saklanır ve gösterilir.
            Öğrenci numaraları arşiv sahibinin tercihiyle korunmuştur.
          </p>
          <h2 style="font-family:var(--font-display);font-size:26px;margin-top:26px">Yazar sayfaları</h2>
          <p>
            Her yazar sayfası, o yazarın bütün herkese açık mesajlarını sayfalayarak gösterir.
            “Konular” düğmesi yalnızca o yazarın yazdığı başlıkları listeler; bir başlığa
            girildiğinde de yalnızca o yazarın mesajları gösterilir.
          </p>
          <h2 style="font-family:var(--font-display);font-size:26px;margin-top:26px">Nasıl çalışır?</h2>
          <p>
            Bu sayfa sunucusuz bir uygulamadır. Herkese açık SQLite dosyası tarayıcıya indirilir
            ve <code>sql.js</code> (WebAssembly) ile bellekte okunur. Arama, filtreleme ve
            sayfalama tamamen istemci tarafında çalışır. Hiçbir veri ikinci bir sunucuya
            gönderilmez.
          </p>
          <h2 style="font-family:var(--font-display);font-size:26px;margin-top:26px">Görseller</h2>
          <p>
            Orijinal profil, yıllık ve fotoğraf dosyaları yedekte bulunmuyor. Veritabanı yalnızca
            dosya yollarını ve açıklamaları saklıyor. Bu yüzden monogram ve arşiv kartları
            kullanılıyor; hiçbir dış görsel isteği yapılmıyor.
          </p>
        </div>

        <section class="section">
          <div class="section-head"><h2 class="section-title">Herkese açık tablolar</h2></div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Tablo</th><th>Açıklama</th><th class="num">Satır</th></tr></thead>
            <tbody>${TABLES.map(([name, label]) => `<tr>
              <td class="mono">${esc(name)}</td>
              <td>${esc(label)}</td>
              <td class="num">${formatNumber(counts.get(name))}</td>
            </tr>`).join("")}</tbody>
          </table></div>
          <p class="tiny muted">Toplam ${formatNumber(total)} herkese açık satır. Arama yardımcı tablosu <code>_search</code> bu sayıya dahil değildir.</p>
        </section>
      </div>
      <aside class="detail-side">
        <div class="panel">
          <div class="panel-head">Künye</div>
          <div class="panel-body">
            <dl class="kv">
              <dt>Kaynak</dt><dd>2010 arşiv yedeği</dd>
              <dt>Veritabanı</dt><dd><code>iumat-public.sqlite</code></dd>
              <dt>Kapsam</dt><dd>${esc(meta.scope || "public")}</dd>
              <dt>Arama kaydı</dt><dd>${formatNumber(meta.search_records || 0)}</dd>
              <dt>Üretim</dt><dd>${esc((meta.generated_at || "").replace("T", " "))}</dd>
            </dl>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head">Kullanım</div>
          <div class="panel-body">
            <p class="small muted">Yerel önizleme:</p>
            <p class="mono small" style="background:var(--surface-2);padding:8px;border:1px solid var(--line);overflow-wrap:anywhere">./serve.sh 8000</p>
            <p class="small muted" style="margin-bottom:0">Ardından <code>http://127.0.0.1:8000</code> adresini açın.</p>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head">Teknik</div>
          <div class="panel-body">
            <p class="small muted" style="margin-bottom:0">
              HTML + CSS + ES modülleri · sql.js 1.17 · SQLite · WebAssembly.
            </p>
            <p style="margin:12px 0 0"><a class="button secondary small" href="data/iumat-public.sqlite" download>Herkese açık veritabanını indir</a></p>
          </div>
        </div>
      </aside>
    </div>
  </div>`;
}
