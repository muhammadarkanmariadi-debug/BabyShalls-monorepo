'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  type AdminProduct,
  type AdminProductPayload,
  type ProductVariant,
  useCreateAdminProduct,
  useUpdateAdminProduct,
} from '@/hooks/useAdminDashboard';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { stripHtmlTags } from '@/lib/rich-text';
import {
  type ProductEditorFormState,
  MAIN_CATEGORIES,
  SUBCATEGORY_SUGGESTIONS,
  buildInitialProductEditorState,
} from './constants';

export type { ProductEditorFormState };
export { buildInitialProductEditorState };

export function useProductEditorForm(editingProduct?: AdminProduct | null) {
  const router = useRouter();
  const createMutation = useCreateAdminProduct();
  const updateMutation = useUpdateAdminProduct();
  const initial = useMemo(() => buildInitialProductEditorState(editingProduct), [editingProduct]);

  const [form, setForm] = useState<ProductEditorFormState>(initial);
  const [batchPrice, setBatchPrice] = useState('');
  const [batchStock, setBatchStock] = useState('');
  const [batchWeight, setBatchWeight] = useState('');
  const [activeSection, setActiveSection] = useState('sec-basic');
  const [bookSpecsExpanded, setBookSpecsExpanded] = useState(
    Boolean(initial.category === 'Books' || initial.category === 'Preloved' || initial.publisher || initial.isbn || initial.pages)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = useCallback(<K extends keyof ProductEditorFormState>(key: K, value: ProductEditorFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const clearFieldError = useCallback((field: string) => {
    setErrors((prev) => ({ ...prev, [field]: '' }));
  }, []);

  const categoryChoices = useMemo(
    () => (MAIN_CATEGORIES as readonly string[]).includes(form.category) ? [...MAIN_CATEGORIES] : [form.category, ...MAIN_CATEGORIES],
    [form.category]
  );

  const subCategorySuggestions = useMemo(
    () => SUBCATEGORY_SUGGESTIONS[form.category] || SUBCATEGORY_SUGGESTIONS.Books,
    [form.category]
  );

  const numericPrice = Number(form.price) || 0;
  const numericOrigPrice = form.originalPrice ? Number(form.originalPrice) : null;
  const numericStock = form.condition === 'PRELOVED' ? 1 : Number(form.stock) || 0;
  const numericWeight = Number(form.weight) || 0;
  const plainDescLength = stripHtmlTags(form.description).length;

  const discountPreview = useMemo(() => {
    if (!numericOrigPrice || numericPrice <= 0) return null;
    if (numericOrigPrice <= numericPrice) return { valid: false, pct: 0, savings: 0 };
    const savings = numericOrigPrice - numericPrice;
    return { valid: true, pct: Math.round((savings / numericOrigPrice) * 100), savings };
  }, [numericOrigPrice, numericPrice]);

  const volumetricWeightGrams = useMemo(() => {
    const l = Number(form.lengthCm);
    const w = Number(form.widthCm);
    const h = Number(form.heightCm);
    if (!Number.isFinite(l) || !Number.isFinite(w) || !Number.isFinite(h) || l <= 0 || w <= 0 || h <= 0) return null;
    return Math.ceil(((l * w * h) / 6000) * 1000);
  }, [form.lengthCm, form.widthCm, form.heightCm]);

  const qualityChecklist = useMemo(() => {
    const items = [
      { key: 'photos', label: 'Cover photo added', done: form.images.length > 0 },
      { key: 'name', label: 'Descriptive name (10+ chars)', done: form.name.trim().length >= 10 },
      { key: 'category', label: 'Main category set', done: Boolean(form.category.trim()) },
      { key: 'description', label: 'Rich description (30+ chars)', done: plainDescLength >= 30 },
      { key: 'price', label: 'Selling price > Rp 0', done: numericPrice > 0 },
      { key: 'weight', label: 'Shipping weight >= 1g', done: numericWeight >= 1 },
    ];
    return { items, score: Math.round((items.filter((i) => i.done).length / items.length) * 100) };
  }, [form.images.length, form.name, form.category, plainDescLength, numericPrice, numericWeight]);

  const selectCategory = (nextCat: string) => {
    setField('category', nextCat);
    clearFieldError('category');
    if (nextCat === 'Books' || nextCat === 'Preloved') setBookSpecsExpanded(true);
  };

  const addVariant = () => {
    setField('variants', [
      ...form.variants,
      { name: '', price: Number(form.price) || 0, stock: Number(form.stock) || 1, weight: Number(form.weight) || 300 },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setField('variants', form.variants.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeVariant = (idx: number) => {
    setField('variants', form.variants.filter((_, i) => i !== idx));
  };

  const applyVariantBatch = () => {
    if (form.variants.length === 0) return;
    setField('variants', form.variants.map((v) => ({
      ...v,
      price: batchPrice ? Number(batchPrice) : v.price,
      stock: batchStock ? Number(batchStock) : v.stock,
      weight: batchWeight ? Number(batchWeight) : v.weight,
    })));
    toast.success('Batch pricing & stock applied to all variants.');
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const saveProduct = async (createAnother: boolean) => {
    const nextErrors: Record<string, string> = {};
    const validPrice = Number(form.price);
    const validOrigPrice = form.originalPrice ? Number(form.originalPrice) : null;
    const validStock = form.condition === 'PRELOVED' ? 1 : Number(form.stock);
    const validWeight = Number(form.weight);

    if (form.name.trim().length < 2) nextErrors.name = 'Product name must be at least 2 characters.';
    if (!Number.isFinite(validPrice) || validPrice <= 0) nextErrors.price = 'Selling price must be greater than Rp 0.';
    if (validOrigPrice !== null && validOrigPrice <= validPrice) nextErrors.originalPrice = 'Original price must be greater than selling price.';
    if (!Number.isFinite(validStock) || validStock < 0) nextErrors.stock = 'Stock cannot be negative.';
    if (!Number.isFinite(validWeight) || validWeight < 1 || validWeight > 50000) nextErrors.weight = 'Shipping weight must be between 1 and 50,000 grams.';
    if (plainDescLength > 3000) nextErrors.description = 'Description cannot exceed 3,000 characters.';
    if (form.hasVariants) {
      const active = form.variants.filter((v) => v.name.trim() || v.price > 0);
      if (active.length === 0) nextErrors.variants = 'Add at least one variant or turn off Variations.';
      else if (active.some((v) => !v.name.trim() || v.price <= 0 || v.weight < 1)) nextErrors.variants = 'Every variant requires a name, price > 0, and weight >= 1g.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    const payload: AdminProductPayload = {
      name: form.name.trim(),
      sku: form.sku.trim() || null,
      authorOrBrand: form.authorOrBrand.trim() || null,
      description: plainDescLength > 0 ? form.description.trim() : `<p>${form.name.trim()} — curated by BabyShalls Malang.</p>`,
      images: form.images.length > 0 ? form.images : ['/images/placeholder-book.jpg'],
      condition: form.condition,
      prelovedGrade: form.condition === 'PRELOVED' ? form.prelovedGrade : null,
      conditionNote: form.condition === 'PRELOVED' ? form.conditionNote.trim() || null : null,
      variants: form.hasVariants ? form.variants.filter((v) => v.name.trim()) : null,
      publisher: form.publisher.trim() || null,
      isbn: form.isbn.trim() || null,
      pages: form.pages ? Number(form.pages) : null,
      category: form.category.trim(),
      subCategory: form.subCategory.trim() || null,
      ageGroup: form.ageGroup,
      price: validPrice,
      originalPrice: validOrigPrice,
      stock: Math.max(0, Math.floor(validStock)),
      weight: Math.max(1, Math.floor(validWeight)),
      dimensions: form.lengthCm || form.widthCm || form.heightCm
        ? { lengthCm: form.lengthCm ? Number(form.lengthCm) : null, widthCm: form.widthCm ? Number(form.widthCm) : null, heightCm: form.heightCm ? Number(form.heightCm) : null }
        : null,
      features: form.features.map((item) => item.trim()).filter(Boolean),
      isFeatured: form.isFeatured, isNewArrival: form.isNewArrival, isBestSeller: form.isBestSeller,
    };

    try {
      if (editingProduct) {
        await updateMutation.mutateAsync({ id: editingProduct.id, ...payload });
        toast.success(`Product "${payload.name}" updated.`);
        router.push('/admin?tab=products');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`Product "${payload.name}" published to catalog.`);
        if (createAnother) {
          setForm(buildInitialProductEditorState(null));
          setBatchPrice(''); setBatchStock(''); setBatchWeight(''); setErrors({});
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          router.push('/admin?tab=products');
        }
      }
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to save product.'));
    }
  };

  return {
    form, setField, clearFieldError, errors, activeSection, bookSpecsExpanded, setBookSpecsExpanded,
    batchPrice, setBatchPrice, batchStock, setBatchStock, batchWeight, setBatchWeight,
    categoryChoices, subCategorySuggestions, numericPrice, numericOrigPrice, numericStock, numericWeight,
    discountPreview, volumetricWeightGrams, qualityChecklist,
    isSaving: createMutation.isPending || updateMutation.isPending,
    selectCategory, addVariant, updateVariant, removeVariant, applyVariantBatch, scrollToSection, saveProduct,
  };
}
