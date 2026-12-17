import { getArticleMetadataByIdOrSlug } from "@/lib/articleMetadata";

export async function generateMetadata({ params }) {
  return getArticleMetadataByIdOrSlug({ slug: params?.slug });
}

export default function ArticleDetailLayout({ children }) {
  return children;
}
