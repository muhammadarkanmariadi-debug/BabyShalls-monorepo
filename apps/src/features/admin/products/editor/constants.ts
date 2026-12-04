import type {
  AdminProduct,
  PrismaAgeGroup,
  ProductCondition,
  ProductVariant,
} from '@/hooks/useAdminDashboard';
import {
  MAIN_CATEGORIES,
  SUBCATEGORY_SUGGESTIONS,
  AGE_GROUP_OPTIONS,
  PRELOVED_GRADES,
} from '@/lib/domain/catalog-taxonomy';
import { plainTextToRichHtml } from '@/lib/rich-text';
import type { RichTextTemplate } from '@/components/admin/RichTextEditor';

export { MAIN_CATEGORIES, SUBCATEGORY_SUGGESTIONS, AGE_GROUP_OPTIONS, PRELOVED_GRADES };

export const HIGHLIGHT_PRESETS = [
  'Thick tear-resistant board book pages',
  'Non-toxic water-based child-safe paint',
  'Montessori-inspired sensory learning',
  'UV-C sanitized & page-by-page inspected',
  'Complimentary gift wrap available',
];

export const DESCRIPTION_TEMPLATES: RichTextTemplate[] = [
  {
    label: 'Curated Book',
    html: '<h2>About This Book</h2><p>Carefully selected at BabyShalls Boutique Malang to nurture early reading curiosity and bonding moments.</p><h3>Why Parents Love It</h3><ul><li>Engaging illustrations suited for young readers</li><li>Encourages vocabulary growth and imagination</li></ul>',
  },
  {
    label: 'Wooden Toy',
    html: '<h2>About This Wooden Toy</h2><p>Handpicked Montessori-inspired wooden toy crafted for open-ended tactile play and motor skill development.</p><h3>Safety &amp; Craftsmanship</h3><ul><li>Smooth rounded edges finished with water-based child-safe paint</li><li>Supports hand-eye coordination and focus</li></ul>',
  },
  {
    label: 'Preloved Item',
    html: '<h2>Curator&rsquo;s Quality Note</h2><p>Authentic preloved edition inspected page-by-page by the BabyShalls curation team in Kota Malang.</p><h3>Hygiene &amp; Inspection</h3><ul><li>Cleaned and UV-C sterilized prior to listing</li><li>Securely wrapped for nationwide delivery</li></ul>',
  },
];

export const EDITOR_SECTIONS = [
  { id: 'sec-basic', label: 'Basic Information' },
  { id: 'sec-sales', label: 'Sales & Variants' },
  { id: 'sec-specs', label: 'Condition & Specs' },
  { id: 'sec-shipping', label: 'Shipping' },
  { id: 'sec-visibility', label: 'Visibility' },
];

export function normalizeGrade(raw?: string | null): string {
  if (!raw) return 'Like New';
  const low = raw.toLowerCase();
  if (low.includes('seperti baru')) return 'Like New';
  if (low.includes('sangat baik')) return 'Very Good';
  if (low.includes('baik')) return 'Good';
  return raw;
}

export interface ProductEditorFormState {
  name: string;
  authorOrBrand: string;
  sku: string;
  description: string;
  images: string[];
  condition: ProductCondition;
  prelovedGrade: string;
  conditionNote: string;
  hasVariants: boolean;
  variants: ProductVariant[];
  publisher: string;
  isbn: string;
  pages: string;
  category: string;
  subCategory: string;
  ageGroup: PrismaAgeGroup;
  price: string;
  originalPrice: string;
  stock: string;
  weight: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  features: string[];
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
}

export function buildInitialProductEditorState(
  editingProduct?: AdminProduct | null
): ProductEditorFormState {
  if (!editingProduct) {
    return {
      name: '', authorOrBrand: '', sku: '', description: '', images: [],
      condition: 'NEW', prelovedGrade: 'Like New', conditionNote: '',
      hasVariants: false, variants: [], publisher: '', isbn: '', pages: '',
      category: 'Books', subCategory: '', ageGroup: 'ALL_AGES',
      price: '', originalPrice: '', stock: '10', weight: '350',
      lengthCm: '', widthCm: '', heightCm: '', features: [],
      isFeatured: false, isNewArrival: true, isBestSeller: false,
    };
  }
  const nextVars = Array.isArray(editingProduct.variants) ? editingProduct.variants : [];
  return {
    name: editingProduct.name,
    authorOrBrand: editingProduct.authorOrBrand || '',
    sku: editingProduct.sku || '',
    description: editingProduct.description ? plainTextToRichHtml(editingProduct.description) : '',
    images: Array.isArray(editingProduct.images) ? editingProduct.images : [],
    condition: editingProduct.condition || 'NEW',
    prelovedGrade: normalizeGrade(editingProduct.prelovedGrade),
    conditionNote: editingProduct.conditionNote || '',
    hasVariants: nextVars.length > 0,
    variants: nextVars,
    publisher: editingProduct.publisher || '',
    isbn: editingProduct.isbn || '',
    pages: editingProduct.pages ? String(editingProduct.pages) : '',
    category: editingProduct.category || 'Books',
    subCategory: editingProduct.subCategory || '',
    ageGroup: editingProduct.ageGroup || 'ALL_AGES',
    price: String(editingProduct.price),
    originalPrice: editingProduct.originalPrice ? String(editingProduct.originalPrice) : '',
    stock: String(editingProduct.stock),
    weight: String(editingProduct.weight || 300),
    lengthCm: editingProduct.dimensions?.lengthCm ? String(editingProduct.dimensions.lengthCm) : '',
    widthCm: editingProduct.dimensions?.widthCm ? String(editingProduct.dimensions.widthCm) : '',
    heightCm: editingProduct.dimensions?.heightCm ? String(editingProduct.dimensions.heightCm) : '',
    features: Array.isArray(editingProduct.features) ? editingProduct.features.filter(Boolean) : [],
    isFeatured: Boolean(editingProduct.isFeatured),
    isNewArrival: Boolean(editingProduct.isNewArrival),
    isBestSeller: Boolean(editingProduct.isBestSeller),
  };
}
