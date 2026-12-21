"use client";

import React, { useEffect, useState } from "react";
import { Mail, Phone, User, ArrowUpRight, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/lib/langContext";

function cleanOptionalPhone(val) {
  const s = (val || "").trim();
  if (!s || s === "+91" || s === "91" || s.replace(/\D/g, "").length < 6) return "";
  return s;
}

export default function ContactUsPage() {
  const { lang } = useLang();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/api/settings?t=${Date.now()}`)
      .then((res) => {
        if (res?.success && res.settings) {
          setSettings(res.settings);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const adminName = (settings?.adminName || "").trim();
  const editorName = (settings?.editorName || "").trim();
  const contactEmail = (settings?.contactEmail || "").trim();
  const contactEmail2 = (settings?.contactEmail2 || "").trim();
  const contactPhone = cleanOptionalPhone(settings?.contactPhone);
  const contactPhone2 = cleanOptionalPhone(settings?.contactPhone2);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-6 animate-pulse">
        <div className="h-10 w-64 mx-auto bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-52 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800" />
          <div className="h-52 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  const cards = [
    {
      key: "chief",
      roleLabel: lang === "hi" ? "प्रधान संपादक" : "Chief Editor",
      name: adminName,
      email: contactEmail,
      phone: contactPhone,
      accent: "from-amber-500 via-yellow-400 to-amber-500",
      badgeCls: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      avatarCls: "bg-gradient-to-br from-amber-500 to-red-600 text-white",
    },
    {
      key: "editor",
      roleLabel: lang === "hi" ? "संपादक" : "Editor",
      name: editorName,
      email: contactEmail2,
      phone: contactPhone2,
      accent: "from-red-600 via-rose-500 to-amber-500",
      badgeCls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
      avatarCls: "bg-gradient-to-br from-slate-800 to-slate-950 text-amber-400",
    },
  ].filter((c) => c.name || c.email || c.phone);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14 space-y-8">
      {/* Page Title */}
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300/70 dark:border-amber-800 text-[10px] font-black uppercase tracking-widest text-amber-900 dark:text-amber-300">
          <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
          <span>{lang === "hi" ? "संपादकीय डेस्क" : "Editorial Desk"}</span>
        </span>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          {lang === "hi" ? "संपर्क करें" : "Contact Us"}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {lang === "hi"
            ? "समाचार, सुझाव अथवा संपादकीय संपर्क के लिए सीधे जुड़ें"
            : "Connect directly with our editorial leadership"}
        </p>
      </div>

      {/* Editorial Contact Cards */}
      <div className={`grid gap-6 ${cards.length > 1 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-md mx-auto"}`}>
        {cards.map((card) => (
          <div
            key={card.key}
            className="group relative bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-amber-400/80 transition-all duration-300 overflow-hidden"
          >
            {/* Top Accent Strip */}
            <div className={`h-1.5 w-full bg-gradient-to-r ${card.accent}`} />

            <div className="p-6 space-y-5">
              {/* Person Header */}
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl ${card.avatarCls} flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform`}>
                  {card.name ? (
                    <span className="text-xl font-black">{card.name.charAt(0).toUpperCase()}</span>
                  ) : (
                    <User className="w-6 h-6" />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border ${card.badgeCls}`}>
                    {card.roleLabel}
                  </span>
                  {card.name && (
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
                      {card.name}
                    </h2>
                  )}
                </div>
              </div>

              {/* Direct Interactive Channels */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                {card.email && (
                  <a
                    href={`mailto:${card.email}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 hover:bg-blue-50/80 dark:bg-slate-800/70 dark:hover:bg-blue-950/30 border border-slate-200/80 dark:border-slate-700 hover:border-blue-300 transition-all group/link"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover/link:text-blue-600 break-all">
                        {card.email}
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover/link:text-blue-600 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform shrink-0" />
                  </a>
                )}

                {card.phone && (
                  <a
                    href={`tel:${card.phone.replace(/\s+/g, "")}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50/80 dark:bg-slate-800/70 dark:hover:bg-emerald-950/30 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-300 transition-all group/link"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-black text-slate-900 dark:text-white group-hover/link:text-emerald-600">
                        {card.phone}
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover/link:text-emerald-600 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform shrink-0" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
