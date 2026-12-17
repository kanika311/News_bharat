"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, User, MessageCircle, Send, CheckCircle2, Globe } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/lib/langContext";

function cleanOptionalPhone(raw) {
  const trimmed = (raw || "").trim();
  if (!trimmed || /^\+?\d{1,3}$/.test(trimmed)) return "";
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 6 ? trimmed : "";
}

export default function ContactUsPage() {
  const { lang } = useLang();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    apiFetch("/api/settings")
      .then((res) => {
        if (res?.success && res.settings) {
          setSettings(res.settings);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const adminName = (settings?.adminName || "").trim();
  const contactEmail = (settings?.contactEmail || "").trim();
  const contactPhone = cleanOptionalPhone(settings?.contactPhone);
  const contactAddress = (settings?.contactAddress || settings?.address || "").trim();
  const social = settings?.socialLinks || {};

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;

    const cleanWaDigits = contactPhone.replace(/\D/g, "");
    if (cleanWaDigits.length >= 10) {
      const waTarget = cleanWaDigits.length === 10 ? `91${cleanWaDigits}` : cleanWaDigits;
      const text = `*संपर्क संदेश (Swar Media)*\n👤 नाम: ${name.trim()}\n${phone.trim() ? `📞 फ़ोन: ${phone.trim()}\n` : ""}${email.trim() ? `✉️ ईमेल: ${email.trim()}\n` : ""}📝 संदेश: ${message.trim()}`;
      window.open(`https://wa.me/${waTarget}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    } else if (contactEmail) {
      const subject = `Contact Inquiry from ${name.trim()}`;
      const body = `Name: ${name.trim()}\nPhone: ${phone.trim()}\nEmail: ${email.trim()}\n\nMessage:\n${message.trim()}`;
      window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
    setSubmitted(true);
    setName("");
    setPhone("");
    setEmail("");
    setMessage("");
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-6 animate-pulse">
        <div className="h-9 w-56 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800" />
          <div className="h-64 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  const hasAnyContactDetail = Boolean(adminName || contactEmail || contactPhone || contactAddress);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <span className="inline-block px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-black uppercase tracking-wider mb-2">
          {lang === "hi" ? "संपादकीय एवं सहायता डेस्क" : "Editorial & Support Desk"}
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {lang === "hi" ? "संपर्क करें (Contact Us)" : "Contact Us"}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {lang === "hi"
            ? "समाचार, सुझाव, शिकायत या विज्ञापन के लिए हमारी संपादकीय टीम से संपर्क करें।"
            : "Reach out to our editorial team for news tips, feedback, or inquiries."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Dynamic Contact Details (Only renders fields configured by Admin) */}
        <div className="md:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-amber-300/70 dark:border-slate-800 p-6 shadow-sm space-y-5">
          <h2 className="text-base font-black text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
            {lang === "hi" ? "संपादकीय एवं संपर्क विवरण" : "Editorial & Contact Details"}
          </h2>

          {!hasAnyContactDetail ? (
            <p className="text-xs text-slate-500">
              {lang === "hi"
                ? "संपर्क विवरण के लिए दाईं ओर दिए गए फॉर्म से संदेश भेजें।"
                : "Use the contact form to send us a message."}
            </p>
          ) : (
            <div className="space-y-4">
              {adminName && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {lang === "hi" ? "प्रधान संपादक / एडमिन" : "Chief Editor / Admin"}
                    </span>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {adminName}
                    </p>
                  </div>
                </div>
              )}

              {contactEmail && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {lang === "hi" ? "ईमेल (Email)" : "Email"}
                    </span>
                    <a
                      href={`mailto:${contactEmail}`}
                      className="text-sm font-bold text-slate-800 dark:text-slate-200 hover:text-red-600 break-all"
                    >
                      {contactEmail}
                    </a>
                  </div>
                </div>
              )}

              {contactPhone && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {lang === "hi" ? "न्यूज़रूम फ़ोन (Phone)" : "Newsroom Phone"}
                    </span>
                    <a
                      href={`tel:${contactPhone.replace(/\s+/g, "")}`}
                      className="text-sm font-black text-slate-900 dark:text-white hover:text-red-600"
                    >
                      {contactPhone}
                    </a>
                  </div>
                </div>
              )}

              {contactAddress && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {lang === "hi" ? "कार्यालय पता (Address)" : "Office Address"}
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {contactAddress}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {(social.facebook || social.twitter || social.youtube || social.instagram || social.whatsapp) && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Globe className="w-3 h-3" />
                <span>{lang === "hi" ? "सोशल मीडिया" : "Social Channels"}</span>
              </span>
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                {social.whatsapp && (
                  <a href={social.whatsapp} target="_blank" rel="noopener noreferrer" className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
                    WhatsApp
                  </a>
                )}
                {social.facebook && (
                  <a href={social.facebook} target="_blank" rel="noopener noreferrer" className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100">
                    Facebook
                  </a>
                )}
                {social.youtube && (
                  <a href={social.youtube} target="_blank" rel="noopener noreferrer" className="px-3 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100">
                    YouTube
                  </a>
                )}
                {social.instagram && (
                  <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="px-3 py-1 rounded-lg bg-pink-50 text-pink-700 hover:bg-pink-100">
                    Instagram
                  </a>
                )}
                {social.twitter && (
                  <a href={social.twitter} target="_blank" rel="noopener noreferrer" className="px-3 py-1 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200">
                    X (Twitter)
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="pt-2">
            <Link
              href="/pages/advertise"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-red-600 hover:underline"
            >
              <span>{lang === "hi" ? "विज्ञापन देने के लिए यहाँ क्लिक करें →" : "Advertise With Us →"}</span>
            </Link>
          </div>
        </div>

        {/* Contact Message Form */}
        <div className="md:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-red-600" />
            <span>{lang === "hi" ? "हमें संदेश भेजें" : "Send Us a Message"}</span>
          </h2>

          {submitted && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {lang === "hi"
                  ? "आपका संदेश तैयार कर दिया गया है! हमारी टीम जल्द संपर्क करेगी।"
                  : "Thank you! Your message has been prepared for our team."}
              </span>
            </div>
          )}

          <form onSubmit={handleContactSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "आपका नाम *" : "Your Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={lang === "hi" ? "पूरा नाम लिखें..." : "Enter full name..."}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === "hi" ? "मोबाइल नंबर" : "Phone Number"}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === "hi" ? "ईमेल पता" : "Email Address"}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === "hi" ? "संदेश / सुझाव *" : "Message / Inquiry *"}
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={lang === "hi" ? "अपना संदेश या खबर से जुड़ी जानकारी लिखें..." : "Write your message..."}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white resize-y"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs sm:text-sm shadow-md flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{lang === "hi" ? "संदेश भेजें" : "Send Message"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
