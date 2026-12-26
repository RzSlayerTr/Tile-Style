# Tile & Style geliştirme raporu

## Yapılanlar

### Bölüm ödülleri ve dekorasyon

- Normal kampanyada yeni açılan mobilyalar bölüm sonu ekranında görselleriyle gösterilir. Oyuncu “Odaya yerleştir” ile ilgili odaya seçili mobilya üzerinden geçebilir.
- Masaüstü eşyaları yerleştirilirken uygun bir destek yüzeyi gerekir. Yerleştirme kuralları mevcut editör tarafından uygulanır.
- Oda türüne göre iki isteğe bağlı tasarım görevi eklendi. Gerekli mobilyalar yerleştirildiğinde plan jetonu alınabilir. Her görev oda başına bir kez ödüllendirilir.
- Görev ilerlemesi yüzde olarak gösterilir. Bu değer gereksinimlerin tamamlanma oranıdır.
- Desteklenen mobilyalara orijinal, sıcak, soğuk ve adaçayı tonları uygulanabilir. Tonlar oda kaydına, geri alma geçmişine ve fotoğraf çıktısına dahil edilir.

### Bulmaca ve mobil deneyim

- İlk 10 normal bölümün hazırlık ekranına isteğe bağlı, bölüme özel ipuçları eklendi.
- Oyuncu “Hamle ipucu” ile geçerli bir hamleyi vurgulayabilir. Üçüncü ve sonraki zincirlerde kısa bir zincir göstergesi görünür.
- Dokunmatik cihazlarda parçacık sayısı azaltıldı. Hareket azaltma tercihi etkinse parçacıklar oluşturulmaz.
- `npm run audit:intro` ilk 10 bölümün başlangıç tahtalarını sabit tohumlarla kontrol eder.

### Kayıt taşıma

- Ayarlara JSON yedeği indirme ve yükleme eklendi. Yedek ilerlemeyi, oda düzenlerini, kayıtlı şablonları ve mobilya tercihlerini içerir.
- Yükleme önce dosyayı doğrular, ardından mevcut kayıtların değişeceğini göstererek onay ister. Yazma hatasında önceki değerler geri yüklenmeye çalışılır.

### Yükleme süresi

- Ödül görselleri ve yedekleme kontrolleri ihtiyaç duyulduğunda yüklenir. Bu değişikliklerin başlangıç paketine etkisini sınırlamak için ek kod bölme kullanıldı.

## Doğrulama

- `npm run verify` ile TypeScript, ESLint, testler ve üretim derlemesi çalıştırıldı.
- 207 test geçti, sıfır test başarısız oldu.
- `npm run audit:intro` ile her bölüm için 100 başlangıç tahtası incelendi. 1.000 tahtada başlangıç eşleşmesi veya geçerli hamle eksikliği görülmedi.
- Yerel tarayıcıda dar ekran düzeni, görev ödülünün tek seferlik alınması, mobilya tonu seçimi, hamle ipucu ve ayarlardaki yedekleme kontrolleri incelendi.
- Yedek geri yükleme, hatada geri alma, görev ödülü tekrarı ve tonların kayda geçmesi için otomatik testler eklendi.

## Açık kalan çalışmalar

- Başlangıç tahtası denetimi bölüm kazanma oranını ölçmez. Hamle ve yıldız eşiklerini değiştirmeden önce oyuncu testleri ve tam oyun simülasyonu ile denge ölçülmeli.
- Gerçek Android ve iOS cihazlarında uzun oturum, dokunma ve performans ölçümleri yapılmalı.
- Üretim derlemesi büyük başlangıç paketi uyarısı veriyor. Daha ileri bölme ve gerçek cihaz yükleme ölçümleri sonraki çalışma için uygun.
- Canlı dağıtımın yeni sürümü yayınladığı doğrulanmadı.
