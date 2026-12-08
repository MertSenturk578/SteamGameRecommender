import { useState, useEffect, useRef } from "react";
import {
  Gamepad2,
  Trophy,
  Clock,
  CheckCircle2,
  RotateCcw,
  Search,
  X,
  Tag,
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
  UserPlus
} from "lucide-react";

const ACCOUNT_STORAGE_KEY = "steam_hub_single_account_v4";
const REGISTERED_USERS_KEY = "steam_hub_registered_users_v4";
const getAccountDataKey = (email) =>
  `steam_hub_account_data_${email.trim().toLowerCase()}`;

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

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
    id: 292030,
    title: "The Witcher 3: Wild Hunt",
    genre: "RPG",
    hoursPlayed: 0,
    unlockedAchievements: 0,
    totalAchievements: 78,
    status: "Oynanmadı",
    tags: ["Popüler", "Hikayeli"],
    wantToPlay: false,
    coverUrl: "https://cdn.akamai.steamstatic.com/steam/apps/292030/header.jpg"
  }
];

const STATUS_OPTIONS = ["Oynanıyor", "Tamamlandı", "Sırada", "Oynanmadı", "Bırakıldı"];

const STATUS_STYLES = {
  "Oynanıyor": "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  "Tamamlandı": "bg-sky-500/15 text-sky-300 border-sky-500/30",
  "Sırada": "bg-amber-500/15 text-amber-300 border-amber-500/30",
  "Oynanmadı": "bg-violet-500/15 text-violet-300 border-violet-500/30",
  "Bırakıldı": "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

const QUICK_TAGS = ["Kafa Dinlemelik", "Hikayeli", "Uzun Soluklu", "Tek Oturuşluk"];

function normalizeGame(game) {
  return {
    ...game,
    genre: game.genre || "Steam",
    hoursPlayed: Number(game.hoursPlayed) || 0,
    unlockedAchievements: Number(game.unlockedAchievements) || 0,
    totalAchievements: Number(game.totalAchievements) || 0,
    tags: Array.isArray(game.tags) ? game.tags : [],
    wantToPlay: Boolean(game.wantToPlay),
  };
}

function getFreshShowcaseGames() {
  return POPULAR_SHOWCASE_GAMES.map(normalizeGame);
}

function loadUserGamesFromStorage(email) {
  if (!email) return getFreshShowcaseGames();
  try {
    const saved = localStorage.getItem(getAccountDataKey(email));
    if (!saved) return getFreshShowcaseGames();
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.map(normalizeGame)
      : getFreshShowcaseGames();
  } catch {
    return getFreshShowcaseGames();
  }
}

function decodeJwtPayload(token) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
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

export default function App() {
  // "library" | "advisor" | "wishlist"
  const [activeTab, setActiveTab] = useState("library");

  const [registeredUsers, setRegisteredUsers] = useState(() => {
    try {
      const saved = localStorage.getItem(REGISTERED_USERS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [account, setAccount] = useState(() => {
    try {
      const saved = localStorage.getItem(ACCOUNT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [games, setGames] = useState(() => {
    try {
      const savedAcc = localStorage.getItem(ACCOUNT_STORAGE_KEY);
      const parsedAcc = savedAcc ? JSON.parse(savedAcc) : null;
      return parsedAcc?.email
        ? loadUserGamesFromStorage(parsedAcc.email)
        : getFreshShowcaseGames();
    } catch {
      return getFreshShowcaseGames();
    }
  });

  const updateGamesAndPersist = (updater) => {
    setGames((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (account?.email) {
        try {
          localStorage.setItem(getAccountDataKey(account.email), JSON.stringify(next));
        } catch (err) {
          console.error("Hesap verisi kayıt hatası:", err);
        }
      }
      return next;
    });
  };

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

  // Sign Up / Log In Modal State'leri
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // "login" | "signup"
  const [authStep, setAuthStep] = useState("form"); // "form" | "verify"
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

  const saveRegisteredUser = (userObj) => {
    setRegisteredUsers((prev) => {
      const updated = { ...prev, [userObj.email]: userObj };
      localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const completeUserLogin = (userAccount) => {
    setAccount(userAccount);
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(userAccount));
    setGames(loadUserGamesFromStorage(userAccount.email));
    setHighlightedPick(null);
    setStatusFilter("Tümü");
    setTagFilter("Tümü");
    setOnlyUnplayedHours(false);
    setSteamMessage({ type: "", text: "" });
  };

  const handleLogout = () => {
    setAccount(null);
    localStorage.removeItem(ACCOUNT_STORAGE_KEY);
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
      text: "Çıkış yapıldı. Kişisel kütüphaneniz gizlendi; giriş yaptığınızda verileriniz geri yüklenecektir."
    });
  };

  // Google Identity Services (Gmail Tek Tuşla Giriş)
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

          const cleanEmail = payload.email.trim().toLowerCase();
          const existing = registeredUsers[cleanEmail];
          const userAccount = existing || {
            email: cleanEmail,
            profileName: payload.name || cleanEmail.split("@")[0],
            provider: "google",
            verified: true,
            createdAt: new Date().toISOString()
          };

          if (!existing) {
            saveRegisteredUser(userAccount);
          }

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
  }, [isAuthModalOpen, authStep, authMode, registeredUsers]);

  const allTags = Array.from(new Set(games.flatMap((g) => g.tags || [])));

  const totalGames = games.length;
  const completedGames = games.filter((g) => g.status === "Tamamlandı").length;
  const unplayedGames = games.filter(
    (g) => g.status === "Oynanmadı" || Number(g.hoursPlayed) === 0
  ).length;
  const completionRate = totalGames > 0 ? Math.round((completedGames / totalGames) * 100) : 0;
  const totalHours = Math.round(
    games.reduce((acc, g) => acc + (Number(g.hoursPlayed) || 0), 0)
  );

  const totalUnlockedAch = games.reduce(
    (acc, g) => acc + (Number(g.unlockedAchievements) || 0),
    0
  );
  const totalAch = games.reduce((acc, g) => acc + (Number(g.totalAchievements) || 0), 0);
  const achievementRate = totalAch > 0 ? Math.round((totalUnlockedAch / totalAch) * 100) : 0;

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

    const scored = pool.map((g) => {
      const matchesGenre = dominantCategory && g.genre === dominantCategory.name;
      const matchesTag = dominantCategory && (g.tags || []).includes(dominantCategory.name);
      const score =
        (g.wantToPlay ? 4 : 0) +
        (matchesGenre ? 3 : 0) +
        (matchesTag ? 2 : 0) +
        (g.status === "Oynanmadı" ? 1 : 0);

      const reason = dominantCategory
        ? `${dominantCategory.name} alanında ${dominantCategory.hours} saat oynadınız; kütüphanenizdeki uyumlu seçenek.`
        : `Kütüphanenizdeki durum ve oynama kayıtlarına göre öne çıkan oyun.`;

      return { game: g, score, reason };
    });

    return scored.sort((a, b) => b.score - a.score).slice(0, 6);
  })();

  const wantToPlayGames = games.filter((g) => g.wantToPlay);
  const wishlistTags = Array.from(new Set(wantToPlayGames.flatMap((g) => g.tags || [])));
  const filteredWishlist = wantToPlayGames.filter((g) =>
    wishlistTagFilter === "Tümü" ? true : (g.tags || []).includes(wishlistTagFilter)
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
      if (sortBy === "hoursDesc") return (Number(b.hoursPlayed) || 0) - (Number(a.hoursPlayed) || 0);
      if (sortBy === "hoursAsc") return (Number(a.hoursPlayed) || 0) - (Number(b.hoursPlayed) || 0);
      if (sortBy === "achDesc") {
        const pctA = a.totalAchievements > 0 ? a.unlockedAchievements / a.totalAchievements : -1;
        const pctB = b.totalAchievements > 0 ? b.unlockedAchievements / b.totalAchievements : -1;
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
        `/api/steam?input=${encodeURIComponent(steamInput.trim())}&includeAchievements=true`
      );
      const data = await res.json();

      if (!res.ok || !Array.isArray(data.games)) {
        setSteamMessage({
          type: "error",
          text: data.error || "Steam kütüphanesi çekilemedi."
        });
        return;
      }

      const normalized = data.games.map(normalizeGame);
      updateGamesAndPersist(normalized);
      setHighlightedPick(null);
      setStatusFilter("Tümü");
      setTagFilter("Tümü");
      setOnlyUnplayedHours(false);
      setSteamMessage({
        type: "success",
        text: account?.profileName
          ? `${data.totalCount} oyun Steam'den çekildi ve '${account.profileName}' hesabına kaydedildi.`
          : `${data.totalCount} oyun önizleme olarak yüklendi. Çıkış yapıldığında kaybolmaması için giriş yapın.`
      });
    } catch {
      setSteamMessage({
        type: "error",
        text: "API sunucusuna bağlanılamadı."
      });
    } finally {
      setIsFetchingSteam(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: account?.profileName || "Misafir",
      games
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `steam-kutuphane-${(account?.profileName || "misafir").toLowerCase()}.json`;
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
          setSteamMessage({
            type: "error",
            text: "Geçersiz JSON yedek dosyası."
          });
          return;
        }
        updateGamesAndPersist(list.map(normalizeGame));
        setHighlightedPick(null);
        setSteamMessage({
          type: "success",
          text: `${list.length} oyun JSON yedeğinden başarıyla geri yüklendi.`
        });
      } catch {
        setSteamMessage({
          type: "error",
          text: "JSON dosyası okunamadı."
        });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCopySummary = async () => {
    const label = account?.profileName || "Misafir";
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
    const cleanEmail = emailInput.trim().toLowerCase();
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
    }

    if (authMode === "login" && !existingUser) {
      setAuthError(
        "Bu e-posta ile kayıtlı bir hesap bulunamadı. Önce 'Kayıt Ol' sekmesinden hesap oluşturun."
      );
      return;
    }

    const targetName = authMode === "signup" ? cleanName : existingUser.profileName;

    setIsAuthLoading(true);
    setAuthError("");

    try {
      const res = await fetch("/api/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          email: cleanEmail,
          profileName: targetName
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
    const cleanEmail = emailInput.trim().toLowerCase();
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

      const existingUser = registeredUsers[cleanEmail];
      const finalAccount =
        authMode === "signup"
          ? {
              email: cleanEmail,
              profileName: cleanName,
              provider: "email",
              verified: true,
              createdAt: new Date().toISOString()
            }
          : existingUser;

      if (authMode === "signup") {
        saveRegisteredUser(finalAccount);
      }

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
        if (existing.includes(clean)) return game;
        return { ...game, tags: [...existing, clean] };
      })
    );
    setNewTagText("");
    setAddingTagGameId(null);
  };

  const handlePickWeightedGame = () => {
    const pool = recommendedGames.length > 0 ? recommendedGames.map((r) => r.game) : games;
    if (pool.length === 0) return;

    const weightedPool = [];
    for (const game of pool) {
      const matchesTop =
        dominantCategory &&
        (game.genre === dominantCategory.name ||
          (game.tags || []).includes(dominantCategory.name));
      const weight = game.wantToPlay ? 4 : matchesTop ? 3 : 1;
      for (let i = 0; i < weight; i++) {
        weightedPool.push(game);
      }
    }

    const picked = weightedPool[Math.floor(Math.random() * weightedPool.length)];
    const reason = dominantCategory
      ? `${dominantCategory.name} alanında toplam ${dominantCategory.hours} saat oynadınız; bu öneri saat ağırlığınıza göre seçildi.`
      : `Kütüphanenizdeki oynama sürelerine göre öne çıkan seçenek.`;

    setHighlightedPick({ game: picked, reason });
  };

  const handleResetData = () => {
    const fresh = getFreshShowcaseGames();
    updateGamesAndPersist(fresh);
    setHighlightedPick(null);
    setOnlyUnplayedHours(false);
    setSteamMessage({ type: "", text: "" });
  };

  const renderGameCard = (game) => {
    const gameAchPercent =
      game.totalAchievements > 0
        ? Math.min(100, Math.round((game.unlockedAchievements / game.totalAchievements) * 100))
        : 0;

    return (
      <article
        key={game.id}
        className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-lg transition hover:border-slate-700"
      >
        <div className="relative h-40 w-full overflow-hidden bg-slate-800">
          <img
            src={game.coverUrl}
            alt={game.title}
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />

          <span
            className={`absolute top-3 right-3 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-md ${
              STATUS_STYLES[game.status] || STATUS_STYLES["Oynanmadı"]
            }`}
          >
            {game.status}
          </span>

          <button
            onClick={() => handleToggleWantToPlay(game.id)}
            title="Oynamak İstediklerime Ekle / Çıkar"
            className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition cursor-pointer ${
              game.wantToPlay
                ? "border-amber-400/60 bg-amber-500/25 text-amber-200"
                : "border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-amber-400/40"
            }`}
          >
            <Bookmark className="h-3 w-3" />
            {game.wantToPlay ? "İstek Listesinde" : "İstiyorum"}
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <h2 className="text-xl font-bold text-white">{game.title}</h2>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {(game.tags || []).map((tag, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setTagFilter(tag);
                    setActiveTab("library");
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 text-[11px] font-medium text-indigo-300 transition hover:border-indigo-500/50 cursor-pointer"
                >
                  <Tag className="h-2.5 w-2.5" />
                  {tag}
                </button>
              ))}

              {addingTagGameId === game.id ? (
                <div className="flex flex-col gap-1">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Etiket + Enter"
                    value={newTagText}
                    onChange={(e) => setNewTagText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddTagToGame(game.id);
                      if (e.key === "Escape") setAddingTagGameId(null);
                    }}
                    className="w-28 rounded-md border border-indigo-500 bg-slate-950 px-2 py-0.5 text-[11px] text-white outline-none"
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
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-indigo-600 hover:text-white cursor-pointer"
                      >
                        +{qt}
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
                  className="inline-flex items-center gap-0.5 rounded-md border border-dashed border-slate-700 px-2 py-0.5 text-[11px] text-slate-400 transition hover:border-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  <Plus className="h-2.5 w-2.5" />
                  Etiket
                </button>
              )}
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Başarımlar</span>
                <span className="font-semibold text-amber-300">
                  {game.totalAchievements > 0
                    ? `${game.unlockedAchievements}/${game.totalAchievements} (%${gameAchPercent})`
                    : "Oynanmadı / Başarım Yok"}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${gameAchPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800 pt-4 text-xs">
            <span className="text-slate-400">
              Süre: <strong className="text-slate-200">{game.hoursPlayed} sa</strong>
            </span>

            <select
              value={game.status}
              onChange={(e) => handleStatusChange(game.id, e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 outline-none focus:border-indigo-500 cursor-pointer"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Üst Klasik Web Barı */}
      <nav className="border-b border-slate-800 bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="h-5 w-5 text-indigo-400" />
            <span className="text-sm font-bold tracking-wide text-white">
              Steam Oyun Kütüphaneniz
            </span>
          </div>

          <div className="flex items-center gap-2">
            {account ? (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-500/50 hover:text-rose-300 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Çıkış Yap
              </button>
            ) : (
              <>
                <button
                  onClick={() => openAuthModal("login")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Giriş Yap
                </button>
                <button
                  onClick={() => openAuthModal("signup")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Kayıt Ol
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-4 py-7">
        {/* Profil Bandı */}
        <div className="rounded-t-2xl border border-b-0 border-slate-800 bg-slate-900/70 px-5 py-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                <User className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white">
                    {account ? account.profileName : "Misafir Ziyaretçi"}
                  </span>
                  {account && (
                    <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-400">
                      {account.email}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  {account
                    ? "Kütüphaneniz, durumlarınız, etiketleriniz ve istek listeniz hesabınıza özel saklanır; çıkış yaptığınızda gizlenir."
                    : "Şu an popüler oyunlar vitrinini görüntülüyorsunuz. Kendi kütüphanenizi kaydedip saklamak için giriş yapın."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Kopyalandı
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-amber-400" />
                    Özeti Kopyala
                  </>
                )}
              </button>

              <button
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-indigo-400" />
                JSON İndir
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-400" />
                JSON Yükle
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJsonFile}
                className="hidden"
              />

              <button
                onClick={handleResetData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Sıfırla
              </button>
            </div>
          </div>
        </div>

        {/* Yatay Klasik Sekme Şeridi + Sağda Kullanıcı Adı */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border border-slate-800 bg-slate-900 px-5">
          <div className="flex flex-wrap items-center gap-6">
            <button
              onClick={() => setActiveTab("library")}
              className={`inline-flex items-center gap-2 border-b-2 py-3.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "library"
                  ? "border-indigo-400 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Library className="h-3.5 w-3.5" />
              {account ? `KÜTÜPHANE (${totalGames})` : `POPÜLER OYUNLAR (${totalGames})`}
            </button>

            <button
              onClick={() => setActiveTab("advisor")}
              className={`inline-flex items-center gap-2 border-b-2 py-3.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "advisor"
                  ? "border-amber-400 text-amber-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              NE OYNASAM?
            </button>

            <button
              onClick={() => setActiveTab("wishlist")}
              className={`inline-flex items-center gap-2 border-b-2 py-3.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "wishlist"
                  ? "border-emerald-400 text-emerald-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              OYNAMAK İSTEDİKLERİM ({wantToPlayGames.length})
            </button>
          </div>

          <div className="py-2 text-xs font-medium text-indigo-300">
            Kullanıcı: <strong className="text-white">{account ? account.profileName : "Misafir"}</strong>
          </div>
        </div>

        {/* Açıklama & Otomatik Steam Çekme Kutusu */}
        <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="mb-4 text-sm leading-relaxed text-slate-300">
            Steam üzerinde oynadığınız veya satın almış olduğunuz bütün oyunları başarım yüzdeleri ve puanlarıyla birlikte görün ve kendiniz için oynanıyor, tamamlandı, sırada, oynanmadı ve bırakıldı şeklinde düzenleyin ve oyunları kendi isteklerinize göre etiketleyip daha rahat bir şekilde karar verin şimdiden iyi oyunlar!
          </p>

          <form onSubmit={handleAutoFetchSteam} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Steam profil linki, kullanıcı adı veya 17 haneli Steam ID girin..."
              value={steamInput}
              onChange={(e) => setSteamInput(e.target.value)}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={isFetchingSteam}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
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
              className={`mt-2.5 text-xs ${
                steamMessage.type === "success" ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {steamMessage.text}
            </p>
          )}
        </section>

        {/* 1. SEKME: KÜTÜPHANE / POPÜLER OYUNLAR */}
        {activeTab === "library" && (
          <>
            <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-sm font-medium">Toplam Oyun</span>
                  <Gamepad2 className="h-5 w-5 text-indigo-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-white">{totalGames}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {completedGames} tamamlandı • {unplayedGames} oynanmadı
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-sm font-medium">Bitirme Oranı</span>
                  <CheckCircle2 className="h-5 w-5 text-sky-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-white">%{completionRate}</p>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all duration-300"
                    style={{ width: `${completionRate}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-sm font-medium">Toplam Oynama Saati</span>
                  <Clock className="h-5 w-5 text-emerald-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-white">{totalHours} sa</p>
                <p className="mt-1 text-xs text-slate-400">Kayıtlı tüm oyunların toplamı</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-sm font-medium">Başarım Yüzdesi</span>
                  <Trophy className="h-5 w-5 text-amber-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-white">%{achievementRate}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {totalUnlockedAch} / {totalAch} başarım açık
                </p>
              </div>
            </section>

            <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Oyun adı, tür veya etiket ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pr-4 pl-10 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => setOnlyUnplayedHours((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    onlyUnplayedHours
                      ? "border-violet-400 bg-violet-500/20 text-violet-200"
                      : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  0 Saat Oynananlar
                </button>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="Tümü">Tüm Durumlar</option>
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="Tümü">Tüm Etiketler</option>
                  {allTags.map((tag) => (
                    <option key={tag} value={tag}>
                      #{tag}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="default">Varsayılan Sıra</option>
                  <option value="hoursDesc">En Çok Oynanan</option>
                  <option value="hoursAsc">En Az Oynanan</option>
                  <option value="achDesc">Başarım Yüzdesi</option>
                  <option value="title">İsme Göre (A-Z)</option>
                </select>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredGames.map((game) => renderGameCard(game))}
            </section>
          </>
        )}

        {/* 2. SEKME: NE OYNASAM? */}
        {activeTab === "advisor" && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h2 className="text-xl font-bold text-white">
                    Oynama Süresi &amp; Tür Ağırlıklı Tavsiyeler
                  </h2>
                  {dominantCategory ? (
                    <p className="mt-1.5 text-sm text-slate-300">
                      <strong className="text-amber-300">{dominantCategory.name}</strong> alanında
                      toplam <strong className="text-white">{dominantCategory.hours} saat</strong> oynadınız.
                      Kütüphanenizde bu çizgide öne çıkan seçenekler aşağıda listelendi.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm text-slate-300">
                      Kütüphanenizdeki oynama sürelerine göre öneri kartları oluşturuldu.
                    </p>
                  )}

                  {topCategories.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {topCategories.slice(0, 4).map((cat) => (
                        <span
                          key={cat.name}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-300"
                        >
                          {cat.name}: <strong className="text-amber-300">{cat.hours} sa</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={handlePickWeightedGame}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 cursor-pointer"
                >
                  <Shuffle className="h-4 w-4" />
                  Bana Bir Oyun Seç
                </button>
              </div>

              {highlightedPick && (
                <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-amber-400/50 bg-amber-500/15 p-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={highlightedPick.game.coverUrl}
                      alt={highlightedPick.game.title}
                      className="h-14 w-24 rounded-lg border border-amber-400/30 object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    <div>
                      <div className="text-base font-bold text-white">
                        Öne Çıkan Seçim: {highlightedPick.game.title}{" "}
                        <span className="text-xs font-normal text-amber-200">
                          ({highlightedPick.game.hoursPlayed} sa • {highlightedPick.game.status})
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-200">{highlightedPick.reason}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setHighlightedPick(null)}
                    className="rounded-lg p-1 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {recommendedGames.map(({ game }) => renderGameCard(game))}
            </div>
          </section>
        )}

        {/* 3. SEKME: OYNAMAK İSTEDİKLERİM */}
        {activeTab === "wishlist" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Oynamak İstediklerim ({filteredWishlist.length})
                </h2>
                <p className="text-xs text-slate-400">
                  İstiyorum ile eklediğiniz oyunları etiketlerinize göre filtreleyip durumlarını yönetin.
                </p>
              </div>

              {wishlistTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setWishlistTagFilter("Tümü")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      wishlistTagFilter === "Tümü"
                        ? "bg-emerald-500 font-semibold text-slate-950"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    Tümü
                  </button>
                  {wishlistTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setWishlistTagFilter(tag)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        wishlistTagFilter === tag
                          ? "bg-emerald-500 font-semibold text-slate-950"
                          : "bg-slate-800 text-emerald-300 hover:bg-slate-700"
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {filteredWishlist.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-400">
                Henüz oynamak istediklerinizde oyun yok. Kütüphane veya Ne Oynasam sekmelerindeki kartlardan{" "}
                <strong className="text-amber-300">İstiyorum</strong> butonuna basarak buraya ekleyebilirsiniz.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredWishlist.map((game) => renderGameCard(game))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Sign Up / Log In + Gmail Giriş + Kod Doğrulama Modalı */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthStep("form");
                    setAuthError("");
                  }}
                  className={`border-b-2 pb-1 text-sm font-bold transition cursor-pointer ${
                    authMode === "login"
                      ? "border-indigo-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Giriş Yap (Log In)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthStep("form");
                    setAuthError("");
                  }}
                  className={`border-b-2 pb-1 text-sm font-bold transition cursor-pointer ${
                    authMode === "signup"
                      ? "border-indigo-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Kayıt Ol (Sign Up)
                </button>
              </div>

              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {authStep === "form" ? (
              <>
                <p className="mb-4 text-xs leading-relaxed text-slate-300">
                  {authMode === "signup"
                    ? "Yeni hesap oluşturmak için e-posta adresinizi ve profil isminizi girin. Aynı e-posta ile ikinci kez kayıt açılamaz."
                    : "Kayıtlı e-posta adresinizi girerek doğrulama koduyla mevcut hesabınıza giriş yapın."}
                </p>

                <form onSubmit={handleSendVerificationCode} className="space-y-4 text-sm">
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                      <Mail className="h-3.5 w-3.5 text-indigo-400" />
                      E-posta Adresi
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="ornek@mail.com"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-white outline-none focus:border-indigo-500"
                    />
                  </div>

                  {authMode === "signup" && (
                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                        <User className="h-3.5 w-3.5 text-indigo-400" />
                        Profil / Kullanıcı Adı
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Örn: OyuncuAdi"
                        value={profileNameInput}
                        onChange={(e) => setProfileNameInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-white outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}

                  {authError && <p className="text-xs text-rose-400">{authError}</p>}

                  <button
                    type="submit"
                    disabled={isAuthLoading}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
                  >
                    {isAuthLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Kod Gönderiliyor...
                      </>
                    ) : authMode === "signup" ? (
                      "Doğrulama Kodu Gönder ve Kayıt Ol"
                    ) : (
                      "Giriş Kodu Gönder"
                    )}
                  </button>
                </form>

                <div className="my-4 flex items-center gap-3 text-[11px] text-slate-500">
                  <div className="h-px flex-1 bg-slate-800" />
                  <span>veya</span>
                  <div className="h-px flex-1 bg-slate-800" />
                </div>

                {GOOGLE_CLIENT_ID ? (
                  <div ref={googleBtnRef} className="flex justify-center" />
                ) : (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-center text-[11px] text-slate-400">
                    Tek tuşla <strong className="text-slate-200">Gmail ile Giriş</strong> butonunu aktif etmek için{" "}
                    <code className="text-indigo-300">.env.local</code> içine ücretsiz{" "}
                    <code className="text-indigo-300">VITE_GOOGLE_CLIENT_ID</code> eklemeniz yeterlidir.
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="mb-4 text-xs leading-relaxed text-slate-300">
                  <strong className="text-white">{emailInput}</strong> adresine 6 haneli doğrulama kodu gönderildi. Lütfen mail kutunuzdaki kodu girin.
                </p>

                <form onSubmit={handleVerifyCodeAndAuth} className="space-y-4 text-sm">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      6 Haneli Doğrulama Kodu
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={enteredCode}
                      onChange={(e) => setEnteredCode(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono tracking-widest text-white outline-none focus:border-indigo-500"
                    />
                  </div>

                  {authError && <p className="text-xs text-rose-400">{authError}</p>}

                  <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthStep("form");
                        setAuthError("");
                      }}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Geri Dön
                    </button>

                    <button
                      type="submit"
                      disabled={isAuthLoading}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
                    >
                      {isAuthLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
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