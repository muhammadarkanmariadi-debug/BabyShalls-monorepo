import { permanentRedirect } from 'next/navigation';
import { getServerProductBySlugOrId } from '@/server/lib/seo-data';

export default async function LegacyProductRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getServerProductBySlugOrId(id);
  const targetSlug = product?.slug || id;
  permanentRedirect(`/product/${encodeURIComponent(targetSlug)}`);
}
