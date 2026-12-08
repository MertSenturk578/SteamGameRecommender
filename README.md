# Steam Oyun Kütüphanesi (Steam Game Library)

Kullanıcıların Steam oyun kütüphanelerini görüntüleyebildiği, popüler oyunları inceleyebildiği ve hesap doğrulama/giriş işlemleri yapabildiği modern web uygulaması.

## Canlı Uygulama (Live Demo)
[Uygulamayı Canlı Görüntüle](https://web-site-proje-mert-sentuerk.vercel.app)

## Özellikler
- **Popüler Oyunlar Vitrini:** Güncel ve popüler Steam oyunlarını listeleme ve inceleme.
- **Steam Kütüphane Entegrasyonu:** Steam Web API üzerinden kullanıcı kütüphanesi verilerini çekme.
- **Kullanıcı Kimlik Doğrulama:** Google OAuth 2.0 ile hızlı giriş ve Resend API üzerinden e-posta doğrulama kodu gönderimi.
- **Güvenli Mimari:** Hassas API anahtarlarının Vercel Serverless Functions (`api/`) ve ortam değişkenleri üzerinden korunması.

## Kullanılan Teknolojiler
- **Frontend:** React, Vite, CSS3
- **Backend / Serverless:** Vercel Serverless Functions (`api/steam.js`, `api/send-code.js`)
- **API & Servisler:** Steam Web API, Google Identity Services (OAuth 2.0), Resend API
- **Versiyon Kontrol & Dağıtım:** Git, GitHub, Vercel

## Kurulum ve Çalıştırma
1. Depoyu klonlayın:
   ```bash
   git clone [https://github.com/MertSenturk578/Web_site_Proje_Mert_-ent-rk.git](https://github.com/MertSenturk578/Web_site_Proje_Mert_-ent-rk.git)