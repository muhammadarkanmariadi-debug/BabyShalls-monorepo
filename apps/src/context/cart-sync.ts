import type { CartItem, GiftWrappingState, Product } from '@/types';

export interface CartContextType {
  items: CartItem[];
  isHydrated: boolean;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, delta: number) => void;
  clearCart: () => void;
  totalItemsCount: number;
  subtotal: number;
  giftWrapping: GiftWrappingState;
  updateGiftWrapping: (updates: Partial<GiftWrappingState>) => void;
  giftWrappingCost: number;
  grandTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  openCart: () => void;
  toastMessage: string | null;
  dismissToast: () => void;
  showToast: (msg: string) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  isStoreInfoOpen: boolean;
  setIsStoreInfoOpen: (open: boolean) => void;
  isWorkshopModalOpen: boolean;
  setIsWorkshopModalOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  generateWhatsAppOrderUrl: (details: {
    customerName: string;
    deliveryMethod: string;
    deliveryAddress?: string;
    customerPhone?: string;
  }) => string;
}

export function toCartSyncPayload(items: CartItem[]): Array<{ productId: string; quantity: number }> {
  return items
    .filter((item) => Boolean(item.product?.id) && item.quantity > 0)
    .map((item) => ({
      productId: item.product.id,
      quantity: Math.max(1, Math.floor(item.quantity)),
    }));
}

export function mergeGuestAndServerCart(
  localItems: CartItem[],
  serverItems: CartItem[]
): CartItem[] {
  const merged = new Map<string, CartItem>();

  for (const sItem of serverItems) {
    if (!sItem.product?.id || sItem.quantity <= 0) continue;
    const maxStock =
      typeof sItem.product.stock === 'number' && Number.isFinite(sItem.product.stock)
        ? Math.max(0, sItem.product.stock)
        : null;
    if (maxStock === 0) continue;
    const qty = maxStock !== null ? Math.min(sItem.quantity, maxStock) : sItem.quantity;
    merged.set(sItem.product.id, { product: sItem.product, quantity: qty });
  }

  for (const lItem of localItems) {
    if (!lItem.product?.id || lItem.quantity <= 0) continue;
    const existing = merged.get(lItem.product.id);
    const refProduct = existing ? existing.product : lItem.product;
    const maxStock =
      typeof refProduct.stock === 'number' && Number.isFinite(refProduct.stock)
        ? Math.max(0, refProduct.stock)
        : null;
    if (maxStock === 0) continue;
    const combinedQty = (existing?.quantity ?? 0) + lItem.quantity;
    const cappedQty = maxStock !== null ? Math.min(combinedQty, maxStock) : combinedQty;
    merged.set(lItem.product.id, { product: refProduct, quantity: cappedQty });
  }

  return Array.from(merged.values());
}
