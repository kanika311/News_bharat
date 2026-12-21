"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Clock,
  Sparkles,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Share2,
  MessageCircle,
  Twitter,
  Facebook,
  Instagram,
  Send,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { INDIAN_STATES, getCitiesForState, buildLocationDisplay } from "@/lib/locations";
import RichTextEditor from "./RichTextEditor";
import ImageUploader from "./ImageUploader";
import MultiMediaManager from "./MultiMediaManager";
import ShareArticleModal from "./ShareArticleModal";

export default function ArticleForm({ initialData = null, isEdit = false }) {
  const router = useRouter();

  // Form State
  const [title, setTitle] = useState(initialData?.title || "");
  const [subtitle, setSubtitle] = useState(initialData?.subtitle || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [language, setLanguage] = useState(initialData?.language || "hi");
  const [content, setContent] = useState(initialData?.content || "");
  const [excerpt, setExcerpt] = useState(initialData?.excerpt || "");
  const [category, setCategory] = useState(initialData?.category?._id || initialData?.category || "");
  const [subCategory, setSubCategory] = useState(initialData?.subCategory?._id || initialData?.subCategory || "");
  const [tags, setTags] = useState(
    initialData?.tags?.map((t) => (typeof t === "object" ? t._id : t)) || []
  );
  const [featuredImage, setFeaturedImage] = useState(
    initialData?.featuredImage || { url: "", caption: "", alt: "" }
  );
  const [galleryImages, setGalleryImages] = useState(
    Array.isArray(initialData?.galleryImages) ? initialData.galleryImages : []
  );
  const [galleryVideos, setGalleryVideos] = useState(
    Array.isArray(initialData?.galleryVideos) ? initialData.galleryVideos : []
  );

  // Structured Location State (Country, State, City/District, Pin Code)
  const [country, setCountry] = useState(
    initialData?.locationDetails?.country || "भारत (India)"
  );
  const [stateName, setStateName] = useState(
    initialData?.locationDetails?.state || ""
  );
  const [city, setCity] = useState(() => {
    const rawCity = (initialData?.locationDetails?.city || "").trim();
    if (rawCity) return rawCity;
    const rawLoc = (initialData?.location || "").trim();
    const rawState = (initialData?.locationDetails?.state || "").trim();
    if (!rawLoc || rawLoc === rawState) return "";
    if (INDIAN_STATES.some((s) => s.nameHi === rawLoc || s.nameEn.toLowerCase() === rawLoc.toLowerCase())) {
      return "";
    }
    return rawLoc.includes(",") ? rawLoc.split(",")[0].trim() : rawLoc;
  });
  const [customCityMode, setCustomCityMode] = useState(false);
  const [pincode, setPincode] = useState(
    initialData?.locationDetails?.pincode || ""
  );

  const [status, setStatus] = useState(initialData?.status || "draft");
  const [scheduledAt, setScheduledAt] = useState(
    initialData?.scheduledAt ? new Date(initialData.scheduledAt).toISOString().slice(0, 16) : ""
  );

  // Flags
  const [isBreaking, setIsBreaking] = useState(Boolean(initialData?.isBreaking));
  const [isFeatured, setIsFeatured] = useState(Boolean(initialData?.isFeatured));
  const [isTrending, setIsTrending] = useState(Boolean(initialData?.isTrending));
  const [isTopStory, setIsTopStory] = useState(Boolean(initialData?.isTopStory));

  // SEO Fields
  const [metaTitle, setMetaTitle] = useState(initialData?.seo?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(initialData?.seo?.metaDescription || "");
  const [keywords, setKeywords] = useState(initialData?.seo?.keywords?.join(", ") || "");

  // Metadata Dropdowns & Settings
  const [categoriesList, setCategoriesList] = useState([]);
  const [tagsList, setTagsList] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Social Sharing & Broadcast State
  const [askShareOnPublish, setAskShareOnPublish] = useState(true);
  const [shareModalArticle, setShareModalArticle] = useState(null);
  const [selectedSocials, setSelectedSocials] = useState({
    whatsapp: true,
    facebook: true,
    twitter: true,
    instagram: true,
    telegram: true,
  });

  useEffect(() => {
    // Fetch categories, tags, and site settings for social links
    Promise.all([
      apiFetch("/api/categories"),
      apiFetch("/api/tags"),
      apiFetch("/api/settings"),
    ])
      .then(([cats, tgs, sets]) => {
        if (cats.success) setCategoriesList(cats.categories || []);
        if (tgs.success) setTagsList(tgs.tags || []);
        if (sets?.success && sets.settings) setSettings(sets.settings);
      })
      .catch((err) => console.error("Error loading categories/tags/settings", err));
  }, []);

  const handleTitleBlur = () => {
    if (!slug && title) {
      // Auto-generate basic slug preview if empty
      const clean = title
        .toLowerCase()
        .replace(/[^a-z0-9\u0900-\u097F\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
      setSlug(clean);
    }
  };

  const [draftSavedHint, setDraftSavedHint] = useState(false);

  // Restore unsaved local draft when creating a new article
  useEffect(() => {
    if (isEdit || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem("swar_admin_article_draft");
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && (d.title || d.content)) {
        if (d.title) setTitle(d.title);
        if (d.subtitle) setSubtitle(d.subtitle);
        if (d.content) setContent(d.content);
        if (d.excerpt) setExcerpt(d.excerpt);
        if (d.category) setCategory(d.category);
        if (d.stateName) setStateName(d.stateName);
        if (d.city) setCity(d.city);
        if (d.pincode) setPincode(d.pincode);
        setDraftSavedHint(true);
      }
    } catch {}
  }, [isEdit]);

  // Auto-save local draft while typing a new article
  useEffect(() => {
    if (isEdit || typeof window === "undefined") return;
    if (!title.trim() && !content.trim()) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          "swar_admin_article_draft",
          JSON.stringify({
            title,
            subtitle,
            content,
            excerpt,
            category,
            stateName,
            city,
            pincode,
          })
        );
        setDraftSavedHint(true);
      } catch {}
    }, 800);
    return () => clearTimeout(timer);
  }, [isEdit, title, subtitle, content, excerpt, category, stateName, city, pincode]);

  const handleSubmit = async (e, overrideStatus = null) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    const effectiveStatus = overrideStatus || status;

    if (!title.trim() || !content.trim() || !category) {
      setError("कृपया शीर्षक (Title), विवरण (Content), और श्रेणी (Category) अवश्य चुनें।");
      setLoading(false);
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payload = {
      title,
      subtitle,
      slug: slug || undefined,
      language,
      content,
      excerpt: excerpt || title,
      category,
      subCategory: subCategory || null,
      tags,
      featuredImage,
      galleryImages,
      galleryVideos,
      location: buildLocationDisplay({ city, state: stateName, country }),
      locationDetails: {
        country: (country || "India").trim(),
        state: stateName.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
      },
      status: effectiveStatus,
      scheduledAt: effectiveStatus === "scheduled" && scheduledAt ? new Date(scheduledAt) : null,
      isBreaking,
      isFeatured,
      isTrending,
      isTopStory,
      seo: {
        metaTitle: metaTitle || title,
        metaDescription: metaDescription || excerpt || title,
        keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean),
      },
    };

    try {
      let savedArticle = null;
      if (isEdit && initialData?._id) {
        const res = await apiFetch(`/api/articles/${initialData._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        savedArticle = res?.article || { ...initialData, ...payload };
        setSuccess("Article successfully updated!");
      } else {
        const res = await apiFetch("/api/articles", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        savedArticle = res?.article || payload;
        setSuccess(
          effectiveStatus === "draft"
            ? "ड्राफ्ट सफलतापूर्वक सेव हो गया!"
            : "Article successfully created!"
        );
      }

      if (!isEdit && typeof window !== "undefined") {
        try {
          localStorage.removeItem("swar_admin_article_draft");
          setDraftSavedHint(false);
        } catch {}
      }

      // Prompt to share to official social channels if published
      if (effectiveStatus === "published" && askShareOnPublish && savedArticle) {
        setShareModalArticle(savedArticle);
      } else {
        setTimeout(() => {
          router.push("/swar-media-admin/articles");
        }, 1000);
      }
    } catch (err) {
      setError(err.message || "Failed to save article");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/swar-media-admin/articles"
            className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {isEdit ? "Edit Article" : "Create New Story"}
            </h1>
            <p className="text-xs text-slate-500">
              {isEdit ? `ID: ${initialData?._id}` : "Publish breaking news or draft for review"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {!isEdit && draftSavedHint && (
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
              ✓ ऑटो-ड्राफ्ट सेव है
            </span>
          )}
          <Link
            href="/swar-media-admin/articles"
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={loading}
            onClick={(e) => handleSubmit(e, "draft")}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-xl transition-all disabled:opacity-70 cursor-pointer"
          >
            <Save className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <span>ड्राफ्ट सेव करें (Save Draft)</span>
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md shadow-red-600/30 transition-all disabled:opacity-70 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isEdit ? "Update Article" : "Save Article"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 text-xs text-red-700 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 text-xs text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content Area (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Headline / Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleTitleBlur}
                placeholder="Enter bold, captivating news headline..."
                className="w-full px-4 py-3 text-base font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Subheading / Deck
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Key takeaway or secondary headline..."
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                URL Slug (Auto-generated or custom)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="news-article-slug-format"
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-600 dark:text-slate-400"
              />
            </div>

            {/* Rich Content Editor */}
            <RichTextEditor value={content} onChange={setContent} />

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Excerpt / Summary (Displays on cards and social shares)
              </label>
              <textarea
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Short, punchy 1-2 sentence article summary..."
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white resize-y"
              />
            </div>
          </div>

          {/* SEO Metadata Box */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-red-500" />
              <span>Search Engine Optimization (SEO & Social Graph)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Meta Title
                </label>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Defaults to article headline"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keywords (comma separated)
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="india, politics, breaking news"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Meta Description
              </label>
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Google search result snippet..."
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500"
              />
            </div>
          </div>
        </div>

        {/* Sidebar Controls (1 col) */}
        <div className="space-y-6">
          {/* Publication Status Box */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Publication Settings
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Editorial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-800 dark:text-slate-100"
              >
                <option value="draft">Draft (Private)</option>
                <option value="pending">Pending Editorial Review</option>
                <option value="published">Published (Public)</option>
                <option value="scheduled">Scheduled for Later</option>
              </select>
            </div>

            {status === "scheduled" && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900/60">
                <label className="block text-xs font-semibold text-amber-900 dark:text-amber-200 mb-1">
                  Schedule Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-slate-800 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Language
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage("hi")}
                  className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                    language === "hi"
                      ? "bg-red-600 text-white border-red-600 shadow-sm shadow-red-600/30"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  हिन्दी (Hindi)
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                    language === "en"
                      ? "bg-red-600 text-white border-red-600 shadow-sm shadow-red-600/30"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          {/* Editorial Highlights Flags */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Display Badges & Placement
            </h3>

            <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={isBreaking}
                onChange={(e) => setIsBreaking(e.target.checked)}
                className="w-4 h-4 text-red-600 rounded border-slate-300 focus:ring-red-500"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">Breaking News</span>
                <p className="text-[10px] text-slate-400">Shows flashing red badge & ticker</p>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={isTopStory}
                onChange={(e) => setIsTopStory(e.target.checked)}
                className="w-4 h-4 text-red-600 rounded border-slate-300 focus:ring-red-500"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">Top Lead Story</span>
                <p className="text-[10px] text-slate-400">Hero position on homepage</p>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 text-red-600 rounded border-slate-300 focus:ring-red-500"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">Featured Article</span>
                <p className="text-[10px] text-slate-400">Highlighted in grid carousels</p>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="w-4 h-4 text-red-600 rounded border-slate-300 focus:ring-red-500"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">Trending Sidebar</span>
                <p className="text-[10px] text-slate-400">Right sidebar viral ranking</p>
              </div>
            </label>
          </div>

          {/* Category & Tags Box */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Categorization
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={category}
                onChange={(e) => {
                  const val = e.target.value;
                  setCategory(val);
                  const catObj = categoriesList.find((c) => String(c._id) === String(val));
                  const isRashifal =
                    catObj &&
                    (/rashifal|horoscope|astro|jyotish/i.test(catObj.slug || "") ||
                      /राशिफल|ज्योतिष/.test(catObj.nameHi || catObj.name || ""));
                  if (isRashifal) {
                    setCountry("भारत (India)");
                    setStateName("");
                    setCity("");
                    setPincode("");
                    setCustomCityMode(false);
                    const now = new Date();
                    const dd = String(now.getDate()).padStart(2, "0");
                    const mm = String(now.getMonth() + 1).padStart(2, "0");
                    const yyyy = now.getFullYear();
                    setTitle(`आज का राशिफल - ${dd}/${mm}/${yyyy}`);
                  }
                }}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-800 dark:text-slate-100"
              >
                <option value="">Select Category</option>
                {categoriesList.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name} ({cat.nameHi})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Associated Tags
              </label>
              <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 max-h-36 overflow-y-auto">
                {tagsList.map((tag) => {
                  const selected = tags.includes(tag._id);
                  return (
                    <button
                      key={tag._id}
                      type="button"
                      onClick={() => {
                        if (selected) {
                          setTags(tags.filter((t) => t !== tag._id));
                        } else {
                          setTags([...tags, tag._id]);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        selected
                          ? "bg-red-600 text-white"
                          : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      }`}
                    >
                      #{tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Location & Geography Box */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-600" />
                <span>घटना स्थल / स्थान (Location)</span>
              </h3>
              {(city || stateName) && (
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full truncate max-w-[140px]">
                  📍 {buildLocationDisplay({ city, state: stateName })}
                </span>
              )}
            </div>

            {/* Country & State Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  देश (Country)
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="भारत / India"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-800 dark:text-slate-100"
                />
              </div>

              {(() => {
                const catObj = categoriesList.find((c) => String(c._id) === String(category));
                const isRashifal =
                  catObj &&
                  (/rashifal|horoscope|astro|jyotish/i.test(catObj.slug || "") ||
                    /राशिफल|ज्योतिष/.test(catObj.nameHi || catObj.name || ""));
                if (isRashifal) return null;
                return (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      राज्य (State)
                    </label>
                    <select
                      value={stateName}
                      onChange={(e) => {
                        setStateName(e.target.value);
                        setCity("");
                        setCustomCityMode(false);
                      }}
                      className="w-full px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-800 dark:text-slate-100"
                    >
                      <option value="">-- राज्य चुनें (Select State) --</option>
                      {INDIAN_STATES.map((st) => (
                        <option key={st.code} value={st.nameHi}>
                          {st.nameHi} ({st.nameEn})
                        </option>
                      ))}
                      <option value="Other">अन्य (Other)</option>
                    </select>
                  </div>
                );
              })()}
            </div>

            {/* City / District & Pin Code Grid (Hidden for Rashifal) */}
            {(() => {
              const catObj = categoriesList.find((c) => String(c._id) === String(category));
              const isRashifal =
                catObj &&
                (/rashifal|horoscope|astro|jyotish/i.test(catObj.slug || "") ||
                  /राशिफल|ज्योतिष/.test(catObj.nameHi || catObj.name || ""));
              if (isRashifal) return null;
              return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  शहर / ज़िला (City / District)
                </label>
                {(() => {
                  const cities = getCitiesForState(stateName);
                  if (cities.length > 0 && !customCityMode) {
                    return (
                      <select
                        value={cities.includes(city) ? city : city ? "__custom__" : ""}
                        onChange={(e) => {
                          if (e.target.value === "__custom__") {
                            setCustomCityMode(true);
                            setCity("");
                          } else {
                            setCity(e.target.value);
                          }
                        }}
                        className="w-full px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-800 dark:text-slate-100"
                      >
                        <option value="">-- शहर / ज़िला चुनें (Select City) --</option>
                        {cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                        <option value="__custom__">+ अन्य शहर/कस्बा लिखें (Other)</option>
                      </select>
                    );
                  }
                  return (
                    <div className="space-y-1">
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={stateName ? "शहर / ज़िले का नाम लिखें..." : "पहले राज्य चुनें या शहर लिखें..."}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-800 dark:text-slate-100"
                      />
                      {cities.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomCityMode(false);
                            setCity("");
                          }}
                          className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                        >
                          &larr; सूची (Dropdown) से चुनें
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  पिन कोड (Pin Code)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                  placeholder="उदा. 228001"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
              );
            })()}

            <p className="text-[10px] text-slate-400">
              * यह स्थान लाइव पोर्टल पर खबर कार्ड एवं हेडर में 📍 बैज के रूप में प्रदर्शित होगा।
            </p>
          </div>

          {/* Featured Image Box */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <ImageUploader
              value={featuredImage?.url}
              onChange={(url) => setFeaturedImage({ ...featuredImage, url })}
              label="Primary Featured Media"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Image Caption / Credit
              </label>
              <input
                type="text"
                value={featuredImage?.caption || ""}
                onChange={(e) => setFeaturedImage({ ...featuredImage, caption: e.target.value })}
                placeholder="Photo Credit / Agency / Caption"
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>

          {/* Multiple Photos & Videos Manager */}
          <MultiMediaManager
            images={galleryImages}
            onImagesChange={setGalleryImages}
            videos={galleryVideos}
            onVideosChange={setGalleryVideos}
          />

          {/* Social Auto-Share Card */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-amber-500" />
                <span>सोशल मीडिया ऑटो-शेयर</span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  setShareModalArticle({
                    title: title || "Story Preview",
                    excerpt: excerpt || subtitle || title,
                    slug: slug || "preview-story",
                    category: categoriesList.find((c) => c._id === category),
                    featuredImage,
                  })
                }
                className="text-[10px] font-bold text-amber-600 hover:underline cursor-pointer"
              >
                शेयर प्रीव्यू देखें
              </button>
            </div>

            <p className="text-[11px] text-slate-500">
              पब्लिश होते ही साइट सेटिंग्स में जुड़े आधिकारिक सोशल चैनल्स पर भेजने का विकल्प:
            </p>

            <div className="space-y-2">
              <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSocials.whatsapp}
                    onChange={(e) =>
                      setSelectedSocials({ ...selectedSocials, whatsapp: e.target.checked })
                    }
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300"
                  />
                  <div className="flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      WhatsApp कम्युनिटी
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono truncate max-w-[110px]">
                  {settings?.socialLinks?.whatsapp ? "सक्रिय" : "लिंक सेट करें"}
                </span>
              </label>

              <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSocials.facebook}
                    onChange={(e) =>
                      setSelectedSocials({ ...selectedSocials, facebook: e.target.checked })
                    }
                    className="w-4 h-4 text-blue-600 rounded border-slate-300"
                  />
                  <div className="flex items-center gap-1.5">
                    <Facebook className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      फेसबुक पेज
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono truncate max-w-[110px]">
                  {settings?.socialLinks?.facebook ? "सक्रिय" : "लिंक सेट करें"}
                </span>
              </label>

              <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSocials.twitter}
                    onChange={(e) =>
                      setSelectedSocials({ ...selectedSocials, twitter: e.target.checked })
                    }
                    className="w-4 h-4 text-slate-900 rounded border-slate-300"
                  />
                  <div className="flex items-center gap-1.5">
                    <Twitter className="w-3.5 h-3.5 text-slate-900 dark:text-white" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">X (Twitter)</span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono truncate max-w-[110px]">
                  {settings?.socialLinks?.twitter ? "सक्रिय" : "लिंक सेट करें"}
                </span>
              </label>

              <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSocials.telegram}
                    onChange={(e) =>
                      setSelectedSocials({ ...selectedSocials, telegram: e.target.checked })
                    }
                    className="w-4 h-4 text-sky-500 rounded border-slate-300"
                  />
                  <div className="flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-sky-500" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Telegram चैनल
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono truncate max-w-[110px]">
                  {settings?.socialLinks?.telegram ? "सक्रिय" : "लिंक सेट करें"}
                </span>
              </label>

              <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSocials.instagram}
                    onChange={(e) =>
                      setSelectedSocials({ ...selectedSocials, instagram: e.target.checked })
                    }
                    className="w-4 h-4 text-pink-600 rounded border-slate-300"
                  />
                  <div className="flex items-center gap-1.5">
                    <Instagram className="w-3.5 h-3.5 text-pink-600" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Instagram प्रोफाइल
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono truncate max-w-[110px]">
                  {settings?.socialLinks?.instagram ? "सक्रिय" : "लिंक सेट करें"}
                </span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={askShareOnPublish}
                  onChange={(e) => setAskShareOnPublish(e.target.checked)}
                  className="w-4 h-4 text-amber-500 rounded border-slate-300"
                />
                <span>पब्लिश होते ही शेयरिंग पॉपअप पूछें (Ask to share on publish)</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Share Modal Dialog */}
      <ShareArticleModal
        isOpen={Boolean(shareModalArticle)}
        onClose={() => {
          setShareModalArticle(null);
          router.push("/swar-media-admin/articles");
        }}
        article={shareModalArticle}
        settings={settings}
        selectedPlatforms={selectedSocials}
        onSettingsUpdate={(newSettings) => setSettings(newSettings)}
      />
    </form>
  );
}
