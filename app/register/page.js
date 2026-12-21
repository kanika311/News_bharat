"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  ShieldCheck,
  Flame,
  ArrowLeft,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { useLang } from "@/lib/langContext";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") || "/dashboard";

  const { refreshUser } = useAuth();
  const { lang } = useLang();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [requestedRole, setRequestedRole] = useState("reader");
  const [roleOptions, setRoleOptions] = useState({ builtInRoles: [], customRoles: [] });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    apiFetch("/api/roles/public")
      .then((res) => {
        if (res.success) {
          setRoleOptions({
            builtInRoles: res.builtInRoles || [],
            customRoles: res.roles || [],
          });
        }
      })
      .catch(() => { });
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError(lang === "hi" ? "कृपया अपना नाम दर्ज करें।" : "Please enter your full name.");
      return;
    }
    if (password.length < 6) {
      setError(
        lang === "hi"
          ? "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"
          : "Password must be at least 6 characters long."
      );
      return;
    }
    if (!confirmPassword) {
      setError(
        lang === "hi"
          ? "कृपया पासवर्ड की दोबारा पुष्टि करें।"
          : "Please confirm your password."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        lang === "hi"
          ? "दोनों पासवर्ड मेल नहीं खाते।"
          : "Passwords do not match."
      );
      return;
    }

    setLoading(true);

    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        body: { name: name.trim(), email: email.trim(), password, requestedRole },
      });

      if (res.success) {
        if (res.token && typeof window !== "undefined") {
          try {
            localStorage.setItem("token", res.token);
          } catch (e) { }
        }

        setSuccess(
          lang === "hi"
            ? "खाता सफलतापूर्वक बन गया! स्वागत है..."
            : "Account created successfully! Welcome to Swar Media..."
        );

        if (refreshUser) {
          await refreshUser().catch(() => { });
        }

        setTimeout(() => {
          if (typeof window !== "undefined") {
            window.location.href = redirectUrl;
          } else {
            router.push(redirectUrl);
          }
        }, 500);
      } else {
        setError(res.message || (lang === "hi" ? "पंजीकरण विफल रहा।" : "Registration failed."));
      }
    } catch (err) {
      setError(err.message || (lang === "hi" ? "एक त्रुटि हुई। कृपया पुनः प्रयास करें।" : "An error occurred. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-8 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      {/* Top back navigation */}
      <div className="w-full max-w-md mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === "hi" ? "मुख्य पृष्ठ पर लौटें" : "Back to Home"}</span>
        </Link>
        <Link
          href="/login"
          className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline"
        >
          {lang === "hi" ? "पहले से खाता है? साइन इन करें" : "Already have an account? Sign In"}
        </Link>
      </div>

      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Brand Banner with Royal Crimson & Gold theme */}
        <div className="bg-gradient-to-r from-[#8B0000] via-[#B30D12] to-[#80070a] p-6 text-white text-center relative overflow-hidden border-b border-amber-500/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-amber-400/10 rounded-full blur-xl pointer-events-none" />
          <div className="relative z-10 flex flex-col items-center">
            <Link href="/" className="inline-block hover:scale-105 transition-transform mb-3">
              <img
                src="/logo.png"
                alt="The Swar Media"
                className="h-16 sm:h-20 w-auto object-contain drop-shadow-xl"
              />
            </Link>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              {lang === "hi" ? "स्वर मीडिया पाठक परिवार से जुड़ें" : "Join The Swar Media Reader Club"}
            </h1>
            <p className="text-xs text-amber-200 font-extrabold mt-1">
              {lang === "hi"
                ? "हर मुद्दे पर, युवा की आवाज • स्वतंत्र एवं निष्पक्ष मंच"
                : "Inform • Inspire • Empower • India's Leading Portal"}
            </p>
          </div>
        </div>

        {/* Tab Links */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-1.5 gap-1.5">
          <Link
            href="/login"
            className="flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <span>{lang === "hi" ? "साइन इन (Sign In)" : "Sign In"}</span>
          </Link>
          <div className="flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-sm flex items-center justify-center gap-1.5">
            <span>{lang === "hi" ? "नया खाता बनाएं (Register)" : "Register"}</span>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 text-xs text-red-700 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2.5 p-3.5 text-xs text-green-700 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900/60 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600 mt-0.5" />
              <span className="font-semibold leading-relaxed">{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === "hi" ? "पूरा नाम (Full Name)" : "Full Name"}
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={lang === "hi" ? "उदा. Kanika Aggarwal" : "e.g. Kanika Aggarwal"}
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === "hi" ? "ईमेल पता (Email Address)" : "Email Address"}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === "hi" ? "पासवर्ड (Password)" : "Password"}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white transition-all"
                />
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {lang === "hi"
                      ? "किस पद / श्रेणी के लिए जुड़ना चाहते हैं? (Position / Category)"
                      : "Position / Role You Want to Join"}
                  </label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                    <select
                      value={requestedRole}
                      onChange={(e) => setRequestedRole(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white transition-all cursor-pointer"
                    >
                      <optgroup label={lang === "hi" ? "मुख्य भूमिकाएं (Built-in Roles)" : "Built-in Roles"}>
                        {roleOptions.builtInRoles.length > 0 ? (
                          roleOptions.builtInRoles.map((r) => (
                            <option key={r.slug} value={r.slug}>
                              {lang === "hi" ? r.nameHi || r.name : r.name}
                            </option>
                          ))
                        ) : (
                          <>
                            <option value="reader">
                              {lang === "hi" ? "पाठक (Reader - सामान्य यूज़र)" : "Reader"}
                            </option>
                            <option value="reporter">
                              {lang === "hi" ? "रिपोर्टर / कंट्रीब्यूटर (Reporter)" : "Reporter / Contributor"}
                            </option>
                            <option value="editor">
                              {lang === "hi" ? "संपादक (Editor)" : "Editor"}
                            </option>
                          </>
                        )}
                      </optgroup>
                      {roleOptions.customRoles.length > 0 && (
                        <optgroup label={lang === "hi" ? "एडमिन द्वारा बनाए गए पद (Custom Roles)" : "Admin Created Positions"}>
                          {roleOptions.customRoles.map((cr) => (
                            <option key={cr._id || cr.slug} value={cr.slug}>
                              {lang === "hi" ? cr.nameHi || cr.name : cr.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                  {requestedRole !== "reader" && (
                    <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium mt-1">
                      {lang === "hi"
                        ? "नोट: चुने गए पद की स्वीकृति एडमिन की जांच के बाद सक्रिय होगी।"
                        : "Note: Selected position will be activated after Admin approval."}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {lang === "hi" ? "कम से कम 6 अक्षर होने चाहिए।" : "Must be at least 6 characters."}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === "hi" ? "पासवर्ड की पुष्टि (Confirm Password)" : "Confirm Password"}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === "hi"
                  ? "किस पद / श्रेणी के लिए जुड़ना चाहते हैं? (Position / Category)"
                  : "Position / Role You Want to Join"}
              </label>
              <div className="relative">
                <ShieldCheck className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                <select
                  value={requestedRole}
                  onChange={(e) => setRequestedRole(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white transition-all cursor-pointer"
                >
                  <optgroup label={lang === "hi" ? "मुख्य भूमिकाएं (Built-in Roles)" : "Built-in Roles"}>
                    {roleOptions.builtInRoles.length > 0 ? (
                      roleOptions.builtInRoles.map((r) => (
                        <option key={r.slug} value={r.slug}>
                          {lang === "hi" ? r.nameHi || r.name : r.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="reader">
                          {lang === "hi" ? "पाठक (Reader - सामान्य यूज़र)" : "Reader"}
                        </option>
                        <option value="reporter">
                          {lang === "hi" ? "रिपोर्टर / कंट्रीब्यूटर (Reporter)" : "Reporter / Contributor"}
                        </option>
                        <option value="editor">
                          {lang === "hi" ? "संपादक (Editor)" : "Editor"}
                        </option>
                      </>
                    )}
                  </optgroup>
                  {roleOptions.customRoles.length > 0 && (
                    <optgroup label={lang === "hi" ? "एडमिन द्वारा बनाए गए पद (Custom Roles)" : "Admin Created Positions"}>
                      {roleOptions.customRoles.map((cr) => (
                        <option key={cr._id || cr.slug} value={cr.slug}>
                          {lang === "hi" ? cr.nameHi || cr.name : cr.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              {requestedRole !== "reader" && (
                <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium mt-1">
                  {lang === "hi"
                    ? "नोट: चुने गए पद की स्वीकृति एडमिन की जांच के बाद सक्रिय होगी।"
                    : "Note: Selected position will be activated after Admin approval."}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white font-bold rounded-xl shadow-lg shadow-red-600/30 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{lang === "hi" ? "खाता बन रहा है..." : "Creating account..."}</span>
                </>
              ) : (
                <>
                  <span>{lang === "hi" ? "खाता बनाएं (Register)" : "Create Account"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Reader Perks */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 space-y-1.5">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>
                {lang === "hi"
                  ? "पसंदीदा खबरें बुकमार्क करें व समाचारों पर टिप्पणी करें"
                  : "Bookmark favorite stories & participate in reader comments"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-medium">
              <Flame className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>
                {lang === "hi"
                  ? "ई-पेपर व ब्रेकिंग न्यूज़ अलर्ट्स प्राप्त करें"
                  : "Get real-time breaking news & e-Paper updates"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-red-600" />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
