"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Flame,
  Clock,
  Eye,
  Heart,
  MessageSquare,
  TrendingUp,
  Play,
  Image as ImageIcon,
  ChevronRight,
  Share2,
  Calendar,
  Sparkles,
  ArrowRight,
  Loader2,
  Newspaper,
  CheckCircle2,
  Bookmark,
  Building2,
  Landmark,
  Trophy,
  Film,
  GraduationCap,
  Wheat,
  Search,
  Megaphone,
  Laptop,
  FileText,
  Send,
  Check,
  MapPin,
  ExternalLink,
  SlidersHorizontal,
  UserPlus,
  X,
} from "lucide-react";
import { useLang } from "@/lib/langContext";
import { apiFetch } from "@/lib/api";
import { INDIAN_STATES, getCitiesForState, formatArticleLocation } from "@/lib/locations";
import { getRoleDesignationLabel } from "@/lib/roleLabels";
import AdSlot from "@/components/public/AdSlot";
import FilterDrawer from "@/components/public/FilterDrawer";
import DailyAudioBriefing from "@/components/public/DailyAudioBriefing";
import StickySidebar from "@/components/public/StickySidebar";

// Map icons to categories
const getCategoryIcon = (slug) => {
  switch (slug) {
    case "state-city":
      return Building2;
    case "politics":
    case "india":
      return Landmark;
    case "sports":
      return Trophy;
    case "business":
      return TrendingUp;
    case "entertainment":
      return Film;
    case "jobs-education":
      return GraduationCap;
    case "agriculture":
      return Wheat;
    case "fact-check":
      return Search;
    case "citizen-journalism":
      return Megaphone;
    case "technology":
      return Laptop;
    case "opinion":
      return FileText;
    default:
      return Flame;
  }
};

