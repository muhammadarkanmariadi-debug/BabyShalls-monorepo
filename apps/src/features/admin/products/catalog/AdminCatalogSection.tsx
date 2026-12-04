'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  type AdminProduct,
  useAdminProducts,
  useDeleteAdminProduct,
  useUpdateAdminProduct,
} from '@/hooks/useAdminDashboard';
import { extractApiError } from '@/lib/axios';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminConfirmDialog } from '@/components/admin/ui/AdminConfirmDialog';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { CsvExportButton } from '@/components/admin/ui/CsvExportButton';
import { CsvImportPreviewModal } from '@/components/admin/ui/CsvImportPreviewModal';
import { SellerStatusTabs } from '@/components/admin/ui/SellerStatusTabs';
import { ViewModeToggle } from '@/components/admin/ui/ViewModeToggle';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { MAIN_CATEGORIES } from './catalog-badges';
import { CatalogGridCards } from './CatalogGridCards';
import { CatalogListTable } from './CatalogListTable';

interface AdminCatalogSectionProps {
  enabled: boolean;
  initialStockFilter?: string;
}

export function AdminCatalogSection({
  enabled,
  initialStockFilter = 'ALL',
}: AdminCatalogSectionProps) {
  const { data: products = [], isLoading, isError, error, refetch } = useAdminProducts(enabled);
  const updateMutation = useUpdateAdminProduct();
  const deleteMutation = useDeleteAdminProduct();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState(initialStockFilter || 'ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<AdminProduct | null>(null);

  const stockCounts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    for (const p of products) {
      if (p.stock > 5) inStock += 1;
      else if (p.stock > 0) lowStock += 1;
      else outOfStock += 1;
    }
    return { all: products.length, inStock, lowStock, outOfStock };
  }, [products]);

  const categoryOptions = useMemo(() => {
    const merged = new Set<string>(MAIN_CATEGORIES);
    for (const p of products) {
      if (p.category) merged.add(p.category);
    }
    return Array.from(merged).map((c) => ({ label: c, value: c }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (stockFilter === 'IN_STOCK' && p.stock <= 5) return false;
      if (stockFilter === 'LOW_STOCK' && (p.stock <= 0 || p.stock > 5)) return false;
      if (stockFilter === 'OUT_OF_STOCK' && p.stock !== 0) return false;
      if (q) {
        const match =
          p.name.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.authorOrBrand || '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'stock_asc') return a.stock - b.stock;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return 0;
    });
  }, [products, search, categoryFilter, stockFilter, sortBy]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(filteredProducts, 12);

  const hasActiveFilters = Boolean(search || categoryFilter !== 'ALL' || stockFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setStockFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  const handleAdjustStock = async (id: string, nextStock: number) => {
    setAdjustingId(id);
    try {
      await updateMutation.mutateAsync({ id, stock: Math.max(0, nextStock) });
      toast.success('Stock updated.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update stock.'));
    } finally {
      setAdjustingId(null);
    }
  };

  return (
    <div className="bg-white border border-[#E6D2C0] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            SKU Catalog Management ({filteredProducts.length}/{products.length})
          </h2>
          <p className="text-xs text-[#7A5644]">
            Manage curated books, Montessori wooden toys, hampers &amp; store inventory in Malang.
          </p>
        </div>
      </div>

      <SellerStatusTabs
        value={stockFilter}
        onChange={(nextVal) => {
          setStockFilter(nextVal);
          setPage(1);
        }}
        tabs={[
          { label: 'All SKUs', value: 'ALL', count: stockCounts.all },
          { label: 'In Stock (> 5)', value: 'IN_STOCK', count: stockCounts.inStock },
          { label: 'Low Stock (1–5)', value: 'LOW_STOCK', count: stockCounts.lowStock },
          { label: 'Sold Out (0)', value: 'OUT_OF_STOCK', count: stockCounts.outOfStock },
        ]}
      />

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search product name, SKU, or author/brand..."
        filterValue={categoryFilter}
        onFilterChange={(val) => { setCategoryFilter(val); setPage(1); }}
        filterOptions={categoryOptions}
        filterLabel="All Categories"
        sortValue={sortBy}
        onSortChange={(val) => { setSortBy(val); setPage(1); }}
        sortOptions={[
          { label: 'Newest', value: 'newest' },
          { label: 'Name (A-Z)', value: 'name_asc' },
          { label: 'Lowest Price', value: 'price_asc' },
          { label: 'Highest Price', value: 'price_desc' },
          { label: 'Lowest Stock', value: 'stock_asc' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <div className="flex flex-wrap items-center gap-2">
            <ViewModeToggle value={viewMode} onChange={setViewMode} ariaLabel="Product catalog view mode" />
            <CsvImportPreviewModal />
            <CsvExportButton endpoint="/admin/import-export/products/export" filename="babyshalls-products.csv" />
            <Link
              href="/admin/products/new"
              className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Plus className="w-4 h-4" /> Add Product
            </Link>
          </div>
        }
      />

      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        loadingLabel="Loading products from database..."
        empty={filteredProducts.length === 0}
        emptyTitle="No products match the current filter."
        emptyAction={
          hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#B05A26] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          ) : undefined
        }
      >
        {viewMode === 'list' ? (
          <CatalogListTable products={paginatedItems} adjustingId={adjustingId} onAdjustStock={(id, next) => void handleAdjustStock(id, next)} onDelete={setDeletingProduct} />
        ) : (
          <CatalogGridCards products={paginatedItems} adjustingId={adjustingId} onAdjustStock={(id, next) => void handleAdjustStock(id, next)} onDelete={setDeletingProduct} />
        )}

        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[12, 24, 48]}
        />
      </QueryStateBoundary>

      <AdminConfirmDialog
        isOpen={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        title="Delete this product?"
        description={`Product "${deletingProduct?.name || ''}" will be permanently removed from the BabyShalls catalog. If this product has order history, deletion will be blocked to preserve order records.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deletingProduct) return;
          deleteMutation.mutate(deletingProduct.id, {
            onSuccess: () => {
              toast.success(`Product "${deletingProduct.name}" deleted.`);
              setDeletingProduct(null);
            },
            onError: (err) => toast.error(extractApiError(err, 'Failed to delete product.')),
          });
        }}
      />
    </div>
  );
}

