# Vedat Usta İşkembe & Ev Yemekleri — statik site

2007 tarihli ASP.NET sitesinin (`vedat-usta` kaynak projesi) sunucu gerektirmeyen statik sürümü.

- Sayfalar: `index.html` (Ana Sayfa), `gunun-menusu.html`, `vedat-usta.html`, `iletisim.html`
- Flash banner (`banner/banner.swf`) yerine aynı görselleri kullanan JavaScript destekli otomatik geçiş yapıldı (`js/site.js`).
- "Günün Menüsü" sayfası, `App_Data/menu.mdb` Access veritabanındaki kayıtlar statik HTML'e aktarılarak oluşturuldu. Veritabanı ve sunucu tarafı kod artık gerekmiyor.
- Flash iletişim formu (`form.swf` / `form.asp`) yerine, sunucu gerektirmeyen bir HTML formu yapıldı. Form gönderildiğinde ziyaretçinin e-posta uygulamasında `yemek@vedatusta.com` adresine hazır bir mesaj açılır; mesajın gönderilmesi için e-posta uygulamasında "Gönder"e basılması gerekir.
- Eski ASP.NET yönetim paneli (`admin/`), VB arka uç dosyaları ve Flash/SWF dosyaları statik sürüme dahil edilmedi.
- Menü fiyatları ve içeriği kaynak veritabanındaki son hâlin aynısıdır; güncel menü için işletmeyle iletişime geçilmelidir.

GitHub Pages'te `https://ogun.github.io/vedat-usta/` adresinden yayınlanır.
