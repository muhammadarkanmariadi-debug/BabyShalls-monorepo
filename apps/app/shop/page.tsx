import type { Metadata } from 'next';
import { ShopView } from '@/features/catalog/components/ShopView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import { getServerStorefrontProducts } from '@/server/lib/seo-data';

export const revalidate = 300;

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const CATEGORY_SEO_META: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  Books: {
    title: 'Curated Children’s Books & Board Books',
    description:
      'Shop curated imported and local children’s board books, picture books, and early readers by age at BabyShalls Malang. Nationwide shipping across Indonesia.',
    keywords: [
      'Children Books Indonesia',
      'Board Books Toddlers',
      'Picture Books Malang',
      'BabyShalls Bookstore',
    ],
  },
  Toys: {
    title: 'Montessori Educational Wooden Toys',
    description:
      'Discover child-safe, non-toxic Montessori wooden toys, sensory play sets, and stacking puzzles curated by BabyShalls Malang for ages 0–6+.',
    keywords: [
      'Montessori Wooden Toys Malang',
      'Educational Wooden Toys Indonesia',
      'Sensory Toys Toddlers',
    ],
  },
  Hampers: {
    title: 'Curated Baby & Kids Gift Hampers',
    description:
      'Thoughtful newborn and birthday gift hampers pairing curated books and wooden toys, complete with keepsake box, ribbon, and handwritten card.',
    keywords: [
      'Baby Gift Hampers Malang',
      'Newborn Book Gift Box Indonesia',
      'Kids Birthday Hampers',
    ],
  },
  Preloved: {
    title: 'UV-C Sanitized Curated Preloved Books',
    description:
      'Like-new imported children’s books inspected page-by-page and sterilized with medical-grade UV-C light. Save up to 60% at BabyShalls Malang.',
    keywords: [
      'Preloved Children Books Indonesia',
      'UV Sterilized Preloved Books',
      'Secondhand Imported Kids Books Malang',
    ],
  },
};

function getSingleParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return (val[0] || '').trim();
  return (val || '').trim();
}

export async function generateMetadata({
  searchParams,
}: ShopPageProps): Promise<Metadata> {
  const sp = await searchParams;
  const rawCategory = getSingleParam(sp.category);
  const subCategory = getSingleParam(sp.subCategory);
  const age = getSingleParam(sp.age);
  const q = getSingleParam(sp.q);
  const sort = getSingleParam(sp.sort);
  const condition = getSingleParam(sp.condition);
  const minPrice = getSingleParam(sp.minPrice);
  const maxPrice = getSingleParam(sp.maxPrice);

  const normalizedCategory =
    rawCategory === 'Buku'
      ? 'Books'
      : rawCategory === 'Mainan'
        ? 'Toys'
        : rawCategory;

  const categoryMeta = CATEGORY_SEO_META[normalizedCategory];
  const hasFacetOrSearch = Boolean(
    q || sort || subCategory || age || condition || minPrice || maxPrice
  );

  const canonicalPath = categoryMeta
    ? `/shop?category=${encodeURIComponent(normalizedCategory)}`
    : '/shop';

  if (q) {
    return buildPageMetadata({
      title: `Search Results for "${q}"`,
      description: `Browse BabyShalls catalog results matching "${q}". Curated children's books, Montessori wooden toys, hampers, and UV-C preloved books.`,
      path: canonicalPath,
      noIndex: true,
      follow: true,
    });
  }

  if (categoryMeta) {
    return buildPageMetadata({
      title: categoryMeta.title,
      description: categoryMeta.description,
      path: canonicalPath,
      noIndex: hasFacetOrSearch,
      follow: true,
      keywords: categoryMeta.keywords,
    });
  }

  return buildPageMetadata({
    title: 'Books & Educational Toys Catalog',
    description:
      'Explore our curated collection of children’s books, Montessori wooden toys, gift hampers, and UV-C sanitized preloved books by age and category.',
    path: '/shop',
    noIndex: hasFacetOrSearch,
    follow: true,
    keywords: [
      'BabyShalls Catalog',
      'Children Books Malang',
      'Wooden Toys Indonesia',
      'Gift Hampers Malang',
    ],
  });
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const sp = await searchParams;
  const rawCategory = getSingleParam(sp.category);
  const normalizedCategory =
    rawCategory === 'Buku'
      ? 'Books'
      : rawCategory === 'Mainan'
        ? 'Toys'
        : rawCategory;

  const initialProducts = await getServerStorefrontProducts(100);

  const collectionMeta = CATEGORY_SEO_META[normalizedCategory];
  const pagePath = collectionMeta
    ? `/shop?category=${encodeURIComponent(normalizedCategory)}`
    : '/shop';
  const pageTitle = collectionMeta
    ? collectionMeta.title
    : 'Books & Educational Toys Catalog';
  const pageDescription = collectionMeta
    ? collectionMeta.description
    : 'Curated collection of children’s books, wooden educational toys, gift hampers, and UV-C sanitized preloved items.';

  const listProducts = collectionMeta
    ? initialProducts.filter((p) =>
        p.category.toLowerCase().includes(normalizedCategory.toLowerCase()) ||
        (normalizedCategory === 'Preloved' && (p.isPreloved || p.condition === 'preloved'))
      )
    : initialProducts;

  const breadcrumbItems = collectionMeta
    ? [
        { name: 'Home', path: '/' },
        { name: 'Shop', path: '/shop' },
        { name: normalizedCategory, path: pagePath },
      ]
    : [
        { name: 'Home', path: '/' },
        { name: 'Shop', path: '/shop' },
      ];

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: pageTitle,
          description: pageDescription,
          path: pagePath,
          items: listProducts.slice(0, 24).map((p) => ({
            name: p.title,
            path: `/product/${encodeURIComponent(p.slug || p.id)}`,
          })),
        })}
      />
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbItems)} />
      <ShopView initialProducts={initialProducts} />
    </>
  );
}