export default function HomePage() {
  const router = useRouter();
  const { lang, t } = useLang();

  const [allArticles, setAllArticles] = useState([]);
  const [leadArticles, setLeadArticles] = useState([]);
  const [leadIndex, setLeadIndex] = useState(0);
  const [leadPaused, setLeadPaused] = useState(false);
  const [topStories, setTopStories] = useState([]);
  const [trendingArticles, setTrendingArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedPage, setFeedPage] = useState(1);
  const [hasMoreArticles, setHasMoreArticles] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalArticlesCount, setTotalArticlesCount] = useState(0);

  // Active Category / Topic, Search & Location Filter
  const [selectedTopic, setSelectedTopic] = useState("all"); // 'all' for Top News or category slug/id
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [locationResults, setLocationResults] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [copiedId, setCopiedId] = useState(null);
  const [likedArticles, setLikedArticles] = useState(new Set());
  const [likesMap, setLikesMap] = useState({});

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const likedSet = new Set();
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith("liked_article_")) {
            likedSet.add(key.replace("liked_article_", ""));
          }
        }
        setLikedArticles(likedSet);

        // Instant hydrate cached articles from localStorage (0 ms first paint)
        const cached = localStorage.getItem("swar_cached_articles");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAllArticles(parsed);
            setLeadArticles(parsed.slice(0, 5));
            setTopStories(parsed.slice(1, 5));
            const sorted = [...parsed].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
            setTrendingArticles(sorted.slice(0, 5));
            setLoading(false);
          }
        }

        const cachedCats = localStorage.getItem("swar_cached_categories");
        if (cachedCats) {
          const parsedCats = JSON.parse(cachedCats);
          if (Array.isArray(parsedCats) && parsedCats.length > 0) {
            setCategories(parsedCats);
          }
        }
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    // Safety timer: Never block visitor indefinitely if network stalls
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 20000);

    async function loadHomeContent() {
      try {
        const safeFetch = async (url) => {
          try {
            return await apiFetch(url, { timeout: 20000 });
          } catch (err) {
            console.warn("Home fetch failed:", url, err?.message || err);
            return {};
          }
        };

        const [
          articlesRes,
          catsRes,
          settingsRes,
        ] = await Promise.all([
          safeFetch("/api/articles?status=published&limit=20&page=1&summary=1"),
          safeFetch("/api/categories"),
          safeFetch("/api/settings"),
        ]);

        const rawArticles = articlesRes.articles || [];
        setTotalArticlesCount(articlesRes.total || rawArticles.length);
        setHasMoreArticles(
          (articlesRes.page || 1) < (articlesRes.totalPages || 1) ||
            (articlesRes.total ? rawArticles.length < articlesRes.total : rawArticles.length >= 20)
        );
        if (rawArticles.length > 0) {
          // Sort strictly by latest updated/published news first (Last updated on top)
          const all = [...rawArticles].sort((a, b) => {
            const timeA = new Date(a.updatedAt || a.publishedAt || a.createdAt || 0).getTime();
            const timeB = new Date(b.updatedAt || b.publishedAt || b.createdAt || 0).getTime();
            return timeB - timeA;
          });

          setAllArticles(all);
          setLeadArticles(all.slice(0, 5));
          setTopStories(all.slice(1, 5));
          const sortedByViews = [...all].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
          setTrendingArticles(sortedByViews.length ? sortedByViews.slice(0, 5) : all.slice(0, 5));

          try {
            localStorage.setItem("swar_cached_articles", JSON.stringify(all));
          } catch (e) {}
        }

        const cats = catsRes.categories || [];
        if (cats.length > 0) {
          setCategories(cats);
          try {
            localStorage.setItem("swar_cached_categories", JSON.stringify(cats));
          } catch (e) {}
        }
      } catch (err) {
        console.error("Home loading error:", err);
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    }

    loadHomeContent();

    return () => clearTimeout(safetyTimer);
  }, []);

  const handleLoadMoreArticles = async () => {
    if (loadingMore || !hasMoreArticles) return;
    setLoadingMore(true);
    try {
      const nextPage = feedPage + 1;
      const res = await apiFetch(
        `/api/articles?status=published&limit=20&page=${nextPage}&summary=1`,
        { timeout: 20000 }
      );
      const nextBatch = res?.articles || [];
      if (nextBatch.length > 0) {
        setAllArticles((prev) => {
          const seen = new Set(prev.map((a) => a._id));
          const merged = [...prev, ...nextBatch.filter((a) => !seen.has(a._id))];
          return merged;
        });
        setFeedPage(nextPage);
      }
      const total = res?.total || totalArticlesCount;
      if (total) setTotalArticlesCount(total);
      setHasMoreArticles(
        nextBatch.length > 0 &&
          (res?.totalPages ? nextPage < res.totalPages : nextBatch.length >= 20)
      );
    } catch (err) {
      console.warn("Load more articles failed:", err?.message || err);
    } finally {
      setLoadingMore(false);
    }
  };

  // Fetch search, location & date-filtered articles from backend when Query, State, City, or Date changes
  useEffect(() => {
    const cleanQ = searchQuery.trim();
    if (!cleanQ && !selectedState && !selectedCity && !selectedDate) {
      setLocationResults(null);
      setLocationLoading(false);
      return;
    }

    let cancelled = false;
    setLocationLoading(true);
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ status: "published", limit: "30" });
      if (cleanQ) params.set("search", cleanQ);
      if (selectedState) params.set("state", selectedState);
      if (selectedCity) params.set("city", selectedCity);
      if (selectedDate) params.set("date", selectedDate);

      apiFetch(`/api/articles?${params.toString()}`)
        .then((res) => {
          if (!cancelled && res.success) {
            setLocationResults(res.articles || []);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLocationLoading(false);
        });
    }, cleanQ ? 250 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedState, selectedCity, selectedDate]);

  // Filtered articles for the Center Column (supports Topic + Search + Location + Date filters)
  const filteredArticles = React.useMemo(() => {
    const cleanQ = searchQuery.trim().toLowerCase();
    const baseList =
      (cleanQ || selectedState || selectedCity || selectedDate) && Array.isArray(locationResults)
        ? locationResults
        : allArticles.filter((art) => {
            if (cleanQ) {
              const haystack = `${art.title || ""} ${art.subtitle || ""} ${art.excerpt || ""} ${art.location || ""} ${(art.seo?.keywords || []).join(" ")}`.toLowerCase();
              if (!haystack.includes(cleanQ)) return false;
            }
            if (selectedState) {
              const st = selectedState.toLowerCase();
              const artState = (art.locationDetails?.state || "").toLowerCase();
              const artLoc = (art.location || "").toLowerCase();
              if (!artState.includes(st) && !artLoc.includes(st)) return false;
            }
            if (selectedCity) {
              const baseCity = selectedCity.split("(")[0].trim().toLowerCase();
              const artCity = (art.locationDetails?.city || "").toLowerCase();
              const artLoc = (art.location || "").toLowerCase();
              if (!artCity.includes(baseCity) && !artLoc.includes(baseCity)) return false;
            }
            return true;
          });

    if (selectedTopic === "all") {
      return baseList;
    }
    return baseList.filter((art) => {
      const catSlug = art.category?.slug;
      const catId = art.category?._id ? String(art.category._id) : String(art.category || "");
      return catSlug === selectedTopic || catId === selectedTopic;
    });
  }, [allArticles, locationResults, selectedTopic, searchQuery, selectedState, selectedCity]);

  // Selected topic name for header
  const selectedCategoryObj = categories.find(
    (c) => c.slug === selectedTopic || String(c._id) === selectedTopic
  );
  const activeTopicTitle =
    selectedTopic === "all"
      ? (lang === "hi" ? "ताज़ा सुर्खियां एवं जमीनी खबरें" : "Latest Ground Reports & Top Headlines")
      : (lang === "hi" && selectedCategoryObj?.nameHi ? selectedCategoryObj.nameHi : selectedCategoryObj?.name || "ताज़ा खबरें");

  const toggleBookmark = (id) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleShareArticle = (art) => {
    const url = art?._id
      ? `${window.location.origin}/n/${art._id}`
      : `${window.location.origin}/${art.category?.slug || "news"}/${art.slug}`;
    if (navigator.share) {
      navigator.share({
        title: art.title,
        text: art.excerpt,
        url,
      });
    } else {
      navigator.clipboard.writeText(url);
      setCopiedId(art._id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleLikeArticle = async (e, art) => {
    e.preventDefault();
    e.stopPropagation();
    const artId = art._id;
    const isLiked = likedArticles.has(artId);

    const currentLikes = likesMap[artId] ?? art.likesCount ?? 0;
    const newCount = isLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1;

    setLikesMap((prev) => ({ ...prev, [artId]: newCount }));
    setLikedArticles((prev) => {
      const next = new Set(prev);
      if (isLiked) {
        next.delete(artId);
        try { localStorage.removeItem(`liked_article_${artId}`); } catch (err) {}
      } else {
        next.add(artId);
        try { localStorage.setItem(`liked_article_${artId}`, "true"); } catch (err) {}
      }
      return next;
    });

    try {
      const res = await apiFetch(`/api/articles/${artId}/like`, {
        method: "POST",
        body: JSON.stringify({ action: isLiked ? "unlike" : "like" }),
      });
      if (res.success && typeof res.likesCount === "number") {
        setLikesMap((prev) => ({ ...prev, [artId]: res.likesCount }));
      }
    } catch (err) {
      console.error("Like action failed:", err);
    }
  };

  useEffect(() => {
    if (leadArticles.length <= 1 || leadPaused) return;
    const timer = setInterval(() => {
      setLeadIndex((prev) => (prev + 1) % leadArticles.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [leadArticles.length, leadPaused]);

  if (loading) {
    return (
      <div className="w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-start w-full">
          {/* Left Sidebar Skeleton */}
          <aside className="hidden lg:block lg:col-span-2 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
            <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded-md animate-pulse mb-3" />
            {Array.from({ length: 11 }).map((_, idx) => (
              <div
                key={idx}
                className="h-8 w-full bg-slate-100 dark:bg-slate-800/70 rounded-xl animate-pulse"
              />
            ))}
          </aside>

          {/* Center Feed Skeleton */}
          <main className="lg:col-span-7 p-3 sm:p-5 space-y-5 bg-slate-50/40 dark:bg-slate-950/30">
            {/* Search & Location Filter Skeleton */}
            <div className="h-12 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 flex items-center gap-2">
              <div className="h-8 flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
              <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse hidden sm:block" />
              <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse hidden sm:block" />
            </div>

            {/* Hero Card Skeleton */}
            <div className="relative h-64 sm:h-88 w-full rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse overflow-hidden p-5 flex flex-col justify-between">
              <div className="flex justify-between">
                <div className="h-6 w-24 bg-slate-300 dark:bg-slate-700 rounded-full" />
                <div className="h-6 w-28 bg-slate-300 dark:bg-slate-700 rounded-lg" />
              </div>
              <div className="space-y-2">
                <div className="h-6 w-4/5 bg-slate-300 dark:bg-slate-700 rounded-lg" />
                <div className="h-4 w-2/3 bg-slate-300 dark:bg-slate-700 rounded-lg" />
              </div>
            </div>

            {/* News Feed Cards Skeleton */}
            <div className="space-y-3.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row gap-4 animate-pulse"
                >
                  <div className="w-full sm:w-44 h-36 sm:h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl shrink-0" />
                  <div className="flex-1 space-y-2.5 py-1">
                    <div className="h-3 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-5 w-11/12 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800/80 rounded" />
                    <div className="h-3 w-40 bg-slate-100 dark:bg-slate-800/70 rounded pt-1" />
                  </div>
                </div>
              ))}
            </div>
          </main>

          {/* Right Sidebar Skeleton */}
          <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-4">
            {/* Rashifal Card Skeleton */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-pulse">
              <div className="h-8 bg-slate-200 dark:bg-slate-800" />
              <div className="p-3 space-y-2.5">
                <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-28 w-full bg-slate-200 dark:bg-slate-800 rounded-2xl" />
                <div className="h-3 w-1/2 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            </div>

            {/* Advertisement Card Skeleton */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 animate-pulse">
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-40 w-full bg-slate-200 dark:bg-slate-800 rounded-2xl" />
              <div className="h-4 w-2/3 bg-slate-100 dark:bg-slate-800 rounded" />
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const mainLead = leadArticles[leadIndex % Math.max(1, leadArticles.length)] || leadArticles[0];
  const sideLeads = leadArticles.slice(1, 5);
  const breakingList = allArticles.filter((a) => a.isBreaking);
  const leftPanelNews = (breakingList.length >= 4 ? breakingList : allArticles).slice(0, 8);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 space-y-4">
      <AdSlot slot="header" />
      {/* 2. 3-COLUMN LAYOUT WITH LEFT & RIGHT MARGINS (3-6-3 BALANCED GRID) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
        {/* ============================================================== */}
        {/* COLUMN 1: LEFT SIDEBAR - BREAKING & LATEST NEWS + ADMIN ADS    */}
        {/* ============================================================== */}
        <StickySidebar className="hidden lg:block lg:col-span-3 space-y-4" topOffset={172}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs">
            {/* Breaking / Latest News Header */}
            <div className="flex items-center justify-between pb-2.5 mb-2 border-b-2 border-red-600">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                <h2 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
                  {lang === "hi" ? "ताज़ा व ब्रेकिंग खबरें" : "Breaking & Latest"}
                </h2>
              </div>
              <span className="text-[10px] font-black text-red-600 uppercase">LIVE</span>
            </div>

            {/* Clean Vertical Headline List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {leftPanelNews.map((art) => {
                const catSlug = art.category?.slug || "news";
                const catLabel = lang === "hi" && art.category?.nameHi ? art.category.nameHi : art.category?.name || "समाचार";
                return (
                  <Link
                    key={art._id}
                    href={`/${catSlug}/${art.slug}`}
                    className="block py-2.5 first:pt-1 last:pb-1 group"
                  >
                    <h3 className="text-[13px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-red-600 dark:group-hover:text-amber-400 leading-snug line-clamp-3 transition-colors">
                      {art.title}
                    </h3>
                    <span className="inline-block mt-1 text-[10px] font-extrabold text-red-600 dark:text-amber-400 uppercase tracking-wide">
                      {formatArticleLocation(art, lang) || catLabel}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
          <AdSlot slot="left_sidebar" />
        </StickySidebar>

        {/* ============================================================== */}
        {/* COLUMN 2: CENTER - NEWS FEED (6 COLS)                          */}
        {/* ============================================================== */}
        <main className="lg:col-span-6 space-y-4 min-w-0">
          {/* STICKY CENTER SEARCH & LOCATION BAR (Fixed below Header + Ticker on mobile & desktop) */}
          <div className="sticky top-[96px] sm:top-[132px] lg:top-[168px] z-30 p-2.5 sm:p-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-amber-300/70 dark:border-slate-700 shadow-md space-y-2">
            <div className="flex items-center gap-2">
              {/* Big Search Box */}
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-red-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={lang === "hi" ? "खबरें, विषय, कीवर्ड्स या स्थान खोजें..." : "Search news, keywords, tags, or location..."}
                  className="w-full pl-10 pr-8 py-2.5 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* State-only Dropdown + Calendar Icon Date Filter */}
              <div className="flex items-center gap-1.5 shrink-0">
                <select
                  value={selectedState}
                  onChange={(e) => {
                    setSelectedState(e.target.value);
                    setSelectedCity("");
                  }}
                  aria-label="Filter news by State"
                  className="w-28 sm:w-36 px-2.5 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="">{lang === "hi" ? "📍 राज्य" : "📍 State"}</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st.code} value={st.nameHi}>
                      {lang === "hi" ? st.nameHi : st.nameEn}
                    </option>
                  ))}
                </select>

                {/* Calendar Icon Only Date Filter */}
                <label
                  className={`relative flex items-center justify-center w-10 h-10 rounded-xl border cursor-pointer transition-colors shrink-0 ${
                    selectedDate
                      ? "bg-red-600 text-white border-red-600 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-500"
                  }`}
                  title={selectedDate ? `तारीख: ${selectedDate}` : "तारीख से खबर खोजें"}
                >
                  <Calendar className="w-4 h-4 pointer-events-none" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    aria-label="Filter news by Date"
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </label>

                {(searchQuery || selectedState || selectedCity || selectedDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedState("");
                      setSelectedCity("");
                      setSelectedDate("");
                    }}
                    className="p-2.5 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/50 text-red-600 text-xs font-black border border-red-200 dark:border-red-800 cursor-pointer shrink-0"
                    title="सभी फ़िल्टर हटाएं"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {locationLoading && (
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 px-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>{lang === "hi" ? "खबरें खोजी जा रही हैं..." : "Filtering news..."}</span>
              </div>
            )}
          </div>

          {/* Mobile Filter & Trending Strip (Swarnim Dastavej Style - Mobile Only) */}
          <div className="lg:hidden flex items-center justify-between gap-2.5 p-2 bg-white dark:bg-slate-900 rounded-2xl border border-amber-200/60 dark:border-slate-800 shadow-xs">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 active:scale-95 shadow-sm ring-1 ring-amber-400/80 transition-all cursor-pointer shrink-0"
              title="विषय एवं फ़िल्टर"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>फ़िल्टर</span>
            </button>

            {/* Mobile Trending Strip */}
            <div className="flex-1 flex items-center gap-1.5 text-xs overflow-hidden truncate">
              <span className="text-red-600 font-extrabold shrink-0 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 fill-red-600 text-red-600" />
                <span>ट्रेंडिंग:</span>
              </span>
              <span className="text-slate-700 dark:text-slate-300 font-semibold truncate">
                {trendingArticles[0]?.title || "ताज़ा जमीनी खबरें एवं अपडेट्स"}
              </span>
            </div>
          </div>
          {/* Active Location Filter Banner */}
          {(selectedState || selectedCity) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
                <MapPin className="w-4 h-4 text-red-600 shrink-0" />
                <span>
                  {lang === "hi" ? "चयनित स्थान:" : "Location:"}{" "}
                  {[selectedCity, selectedState].filter(Boolean).join(", ")}
                </span>
                {locationLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedState("");
                  setSelectedCity("");
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-red-600 font-bold text-[11px] hover:bg-red-50 cursor-pointer"
              >
                {lang === "hi" ? "फ़िल्टर हटाएं ×" : "Clear ×"}
              </button>
            </div>
          )}

          {/* Top Featured Lead Story (integrated into center column) */}
          {selectedTopic === "all" && !searchQuery.trim() && !selectedState && !selectedCity && mainLead && (
            <div
              onMouseEnter={() => setLeadPaused(true)}
              onMouseLeave={() => setLeadPaused(false)}
              className="relative"
            >
            <Link
              href={`/${mainLead.category?.slug || "news"}/${mainLead.slug}`}
              className="group block relative rounded-2xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm hover:shadow-lg transition-all border border-slate-200 dark:border-slate-800 hover:border-red-400"
            >
              <div className="relative h-[210px] sm:h-[260px] md:h-[290px] w-full overflow-hidden bg-slate-950">
                {/* Ambient blur backdrop for natural framing of vertical/tall images */}
                <img
                  src={
                    mainLead.featuredImage?.url ||
                    "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80"
                  }
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-125 pointer-events-none"
                />
                {/* Main Image: object-contain ensures 100% of the photo is visible without cutting faces */}
                <img
                  src={
                    mainLead.featuredImage?.url ||
                    "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80"
                  }
                  alt={mainLead.title}
                  className="relative z-0 w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-2.5 left-2.5 z-20 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider text-slate-950 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 shadow ring-1 ring-amber-400">
                  {lang === "hi" && mainLead.category?.nameHi ? mainLead.category.nameHi : mainLead.category?.name}
                </span>
                {formatArticleLocation(mainLead, lang) && (
                  <span className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded-md text-[10px] font-bold text-amber-300 bg-[#070e1e]/85 backdrop-blur-md border border-amber-400/50 shadow">
                    📍 {formatArticleLocation(mainLead, lang)}
                  </span>
                )}
              </div>

              <div className="p-3.5 sm:p-4 h-[92px] sm:h-[106px] flex flex-col justify-between">
                <h2 className="text-base sm:text-xl font-black leading-snug tracking-tight text-slate-900 dark:text-white group-hover:text-red-600 transition-colors line-clamp-2">
                  {mainLead.title}
                </h2>
                <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  <span className="text-red-600 dark:text-red-400 font-extrabold uppercase">
                    {lang === "hi" && mainLead.category?.nameHi ? mainLead.category.nameHi : mainLead.category?.name}
                  </span>
                  <span>•</span>
                  <span>{new Date(mainLead.publishedAt || mainLead.createdAt).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>{mainLead.readingTime || 3} {t("minuteRead")}</span>
                </div>
              </div>
            </Link>
              {leadArticles.length > 1 && (
                <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 bg-slate-900/75 backdrop-blur-sm px-2.5 py-1.5 rounded-full">
                  {leadArticles.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setLeadIndex(idx);
                      }}
                      aria-label={`Headline ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === leadIndex % leadArticles.length
                          ? "w-5 bg-amber-400"
                          : "w-1.5 bg-white/50 hover:bg-white/80"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Center Feed Ad Placement (Admin controlled) */}
          <AdSlot slot="center_feed" />

          {/* Feed Header */}
          <div className="flex items-center justify-between pb-2 border-b-2 border-amber-500">
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <span>{activeTopicTitle}</span>
            </h2>
            <span className="text-xs text-slate-500 font-semibold">
              {filteredArticles.length} अन्य खबरें उपलब्ध
            </span>
          </div>

          {/* News Articles List (Compact Horizontal List — Left Thumbnail + Right Headline on Mobile & Desktop) */}
          {loading && filteredArticles.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 animate-pulse">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="p-3 sm:p-4 flex flex-row items-start gap-3 sm:gap-4">
                  <div className="w-28 h-20 sm:w-44 sm:h-28 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="flex-1 space-y-2 py-0.5">
                    <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-4/5 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-32 bg-red-100 dark:bg-red-950/40 rounded mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2">
              <Flame className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                इस विषय पर नई खबरें जल्द अपडेट की जाएंगी
              </p>
              <button
                onClick={() => setSelectedTopic("all")}
                className="px-4 py-1.5 bg-red-600 text-white rounded-xl text-xs font-bold"
              >
                सभी खबरें देखें
              </button>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/90 shadow-xs overflow-hidden">
              {filteredArticles.map((art, artIdx) => {
                const catSlug = art.category?.slug || "news";
                const catLabel = lang === "hi" && art.category?.nameHi ? art.category.nameHi : art.category?.name || "समाचार";
                const isSaved = bookmarkedIds.has(art._id);
                const isCopied = copiedId === art._id;
                const isArtLiked = likedArticles.has(art._id);
                const artLikesCount = likesMap[art._id] ?? art.likesCount ?? 0;

                return (
                  <React.Fragment key={art._id}>
                  <article className="p-3 sm:p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group flex flex-row items-start gap-3 sm:gap-4">
                    {/* Left: Compact Thumbnail (Always on Left on Mobile & Desktop) */}
                    <Link
                      href={`/${catSlug}/${art.slug}`}
                      className="relative w-28 h-20 sm:w-44 sm:h-28 rounded-lg overflow-hidden shrink-0 bg-slate-950"
                    >
                      <img
                        src={
                          art.featuredImage?.url ||
                          "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=600&q=80"
                        }
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-125 pointer-events-none"
                      />
                      <img
                        src={
                          art.featuredImage?.url ||
                          "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=600&q=80"
                        }
                        alt={art.title}
                        className="relative z-0 w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    {/* Right: Headline + Compact Category/Location & Time */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                      <Link href={`/${catSlug}/${art.slug}`}>
                        <h3 className="text-[13px] sm:text-base font-extrabold text-slate-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-amber-400 leading-snug line-clamp-3 transition-colors">
                          {art.title}
                        </h3>
                      </Link>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-[11px]">
                          <span className="font-extrabold text-red-600 dark:text-amber-400 uppercase tracking-wide">
                            {formatArticleLocation(art, lang) || catLabel}
                          </span>
                          <span className="text-slate-400 font-semibold">
                            {new Date(art.publishedAt || art.createdAt).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-US")}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          <button
                            type="button"
                            onClick={(e) => handleLikeArticle(e, art)}
                            className={`flex items-center gap-0.5 transition-colors cursor-pointer ${
                              isArtLiked ? "text-red-600 font-bold" : "hover:text-red-600"
                            }`}
                            title={isArtLiked ? "पसंद किया" : "पसंद करें"}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isArtLiked ? "fill-red-600 text-red-600" : ""}`} />
                            <span>{artLikesCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleBookmark(art._id)}
                            className={`p-0.5 transition-colors cursor-pointer ${isSaved ? "text-amber-500" : "hover:text-amber-500"}`}
                            title="Bookmark"
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-amber-500 text-amber-500" : ""}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleShareArticle(art)}
                            className="p-0.5 hover:text-amber-500 transition-colors cursor-pointer"
                            title="Share"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                  {((artIdx === 1) || (filteredArticles.length <= 1 && artIdx === 0)) && (
                    <DailyAudioBriefing articles={allArticles} lang={lang} />
                  )}
                </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Compact Centered ....more Link */}
          {!locationResults && hasMoreArticles && (
            <div className="pt-1 pb-2 flex justify-center">
              <button
                type="button"
                onClick={handleLoadMoreArticles}
                disabled={loadingMore}
                className="px-4 py-1 text-xs font-extrabold text-red-600 dark:text-amber-400 hover:underline cursor-pointer disabled:opacity-50"
              >
                {loadingMore ? "loading..." : "....more"}
              </button>
            </div>
          )}
        </main>

        {/* ============================================================== */}
        {/* COLUMN 3: RIGHT SIDEBAR - FIXED ON DESKTOP (Ads & Trending)    */}
        {/* ============================================================== */}
        <StickySidebar className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" topOffset={172}>
          <div className="p-3 sm:p-4 space-y-4">
            {/* 0. Highlighted Aaj Ka Rashifal Card (Right Top Before Sponsored) */}
            {(() => {
              const rashifalCategory = categories.find(
                (c) =>
                  /rashifal|horoscope|astro|jyotish/i.test(c.slug || "") ||
                  /राशिफल|ज्योतिष/.test(c.nameHi || c.name || "")
              );
              const rashifalArticle = allArticles.find(
                (a) =>
                  (rashifalCategory && a.category?._id === rashifalCategory._id) ||
                  /rashifal|horoscope|astro/i.test(a.category?.slug || "") ||
                  /राशिफल/.test(a.title || "")
              );
              const rashifalHref = rashifalArticle
                ? `/${rashifalArticle.category?.slug || rashifalCategory?.slug || "news"}/${rashifalArticle.slug}`
                : rashifalCategory
                ? `/${rashifalCategory.slug}`
                : `/search?q=${encodeURIComponent("राशिफल")}`;
              const todayStr = new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-US", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              });

              return (
                <Link
                  href={rashifalHref}
                  className="block rounded-3xl overflow-hidden border-2 border-amber-400/80 dark:border-amber-500/60 bg-gradient-to-b from-amber-50/90 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 shadow-md hover:shadow-xl transition-all group"
                >
                  {/* Highlighted Header */}
                  <div className="px-3.5 py-2 bg-gradient-to-r from-red-600 via-amber-600 to-amber-500 text-white flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-black tracking-tight">
                      <Sparkles className="w-3.5 h-3.5 text-yellow-200 shrink-0" />
                      <span>{lang === "hi" ? "आज का राशिफल" : "Today's Horoscope"}</span>
                    </span>
                    <span className="text-[10px] font-extrabold bg-black/25 px-2 py-0.5 rounded-full whitespace-nowrap">
                      {todayStr}
                    </span>
                  </div>

                  {/* Headline */}
                  <div className="p-3 space-y-2.5">
                    <h3 className="text-xs sm:text-sm font-black text-red-700 dark:text-amber-300 group-hover:text-red-600 dark:group-hover:text-amber-200 leading-snug line-clamp-2">
                      {rashifalArticle?.title ||
                        (lang === "hi"
                          ? `आज का राशिफल ${todayStr}: जानिए मेष से मीन तक सभी 12 राशियों का हाल`
                          : `Today's Horoscope ${todayStr}: Daily Predictions for All 12 Zodiac Signs`)}
                    </h3>

                    {/* Visual Card */}
                    {rashifalArticle?.featuredImage?.url ? (
                      <div className="relative h-36 rounded-2xl overflow-hidden bg-slate-950 border border-amber-200/70 dark:border-slate-700">
                        <img
                          src={rashifalArticle.featuredImage.url}
                          alt={rashifalArticle.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        <span className="absolute bottom-2 left-2.5 text-[10px] font-black text-amber-300 bg-black/60 px-2 py-0.5 rounded-full">
                          ✨ {lang === "hi" ? "आज का भाग्यफल पढ़ें" : "Read Horoscope"}
                        </span>
                      </div>
                    ) : (
                      <div className="relative h-32 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0d1545] via-[#1d256e] to-[#3f1463] p-3 flex flex-col items-center justify-center text-center border border-amber-400/50">
                        <div className="text-[11px] tracking-[0.22em] text-amber-300/75 font-semibold mb-1">
                          ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓
                        </div>
                        <p className="text-base font-black text-white tracking-tight">
                          {lang === "hi" ? "आज का राशिफल" : "Daily Rashifal"}
                        </p>
                        <p className="text-[11px] font-bold text-amber-300 mt-0.5">{todayStr}</p>
                      </div>
                    )}

                    {/* Footer CTA */}
                    <div className="flex items-center justify-between pt-0.5 text-[11px]">
                      <span className="font-bold text-slate-500 dark:text-slate-400">
                        {lang === "hi" ? "राशिफल • Predictions" : "Horoscope • Daily"}
                      </span>
                      <span className="font-black text-red-600 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-0.5">
                        <span>{lang === "hi" ? "अपनी राशि देखें" : "View Yours"}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })()}

            {/* 1. Sponsored Ad Slider Card (Full height / carousel) */}
            <AdSlot slot="sidebar" />

            {/* 2. Trending / Most Read Widget */}
            {trendingArticles.length > 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-amber-200/50 dark:border-slate-800">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-amber-500" />
                    <span>{t("mostRead")}</span>
                  </h3>
                  <span className="text-[10px] font-black text-amber-700 bg-amber-50 border border-amber-300/60 dark:bg-amber-950/40 dark:text-amber-300 px-2 py-0.5 rounded-full uppercase">
                    VIRAL
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {trendingArticles.slice(0, 4).map((art, idx) => (
                    <Link
                      key={art._id}
                      href={`/${art.category?.slug || "news"}/${art.slug}`}
                      className="py-2.5 flex items-start gap-2.5 group"
                    >
                      <span
                        className={`text-lg font-black shrink-0 w-5 text-center ${
                          idx === 0
                            ? "text-amber-500"
                            : idx === 1
                            ? "text-red-600"
                            : idx === 2
                            ? "text-blue-600"
                            : "text-slate-400"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
                          {art.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 block">
                          {art.category?.name || "न्यूज़"} • {art.readingTime || 2} मिनट
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </StickySidebar>
      </div>

      {/* Full-Page Width Ad Strip (Covers Left + Center + Right columns) */}
      <AdSlot slot="full_width" />
      <AdSlot slot="footer" />

      {/* 5. FLOATING WHATSAPP CHAT BUTTON (Bottom Right - Exactly as in screenshot) */}
      <a
        href="https://wa.me/919999999999?text=Namaste%20Swar%20Media"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Us"
        className="fixed bottom-6 right-6 z-40 w-14 h-14 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform group"
      >
        <svg
          className="w-8 h-8 fill-current"
          viewBox="0 0 24 24"
        >
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766 0-3.187-2.59-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.392-10.416c-4.28 0-7.755 3.475-7.755 7.755 0 1.37.357 2.657.98 3.774l-1.042 3.805 3.902-1.024c1.077.587 2.316.924 3.637.924 4.281 0 7.755-3.475 7.755-7.755 0-4.28-3.474-7.755-7.755-7.755z" />
        </svg>
      </a>

      {/* Mobile Filter Drawer (Opens when user taps mobile "फ़िल्टर" button) */}
      <FilterDrawer
        isOpen={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        onSelectCategory={(slug) => setSelectedTopic(slug)}
        selectedCategory={selectedTopic}
        selectedState={selectedState}
        selectedCity={selectedCity}
        onSelectLocation={(st, ct) => {
          setSelectedState(st);
          setSelectedCity(ct);
        }}
      />
    </div>
  );
}
