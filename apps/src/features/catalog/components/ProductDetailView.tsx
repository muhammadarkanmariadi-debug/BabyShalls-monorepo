'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { BackButton } from '@/components/common/BackButton';
import { WireProductCard } from '@/components/common/WireProductCard';
import { HampersBanner } from '@/components/home/HampersBanner';
import { ProductGallery } from '@/features/catalog/components/ProductGallery';
import { ProductInfoAccordion } from '@/features/catalog/components/ProductInfoAccordion';
import { ProductPurchasePanel } from '@/features/catalog/components/ProductPurchasePanel';
import {
  buildProductGalleryImages,
  getRelatedProducts,
} from '@/features/catalog/utils/product-helpers';
import { hasCustomerToken } from '@/lib/auth-storage';
import { useAccountWishlist, useUpdateAccountWishlist } from '@/hooks/useAccount';
import { useProductBySlug, useStorefrontProducts } from '@/hooks/useProducts';
import { useCart } from '@/context/CartContext';
import type { Product } from '@/types';

const emptySubscribe = () => () => {};

interface ProductDetailViewProps {
  initialProduct?: Product;
  initialRelatedProducts?: Product[];
}

export function ProductDetailView({
  initialProduct,
  initialRelatedProducts = [],
}: ProductDetailViewProps) {
  const params = useParams();
  const router = useRouter();
  const { addToCart } = useCart();

  const id = typeof params?.id === 'string' ? params.id : '';

  const { data: detailData, isLoading: isDetailLoading } = useProductBySlug(id, initialProduct);
  const { products: storefrontProducts } = useStorefrontProducts(
    undefined,
    initialRelatedProducts.length === 0 || !initialProduct
  );
  const hasCustomerSession = useSyncExternalStore(
    emptySubscribe,
    () => hasCustomerToken(),
    () => false
  );
  const { data: wishlistIds = [] } = useAccountWishlist(hasCustomerSession);
  const updateWishlistMutation = useUpdateAccountWishlist();

  const product: Product | undefined = useMemo(() => {
    if (detailData?.product) return detailData.product;
    if (initialProduct) return initialProduct;
    return storefrontProducts.find(
      (p) => p.id === id || p.slug === id || p.id.toLowerCase() === id.toLowerCase()
    );
  }, [detailData, initialProduct, storefrontProducts, id]);

  const [selectedImageState, setSelectedImageState] = useState<{ key: string; url: string } | null>(null);
  const defaultProductImage = product?.coverImage || product?.images?.[0] || '/images/prod-boardbook.jpg';
  const productKey = product?.id || '';
  const selectedImage =
    selectedImageState && selectedImageState.key === productKey
      ? selectedImageState.url
      : defaultProductImage;
  const [selectedFormat, setSelectedFormat] = useState('Board Book');
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);

  const isWishlisted = Boolean(product?.id && wishlistIds.includes(product.id));

  const handleToggleWishlist = async () => {
    if (!product?.id) return;
    if (!hasCustomerSession) {
      toast.error('Please sign in to save items to your wishlist.');
      router.push(`/login?redirect=/product/${encodeURIComponent(product.slug || product.id)}`);
      return;
    }
    const nextIds = isWishlisted
      ? wishlistIds.filter((wid) => wid !== product.id)
      : [...wishlistIds, product.id];
    try {
      await updateWishlistMutation.mutateAsync(nextIds);
      toast.success(isWishlisted ? 'Removed from wishlist.' : 'Saved to wishlist.');
    } catch {
      toast.error('Could not update wishlist. Please try again.');
    }
  };

  const productId = product?.id;
  const productCategory = product?.category;
  const productAgeGroup = product?.ageGroup;

  const relatedProducts = useMemo(
    () =>
      getRelatedProducts(
        productId,
        productCategory,
        productAgeGroup,
        storefrontProducts,
        initialRelatedProducts
      ),
    [initialRelatedProducts, storefrontProducts, productId, productCategory, productAgeGroup]
  );

  if (isDetailLoading && !product) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-between">
        <div className="max-w-4xl mx-auto px-4 py-24 text-center text-[#7A5644]">
          Loading product details...
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-between">
        <div className="max-w-4xl mx-auto px-4 py-24 text-center">
          <p className="text-2xl font-medium text-[#4A2A1C]">Product Not Found</p>
          <Link href="/shop" className="mt-4 inline-block text-sm text-[#B05A26] underline">
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const galleryImages = buildProductGalleryImages(product);

  const isPreloved = product.category === 'Preloved Item' || product.condition === 'preloved';
  const isOutOfStock = product.stock !== undefined ? product.stock <= 0 : product.inStock === false;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity);
    router.push('/checkout');
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <BackButton fallbackUrl="/shop" label="Back to Catalog" />

      <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-5">
        <nav aria-label="Breadcrumb" className="overflow-x-auto whitespace-nowrap">
          <ol className="flex items-center gap-2 text-[13px] text-[#7A5644]">
            <li>
              <Link href="/" className="hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/shop" className="hover:underline">
                Shop
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/shop?category=${encodeURIComponent(product.category)}`}
                className="hover:underline"
              >
                {product.category}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-[#4A2A1C] truncate max-w-xs">
              {product.title}
            </li>
          </ol>
        </nav>
      </div>

      <section className="pb-16 max-w-[1200px] w-full mx-auto px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-14 items-start">
          <ProductGallery
            title={product.title}
            galleryImages={galleryImages}
            selectedImage={selectedImage}
            onSelectImage={(url) => setSelectedImageState({ key: productKey, url })}
            discountPercent={product.discountPercent}
            isOutOfStock={isOutOfStock}
            isPreloved={isPreloved}
          />

          <div className="flex-1 w-full flex flex-col">
            <ProductPurchasePanel
              product={product}
              isPreloved={isPreloved}
              isOutOfStock={isOutOfStock}
              selectedFormat={selectedFormat}
              onSelectFormat={setSelectedFormat}
              quantity={quantity}
              onQuantityChange={setQuantity}
              isAdded={isAdded}
              isWishlisted={isWishlisted}
              isWishlistPending={updateWishlistMutation.isPending}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onToggleWishlist={() => void handleToggleWishlist()}
            />
            <ProductInfoAccordion product={product} />
          </div>
        </div>
      </section>

      <section className="bg-[#FFFBF5] py-14 border-t border-[#F2E4D6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-medium text-[#4A2A1C] tracking-tight">You May Also Like</h2>
            <Link href="/shop" className="text-sm font-medium text-[#B05A26] hover:underline">
              View All Products →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
            {relatedProducts.map((rel) => (
              <WireProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </div>
      </section>

      <HampersBanner />
    </div>
  );
}
