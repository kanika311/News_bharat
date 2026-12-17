"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function ShortArticleRedirectPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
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
  }, [id, router]);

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
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
      <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
      <p className="text-xs font-semibold text-slate-500">खबर खुल रही है...</p>
    </div>
  );
}
