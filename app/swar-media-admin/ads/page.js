"use client";

import React, { useState, useEffect } from "react";
import { BadgeDollarSign, Plus, Trash2, Edit2, Loader2, Save, Eye, MousePointer, Sparkles, Clock, MessageCircle, Phone, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/api";
import ImageUploader from "@/components/admin/ImageUploader";
import ConfirmModal from "@/components/admin/ConfirmModal";

export default function AdsPage() {
  const [ads, setAds] = useState([]);
  const [adRequests, setAdRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);

  // Form
  const [name, setName] = useState("");
  const [selectedSlots, setSelectedSlots] = useState(["header"]);
  const slot = selectedSlots[0] || "header";
  const toggleSlot = (targetSlot) => {
    setSelectedSlots((prev) => {
      if (prev.includes(targetSlot)) {
        return prev.length > 1 ? prev.filter((s) => s !== targetSlot) : prev;
      }
      return [...prev, targetSlot];
    });
  };
  const [type, setType] = useState("image");
  const [imageUrl, setImageUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [scriptCode, setScriptCode] = useState("");
  const [customHeight, setCustomHeight] = useState("");
  const [customWidth, setCustomWidth] = useState("");
  const [objectFit, setObjectFit] = useState("cover");
  const [isActive, setIsActive] = useState(true);

  // Popup Scheduling & Trigger Controls (when slot === 'popup')
  const [popupTrigger, setPopupTrigger] = useState("on_load");
  const [popupDelaySeconds, setPopupDelaySeconds] = useState(5);
  const [popupPriority, setPopupPriority] = useState(1);
  const [popupFrequency, setPopupFrequency] = useState("once_per_session");
  const [popupTagline, setPopupTagline] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });

  const loadAds = async () => {
    try {
      const [adsRes, reqRes] = await Promise.all([
        apiFetch("/api/ads"),
        apiFetch("/api/ads/requests").catch(() => ({})),
      ]);
      if (adsRes?.success) setAds(adsRes.ads || []);
      if (reqRes?.success) setAdRequests(reqRes.requests || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRequestStatus = async (reqId, status) => {
    try {
      const res = await apiFetch(`/api/ads/requests/${reqId}`, {
        method: "PUT",
        body: { status },
      });
      if (res?.success) {
        setAdRequests((prev) => prev.map((r) => (r._id === reqId ? { ...r, status } : r)));
      }
    } catch (e) {
      alert("Status update failed");
    }
  };

  const handleDeleteRequest = async (reqId) => {
    if (!confirm("क्या आप वाकई इस विज्ञापन अनुरोध को हटाना चाहते हैं?")) return;
    try {
      const res = await apiFetch(`/api/ads/requests/${reqId}`, { method: "DELETE" });
      if (res?.success) {
        setAdRequests((prev) => prev.filter((r) => r._id !== reqId));
      }
    } catch (e) {
      alert("Delete failed");
    }
  };

  useEffect(() => {
    loadAds();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSelectedSlots(["header"]);
    setType("image");
    setImageUrl("");
    setTargetUrl("");
    setScriptCode("");
    setCustomHeight("");
    setCustomWidth("");
    setObjectFit("cover");
    setIsActive(true);
    setPopupTrigger("on_load");
    setPopupDelaySeconds(5);
    setPopupPriority(1);
    setPopupFrequency("once_per_session");
    setPopupTagline("");
    setError("");
  };

  const handleEdit = (ad) => {
    setEditingId(ad._id);
    setName(ad.name);
    setSelectedSlots(Array.isArray(ad.slots) && ad.slots.length > 0 ? ad.slots : [ad.slot || "header"]);
    setType(ad.type || "image");
    setImageUrl(ad.imageUrl || "");
    setTargetUrl(ad.targetUrl || "");
    setScriptCode(ad.scriptCode || "");
    setCustomHeight(ad.customHeight || "");
    setCustomWidth(ad.customWidth || "");
    setObjectFit(ad.objectFit || "cover");
    setIsActive(ad.isActive !== false);
    setPopupTrigger(ad.popupTrigger || "on_load");
    setPopupDelaySeconds(ad.popupDelaySeconds ?? 5);
    setPopupPriority(ad.popupPriority ?? 1);
    setPopupFrequency(ad.popupFrequency || "once_per_session");
    setPopupTagline(ad.popupTagline || "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !slot) {
      setError("Campaign name and ad slot are required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        slot: selectedSlots[0] || "header",
        slots: selectedSlots,
        type,
        imageUrl,
        targetUrl,
        scriptCode,
        customHeight: customHeight.trim(),
        customWidth: customWidth.trim(),
        objectFit,
        isActive,
        ...(selectedSlots.includes("popup")
          ? {
              popupTrigger,
              popupDelaySeconds: Number(popupDelaySeconds) || 0,
              popupPriority: Number(popupPriority) || 1,
              popupFrequency,
              popupTagline,
            }
          : {}),
      };
      if (editingId) {
        await apiFetch(`/api/ads/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await apiFetch("/api/ads", { method: "POST", body: JSON.stringify(payload) });
      }
      resetForm();
      loadAds();
    } catch (err) {
      setError(err.message || "Failed to save ad");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await apiFetch(`/api/ads/${confirmModal.id}`, { method: "DELETE" });
      setConfirmModal({ isOpen: false, id: null });
      loadAds();
    } catch (e) {
      alert("Error deleting ad");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
          <BadgeDollarSign className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Advertisement & Sponsorships
          </h1>
          <p className="text-xs text-slate-500">
            Control banner placements across Header Leaderboards, Sidebar, and In-article ad slots
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs h-fit space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {editingId ? "Edit Ad Campaign" : "Add New Ad Banner"}
            </h2>
            {editingId && (
              <button onClick={resetForm} className="text-xs text-slate-400 hover:text-slate-600">
                Cancel
              </button>
            )}
          </div>

          {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Campaign / Sponsor Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Summer Auto Sale Leaderboard"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  विज्ञापन स्थान चुनें (Select 1 or Multiple Locations)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "header", label: "Header Top" },
                    { id: "left_sidebar", label: "Left Sidebar" },
                    { id: "center_feed", label: "Center Feed" },
                    { id: "sidebar", label: "Right Sidebar" },
                    { id: "full_width", label: "Full Width (L+C+R)" },
                    { id: "in_article", label: "In-Article" },
                    { id: "footer", label: "Footer Banner" },
                    { id: "popup", label: "Popup Modal" },
                  ].map((opt) => {
                    const checked = selectedSlots.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleSlot(opt.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border text-left flex items-center gap-1.5 transition-all cursor-pointer ${
                          checked
                            ? "bg-red-50 dark:bg-red-950/40 border-red-500 text-red-700 dark:text-red-300"
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400"
                        }`}
                      >
                        <input type="checkbox" readOnly checked={checked} className="w-3.5 h-3.5 accent-red-600 pointer-events-none" />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ad Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500"
                >
                  <option value="image">Graphic Image Banner</option>
                  <option value="script">Custom Script / AdSense</option>
                </select>
              </div>
            </div>

            {type === "image" ? (
              <>
                <ImageUploader value={imageUrl} onChange={setImageUrl} label="Ad Banner Graphic" />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Destination Click Link
                  </label>
                  <input
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://sponsor-website.com"
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Embed HTML / JavaScript Snippet
                </label>
                <textarea
                  rows={4}
                  value={scriptCode}
                  onChange={(e) => setScriptCode(e.target.value)}
                  placeholder="<script async src='...'>...</script>"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-900 text-emerald-400 rounded-xl focus:outline-none"
                />
              </div>
            )}

            {/* Custom Width, Height & Fit Controls with Live Sliders */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                  विज्ञापन का साइज (आगे-पीछे कर के प्रिव्यू देखें)
                </span>
                <span className="text-[10px] font-mono font-bold text-red-600">
                  {customHeight || "Auto"} × {customWidth || "100%"}
                </span>
              </div>

              {/* Height Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  <span>Height (ऊँचाई): {customHeight || "Auto (200px)"}</span>
                  <input
                    type="text"
                    value={customHeight}
                    onChange={(e) => setCustomHeight(e.target.value)}
                    placeholder="200px"
                    className="w-20 px-2 py-0.5 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-right"
                  />
                </div>
                <input
                  type="range"
                  min={60}
                  max={480}
                  step={10}
                  value={parseInt(customHeight, 10) || 200}
                  onChange={(e) => setCustomHeight(`${e.target.value}px`)}
                  className="w-full accent-red-600 cursor-pointer"
                />
              </div>

              {/* Width Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  <span>Width (चौड़ाई): {customWidth || "100%"}</span>
                  <input
                    type="text"
                    value={customWidth}
                    onChange={(e) => setCustomWidth(e.target.value)}
                    placeholder="100%"
                    className="w-20 px-2 py-0.5 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-right"
                  />
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={parseInt(customWidth, 10) || 100}
                  onChange={(e) => setCustomWidth(`${e.target.value}%`)}
                  className="w-full accent-red-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "छोटा (120px)", h: "120px", w: "100%" },
                    { label: "मीडियम (200px)", h: "200px", w: "100%" },
                    { label: "बड़ा (300px)", h: "300px", w: "100%" },
                    { label: "Auto", h: "", w: "" },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setCustomHeight(preset.h);
                        setCustomWidth(preset.w);
                      }}
                      className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-red-500 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <select
                  value={objectFit}
                  onChange={(e) => setObjectFit(e.target.value)}
                  className="px-2 py-1 text-[10px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-red-500"
                >
                  <option value="cover">Cover (फुल)</option>
                  <option value="contain">Contain (बिना कटे)</option>
                </select>
              </div>
            </div>

            {selectedSlots.includes("popup") && (
              <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-900 dark:text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>पॉपअप कब और कैसे खुलेगा (Popup Rules)</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    कब दिखाएं (Trigger Condition)
                  </label>
                  <select
                    value={popupTrigger}
                    onChange={(e) => setPopupTrigger(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl focus:outline-none focus:border-amber-500"
                  >
                    <option value="on_load">साइट लोड होते ही सबसे पहले (On Site Load)</option>
                    <option value="after_delay">थोड़ी देर बाद (After Delay on Site)</option>
                    <option value="on_page_change">पेज बदलते समय (On Page Change / Navigation)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      देरी (Delay Seconds)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={popupDelaySeconds}
                      onChange={(e) => setPopupDelaySeconds(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      क्रम (Priority #)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={popupPriority}
                      onChange={(e) => setPopupPriority(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    कितनी बार दिखे (Frequency)
                  </label>
                  <select
                    value={popupFrequency}
                    onChange={(e) => setPopupFrequency(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl focus:outline-none focus:border-amber-500"
                  >
                    <option value="once_per_session">एक सेशन में 1 बार (Once per session)</option>
                    <option value="every_time">हर बार / हर पेज पर (Every time)</option>
                    <option value="once_per_day">24 घंटे में 1 बार (Once per day)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    पॉपअप टैगलाइन (Header Tagline - Optional)
                  </label>
                  <input
                    type="text"
                    value={popupTagline}
                    onChange={(e) => setPopupTagline(e.target.value)}
                    placeholder="उदा. विशेष प्रायोजित ऑफर / Sponsored"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Campaign is Active & Serving Impressions
              </span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{editingId ? "Update Ad" : "Deploy Ad Campaign"}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {/* Interactive Website Ad Placement Preview */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-red-600" />
                  <span>वेबसाइट एड लोकेशन प्रिव्यू (Click to Choose Placement)</span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  किसी भी हिस्से पर क्लिक करके वहाँ विज्ञापन लगाएँ — Full Width में 2 या 3 विज्ञापन साथ भी दिखते हैं।
                </p>
              </div>
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                चुना गया ({selectedSlots.length}): {selectedSlots.join(", ")}
              </span>
            </div>

            {(() => {
              const adHasSlot = (a, s) => (Array.isArray(a.slots) && a.slots.length > 0 ? a.slots : [a.slot]).includes(s);
              const countFor = (s) => ads.filter((a) => adHasSlot(a, s) && a.isActive).length;
              const adsFor = (s) => ads.filter((a) => adHasSlot(a, s) && a.isActive);
              const zoneCls = (s) =>
                `rounded-xl border-2 p-2 text-left transition-all cursor-pointer ${
                  selectedSlots.includes(s)
                    ? "border-red-600 bg-red-50/80 dark:bg-red-950/30 ring-2 ring-red-500/20"
                    : "border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-amber-400"
                }`;
              // Scaled height inside the miniature preview (approx 0.45x of real px)
              const previewPx = Math.max(36, Math.round((parseInt(customHeight, 10) || 180) * 0.45));
              const renderZonePreview = (zoneSlot) => {
                const existing = adsFor(zoneSlot).filter((a) => a._id !== editingId);
                const draftPreview = selectedSlots.includes(zoneSlot) && imageUrl ? [{ _id: "draft", imageUrl, name: name || "New Ad", isDraft: true }] : [];
                const combined = [...existing, ...draftPreview];
                if (combined.length === 0) return null;
                const cols =
                  zoneSlot === "full_width"
                    ? combined.length >= 3
                      ? "grid-cols-3"
                      : combined.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-1"
                    : "grid-cols-1";
                return (
                  <div className={`grid gap-1.5 mt-1.5 w-full ${cols}`}>
                    {combined.map((item) => (
                      <div
                        key={item._id}
                        style={{
                          width: item.isDraft ? customWidth || "100%" : item.customWidth || "100%",
                          height: item.isDraft ? `${previewPx}px` : item.customHeight ? `${Math.max(36, Math.round(parseInt(item.customHeight, 10) * 0.45))}px` : "56px",
                        }}
                        className={`mx-auto rounded-lg overflow-hidden border ${item.isDraft ? "border-red-500 ring-2 ring-red-400/50" : "border-slate-200"} bg-white`}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className={`w-full h-full ${(item.isDraft ? objectFit : item.objectFit) === "contain" ? "object-contain bg-slate-950" : "object-cover"}`}
                        />
                      </div>
                    ))}
                  </div>
                );
              };
              return (
                <div className="space-y-2.5 bg-slate-100/80 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                  {/* Header Zone */}
                  <button type="button" onClick={() => toggleSlot("header")} className={`w-full ${zoneCls("header")}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">1. Header Top Banner (ऊपर हैडर)</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600">{countFor("header")} Active</span>
                    </div>
                    {renderZonePreview("header")}
                  </button>

                  {/* 3-Column Website Body */}
                  <div className="grid grid-cols-12 gap-2 items-start">
                    {/* Left Sidebar */}
                    <button type="button" onClick={() => toggleSlot("left_sidebar")} className={`col-span-3 flex flex-col justify-between min-h-[110px] ${zoneCls("left_sidebar")}`}>
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">2. Left Sidebar</span>
                      {renderZonePreview("left_sidebar") || <span className="text-[10px] text-slate-500">ताज़ा खबरों के नीचे</span>}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600 w-fit mt-1">{countFor("left_sidebar")} Active</span>
                    </button>

                    {/* Center Feed */}
                    <button type="button" onClick={() => toggleSlot("center_feed")} className={`col-span-6 flex flex-col justify-between min-h-[110px] ${zoneCls("center_feed")}`}>
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">3. Center News Feed (बीच में)</span>
                      {renderZonePreview("center_feed") || <span className="text-[10px] text-slate-500">मुख्य खबर और न्यूज़ लिस्ट के बीच</span>}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600 w-fit mt-1">{countFor("center_feed")} Active</span>
                    </button>

                    {/* Right Sidebar */}
                    <button type="button" onClick={() => toggleSlot("sidebar")} className={`col-span-3 flex flex-col justify-between min-h-[110px] ${zoneCls("sidebar")}`}>
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">4. Right Sidebar</span>
                      {renderZonePreview("sidebar") || <span className="text-[10px] text-slate-500">राशिफल के नीचे</span>}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600 w-fit mt-1">{countFor("sidebar")} Active</span>
                    </button>
                  </div>

                  {/* Full Width Zone (Left + Center + Right Cover) */}
                  <button type="button" onClick={() => toggleSlot("full_width")} className={`w-full space-y-2 ${zoneCls("full_width")}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">
                        5. Full Page Width Strip — Left + Center + Right Cover (1, 2 या 3 Ads साथ में)
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600">{countFor("full_width")} Active</span>
                    </div>
                    {renderZonePreview("full_width")}
                  </button>

                  {/* Footer + Popup */}
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => toggleSlot("footer")} className={`w-full ${zoneCls("footer")}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">6. Footer Banner</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600">{countFor("footer")} Active</span>
                      </div>
                      {renderZonePreview("footer")}
                    </button>
                    <button type="button" onClick={() => toggleSlot("popup")} className={`w-full ${zoneCls("popup")}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">7. Sponsored Popup</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600">{countFor("popup")} Active</span>
                      </div>
                      {renderZonePreview("popup")}
                    </button>
                  </div>

                  {/* Live Preview of Current Ad Graphic at 1:1 Scale */}
                  {imageUrl && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                      <span className="text-[10px] font-black uppercase text-amber-600 block">
                        Exact Size Preview ({slot} • {customHeight || "Auto Height"} × {customWidth || "100%"}):
                      </span>
                      <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <img
                          src={imageUrl}
                          alt="Live Ad Preview"
                          style={{
                            ...(customHeight ? { height: customHeight } : { maxHeight: "200px" }),
                            ...(customWidth ? { width: customWidth } : { width: "100%" }),
                          }}
                          className={`mx-auto rounded-lg ${objectFit === "contain" ? "object-contain bg-slate-950" : "object-cover"}`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Active Ad Slots</h2>
              <span className="text-xs text-slate-400">{ads.length} deployed</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <p className="p-8 text-center text-xs text-slate-400">Loading ads...</p>
              ) : ads.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-400 italic">No ad campaigns created yet.</p>
              ) : (
                ads.map((ad) => (
                  <div key={ad._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {ad.imageUrl && (
                        <img
                          src={ad.imageUrl}
                          alt=""
                          className="w-16 h-12 object-cover rounded-lg border border-slate-200 shrink-0"
                        />
                      )}
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">{ad.name}</h3>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                          {(Array.isArray(ad.slots) && ad.slots.length > 0 ? ad.slots : [ad.slot]).map((s) => (
                            <span
                              key={s}
                              className="font-semibold text-emerald-600 uppercase text-[10px] bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded"
                            >
                              {s}
                            </span>
                          ))}
                          <span>•</span>
                          <span>{ad.type}</span>
                          {((Array.isArray(ad.slots) && ad.slots.includes("popup")) || ad.slot === "popup") && (
                            <>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                                <Clock className="w-2.5 h-2.5" />
                                {ad.popupTrigger === "on_load"
                                  ? "On Load"
                                  : ad.popupTrigger === "after_delay"
                                  ? `After ${ad.popupDelaySeconds || 5}s`
                                  : "On Page Change"}{" "}
                                • P#{ad.popupPriority || 1}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-bold shrink-0">
                      <div className="flex items-center gap-1 text-slate-500">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{ad.impressions || 0}</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-500">
                        <MousePointer className="w-3.5 h-3.5" />
                        <span>{ad.clicks || 0}</span>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full ${
                          ad.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {ad.isActive ? "Active" : "Paused"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleEdit(ad)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setConfirmModal({ isOpen: true, id: ad._id })}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Advertisement Inquiries / Requests from /pages/advertise */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-amber-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>विज्ञापन अनुरोध (Advertisement Inquiries)</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              /pages/advertise फॉर्म से आए विज्ञापन के सभी अनुरोध यहाँ दिखते हैं।
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-black">
            {adRequests.length} अनुरोध
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {adRequests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              अभी कोई विज्ञापन अनुरोध प्राप्त नहीं हुआ है।
            </div>
          ) : (
            adRequests.map((reqItem) => {
              const cleanPhone = (reqItem.phone || "").replace(/[^0-9]/g, "");
              const waLink = cleanPhone
                ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(
                    `नमस्ते ${reqItem.name}, द स्वर मीडिया पर आपके विज्ञापन अनुरोध (${reqItem.adType}) के संबंध में संपर्क कर रहे हैं।`
                  )}`
                : "#";
              return (
                <div key={reqItem._id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-slate-900 dark:text-white">
                        {reqItem.name}
                      </span>
                      {reqItem.businessName && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                          {reqItem.businessName}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold">
                        {reqItem.adType}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(reqItem.createdAt).toLocaleString("hi-IN")}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1 font-mono font-bold">
                        <Phone className="w-3 h-3 text-emerald-600" />
                        {reqItem.phone}
                      </span>
                      {reqItem.email && <span>✉️ {reqItem.email}</span>}
                      {reqItem.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-red-500" />
                          {reqItem.city}
                        </span>
                      )}
                    </div>

                    {reqItem.purpose && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        {reqItem.purpose}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={reqItem.status || "new"}
                      onChange={(e) => handleUpdateRequestStatus(reqItem._id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <option value="new">नया (New)</option>
                      <option value="contacted">संपर्क किया (Contacted)</option>
                      <option value="closed">पूर्ण (Closed)</option>
                    </select>
                    {cleanPhone && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteRequest(reqItem._id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"
                      title="Delete inquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Delete Ad Campaign?"
        message="This ad slot will cease rendering on the public site immediately."
        onConfirm={confirmDelete}
        onClose={() => setConfirmModal({ isOpen: false, id: null })}
      />
    </div>
  );
}
