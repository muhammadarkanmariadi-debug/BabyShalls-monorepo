'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Product, CartItem, GiftWrappingState } from '../types';
import {
  GIFT_PRICES,
  initialGiftWrapping,
  buildWhatsAppOrderUrl,
} from './cart-whatsapp';

export { GIFT_PRICES };

interface CartContextType {
  items: CartItem[];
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

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [giftWrapping, setGiftWrapping] = useState<GiftWrappingState>(initialGiftWrapping);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isStoreInfoOpen, setIsStoreInfoOpen] = useState(false);
  const [isWorkshopModalOpen, setIsWorkshopModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const openCart = () => {
    router.push('/cart');
  };
  const dismissToast = () => setToastMessage(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 4000);
  };

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = localStorage.getItem('babyshalls_cart');
        if (saved) {
          setItems(JSON.parse(saved));
        }
      } catch {
        // Ignore fallback
      }
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem('babyshalls_cart', JSON.stringify(items));
    } catch {
      // Ignore fallback
    }
  }, [items, isHydrated]);

  const addToCart = (product: Product, quantity = 1) => {
    const maxStock =
      typeof product.stock === 'number' && Number.isFinite(product.stock)
        ? Math.max(0, product.stock)
        : null;

    if (maxStock !== null && maxStock <= 0) {
      showToast(`${product.title} is currently out of stock.`);
      return;
    }

    let cappedReached = false;
    setItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = existing.quantity + quantity;
        if (maxStock !== null && nextQty > maxStock) {
          cappedReached = true;
          return prev.map((item) =>
            item.product.id === product.id ? { ...item, product, quantity: maxStock } : item
          );
        }
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, product, quantity: nextQty } : item
        );
      }

      const initialQty = maxStock !== null ? Math.min(quantity, maxStock) : quantity;
      if (maxStock !== null && quantity > maxStock) {
        cappedReached = true;
      }
      return [...prev, { product, quantity: initialQty }];
    });

    if (cappedReached && maxStock !== null) {
      showToast(`Only ${maxStock} left in stock for ${product.title}.`);
    } else {
      showToast(`${product.title} added to shopping bag.`);
    }
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    let stockLimitHit: { title: string; maxStock: number } | null = null;
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const maxStock =
              typeof item.product.stock === 'number' && Number.isFinite(item.product.stock)
                ? Math.max(0, item.product.stock)
                : null;
            const rawNext = item.quantity + delta;
            if (rawNext <= 0) return null;
            if (delta > 0 && maxStock !== null && rawNext > maxStock) {
              stockLimitHit = { title: item.product.title, maxStock };
              return { ...item, quantity: Math.max(1, maxStock) };
            }
            return { ...item, quantity: rawNext };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
    if (stockLimitHit) {
      const hit = stockLimitHit as { title: string; maxStock: number };
      showToast(`Maximum available stock for ${hit.title} is ${hit.maxStock}.`);
    }
  };

  const clearCart = () => {
    setItems([]);
    setGiftWrapping(initialGiftWrapping);
  };

  const updateGiftWrapping = (updates: Partial<GiftWrappingState>) => {
    setGiftWrapping((prev) => ({ ...prev, ...updates }));
  };

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  let giftWrappingCost = 0;
  if (giftWrapping.birthdayCard) giftWrappingCost += GIFT_PRICES.birthdayCard;
  if (giftWrapping.customRibbon) giftWrappingCost += GIFT_PRICES.customRibbon;
  if (giftWrapping.signatureBox) giftWrappingCost += GIFT_PRICES.signatureBox;

  const grandTotal = subtotal + giftWrappingCost;

  const generateWhatsAppOrderUrl = (details: {
    customerName: string;
    deliveryMethod: string;
    deliveryAddress?: string;
    customerPhone?: string;
  }) =>
    buildWhatsAppOrderUrl({
      items,
      subtotal,
      giftWrapping,
      giftWrappingCost,
      grandTotal,
      ...details,
    });

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItemsCount,
        subtotal,
        giftWrapping,
        updateGiftWrapping,
        giftWrappingCost,
        grandTotal,
        isCartOpen,
        setIsCartOpen,
        openCart,
        toastMessage,
        dismissToast,
        showToast,
        quickViewProduct,
        setQuickViewProduct,
        isStoreInfoOpen,
        setIsStoreInfoOpen,
        isWorkshopModalOpen,
        setIsWorkshopModalOpen,
        searchQuery,
        setSearchQuery,
        generateWhatsAppOrderUrl,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
