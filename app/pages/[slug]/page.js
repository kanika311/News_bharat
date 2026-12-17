"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { FileText, Loader2, Send, CheckCircle2, MessageCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/lib/langContext";

export default function StaticPageViewer() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;
  const { lang } = useLang();

  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);

  // Advertise Request Form State (for /pages/advertise)
  const [adName, setAdName] = useState("");
  const [adBusiness, setAdBusiness] = useState("");
  const [adPhone, setAdPhone] = useState("");
  const [adEmail, setAdEmail] = useState("");
  const [adCity, setAdCity] = useState("");
  const [adType, setAdType] = useState("होमपेज बैनर विज्ञापन (Homepage Banner)");
  const [adPurpose, setAdPurpose] = useState("");
  const [adSubmitting, setAdSubmitting] = useState(false);
  const [adError, setAdError] = useState("");
  const [adSubmittedWaUrl, setAdSubmittedWaUrl] = useState("");

  const handleAdRequestSubmit = async (e) => {
    e.preventDefault();
    if (!adName.trim() || !adPhone.trim()) {
      setAdError(
        lang === "hi"
          ? "कृपया अपना नाम और मोबाइल/व्हाट्सएप नंबर अवश्य भरें।"
          : "Please enter your name and phone/WhatsApp number."
      );
      return;
    }

    setAdSubmitting(true);
    setAdError("");
    try {
      await apiFetch("/api/ads/requests", {
        method: "POST",
        body: {
          name: adName.trim(),
          businessName: adBusiness.trim(),
          phone: adPhone.trim(),
          email: adEmail.trim(),
          city: adCity.trim(),
          adType,
          purpose: adPurpose.trim(),
        },
      });

      const waLines = [
        "*नया विज्ञापन अनुरोध (The Swar Media)*",
        `👤 नाम: ${adName.trim()}`,
        adBusiness.trim() ? `🏢 ब्रांड/कंपनी: ${adBusiness.trim()}` : null,
        `📞 फ़ोन/व्हाट्सएप: ${adPhone.trim()}`,
        adEmail.trim() ? `✉️ ईमेल: ${adEmail.trim()}` : null,
        adCity.trim() ? `📍 शहर: ${adCity.trim()}` : null,
        `📢 विज्ञापन प्रकार: ${adType}`,
        adPurpose.trim() ? `📝 किस लिए विज्ञापन देना है: ${adPurpose.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      const waUrl = `https://wa.me/918181935240?text=${encodeURIComponent(waLines)}`;
      setAdSubmittedWaUrl(waUrl);

      if (typeof window !== "undefined") {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }

      setAdName("");
      setAdBusiness("");
      setAdPhone("");
      setAdEmail("");
      setAdCity("");
      setAdPurpose("");
    } catch (err) {
      setAdError(err?.message || "अनुरोध भेजने में समस्या आई। कृपया पुनः प्रयास करें।");
    } finally {
      setAdSubmitting(false);
    }
  };

  useEffect(() => {
    if (!slug) return;
    if (slug === "contact") {
      router.replace("/contact");
      return;
    }
    apiFetch(`/api/pages/slug/${slug}`)
      .then((res) => {
        if (res.success && res.page) setPage(res.page);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-6 animate-pulse">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-2">
          <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-3 w-44 bg-slate-100 dark:bg-slate-800 rounded" />
        </div>
        <div className="space-y-3">
          <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-4 w-11/12 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-4 w-4/5 bg-slate-100 dark:bg-slate-800 rounded" />
        </div>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold">Page Not Found</h1>
        <p className="text-xs text-slate-500 mt-2">The requested page does not exist.</p>
      </div>
    );
  }

  const contentToDisplay =
    lang === "hi" && page.contentHi ? page.contentHi : page.content;
  const titleToDisplay =
    lang === "hi" && page.titleHi ? page.titleHi : page.title;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {titleToDisplay}
        </h1>
        <p className="text-xs text-slate-400 mt-1">Official Publication Policy Document</p>
      </div>

      <div
        dangerouslySetInnerHTML={{ __html: contentToDisplay }}
        className="article-prose text-slate-800 dark:text-slate-200 leading-relaxed"
      />

      {/* Advertisement Request Form (Only on /pages/advertise) */}
      {slug === "advertise" && (
        <div className="mt-8 p-5 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-300/80 dark:border-amber-700/60 shadow-lg space-y-5">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-black uppercase tracking-wider mb-2">
              {lang === "hi" ? "विज्ञापन बुकिंग व पूछताछ" : "Advertisement Inquiry"}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {lang === "hi"
                ? "विज्ञापन देने के लिए अनुरोध फॉर्म भरें"
                : "Submit Advertisement Request Form"}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {lang === "hi"
                ? "अपना विवरण भरें — आपका अनुरोध सीधे हमारी एडमिन टीम और व्हाट्सएप (81819 35240) पर पहुंच जाएगा।"
                : "Fill in your details — your request will be sent directly to our Admin team and WhatsApp (81819 35240)."}
            </p>
          </div>

          {adSubmittedWaUrl && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-black">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  {lang === "hi"
                    ? "आपका विज्ञापन अनुरोध एडमिन पैनल में सेव हो गया है!"
                    : "Your advertisement request has been saved in Admin Panel!"}
                </span>
              </div>
              <a
                href={adSubmittedWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs"
              >
                <MessageCircle className="w-4 h-4" />
                <span>व्हाट्सएप (81819 35240) पर भेजें</span>
              </a>
            </div>
          )}

          {adError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-700 dark:text-red-300 text-xs font-bold">
              {adError}
            </div>
          )}

          <form onSubmit={handleAdRequestSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "पूरा नाम (Full Name) *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={adName}
                  onChange={(e) => setAdName(e.target.value)}
                  placeholder="अपना पूरा नाम लिखें..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "कंपनी / ब्रांड / दुकान का नाम" : "Company / Brand Name"}
                </label>
                <input
                  type="text"
                  value={adBusiness}
                  onChange={(e) => setAdBusiness(e.target.value)}
                  placeholder="उदा. श्रीराम ज्वेलर्स / कंपनी का नाम"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "मोबाइल / व्हाट्सएप नंबर *" : "Phone / WhatsApp Number *"}
                </label>
                <input
                  type="tel"
                  required
                  value={adPhone}
                  onChange={(e) => setAdPhone(e.target.value)}
                  placeholder="उदा. 9876543210"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "ईमेल पता (Email)" : "Email Address"}
                </label>
                <input
                  type="email"
                  value={adEmail}
                  onChange={(e) => setAdEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "शहर / राज्य (City / State)" : "City / State"}
                </label>
                <input
                  type="text"
                  value={adCity}
                  onChange={(e) => setAdCity(e.target.value)}
                  placeholder="उदा. लखनऊ, उत्तर प्रदेश"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "विज्ञापन का प्रकार (Ad Type)" : "Advertisement Type"}
                </label>
                <select
                  value={adType}
                  onChange={(e) => setAdType(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white cursor-pointer"
                >
                  <option value="होमपेज बैनर विज्ञापन (Homepage Banner)">होमपेज बैनर विज्ञापन (Homepage Banner)</option>
                  <option value="साइडबार प्रायोजित कार्ड (Sidebar Sponsored Ad)">साइडबार प्रायोजित कार्ड (Sidebar Sponsored Ad)</option>
                  <option value="पॉपअप विज्ञापन (Sponsored Popup Ad)">पॉपअप विज्ञापन (Sponsored Popup Ad)</option>
                  <option value="ई-पेपर विज्ञापन (e-Paper Ad)">ई-पेपर विज्ञापन (e-Paper Ad)</option>
                  <option value="वीडियो / लाइव ब्रॉडकास्ट स्पॉन्सर">वीडियो / लाइव ब्रॉडकास्ट स्पॉन्सर</option>
                  <option value="प्रमोशनल न्यूज़ / ब्रांडेड लेख">प्रमोशनल न्यूज़ / ब्रांडेड लेख</option>
                  <option value="अन्य (Other)">अन्य (Other)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === "hi"
                  ? "किस लिए विज्ञापन देना है / पूरा विवरण (Purpose & Details) *"
                  : "Purpose & Advertisement Details *"}
              </label>
              <textarea
                rows={4}
                required
                value={adPurpose}
                onChange={(e) => setAdPurpose(e.target.value)}
                placeholder="बताएं कि आप किस उत्पाद/सेवा का विज्ञापन देना चाहते हैं, कितने समय के लिए, और कोई विशेष जानकारी..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={adSubmitting}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {adSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>
                {adSubmitting
                  ? "भेजा जा रहा है..."
                  : lang === "hi"
                  ? "अनुरोध सबमिट करें व व्हाट्सएप पर भेजें"
                  : "Submit & Send on WhatsApp"}
              </span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
