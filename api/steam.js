export default async function handler(req, res) {
  const { input, includeAchievements = "true", coverFor } = req.query;

  // Belirli bir AppID için mağaza kapak görselini bul
  if (coverFor) {
    const appId = String(coverFor).trim();
    if (!/^\d+$/.test(appId)) {
      return res.status(400).json({ error: "Geçersiz AppID." });
    }
    const storeCoverUrl = await resolveStoreCoverUrl(appId);
    return res.status(200).json({ appId, coverUrl: storeCoverUrl || null });
  }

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

    const [ownedRes, playerSummary, badgesSummary] = await Promise.all([
      fetch(ownedUrl),
      fetchPlayerSummary(steamId, apiKey),
      fetchBadgesSummary(steamId, apiKey)
    ]);

    if (!ownedRes.ok) {
      return res.status(502).json({ error: "Steam kütüphane servisine ulaşılamadı." });
    }

    const ownedData = await ownedRes.json();
    const rawGames = ownedData?.response?.games;

    if (!Array.isArray(rawGames) || rawGames.length === 0) {
      return res.status(403).json({
        error:
          "Oyun listesi boş döndü. Steam Gizlilik Ayarları > Oyun Detayları seçeneğinin 'Herkese Açık' olduğundan emin olun.",
        player: playerSummary,
        badgeCount: badgesSummary.badgeCount,
        badges: badgesSummary.badges,
        badgesPrivate: badgesSummary.badgesPrivate
      });
    }

    const sortedRaw = [...rawGames].sort(
      (a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0)
    );

    const games = await Promise.all(
      sortedRaw.map(async (g, idx) => {
        const hours = Math.round(((g.playtime_forever || 0) / 60) * 10) / 10;

        // İlk 40 oyun için başarım + 2 aşamalı Steam tür/etiket bilgisini paralel çek
        const shouldFetchMeta = idx < 40;
        const [ach, meta] = await Promise.all([
          includeAchievements === "true" && shouldFetchMeta && (g.playtime_forever || 0) > 0
            ? fetchAchievementStats(steamId, g.appid, apiKey)
            : Promise.resolve({ unlocked: 0, total: 0 }),
          shouldFetchMeta
            ? fetchGameTagsAndGenre(g.appid)
            : Promise.resolve({ genre: "Steam", tags: [] })
        ]);

        const unlockedAchievements = ach.unlocked;
        const totalAchievements = ach.total;
        const achPercent =
          totalAchievements > 0
            ? Math.round((unlockedAchievements / totalAchievements) * 100)
            : 0;

        const baseTags = meta.tags.length > 0 ? meta.tags : ["Steam"];
        const finalTags =
          hours === 0 && !baseTags.includes("Oynanmadı")
            ? [...baseTags, "Oynanmadı"]
            : baseTags;

        return {
          id: g.appid,
          title: g.name || `App ${g.appid}`,
          genre: meta.genre || "Steam",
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
          tags: finalTags,
          coverUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.appid}/header.jpg`
        };
      })
    );

    return res.status(200).json({
      steamId,
      player: playerSummary,
      badgeCount: badgesSummary.badgeCount,
      badges: badgesSummary.badges,
      badgesPrivate: badgesSummary.badgesPrivate,
      totalCount: games.length,
      games
    });
  } catch (err) {
    console.error("Steam API hatası:", err);
    return res.status(500).json({ error: "Steam verileri alınırken beklenmeyen bir hata oluştu." });
  }
}

async function fetchGameTagsAndGenre(appId) {
  const ALLOWED_MODES = new Set([
    "Tek Oyunculu",
    "Çok Oyunculu",
    "Eşli",
    "Çevrimiçi Eşli",
    "PvP",
    "Çevrimiçi PvP"
  ]);

  // 1. Aşama: Resmi Steam Store Türkçe API (genres + öne çıkan oyun modları)
  try {
    const storeRes = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(appId)}&l=turkish`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0",
          "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8"
        }
      }
    );

    if (storeRes.ok) {
      const storeJson = await storeRes.json();
      const appData = storeJson?.[appId]?.data;

      if (appData) {
        const genres = Array.isArray(appData.genres)
          ? appData.genres.map((g) => g.description).filter(Boolean)
          : [];

        const modes = Array.isArray(appData.categories)
          ? appData.categories
              .map((c) => c.description)
              .filter((desc) => ALLOWED_MODES.has(desc))
              .slice(0, 2)
          : [];

        const combined = Array.from(new Set([...genres, ...modes])).slice(0, 4);

        if (combined.length > 0) {
          return {
            genre: genres[0] || combined[0],
            tags: combined
          };
        }
      }
    }
  } catch {
    // 2. aşamaya geç
  }

  // 2. Aşama (Yedek): SteamSpy topluluk etiketleri
  try {
    const spyRes = await fetch(
      `https://steamspy.com/api.php?request=appdetails&appid=${encodeURIComponent(appId)}`
    );

    if (spyRes.ok) {
      const spyData = await spyRes.json();
      if (spyData?.tags && typeof spyData.tags === "object" && !Array.isArray(spyData.tags)) {
        const topTags = Object.keys(spyData.tags).slice(0, 4);
        if (topTags.length > 0) {
          return {
            genre: topTags[0],
            tags: topTags
          };
        }
      }
    }
  } catch {
    // Boş dön, çağıran yer "Steam" fallback'i uygulayacak
  }

  return { genre: "Steam", tags: [] };
}

