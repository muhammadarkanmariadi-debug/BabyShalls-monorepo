'use client';

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Product, CartItem, GiftWrappingState } from '../types';
import { hasCustomerToken } from '../lib/auth-storage';
import { fetchAccountCart, syncAccountCart } from '../services/account.service';
import { type CartContextType, mergeGuestAndServerCart, toCartSyncPayload } from './cart-sync';
import { GIFT_PRICES, initialGiftWrapping, buildWhatsAppOrderUrl } from './cart-whatsapp';

export { GIFT_PRICES };

const CartContext = createContext<CartContextType | undefined>(undefined);

function readLocalCart(): CartItem[] {
  try {
    const saved = localStorage.getItem('babyshalls_cart');
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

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
  const wasLoggedInRef = useRef(false);

  const persistServerCart = (nextItems: CartItem[]) => {
    if (!hasCustomerToken()) return;
    void syncAccountCart(toCartSyncPayload(nextItems)).catch(() => {
      // Non-blocking background sync fallback
    });
  };

  const openCart = () => router.push('/cart');
  const dismissToast = () => setToastMessage(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    toast(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 4000);
  };

  useEffect(() => {
    let cancelled = false;
    const syncOnAuth = async (isLoginTransition: boolean) => {
      const localItems = readLocalCart();
      if (!hasCustomerToken()) {
        wasLoggedInRef.current = false;
        if (!cancelled) {
          setItems(localItems);
          setIsHydrated(true);
        }
        return;
      }
      wasLoggedInRef.current = true;
      try {
        const serverItems = await fetchAccountCart();
        if (cancelled) return;
        const resolved = isLoginTransition
          ? mergeGuestAndServerCart(localItems, serverItems)
          : serverItems.length > 0 || localItems.length === 0
            ? serverItems
            : localItems;
        setItems(resolved);
        localStorage.setItem('babyshalls_cart', JSON.stringify(resolved));
        if (isLoginTransition && localItems.length > 0) {
          await syncAccountCart(toCartSyncPayload(resolved));
        }
      } catch {
        if (!cancelled) setItems(localItems);
      } finally {
        if (!cancelled) setIsHydrated(true);
      }
    };

    queueMicrotask(() => {
      if (!cancelled) void syncOnAuth(false);
    });

    const handleAuthChange = () => {
      const nowLoggedIn = hasCustomerToken();
      if (nowLoggedIn && !wasLoggedInRef.current) void syncOnAuth(true);
      else if (!nowLoggedIn) wasLoggedInRef.current = false;
    };

    window.addEventListener('babyshalls-auth-changed', handleAuthChange);
    return () => {
      cancelled = true;
      window.removeEventListener('babyshalls-auth-changed', handleAuthChange);
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem('babyshalls_cart', JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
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
      let next: CartItem[];
      if (existing) {
        const nextQty = existing.quantity + quantity;
        if (maxStock !== null && nextQty > maxStock) {
          cappedReached = true;
          next = prev.map((item) =>
            item.product.id === product.id ? { ...item, product, quantity: maxStock } : item
          );
        } else {
          next = prev.map((item) =>
            item.product.id === product.id ? { ...item, product, quantity: nextQty } : item
          );
        }
      } else {
        const initialQty = maxStock !== null ? Math.min(quantity, maxStock) : quantity;
        if (maxStock !== null && quantity > maxStock) cappedReached = true;
        next = [...prev, { product, quantity: initialQty }];
      }
      persistServerCart(next);
      return next;
    });

    showToast(
      cappedReached && maxStock !== null
        ? `Only ${maxStock} left in stock for ${product.title}.`
        : `${product.title} added to shopping bag.`
    );
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.product.id !== productId);
      persistServerCart(next);
      return next;
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    let stockLimitHit: { title: string; maxStock: number } | null = null;
    setItems((prev) => {
      const next = prev
        .map((item) => {
          if (item.product.id !== productId) return item;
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
        })
        .filter(Boolean) as CartItem[];
      persistServerCart(next);
      return next;
    });
    if (stockLimitHit) {
      const hit = stockLimitHit as { title: string; maxStock: number };
      showToast(`Maximum available stock for ${hit.title} is ${hit.maxStock}.`);
    }
  };

  const clearCart = () => {
    setItems([]);
    setGiftWrapping(initialGiftWrapping);
    persistServerCart([]);
  };

  const updateGiftWrapping = (updates: Partial<GiftWrappingState>) => {
    setGiftWrapping((prev) => ({ ...prev, ...updates }));
  };

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const giftWrappingCost =
    (giftWrapping.birthdayCard ? GIFT_PRICES.birthdayCard : 0) +
    (giftWrapping.customRibbon ? GIFT_PRICES.customRibbon : 0) +
    (giftWrapping.signatureBox ? GIFT_PRICES.signatureBox : 0);
  const grandTotal = subtotal + giftWrappingCost;

  const generateWhatsAppOrderUrl = (details: {
    customerName: string;
    deliveryMethod: string;
    deliveryAddress?: string;
    customerPhone?: string;
  }) =>
    buildWhatsAppOrderUrl({ items, subtotal, giftWrapping, giftWrappingCost, grandTotal, ...details });

  return (
    <CartContext.Provider
      value={{
        items, isHydrated, addToCart, removeFromCart, updateQuantity, clearCart,
        totalItemsCount, subtotal, giftWrapping, updateGiftWrapping,
        giftWrappingCost, grandTotal, isCartOpen, setIsCartOpen, openCart,
        toastMessage, dismissToast, showToast, quickViewProduct, setQuickViewProduct,
        isStoreInfoOpen, setIsStoreInfoOpen, isWorkshopModalOpen, setIsWorkshopModalOpen,
        searchQuery, setSearchQuery, generateWhatsAppOrderUrl,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
