export default async function handler(req, res) {
  const { input, includeAchievements = "true" } = req.query;
  const apiKey = process.env.STEAM_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "Sunucuda STEAM_API_KEY ortam değişkeni tanımlı değil."
    });
  }

  if (!input || !input.trim()) {
    return res.status(400).json({
      error: "Lütfen bir Steam ID, kullanıcı adı veya profil linki girin."
    });
  }

  try {
    const steamId = await resolveSteamId(input.trim(), apiKey);
    if (!steamId) {
      return res.status(404).json({
        error: "Steam profili bulunamadı. Linki veya kullanıcı adını kontrol edin."
      });
    }

    const ownedUrl =
      `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/` +
      `?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}` +
      `&include_appinfo=1&include_played_free_games=1`;

    const ownedRes = await fetch(ownedUrl);
    if (!ownedRes.ok) {
      return res.status(502).json({ error: "Steam kütüphane servisine ulaşılamadı." });
    }

    const ownedData = await ownedRes.json();
    const rawGames = ownedData?.response?.games;

    if (!Array.isArray(rawGames) || rawGames.length === 0) {
      return res.status(403).json({
        error:
          "Oyun listesi boş döndü. Steam Gizlilik Ayarları > Oyun Detayları seçeneğinin 'Herkese Açık' olduğundan emin olun."
      });
    }

    const sortedRaw = [...rawGames].sort(
      (a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0)
    );

    const games = await Promise.all(
      sortedRaw.map(async (g, idx) => {
        const hours = Math.round(((g.playtime_forever || 0) / 60) * 10) / 10;
        let unlockedAchievements = 0;
        let totalAchievements = 0;

        if (includeAchievements === "true" && idx < 40 && (g.playtime_forever || 0) > 0) {
          const ach = await fetchAchievementStats(steamId, g.appid, apiKey);
          unlockedAchievements = ach.unlocked;
          totalAchievements = ach.total;
        }

        const achPercent =
          totalAchievements > 0
            ? Math.round((unlockedAchievements / totalAchievements) * 100)
            : 0;

        return {
          id: g.appid,
          title: g.name || `App ${g.appid}`,
          genre: "Steam",
          status:
            achPercent === 100
              ? "Tamamlandı"
              : hours === 0
              ? "Oynanmadı"
              : "Sırada",
          hoursPlayed: hours,
          unlockedAchievements,
          totalAchievements,
          achievementPercent: achPercent,
          tags: hours === 0 ? ["Oynanmadı"] : ["Steam"],
          coverUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.appid}/header.jpg`
        };
      })
    );

    return res.status(200).json({
      steamId,
      totalCount: games.length,
      games
    });
  } catch (err) {
    console.error("Steam API hatası:", err);
    return res.status(500).json({ error: "Steam verileri alınırken beklenmeyen bir hata oluştu." });
  }
}

async function resolveSteamId(input, apiKey) {
  let clean = input.replace(/\/+$/, "");

  if (clean.includes("steamcommunity.com/profiles/")) {
    const candidate = clean.split("steamcommunity.com/profiles/")[1].split("/")[0];
    return /^\d{17}$/.test(candidate) ? candidate : null;
  }

  if (clean.includes("steamcommunity.com/id/")) {
    clean = clean.split("steamcommunity.com/id/")[1].split("/")[0];
  }

  if (/^\d{17}$/.test(clean)) {
    return clean;
  }

  const vanityUrl =
    `https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/` +
    `?key=${encodeURIComponent(apiKey)}&vanityurl=${encodeURIComponent(clean)}`;

  const res = await fetch(vanityUrl);
  if (!res.ok) return null;
  const data = await res.json();
  return data?.response?.success === 1 ? data.response.steamid : null;
}

async function fetchAchievementStats(steamId, appId, apiKey) {
  try {
    const url =
      `https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/` +
      `?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}&appid=${appId}`;

    const res = await fetch(url);
    if (!res.ok) return { unlocked: 0, total: 0 };

    const data = await res.json();
    const achievements = data?.playerstats?.achievements;
    if (!Array.isArray(achievements) || achievements.length === 0) {
      return { unlocked: 0, total: 0 };
    }

    const unlocked = achievements.filter((a) => a.achieved === 1).length;
    return { unlocked, total: achievements.length };
  } catch {
    return { unlocked: 0, total: 0 };
  }
}