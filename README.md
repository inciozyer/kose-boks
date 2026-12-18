# Köşe — Boks Antrenman Koçu

Boks antrenmanı için mobil öncelikli PWA (React + Vite).

## Aşama 1 (bu sürüm)
- **Raunt zamanlayıcısı:** hazır ayarlar (amatör, profesyonel, torba, kondisyon, ip), gong / son 10 sn uyarısı / dinlenme geri sayımı, titreşim, ekranın kararmasını engelleme. Ekran kilitlense de süre gerçek saate göre doğru kalır.
- **Antrenör programları:** günler ve bloklardan oluşan program hazırla, sporcuya kod/link olarak gönder. Sporcu programı içe aktarır ve bir günü tek dokunuşla zamanlayıcıda başlatır (bloklar sırayla akar, antrenör notları raunt sırasında görünür).
- **Antrenman günlüğü:** tür, süre, raunt, zorluk (RPE 1–10), notlar. Zamanlayıcı bitince otomatik doldurulur.
- **İlerleme:** haftalık hedef halkası, hafta hedef serisi, son 8 hafta grafiği, zorluk eğilimi, antrenman dağılımı, kilo takibi.
- **Antrenöre rapor:** haftalık özeti WhatsApp vb. ile paylaş.
- Çevrimdışı çalışır, ana ekrana eklenebilir. Veriler cihazda (localStorage); Ayarlar'dan yedek al / yükle.

## Çalıştırma
```bash
npm install
npm run dev          # geliştirme sunucusu
npm run build        # dist/ -> Netlify, Vercel veya GitHub Pages'e yüklenebilir
npm run build:single # dist-single/index.html -> tek dosyalık sürüm
```

## Yol haritası
- **Aşama 2:** Hesaplar + bulut senkronu (Supabase), antrenör–sporcu eşleştirme, gerçek zamanlı mesajlaşma, antrenörün sporcu ilerlemesini canlı görmesi.
- **Aşama 3:** Bildirimler, video notları, Android uygulaması (Capacitor).

## Klasör yapısı
```
src/
  App.jsx               sekmeler, ayarlar, kayıt akışı
  store.js              veri modeli, örnek programlar, program kodu
  utils.js              tarih, istatistik, rapor
  audio.js              gong ve uyarı sesleri (Web Audio)
  components/
    Timer.jsx           raunt zamanlayıcısı
    Programs.jsx        program listesi, detay, editör, paylaş/içe aktar
    Log.jsx             antrenman günlüğü
    Progress.jsx        ilerleme ekranı
    SessionForm.jsx     antrenman kayıt formu
    Charts.jsx          SVG grafikler
```
