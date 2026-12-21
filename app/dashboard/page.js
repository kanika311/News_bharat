"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { compressImageToFile, uploadVideoFile } from "@/lib/clientMedia";
import {
  User,
  Camera,
  MapPin,
  FileText,
  CheckCircle2,
  Award,
  Send,
  Image,
  Video,
  ThumbsUp,
  MessageSquare,
  Share2,
  Newspaper,
  LogOut,
  Edit3,
  Clock,
  Sparkles,
  AlertCircle,
  Loader2,
  ChevronRight,
  ExternalLink,
  PlusCircle,
  Check,
  TrendingUp,
  Bookmark,
  ShieldCheck,
  Search,
  Upload,
  X,
  Eye,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { INDIAN_STATES, getCitiesForState, buildLocationDisplay } from "@/lib/locations";
import { useLang } from "@/lib/langContext";
import { useAuth } from "@/lib/authContext";
import { getRoleBadgeColorClasses } from "@/lib/roleLabels";
import RichTextEditor from "@/components/admin/RichTextEditor";

export default function CitizenJournalistDashboard() {
  const router = useRouter();
  const { lang, t } = useLang();
  const { refreshUser, logout } = useAuth();

  // Authentication & User State
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("feed"); // 'feed' | 'submit' | 'reports' | 'drafts' | 'profile'
  const [reportsSearch, setReportsSearch] = useState("");

  // Submissions & Feed State
  const [categories, setCategories] = useState([]);
  const [myArticles, setMyArticles] = useState([]);
  const [communityPosts, setCommunityPosts] = useState([]);
  const [communityLoading, setCommunityLoading] = useState(true);
  const [quickPostMsg, setQuickPostMsg] = useState("");

  // Quick Post State (in Community Feed)
  const [quickPostText, setQuickPostText] = useState("");
  const [quickPostImage, setQuickPostImage] = useState("");
  const [quickPostLoading, setQuickPostLoading] = useState(false);
  const [showImagePrompt, setShowImagePrompt] = useState(false);
  const [uploadingQuickPhoto, setUploadingQuickPhoto] = useState(false);
  const quickPhotoInputRef = useRef(null);

  // New News Submission Form State (Editorial CMS)
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("");
  const [country, setCountry] = useState("भारत (India)");
  const [stateName, setStateName] = useState("");
  const [district, setDistrict] = useState("");
  const [customCityMode, setCustomCityMode] = useState(false);
  const [pincode, setPincode] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [additionalImages, setAdditionalImages] = useState([]);
  const [additionalVideos, setAdditionalVideos] = useState([]);
  const [videoLinkInput, setVideoLinkInput] = useState("");
  const [showVideoInput, setShowVideoInput] = useState(false);
  const [uploadingReportVideo, setUploadingReportVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [videoUploadError, setVideoUploadError] = useState("");
  const [uploadingArticleImage, setUploadingArticleImage] = useState(false);
  const [showManualUrl, setShowManualUrl] = useState(false);
  const articleImageInputRef = useRef(null);
  const articleVideoInputRef = useRef(null);
  const inlineImageInputRef = useRef(null);
  const contentTextareaRef = useRef(null);
  const [insertingInlinePhoto, setInsertingInlinePhoto] = useState(false);

  const [sourceInfo, setSourceInfo] = useState("");
  const [submittingArticle, setSubmittingArticle] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [articleSuccessMsg, setArticleSuccessMsg] = useState("");
  const [articleErrorMsg, setArticleErrorMsg] = useState("");
  const [editingArticleId, setEditingArticleId] = useState(null);
  const [previewingSubmittedArt, setPreviewingSubmittedArt] = useState(null);
  const [loadingSubmittedActionId, setLoadingSubmittedActionId] = useState(null);
  const [reportsPage, setReportsPage] = useState(1);
  const REPORTS_PER_PAGE = 15;

  // Comment input per post
  const [openCommentsPostId, setOpenCommentsPostId] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});

  // Profile Edit State
  const [profileName, setProfileName] = useState("");
  const [profileDistrict, setProfileDistrict] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileBio, setProfileBio] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileUpdating, setProfileUpdating] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const avatarInputRef = useRef(null);

  // Toast / Share notification
  const [shareToast, setShareToast] = useState(false);

  // Center column scroll ref & wheel forwarder for sticky sidebars
  const centerRef = useRef(null);
  const handleSidebarWheel = (e) => {
    if (centerRef.current) {
      centerRef.current.scrollTop += e.deltaY;
    }
  };

  // Load User & Data (parallelized + cached for fast startup)
  useEffect(() => {
    try {
      const cachedCats = localStorage.getItem("swar_categories_cache");
      if (cachedCats) {
        const parsedCats = JSON.parse(cachedCats);
        if (Array.isArray(parsedCats) && parsedCats.length > 0) {
          setCategories(parsedCats);
          setCategory((prev) => prev || parsedCats[0]._id);
        }
      }
    } catch (e) {}

    async function initDashboard() {
      try {
        const [authRes, catsRes] = await Promise.all([
          apiFetch("/api/auth/me"),
          apiFetch("/api/categories").catch(() => ({})),
        ]);

        if (authRes?.success && authRes.user) {
          setUser(authRes.user);
          setProfileName(authRes.user.name || "");
          setProfileDistrict(authRes.user.district || "");
          setProfilePhone(authRes.user.phone || "");
          setProfileBio(authRes.user.bio || "");
          setProfileAvatar(authRes.user.avatar || "");

          // Fetch user's submitted articles & community feed in background without blocking dashboard render
          loadMyArticles(authRes.user._id);
          loadCommunityPosts(authRes.user._id);
        } else {
          router.push("/login?redirect=/dashboard");
          return;
        }

        if (catsRes?.success && catsRes.categories) {
          setCategories(catsRes.categories);
          try {
            localStorage.setItem("swar_categories_cache", JSON.stringify(catsRes.categories));
          } catch (e) {}
          if (catsRes.categories.length > 0) {
            setCategory((prev) => prev || catsRes.categories[0]._id);
          }
        }
      } catch (err) {
        console.error("Dashboard init error:", err);
        router.push("/login?redirect=/dashboard");
      } finally {
        setLoading(false);
      }
    }

    initDashboard();
  }, [router]);

  const handlePreviewSubmittedArticle = async (art) => {
    setLoadingSubmittedActionId(art._id);
    try {
      const res = await apiFetch(`/api/articles/${art._id}`);
      setPreviewingSubmittedArt(res?.article || art);
    } catch {
      setPreviewingSubmittedArt(art);
    } finally {
      setLoadingSubmittedActionId(null);
    }
  };

  const handleEditSubmittedArticle = async (art) => {
    setLoadingSubmittedActionId(art._id);
    try {
      const res = await apiFetch(`/api/articles/${art._id}`);
      const full = res?.article || art;
      setEditingArticleId(full._id);
      setTitle(full.title || "");
      setSubtitle(full.subtitle || "");
      setContent(full.content || "");
      setCategory(full.category?._id || full.category || categories[0]?._id || "");
      setStateName(full.locationDetails?.state || "");
      setDistrict(full.locationDetails?.city || "");
      setPincode(full.locationDetails?.pincode || "");
      setImageUrl(full.featuredImage?.url || "");
      setAdditionalImages(Array.isArray(full.galleryImages) ? full.galleryImages : []);
      setAdditionalVideos(Array.isArray(full.galleryVideos) ? full.galleryVideos : []);
      setSourceInfo(full.featuredImage?.caption || "");
      setArticleErrorMsg("");
      setActiveTab("submit");
      centerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      alert("खबर लोड करने में त्रुटि: " + (err?.message || "Error"));
    } finally {
      setLoadingSubmittedActionId(null);
    }
  };

  const handleDeleteSubmittedArticle = async (art) => {
    if (!confirm(`क्या आप वाकई "${art.title}" को हटाना चाहते हैं?`)) return;
    setLoadingSubmittedActionId(art._id);
    try {
      const res = await apiFetch(`/api/articles/${art._id}`, { method: "DELETE" });
      if (res.success) {
        setMyArticles((prev) => prev.filter((item) => item._id !== art._id));
      } else {
        alert(res.message || "खबर हटाने में समस्या आई।");
      }
    } catch (err) {
      alert("खबर हटाने में त्रुटि: " + (err?.message || "Error"));
    } finally {
      setLoadingSubmittedActionId(null);
    }
  };

  const loadMyArticles = async (userId) => {
    try {
      const res = await apiFetch(`/api/articles?author=${userId}&limit=all&summary=1`);
      if (res.success && res.articles) {
        setMyArticles(res.articles);
      }
    } catch (e) {
      console.error("Failed to load user articles", e);
    }
  };

  const mapCommunityPost = (p, currentUserId) => ({
    id: p._id,
    _id: p._id,
    author: p.authorName || "नागरिक पत्रकार",
    district: p.district || "भारत",
    role: p.roleLabel || "नागरिक पत्रकार",
    date: p.createdAt
      ? new Date(p.createdAt).toLocaleDateString("hi-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "",
    content: p.content || "",
    image: p.image || null,
    status: p.status || "approved",
    likes: p.likesCount ?? 0,
    userLiked: Boolean(
      currentUserId &&
        Array.isArray(p.likedBy) &&
        p.likedBy.some((uid) => String(uid) === String(currentUserId))
    ),
    comments: Array.isArray(p.comments)
      ? p.comments.map((c) => ({
          id: c._id || c.id || Date.now(),
          name: c.name || "नागरिक पत्रकार",
          text: c.text || "",
          time: c.timeLabel || "अभी",
        }))
      : [],
  });

  const loadCommunityPosts = async (currentUserId) => {
    setCommunityLoading(true);
    try {
      const res = await apiFetch("/api/community");
      if (res?.success && Array.isArray(res.posts)) {
        setCommunityPosts(res.posts.map((p) => mapCommunityPost(p, currentUserId)));
      }
    } catch (e) {
      console.error("Failed to load community posts:", e);
    } finally {
      setCommunityLoading(false);
    }
  };

  // Quick Post Submission (Community Feed)
  const handleQuickPost = async (e) => {
    e.preventDefault();
    if (!quickPostText.trim()) return;

    setQuickPostLoading(true);
    setQuickPostMsg("");
    try {
      const res = await apiFetch("/api/community", {
        method: "POST",
        body: JSON.stringify({
          content: quickPostText.trim(),
          image: quickPostImage.trim() || null,
          district: user?.district || district || "भारत",
        }),
      });
      if (res?.success && res.post) {
        const mapped = mapCommunityPost(res.post, user?._id);
        setCommunityPosts((prev) => [mapped, ...prev]);
        setQuickPostText("");
        setQuickPostImage("");
        setShowImagePrompt(false);
        setQuickPostMsg(
          res.message ||
            (res.post.status === "pending"
              ? "आपकी पोस्ट सबमिट हो गई है और एडमिन की स्वीकृति के बाद लाइव होगी।"
              : "आपकी पोस्ट कम्युनिटी फीड में साझा हो गई!")
        );
        setTimeout(() => setQuickPostMsg(""), 4000);
      }
    } catch (err) {
      setQuickPostMsg(err?.message || "पोस्ट सबमिट करने में त्रुटि हुई।");
      setTimeout(() => setQuickPostMsg(""), 4000);
    } finally {
      setQuickPostLoading(false);
    }
  };

  const handleQuickPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQuickPhoto(true);
    try {
      const url = await uploadMediaFile(file);
      if (url) {
        setQuickPostImage(url);
      } else {
        setQuickPostMsg("फोटो अपलोड करने में त्रुटि हुई।");
        setTimeout(() => setQuickPostMsg(""), 3500);
      }
    } catch (err) {
      setQuickPostMsg("फोटो अपलोड विफल रहा।");
      setTimeout(() => setQuickPostMsg(""), 3500);
    } finally {
      setUploadingQuickPhoto(false);
      e.target.value = "";
    }
  };

  // Social: Like Post
  const handleLikePost = async (postId) => {
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id === postId) {
          return {
            ...p,
            likes: p.userLiked ? Math.max(0, p.likes - 1) : p.likes + 1,
            userLiked: !p.userLiked,
          };
        }
        return p;
      })
    );
    try {
      const res = await apiFetch(`/api/community/${postId}/like`, {
        method: "POST",
      });
      if (res?.success) {
        setCommunityPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, likes: res.likesCount ?? p.likes, userLiked: !!res.userLiked }
              : p
          )
        );
      }
    } catch (err) {
      console.error("Like failed:", err);
    }
  };

  // Social: Add Comment
  const handleAddComment = async (postId) => {
    const text = (commentInputs[postId] || "").trim();
    if (!text) return;

    setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
    try {
      const res = await apiFetch(`/api/community/${postId}/comment`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      if (res?.success && Array.isArray(res.comments)) {
        setCommunityPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  comments: res.comments.map((c) => ({
                    id: c._id || c.id || Date.now(),
                    name: c.name || "नागरिक पत्रकार",
                    text: c.text || "",
                    time: c.timeLabel || "अभी",
                  })),
                }
              : p
          )
        );
      }
    } catch (err) {
      console.error("Comment failed:", err);
    }
  };

  // Social: Share Post / News
  const handleShare = (titleText, url) => {
    const shareUrl = url || window.location.href;
    if (navigator.share) {
      navigator.share({
        title: titleText || "Swar Media Citizen Journalism",
        url: shareUrl,
      });
    } else {
      navigator.clipboard.writeText(shareUrl);
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2500);
    }
  };

  // Auto-restore & auto-save local draft for citizen journalist report form
  useEffect(() => {
    if (editingArticleId || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem("swar_user_article_draft");
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && (d.title || d.content)) {
        if (d.title) setTitle(d.title);
        if (d.content) setContent(d.content);
        if (d.category) setCategory(d.category);
        if (d.stateName) setStateName(d.stateName);
        if (d.district) setDistrict(d.district);
        if (d.pincode) setPincode(d.pincode);
        if (d.imageUrl) setImageUrl(d.imageUrl);
        if (d.sourceInfo) setSourceInfo(d.sourceInfo);
      }
    } catch {}
  }, [editingArticleId]);

  useEffect(() => {
    if (editingArticleId || typeof window === "undefined") return;
    if (!title.trim() && !content.trim()) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          "swar_user_article_draft",
          JSON.stringify({
            title,
            content,
            category,
            stateName,
            district,
            pincode,
            imageUrl,
            sourceInfo,
          })
        );
      } catch {}
    }, 800);
    return () => clearTimeout(timer);
  }, [editingArticleId, title, content, category, stateName, district, pincode, imageUrl, sourceInfo]);

  // Editorial CMS News Submission (Save as Draft or Submit for Approval)
  const handleSubmitNewsReport = async (e, targetStatus = "pending", contentOverride = null) => {
    e?.preventDefault?.();
    setArticleSuccessMsg("");
    setArticleErrorMsg("");

    const activeContent = (contentOverride !== null ? contentOverride : content).trim();
    const isDraft = targetStatus === "draft";
    if (!isDraft && (!title.trim() || !activeContent || !category)) {
      setArticleErrorMsg("कृपया समाचार शीर्षक, विस्तृत विवरण एवं श्रेणी अवश्य भरें।");
      return;
    }

    setSubmittingArticle(true);
    try {
      const payload = {
        title: title.trim() || (isDraft ? "बिना शीर्षक ड्राफ्ट" : ""),
        subtitle: subtitle.trim(),
        content: activeContent,
        ...(category ? { category } : {}),
        location: buildLocationDisplay({ city: district, state: stateName, country }),
        locationDetails: {
          country: (country || "India").trim(),
          state: stateName.trim(),
          city: district.trim(),
          pincode: pincode.trim(),
        },
        language: "hi",
        featuredImage: {
          url:
            imageUrl.trim() ||
            (additionalImages[0]?.url || "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80"),
          caption: sourceInfo.trim() || "ग्राउंड रिपोर्टर द्वारा प्रदत्त",
          alt: title.trim(),
        },
        galleryImages: additionalImages.map((img) =>
          typeof img === "string"
            ? { url: img, caption: "", alt: "" }
            : { url: img.url, caption: img.caption || "", alt: "" }
        ),
        galleryVideos: additionalVideos.map((vid) =>
          typeof vid === "string"
            ? { url: vid, title: "Reporter Video", caption: "" }
            : { url: vid.url, title: vid.title || "Reporter Video", caption: vid.caption || "" }
        ),
        status: targetStatus === "draft" ? "draft" : "pending", // Draft or editorial review
      };

      const endpoint = editingArticleId ? `/api/articles/${editingArticleId}` : "/api/articles";
      const method = editingArticleId ? "PUT" : "POST";
      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      if (res.success) {
        try {
          localStorage.removeItem("swar_user_article_draft");
        } catch {}
        setArticleSuccessMsg(
          targetStatus === "draft"
            ? "आपकी खबर ड्राफ्ट के रूप में सेव हो गई है! आप 'ड्राफ्ट खबरें' से इसे कभी भी एडिट या सबमिट कर सकते हैं।"
            : editingArticleId
            ? "आपकी खबर सफलतापूर्वक अपडेट हो गई है!"
            : "आपकी खबर सफलतापूर्वक दर्ज हो गई है! संपादकीय टीम द्वारा समीक्षा के बाद यह मुख्य पोर्टल पर प्रकाशित की जाएगी।"
        );
        setEditingArticleId(null);
        setTitle("");
        setSubtitle("");
        setContent("");
        setImageUrl("");
        setAdditionalImages([]);
        setAdditionalVideos([]);
        setSourceInfo("");
        setStateName("");
        setDistrict("");
        setPincode("");

        // Refresh user's article list
        if (user?._id) {
          loadMyArticles(user._id);
        }
      } else {
        setArticleErrorMsg(res.message || "खबर सबमिट करने में समस्या आई। पुनः प्रयास करें।");
      }
    } catch (err) {
      setArticleErrorMsg(err.message || "सर्वर से कनेक्ट नहीं हो सका।");
    } finally {
      setSubmittingArticle(false);
    }
  };

  // Client-side image compression before upload (handles any MB size safely under Vercel 4.5MB limit)
  const compressImageForUpload = (file) => compressImageToFile(file);

  // Helper to upload media file (supports direct Cloudinary for videos & fast compressed image uploads)
  const uploadMediaFile = async (rawFile, onProgress) => {
    const isVideo =
      rawFile.type?.startsWith("video/") || /\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(rawFile.name || "");
    if (isVideo) {
      return uploadVideoFile(rawFile, apiFetch, onProgress);
    }
    const file = await compressImageForUpload(rawFile);

    // 2. Fast single-field image upload to /api/media/upload
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch("/api/media/upload", {
        method: "POST",
        body: formData,
        timeout: 45000,
      });
      if (res.success && res.url) {
        return res.url;
      }
    } catch (e) {
      console.warn("Server upload endpoint fallback:", e);
    }

    // 3. Client-side image fallback (ONLY for images, never videos)
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxDim = 800;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/webp", 0.85));
        };
        img.onerror = () => resolve(loadEvt.target.result);
        img.src = loadEvt.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Handle inserting photo inline between text in story content
  const handleInlinePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setInsertingInlinePhoto(true);
    try {
      const url = await uploadMediaFile(file);
      if (url) {
        const textarea = contentTextareaRef.current;
        const imgTag = `\n\n<figure class="my-4 text-center"><img src="${url}" alt="News Photo" class="rounded-2xl max-w-full mx-auto shadow-md" /></figure>\n\n`;
        if (textarea) {
          const start = textarea.selectionStart ?? content.length;
          const end = textarea.selectionEnd ?? content.length;
          const newContent = content.substring(0, start) + imgTag + content.substring(end);
          setContent(newContent);
        } else {
          setContent(content + imgTag);
        }
      }
    } catch (err) {
      alert("फोटो अपलोड नहीं हो सकी: " + err.message);
    } finally {
      setInsertingInlinePhoto(false);
      if (inlineImageInputRef.current) inlineImageInputRef.current.value = "";
    }
  };

  // Handle News Article Image Upload (Supports Multiple Photos)
  const handleArticleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingArticleImage(true);
    setArticleErrorMsg("");
    try {
      const uploadedUrls = await Promise.all(files.map((file) => uploadMediaFile(file)));
      const urls = uploadedUrls.filter(Boolean);

      if (urls.length > 0) {
        const newImgs = urls.map((u) => ({ url: u, caption: "" }));
        setAdditionalImages((prev) => [...prev, ...newImgs]);
      }
    } catch (err) {
      setArticleErrorMsg("फोटो अपलोड करने में त्रुटि आई: " + err.message);
    } finally {
      setUploadingArticleImage(false);
      if (articleImageInputRef.current) articleImageInputRef.current.value = "";
    }
  };

  // Handle News Article Video Upload
  const handleArticleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReportVideo(true);
    setVideoUploadProgress(5);
    setVideoUploadError("");
    setArticleErrorMsg("");
    try {
      const url = await uploadMediaFile(file, (pct) => setVideoUploadProgress(pct));
      if (url) {
        setAdditionalVideos((prev) => [
          ...prev,
          { url, title: file.name || "ग्राउंड वीडियो", caption: "रिपोर्टर वीडियो कवरेज" },
        ]);
      }
    } catch (err) {
      const msg = "वीडियो अपलोड करने में त्रुटि आई: " + (err?.message || "अज्ञात त्रुटि");
      setVideoUploadError(msg);
      setArticleErrorMsg(msg);
    } finally {
      setUploadingReportVideo(false);
      setVideoUploadProgress(0);
      if (articleVideoInputRef.current) articleVideoInputRef.current.value = "";
    }
  };

  const handleAddVideoLink = (e) => {
    e.preventDefault();
    if (!videoLinkInput.trim()) return;
    setAdditionalVideos((prev) => [
      ...prev,
      { url: videoLinkInput.trim(), title: "वीडियो रिपोर्ट", caption: "" },
    ]);
    setVideoLinkInput("");
    setShowVideoInput(false);
  };

  // Handle Profile Avatar Upload
  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setProfileMsg("");
    try {
      const url = await uploadMediaFile(file);
      setProfileAvatar(url);

      // Auto-save to profile
      const res = await apiFetch("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: profileName,
          district: profileDistrict,
          phone: profilePhone,
          bio: profileBio,
          avatar: url,
        }),
      });

      if (res.success && res.user) {
        setUser(res.user);
        if (refreshUser) refreshUser();
        setProfileMsg("प्रोफ़ाइल फोटो सफलतापूर्वक अपलोड व सहेज दी गई!");
        setTimeout(() => setProfileMsg(""), 3500);
      }
    } catch (err) {
      setProfileMsg("फोटो अपलोड करने में समस्या आई: " + err.message);
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  // Profile Save
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileUpdating(true);
    setProfileMsg("");
    try {
      const res = await apiFetch("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: profileName,
          district: profileDistrict,
          phone: profilePhone,
          bio: profileBio,
          avatar: profileAvatar,
        }),
      });

      if (res.success && res.user) {
        setUser(res.user);
        if (refreshUser) refreshUser();
        setProfileMsg("प्रोफ़ाइल विवरण सफलतापूर्वक सहेज दिया गया!");
        setTimeout(() => setProfileMsg(""), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProfileUpdating(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      setUser(null);
      await logout("/login");
    } catch (e) {
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Profile & Menu Skeleton */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-36 bg-slate-100 dark:bg-slate-800 rounded" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-2xl" />
                <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-2xl" />
              </div>
            </div>
            <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 animate-pulse">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Center Main Workspace Skeleton */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 animate-pulse">
              <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              <div className="h-11 w-full bg-slate-100 dark:bg-slate-800 rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-11 bg-slate-100 dark:bg-slate-800 rounded-xl" />
                <div className="h-11 bg-slate-100 dark:bg-slate-800 rounded-xl" />
              </div>
              <div className="h-36 w-full bg-slate-100 dark:bg-slate-800 rounded-2xl" />
              <div className="h-24 w-full bg-slate-100 dark:bg-slate-800 rounded-2xl" />
            </div>
          </div>

          {/* Right Sidebar Skeleton */}
          <div className="hidden lg:block lg:col-span-3 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 animate-pulse">
              <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-44 w-full bg-slate-200 dark:bg-slate-800 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Calculated Stats
  const totalReportsCount = myArticles.length;
  const approvedReportsCount = myArticles.filter((a) => a.status === "published").length;
  const userScore = approvedReportsCount * 10 + 10;

  return (
    <div className="bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors w-full">
      {/* Share Toast Notification */}
      {shareToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>लिंक कॉपी हो गया! आप इसे शेयर कर सकते हैं।</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* MAIN 3-PANEL LAYOUT CONTAINER (LEFT & RIGHT STICKY, CENTER SCROLLS) */}
      {/* ============================================================== */}
      <div className="w-full max-w-full px-2.5 sm:px-4 lg:px-6 xl:px-8 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start w-full">
          {/* ========================================================== */}
          {/* PANEL 1: LEFT SIDEBAR (STICKY ON DESKTOP)                  */}
          {/* ========================================================== */}
          <aside className="lg:col-span-3 lg:sticky lg:top-[105px] lg:self-start lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto no-scrollbar space-y-4 min-w-0 w-full shrink-0">
            {/* User Profile Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                {/* Avatar with Camera Icon */}
                <div className="relative shrink-0">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 via-red-500 to-blue-700 text-white flex items-center justify-center font-black text-xl shadow-md border border-white/20 overflow-hidden">
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user?.name || "User"} className="w-full h-full object-cover" />
                    ) : (
                      <span>{user?.name ? user.name.charAt(0).toUpperCase() : "K"}</span>
                    )}
                  </div>
                  <button
                    onClick={() => setActiveTab("profile")}
                    title="Change Avatar"
                    className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-blue-900 text-white flex items-center justify-center shadow hover:scale-110 transition-transform cursor-pointer"
                  >
                    <Camera className="w-3 h-3 text-red-300" />
                  </button>
                </div>

                {/* Name & Badge */}
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {user?.name || "khushi"}
                  </h2>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {user?.email || "aggarwalkanika676@gmail.com"}
                  </p>
                  <div className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full border text-[10px] font-black max-w-full ${getRoleBadgeColorClasses(user)}`}>
                    <span>🎖️</span>
                    <span className="truncate">
                      {user?.roleInfo
                        ? (lang === "hi" ? user.roleInfo.nameHi || user.roleInfo.name : user.roleInfo.name || user.roleInfo.nameHi)
                        : user?.role === "superadmin"
                        ? (lang === "hi" ? "सुपर एडमिन" : "Super Admin")
                        : user?.role === "admin"
                        ? (lang === "hi" ? "एडमिन" : "Admin")
                        : user?.role === "editor"
                        ? (lang === "hi" ? "संपादक" : "Editor")
                        : user?.role === "reporter"
                        ? (lang === "hi" ? "रिपोर्टर / कंट्रीब्यूटर" : "Reporter / Contributor")
                        : user?.role && user.role !== "reader"
                        ? user.role.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
                        : (lang === "hi" ? "पाठक" : "Reader")}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4 Key Metric Tiles */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                    ज़िला
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white truncate block">
                    {user?.district || district || "भारत"}
                  </span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                    कुल रिपोर्ट्स
                  </span>
                  <span className="font-extrabold text-red-600 dark:text-red-400 block">
                    {totalReportsCount} खबरें
                  </span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                    स्वीकृत/प्रकाशित
                  </span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400 block">
                    {approvedReportsCount}
                  </span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                    क्रेडिट स्कोर
                  </span>
                  <span className="font-extrabold text-blue-600 dark:text-blue-400 block">
                    {userScore} अंक
                  </span>
                </div>
              </div>
            </div>

            {/* पत्रकार पैनल Navigation Menu */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 shadow-xs space-y-1">
              <div className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                पत्रकार पैनल
              </div>

              {/* Tab 1: Community Feed */}
              <button
                type="button"
                onClick={() => setActiveTab("feed")}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "feed"
                    ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-sm shadow-red-600/30 font-black"
                    : "text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-slate-800 dark:hover:text-red-400"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4" />
                  <span>कम्युनिटी फीड</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>

              {/* Tab 2: Submit News Report */}
              <button
                type="button"
                onClick={() => setActiveTab("submit")}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "submit"
                    ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-sm shadow-red-600/30 font-black"
                    : "text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-slate-800 dark:hover:text-red-400"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4" />
                  <span>रिपोर्ट दर्ज करें</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>

              {/* Tab 3: My Reports & Status */}
              <button
                type="button"
                onClick={() => {
                  setReportsPage(1);
                  setActiveTab("reports");
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "reports"
                    ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-sm shadow-red-600/30 font-black"
                    : "text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-slate-800 dark:hover:text-red-400"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Award className="w-4 h-4" />
                  <span>मेरी खबरें व स्थिति</span>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                    activeTab === "reports"
                      ? "bg-white/25 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {totalReportsCount}
                </span>
              </button>

              {/* Tab 3B: Saved Drafts Only */}
              <button
                type="button"
                onClick={() => {
                  setReportsPage(1);
                  setActiveTab("drafts");
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "drafts"
                    ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-sm shadow-red-600/30 font-black"
                    : "text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-slate-800 dark:hover:text-red-400"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Edit3 className="w-4 h-4" />
                  <span>ड्राफ्ट खबरें</span>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                    activeTab === "drafts"
                      ? "bg-white/25 text-white"
                      : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {myArticles.filter((a) => a.status === "draft").length}
                </span>
              </button>

              {/* Tab 4: Profile Settings */}
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "profile"
                    ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-sm shadow-red-600/30 font-black"
                    : "text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-slate-800 dark:hover:text-red-400"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4" />
                  <span>मेरी प्रोफाइल</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>

              {/* Direct Link: Today's e-Paper */}
              <Link
                href="/epaper"
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-slate-800 dark:hover:text-red-400 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Newspaper className="w-4 h-4 text-red-600" />
                  <span>दैनिक ई-पेपर</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 opacity-50" />
              </Link>

              {/* Logout */}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <LogOut className="w-4 h-4" />
                  <span>लॉगआउट</span>
                </div>
              </button>
            </div>
          </aside>

          {/* ========================================================== */}
          {/* PANEL 2: CENTER WORKSPACE (Interactive Feed / News CMS)    */}
          {/* ========================================================== */}
          <main className="lg:col-span-6 min-w-0 w-full space-y-4 pb-12">
            {/* TAB 1: COMMUNITY FEED */}
            {activeTab === "feed" && (
              <div className="space-y-4">
                {/* Quick Post Box */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 to-blue-700 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                      {user?.name ? user.name.charAt(0).toUpperCase() : "K"}
                    </div>
                    <textarea
                      rows={2}
                      value={quickPostText}
                      onChange={(e) => setQuickPostText(e.target.value)}
                      placeholder={`आपके मन में क्या विचार या ताज़ा अपडेट है, ${user?.name || "khushi"}?`}
                      className="w-full text-xs sm:text-sm bg-transparent border-0 focus:outline-none resize-none text-slate-900 dark:text-white placeholder-slate-400"
                    />
                  </div>

                  {showImagePrompt && (
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      <input
                        ref={quickPhotoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleQuickPhotoUpload}
                        className="hidden"
                      />

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <button
                          type="button"
                          onClick={() => quickPhotoInputRef.current?.click()}
                          disabled={uploadingQuickPhoto}
                          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {uploadingQuickPhoto ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {uploadingQuickPhoto
                              ? "अपलोड हो रहा है..."
                              : "गैलरी / मीडिया से फोटो अपलोड करें"}
                          </span>
                        </button>

                        <input
                          type="url"
                          value={quickPostImage}
                          onChange={(e) => setQuickPostImage(e.target.value)}
                          placeholder="या फोटो का वेब लिंक (URL) डालें..."
                          className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                      </div>

                      {quickPostImage && (
                        <div className="relative inline-block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                          <img
                            src={quickPostImage}
                            alt="Preview"
                            className="max-h-44 w-auto object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setQuickPostImage("")}
                            title="फोटो हटाएँ"
                            className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 hover:bg-red-600 text-white transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => setShowImagePrompt(!showImagePrompt)}
                        className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Image className="w-3.5 h-3.5 text-blue-600" />
                        <span>फोटो जोड़ें</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("submit")}
                        className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Video className="w-3.5 h-3.5 text-red-600" />
                        <span>वीडियो जोड़ें</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleQuickPost}
                      disabled={quickPostLoading || !quickPostText.trim()}
                      className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-xs transition-transform active:scale-95 cursor-pointer ml-auto sm:ml-0"
                    >
                      {quickPostLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>पोस्ट करें</span>
                    </button>
                  </div>
                  {quickPostMsg && (
                    <div className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 rounded-xl">
                      {quickPostMsg}
                    </div>
                  )}
                </div>

                {/* Feed of Community Posts */}
                <div className="space-y-4">
                  {communityLoading && communityPosts.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3 animate-pulse">
                      <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
                    </div>
                  ) : communityPosts.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
                      अभी कम्युनिटी फीड में कोई पोस्ट नहीं है।
                    </div>
                  ) : (
                    communityPosts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3"
                    >
                      {/* Post Author Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-xs shrink-0 border border-slate-200 dark:border-slate-700">
                            {post.author.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                {post.author}
                              </h3>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                                {post.role}
                              </span>
                              {post.status === "pending" && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                                  समीक्षाधीन
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              <span className="flex items-center gap-0.5">
                                <MapPin className="w-2.5 h-2.5 text-red-500" />
                                {post.district}
                              </span>
                              <span>•</span>
                              <span>{post.date}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Post Content */}
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-hindi">
                        {post.content}
                      </p>

                      {/* Attached Image if any */}
                      {post.image && (
                        <div className="rounded-xl overflow-hidden aspect-video bg-black/10">
                          <img
                            src={post.image}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      {/* Social Actions Bar (Like, Comment, Share) */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                        {/* Like Button */}
                        <button
                          type="button"
                          onClick={() => handleLikePost(post.id)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors ${
                            post.userLiked
                              ? "text-red-600 font-bold bg-red-50 dark:bg-red-950/40"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                        >
                          <ThumbsUp
                            className={`w-4 h-4 ${post.userLiked ? "fill-red-600 text-red-600" : ""}`}
                          />
                          <span>{post.likes} पसंद</span>
                        </button>

                        {/* Comment Button */}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenCommentsPostId(
                              openCommentsPostId === post.id ? null : post.id
                            )
                          }
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <MessageSquare className="w-4 h-4 text-blue-600" />
                          <span>{post.comments?.length || 0} टिप्पणी</span>
                        </button>

                        {/* Share Button */}
                        <button
                          type="button"
                          onClick={() => handleShare(post.content)}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Share2 className="w-4 h-4 text-red-600" />
                          <span>साझा करें</span>
                        </button>
                      </div>

                      {/* Comments Drawer / Input */}
                      {openCommentsPostId === post.id && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                          {post.comments && post.comments.length > 0 && (
                            <div className="space-y-2">
                              {post.comments.map((c) => (
                                <div
                                  key={c.id}
                                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1"
                                >
                                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                    <span>{c.name}</span>
                                    <span className="text-[10px] text-slate-400 font-normal">
                                      {c.time}
                                    </span>
                                  </div>
                                  <p className="text-slate-800 dark:text-slate-200">{c.text}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Add Comment Input */}
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={commentInputs[post.id] || ""}
                              onChange={(e) =>
                                setCommentInputs({
                                  ...commentInputs,
                                  [post.id]: e.target.value,
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleAddComment(post.id);
                              }}
                              placeholder="अपनी टिप्पणी दर्ज करें..."
                              className="flex-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddComment(post.id)}
                              className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-xs cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: FULL CITIZEN JOURNALIST CMS FORM (रिपोर्ट दर्ज करें) */}
            {activeTab === "submit" && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-red-600" />
                    <span>ज़मीनी समाचार / रिपोर्ट दर्ज करें</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    आपकी खबर सबमिट होते ही संपादकीय समीक्षा (Editorial Review) में जाएगी। स्वीकृति के बाद यह स्वर मीडिया के मुख्य पोर्टल पर लाइव होगी।
                  </p>
                </div>

                {articleErrorMsg && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{articleErrorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitNewsReport} className="space-y-4">
                  {/* Headline */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      समाचार शीर्षक (Headline) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="उदा. सुल्तानपुर: मुख्य मार्ग पर जलभराव से राहगीर परेशान, प्रशासन से त्वरित समाधान की मांग"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  {/* Subheading / Subtitle */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      उप-शीर्षक (Subheading) <span className="text-[10px] font-normal text-slate-400">(ऐच्छिक / Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="खबर का संक्षिप्त उप-शीर्षक लिखें..."
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  {/* Category Selection */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      श्रेणी (Category) <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={category}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCategory(val);
                        const catObj = categories.find((c) => String(c._id) === String(val));
                        const isRashifal =
                          catObj &&
                          (/rashifal|horoscope|astro|jyotish/i.test(catObj.slug || "") ||
                            /राशिफल|ज्योतिष/.test(catObj.nameHi || catObj.name || ""));
                        if (isRashifal) {
                          setCountry("भारत (India)");
                          setStateName("");
                          setDistrict("");
                          setPincode("");
                          setCustomCityMode(false);
                          const now = new Date();
                          const dd = String(now.getDate()).padStart(2, "0");
                          const mm = String(now.getMonth() + 1).padStart(2, "0");
                          const yyyy = now.getFullYear();
                          setTitle(`आज का राशिफल - ${dd}/${mm}/${yyyy}`);
                        }
                      }}
                      className="w-full px-3 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    >
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.nameHi || cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Location Details Box (Country, State, City/District, Pin Code) */}
                  <div className="p-4 bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-red-600" />
                        <span>घटना स्थल का विवरण (News Location Details)</span>
                      </label>
                      {(district || stateName) && (
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                          📍 {buildLocationDisplay({ city: district, state: stateName })}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Country */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          देश (Country)
                        </label>
                        <input
                          type="text"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          placeholder="भारत / India"
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                      </div>

                      {(() => {
                        const catObj = categories.find((c) => String(c._id) === String(category));
                        const isRashifal =
                          catObj &&
                          (/rashifal|horoscope|astro|jyotish/i.test(catObj.slug || "") ||
                            /राशिफल|ज्योतिष/.test(catObj.nameHi || catObj.name || ""));
                        if (isRashifal) return null;
                        return (
                          <>
                            {/* State */}
                            <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          राज्य (State) <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={stateName}
                          onChange={(e) => {
                            setStateName(e.target.value);
                            setDistrict("");
                            setCustomCityMode(false);
                          }}
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-medium"
                        >
                          <option value="">-- राज्य चुनें (Select State) --</option>
                          {INDIAN_STATES.map((st) => (
                            <option key={st.code} value={st.nameHi}>
                              {st.nameHi} ({st.nameEn})
                            </option>
                          ))}
                          <option value="Other">अन्य (Other)</option>
                        </select>
                      </div>

                      {/* City / District */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          शहर / ज़िला (City / District) <span className="text-red-500">*</span>
                        </label>
                        {(() => {
                          const cities = getCitiesForState(stateName);
                          if (cities.length > 0 && !customCityMode) {
                            return (
                              <select
                                value={cities.includes(district) ? district : district ? "__custom__" : ""}
                                onChange={(e) => {
                                  if (e.target.value === "__custom__") {
                                    setCustomCityMode(true);
                                    setDistrict("");
                                  } else {
                                    setDistrict(e.target.value);
                                  }
                                }}
                                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-medium"
                              >
                                <option value="">-- शहर / ज़िला चुनें (Select City) --</option>
                                {cities.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                                <option value="__custom__">+ अन्य शहर/कस्बा लिखें (Other)</option>
                              </select>
                            );
                          }
                          return (
                            <div className="space-y-1">
                              <input
                                type="text"
                                value={district}
                                onChange={(e) => setDistrict(e.target.value)}
                                placeholder={stateName ? "शहर / ज़िले का नाम लिखें..." : "पहले राज्य चुनें या शहर लिखें..."}
                                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                              />
                              {cities.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCustomCityMode(false);
                                    setDistrict("");
                                  }}
                                  className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                                >
                                  &larr; सूची (Dropdown) से चुनें
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Pin Code */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          पिन कोड (Pin Code)
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                          placeholder="उदा. 228001"
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                      </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Rich Text Editor for News Content (Formatting + Expand + Inline Photos) */}
                  <RichTextEditor
                    value={content}
                    onChange={setContent}
                    label="समाचार विस्तृत विवरण (Story Details) *"
                    storyTitle={title}
                    compact={true}
                    onOpenArticlePreview={() => setShowReportPreview(true)}
                    onSaveDraft={(latestHtml) => handleSubmitNewsReport(null, "draft", latestHtml)}
                    savingDraft={submittingArticle}
                  />

                  {/* Photo & Media Upload Section */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-red-600" />
                        <span>समाचार फोटो / मीडिया (Multiple Photos & Media)</span>
                      </label>
                      {(imageUrl || additionalImages.length > 0) && (
                        <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                          <Check className="w-3 h-3" /> {(imageUrl ? 1 : 0) + additionalImages.length} फोटो संलग्न हैं
                        </span>
                      )}
                    </div>

                    <input
                      type="file"
                      ref={articleImageInputRef}
                      accept="image/*"
                      multiple
                      onChange={handleArticleImageUpload}
                      className="hidden"
                      id="article-image-file"
                    />

                    <input
                      type="file"
                      ref={articleVideoInputRef}
                      accept="video/*"
                      onChange={handleArticleVideoUpload}
                      className="hidden"
                      id="article-video-file"
                    />

                    {/* Primary Image Preview if selected, otherwise Dropzone */}
                    {imageUrl ? (
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-3 flex items-center gap-3">
                        <div className="w-24 h-16 rounded-xl overflow-hidden bg-black shrink-0 relative border border-slate-300 dark:border-slate-600">
                          <img
                            src={imageUrl}
                            alt="Primary preview"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1 left-1 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            मुख्य फोटो
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 text-xs">
                          <p className="font-bold text-slate-900 dark:text-white truncate">
                            मुख्य कवर फोटो (Primary Photo)
                          </p>
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                            {lang === "hi" ? "✓ कवर फोटो चुनी गई है" : "✓ Cover Photo Selected"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => articleImageInputRef.current?.click()}
                            className="px-3 py-1.5 text-xs font-bold bg-white dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-600 cursor-pointer transition-colors"
                          >
                            + और फोटो जोड़ें
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAdditionalImages((prev) => [{ url: imageUrl, caption: "" }, ...prev]);
                              setImageUrl("");
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                            title="कवर फोटो से हटाएं"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Direct Media File Upload Dropzone */
                      <div
                        onClick={() => articleImageInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-red-500 dark:hover:border-red-500 rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-colors bg-slate-50/60 dark:bg-slate-800/40 group"
                      >
                        {uploadingArticleImage ? (
                          <div className="flex flex-col items-center justify-center py-2 space-y-2">
                            <Loader2 className="w-6 h-6 text-red-600 animate-spin" />
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                              {lang === "hi" ? "फोटो अपलोड हो रही है..." : "Uploading..."}
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center space-y-1.5">
                            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Upload className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              यहाँ क्लिक करके एक या अधिक फोटो अपलोड करें (Multi-Photo Upload)
                            </span>
                            <span className="text-[10px] text-slate-400">
                              सपोर्टेड: JPG, PNG, WEBP, GIF (एक साथ कई फोटो चुनें)
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Uploaded Photos Gallery — User manually picks Cover Photo */}
                    {additionalImages.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                            अपलोड किए गए फोटो ({additionalImages.length}):
                          </span>
                          {!imageUrl && (
                            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-full">
                              कृपया नीचे से अपनी मुख्य कवर फोटो चुनें
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {additionalImages.map((img, aIdx) => (
                            <div
                              key={aIdx}
                              className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 overflow-hidden group shadow-2xs space-y-1.5"
                            >
                              <div className="h-20 w-full rounded-lg overflow-hidden bg-black/90 relative">
                                <img
                                  src={img.url}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAdditionalImages(
                                      additionalImages.filter((_, i) => i !== aIdx)
                                    )
                                  }
                                  className="absolute top-1 right-1 p-1 bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer shadow-xs"
                                  title="हटाएं"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const selectedUrl = img.url;
                                  const remaining = additionalImages.filter((_, i) => i !== aIdx);
                                  if (imageUrl) {
                                    remaining.push({ url: imageUrl, caption: "" });
                                  }
                                  setImageUrl(selectedUrl);
                                  setAdditionalImages(remaining);
                                }}
                                className="w-full py-1 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[10px] transition-colors cursor-pointer"
                              >
                                कवर फोटो चुनें (Set Cover)
                              </button>
                              <input
                                type="text"
                                value={img.caption || ""}
                                onChange={(e) => {
                                  const updated = [...additionalImages];
                                  updated[aIdx] = { ...updated[aIdx], caption: e.target.value };
                                  setAdditionalImages(updated);
                                }}
                                placeholder="कैप्शन लिखें..."
                                className="w-full text-[10px] px-1.5 py-0.5 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Video Attachment Strip */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <Video className="w-3.5 h-3.5 text-red-600" />
                          <span>वीडियो कवरेज संलग्न करें (Attach Video)</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => articleVideoInputRef.current?.click()}
                            disabled={uploadingReportVideo}
                            className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer flex items-center gap-1"
                          >
                            {uploadingReportVideo ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Upload className="w-3 h-3" />
                            )}
                            <span>
                              {uploadingReportVideo
                                ? `वीडियो अपलोड हो रहा है... ${videoUploadProgress}%`
                                : "वीडियो फाइल अपलोड करें"}
                            </span>
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() => setShowVideoInput(!showVideoInput)}
                            className="text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                          >
                            {showVideoInput ? "लिंक छुपाएं" : "+ YouTube / वीडियो लिंक"}
                          </button>
                        </div>
                      </div>

                      {uploadingReportVideo && (
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-red-600 h-full transition-all duration-300"
                            style={{ width: `${videoUploadProgress}%` }}
                          />
                        </div>
                      )}

                      {videoUploadError && (
                        <div className="p-2 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{videoUploadError}</span>
                        </div>
                      )}

                      {showVideoInput && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="url"
                            value={videoLinkInput}
                            onChange={(e) => setVideoLinkInput(e.target.value)}
                            placeholder="YouTube / Video link: https://youtube.com/watch?v=..."
                            className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                          />
                          <button
                            type="button"
                            onClick={handleAddVideoLink}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl"
                          >
                            जोड़ें
                          </button>
                        </div>
                      )}

                      {additionalVideos.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {additionalVideos.map((vid, vIdx) => (
                            <div
                              key={vIdx}
                              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <Video className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                  {vid.title || vid.url}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setAdditionalVideos(
                                    additionalVideos.filter((_, i) => i !== vIdx)
                                  )
                                }
                                className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                                title="हटाएं"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Optional URL Toggle & Source Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            स्रोत / साक्ष्य (Source Details)
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowManualUrl(!showManualUrl)}
                            className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline"
                          >
                            {showManualUrl ? "वेब लिंक छुपाएं" : "अथवा वेब लिंक दर्ज करें"}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={sourceInfo}
                          onChange={(e) => setSourceInfo(e.target.value)}
                          placeholder="प्रत्यक्षदर्शी, ग्राम प्रधान, या आधिकारिक बयान"
                          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                      </div>

                      {showManualUrl && (
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            फोटो का वेब लिंक (Image URL)
                          </label>
                          <input
                            type="url"
                            value={imageUrl}
                            onChange={(e) => setImageUrl(e.target.value)}
                            placeholder="https://example.com/photo.jpg"
                            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {articleErrorMsg && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{articleErrorMsg}</span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {articleSuccessMsg && (
                    <div
                      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
                      onClick={() => setArticleSuccessMsg("")}
                    >
                      <div
                        className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-emerald-800 shadow-2xl p-5 text-center space-y-3 animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setArticleSuccessMsg("")}
                          aria-label="Close"
                          className="absolute top-3 right-3 p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
                          <CheckCircle2 className="w-7 h-7" />
                        </div>
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                          खबर सफलतापूर्वक दर्ज हो गई!
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {articleSuccessMsg}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setArticleSuccessMsg("");
                            centerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer transition-colors"
                        >
                          ठीक है / नई खबर दर्ज करें
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-[11px] text-slate-400">
                      सबमिट करने से पहले आप <b>'प्रिव्यू देखें'</b> से जांच सकते हैं कि खबर कैसी दिखेगी।
                    </p>
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setShowReportPreview(true)}
                        className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-extrabold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>प्रिव्यू देखें (Preview)</span>
                      </button>
                      <button
                        type="button"
                        disabled={submittingArticle}
                        onClick={(e) => handleSubmitNewsReport(e, "draft")}
                        className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-extrabold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <FileText className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                        <span>ड्राफ्ट सेव करें (Save Draft)</span>
                      </button>
                      <button
                        type="submit"
                        disabled={submittingArticle}
                        className="px-5 py-2.5 bg-gradient-to-r from-red-600 via-red-700 to-blue-800 hover:from-red-700 hover:to-blue-900 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
                      >
                        {submittingArticle ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        <span>संपादकीय स्वीकृति हेतु भेजें</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* LIVE NEWS PREVIEW MODAL (Before Submitting / Saving) */}
            {showReportPreview && (
              <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  {/* Modal Header */}
                  <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-red-600" />
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        खबर का लाइव प्रिव्यू (Live News Preview)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReportPreview(false)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Preview Article Body (Looks like live website) */}
                  <div className="p-5 sm:p-7 overflow-y-auto space-y-5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full text-xs font-black uppercase text-white bg-red-600">
                        {categories.find((c) => c._id === category)?.nameHi ||
                          categories.find((c) => c._id === category)?.name ||
                          "समाचार"}
                      </span>
                      {(district || stateName) && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800">
                          📍 {buildLocationDisplay({ city: district, state: stateName })}
                          {pincode ? ` (${pincode})` : ""}
                        </span>
                      )}
                    </div>

                    <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white leading-tight">
                      {title.trim() || "यहाँ आपकी खबर का शीर्षक दिखेगा..."}
                    </h1>

                    <div className="flex items-center gap-3 py-3 border-y border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {user?.name || "नागरिक पत्रकार"}
                      </span>
                      <span>•</span>
                      <span>{new Date().toLocaleDateString()}</span>
                    </div>

                    {(imageUrl || additionalImages[0]?.url) && (
                      <figure className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <img
                          src={imageUrl || additionalImages[0]?.url}
                          alt={title}
                          className="w-full max-h-[360px] object-contain mx-auto bg-black"
                        />
                        {sourceInfo && (
                          <figcaption className="p-2.5 text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/60">
                            {sourceInfo}
                          </figcaption>
                        )}
                      </figure>
                    )}

                    <div
                      className="article-prose font-sans leading-relaxed text-slate-800 dark:text-slate-200"
                      dangerouslySetInnerHTML={{
                        __html: content || "<p class='text-slate-400 italic'>यहाँ खबर का पूरा विवरण दिखेगा...</p>",
                      }}
                    />

                    {additionalImages.length > 0 && (
                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                        <h4 className="text-xs font-black uppercase text-slate-500">
                          संलग्न फोटो गैलरी ({additionalImages.length})
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {additionalImages.map((img, i) => (
                            <img
                              key={i}
                              src={img.url}
                              alt=""
                              className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Modal Footer: Edit or Confirm & Submit */}
                  <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowReportPreview(false)}
                      className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>संपादित करें (Edit)</span>
                    </button>
                    <button
                      type="button"
                      disabled={submittingArticle}
                      onClick={(e) => {
                        setShowReportPreview(false);
                        handleSubmitNewsReport(e);
                      }}
                      className="px-5 py-2 bg-gradient-to-r from-red-600 to-blue-800 hover:from-red-700 hover:to-blue-900 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {submittingArticle ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>सबमिट करें (Save & Submit)</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3 & 3B: MY SUBMITTED NEWS & SAVED DRAFTS */}
            {(activeTab === "reports" || activeTab === "drafts") && (() => {
              const isDraftsView = activeTab === "drafts";
              const baseArticles = isDraftsView
                ? myArticles.filter((a) => a.status === "draft")
                : myArticles;
              const q = reportsSearch.trim().toLowerCase();
              const displayedArticles = q
                ? baseArticles.filter((a) => {
                    const hay = [
                      a.title,
                      a.excerpt,
                      a.location,
                      a.category?.name,
                      a.category?.nameHi,
                    ]
                      .filter(Boolean)
                      .join(" ")
                      .toLowerCase();
                    return hay.includes(q);
                  })
                : baseArticles;
              return (
              <div className="space-y-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-black text-slate-900 dark:text-white">
                        {isDraftsView ? "सेव किए गए ड्राफ्ट (Saved Drafts)" : "मेरी दर्ज खबरें एवं स्थिति"}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {isDraftsView
                          ? "यहाँ आपकी सभी सेव की गई ड्राफ्ट खबरें दिखती हैं। आप इन्हें एडिट करके सबमिट कर सकते हैं।"
                          : "यहां आपकी सभी ग्राउंड रिपोर्ट की संपादकीय समीक्षा स्थिति (Status) दिखाई देती है।"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("submit")}
                      className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>नई खबर दर्ज करें</span>
                    </button>
                  </div>

                  {/* Top Search Bar for Submitted News / Drafts */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={reportsSearch}
                      onChange={(e) => {
                        setReportsSearch(e.target.value);
                        setReportsPage(1);
                      }}
                      placeholder={
                        isDraftsView
                          ? "ड्राफ्ट खोजें (शीर्षक, श्रेणी या स्थान से)..."
                          : "अपनी दर्ज खबरें खोजें (शीर्षक, श्रेणी या स्थान से)..."
                      }
                      className="w-full pl-10 pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    />
                    {reportsSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setReportsSearch("");
                          setReportsPage(1);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="खोज हटाएं"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {displayedArticles.length === 0 ? (
                  <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <FileText className="w-12 h-12 text-slate-300 mx-auto" />
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {isDraftsView
                        ? "कोई ड्राफ्ट खबर सेव नहीं है"
                        : "आपने अभी तक कोई खबर दर्ज नहीं की है"}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      {isDraftsView
                        ? "रिपोर्ट दर्ज करते समय 'ड्राफ्ट सेव करें' पर क्लिक करने पर आपकी अधूरी खबरें यहाँ सेव रहेंगी।"
                        : "अपने क्षेत्र की कोई जनसमस्या, सकारात्मक पहल या ताज़ा ग्राउंड रिपोर्ट दर्ज करने के लिए नीचे क्लिक करें।"}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("submit")}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {isDraftsView ? "नई रिपोर्ट लिखें" : "पहली ग्राउंड रिपोर्ट लिखें"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {displayedArticles
                      .slice((reportsPage - 1) * REPORTS_PER_PAGE, reportsPage * REPORTS_PER_PAGE)
                      .map((art) => (
                      <div
                        key={art._id}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            {/* Status Badge */}
                            <div className="flex items-center gap-2">
                              {art.status === "published" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>स्वीकृत एवं प्रकाशित (LIVE)</span>
                                </span>
                              ) : art.status === "pending" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                  <Clock className="w-3 h-3 animate-spin" />
                                  <span>संपादकीय समीक्षाधीन (प्रतीक्षारत)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  <span>ड्राफ्ट</span>
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400">
                                {new Date(art.createdAt).toLocaleDateString("hi-IN")}
                              </span>
                            </div>

                            <h3 className="text-sm font-black text-slate-900 dark:text-white">
                              {art.title || "बिना शीर्षक ड्राफ्ट"}
                            </h3>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                          {art.excerpt || art.content}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                          <div className="flex items-center gap-3">
                            <span>श्रेणी: {art.category?.nameHi || art.category?.name || "सामान्य"}</span>
                            <span>•</span>
                            <span>स्थान: {art.location || "—"}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={loadingSubmittedActionId === art._id}
                              onClick={() => handlePreviewSubmittedArticle(art)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Eye className="w-3 h-3" />
                              <span>प्रिव्यू</span>
                            </button>

                            <button
                              type="button"
                              disabled={loadingSubmittedActionId === art._id}
                              onClick={() => handleEditSubmittedArticle(art)}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>एडिट</span>
                            </button>

                            <button
                              type="button"
                              disabled={loadingSubmittedActionId === art._id}
                              onClick={() => handleDeleteSubmittedArticle(art)}
                              className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>हटाएं</span>
                            </button>

                            {art.status === "published" && (
                              <Link
                                href={`/${art.category?.slug || "news"}/${art.slug}`}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1"
                              >
                                <span>लाइव देखें</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        </div>

                        {/* Submitted Article Full Preview Modal */}
                        {previewingSubmittedArt && previewingSubmittedArt._id === art._id && (
                          <div
                            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
                            onClick={() => setPreviewingSubmittedArt(null)}
                          >
                            <div
                              className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-amber-300/60 dark:border-slate-700"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-700">
                                <span className="text-xs font-black flex items-center gap-1.5">
                                  <Eye className="w-4 h-4 text-amber-400" />
                                  <span>सबमिट की गई खबर का प्रिव्यू</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setPreviewingSubmittedArt(null)}
                                  className="p-1 rounded-full hover:bg-red-600 text-white cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="p-5 overflow-y-auto space-y-4">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white font-black">
                                    {previewingSubmittedArt.category?.nameHi || previewingSubmittedArt.category?.name || "समाचार"}
                                  </span>
                                  {previewingSubmittedArt.location && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800">
                                      📍 {previewingSubmittedArt.location}
                                    </span>
                                  )}
                                </div>
                                <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                                  {previewingSubmittedArt.title}
                                </h2>
                                {previewingSubmittedArt.featuredImage?.url && (
                                  <img
                                    src={previewingSubmittedArt.featuredImage.url}
                                    alt={previewingSubmittedArt.title}
                                    className="w-full max-h-72 object-contain rounded-2xl bg-slate-950"
                                  />
                                )}
                                <div
                                  className="article-prose text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
                                  dangerouslySetInnerHTML={{
                                    __html: previewingSubmittedArt.content || previewingSubmittedArt.excerpt || "",
                                  }}
                                />
                              </div>
                              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const targetArt = previewingSubmittedArt;
                                    setPreviewingSubmittedArt(null);
                                    handleEditSubmittedArticle(targetArt);
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>एडिट करें</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewingSubmittedArt(null)}
                                  className="px-3.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                                >
                                  बंद करें
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Pagination Controls for Unlimited User Submissions */}
                    {displayedArticles.length > REPORTS_PER_PAGE && (() => {
                      const totalPages = Math.ceil(displayedArticles.length / REPORTS_PER_PAGE);
                      return (
                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3 text-xs">
                          <span className="text-slate-500 font-semibold">
                            पेज {reportsPage} / {totalPages} (कुल {displayedArticles.length} खबरें)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={reportsPage <= 1}
                              onClick={() => {
                                setReportsPage((p) => Math.max(1, p - 1));
                                centerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold disabled:opacity-40 cursor-pointer"
                            >
                              ← पिछला
                            </button>
                            <button
                              type="button"
                              disabled={reportsPage >= totalPages}
                              onClick={() => {
                                setReportsPage((p) => Math.min(totalPages, p + 1));
                                centerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold disabled:opacity-40 cursor-pointer"
                            >
                              अगला →
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
              );
            })()}

            {/* TAB 4: PROFILE SETTINGS (मेरी प्रोफाइल) */}
            {activeTab === "profile" && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    पत्रकार प्रोफाइल विवरण
                  </h2>
                  <p className="text-xs text-slate-500">
                    अपना नाम, ज़िला और परिचय अपडेट करें ताकि आपकी रिपोर्ट में सही पहचान प्रदर्शित हो।
                  </p>
                </div>

                {profileMsg && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 rounded-xl text-xs font-bold">
                    {profileMsg}
                  </div>
                )}

                {/* Profile Avatar Upload Section */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-center gap-4">
                  {/* Current Avatar Preview */}
                  <div className="relative shrink-0">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-red-600 via-red-500 to-blue-700 text-white flex items-center justify-center font-black text-2xl shadow-md border-2 border-white dark:border-slate-800 overflow-hidden">
                      {profileAvatar ? (
                        <img
                          src={profileAvatar}
                          alt={profileName || "User"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{profileName ? profileName.charAt(0).toUpperCase() : "K"}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      title="फोटो बदलें"
                      className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-1">
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        पत्रकार प्रोफ़ाइल फोटो (Profile Picture)
                      </h3>
                      {profileAvatar && (
                        <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                          <Check className="w-3 h-3" /> सक्रिय फोटो
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      सीधे गैलरी या कैमरे से अपनी फोटो अपलोड करें (Media Upload)।
                    </p>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1.5">
                      <input
                        type="file"
                        ref={avatarInputRef}
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                        id="avatar-file-input"
                      />
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        disabled={uploadingAvatar}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
                      >
                        {uploadingAvatar ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{uploadingAvatar ? "अपलोड हो रहा है..." : "फोटो अपलोड करें (Media Upload)"}</span>
                      </button>

                      {profileAvatar && (
                        <button
                          type="button"
                          onClick={() => setProfileAvatar("")}
                          className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        >
                          हटाएं
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      पूरा नाम
                    </label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        गृह ज़िला / कार्यक्षेत्र
                      </label>
                      <input
                        type="text"
                        value={profileDistrict}
                        onChange={(e) => setProfileDistrict(e.target.value)}
                        placeholder="उदा. सुल्तानपुर, लखनऊ"
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        मोबाइल नंबर (गोपनीय)
                      </label>
                      <input
                        type="tel"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        placeholder="+91 XXXXX XXXXX"
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      संक्षिप्त परिचय (Bio)
                    </label>
                    <textarea
                      rows={3}
                      value={profileBio}
                      onChange={(e) => setProfileBio(e.target.value)}
                      placeholder="आप किस तरह के मुद्दों पर लिखते हैं..."
                      className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <button
                      type="submit"
                      disabled={profileUpdating}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
                    >
                      {profileUpdating ? "सहेज रहा है..." : "प्रोफाइल सहेजें"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </main>

          {/* ========================================================== */}
          {/* PANEL 3: RIGHT SIDEBAR (STICKY ON DESKTOP)                 */}
          {/* ========================================================== */}
          <aside className="lg:col-span-3 lg:sticky lg:top-[105px] lg:self-start lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto no-scrollbar space-y-4 min-w-0 w-full shrink-0">
            {/* 1. Sponsored Ad (Styled with Red/Blue/White) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span>प्रायोजित (SPONSORED)</span>
                <span className="px-1.5 py-0.2 bg-blue-100 text-blue-700 rounded font-bold">AD</span>
              </div>
              <div className="relative aspect-[4/3] bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=600&q=80"
                  alt="Experience The Magic Of Bhutan"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-2 right-2 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded shadow">
                  Book Now 25% Off
                </span>
              </div>
              <div className="p-3 space-y-2">
                <h4 className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                  Experience The Magic Of Bhutan
                </h4>
                <p className="text-[10px] text-slate-500 leading-tight">
                  From serene monasteries to sacred peaks. Luxury stays, flights, guided tours & visa assistance included.
                </p>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    alert("Swar Media Promotion Desk");
                  }}
                  className="block w-full py-2 bg-gradient-to-r from-blue-700 to-blue-800 hover:from-blue-800 hover:to-blue-900 text-white rounded-xl text-center text-xs font-bold transition-colors shadow-xs"
                >
                  Enquire Now
                </a>
              </div>
            </div>

            {/* 2. Trending Ground Topics (LIVE) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-red-600 text-xs">⭐</span>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white">
                    ट्रेंडिंग ग्राउंड मुद्दे
                  </h3>
                </div>
                <span className="text-[9px] font-black px-2 py-0.5 bg-red-600 text-white rounded-full">
                  LIVE
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { tag: "#सुल्तानपुर_जलभराव", q: "सुल्तानपुर" },
                  { tag: "#लखनऊ_एक्सप्रेसवे", q: "लखनऊ" },
                  { tag: "#किसान_एमएसपी", q: "किसान" },
                  { tag: "#स्वास्थ्य_मिशन", q: "स्वास्थ्य" },
                  { tag: "#स्मार्ट_सिटी", q: "स्मार्ट सिटी" },
                ].map((item, idx) => (
                  <Link
                    key={idx}
                    href={`/search?q=${encodeURIComponent(item.q)}`}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors"
                  >
                    {item.tag}
                  </Link>
                ))}
              </div>
            </div>

            {/* 3. Editorial Code & Guidelines (संपादकीय आचार संहिता) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-black text-slate-900 dark:text-white">
                  संपादकीय आचार संहिता
                </h3>
              </div>

              <ul className="space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span>प्रत्येक रिपोर्ट में प्रत्यक्ष साक्ष्य और सटीक स्थान का उल्लेख करें।</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span>संपादकीय टीम द्वारा स्वीकृत होते ही खबर पोर्टल पर लाइव होगी।</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span>फेक न्यूज़ या भ्रामक जानकारी पाए जाने पर आईडी ब्लॉक की जा सकती है।</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

