# SteamGameRecommender

Yeni bir oyun satın almak için o an bütçesi bulunmayan veya mevcut oyunları arasında kararsız kalan oyuncuların; kendi Steam kütüphanelerinde halihazırda sahip oldukları ancak hiç denemedikleri ya da uzun süre önce oynayıp unuttukları oyunları yeniden keşfetmelerini sağlayan kişisel kütüphane yönetim ve öneri platformu.

## Canlı Uygulama (Live Demo)
https://steamgamerecommender.vercel.app

## Ekran Görüntüleri

| Kütüphane ve İstatistik Paneli | Oyun Kartları ve Tür Etiketleri |
| :---: | :---: |
| ![Kütüphane ve İstatistik Paneli](SteamGameRecommender1.png) | ![Oyun Kartları ve Tür Etiketleri](SteamGameRecommender2.png) |

| Ne Oynasam? (Akıllı Öneri Motoru) | İstek Listem |
| :---: | :---: |
| ![Ne Oynasam Öneri Ekranı](SteamGameRecommender3.png) | ![İstek Listem](SteamGameRecommender4.png) |

## Özellikler
- **Kişisel Kütüphane ve Profil Entegrasyonu:** Steam profil bağlantısı veya 17 haneli Steam ID ile oyun listesini, toplam oynama sürelerini, başarım yüzdelerini, profil bilgilerini ve rozet istatistiklerini otomatik olarak çekme.
- **Akıllı "Ne Oynasam?" Öneri Motoru:** Oyuncunun en çok vakit geçirdiği oyun türlerini analiz ederek kütüphanesindeki oynanmamış veya sıraya alınmış oyunlar arasından ağırlıklı öneriler sunma ve tek tıkla rastgele oyun seçme.
- **Durum Takibi ve Özel Etiketleme:** Oyunları *Oynanıyor, Tamamlandı, Sırada, Oynanmadı* veya *Bırakıldı* olarak sınıflandırma; oyunlara özel etiketler ekleyerek dinamik filtreleme ve sıralama yapma.
- **İstek Listesi Yönetimi:** Kütüphane içinden sıradaki hedefleri "İstiyorum" listesine ekleme ve etiket bazlı filtreleme.
- **Kapsamlı İstatistik Paneli:** Toplam oyun sayısı, bitirme oranı, toplam oynanış saati, başarım oranı ve Steam rozet/seviye özetini tek ekranda görüntüleme.
- **Kalıcı Hesap ve JSON Yedekleme:** Google Identity Services (Tek tuşla Google girişi) veya e-posta doğrulama kodu ile giriş yaparak kütüphane verilerini hesaba özel saklama; JSON formatında dışa/içe aktarma ve özet kopyalama desteği.
- **Güvenli Serverless Mimari:** Hassas API anahtarlarının Vercel ortam değişkenleri ve serverless fonksiyonlar üzerinden korunması.

## Kullanılan Teknolojiler
- **Frontend:** React (Vite), Tailwind CSS, Lucide Icons
- **Backend / Serverless:** Vercel Serverless Functions (`/api/steam`, `/api/send-code`)
- **API & Servisler:** Steam Web API, Steam Store API, SteamSpy API, Google Identity Services (OAuth 2.0), Resend API
- **Sürüm Kontrol & Dağıtım:** Git, GitHub, Vercel

## Yapay Zekanın Kullanıldığı Aşamalar
Bu projenin geliştirme sürecinde **Gemini** ve **Claude** yapay zeka asistanlarından aktif olarak yararlanılmıştır:
- **Planlama ve Veri Modeli:** Uygulamanın kullanıcı akışı, oyun durum kategorileri (*Oynanıyor, Tamamlandı, Sırada, Oynanmadı, Bırakıldı*), etiketleme yapısı ve hesap bazlı `localStorage` veri şemasının kurgulanması.
- **Bileşen ve Arayüz Geliştirme:** React bileşenlerinin oluşturulması, Tailwind CSS ile koyu tema arayüz tasarımı, Steam kapak görselleri için çok katmanlı yedekleme (fallback) mekanizması ve oynama süresi ağırlıklı öneri algoritmasının yazılması.
- **API Entegrasyonu ve Güvenlik:** Steam Web API, Google OAuth 2.0 ve Resend doğrulama kodu akışlarının Vercel serverless fonksiyonları üzerinden API anahtarlarını gizleyerek çalıştırılması.
- **Hata Ayıklama (Debugging) ve Dokümantasyon:** Oturum kapatma/açma sonrası profil kalıcılığı sorunlarının giderilmesi, gereksiz kod bloklarının sadeleştirilmesi ve proje dokümantasyonunun eksiksiz hazırlanmasında (`README.md`) yardım alınması.

## Kurulum ve Çalıştırma
1. Depoyu klonlayın:
   git clone https://github.com/MertSenturk578/SteamGameRecommender.git

2. Proje dizinine geçip bağımlılıkları yükleyin:
   cd SteamGameRecommender
   npm install

3. Proje ana dizininde `.env.local` dosyası oluşturup gerekli ortam değişkenlerini tanımlayın:
   STEAM_API_KEY=your_steam_api_key
   RESEND_API_KEY=your_resend_api_key
   VITE_GOOGLE_CLIENT_ID=your_google_client_id

4. Geliştirme sunucusunu başlatın:
   npm run dev

---

*© 2026 SteamGameRecommender · Mert Şentürk. Tüm hakları saklıdır. Bu proje Valve Corporation veya Steam ile resmi olarak bağlantılı değildir.*
