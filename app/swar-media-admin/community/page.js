"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  MessageSquare,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  RefreshCw,
  Search,
  Loader2,
  MapPin,
  Heart,
  MessageCircle,
  X,
  Save,
  Clock,
  Image as ImageIcon,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import ConfirmModal from "@/components/admin/ConfirmModal";

const STATUS_BADGES = {
  approved: {
    label: "Approved (स्वीकृत)",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  },
  pending: {
    label: "Pending (लंबित)",
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
  rejected: {
    label: "Removed / Rejected (हटाया गया)",
    cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800",
  },
};

export default function AdminCommunityFeedPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [editingPost, setEditingPost] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadPosts = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await apiFetch("/api/community/admin");
      if (res.success) {
        setPosts(res.posts || []);
      }
    } catch (e) {
      console.error("Failed to load community posts:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleStatusChange = async (postId, newStatus) => {
    setActionLoadingId(postId);
    try {
      const res = await apiFetch(`/api/community/${postId}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.success && res.post) {
        setPosts((prev) => prev.map((p) => (p._id === postId ? res.post : p)));
        showToast(
          newStatus === "approved"
            ? "पोस्ट स्वीकृत (Approved) कर दी गई!"
            : "पोस्ट फीड से हटा (Removed/Rejected) दी गई!"
        );
      }
    } catch (e) {
      alert("स्थिति अपडेट करने में त्रुटि: " + (e.message || "Unknown error"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingPost) return;
    setSavingEdit(true);
    try {
      const res = await apiFetch(`/api/community/${editingPost._id}`, {
        method: "PUT",
        body: JSON.stringify({
          authorName: editingPost.authorName,
          district: editingPost.district,
          roleLabel: editingPost.roleLabel,
          content: editingPost.content,
          image: editingPost.image || null,
          status: editingPost.status,
        }),
      });
      if (res.success && res.post) {
        setPosts((prev) =>
          prev.map((p) => (p._id === editingPost._id ? res.post : p))
        );
        setEditingPost(null);
        showToast("कम्युनिटी पोस्ट सफलतापूर्वक अपडेट हो गई!");
      }
    } catch (e) {
      alert("पोस्ट सेव करने में त्रुटि: " + (e.message || "Unknown error"));
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!confirmModal.id) return;
    setActionLoadingId(confirmModal.id);
    try {
      const res = await apiFetch(`/api/community/${confirmModal.id}`, {
        method: "DELETE",
      });
      if (res.success) {
        setPosts((prev) => prev.filter((p) => p._id !== confirmModal.id));
        setConfirmModal({ isOpen: false, id: null });
        showToast("पोस्ट स्थायी रूप से डिलीट कर दी गई!");
      }
    } catch (e) {
      alert("डिलीट करने में त्रुटि: " + (e.message || "Unknown error"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const counts = useMemo(() => {
    return {
      all: posts.length,
      pending: posts.filter((p) => p.status === "pending").length,
      approved: posts.filter((p) => p.status === "approved").length,
      rejected: posts.filter((p) => p.status === "rejected").length,
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (p.authorName || "").toLowerCase().includes(q) ||
        (p.district || "").toLowerCase().includes(q) ||
        (p.content || "").toLowerCase().includes(q)
      );
    });
  }, [posts, statusFilter, searchTerm]);

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-red-600" />
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              कम्युनिटी फीड नियंत्रण (Community Feed)
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800 border border-amber-300">
              {posts.length}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            पत्रकारों द्वारा कम्युनिटी फीड में डाली गई पोस्ट को Approve, Edit, Remove या Delete करें।
          </p>
        </div>

        <button
          onClick={() => loadPosts(true)}
          disabled={loading || refreshing}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              refreshing ? "animate-spin text-amber-600" : ""
            }`}
          />
          <span>ताज़ा करें (Refresh)</span>
        </button>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { key: "all", label: "सभी (All)", count: counts.all },
            { key: "pending", label: "लंबित (Pending)", count: counts.pending },
            { key: "approved", label: "स्वीकृत (Approved)", count: counts.approved },
            { key: "rejected", label: "हटाए गए (Removed)", count: counts.rejected },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                statusFilter === tab.key
                  ? "bg-red-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  statusFilter === tab.key
                    ? "bg-white/20 text-white"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="नाम, ज़िला या टेक्स्ट से खोजें..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
          />
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Loader2 className="w-6 h-6 animate-spin text-red-600" />
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            कोई कम्युनिटी पोस्ट नहीं मिली।
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const badge = STATUS_BADGES[post.status] || STATUS_BADGES.pending;
            const isBusy = actionLoadingId === post._id;
            return (
              <div
                key={post._id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-3"
              >
                {/* Top row: Author + Status + Actions */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-black flex items-center justify-center text-sm shrink-0 border border-red-200 dark:border-red-900">
                      {(post.authorName || "प")[0]}
                    </div>
                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-black text-sm text-slate-900 dark:text-white">
                          {post.authorName || "नागरिक पत्रकार"}
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {post.roleLabel || "नागरिक पत्रकार"}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-red-500" />
                          {post.district || "भारत"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {post.createdAt
                            ? new Date(post.createdAt).toLocaleString("hi-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : ""}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Moderation Action Buttons */}
                  <div className="flex items-center flex-wrap gap-2">
                    {post.status !== "approved" && (
                      <button
                        onClick={() => handleStatusChange(post._id, "approved")}
                        disabled={isBusy}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}

                    {post.status !== "rejected" && (
                      <button
                        onClick={() => handleStatusChange(post._id, "rejected")}
                        disabled={isBusy}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}

                    <button
                      onClick={() => setEditingPost({ ...post })}
                      disabled={isBusy}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() =>
                        setConfirmModal({ isOpen: true, id: post._id })
                      }
                      disabled={isBusy}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {/* Content */}
                <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  {post.content}
                </p>

                {post.image && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 max-w-md">
                    <img
                      src={post.image}
                      alt="Post attachment"
                      className="w-full max-h-60 object-cover"
                    />
                  </div>
                )}

                {/* Engagement stats */}
                <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                  <span className="flex items-center gap-1 font-semibold">
                    <Heart className="w-3.5 h-3.5 text-red-500" />
                    {post.likesCount || 0} पसंद
                  </span>
                  <span className="flex items-center gap-1 font-semibold">
                    <MessageCircle className="w-3.5 h-3.5 text-blue-500" />
                    {(post.comments || []).length} टिप्पणी
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-red-600" />
                कम्युनिटी पोस्ट संपादित करें (Edit Post)
              </h2>
              <button
                onClick={() => setEditingPost(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    लेखक का नाम (Author Name)
                  </label>
                  <input
                    type="text"
                    required
                    value={editingPost.authorName || ""}
                    onChange={(e) =>
                      setEditingPost({
                        ...editingPost,
                        authorName: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ज़िला / स्थान (District)
                  </label>
                  <input
                    type="text"
                    value={editingPost.district || ""}
                    onChange={(e) =>
                      setEditingPost({
                        ...editingPost,
                        district: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    पद / भूमिका (Role Label)
                  </label>
                  <input
                    type="text"
                    value={editingPost.roleLabel || ""}
                    onChange={(e) =>
                      setEditingPost({
                        ...editingPost,
                        roleLabel: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    स्थिति (Status)
                  </label>
                  <select
                    value={editingPost.status || "approved"}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, status: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="approved">Approved (स्वीकृत)</option>
                    <option value="pending">Pending (लंबित)</option>
                    <option value="rejected">Removed / Rejected (हटाया गया)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  पोस्ट विवरण (Content)
                </label>
                <textarea
                  rows={4}
                  required
                  value={editingPost.content || ""}
                  onChange={(e) =>
                    setEditingPost({ ...editingPost, content: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5" />
                  फोटो URL (Optional Image URL)
                </label>
                <input
                  type="text"
                  value={editingPost.image || ""}
                  onChange={(e) =>
                    setEditingPost({ ...editingPost, image: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>बदलाव सेव करें</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, id: null })}
        onConfirm={confirmDelete}
        title="पोस्ट डिलीट करें?"
        message="क्या आप वाकई इस कम्युनिटी पोस्ट को स्थायी रूप से डिलीट करना चाहते हैं? यह वापस नहीं आएगी।"
        confirmText="हाँ, डिलीट करें"
      />
    </div>
  );
}
