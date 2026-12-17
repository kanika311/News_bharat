import ShortArticleRedirectClient from "@/components/public/ShortArticleRedirectClient";
import { getArticleMetadataByIdOrSlug } from "@/lib/articleMetadata";

export async function generateMetadata({ params }) {
  return getArticleMetadataByIdOrSlug({ id: params?.id });
}

export default function ShortArticleRedirectPage({ params }) {
  return <ShortArticleRedirectClient id={params?.id} />;
}