async function resolveStoreCoverUrl(appId) {
  // 1. Store appdetails API üzerinden gerçek header_image / capsule_image al
  try {
    const detailsRes = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(appId)}&filters=basic`
    );
    if (detailsRes.ok) {
      const detailsJson = await detailsRes.json();
      const appData = detailsJson?.[appId]?.data;
      if (appData?.header_image) return appData.header_image;
      if (appData?.capsule_imagev5) return appData.capsule_imagev5;
      if (appData?.capsule_image) return appData.capsule_image;
    }
  } catch {
    // Mağaza HTML yedek adımına geç
  }

  // 2. Mağaza sayfasının og:image etiketinden kapağı yakala
  try {
    const pageRes = await fetch(`https://store.steampowered.com/app/${encodeURIComponent(appId)}/`, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8"
      }
    });
    if (pageRes.ok) {
      const html = await pageRes.text();
      const ogMatch =
        html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:image["']/i);
      if (ogMatch?.[1]) return ogMatch[1];
    }
  } catch {
    return null;
  }

  return null;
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

async function fetchPlayerSummary(steamId, apiKey) {
  try {
    const url =
      `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/` +
      `?key=${encodeURIComponent(apiKey)}&steamids=${encodeURIComponent(steamId)}`;

    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const player = data?.response?.players?.[0];
    if (!player) return null;

    return {
      steamid: player.steamid || steamId,
      personaname: player.personaname || "",
      avatarfull: player.avatarfull || "",
      avatarmedium: player.avatarmedium || "",
      profileurl: player.profileurl || `https://steamcommunity.com/profiles/${steamId}`
    };
  } catch {
    return null;
  }
}

async function fetchBadgesSummary(steamId, apiKey) {
  try {
    const url =
      `https://api.steampowered.com/IPlayerService/GetBadges/v1/` +
      `?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}`;

    const res = await fetch(url);
    if (!res.ok) {
      return { badgeCount: null, badges: null, badgesPrivate: true };
    }

    const data = await res.json();
    const response = data?.response;
    const badgeList = Array.isArray(response?.badges) ? response.badges : null;

    if (!response || !badgeList) {
      return { badgeCount: null, badges: null, badgesPrivate: true };
    }

    return {
      badgeCount: badgeList.length,
      badges: {
        badge_count: badgeList.length,
        player_xp: response.player_xp ?? null,
        player_level: response.player_level ?? null
      },
      badgesPrivate: false
    };
  } catch {
    return { badgeCount: null, badges: null, badgesPrivate: true };
  }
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