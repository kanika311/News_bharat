"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  ChevronLeft,
  Landmark,
  Building2,
  Globe,
  Trophy,
  Film,
  TrendingUp,
  ShieldAlert,
  Sparkles,
  Laptop,
  GraduationCap,
  Wheat,
  Newspaper,
  FileText,
} from "lucide-react";

function getCategoryIconComponent(slug = "") {
  const s = slug.toLowerCase();
  if (/politic|rajniti/.test(s)) return Landmark;
  if (/state|city|rajya/.test(s)) return Building2;
  if (/world|duniya|international/.test(s)) return Globe;
  if (/sport|khel|cricket/.test(s)) return Trophy;
  if (/entertain|bollywood|manoranjan|cinema/.test(s)) return Film;
  if (/business|market|share|bazaar|economy/.test(s)) return TrendingUp;
  if (/crime|apradh/.test(s)) return ShieldAlert;
  if (/rashifal|horoscope|astro|jyotish/.test(s)) return Sparkles;
  if (/tech|science|ai/.test(s)) return Laptop;
  if (/edu|job|career/.test(s)) return GraduationCap;
  if (/agri|kisan|krishi/.test(s)) return Wheat;
  if (/editorial|sampadak|opinion|vichar/.test(s)) return FileText;
  return Newspaper;
}
import { apiFetch } from "@/lib/api";
import { useLang } from "@/lib/langContext";
import AdSlot from "@/components/public/AdSlot";

export default function CategoryPage() {
  const params = useParams();
  const categorySlug = params?.category;
  const { lang, t } = useLang();

  const [articles, setArticles] = useState([]);
  const [categoryInfo, setCategoryInfo] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!categorySlug) return;

    setLoading(true);
    apiFetch(`/api/articles?categorySlug=${categorySlug}&page=${page}&limit=12&status=published`)
      .then((res) => {
        if (res.success) {
          setArticles(res.articles || []);
          setTotal(res.total || 0);
          setTotalPages(res.totalPages || 1);
          if (res.articles?.[0]?.category) {
            setCategoryInfo(res.articles[0].category);
          }
        }
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [categorySlug, page]);

  const CategoryIcon = getCategoryIconComponent(categorySlug || categoryInfo?.slug || "");
  const categoryTitle =
    lang === "hi" && categoryInfo?.nameHi
      ? categoryInfo.nameHi
      : categoryInfo?.name || categorySlug;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Clean Interactive Category Header (No Red Category Hub Banner) */}
      <div className="flex items-center gap-3 pb-3 border-b-2 border-red-600">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-600 to-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
          <CategoryIcon className="w-5 h-5" />
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight capitalize">
          {categoryTitle}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Feed (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 p-3 space-y-3 animate-pulse"
                >
                  <div className="h-40 w-full bg-slate-200 dark:bg-slate-800 rounded-xl" />
                  <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-2/3 bg-slate-100 dark:bg-slate-800 rounded" />
                </div>
              ))}
            </div>
          ) : articles.length === 0 ? (
            <div className="p-16 text-center text-slate-400 italic text-sm">
              No articles currently published in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {articles.map((art) => (
                <Link
                  key={art._id}
                  href={`/${categorySlug}/${art.slug}`}
                  className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xs hover:shadow-lg transition-all group flex flex-col justify-between"
                >
                  <div className="relative h-44 bg-slate-800 overflow-hidden">
                    <img
                      src={art.featuredImage?.url || "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80"}
                      alt=""
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase text-white bg-red-600">
                      {lang === "hi" && art.category?.nameHi ? art.category.nameHi : art.category?.name}
                    </span>
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-red-600 transition-colors">
                      {art.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {art.excerpt || art.subtitle}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span>{new Date(art.publishedAt || art.createdAt).toLocaleDateString()}</span>
                      <span>{art.readingTime || 2} {t("minuteRead")}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
              <span className="text-slate-500">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5 inline mr-1" /> Prev
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  Next <ChevronRight className="w-3.5 h-3.5 inline ml-1" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar (4 cols) */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 space-y-6">
            <AdSlot slot="sidebar" />
          </div>
        </aside>
      </div>
    </div>
  );
}
