"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Bell,
  PlusCircle,
  LogOut,
  User,
  Shield,
  Moon,
  Sun,
  Globe,
  Clock,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "@/lib/authContext";
import { apiFetch } from "@/lib/api";
import { CMS_PATH } from "@/lib/cms";

export default function AdminNavbar({ toggleSidebar }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingArticles, setPendingArticles] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [darkMode, setDarkMode] = useState(false);

  const loadPendingNotifications = async () => {
    try {
      const res = await apiFetch("/api/dashboard/stats");
      if (res?.success) {
        setPendingCount(res.stats?.pendingArticlesCount || 0);
        setPendingArticles(Array.isArray(res.pendingArticles) ? res.pendingArticles : []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    loadPendingNotifications();
    const interval = setInterval(loadPendingNotifications, 30000);
    return () => clearInterval(interval);
  }, [pathname]);

  const toggleDark = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 bg-white border-b border-slate-200 dark:bg-slate-900 dark:border-slate-800 transition-colors">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 text-slate-600 rounded-lg lg:hidden hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2 text-sm text-slate-500">
          <span className="font-semibold text-slate-900 dark:text-white">Admin Console</span>
          <span>/</span>
          <span className="capitalize">{user?.role || "Staff"} Portal</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Quick action: Create Article */}
        <Link
          href={`${CMS_PATH}/articles/new`}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-black text-slate-950 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 rounded-lg shadow-sm ring-1 ring-amber-400/80 transition-all"
        >
          <PlusCircle className="w-4 h-4 text-slate-950" />
          <span>Write Story</span>
        </Link>

        {/* Pending Articles Notification Bell with Number Badge */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen(!notifOpen);
              setDropdownOpen(false);
            }}
            className="relative p-2 text-slate-600 rounded-lg hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Pending Approvals & Notifications"
          >
            <Bell className={`w-4.5 h-4.5 ${pendingCount > 0 ? "text-red-600" : ""}`} />
            {pendingCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-slate-900 animate-pulse">
                {pendingCount > 99 ? "99+" : pendingCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-red-600" />
                  <span>लंबित स्वीकृति सूचना (Pending Approval)</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-[10px] font-black">
                  {pendingCount} नई
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {pendingArticles.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    <CheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
                    कोई भी नई खबर अप्रूवल के लिए लंबित नहीं है।
                  </div>
                ) : (
                  pendingArticles.map((art) => (
                    <Link
                      key={art._id}
                      href={`${CMS_PATH}/articles/edit/${art._id}`}
                      onClick={() => setNotifOpen(false)}
                      className="block p-3 hover:bg-amber-50/60 dark:hover:bg-slate-800 transition-colors"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                        {art.title}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-1">
                        <span className="font-bold text-red-600">{art.author?.name || "User"}</span>
                        <span>•</span>
                        <span>{art.category?.nameHi || art.category?.name || "News"}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {new Date(art.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <Link
                href={CMS_PATH}
                onClick={() => setNotifOpen(false)}
                className="block py-2.5 text-center text-xs font-bold text-red-600 hover:bg-slate-50 dark:hover:bg-slate-800 border-t border-slate-100 dark:border-slate-800"
              >
                डैशबोर्ड पर अप्रूवल क्यू देखें &rarr;
              </Link>
            </div>
          )}
        </div>

        {/* Dark Mode toggle */}
        <button
          onClick={toggleDark}
          className="p-2 text-slate-600 rounded-lg hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          title="Toggle Dark Mode"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Public site shortcut */}
        <Link
          href="/"
          target="_blank"
          className="p-2 text-slate-600 rounded-lg hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          title="View Public Site"
        >
          <Globe className="w-4 h-4" />
        </Link>

        {/* Direct visible Log Out button */}
        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 dark:bg-red-950/40 dark:hover:bg-red-600 dark:text-red-400 dark:hover:text-white rounded-lg border border-red-200 dark:border-red-900/50 transition-all cursor-pointer shadow-xs"
          title="लॉगआउट करें (Log Out)"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">लॉगआउट</span>
        </button>

        {/* Profile menu dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <img
              src={user?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"}
              alt="Avatar"
              className="w-8 h-8 rounded-full object-cover border border-slate-300 dark:border-slate-700"
            />
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                {user?.name || "Admin"}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">
                {user?.role}
              </p>
            </div>
          </button>

          {dropdownOpen && (
            <div
              className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1.5 z-50"
              onClick={() => setDropdownOpen(false)}
            >
              <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>

              <Link
                href={`${CMS_PATH}/users`}
                className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Shield className="w-4 h-4 text-slate-400" />
                <span>Account & Permissions</span>
              </Link>

              <button
                onClick={logout}
                className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
