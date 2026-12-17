import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Article from "@/server/models/Article";
import "@/server/models/Category";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.theswarmedia.com";
const DEFAULT_IMAGE = `${SITE_URL}/logo.png`;

function stripHtml(html = "") {
  return String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export async function getArticleMetadataByIdOrSlug({ id, slug }) {
  try {
    await connectDB();

    let article = null;
    if (id && mongoose.Types.ObjectId.isValid(id)) {
      article = await Article.findById(id)
        .select("title subtitle excerpt content featuredImage slug category")
        .populate("category", "slug name nameHi")
        .lean();
    } else if (slug) {
      const decoded = decodeURIComponent(slug);
      const query = mongoose.Types.ObjectId.isValid(decoded)
        ? { $or: [{ slug: decoded }, { _id: decoded }] }
        : { slug: decoded };
      article = await Article.findOne(query)
        .select("title subtitle excerpt content featuredImage slug category")
        .populate("category", "slug name nameHi")
        .lean();
    }

    if (!article) return {};

    const title = article.title || "The Swar Media | द स्वर मीडिया";
    const rawDesc = article.excerpt || article.subtitle || stripHtml(article.content);
    const description = (rawDesc || "सच के साथ, समाज के लिए").slice(0, 180);

    let imgUrl = article.featuredImage?.url || DEFAULT_IMAGE;
    if (imgUrl.startsWith("/")) {
      imgUrl = `${SITE_URL}${imgUrl}`;
    } else if (imgUrl.startsWith("data:")) {
      imgUrl = DEFAULT_IMAGE;
    }

    const shortUrl = `${SITE_URL}/n/${article._id}`;

    return {
      title: `${title} | द स्वर मीडिया`,
      description,
      openGraph: {
        title,
        description,
        url: shortUrl,
        siteName: "The Swar Media | द स्वर मीडिया",
        type: "article",
        images: [{ url: imgUrl, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imgUrl],
      },
    };
  } catch {
    return {};
  }
}
