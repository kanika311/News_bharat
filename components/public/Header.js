"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Moon,
  Sun,
  X,
  Radio,
  Video,
  Flame,
  Calendar,
  User,
  Newspaper,
  Tv,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  SlidersHorizontal,
  Menu,
  UserPlus,
} from "lucide-react";
import { useLang } from "@/lib/langContext";
import { useAuth } from "@/lib/authContext";
import { getRoleBadgeColorClasses } from "@/lib/roleLabels";
import { apiFetch } from "@/lib/api";
import NotificationDrawer from "./NotificationDrawer";
import FilterDrawer from "./FilterDrawer";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const { user: authUser, logout } = useAuth();

  const [categories, setCategories] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("swar_categories_cache");
        return cached ? JSON.parse(cached) : [];
      } catch (e) {}
    }
    return [];
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [liveTimestamp, setLiveTimestamp] = useState("");

  // User Auth State
  const [currentUser, setCurrentUser] = useState(null);
  const [siteSettings, setSiteSettings] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("swar_settings_cache");
        return cached ? JSON.parse(cached) : null;
      } catch (e) {}
    }
    return null;
  });
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const userMenuRef = React.useRef(null);
  const moreMenuRef = React.useRef(null);

  // Close desktop dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setMoreMenuOpen(false);
      }
    };
    if (userDropdownOpen || moreMenuOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [userDropdownOpen, moreMenuOpen]);

  // Live ticking clock in IST
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const datePart = now.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const timePart = now.toLocaleTimeString("en-US", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      setLiveTimestamp(`${datePart} | ${timePart}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  // Load Categories & Current User (Public website only displays reader accounts, not superadmin!)
  useEffect(() => {
    apiFetch("/api/settings")
      .then((res) => {
        if (res.success && res.settings) {
          setSiteSettings(res.settings);
          try { localStorage.setItem("swar_settings_cache", JSON.stringify(res.settings)); } catch (e) {}
        }
      })
      .catch(() => {});

    apiFetch("/api/categories?menuOnly=true")
      .then((res) => {
        if (res.success && res.categories) {
          setCategories(res.categories);
          try { localStorage.setItem("swar_categories_cache", JSON.stringify(res.categories)); } catch (e) {}
        }
      })
      .catch(() => {});

    // Check if user is logged in (from auth context or backend)
    if (authUser) {
      setCurrentUser(authUser);
    } else {
      apiFetch("/api/auth/me")
        .then((res) => {
          if (res.success && res.user) {
            setCurrentUser(res.user);
          } else {
            setCurrentUser(null);
          }
        })
        .catch(() => setCurrentUser(null));
    }
  }, [pathname, authUser]);

  const activeUser = currentUser || authUser;

  const getUserDesignationLabel = (u) => {
    if (!u) return lang === "hi" ? "पाठक" : "Reader";
    if (u.roleInfo) {
      return lang === "hi" ? u.roleInfo.nameHi || u.roleInfo.name : u.roleInfo.name || u.roleInfo.nameHi;
    }
    switch (u.role) {
      case "superadmin":
        return lang === "hi" ? "सुपर एडमिन" : "Super Admin";
      case "admin":
        return lang === "hi" ? "एडमिन" : "Admin";
      case "editor":
        return lang === "hi" ? "संपादक" : "Editor";
      case "reporter":
        return lang === "hi" ? "रिपोर्टर / कंट्रीब्यूटर" : "Reporter";
      case "reader":
      case "":
      case undefined:
        return lang === "hi" ? "पाठक" : "Reader";
      default:
        return String(u.role)
          .replace(/-/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
    }
  };

  const toggleDark = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  const handleLogout = async (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    try {
      setUserDropdownOpen(false);
      setMobileMenuOpen(false);
      setCurrentUser(null);
      await logout("/login");
    } catch (err) {
      console.error("Logout error", err);
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
  };

  const visibleNavCategories = categories.slice(0, 9);
  const overflowNavCategories = categories.slice(9);

  return (
    <header className="w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Tier 1: Top Dark Utility Bar (Date/Time, Language Switcher, Social Icons & Contact) */}
      <div className="hidden md:block w-full bg-[#111827] text-slate-300 border-b border-slate-800 text-[11px]">
        <div className="w-full px-4 sm:px-6 py-1.5 flex items-center justify-between gap-4">
          {/* Left: Live Timestamp */}
          <div className="font-medium text-slate-300 tracking-tight shrink-0">
            {liveTimestamp ? `${liveTimestamp} IST` : ""}
          </div>

          {/* Center: Language Switcher */}
          <div className="flex items-center gap-3 font-bold">
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`cursor-pointer transition-colors ${
                lang === "hi"
                  ? "text-amber-400 font-black underline underline-offset-4"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              हिंदी
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`cursor-pointer transition-colors ${
                lang === "en"
                  ? "text-amber-400 font-black underline underline-offset-4"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              English
            </button>
          </div>

          {/* Right: Social Icons + Advertise / Contact */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              {siteSettings?.socialLinks?.twitter && (
                <a
                  href={siteSettings.socialLinks.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-[10px] font-black transition-colors"
                >
                  𝕏
                </a>
              )}
              {siteSettings?.socialLinks?.facebook && (
                <a
                  href={siteSettings.socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-5 h-5 rounded-full bg-white/10 hover:bg-blue-600 text-white flex items-center justify-center text-[10px] font-black transition-colors"
                >
                  f
                </a>
              )}
              {siteSettings?.socialLinks?.youtube && (
                <a
                  href={siteSettings.socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-5 h-5 rounded-full bg-white/10 hover:bg-red-600 text-white flex items-center justify-center text-[9px] font-black transition-colors"
                >
                  ▶
                </a>
              )}
              {siteSettings?.socialLinks?.instagram && (
                <a
                  href={siteSettings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-5 h-5 rounded-full bg-white/10 hover:bg-pink-600 text-white flex items-center justify-center text-[9px] font-black transition-colors"
                >
                  IG
                </a>
              )}
              {siteSettings?.socialLinks?.whatsapp && (
                <a
                  href={siteSettings.socialLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="w-5 h-5 rounded-full bg-white/10 hover:bg-emerald-600 text-white flex items-center justify-center text-[9px] font-black transition-colors"
                >
                  WA
                </a>
              )}
            </div>
            <span className="text-slate-700">|</span>
            <Link
              href="/contact"
              className="text-[11px] font-semibold text-slate-200 hover:text-amber-400 transition-colors"
            >
              {lang === "hi" ? "संपर्क करें" : "Contact Us"}
            </Link>
            <span className="text-slate-700">|</span>
            <Link
              href="/pages/advertise"
              className="text-[11px] font-semibold text-slate-200 hover:text-amber-400 transition-colors"
            >
              {lang === "hi" ? "विज्ञापन के लिए संपर्क करें" : "Advertise With Us"}
            </Link>
          </div>
        </div>
      </div>

      {/* Tier 2: Main White Navigation Bar (Logo + Horizontal Categories + Search + Profile) */}
      <div className="w-full px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand Logo & Dynamic Site Name */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0" aria-label="Swar Media Home">
          <img
            src={siteSettings?.logo || "/logo.png"}
            alt={siteSettings?.siteName || "Swar Media"}
            className="h-10 sm:h-14 w-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform shrink-0"
          />
          <div className="flex flex-col">
            <span className="text-sm sm:text-xl font-black text-slate-900 dark:text-white leading-tight font-hindi">
              {lang === "hi"
                ? (siteSettings?.siteNameHi || "स्वर मीडिया").replace(/^द\s+/i, "")
                : (siteSettings?.siteName || "Swar Media").replace(/^the\s+/i, "")}
            </span>
            <span className="block text-[9px] sm:text-[11px] text-red-600 dark:text-amber-400 font-extrabold tracking-tight">
              {siteSettings?.tagLine || "सच के साथ, समाज के लिए"}
            </span>
          </div>
        </Link>

        {/* Center: Horizontal Category Navigation Bar */}
        <nav className="hidden md:flex items-center justify-center gap-1 lg:gap-2 flex-1 min-w-0">
          <Link
            href="/"
            className={`px-2 py-1 text-xs lg:text-[13px] font-extrabold whitespace-nowrap rounded-lg transition-colors ${
              pathname === "/"
                ? "text-red-600 dark:text-amber-400"
                : "text-slate-800 dark:text-slate-200 hover:text-red-600 dark:hover:text-amber-400"
            }`}
          >
            {lang === "hi" ? "होम" : "Home"}
          </Link>

          {visibleNavCategories.map((cat) => {
            const href = `/${cat.slug}`;
            const active = pathname === href;
            return (
              <Link
                key={cat._id || cat.slug}
                href={href}
                className={`px-2 py-1 text-xs lg:text-[13px] font-bold whitespace-nowrap rounded-lg transition-colors ${
                  active
                    ? "text-red-600 dark:text-amber-400 font-black"
                    : "text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-amber-400"
                }`}
              >
                {lang === "hi" && cat.nameHi ? cat.nameHi : cat.name}
              </Link>
            );
          })}

          {overflowNavCategories.length > 0 && (
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                className="flex items-center gap-0.5 px-2 py-1 text-xs lg:text-[13px] font-bold text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-amber-400 whitespace-nowrap cursor-pointer"
              >
                <span>{lang === "hi" ? "अन्य" : "More"}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-red-600 transition-transform ${moreMenuOpen ? "rotate-180" : ""}`} />
              </button>

              {moreMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
                  {overflowNavCategories.map((cat) => (
                    <Link
                      key={cat._id || cat.slug}
                      href={`/${cat.slug}`}
                      onClick={() => setMoreMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-slate-800 hover:text-red-600 transition-colors"
                    >
                      {lang === "hi" && cat.nameHi ? cat.nameHi : cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Right: Search, Dark Mode, User Profile / Login, Mobile Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="relative shrink-0">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-1.5 sm:p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
              title="Search News"
              aria-label="Search"
            >
              <Search className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-slate-800 dark:text-slate-200" />
            </button>

            {searchOpen && (
              <form
                onSubmit={handleSearchSubmit}
                className="absolute right-0 top-11 sm:top-12 z-50 w-[calc(100vw-32px)] max-w-[320px] sm:w-80 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl animate-in fade-in zoom-in-95"
              >
                <div className="relative">
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white"
                  />
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                </div>
              </form>
            )}
          </div>

          {/* Desktop Only: Dark mode toggle */}
          <button
            onClick={toggleDark}
            className="hidden md:flex p-1.5 text-slate-600 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            title="Toggle Dark Mode"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Desktop Only: Reader Login / Profile Button with Dropdown (Hidden in Mobile, available inside Hamburger) */}
          {activeUser ? (
            <div className="relative hidden md:block" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 bg-gradient-to-r from-amber-50 to-yellow-50 hover:from-amber-100 hover:to-yellow-100 dark:from-slate-800 dark:to-slate-800/80 dark:hover:from-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 rounded-full text-xs font-bold transition-all shadow-xs group cursor-pointer shrink-0"
              >
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-600 text-slate-950 flex items-center justify-center font-black text-xs shadow-xs overflow-hidden shrink-0">
                  {activeUser.avatar ? (
                    <img src={activeUser.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span>{activeUser.name ? activeUser.name.charAt(0).toUpperCase() : "U"}</span>
                  )}
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-black text-slate-900 dark:text-slate-100 max-w-[85px] truncate leading-tight text-xs">
                    {activeUser.name || (lang === "hi" ? "यूज़र" : "User")}
                  </span>
                  <span className="text-[9px] text-amber-700 dark:text-amber-400 font-extrabold leading-none">
                    {getUserDesignationLabel(activeUser)}
                  </span>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${userDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Desktop User Dropdown Menu */}
              {userDropdownOpen && (
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-slate-800 shadow-2xl py-3 px-3 space-y-2 z-50 animate-in fade-in slide-in-from-top-2"
                >
                  <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-black text-slate-900 dark:text-white text-sm truncate">
                      {activeUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {activeUser.email}
                    </div>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${getRoleBadgeColorClasses(activeUser)}`}>
                      🎖️ {getUserDesignationLabel(activeUser)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-amber-600" />
                      <span>डैशबोर्ड (Dashboard)</span>
                    </Link>

                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors"
                    >
                      <span className="text-red-600 text-sm">✍️</span>
                      <span>नई खबर / रिपोर्ट दर्ज करें</span>
                    </Link>

                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
                    >
                      <span className="text-amber-600 text-sm">📰</span>
                      <span>मेरी भेजी गई खबरें व स्टेटस</span>
                    </Link>

                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
                    >
                      <User className="w-4 h-4 text-slate-500" />
                      <span>मेरी प्रोफ़ाइल (Profile)</span>
                    </Link>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-extrabold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>लॉगआउट (Logout)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden md:flex items-center gap-1 px-2.5 sm:px-4 py-1 sm:py-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 text-slate-950 rounded-full text-[11px] sm:text-xs font-black shadow-xs ring-1 ring-amber-400/80 transition-transform hover:scale-105 active:scale-95 shrink-0"
            >
              <User className="w-3.5 h-3.5" />
              <span>{lang === "hi" ? "लॉगिन" : "Login"}</span>
            </Link>
          )}

          {/* Mobile Hamburger Menu Button (Shows only Search + Hamburger on Mobile) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden flex items-center justify-center p-1.5 sm:p-2 text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shadow-xs shrink-0 cursor-pointer"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5 text-slate-900 dark:text-white" />
          </button>
        </div>
      </div>

      {/* Tier 3: Sub-Header Feature Strip (Live News, e-Paper, Videos, Blogs, Photo Gallery, Join Us) */}
      <div className="hidden md:block w-full bg-slate-100/95 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700/80">
        <div className="w-full px-4 sm:px-6 py-1.5 flex items-center justify-center gap-4 lg:gap-7 overflow-x-auto text-xs font-extrabold">
          <Link
            href="/live"
            className={`flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              pathname === "/live"
                ? "text-red-600 font-black"
                : "text-red-600 hover:text-red-700 dark:text-red-400"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-600 animate-ping shrink-0" />
            <span>{lang === "hi" ? "#लाइव न्यूज़" : "#LiveNews"}</span>
          </Link>

          <Link
            href="/epaper"
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full whitespace-nowrap transition-all ${
              pathname === "/epaper"
                ? "bg-amber-500 text-slate-950 font-black shadow-xs"
                : "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 font-black hover:from-amber-500 hover:to-yellow-400"
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>{lang === "hi" ? "आज का अखबार ई-पेपर" : "Today's e-Paper"}</span>
          </Link>

          <Link
            href="/videos"
            className={`flex items-center gap-1 whitespace-nowrap transition-colors ${
              pathname === "/videos"
                ? "text-blue-600 dark:text-blue-400 font-black"
                : "text-slate-700 dark:text-slate-200 hover:text-blue-600"
            }`}
          >
            <Video className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{lang === "hi" ? "वीडियो" : "Videos"}</span>
          </Link>

          <Link
            href="/live-blogs"
            className={`flex items-center gap-1 whitespace-nowrap transition-colors ${
              pathname === "/live-blogs"
                ? "text-amber-600 dark:text-amber-400 font-black"
                : "text-slate-700 dark:text-slate-200 hover:text-amber-600"
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>{lang === "hi" ? "ब्लॉग्स" : "Live Blogs"}</span>
          </Link>

          <Link
            href="/photos"
            className={`flex items-center gap-1 whitespace-nowrap transition-colors ${
              pathname === "/photos"
                ? "text-red-600 dark:text-amber-400 font-black"
                : "text-slate-700 dark:text-slate-200 hover:text-red-600"
            }`}
          >
            <span>{lang === "hi" ? "फोटोगैलरी" : "Photo Gallery"}</span>
          </Link>

          <Link
            href="/register"
            className={`flex items-center gap-1 whitespace-nowrap transition-colors ${
              pathname === "/register"
                ? "text-emerald-600 dark:text-emerald-400 font-black"
                : "text-emerald-700 dark:text-emerald-400 hover:text-emerald-600"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{lang === "hi" ? "हमारे साथ जुड़ें" : "Join Us"}</span>
          </Link>

          <Link
            href="/contact"
            className={`flex items-center gap-1 whitespace-nowrap transition-colors ${
              pathname === "/contact"
                ? "text-red-600 dark:text-amber-400 font-black"
                : "text-slate-700 dark:text-slate-200 hover:text-red-600"
            }`}
          >
            <span>{lang === "hi" ? "संपर्क करें" : "Contact Us"}</span>
          </Link>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden flex">
          <div className="w-80 max-w-[85%] bg-white dark:bg-slate-900 h-full p-6 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5"
                  aria-label="Swar Media Home"
                >
                  <img
                    src={siteSettings?.logo || "/logo.png"}
                    alt={siteSettings?.siteName || "Swar Media Logo"}
                    className="h-10 sm:h-12 w-auto object-contain drop-shadow shrink-0"
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-black text-slate-900 dark:text-white leading-tight font-hindi">
                      {(siteSettings?.siteNameHi || "स्वर मीडिया").replace(/^द\s+/i, "")}
                    </span>
                    <span className="text-[10px] text-red-600 dark:text-amber-400 font-extrabold tracking-tight">
                      {siteSettings?.tagLine || "सच के साथ, समाज के लिए"}
                    </span>
                  </div>
                </Link>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Timestamp on mobile drawer */}
              <div className="py-2 text-[11px] text-slate-500 font-mono border-b border-slate-100 dark:border-slate-800">
                {liveTimestamp}
              </div>

              {/* User Account / Profile Card in Hamburger */}
              <div className="pt-3 pb-2">
                {activeUser ? (
                  <div className="p-3 bg-gradient-to-r from-red-50 to-amber-50 dark:from-slate-800 dark:to-slate-800/90 rounded-2xl border border-red-200/70 dark:border-slate-700 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-red-600 via-red-500 to-amber-500 text-white flex items-center justify-center font-black text-sm shadow-xs overflow-hidden shrink-0">
                        {activeUser.avatar ? (
                          <img src={activeUser.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span>{activeUser.name ? activeUser.name.charAt(0).toUpperCase() : "U"}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {activeUser.name}
                        </div>
                        <div className="text-[10px] text-red-600 dark:text-red-400 font-bold">
                          {getUserDesignationLabel(activeUser)}
                        </div>
                      </div>
                      <Link
                        href="/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-2.5 py-1 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 text-[10px] font-black rounded-lg shadow-xs shrink-0"
                      >
                        डैशबोर्ड &rarr;
                      </Link>
                    </div>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full py-2.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 text-slate-950 rounded-xl text-xs font-black shadow-sm shadow-amber-500/30 active:scale-98 transition-all"
                  >
                    <User className="w-4 h-4" />
                    <span>{lang === "hi" ? "लॉगिन / साइन-अप करें" : "Login / Sign Up"}</span>
                  </Link>
                )}
              </div>

              {/* Quick Settings: Language & Dark Mode Toggles (Moved to Hamburger) */}
              <div className="grid grid-cols-2 gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                {/* Language Switcher */}
                <div className="flex items-center justify-between px-2.5 py-2 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">भाषा:</span>
                  <div className="flex items-center bg-white dark:bg-slate-900 rounded-lg p-0.5 text-[10px] font-black border border-amber-300/50 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setLang("hi")}
                      className={`px-1.5 py-0.5 rounded transition-all ${
                        lang === "hi" ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black shadow-xs" : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      HI
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang("en")}
                      className={`px-1.5 py-0.5 rounded transition-all ${
                        lang === "en" ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black shadow-xs" : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      EN
                    </button>
                  </div>
                </div>

                {/* Dark Mode Switcher */}
                <button
                  type="button"
                  onClick={toggleDark}
                  className="flex items-center justify-between px-2.5 py-2 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  <span>{darkMode ? "लाइट मोड" : "डार्क मोड"}</span>
                  {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600 dark:text-slate-300" />}
                </button>
              </div>

              <div className="py-4 space-y-1">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 font-bold text-sm text-slate-900 dark:text-white hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl"
                >
                  {t("home")}
                </Link>

                {/* Mobile Live TV */}
                <Link
                  href="/live"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-red-600 bg-red-50 dark:bg-red-950/40 rounded-xl"
                >
                  <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                  <Tv className="w-4 h-4" />
                  <span>{lang === "hi" ? "🔴 लाइव न्यूज़" : "🔴 Live News"}</span>
                </Link>

                {/* Mobile ePaper */}
                <Link
                  href="/epaper"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-slate-800 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl"
                >
                  <Newspaper className="w-4 h-4 text-red-600" />
                  <span>{lang === "hi" ? "आज का अखबार ई-पेपर" : "Today's e-Paper"}</span>
                </Link>

                {/* Mobile Contact Us */}
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-slate-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-xl"
                >
                  <span>📞</span>
                  <span>{lang === "hi" ? "संपर्क करें (Contact Us)" : "Contact Us"}</span>
                </Link>

                {/* Mobile Videos */}
                <Link
                  href="/videos"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl"
                >
                  <Video className="w-4 h-4 text-red-600" />
                  <span>{t("videos")}</span>
                </Link>

                {/* Mobile Blogs */}
                <Link
                  href="/live-blogs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl"
                >
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>{lang === "hi" ? "ब्लॉग्स" : "Blogs"}</span>
                </Link>

                {/* Mobile Join Us */}
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl"
                >
                  <UserPlus className="w-4 h-4 text-emerald-600" />
                  <span>{lang === "hi" ? "हमारे साथ जुड़ें" : "Join Us"}</span>
                </Link>

                {categories.map((cat) => {
                  const isJoinUsCat =
                    cat.nameHi === "नागरिक पत्रकारिता" ||
                    cat.nameHi === "हमारे साथ जुड़ें" ||
                    cat.slug === "citizen-journalism" ||
                    cat.slug === "nagrik-patrakarita";
                  const displayLabel =
                    lang === "hi"
                      ? isJoinUsCat
                        ? "हमारे साथ जुड़ें"
                        : cat.nameHi === "स्वर्णिम पड़ताल"
                        ? "पड़ताल"
                        : cat.nameHi
                      : cat.name;
                  return (
                    <Link
                      key={cat._id}
                      href={isJoinUsCat ? "/register" : `/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl"
                    >
                      {displayLabel}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {activeUser && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 border border-red-200 dark:border-red-900/50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{lang === "hi" ? "साइन आउट (लॉगआउट)" : "Sign Out"}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right-Side Sliding Notification Drawer */}
      <NotificationDrawer
        isOpen={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
      />

      {/* Global Red Left Filter Drawer (SlidersHorizontal Drawer) */}
      <FilterDrawer
        isOpen={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
      />
    </header>
  );
}
