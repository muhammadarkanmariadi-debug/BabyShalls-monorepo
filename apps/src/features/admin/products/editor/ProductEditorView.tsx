'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import type { AdminProduct } from '@/hooks/useAdminDashboard';
import { ProductPreviewCard } from '@/components/admin/ProductPreviewCard';
import { BasicInfoSection } from './BasicInfoSection';
import { ConditionSpecsSection } from './ConditionSpecsSection';
import { ProductEditorSidebar } from './ProductEditorSidebar';
import { SalesVariantsSection } from './SalesVariantsSection';
import { ShippingVisibilitySection } from './ShippingVisibilitySection';
import { useProductEditorForm } from './useProductEditorForm';

interface ProductEditorViewProps {
  editingProduct?: AdminProduct | null;
}

export function ProductEditorView({ editingProduct }: ProductEditorViewProps) {
  return <ProductEditorForm key={editingProduct?.id ?? 'new'} editingProduct={editingProduct} />;
}

function ProductEditorForm({ editingProduct }: ProductEditorViewProps) {
  const editor = useProductEditorForm(editingProduct);
  const { form } = editor;

  return (
    <div className="min-h-screen bg-white text-[#4A2A1C] font-sans">
      <header className="h-[64px] bg-white border-b border-[#E6D2C0] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin?tab=products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5644] hover:text-[#B05A26] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Products</span>
          </Link>
          <span className="text-[#E6D2C0]">/</span>
          <h1 className="font-heading text-base sm:text-lg font-bold text-[#4A2A1C] truncate">
            {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Product'}
          </h1>
        </div>
        <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#FFFBF5] border border-[#E6D2C0] text-[11px] font-semibold text-[#7A5644] tabular-nums">
          Completeness: {editor.qualityChecklist.score}%
        </span>
      </header>

      <form
        id="product-editor-form"
        onSubmit={(e) => {
          e.preventDefault();
          void editor.saveProduct(false);
        }}
        className="w-full px-4 sm:px-6 lg:px-8 pt-6 pb-28 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_300px] gap-6 text-xs"
      >
        <ProductEditorSidebar
          qualityChecklist={editor.qualityChecklist}
          activeSection={editor.activeSection}
          onSelectSection={editor.scrollToSection}
        />

        <div className="min-w-0 space-y-5">
          <BasicInfoSection
            form={form}
            errors={editor.errors}
            categoryChoices={editor.categoryChoices}
            subCategorySuggestions={editor.subCategorySuggestions}
            setField={editor.setField}
            clearFieldError={editor.clearFieldError}
            onSelectCategory={editor.selectCategory}
          />

          <SalesVariantsSection
            form={form}
            errors={editor.errors}
            discountPreview={editor.discountPreview}
            batchPrice={editor.batchPrice}
            batchStock={editor.batchStock}
            batchWeight={editor.batchWeight}
            setBatchPrice={editor.setBatchPrice}
            setBatchStock={editor.setBatchStock}
            setBatchWeight={editor.setBatchWeight}
            setField={editor.setField}
            clearFieldError={editor.clearFieldError}
            onAddVariant={editor.addVariant}
            onUpdateVariant={editor.updateVariant}
            onRemoveVariant={editor.removeVariant}
            onApplyVariantBatch={editor.applyVariantBatch}
          />

          <ConditionSpecsSection
            form={form}
            bookSpecsExpanded={editor.bookSpecsExpanded}
            onToggleBookSpecs={() => editor.setBookSpecsExpanded((p) => !p)}
            setField={editor.setField}
          />

          <ShippingVisibilitySection
            form={form}
            errors={editor.errors}
            numericWeight={editor.numericWeight}
            volumetricWeightGrams={editor.volumetricWeightGrams}
            setField={editor.setField}
            clearFieldError={editor.clearFieldError}
          />
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-[84px]">
            <ProductPreviewCard
              name={form.name}
              authorOrBrand={form.authorOrBrand}
              category={form.category}
              ageGroup={form.ageGroup}
              condition={form.condition}
              prelovedGrade={form.prelovedGrade}
              coverImage={form.images[0]}
              price={editor.numericPrice}
              originalPrice={editor.numericOrigPrice}
              stock={editor.numericStock}
              isNewArrival={form.isNewArrival}
              isBestSeller={form.isBestSeller}
              weightGrams={editor.numericWeight}
            />
          </div>
        </aside>
      </form>

      <div className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E6D2C0] shadow-[0_-4px_16px_rgba(74,42,28,0.06)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <span className="hidden sm:inline text-xs text-[#7A5644]">
            Listing completeness:{' '}
            <strong className="font-bold text-[#4A2A1C] tabular-nums">
              {editor.qualityChecklist.score}%
            </strong>
          </span>

          <div className="flex items-center gap-2.5 ml-auto">
            <Link
              href="/admin?tab=products"
              className="h-9 px-4 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-xs font-semibold text-[#4A2A1C] inline-flex items-center justify-center transition-colors"
            >
              Cancel
            </Link>
            {!editingProduct && (
              <button
                type="button"
                disabled={editor.isSaving}
                onClick={() => void editor.saveProduct(true)}
                className="h-9 px-4 rounded-md border border-[#B05A26] bg-[#FFFBF5] hover:bg-[#FBE6D8] text-xs font-semibold text-[#B05A26] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
              >
                <span>Save &amp; Add Another</span>
              </button>
            )}
            <button
              type="submit"
              form="product-editor-form"
              disabled={editor.isSaving}
              className="h-9 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
            >
              {editor.isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>
                {editor.isSaving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Save & Publish'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

