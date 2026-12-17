"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

export default function ShortArticleRedirectClient({ id, initialTarget = "" }) {
  const router = useRouter();
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (initialTarget) {
      router.replace(initialTarget);
      return;
    }
    if (!id) return;
    apiFetch(`/api/articles/${id}`)
      .then((res) => {
        if (res?.success && res.article) {
          const catSlug = res.article.category?.slug || "news";
          const slug = res.article.slug || res.article._id;
          router.replace(`/${catSlug}/${slug}`);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => setNotFound(true));
  }, [id, initialTarget, router]);

  if (notFound) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          खबर उपलब्ध नहीं है (Article Not Found)
        </h1>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 bg-red-600 text-white rounded-xl font-bold text-xs"
        >
          मुख्य पृष्ठ पर जाएं
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-5 animate-pulse">
      <div className="h-7 w-3/4 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      <div className="h-64 sm:h-80 w-full bg-slate-200 dark:bg-slate-800 rounded-3xl" />
      <div className="space-y-2.5">
        <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800 rounded" />
      </div>
    </div>
  );
}
