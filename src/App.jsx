import { useState, useEffect, useRef } from "react";
import {
  Gamepad2,
  Trophy,
  Clock,
  CheckCircle2,
  RotateCcw,
  Search,
  X,
  Shuffle,
  Plus,
  CloudDownload,
  Loader2,
  User,
  LogOut,
  LogIn,
  Bookmark,
  HelpCircle,
  Download,
  Upload,
  Library,
  Copy,
  Check,
  Flame,
  Mail,
  UserPlus,
  Award,
  ExternalLink,
  ImageOff
} from "lucide-react";

const ACCOUNT_STORAGE_KEY = "steam_hub_single_account_v4";
const REGISTERED_USERS_KEY = "steam_hub_registered_users_v4";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const normalizeEmailKey = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const getAccountDataKey = (email) =>
  `steam_hub_account_data_${normalizeEmailKey(email)}`;

const DEFAULT_BADGES_STATE = {
  count: null,
  isPrivateOrMissing: true,
  subText:
    "Kullanıcı profil gizliliğinden kaynaklı kullanıcı gizlilik kısmı açılmalıdır."
};

const POPULAR_SHOWCASE_GAMES = [
  {
    id: 1091500,
    title: "Cyberpunk 2077",
    genre: "RPG",
    hoursPlayed: 0,
    unlockedAchievements: 0,
    totalAchievements: 57,
    status: "Oynanmadı",
    tags: ["Popüler", "Hikayeli", "Açık Dünya"],
    wantToPlay: false,
    coverUrl: "https://cdn.akamai.steamstatic.com/steam/apps/1091500/header.jpg"
  },
  {
    id: 1245620,
    title: "ELDEN RING",
    genre: "Aksiyon RPG",
    hoursPlayed: 0,
    unlockedAchievements: 0,
    totalAchievements: 42,
    status: "Oynanmadı",
    tags: ["Popüler", "Zorlu", "Uzun Soluklu"],
    wantToPlay: false,
    coverUrl: "https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg"
  },
  {
    id: 1174180,
    title: "Red Dead Redemption 2",
    genre: "Macera",
    hoursPlayed: 0,
    unlockedAchievements: 0,
    totalAchievements: 51,
    status: "Oynanmadı",
    tags: ["Popüler", "Hikayeli", "Açık Dünya"],
    wantToPlay: false,
    coverUrl: "https://cdn.akamai.steamstatic.com/steam/apps/1174180/header.jpg"
  },
  {
    id: 1086940,
    title: "Baldur's Gate 3",
    genre: "Strateji RPG",
    hoursPlayed: 0,
    unlockedAchievements: 0,
    totalAchievements: 54,
    status: "Oynanmadı",
    tags: ["Popüler", "Hikayeli", "Uzun Soluklu"],
    wantToPlay: false,
    coverUrl: "https://cdn.akamai.steamstatic.com/steam/apps/1086940/header.jpg"
  },
  {
    id: 413150,
    title: "Stardew Valley",
    genre: "Simülasyon",
    hoursPlayed: 0,
    unlockedAchievements: 0,
    totalAchievements: 49,
    status: "Oynanmadı",
    tags: ["Popüler", "Kafa Dinlemelik"],
    wantToPlay: false,
    coverUrl: "https://cdn.akamai.steamstatic.com/steam/apps/413150/header.jpg"
  },
  {
    id: 4704690,
    title: "MECCHA CHAMELEON",
    genre: "Basit Eğlence",
    hoursPlayed: 0,
    unlockedAchievements: 0,
    totalAchievements: 0,
    status: "Oynanmadı",
    tags: ["Popüler", "Çok Oyunculu", "Parti"],
    wantToPlay: false,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4704690/header.jpg"
  }
];

const STATUS_OPTIONS = ["Oynanıyor", "Tamamlandı", "Sırada", "Oynanmadı", "Bırakıldı"];

const STATUS_STYLES = {
  Oynanıyor: "text-emerald-300",
  Tamamlandı: "text-sky-300",
  Sırada: "text-amber-300",
  Oynanmadı: "text-violet-300",
  Bırakıldı: "text-rose-300"
};

const STATUS_DOT = {
  Oynanıyor: "bg-emerald-400",
  Tamamlandı: "bg-sky-400",
  Sırada: "bg-amber-400",
  Oynanmadı: "bg-violet-400",
  Bırakıldı: "bg-rose-400"
};

const QUICK_TAGS = ["Kafa Dinlemelik", "Hikayeli", "Uzun Soluklu", "Tek Oturuşluk"];
const STORE_COVER_CACHE = new Map();

function readStorageJson(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error("LocalStorage yazma hatası:", err);
  }
}

function normalizeGame(game) {
  return {
    ...game,
    genre: game.genre || "Steam",
    hoursPlayed: Number(game.hoursPlayed) || 0,
    unlockedAchievements: Number(game.unlockedAchievements) || 0,
    totalAchievements: Number(game.totalAchievements) || 0,
    tags: Array.isArray(game.tags) ? game.tags : [],
    wantToPlay: Boolean(game.wantToPlay)
  };
}

const getFreshShowcaseGames = () => POPULAR_SHOWCASE_GAMES.map(normalizeGame);

function loadAccountBundle(email) {
  const cleanEmail = normalizeEmailKey(email);
  const emptyBundle = {
    games: getFreshShowcaseGames(),
    steamProfile: null,
    badgesInfo: DEFAULT_BADGES_STATE
  };
  if (!cleanEmail) return emptyBundle;

  const parsed = readStorageJson(getAccountDataKey(cleanEmail));
  if (!parsed) return emptyBundle;

  if (Array.isArray(parsed)) {
    return {
      ...emptyBundle,
      games: parsed.length > 0 ? parsed.map(normalizeGame) : getFreshShowcaseGames()
    };
  }

  return {
    games:
      Array.isArray(parsed.games) && parsed.games.length > 0
        ? parsed.games.map(normalizeGame)
        : getFreshShowcaseGames(),
    steamProfile: parsed.steamProfile || null,
    badgesInfo:
      parsed.badgesInfo && typeof parsed.badgesInfo === "object"
        ? parsed.badgesInfo
        : DEFAULT_BADGES_STATE
  };
}

function saveAccountBundle(email, { games, steamProfile, badgesInfo }) {
  const cleanEmail = normalizeEmailKey(email);
  if (!cleanEmail) return;

  const existing = loadAccountBundle(cleanEmail);
  writeStorageJson(getAccountDataKey(cleanEmail), {
    games: Array.isArray(games) ? games : existing.games,
    steamProfile: steamProfile !== undefined ? steamProfile : existing.steamProfile,
    badgesInfo: badgesInfo !== undefined ? badgesInfo : existing.badgesInfo
  });
}

