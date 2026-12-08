import crypto from "node:crypto";

const CODE_TTL_MS = 10 * 60 * 1000; // 10 dakika geçerli

function signPayload(email, code, expiresAt, secret) {
  return crypto
    .createHmac("sha256", secret)
    .update(`${email}:${code}:${expiresAt}`)
    .digest("hex");
}

export default async function handler(req, res) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const signingSecret = resendApiKey || process.env.STEAM_API_KEY || "local_dev_secret_key";

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Sadece POST istekleri desteklenir." });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const { action, email, profileName, code, token, expiresAt } = body;

  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return res.status(400).json({ error: "Geçerli bir e-posta adresi girin." });
  }

  // 1. ADIM: E-postaya 6 haneli doğrulama kodu gönder
  if (action === "send") {
    if (!resendApiKey) {
      return res.status(500).json({
        error: "Sunucuda RESEND_API_KEY tanımlı değil. Lütfen .env.local dosyasına ekleyin."
      });
    }

    const generatedCode = String(Math.floor(100000 + Math.random() * 900000));
    const exp = Date.now() + CODE_TTL_MS;
    const signature = signPayload(cleanEmail, generatedCode, exp, signingSecret);

    try {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: "Steam Kütüphane <onboarding@resend.dev>",
          to: [cleanEmail],
          subject: `Giriş Doğrulama Kodunuz: ${generatedCode}`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
              <h2 style="margin: 0 0 12px; color: #818cf8;">Steam Oyun Kütüphaneniz</h2>
              <p style="margin: 0 0 16px; color: #cbd5e1;">Merhaba <strong>${profileName || "Oyuncu"}</strong>, hesabınıza giriş yapmak için doğrulama kodunuz:</p>
              <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 20px; background: #1e293b; border-radius: 8px; display: inline-block; color: #ffffff;">
                ${generatedCode}
              </div>
              <p style="margin: 16px 0 0; font-size: 12px; color: #94a3b8;">Bu kod 10 dakika boyunca geçerlidir.</p>
            </div>
          `
        })
      });

      const resendData = await resendRes.json();
      if (!resendRes.ok) {
        return res.status(400).json({
          error:
            resendData?.message ||
            "E-posta gönderilemedi. Resend test modunda yalnızca kayıtlı e-posta adresinize gönderim yapılabilir."
        });
      }

      return res.status(200).json({
        ok: true,
        token: signature,
        expiresAt: exp
      });
    } catch (err) {
      console.error("Resend gönderim hatası:", err);
      return res.status(500).json({ error: "Mail servisine bağlanırken hata oluştu." });
    }
  }

  // 2. ADIM: Kullanıcının girdiği 6 haneli kodu doğrula
  if (action === "verify") {
    const cleanCode = String(code || "").trim();
    if (!cleanCode || !token || !expiresAt) {
      return res.status(400).json({ error: "Eksik doğrulama bilgisi." });
    }

    if (Date.now() > Number(expiresAt)) {
      return res.status(400).json({ error: "Doğrulama kodunun süresi doldu. Lütfen yeni kod isteyin." });
    }

    const expected = signPayload(cleanEmail, cleanCode, expiresAt, signingSecret);
    if (expected !== token) {
      return res.status(400).json({ error: "Girdiğiniz doğrulama kodu hatalı." });
    }

    return res.status(200).json({ ok: true, verified: true });
  }

  return res.status(400).json({ error: "Geçersiz işlem." });
}