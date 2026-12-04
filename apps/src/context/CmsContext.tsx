'use client';

import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { usePublicCms } from '@/hooks/useCms';
import {
  initialCmsData,
  type CmsData,
  type CmsFaqItem,
  type CmsPillar,
  type CmsPrelovedStep,
} from './cms-defaults';
import { mergeSiteContentToCmsData } from './cms-merge';

export { initialCmsData, type CmsData, type CmsFaqItem, type CmsPillar, type CmsPrelovedStep };

interface CmsContextType {
  cms: CmsData;
  updateCms: <K extends keyof CmsData>(
    sectionOrFull: K | Partial<CmsData>,
    data?: Partial<CmsData[K]> | CmsData[K]
  ) => void;
  resetCmsToDefault: () => void;
  addFaqItem: (item: Omit<CmsFaqItem, 'id'>) => void;
  updateFaqItem: (id: string, updated: Partial<CmsFaqItem>) => void;
  deleteFaqItem: (id: string) => void;
}

const CmsContext = createContext<CmsContextType | undefined>(undefined);

export const CmsProvider = ({ children }: { children: ReactNode }) => {
  const [cms, setCms] = useState<CmsData>(initialCmsData);
  const { data: publicSiteContent } = usePublicCms();

  const updateCms = <K extends keyof CmsData>(
    sectionOrFull: K | Partial<CmsData>,
    data?: Partial<CmsData[K]> | CmsData[K]
  ) => {
    if (typeof sectionOrFull === 'string') {
      setCms((prev) => {
        const currentSection = prev[sectionOrFull];
        if (
          Array.isArray(currentSection) ||
          typeof currentSection !== 'object' ||
          currentSection === null
        ) {
          return {
            ...prev,
            [sectionOrFull]: (data ?? currentSection) as CmsData[K],
          };
        }
        return {
          ...prev,
          [sectionOrFull]: {
            ...currentSection,
            ...(data && typeof data === 'object' ? (data as Partial<CmsData[K]>) : {}),
          },
        };
      });
    } else {
      setCms((prev) => ({
        ...prev,
        ...sectionOrFull,
      }));
    }
  };

  const resetCmsToDefault = () => {
    setCms(initialCmsData);
  };

  const addFaqItem = (item: Omit<CmsFaqItem, 'id'>) => {
    const newItem: CmsFaqItem = {
      ...item,
      id: `faq-${Date.now()}`,
    };
    setCms((prev) => ({
      ...prev,
      faq: [...prev.faq, newItem],
    }));
  };

  const updateFaqItem = (id: string, updated: Partial<CmsFaqItem>) => {
    setCms((prev) => ({
      ...prev,
      faq: prev.faq.map((f) => (f.id === id ? { ...f, ...updated } : f)),
    }));
  };

  const deleteFaqItem = (id: string) => {
    setCms((prev) => ({
      ...prev,
      faq: prev.faq.filter((f) => f.id !== id),
    }));
  };

  const mergedCms = useMemo(
    () => mergeSiteContentToCmsData(cms, publicSiteContent),
    [cms, publicSiteContent]
  );

  return (
    <CmsContext.Provider
      value={{
        cms: mergedCms,
        updateCms,
        resetCmsToDefault,
        addFaqItem,
        updateFaqItem,
        deleteFaqItem,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
};

export const useCms = (): CmsContextType => {
  const context = useContext(CmsContext);
  if (!context) {
    // Graceful fallback for non-provider renders
    return {
      cms: initialCmsData,
      updateCms: () => {},
      resetCmsToDefault: () => {},
      addFaqItem: () => {},
      updateFaqItem: () => {},
      deleteFaqItem: () => {},
    };
  }
  return context;
};
