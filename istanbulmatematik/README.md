# istanbulmatematik · herkese açık arşiv

İstanbul Üniversitesi matematik öğrencilerinin 2006–2010 dönemine ait
forum, yıllık, fotoğraf, öğretim üyesi ve tez kayıtlarını gösteren
sunucusuz bir arşiv sitesi.

## Çalıştırma

Site statik dosyalardan oluşur. `file://` üzerinden açılmaz; SQLite dosyası
`fetch` ile indirildiği ve WebAssembly kullanıldığı için bir HTTP sunucusu
gerekir.

```bash
cd Release
./serve.sh 8000
```

Ardından `http://127.0.0.1:8000` adresini açın.

Herhangi bir statik hosting hizmetine `Release/` klasörünün içeriği
yüklenebilir. Uygulama backend, API veya veritabanı sunucusu kullanmaz.

## Veri kapsamı

Bu klasördeki `data/iumat-public.sqlite` yalnızca herkese açık arşiv
kayıtlarını içerir.

Yayından çıkarılanlar:

- Özel mesajlar
- E-posta sütunları ve metin içindeki e-posta adresleri
- Şifreler
- IP adresleri
- Transkript / TC kayıtları
- Yazar ve yıllık başvuruları
- Yönetici bilgileri
- Son giriş / son hareket kayıtları
- Yayında olmayan (gizli) içerikler
- Ham veri gezgini

Doğum ve üyelik/katılım tarihleri gün bilgisi olmadan yalnızca **ay ve yıl**
olarak saklanır ve gösterilir. Öğrenci numaraları arşiv sahibinin tercihiyle
korunmuştur. Metinlerde bulunan e-posta adresleri `[e-posta gizlendi]` olarak
değiştirilmiştir.

## Yazar sayfaları

Her yazar sayfası o yazarın bütün herkese açık mesajlarını sayfalayarak
gösterir. “Konular” düğmesi yalnızca o yazarın yazdığı başlıkları listeler;
bir başlığa girildiğinde de yalnızca o yazarın mesajları gösterilir.

## Yapı

```text
Release/
  index.html
  favicon.ico
  README.md
  serve.sh
  css/app.css
  images/            # orijinal RedBridge tema görselleri
  js/
  data/iumat-public.sqlite
  vendor/sql.js/
```

`sql.js` MIT lisansı altındadır; lisans metni
`vendor/sql.js/LICENSE` dosyasındadır.

Görsel tasarım, arşivdeki orijinal **RedBridge / David Herreman** temasına
dayanır. Orijinal banner, arka plan, sekme ve simge görselleri
`images/` klasöründe yerel olarak tutulur.