function extractSteamProfile(data) {
  const raw = data?.player || data?.profile || data?.steamProfile;
  if (!raw || typeof raw !== "object") return null;

  const personaName =
    raw.personaname || raw.personaName || raw.profileName || raw.name || "";
  const avatar =
    raw.avatarfull || raw.avatarFull || raw.avatarmedium || raw.avatar || "";
  const steamId = raw.steamid || raw.steamId || data?.steamId || "";
  const profileUrl =
    raw.profileurl ||
    raw.profileUrl ||
    (steamId ? `https://steamcommunity.com/profiles/${steamId}` : "");

  if (!personaName && !avatar && !steamId) return null;

  return {
    personaName: personaName || `Steam (${steamId})`,
    avatar,
    steamId,
    profileUrl
  };
}

function extractBadgesSummary(data) {
  const explicitCount =
    typeof data?.badgeCount === "number"
      ? data.badgeCount
      : typeof data?.badges?.badge_count === "number"
      ? data.badges.badge_count
      : typeof data?.badges?.total === "number"
      ? data.badges.total
      : Array.isArray(data?.badges)
      ? data.badges.length
      : Array.isArray(data?.badges?.badges)
      ? data.badges.badges.length
      : null;

  const isPrivateOrMissing =
    Boolean(data?.badgesPrivate) ||
    Boolean(data?.badgesError) ||
    explicitCount === null;

  const playerXp = data?.badges?.player_xp ?? data?.playerXp ?? null;
  const playerLevel = data?.badges?.player_level ?? data?.playerLevel ?? null;

  return {
    count: isPrivateOrMissing ? null : explicitCount,
    isPrivateOrMissing,
    subText: isPrivateOrMissing
      ? "Kullanıcı profil gizliliğinden kaynaklı kullanıcı gizlilik kısmı açılmalıdır."
      : playerLevel !== null
      ? `Seviye ${playerLevel}${playerXp !== null ? ` · ${playerXp} XP` : ""}`
      : "Herkese açık Steam rozetleri"
  };
}

