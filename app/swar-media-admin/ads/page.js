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
  const [slot, setSlot] = useState("header");
  const [type, setType] = useState("image");
  const [imageUrl, setImageUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [scriptCode, setScriptCode] = useState("");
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
    setSlot("header");
    setType("image");
    setImageUrl("");
    setTargetUrl("");
    setScriptCode("");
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
    setSlot(ad.slot);
    setType(ad.type || "image");
    setImageUrl(ad.imageUrl || "");
    setTargetUrl(ad.targetUrl || "");
    setScriptCode(ad.scriptCode || "");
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
        slot,
        type,
        imageUrl,
        targetUrl,
        scriptCode,
        isActive,
        ...(slot === "popup"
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ad Slot Placement
                </label>
                <select
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500"
                >
                  <option value="header">Header Leaderboard (728x90)</option>
                  <option value="sidebar">Sidebar Square (300x250)</option>
                  <option value="in_article">In-Article Content (Fluid)</option>
                  <option value="footer">Footer Banner</option>
                  <option value="popup">Sponsored Popup Modal (पॉपअप विज्ञापन)</option>
                </select>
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

            {slot === "popup" && (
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
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mt-1">
                          <span className="font-semibold text-emerald-600 uppercase text-[10px] bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                            {ad.slot}
                          </span>
                          <span>•</span>
                          <span>{ad.type}</span>
                          {ad.slot === "popup" && (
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
