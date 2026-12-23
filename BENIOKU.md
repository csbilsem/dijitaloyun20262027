# PictoBlox Oyunlarımız

## İlk kurulum
1. GitHub'da yeni bir depo aç.
2. **Add file > Upload files** ile bu klasörün **içindekileri** yükle. `netlify.toml` deponun en üstünde durmalı.
3. Netlify'da **Add new project > Import an existing project > GitHub** ile depoyu seç ve yayınla. Ayarlar `netlify.toml` dosyasından gelir.

## Oyun ekleme
`.sb3` dosyasını GitHub'da `oyunlar/ÖğrenciAdı/` klasörüne yükle. Site kendini yeniler.

- **Yeni öğrenci:** `oyunlar` içine öğrencinin adıyla yeni klasör yükle.
- **Oyun adı:** dosya adından gelir (`uzaySavaşı.sb3` sitede "Uzay Savaşı" olur).
- **Alt klasörler** (`yedek` gibi) sitede görünmez, ama GitHub deposunda durur.

## Site başlığı
`site/index.html` içinden değiştirilir.

Oynatıcı: TurboWarp Scaffolding (MPL-2.0), https://github.com/TurboWarp/scaffolding
