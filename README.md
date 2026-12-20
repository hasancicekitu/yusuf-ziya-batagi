# Yusuf Ziya Batağı

Türkçe, dört kişilik, eşli ve ihaleli Batak. Oyunu üç botla tek başına veya özel odada dört kişi oynayabilirsin.

**Sürüm** `v0.1.0-beta` · [Yayındaki oyun](https://yusuf-ziya-batagi-yk42.poisedwand64.chatgpt.site)

Bu sürüm, oyunun 18. yayınının kaynak kodunu (`fda3dbf5325f6572b63ec162037a7251c1640369`) korur. Beta hazırlık commit’i yalnızca README ve Git dışlama kurallarını değiştirir.

## Yerel kurulum

Node.js 24.x ve beraberinde gelen npm yeterlidir. Geliştirme sunucusu Node'un yerleşik SQLite modülünü kullanır. Harici npm bağımlılığı, API anahtarı veya .env dosyası gerekmez.

```sh
git clone https://github.com/hasancicekitu/yusuf-ziya-batagi.git
cd yusuf-ziya-batagi
npm run dev
```

[http://127.0.0.1:4173](http://127.0.0.1:4173) adresini aç. Durdurmak için Ctrl+C kullan. Kaynakları değiştirdikten sonra sunucuyu yeniden başlat. Port doluysa PowerShell'de `$env:PORT=4180` ayarlayıp tekrar başlat.

Yerel sunucu yalnızca aynı bilgisayardan erişilebilir. Odalar bellekte tutulur ve sunucu kapanınca silinir. Canlı veritabanına bağlanmaz.

## Oynama

- Tek oyuncuda zorluk ve dağıtım sayısını seç. Ayrıntılar oyun içindeki Kurallar menüsünde.
- Arkadaşlarla oyna bölümünde oda kur, sekiz karakterlik kodu diğer oyunculara ver. 1 ile 3 ve 2 ile 4 eştir. Dört kişi oturduğunda oda sahibi maçı başlatır.
- Yerel çok oyunculu test için dört ayrı tarayıcı profili kullan. Aynı profildeki sekmeler koltuk bilgisini paylaşır. Aynı tarayıcı profiliyle Masama dön düğmesini kullanabilirsin.
- Çevrim içi odada bağlantısı kesilen oyuncunun yerine otomatik bot geçmez. Son güncellemesinden itibaren 24 saat geçen odanın süresi dolar.

## Test ve derleme

```sh
npm test
npm run build
```

`npm test` derlemeyi, dört oturumlu maç ve rövanş testini, ziyaretçi olayını, bot stratejisini ve ses testlerini çalıştırır. İsteğe bağlı karşılaştırmalar için `node tests/benchmark.cjs` ve `node tests/levels.cjs` kullanılabilir.

## Kaynak haritası

| Konum | İşlev |
| --- | --- |
| `web/index.html`, `web/game.js` | Arayüz, tek oyunculu oyun, botlar, kurallar ve puanlama |
| `web/online.js` | Oda ekranı, koltuklar, eşitleme ve yeniden bağlanma |
| `worker.js` | Sunucu, kart dağıtımı, oyuncuya özel görünüm, hamle kontrolü ve oda kayıtları |
| `drizzle/0000_rooms.sql` | Oda tablosunun şeması |
| `web/motion.js`, `web/ashtray.svg` | Animasyonlar, kart sesleri ve masa dekoru |
| `web/emotes.js`, `web/emotes.css`, `web/visitor.js` | İfadeler ve gizli masa olayları |
| `build.mjs`, `local.mjs` | Derleyici ve yerel HTTP sunucusu |
| `tests/` | Otomatik kontroller ve bot karşılaştırmaları |
| `.openai/hosting.json` | Mevcut proje kimliği ve DB bağlantısının mantıksal adı |

Kart ve kapı sesleri Web Audio ile koddan üretilir. Ayrı ses dosyası gerekmez. Kartlar HTML ve CSS ile çizilir.

## Yayın ortamı

Derleme, web dosyalarını ve ortak oyun kurallarını `dist/server/index.js` içinde birleştirir. Sunucu Cloudflare Workers ve `DB` adlı D1 bağlantısı için hazırlanmıştır. Derleme çıktısı yeniden üretilebilir. Canlı oda verileri, oturum anahtarları ve servis erişim bilgileri bu depoda bulunmaz.

`npm run dev`, `npm test` ve `npm run build` yerel işlemlerdir. Bu depoda otomatik yayın iş akışı yoktur. Mevcut proje kimliğini başka bir yayın hedefinde kullanma.
