"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Clock, Loader2, MapPin, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/lib/langContext";
import { INDIAN_STATES, getCitiesForState, formatArticleLocation } from "@/lib/locations";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get("q") || "";
  const urlState = searchParams.get("state") || "";
  const urlCity = searchParams.get("city") || "";
  const urlLocation = searchParams.get("location") || "";
  const { lang, t } = useLang();

  const [query, setQuery] = useState(q);
  const [selectedState, setSelectedState] = useState(urlState);
  const [selectedCity, setSelectedCity] = useState(urlCity);
  const [selectedLocation, setSelectedLocation] = useState(urlLocation);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);

  const performSearch = (searchTerm, st = selectedState, ct = selectedCity, loc = selectedLocation) => {
    const cleanQ = (searchTerm || "").trim();
    if (!cleanQ && !st && !ct && !loc) {
      setArticles([]);
      return;
    }

    setLoading(true);
    const params = new URLSearchParams({ status: "published", limit: "30" });
    if (cleanQ) params.set("search", cleanQ);
    if (st) params.set("state", st);
    if (ct) params.set("city", ct);
    if (loc) params.set("location", loc);

    apiFetch(`/api/articles?${params.toString()}`)
      .then((res) => {
        if (res.success) setArticles(res.articles || []);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setQuery(q);
    setSelectedState(urlState);
    setSelectedCity(urlCity);
    setSelectedLocation(urlLocation);
    if (q || urlState || urlCity || urlLocation) {
      performSearch(q, urlState, urlCity, urlLocation);
    }
  }, [q, urlState, urlCity, urlLocation]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedState) params.set("state", selectedState);
    if (selectedCity) params.set("city", selectedCity);
    if (selectedLocation) params.set("location", selectedLocation);
    router.push(`/search?${params.toString()}`);
    performSearch(query, selectedState, selectedCity, selectedLocation);
  };

  const handleClearFilters = () => {
    setSelectedState("");
    setSelectedCity("");
    setSelectedLocation("");
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      performSearch(query, "", "", "");
    } else {
      router.push("/search");
      setArticles([]);
    }
  };

  const hasActiveSearch = Boolean(query.trim() || selectedState || selectedCity || selectedLocation);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Search Header */}
      <div className="max-w-3xl mx-auto space-y-4 text-center">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {lang === "hi" ? "खबर व स्थान खोजें • News Search" : "News & Location Search"}
        </h1>
        <p className="text-xs text-slate-500">
          {lang === "hi"
            ? "शीर्षक, कीवर्ड्स, टैग्स, राज्य या शहर/ज़िले के नाम से सटीक खबरें खोजें"
            : "Search by headline, news keywords, tags, state, or city/district"}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full pl-12 pr-28 py-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl shadow-md focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900 dark:text-white"
            />
            <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
            <button
              type="submit"
              className="absolute right-2 top-2 px-5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer"
            >
              {lang === "hi" ? "खोजें" : "Search"}
            </button>
          </div>

          {/* Location Filters Row (State & City Dropdowns) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
            <select
              value={selectedState}
              onChange={(e) => {
                const nextState = e.target.value;
                setSelectedState(nextState);
                setSelectedCity("");
                setSelectedLocation("");
                performSearch(query, nextState, "", "");
              }}
              className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="">{lang === "hi" ? "-- सभी राज्य (All States) --" : "-- All States --"}</option>
              {INDIAN_STATES.map((st) => (
                <option key={st.code} value={st.nameHi}>
                  {st.nameHi} ({st.nameEn})
                </option>
              ))}
            </select>

            <select
              value={selectedCity}
              disabled={!selectedState || getCitiesForState(selectedState).length === 0}
              onChange={(e) => {
                const nextCity = e.target.value;
                setSelectedCity(nextCity);
                setSelectedLocation("");
                performSearch(query, selectedState, nextCity, "");
              }}
              className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:border-red-500 disabled:opacity-50 cursor-pointer"
            >
              <option value="">{lang === "hi" ? "-- सभी शहर / ज़िले (All Cities) --" : "-- All Cities --"}</option>
              {getCitiesForState(selectedState).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </form>

        {(selectedState || selectedCity || selectedLocation) && (
          <div className="flex items-center justify-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 font-bold">
              <MapPin className="w-3.5 h-3.5 text-red-600" />
              <span>{[selectedCity, selectedState, selectedLocation].filter(Boolean).join(", ")}</span>
              <button type="button" onClick={handleClearFilters} className="hover:text-red-600 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Results */}
      <div>
        {hasActiveSearch && (
          <p className="text-xs text-slate-500 font-semibold mb-4">
            {lang === "hi"
              ? `${articles.length} खबरें मिलीं`
              : `Found ${articles.length} result(s)`}
            {query ? ` — "${query}"` : ""}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-3 animate-pulse"
              >
                <div className="h-40 w-full bg-slate-200 dark:bg-slate-800 rounded-xl" />
                <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-3 w-1/2 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : articles.length === 0 && hasActiveSearch ? (
          <div className="p-16 text-center text-slate-400 italic">
            {lang === "hi"
              ? "कोई मिलती-जुलती खबर नहीं मिली। कृपया अन्य कीवर्ड्स या स्थान चुनें।"
              : "No matching articles found. Try different keywords or location."}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {articles.map((art) => (
              <Link
                key={art._id}
                href={`/${art.category?.slug || "news"}/${art.slug}`}
                className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xs hover:shadow-lg transition-all group flex flex-col justify-between"
              >
                <div className="relative h-48 bg-slate-950 overflow-hidden">
                  <img
                    src={art.featuredImage?.url || "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80"}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-125 pointer-events-none"
                  />
                  <img
                    src={art.featuredImage?.url || "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80"}
                    alt=""
                    className="relative z-0 w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-bold uppercase text-white bg-red-600">
                    {lang === "hi" && art.category?.nameHi ? art.category.nameHi : art.category?.name}
                  </span>
                  {formatArticleLocation(art, lang) && (
                    <span className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/70 text-amber-300 backdrop-blur-xs">
                      📍 {formatArticleLocation(art, lang)}
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-red-600 transition-colors">
                    {art.title}
                  </h3>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span>{new Date(art.publishedAt || art.createdAt).toLocaleDateString()}</span>
                    <span>{art.readingTime || 2} {t("minuteRead")}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="p-16 text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-red-600" />
          Loading search portal...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
