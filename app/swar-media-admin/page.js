"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Eye,
  Calendar,
  Clock,
  MessageSquare,
  Users,
  TrendingUp,
  ArrowUpRight,
  PlusCircle,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { apiFetch } from "@/lib/api";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const fetchStats = async () => {
    setLoading(true);
    setFetchError("");
    try {
      const res = await apiFetch("/api/dashboard/stats", { timeout: 15000 });
      if (res && res.success) {
        setData(res);
      } else {
        setFetchError(res?.message || "डैशबोर्ड डेटा लोड नहीं हो सका।");
      }
    } catch (err) {
      console.error("Failed to load dashboard stats", err);
      setFetchError(err?.message || "डैशबोर्ड डेटा लोड करने में समस्या आई।");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleModerateComment = async (commentId, status) => {
    try {
      await apiFetch(`/api/comments/${commentId}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      fetchStats();
    } catch (e) {
      alert("Error updating comment");
    }
  };

  const handleArticleApproval = async (articleId, newStatus) => {
    try {
      await apiFetch(`/api/articles/${articleId}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus }),
      });
      fetchStats();
    } catch (e) {
      alert("Error updating article status: " + e.message);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Gathering newsroom metrics...</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const chartData = data?.chartData || [];
  const pendingArticles = data?.pendingArticles || [];
  const topArticles = data?.topArticles || [];
  const recentComments = data?.recentComments || [];

  return (
    <div className="space-y-6">
      {/* Top Banner with Royal Navy & Gold Theme */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-gradient-to-r from-[#070e1e] via-[#0f1d3b] to-[#070e1e] border-2 border-amber-400/70 rounded-3xl text-white shadow-xl">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/50 text-[11px] font-black uppercase tracking-wider mb-2">
            Newsroom Desk
          </span>
          <h1 className="text-2xl font-black tracking-tight">Swar Media Editorial Command</h1>
          <p className="text-sm text-amber-100/90 mt-1 max-w-xl">
            Real-time multi-channel overview across national, state, and digital publication feeds.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/swar-media-admin/articles/new"
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 text-slate-950 font-black text-xs rounded-xl transition-all shadow-md"
          >
            <PlusCircle className="w-4 h-4 text-slate-950" />
            <span>Create Article</span>
          </Link>
          <Link
            href="/swar-media-admin/live-blogs"
            className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition-colors shadow-md"
          >
            <span>Live Coverage</span>
          </Link>
        </div>
      </div>

      {fetchError && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-red-700 dark:text-red-300">{fetchError}</span>
          <button
            type="button"
            onClick={fetchStats}
            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            पुनः प्रयास करें (Retry)
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Stories</span>
            <FileText className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{stats.totalArticles || 0}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Live in archive</p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Views</span>
            <Eye className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">
            {(stats.totalViews || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-blue-600 font-medium mt-1">Readership impressions</p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Today's Posts</span>
            <Calendar className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{stats.todayArticles || 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">Published today</p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Approval</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{stats.pendingArticlesCount || 0}</p>
          <p className="text-[11px] text-amber-600 font-medium mt-1">
            {stats.draftArticles || 0} drafts • User submissions
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Comments</span>
            <MessageSquare className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{stats.totalComments || 0}</p>
          <p className="text-[11px] text-purple-600 font-medium mt-1">
            {stats.pendingComments || 0} awaiting review
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Subscribers</span>
            <Users className="w-4 h-4 text-cyan-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{stats.totalSubscribers || 0}</p>
          <p className="text-[11px] text-cyan-600 font-medium mt-1">Email bulletin list</p>
        </div>
      </div>

      {/* Pending User Articles Approval Queue */}
      {pendingArticles.length > 0 && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-400/70 dark:border-amber-700 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-600 text-white text-xs font-black shadow-sm">
                {stats.pendingArticlesCount || pendingArticles.length}
              </span>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  समीक्षा व स्वीकृति के लिए लंबित खबरें (Pending User Articles for Approval)
                </h2>
                <p className="text-xs text-slate-500">
                  सबसे पहले भेजी गई खबर सबसे ऊपर दिखेगी और हाल ही की खबरें नीचे — यहाँ से सीधे अप्रूव (Publish) या एडिट करें
                </p>
              </div>
            </div>
            <Link
              href="/swar-media-admin/articles"
              className="text-xs font-bold text-red-600 hover:underline self-start sm:self-auto"
            >
              सभी आर्टिकल्स देखें &rarr;
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendingArticles.map((art) => (
              <div
                key={art._id}
                className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {art.featuredImage?.url && (
                    <img
                      src={art.featuredImage.url}
                      alt=""
                      className="w-16 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <Link
                      href={`/swar-media-admin/articles/edit/${art._id}`}
                      className="text-sm font-bold text-slate-900 dark:text-white hover:text-red-600 line-clamp-1"
                    >
                      {art.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {art.author?.name || "Reporter"}
                      </span>
                      <span>•</span>
                      <span>{art.category?.nameHi || art.category?.name || "News"}</span>
                      {art.location && (
                        <>
                          <span>•</span>
                          <span>📍 {art.location}</span>
                        </>
                      )}
                      <span>•</span>
                      <span>{new Date(art.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => handleArticleApproval(art._id, "published")}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>अप्रूव व पब्लिश</span>
                  </button>
                  <Link
                    href={`/swar-media-admin/articles/edit/${art._id}`}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
                  >
                    रिव्यू / एडिट
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleArticleApproval(art._id, "draft")}
                    className="px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/50 text-red-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    title="ड्राफ्ट में भेजें"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>रोकें</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chart Section */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Publication & View Velocity</h2>
            <p className="text-xs text-slate-500">Weekly traffic and story velocity trends</p>
          </div>
          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
            <TrendingUp className="w-4 h-4" />
            <span>Active growth</span>
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area type="monotone" dataKey="views" stroke="#dc2626" strokeWidth={3} fillOpacity={1} fill="url(#colorViews)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Column Grid: Top Stories & Recent Comments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Read Stories */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Top Read Articles</h2>
            <Link href="/swar-media-admin/articles" className="text-xs font-semibold text-red-600 hover:underline">
              View All
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topArticles.map((art, idx) => (
              <div key={art._id} className="py-3 flex items-start justify-between gap-3 group">
                <div className="flex items-start gap-3">
                  <span className="text-sm font-black text-slate-300 w-5">{idx + 1}</span>
                  <div>
                    <Link
                      href={`/swar-media-admin/articles/edit/${art._id}`}
                      className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-red-600 line-clamp-1 transition-colors"
                    >
                      {art.title}
                    </Link>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold text-red-600 bg-red-50 dark:bg-red-950/40 px-1.5 py-0.5 rounded">
                        {art.category?.name || "General"}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {art.language}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {art.viewCount.toLocaleString()}
                  </span>
                  <span className="block text-[10px] text-slate-400">views</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Comments */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Reader Comments</h2>
            <Link href="/swar-media-admin/comments" className="text-xs font-semibold text-red-600 hover:underline">
              Manage
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentComments.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400 italic">No comments yet.</p>
            ) : (
              recentComments.map((com) => (
                <div key={com._id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{com.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold capitalize ${
                        com.status === "approved"
                          ? "bg-emerald-100 text-emerald-700"
                          : com.status === "pending"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {com.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 italic">
                    "{com.content}"
                  </p>
                  {com.status === "pending" && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => handleModerateComment(com._id, "approved")}
                        className="text-[11px] text-emerald-600 hover:underline font-semibold flex items-center gap-1"
                      >
                        <CheckCircle className="w-3 h-3" /> Approve
                      </button>
                      <button
                        onClick={() => handleModerateComment(com._id, "rejected")}
                        className="text-[11px] text-red-600 hover:underline font-semibold flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
