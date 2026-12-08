"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { X, ExternalLink, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";

function isAdEligible(ad) {
  if (!ad || !ad._id || typeof window === "undefined") return false;
  const freq = ad.popupFrequency || "once_per_session";
  try {
    if (freq === "every_time") return true;
    if (freq === "once_per_session") {
      return !sessionStorage.getItem(`swar_popup_seen_${ad._id}`);
    }
    if (freq === "once_per_day") {
      const ts = localStorage.getItem(`swar_popup_day_${ad._id}`);
      if (!ts) return true;
      return Date.now() - Number(ts) > 24 * 60 * 60 * 1000;
    }
  } catch (e) {}
  return true;
}

function markAdSeen(ad) {
  if (!ad || !ad._id || typeof window === "undefined") return;
  const freq = ad.popupFrequency || "once_per_session";
  try {
    if (freq === "once_per_session") {
      sessionStorage.setItem(`swar_popup_seen_${ad._id}`, "1");
    } else if (freq === "once_per_day") {
      localStorage.setItem(`swar_popup_day_${ad._id}`, String(Date.now()));
    }
  } catch (e) {}
}

export default function SponsoredPopupManager() {
  const pathname = usePathname();
  const [popupAds, setPopupAds] = useState([]);
  const [activeAd, setActiveAd] = useState(null);
  const [queue, setQueue] = useState([]);

  const initialPathRef = useRef(pathname);
  const hasHandledInitialLoad = useRef(false);
  const delayTimersRef = useRef([]);
  const pageChangeIndexRef = useRef(0);

  const enqueuePopup = useCallback((ad) => {
    if (!ad || !isAdEligible(ad)) return;
    markAdSeen(ad);
    setActiveAd((current) => {
      if (!current) return ad;
      if (current._id === ad._id) return current;
      setQueue((prev) => (prev.some((q) => q._id === ad._id) ? prev : [...prev, ad]));
      return current;
    });
  }, []);

  const handleClose = useCallback(() => {
    setActiveAd(null);
    setQueue((prev) => {
      if (prev.length === 0) return prev;
      const [nextAd, ...rest] = prev;
      setTimeout(() => {
        setActiveAd(nextAd);
      }, 250);
      return rest;
    });
  }, []);

  // Fetch all active popup ads sorted by admin priority
  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/ads/slot/popup")
      .then((res) => {
        if (!cancelled && res.success && Array.isArray(res.ads)) {
          const sorted = [...res.ads].sort(
            (a, b) => (a.popupPriority || 1) - (b.popupPriority || 1)
          );
          setPopupAds(sorted);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Trigger 1: On Site Load (on_load) & Trigger 2: After Delay (after_delay)
  useEffect(() => {
    if (popupAds.length === 0 || hasHandledInitialLoad.current) return;
    hasHandledInitialLoad.current = true;

    // Clear any prior timers
    delayTimersRef.current.forEach((t) => clearTimeout(t));
    delayTimersRef.current = [];

    // 1. Immediate On-Load popups (sorted by priority)
    const onLoadAds = popupAds.filter(
      (ad) => (ad.popupTrigger || "on_load") === "on_load" && isAdEligible(ad)
    );
    if (onLoadAds.length > 0) {
      const firstAd = onLoadAds[0];
      const initDelay = Math.max(350, (Number(firstAd.popupDelaySeconds) || 0) * 1000);
      const t = setTimeout(() => enqueuePopup(firstAd), initDelay);
      delayTimersRef.current.push(t);
    }

    // 2. Delayed popups (after_delay)
    const delayedAds = popupAds.filter(
      (ad) => ad.popupTrigger === "after_delay" && isAdEligible(ad)
    );
    delayedAds.forEach((ad) => {
      const ms = Math.max(1000, (Number(ad.popupDelaySeconds) || 5) * 1000);
      const t = setTimeout(() => enqueuePopup(ad), ms);
      delayTimersRef.current.push(t);
    });

    return () => {
      delayTimersRef.current.forEach((t) => clearTimeout(t));
      delayTimersRef.current = [];
    };
  }, [popupAds, enqueuePopup]);

  // Trigger 3: On Page Change (on_page_change)
  useEffect(() => {
    if (pathname === initialPathRef.current) return;
    initialPathRef.current = pathname;

    const pageChangeAds = popupAds.filter(
      (ad) => ad.popupTrigger === "on_page_change" && isAdEligible(ad)
    );
    if (pageChangeAds.length === 0) return;

    const idx = pageChangeIndexRef.current % pageChangeAds.length;
    pageChangeIndexRef.current += 1;
    const chosen = pageChangeAds[idx];

    const delayMs = Math.max(300, (Number(chosen.popupDelaySeconds) || 0) * 1000);
    const t = setTimeout(() => enqueuePopup(chosen), delayMs);
    return () => clearTimeout(t);
  }, [pathname, popupAds, enqueuePopup]);

  // Close on Escape key
  useEffect(() => {
    if (!activeAd) return;
    const onKey = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeAd, handleClose]);

  const handleAdClick = () => {
    if (!activeAd) return;
    apiFetch(`/api/ads/${activeAd._id}/click`, { method: "POST" }).catch(() => {});
  };

  if (!activeAd) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="relative bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-amber-300/60 dark:border-slate-700 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sponsored Header */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider shrink-0">
              <Sparkles className="w-3 h-3" />
              <span>SPONSORED</span>
            </span>
            <span className="text-xs font-bold text-amber-100 truncate">
              {activeAd.popupTagline || activeAd.name}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Sponsored Popup"
            className="p-1 rounded-full bg-white/10 hover:bg-red-600 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Popup Ad Content */}
        {activeAd.type === "image" && activeAd.imageUrl ? (
          <div className="relative bg-slate-950">
            <a
              href={activeAd.targetUrl || "#"}
              target={activeAd.targetUrl ? "_blank" : "_self"}
              rel="noopener noreferrer"
              onClick={handleAdClick}
              className="block group"
            >
              <img
                src={activeAd.imageUrl}
                alt={activeAd.name}
                className="w-full max-h-[65vh] object-contain mx-auto bg-black"
              />
            </a>
          </div>
        ) : (
          <div
            className="p-5 text-center bg-white dark:bg-slate-900"
            dangerouslySetInnerHTML={{ __html: activeAd.scriptCode || "" }}
          />
        )}

        {/* Footer CTA */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/95 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900 dark:text-white truncate">
              {activeAd.name}
            </p>
            <p className="text-[10px] text-slate-400">प्रायोजित विज्ञापन • Swar Media Network</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              बंद करें
            </button>
            {activeAd.targetUrl && (
              <a
                href={activeAd.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleAdClick}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1"
              >
                <span>विस्तार देखें</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