function decodeJwtPayload(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function SgmLogo({ className = "h-8 w-8" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#101722" stroke="#5db7f4" strokeWidth="2.2" />
      <path
        d="M27 16H17.5C14.46 16 12 18.46 12 21.5C12 24.54 14.46 27 17.5 27H23.5C26.54 27 29 29.46 29 32.5C29 35.54 26.54 38 23.5 38H13"
        stroke="#5db7f4"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M41 24.5C39.2 21.8 36.2 20 32.8 20C27.3 20 23 24.5 23 30.5C23 36.5 27.3 41 32.8 41C37.4 41 41.2 37.9 42.3 33.5H34.5"
        stroke="#f0b84a"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 48V29L41.5 39.5L51 29V48"
        stroke="#e9eef5"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function buildInitialCoverCandidates(game) {
  const appId = game?.id || game?.appid;
  const urls = [
    game?.coverUrl,
    appId && `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
    appId && `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`
  ];
  return Array.from(new Set(urls.filter(Boolean)));
}

function GameCoverImage({ game, variant = "card" }) {
  const appId = game?.id || game?.appid;
  const [candidates, setCandidates] = useState(() => buildInitialCoverCandidates(game));
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [stage, setStage] = useState(() =>
    buildInitialCoverCandidates(game).length > 0 ? "cdn" : "store_lookup"
  );

  useEffect(() => {
    const fresh = buildInitialCoverCandidates(game);
    setCandidates(fresh);
    setCandidateIndex(0);
    setStage(fresh.length > 0 ? "cdn" : "store_lookup");
  }, [appId, game?.coverUrl]);

  useEffect(() => {
    if (stage !== "store_lookup") return;
    if (!appId) {
      setStage("fallback");
      return;
    }

    let cancelled = false;

    const applyStoreUrl = (storeUrl) => {
      if (cancelled) return;
      if (storeUrl && !candidates.includes(storeUrl)) {
        setCandidates((prev) => [...prev, storeUrl]);
        setCandidateIndex(candidates.length);
        setStage("store_image");
      } else {
        setStage("fallback");
      }
    };

    if (STORE_COVER_CACHE.has(appId)) {
      applyStoreUrl(STORE_COVER_CACHE.get(appId));
      return;
    }

    fetch(`/api/steam?coverFor=${encodeURIComponent(appId)}`)
      .then((res) => res.json())
      .then((data) => {
        const storeUrl = data?.coverUrl || null;
        STORE_COVER_CACHE.set(appId, storeUrl);
        applyStoreUrl(storeUrl);
      })
      .catch(() => {
        STORE_COVER_CACHE.set(appId, null);
        if (!cancelled) setStage("fallback");
      });

    return () => {
      cancelled = true;
    };
  }, [stage, appId, candidates]);

  const handleImageError = () => {
    if (candidateIndex + 1 < candidates.length) {
      setCandidateIndex((prev) => prev + 1);
    } else if (stage === "cdn") {
      setStage("store_lookup");
    } else {
      setStage("fallback");
    }
  };

  if (variant === "compact") {
    if (stage === "fallback") {
      return (
        <div className="flex h-14 w-28 shrink-0 items-center justify-center rounded-md border border-ink-700 bg-ink-800 px-2 text-center text-[10px] leading-tight text-mist-300">
          Beta sürüm · Görsel yok
        </div>
      );
    }
    if (stage === "store_lookup") {
      return <div className="h-14 w-28 shrink-0 animate-pulse rounded-md bg-ink-800" />;
    }
    return (
      <img
        src={candidates[candidateIndex]}
        alt={game.title}
        onError={handleImageError}
        className="h-14 w-28 shrink-0 rounded-md object-cover"
      />
    );
  }

  if (stage === "fallback") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 px-4 text-center">
        <div className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink-600 bg-ink-800 text-mist-300">
          <ImageOff className="h-4 w-4" />
        </div>
        <p className="text-xs font-medium text-mist-300">
          Oyun beta sürümünde olduğundan kapak fotoğrafı çekilemiyor
        </p>
      </div>
    );
  }

  if (stage === "store_lookup") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-ink-800/80 text-xs text-mist-500">
        Mağaza kapağı aranıyor...
      </div>
    );
  }

  return (
    <img
      src={candidates[candidateIndex]}
      alt={game.title}
      loading="lazy"
      onError={handleImageError}
      className="h-full w-full object-cover"
    />
  );
}

export default function App() {
  const initialAccount = readStorageJson(ACCOUNT_STORAGE_KEY, null);
  const initialBundle = loadAccountBundle(initialAccount?.email);

  const [activeTab, setActiveTab] = useState("library");
  const [registeredUsers, setRegisteredUsers] = useState(() =>
    readStorageJson(REGISTERED_USERS_KEY, {})
  );
  const [account, setAccount] = useState(initialAccount);
  const [steamProfile, setSteamProfile] = useState(initialBundle.steamProfile);
  const [badgesInfo, setBadgesInfo] = useState(initialBundle.badgesInfo);
  const [games, setGames] = useState(initialBundle.games);

  const [steamInput, setSteamInput] = useState("");
  const [isFetchingSteam, setIsFetchingSteam] = useState(false);
  const [steamMessage, setSteamMessage] = useState({ type: "", text: "" });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tümü");
  const [tagFilter, setTagFilter] = useState("Tümü");
  const [onlyUnplayedHours, setOnlyUnplayedHours] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  const [highlightedPick, setHighlightedPick] = useState(null);
  const [wishlistTagFilter, setWishlistTagFilter] = useState("Tümü");
  const [addingTagGameId, setAddingTagGameId] = useState(null);
  const [newTagText, setNewTagText] = useState("");

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authStep, setAuthStep] = useState("form");
  const [emailInput, setEmailInput] = useState("");
  const [profileNameInput, setProfileNameInput] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [verifyExpiresAt, setVerifyExpiresAt] = useState(0);
  const [enteredCode, setEnteredCode] = useState("");
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [copiedSummary, setCopiedSummary] = useState(false);
  const fileInputRef = useRef(null);
  const googleBtnRef = useRef(null);

  const updateGamesAndPersist = (updater, overrideMeta = {}) => {
    setGames((prev) => {
      const nextGames = typeof updater === "function" ? updater(prev) : updater;
      const cleanEmail = normalizeEmailKey(account?.email);
      if (cleanEmail) {
        saveAccountBundle(cleanEmail, {
          games: nextGames,
          steamProfile:
            overrideMeta.steamProfile !== undefined
              ? overrideMeta.steamProfile
              : steamProfile,
          badgesInfo:
            overrideMeta.badgesInfo !== undefined
              ? overrideMeta.badgesInfo
              : badgesInfo
        });
      }
      return nextGames;
    });
  };

  const saveRegisteredUser = (userObj) => {
    const cleanEmail = normalizeEmailKey(userObj?.email);
    const currentUsers = readStorageJson(REGISTERED_USERS_KEY, {});
    const updated = { ...currentUsers, [cleanEmail]: { ...userObj, email: cleanEmail } };
    writeStorageJson(REGISTERED_USERS_KEY, updated);
    setRegisteredUsers(updated);
  };

  const completeUserLogin = (userAccount) => {
    const cleanEmail = normalizeEmailKey(userAccount?.email);
    const bundle = loadAccountBundle(cleanEmail);
    const normalizedAccount = { ...userAccount, email: cleanEmail };

    setAccount(normalizedAccount);
    writeStorageJson(ACCOUNT_STORAGE_KEY, normalizedAccount);
    setGames(bundle.games);
    setSteamProfile(bundle.steamProfile);
    setBadgesInfo(bundle.badgesInfo);
    setHighlightedPick(null);
    setStatusFilter("Tümü");
    setTagFilter("Tümü");
    setOnlyUnplayedHours(false);
    setSteamMessage({ type: "", text: "" });
  };

  const handleLogout = () => {
    localStorage.removeItem(ACCOUNT_STORAGE_KEY);
    setAccount(null);
    setSteamProfile(null);
    setBadgesInfo(DEFAULT_BADGES_STATE);
    setGames(getFreshShowcaseGames());
    setHighlightedPick(null);
    setSearchQuery("");
    setStatusFilter("Tümü");
    setTagFilter("Tümü");
    setWishlistTagFilter("Tümü");
    setOnlyUnplayedHours(false);
    setActiveTab("library");
    setSteamInput("");
    setSteamMessage({
      type: "success",
      text: "Çıkış yapıldı. Kişisel kütüphaneniz ve Steam profiliniz gizlendi; giriş yaptığınızda verileriniz geri yüklenecektir."
    });
  };

  useEffect(() => {
    if (!isAuthModalOpen || authStep !== "form" || !GOOGLE_CLIENT_ID) return;

    const renderGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          const payload = decodeJwtPayload(response.credential);
          if (!payload?.email) {
            setAuthError("Google hesap bilgileri alınamadı.");
            return;
          }

          const cleanEmail = normalizeEmailKey(payload.email);
          const storedUsers = readStorageJson(REGISTERED_USERS_KEY, {});
          const existing = storedUsers[cleanEmail];
          const userAccount = existing || {
            email: cleanEmail,
            profileName: payload.name || cleanEmail.split("@")[0],
            provider: "google",
            verified: true,
            createdAt: new Date().toISOString()
          };

          if (!existing) saveRegisteredUser(userAccount);
          completeUserLogin(userAccount);
          setIsAuthModalOpen(false);
        }
      });

      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "filled_black",
        size: "large",
        width: 380,
        text: "continue_with",
        shape: "pill"
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return;
    }

    const scriptId = "google-gsi-client";
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = renderGoogleButton;
      document.body.appendChild(script);
    } else {
      script.addEventListener("load", renderGoogleButton);
      return () => script.removeEventListener("load", renderGoogleButton);
    }
  }, [isAuthModalOpen, authStep, authMode]);

  const allTags = Array.from(new Set(games.flatMap((g) => g.tags || [])));
  const totalGames = games.length;
  const completedGames = games.filter((g) => g.status === "Tamamlandı").length;
  const unplayedGames = games.filter(
    (g) => g.status === "Oynanmadı" || Number(g.hoursPlayed) === 0
  ).length;
  const completionRate =
    totalGames > 0 ? Math.round((completedGames / totalGames) * 100) : 0;
  const totalHours = Math.round(
    games.reduce((acc, g) => acc + (Number(g.hoursPlayed) || 0), 0)
  );
  const totalUnlockedAch = games.reduce(
    (acc, g) => acc + (Number(g.unlockedAchievements) || 0),
    0
  );
  const totalAch = games.reduce(
    (acc, g) => acc + (Number(g.totalAchievements) || 0),
    0
  );
  const achievementRate =
    totalAch > 0 ? Math.round((totalUnlockedAch / totalAch) * 100) : 0;

  const categoryHoursMap = games.reduce((acc, game) => {
    const hours = Number(game.hoursPlayed) || 0;
    if (hours <= 0) return acc;

    const bucketKey =
      game.genre && game.genre !== "Steam"
        ? game.genre
        : (game.tags || []).find((t) => t !== "Steam" && t !== "Oynanmadı") || "Steam";

    acc[bucketKey] = (acc[bucketKey] || 0) + hours;
    return acc;
  }, {});

  const topCategories = Object.entries(categoryHoursMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, hours]) => ({ name, hours: Math.round(hours * 10) / 10 }));

  const dominantCategory = topCategories[0] || null;

  const recommendedGames = (() => {
    const candidates = games.filter(
      (g) => g.status === "Sırada" || g.status === "Oynanmadı" || g.wantToPlay
    );
    const pool = candidates.length > 0 ? candidates : games;

    return pool
      .map((g) => {
        const matchesGenre = dominantCategory && g.genre === dominantCategory.name;
        const matchesTag =
          dominantCategory && (g.tags || []).includes(dominantCategory.name);
        const score =
          (g.wantToPlay ? 4 : 0) +
          (matchesGenre ? 3 : 0) +
          (matchesTag ? 2 : 0) +
          (g.status === "Oynanmadı" ? 1 : 0);

        const reason = dominantCategory
          ? `${dominantCategory.name} alanında ${dominantCategory.hours} saat oynadınız; kütüphanenizdeki uyumlu seçenek.`
          : "Kütüphanenizdeki durum ve oynama kayıtlarına göre öne çıkan oyun.";

        return { game: g, score, reason };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  })();

  const wantToPlayGames = games.filter((g) => g.wantToPlay);
  const wishlistTags = Array.from(
    new Set(wantToPlayGames.flatMap((g) => g.tags || []))
  );
  const filteredWishlist = wantToPlayGames.filter((g) =>
    wishlistTagFilter === "Tümü"
      ? true
      : (g.tags || []).includes(wishlistTagFilter)
  );

  const filteredGames = games
    .filter((game) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        game.title.toLowerCase().includes(q) ||
        (game.genre || "").toLowerCase().includes(q) ||
        (game.tags || []).some((t) => t.toLowerCase().includes(q));
      const matchesStatus = statusFilter === "Tümü" || game.status === statusFilter;
      const matchesTag = tagFilter === "Tümü" || (game.tags || []).includes(tagFilter);
      const matchesZeroHours = !onlyUnplayedHours || Number(game.hoursPlayed) === 0;
      return matchesSearch && matchesStatus && matchesTag && matchesZeroHours;
    })
    .sort((a, b) => {
      if (sortBy === "hoursDesc")
        return (Number(b.hoursPlayed) || 0) - (Number(a.hoursPlayed) || 0);
      if (sortBy === "hoursAsc")
        return (Number(a.hoursPlayed) || 0) - (Number(b.hoursPlayed) || 0);
      if (sortBy === "achDesc") {
        const pctA =
          a.totalAchievements > 0 ? a.unlockedAchievements / a.totalAchievements : -1;
        const pctB =
          b.totalAchievements > 0 ? b.unlockedAchievements / b.totalAchievements : -1;
        return pctB - pctA;
      }
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return 0;
    });

  const handleAutoFetchSteam = async (e) => {
    e.preventDefault();
    if (!steamInput.trim()) return;

    setIsFetchingSteam(true);
    setSteamMessage({ type: "", text: "" });

    try {
      const res = await fetch(
        `/api/steam?input=${encodeURIComponent(
          steamInput.trim()
        )}&includeAchievements=true&includeBadges=true`
      );
      const data = await res.json();

      if (!res.ok || !Array.isArray(data.games)) {
        setSteamMessage({
          type: "error",
          text: data.error || "Steam kütüphanesi çekilemedi."
        });
        return;
      }

      const parsedProfile = extractSteamProfile(data);
      const parsedBadges = extractBadgesSummary(data);

      setSteamProfile(parsedProfile);
      setBadgesInfo(parsedBadges);
      updateGamesAndPersist(data.games.map(normalizeGame), {
        steamProfile: parsedProfile,
        badgesInfo: parsedBadges
      });

      setHighlightedPick(null);
      setStatusFilter("Tümü");
      setTagFilter("Tümü");
      setOnlyUnplayedHours(false);
      setSteamMessage({
        type: "success",
        text: account?.profileName
          ? `${data.totalCount} oyun ve Steam profili '${account.profileName}' hesabına kaydedildi.`
          : `${data.totalCount} oyun önizleme olarak yüklendi. Çıkış yapıldığında kaybolmaması için giriş yapın.`
      });
    } catch {
      setSteamMessage({ type: "error", text: "API sunucusuna bağlanılamadı." });
    } finally {
      setIsFetchingSteam(false);
    }
  };

  const handleExportJson = () => {
    const accountLabel = steamProfile?.personaName || account?.profileName || "Misafir";
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            account: accountLabel,
            steamProfile,
            badgesInfo,
            games
          },
          null,
          2
        )
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `steam-kutuphane-${accountLabel.toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(String(event.target?.result || ""));
        const list = Array.isArray(parsed) ? parsed : parsed?.games;
        if (!Array.isArray(list)) {
          setSteamMessage({ type: "error", text: "Geçersiz JSON yedek dosyası." });
          return;
        }
        const importedProfile = parsed?.steamProfile || steamProfile;
        const importedBadges = parsed?.badgesInfo || badgesInfo;
        if (parsed?.steamProfile) setSteamProfile(parsed.steamProfile);
        if (parsed?.badgesInfo) setBadgesInfo(parsed.badgesInfo);

        updateGamesAndPersist(list.map(normalizeGame), {
          steamProfile: importedProfile,
          badgesInfo: importedBadges
        });
        setHighlightedPick(null);
        setSteamMessage({
          type: "success",
          text: `${list.length} oyun JSON yedeğinden başarıyla geri yüklendi.`
        });
      } catch {
        setSteamMessage({ type: "error", text: "JSON dosyası okunamadı." });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCopySummary = async () => {
    const label = steamProfile?.personaName || account?.profileName || "Misafir";
    const summaryText = `Steam Kütüphane Özeti (${label}): ${totalGames} oyun, ${totalHours} sa toplam süre, %${completionRate} bitirme oranı, %${achievementRate} başarım (${totalUnlockedAch}/${totalAch}).`;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      setCopiedSummary(false);
    }
  };

  const openAuthModal = (initialMode = "login") => {
    setAuthMode(initialMode);
    setAuthStep("form");
    setAuthError("");
    setEnteredCode("");
    setIsAuthModalOpen(true);
  };

  const handleSendVerificationCode = async (e) => {
    e.preventDefault();
    const cleanEmail = normalizeEmailKey(emailInput);
    const cleanName = profileNameInput.trim();
    if (!cleanEmail) return;

    const existingUser = registeredUsers[cleanEmail];
    if (authMode === "signup") {
      if (!cleanName) return;
      if (existingUser) {
        setAuthError(
          "Bu e-posta adresiyle zaten bir hesap açılmış. Lütfen 'Giriş Yap' sekmesini kullanın."
        );
        return;
      }
    } else if (!existingUser) {
      setAuthError(
        "Bu e-posta ile kayıtlı bir hesap bulunamadı. Önce 'Kayıt Ol' sekmesinden hesap oluşturun."
      );
      return;
    }

    setIsAuthLoading(true);
    setAuthError("");

    try {
      const res = await fetch("/api/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          email: cleanEmail,
          profileName: authMode === "signup" ? cleanName : existingUser.profileName
        })
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error || "Doğrulama kodu gönderilemedi.");
        return;
      }

      setVerifyToken(data.token);
      setVerifyExpiresAt(data.expiresAt);
      setEnteredCode("");
      setAuthStep("verify");
    } catch {
      setAuthError("Doğrulama servisine bağlanılamadı.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleVerifyCodeAndAuth = async (e) => {
    e.preventDefault();
    const cleanEmail = normalizeEmailKey(emailInput);
    const cleanName = profileNameInput.trim();
    if (!enteredCode.trim()) return;

    setIsAuthLoading(true);
    setAuthError("");

    try {
      const res = await fetch("/api/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          email: cleanEmail,
          code: enteredCode.trim(),
          token: verifyToken,
          expiresAt: verifyExpiresAt
        })
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error || "Doğrulama kodu hatalı.");
        return;
      }

      const storedUsers = readStorageJson(REGISTERED_USERS_KEY, registeredUsers);
      const finalAccount =
        authMode === "signup"
          ? {
              email: cleanEmail,
              profileName: cleanName,
              provider: "email",
              verified: true,
              createdAt: new Date().toISOString()
            }
          : storedUsers[cleanEmail] || registeredUsers[cleanEmail];

      if (authMode === "signup") saveRegisteredUser(finalAccount);
      completeUserLogin(finalAccount);

      setEmailInput("");
      setProfileNameInput("");
      setVerifyToken("");
      setEnteredCode("");
      setAuthStep("form");
      setIsAuthModalOpen(false);
    } catch {
      setAuthError("Kod doğrulanırken bağlantı hatası oluştu.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleStatusChange = (id, newStatus) => {
    updateGamesAndPersist((prev) =>
      prev.map((game) => (game.id === id ? { ...game, status: newStatus } : game))
    );
  };

  const handleToggleWantToPlay = (id) => {
    updateGamesAndPersist((prev) =>
      prev.map((game) =>
        game.id === id ? { ...game, wantToPlay: !game.wantToPlay } : game
      )
    );
  };

  const handleAddTagToGame = (id, explicitTag = "") => {
    const clean = (explicitTag || newTagText).trim();
    if (!clean) {
      setAddingTagGameId(null);
      return;
    }
    updateGamesAndPersist((prev) =>
      prev.map((game) => {
        if (game.id !== id) return game;
        const existing = game.tags || [];
        return existing.includes(clean)
          ? game
          : { ...game, tags: [...existing, clean] };
      })
    );
    setNewTagText("");
    setAddingTagGameId(null);
  };

  const handlePickWeightedGame = () => {
    const pool =
      recommendedGames.length > 0 ? recommendedGames.map((r) => r.game) : games;
    if (pool.length === 0) return;

    const weightedPool = pool.flatMap((game) => {
      const matchesTop =
        dominantCategory &&
        (game.genre === dominantCategory.name ||
          (game.tags || []).includes(dominantCategory.name));
      const weight = game.wantToPlay ? 4 : matchesTop ? 3 : 1;
      return Array(weight).fill(game);
    });

    const picked = weightedPool[Math.floor(Math.random() * weightedPool.length)];
    const reason = dominantCategory
      ? `${dominantCategory.name} alanında toplam ${dominantCategory.hours} saat oynadınız; bu öneri saat ağırlığınıza göre seçildi.`
      : "Kütüphanenizdeki oynama sürelerine göre öne çıkan seçenek.";

    setHighlightedPick({ game: picked, reason });
  };

  const handleResetData = () => {
    setSteamProfile(null);
    setBadgesInfo(DEFAULT_BADGES_STATE);
    updateGamesAndPersist(getFreshShowcaseGames(), {
      steamProfile: null,
      badgesInfo: DEFAULT_BADGES_STATE
    });
    setHighlightedPick(null);
    setOnlyUnplayedHours(false);
    setSteamMessage({ type: "", text: "" });
  };

  const inputBase =
    "rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-mist-100 placeholder:text-mist-500 outline-none transition focus:border-steam focus:ring-2 focus:ring-steam/25";
  const ghostBtn =
    "inline-flex items-center gap-1.5 rounded-lg border border-ink-600 bg-ink-800 px-3 py-1.5 text-xs font-medium text-mist-300 transition hover:border-ink-500 hover:text-white cursor-pointer";
  const primaryBtn =
    "inline-flex items-center justify-center gap-2 rounded-lg bg-steam px-4 py-2 text-sm font-semibold text-ink-950 transition hover:bg-white disabled:opacity-60 cursor-pointer";

  const TABS = [
    {
      id: "library",
      label: account || steamProfile ? "Kütüphane" : "Popüler Oyunlar",
      count: totalGames,
      icon: Library
    },
    { id: "advisor", label: "Ne Oynasam?", icon: HelpCircle },
    {
      id: "wishlist",
      label: "İstek Listem",
      count: wantToPlayGames.length,
      icon: Bookmark
    }
  ];

  const renderGameCard = (game) => {
    const gameAchPercent =
      game.totalAchievements > 0
        ? Math.min(
            100,
            Math.round((game.unlockedAchievements / game.totalAchievements) * 100)
          )
        : 0;
    const statusKey = STATUS_STYLES[game.status] ? game.status : "Oynanmadı";

    return (
      <article
        key={game.id}
        className="flex flex-col overflow-hidden rounded-lg border border-ink-700 bg-ink-900 transition-colors hover:border-ink-500"
      >
        <div className="relative aspect-[460/215] w-full overflow-hidden bg-ink-800">
          <GameCoverImage game={game} variant="card" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-ink-950/85 to-transparent" />

          <span
            className={`absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink-950/85 px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[statusKey]}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[statusKey]}`} />
            {game.status}
          </span>

          <button
            onClick={() => handleToggleWantToPlay(game.id)}
            title="Oynamak İstediklerime Ekle / Çıkar"
            aria-pressed={game.wantToPlay}
            className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur transition cursor-pointer ${
              game.wantToPlay
                ? "bg-gold text-ink-950"
                : "bg-ink-950/75 text-mist-100 hover:bg-ink-950"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${game.wantToPlay ? "fill-ink-950" : ""}`}
            />
            {game.wantToPlay ? "Listede" : "İstiyorum"}
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 p-4">
          <div>
            <h2 className="font-display text-lg leading-snug font-bold text-white">
              {game.title}
            </h2>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {(game.tags || []).map((tag, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setTagFilter(tag);
                    setActiveTab("library");
                  }}
                  className="rounded-md bg-ink-800 px-2 py-0.5 text-xs text-mist-300 transition hover:bg-ink-700 hover:text-white cursor-pointer"
                >
                  {tag}
                </button>
              ))}

              {addingTagGameId === game.id ? (
                <div className="flex flex-col gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Etiket yaz, Enter'a bas"
                    value={newTagText}
                    onChange={(e) => setNewTagText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddTagToGame(game.id);
                      if (e.key === "Escape") setAddingTagGameId(null);
                    }}
                    className="w-40 rounded-md border border-steam bg-ink-950 px-2 py-1 text-xs text-white outline-none"
                  />
                  <div className="flex flex-wrap gap-1">
                    {QUICK_TAGS.map((qt) => (
                      <button
                        key={qt}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleAddTagToGame(game.id, qt);
                        }}
                        className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-mist-300 hover:bg-steam hover:text-ink-950 cursor-pointer"
                      >
                        + {qt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setAddingTagGameId(game.id);
                    setNewTagText("");
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-dashed border-ink-600 px-2 py-0.5 text-xs text-mist-500 transition hover:border-steam hover:text-steam cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Etiket ekle
                </button>
              )}
            </div>
          </div>

          <div className="mt-auto">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-mist-500">
                <Trophy className="h-3.5 w-3.5 text-gold" />
                Başarımlar
              </span>
              <span className="font-semibold text-mist-100">
                {game.totalAchievements > 0
                  ? `${game.unlockedAchievements}/${game.totalAchievements} · %${gameAchPercent}`
                  : "Başarım yok"}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
              <div
                className="h-full rounded-full bg-gold transition-all duration-300"
                style={{ width: `${gameAchPercent}%` }}
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-ink-700 pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-mist-500">
                <Clock className="h-3.5 w-3.5" />
                <strong className="font-semibold text-mist-100">
                  {game.hoursPlayed} sa
                </strong>
              </span>

              <select
                value={game.status}
                onChange={(e) => handleStatusChange(game.id, e.target.value)}
                aria-label="Oyun durumu"
                className="rounded-lg border border-ink-600 bg-ink-800 px-2.5 py-1.5 text-xs font-medium text-mist-100 outline-none focus:border-steam cursor-pointer"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const stats = [
    {
      label: "Toplam oyun",
      value: totalGames,
      sub: `${completedGames} tamamlandı, ${unplayedGames} oynanmadı`,
      icon: Gamepad2,
      tone: "text-steam"
    },
    {
      label: "Bitirme oranı",
      value: `%${completionRate}`,
      sub: `${completedGames} / ${totalGames} oyun`,
      icon: CheckCircle2,
      tone: "text-sky-300",
      bar: completionRate
    },
    {
      label: "Toplam süre",
      value: `${totalHours} sa`,
      sub: "Tüm oyunların toplamı",
      icon: Clock,
      tone: "text-emerald-300"
    },
    {
      label: "Başarım",
      value: `%${achievementRate}`,
      sub: `${totalUnlockedAch} / ${totalAch} açık`,
      icon: Trophy,
      tone: "text-gold"
    },
    {
      label: "Rozetler",
      value: badgesInfo.isPrivateOrMissing ? "Gizli" : badgesInfo.count,
      sub: badgesInfo.subText,
      icon: Award,
      tone: "text-amber-300"
    }
  ];

  const displayedProfileName =
    steamProfile?.personaName || account?.profileName || "Misafir ziyaretçi";

  return (
    <div className="min-h-screen bg-ink-950 text-mist-100">
      <header className="sticky top-0 z-40 border-b border-ink-700 bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <SgmLogo className="h-8 w-8 shrink-0" />
            <span className="font-display text-base font-bold text-white">
              SteamGameRecommender
            </span>
          </div>

          <div className="flex items-center gap-2">
            {account || steamProfile ? (
              <>
                <span className="hidden text-sm text-mist-300 sm:inline">
                  Merhaba,{" "}
                  <strong className="font-semibold text-white">
                    {displayedProfileName}
                  </strong>
                </span>
                {account && (
                  <button
                    onClick={handleLogout}
                    className={`${ghostBtn} hover:!border-rose-400/50 hover:!text-rose-300`}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Çıkış Yap
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={() => openAuthModal("login")}
                  className={ghostBtn}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Giriş Yap
                </button>
                <button
                  onClick={() => openAuthModal("signup")}
                  className={`${primaryBtn} !py-1.5 !text-xs`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Kayıt Ol
                </button>
              </>
            )}
          </div>
        </div>

        <nav
          className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4"
          aria-label="Ana sekmeler"
        >
          {TABS.map(({ id, label, count, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "border-steam text-white"
                    : "border-transparent text-mist-500 hover:text-mist-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active
                        ? "bg-steam/20 text-steam"
                        : "bg-ink-800 text-mist-500"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <section className="py-10">
          <h1 className="font-display max-w-2xl text-3xl leading-tight font-bold text-white sm:text-4xl">
            Steam kütüphaneni düzene sok, sıradaki oyununu kolayca seç.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist-300 sm:text-base">
            Oynadığın ve satın aldığın tüm oyunları başarım yüzdeleriyle birlikte
            gör. Her oyunu oynanıyor, tamamlandı, sırada, oynanmadı veya
            bırakıldı olarak işaretle, kendi etiketlerini ekle ve ne
            oynayacağına rahatça karar ver.
          </p>

          <form
            onSubmit={handleAutoFetchSteam}
            className="mt-6 flex max-w-2xl flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="text"
              placeholder="Steam profil linki veya 17 haneli Steam ID girin"
              value={steamInput}
              onChange={(e) => setSteamInput(e.target.value)}
              aria-label="Steam profil linki veya 17 haneli Steam ID"
              className={`${inputBase} flex-1 !py-2.5`}
            />
            <button
              type="submit"
              disabled={isFetchingSteam}
              className={`${primaryBtn} !py-2.5`}
            >
              {isFetchingSteam ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Çekiliyor...
                </>
              ) : (
                <>
                  <CloudDownload className="h-4 w-4" />
                  Kütüphaneyi Çek
                </>
              )}
            </button>
          </form>

          {steamMessage.text && (
            <p
              role="status"
              className={`mt-3 max-w-2xl rounded-lg border px-3 py-2 text-sm ${
                steamMessage.type === "success"
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                  : "border-rose-400/30 bg-rose-400/10 text-rose-200"
              }`}
            >
              {steamMessage.text}
            </p>
          )}
        </section>

        <section className="mb-8 flex flex-col gap-3 border-y border-ink-700 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {steamProfile?.avatar ? (
              <img
                src={steamProfile.avatar}
                alt={steamProfile.personaName}
                className="h-11 w-11 shrink-0 rounded-full border border-steam/50 object-cover"
              />
            ) : (
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink-700 font-display text-base font-bold text-steam">
                {account ? (
                  account.profileName.charAt(0).toUpperCase()
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className="font-semibold text-white">
                  {displayedProfileName}
                </span>
                {steamProfile?.profileUrl ? (
                  <a
                    href={steamProfile.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-steam hover:underline"
                  >
                    Steam Profili
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  account && (
                    <span className="truncate text-mist-500">
                      {account.email}
                    </span>
                  )
                )}
              </div>
              <p className="text-xs text-mist-500">
                {steamProfile
                  ? `Steam profili bağlı${
                      steamProfile.steamId ? ` · ID: ${steamProfile.steamId}` : ""
                    }`
                  : account
                  ? "Kütüphanen, durumların, etiketlerin ve istek listen hesabına özel saklanır."
                  : "Şu an popüler oyunları görüyorsun. Kendi kütüphaneni saklamak için giriş yap veya Steam profili çek."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleCopySummary} className={ghostBtn}>
              {copiedSummary ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Özeti Kopyala
                </>
              )}
            </button>
            <button onClick={handleExportJson} className={ghostBtn}>
              <Download className="h-3.5 w-3.5" />
              JSON İndir
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className={ghostBtn}
            >
              <Upload className="h-3.5 w-3.5" />
              JSON Yükle
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJsonFile}
              className="hidden"
            />
            <button onClick={handleResetData} className={ghostBtn}>
              <RotateCcw className="h-3.5 w-3.5" />
              Sıfırla
            </button>
          </div>
        </section>

        {activeTab === "library" && (
          <>
            <section className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-ink-700 bg-ink-700 sm:grid-cols-3 lg:grid-cols-5">
              {stats.map(({ label, value, sub, icon: Icon, tone, bar }) => (
                <div key={label} className="bg-ink-900 p-4 sm:p-5">
                  <div className="flex items-center justify-between text-sm text-mist-500">
                    {label}
                    <Icon className={`h-4 w-4 shrink-0 ${tone}`} />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                    {value}
                  </p>
                  {bar !== undefined && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
                      <div
                        className="h-full rounded-full bg-sky-400 transition-all duration-300"
                        style={{ width: `${bar}%` }}
                      />
                    </div>
                  )}
                  <p className="mt-1.5 leading-snug text-xs text-mist-500">
                    {sub}
                  </p>
                </div>
              ))}
            </section>

            <section className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mist-500" />
                <input
                  type="text"
                  placeholder="Oyun adı, tür veya etiket ara"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Oyun ara"
                  className={`${inputBase} w-full !pl-9`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setOnlyUnplayedHours((prev) => !prev)}
                  aria-pressed={onlyUnplayedHours}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition cursor-pointer ${
                    onlyUnplayedHours
                      ? "border-steam bg-steam/15 text-steam"
                      : "border-ink-600 bg-ink-900 text-mist-300 hover:border-ink-500"
                  }`}
                >
                  <Flame className="h-4 w-4" />0 saat oynananlar
                </button>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Duruma göre filtrele"
                  className={`${inputBase} cursor-pointer`}
                >
                  <option value="Tümü">Tüm durumlar</option>
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  aria-label="Etikete göre filtrele"
                  className={`${inputBase} cursor-pointer`}
                >
                  <option value="Tümü">Tüm etiketler</option>
                  {allTags.map((tag) => (
                    <option key={tag} value={tag}>
                      #{tag}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sıralama"
                  className={`${inputBase} cursor-pointer`}
                >
                  <option value="default">Varsayılan sıra</option>
                  <option value="hoursDesc">En çok oynanan</option>
                  <option value="hoursAsc">En az oynanan</option>
                  <option value="achDesc">Başarım yüzdesi</option>
                  <option value="title">İsme göre (A-Z)</option>
                </select>
              </div>
            </section>

            {filteredGames.length === 0 ? (
              <div className="rounded-lg border border-dashed border-ink-600 p-10 text-center text-sm text-mist-500">
                Bu filtrelerle eşleşen oyun yok. Aramayı veya filtreleri
                değiştirmeyi dene.
              </div>
            ) : (
              <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGames.map((game) => renderGameCard(game))}
              </section>
            )}
          </>
        )}

        {activeTab === "advisor" && (
          <section className="space-y-6">
            <div className="rounded-lg border border-ink-700 bg-ink-900 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Oynama süresine göre öneriler
                  </h2>
                  {dominantCategory ? (
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-mist-300">
                      <strong className="text-gold">
                        {dominantCategory.name}
                      </strong>{" "}
                      alanında toplam{" "}
                      <strong className="text-white">
                        {dominantCategory.hours} saat
                      </strong>{" "}
                      oynadın. Kütüphanende bu çizgiye uyan oyunlar aşağıda.
                    </p>
                  ) : (
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-mist-300">
                      Öneriler kütüphanendeki oynama sürelerine göre hazırlandı.
                    </p>
                  )}

                  {topCategories.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {topCategories.slice(0, 4).map((cat) => (
                        <span
                          key={cat.name}
                          className="rounded-md bg-ink-800 px-2.5 py-1 text-xs text-mist-300"
                        >
                          {cat.name}:{" "}
                          <strong className="text-gold">{cat.hours} sa</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={handlePickWeightedGame}
                  className={`${primaryBtn} shrink-0 !bg-gold !px-5 !py-3 hover:!bg-white`}
                >
                  <Shuffle className="h-4 w-4" />
                  Bana bir oyun seç
                </button>
              </div>

              {highlightedPick && (
                <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-gold/40 bg-gold/10 p-3 sm:p-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <GameCoverImage
                      game={highlightedPick.game}
                      variant="compact"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold text-white">
                        {highlightedPick.game.title}{" "}
                        <span className="font-sans text-xs font-normal text-gold">
                          {highlightedPick.game.hoursPlayed} sa ·{" "}
                          {highlightedPick.game.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-mist-300">
                        {highlightedPick.reason}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setHighlightedPick(null)}
                    aria-label="Seçimi kapat"
                    className="rounded-lg p-1.5 text-mist-300 hover:bg-ink-800 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recommendedGames.map(({ game }) => renderGameCard(game))}
            </div>
          </section>
        )}

        {activeTab === "wishlist" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  İstek listem ({filteredWishlist.length})
                </h2>
                <p className="text-sm text-mist-500">
                  “İstiyorum” ile eklediğin oyunları etiketlerine göre filtrele
                  ve durumlarını yönet.
                </p>
              </div>

              {wishlistTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {["Tümü", ...wishlistTags].map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setWishlistTagFilter(tag)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                        wishlistTagFilter === tag
                          ? "bg-steam text-ink-950"
                          : "bg-ink-800 text-mist-300 hover:bg-ink-700"
                      }`}
                    >
                      {tag === "Tümü" ? tag : `#${tag}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {filteredWishlist.length === 0 ? (
              <div className="rounded-lg border border-dashed border-ink-600 p-10 text-center text-sm text-mist-500">
                Listen henüz boş. Kütüphane veya Ne Oynasam sekmesindeki
                kartlarda <strong className="text-gold">İstiyorum</strong>{" "}
                butonuna basarak oyun ekleyebilirsin.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredWishlist.map((game) => renderGameCard(game))}
              </div>
            )}
          </section>
        )}
      </main>
      <footer className="border-t border-ink-800 py-6 text-center text-xs text-mist-500">
        <div className="mx-auto max-w-6xl space-y-1 px-4">
          <p>© 2026 SteamGameRecommender · Tüm hakları saklıdır.</p>
          <p className="text-[11px] text-mist-500/80">
            Bu proje Valve Corporation veya Steam ile resmi olarak bağlantılı değildir.
          </p>
        </div>
      </footer>
      {isAuthModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-ink-600 bg-ink-900 p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex flex-1 rounded-lg bg-ink-800 p-1">
                {[
                  { mode: "login", label: "Giriş Yap" },
                  { mode: "signup", label: "Kayıt Ol" }
                ].map(({ mode, label }) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setAuthMode(mode);
                      setAuthStep("form");
                      setAuthError("");
                    }}
                    className={`flex-1 rounded-md px-3 py-1.5 text-sm font-semibold transition cursor-pointer ${
                      authMode === mode
                        ? "bg-ink-600 text-white"
                        : "text-mist-500 hover:text-mist-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setIsAuthModalOpen(false)}
                aria-label="Kapat"
                className="rounded-lg p-1.5 text-mist-500 hover:bg-ink-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {authStep === "form" ? (
              <>
                <p className="mb-4 text-sm leading-relaxed text-mist-300">
                  {authMode === "signup"
                    ? "Yeni hesap oluşturmak için e-posta adresini ve profil adını gir. Aynı e-posta ile ikinci kez kayıt açılamaz."
                    : "Kayıtlı e-posta adresini gir, sana gönderilen doğrulama koduyla giriş yap."}
                </p>

                <form
                  onSubmit={handleSendVerificationCode}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-mist-100">
                      <Mail className="h-4 w-4 text-mist-500" />
                      E-posta adresi
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="ornek@mail.com"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className={`${inputBase} w-full`}
                    />
                  </div>

                  {authMode === "signup" && (
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-mist-100">
                        <User className="h-4 w-4 text-mist-500" />
                        Profil / kullanıcı adı
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Örn: OyuncuAdi"
                        value={profileNameInput}
                        onChange={(e) => setProfileNameInput(e.target.value)}
                        className={`${inputBase} w-full`}
                      />
                    </div>
                  )}

                  {authError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isAuthLoading}
                    className={`${primaryBtn} w-full`}
                  >
                    {isAuthLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Kod gönderiliyor...
                      </>
                    ) : authMode === "signup" ? (
                      "Doğrulama Kodu Gönder ve Kayıt Ol"
                    ) : (
                      "Giriş Kodu Gönder"
                    )}
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3 text-xs text-mist-500">
                  <div className="h-px flex-1 bg-ink-700" />
                  veya
                  <div className="h-px flex-1 bg-ink-700" />
                </div>

                {GOOGLE_CLIENT_ID ? (
                  <div ref={googleBtnRef} className="flex justify-center" />
                ) : (
                  <div className="rounded-lg border border-ink-700 bg-ink-950/60 p-3 text-center text-xs leading-relaxed text-mist-500">
                    Tek tuşla{" "}
                    <strong className="text-mist-100">Gmail ile giriş</strong>{" "}
                    butonunu açmak için{" "}
                    <code className="text-steam">.env.local</code> dosyasına
                    ücretsiz{" "}
                    <code className="text-steam">VITE_GOOGLE_CLIENT_ID</code>{" "}
                    eklemen yeterli.
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="mb-4 text-sm leading-relaxed text-mist-300">
                  <strong className="text-white">{emailInput}</strong> adresine 6
                  haneli doğrulama kodu gönderildi. Mail kutundaki kodu gir.
                </p>

                <form onSubmit={handleVerifyCodeAndAuth} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-mist-100">
                      6 haneli doğrulama kodu
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={enteredCode}
                      onChange={(e) => setEnteredCode(e.target.value)}
                      className={`${inputBase} w-full text-center font-mono text-lg tracking-[0.5em]`}
                    />
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200"
                    >
                      {authError}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthStep("form");
                        setAuthError("");
                      }}
                      className={ghostBtn}
                    >
                      Geri dön
                    </button>

                    <button
                      type="submit"
                      disabled={isAuthLoading}
                      className={primaryBtn}
                    >
                      {isAuthLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Doğrulanıyor...
                        </>
                      ) : authMode === "signup" ? (
                        "Kodu Onayla ve Kaydı Tamamla"
                      ) : (
                        "Kodu Onayla ve Giriş Yap"
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}