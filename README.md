# SteamGameRecommender

Kullanıcıların Steam oyun kütüphanelerini görüntüleyebildiği, popüler oyunları inceleyebildiği ve hesap doğrulama/giriş işlemleri yapabildiği web uygulaması.

## Canlı Uygulama (Live Demo)
[https://steamgamerecommender.vercel.app](https://steamgamerecommender.vercel.app)

## Ekran Görüntüsü
![SteamGameRecommender Ekran Görüntüsü](image.png)

## Özellikler
- **Popüler Oyunlar Vitrini:** Güncel ve popüler Steam oyunlarını listeleme ve inceleme.
- **Steam Kütüphane Entegrasyonu:** Steam Web API üzerinden kullanıcı kütüphanesi verilerini çekme.
- **Kullanıcı Kimlik Doğrulama:** Google OAuth 2.0 ile giriş ve Resend API üzerinden doğrulama kodu gönderimi.
- **Güvenli Mimari:** Hassas API anahtarlarının Vercel ortam değişkenleri ve serverless fonksiyonlar üzerinden korunması.

## Kullanılan Teknolojiler
- **Frontend:** React, Vite, CSS3
- **Backend / Serverless:** Vercel Serverless Functions
- **API & Servisler:** Steam Web API, Google OAuth 2.0, Resend API
- **Versiyon Kontrol & Dağıtım:** Git, GitHub, Vercel

## Kurulum ve Çalıştırma
1. Depoyu klonlayın:
   ```bash
   git clone [https://github.com/MertSenturk578/SteamGameRecommender.git](https://github.com/MertSenturk578/SteamGameRecommender.git)

   Bağımlılıkları yükleyin:

Bash
npm install

    Proje ana dizininde .env.local dosyası oluşturup gerekli ortam değişkenlerini tanımlayın:

Kod snippet'i
STEAM_API_KEY=your_steam_api_key
RESEND_API_KEY=your_resend_api_key
VITE_GOOGLE_CLIENT_ID=your_google_client_id


Geliştirme sunucusunu başlatın:

Bash
npm run dev