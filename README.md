# Tile & Style

Match-3 bulmacalarını serbest oda tasarımıyla birleştiren, mobil tarayıcılara uyumlu bir web oyunu.

[Oyunu aç](https://tile-style.ai.studio/) · [GitHub deposu](https://github.com/RzSlayerTr/Tile-Style)

## Nasıl oynanır?

- Taşları eşleştirerek bölüm hedeflerini tamamla. Özel taşları, engelleri ve boss karşılaşmalarını keşfet.
- Normal, Zamana Karşı ve Sonsuz modlarında ilerle. Günlük ve haftalık görevlerden ödüller kazan.
- Kampanyada ilerledikçe yeni odaların ve mobilyaların kilidini aç.
- Ev ekranında mobilyaları serbestçe yerleştir, taşı ve döndür. Duvar ve zemin kaplamalarını değiştir, oda fotoğrafını indir veya desteklenen cihazlarda paylaş.
- Tasarım sırasında geri al ve yinele düğmelerini kullan. Masaüstünde Ctrl/Cmd+Z ile geri alabilir, Ctrl/Cmd+Shift+Z ile yineleyebilirsin.

Türkçe ve İngilizce desteklenir. İlerleme ve oda tasarımları tarayıcının yerel depolamasına kaydedilir. Eski dekorasyon kayıtları, mevcut bir serbest tasarım kaydı yoksa uygun mobilyalarla mümkün olduğunca dönüştürülür. Eski stil seçenekleri birebir korunamayabilir.

## Yerel geliştirme

Node.js 22.12 veya üzeri ve npm gerekir.

```bash
npm install
npm run dev
```

Geliştirme sunucusu varsayılan olarak 3000 numaralı bağlantı noktasında çalışır.

```bash
npm run verify       # Tür denetimi, lint, testler ve üretim derlemesi
npm test             # Oyun ve kayıt testleri
npm run build        # dist/ üretim çıktısı
npm run preview      # Üretim çıktısını yerelde önizle
```

## Teknolojiler

React, TypeScript, Vite ve Tailwind CSS kullanılır. Oyun kuralları, yerleştirme doğrulaması ve kayıt işlemleri `src/game` altında, arayüz bileşenleri `src/components` altında bulunur.
