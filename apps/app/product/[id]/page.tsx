import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ProductDetailView } from '@/features/catalog/components/ProductDetailView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
  truncateDescription,
} from '@/lib/seo';
import {
  getServerProductBySlugOrId,
  getServerRelatedProducts,
} from '@/server/lib/seo-data';

export const revalidate = 300;

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getServerProductBySlugOrId(id);

  if (!product) {
    return {
      title: 'Product Not Found',
      description: 'The requested product could not be found in the BabyShalls catalog.',
      robots: { index: false, follow: false },
    };
  }

  const canonicalSlug = product.slug || product.id;
  const conditionText =
    product.isPreloved || product.condition === 'preloved'
      ? 'UV-C Sanitized Preloved'
      : 'Brand New';
  const priceText = `Rp${product.price.toLocaleString('id-ID')}`;
  const rawDesc = `${product.title} (${conditionText}, ${product.ageGroup}) — ${priceText}. ${product.description || 'Curated at BabyShalls Boutique Malang with nationwide shipping.'}`;

  return buildPageMetadata({
    title: `${product.title} — ${product.category}`,
    description: truncateDescription(rawDesc, 158),
    path: `/product/${encodeURIComponent(canonicalSlug)}`,
    ogImage: product.coverImage || product.images?.[0],
    keywords: [
      product.title,
      product.category,
      product.subCategory || '',
      product.authorOrBrand || '',
      'BabyShalls Malang',
    ].filter(Boolean),
  });
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { id } = await params;
  const product = await getServerProductBySlugOrId(id);

  if (!product) {
    notFound();
  }

  if (product.slug && id !== product.slug) {
    permanentRedirect(`/product/${encodeURIComponent(product.slug)}`);
  }

  const relatedProducts = await getServerRelatedProducts(
    product.id,
    product.category,
    product.ageGroup,
    4
  );

  const canonicalPath = `/product/${encodeURIComponent(product.slug || product.id)}`;

  return (
    <>
      <JsonLd data={buildProductJsonLd(product)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
          {
            name: product.category,
            path: `/shop?category=${encodeURIComponent(product.category)}`,
          },
          { name: product.title, path: canonicalPath },
        ])}
      />
      <ProductDetailView
        initialProduct={product}
        initialRelatedProducts={relatedProducts}
      />
    </>
  );
}
