'use client';

import React from 'react';
import { Eye, Globe, GripVertical, RotateCcw, Save } from 'lucide-react';
import { AdminConfirmDialog } from '@/components/admin/ui/AdminConfirmDialog';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { HOME_SECTIONS, PAGE_LIST } from './cms-constants';
import { CmsAboutEditor, CmsPrelovedEditor } from './CmsAboutPrelovedEditors';
import { CmsFaqEditor, CmsStoreInfoEditor } from './CmsFaqStoreEditors';
import { CmsHomeDrawer } from './CmsHomeDrawer';
import { useAdminCmsEditor } from './useAdminCmsEditor';

export function AdminCmsSection({ enabled }: { enabled: boolean }) {
  const { t } = useAdminI18n();
  const cms = useAdminCmsEditor(enabled);

  return (
    <div className="space-y-5 text-xs">
      <div className="bg-white border border-[#F2E4D6] rounded-md p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div>
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            {t('title.cms')}
          </h2>
          <p className="text-[#7A5644]">
            {t('cms.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="h-9 px-3.5 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFF6EA] font-semibold text-[#4A2A1C] inline-flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" /> {t('common.preview')}
          </a>
          <button
            type="button"
            onClick={() => cms.setConfirmResetOpen(true)}
            className="h-9 px-3.5 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] hover:text-[#4A2A1C] hover:bg-[#FFF6EA] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> {t('common.reset')}
          </button>
          <button
            type="button"
            disabled={cms.isSaving}
            onClick={() => void cms.handleSaveAll()}
            className="h-9 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{cms.isSaving ? t('common.saving') : t('common.save')}</span>
          </button>
        </div>
      </div>

      {cms.isError && (
        <QueryStateBoundary
          isLoading={false}
          isError={cms.isError}
          error={cms.error}
          onRetry={() => void cms.refetch()}
        >
          {null}
        </QueryStateBoundary>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3 bg-white border border-[#F2E4D6] rounded-md p-3 space-y-1 shadow-xs">
          {PAGE_LIST.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => cms.setActivePage(p.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-md font-medium transition-colors cursor-pointer ${cms.activePage === p.id
                  ? 'bg-[#FBE6D8] text-[#8E431A] font-semibold'
                  : 'text-[#4A2A1C] hover:bg-[#FFF6EA]'
                }`}
            >
              {p.label}
            </button>
          ))}
          <div className="pt-2 mt-2 border-t border-[#F2E4D6]">
            <button
              type="button"
              onClick={() => cms.setActivePage('web_info')}
              className={`w-full text-left px-3.5 py-2.5 rounded-md font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${cms.activePage === 'web_info'
                  ? 'bg-[#B05A26] text-white'
                  : 'bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0] hover:bg-[#FBE6D8]'
                }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>Web Info</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-9 space-y-4">
          {cms.activePage === 'home' && (
            <>
              <div
                onClick={() => cms.setDrawerSection('hero')}
                className="rounded-md border border-[#E6D2C0] p-5 cursor-pointer hover:ring-2 hover:ring-[#B05A26]/40 transition-all flex items-center justify-between gap-4"
                style={{ backgroundColor: cms.draft.home.heroBgColor || '#FFF6EA' }}
              >
                <div className="space-y-1.5 max-w-lg">
                  <h3 className="font-heading text-lg font-bold text-[#4A2A1C] whitespace-pre-line">
                    {cms.draft.home.heroTitle}
                  </h3>
                  <p className="text-[11px] text-[#7A5644] line-clamp-2">
                    {cms.draft.home.heroSubtitle}
                  </p>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cms.draft.home.heroImage || '/images/hero/slide-1.jpg'}
                  alt="Hero Preview"
                  className="w-20 h-20 object-contain shrink-0"
                />
              </div>

              {HOME_SECTIONS.map((sec) => (
                <div
                  key={sec.id}
                  className="bg-white border border-[#F2E4D6] rounded-md p-4 flex items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GripVertical className="w-4 h-4 text-[#C9B3A5] shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#4A2A1C]">{sec.title}</h3>
                      <p className="text-[#7A5644] truncate">{sec.subtitle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => cms.setDrawerSection(sec.id)}
                    className="h-9 px-4 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFF6EA] font-semibold text-[#4A2A1C] cursor-pointer shrink-0"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </>
          )}

          {cms.activePage === 'about' && (
            <CmsAboutEditor
              about={cms.draft.about}
              onChange={(patch) =>
                cms.setDraft((p) => ({ ...p, about: { ...p.about, ...patch } }))
              }
            />
          )}

          {cms.activePage === 'faq' && (
            <CmsFaqEditor
              faq={cms.draft.faq}
              error={cms.errors.faq}
              onAdd={cms.addFaq}
              onUpdate={cms.updateFaq}
              onRemove={cms.removeFaq}
            />
          )}

          {cms.activePage === 'preloved' && (
            <CmsPrelovedEditor
              preloved={cms.draft.preloved}
              onChange={(patch) =>
                cms.setDraft((p) => ({ ...p, preloved: { ...p.preloved, ...patch } }))
              }
            />
          )}

          {cms.activePage === 'web_info' && (
            <CmsStoreInfoEditor
              store={cms.draft.store}
              errors={cms.errors}
              onChange={(patch) =>
                cms.setDraft((p) => ({ ...p, store: { ...p.store, ...patch } }))
              }
              onClearError={cms.clearError}
            />
          )}
        </div>
      </div>

      <CmsHomeDrawer
        drawerSection={cms.drawerSection}
        onClose={() => cms.setDrawerSection(null)}
        draft={cms.draft}
        setDraft={cms.setDraft}
        heroSlides={cms.heroSlides}
        activeSlideIdx={cms.activeSlideIdx}
        setActiveSlideIdx={cms.setActiveSlideIdx}
        onAddSlide={cms.addHeroSlide}
        onUpdateSlide={cms.updateHeroSlide}
        onRemoveSlide={cms.removeHeroSlide}
        onSave={() => void cms.handleSaveAll()}
        isSaving={cms.isSaving}
      />

      <AdminConfirmDialog
        isOpen={cms.confirmResetOpen}
        onClose={() => cms.setConfirmResetOpen(false)}
        title="Reset all CMS content to defaults?"
        description="Your local draft edits will be replaced with the default storefront copy until you click Save to publish."
        confirmLabel="Reset to Defaults"
        danger={false}
        onConfirm={cms.handleConfirmReset}
      />
    </div>
  );
}

