'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { RichTextContent } from '@/components/ui/RichTextContent';
import type { Product } from '@/types';
import { getProductAgeBadge } from '../utils/product-helpers';

interface ProductInfoAccordionProps {
  product: Product;
}

export function ProductInfoAccordion({ product }: ProductInfoAccordionProps) {
  const [openSection, setOpenSection] = useState<'desc' | 'specs' | 'shipping' | null>('desc');
  const ageBadge = getProductAgeBadge(product.ageGroup);

  return (
    <div className="border-t border-[#F2E4D6]">
      <div className="border-b border-[#F2E4D6]">
        <button
          type="button"
          aria-expanded={openSection === 'desc'}
          onClick={() => setOpenSection(openSection === 'desc' ? null : 'desc')}
          className="w-full py-4 flex items-center justify-between text-left text-sm font-semibold text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer"
        >
          <span>Product Description &amp; Benefits</span>
          {openSection === 'desc' ? (
            <ChevronUp className="w-4 h-4 text-[#7A5644]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#7A5644]" />
          )}
        </button>
        <div
          className={
            openSection === 'desc' ? 'pb-5 text-sm text-[#7A5644] leading-relaxed space-y-3' : 'hidden'
          }
        >
          <RichTextContent content={product.description} />
          {Array.isArray(product.features) && product.features.length > 0 && (
            <ul className="list-disc pl-5 space-y-1">
              {product.features.map((feat, idx) => (
                <li key={idx}>{feat}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="border-b border-[#F2E4D6]">
        <button
          type="button"
          aria-expanded={openSection === 'specs'}
          onClick={() => setOpenSection(openSection === 'specs' ? null : 'specs')}
          className="w-full py-4 flex items-center justify-between text-left text-sm font-semibold text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer"
        >
          <span>Details &amp; Specifications</span>
          {openSection === 'specs' ? (
            <ChevronUp className="w-4 h-4 text-[#7A5644]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#7A5644]" />
          )}
        </button>
        <div className={openSection === 'specs' ? 'pb-5 text-xs text-[#4A2A1C]' : 'hidden'}>
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-[#F2E4D6]">
                <td className="py-2 text-[#7A5644] w-1/3">Product Name</td>
                <td className="py-2 font-medium">{product.title}</td>
              </tr>
              {product.author && (
                <tr className="border-b border-[#F2E4D6]">
                  <td className="py-2 text-[#7A5644]">Author / Brand</td>
                  <td className="py-2 font-medium">{product.author}</td>
                </tr>
              )}
              <tr className="border-b border-[#F2E4D6]">
                <td className="py-2 text-[#7A5644]">Category</td>
                <td className="py-2 font-medium">{product.category}</td>
              </tr>
              <tr className="border-b border-[#F2E4D6]">
                <td className="py-2 text-[#7A5644]">Age Group</td>
                <td className="py-2 font-medium">{ageBadge.label}</td>
              </tr>
              <tr className="border-b border-[#F2E4D6]">
                <td className="py-2 text-[#7A5644]">Weight</td>
                <td className="py-2 font-medium">{product.weightInGrams || 300} grams</td>
              </tr>
              {product.publisher && (
                <tr className="border-b border-[#F2E4D6]">
                  <td className="py-2 text-[#7A5644]">Publisher</td>
                  <td className="py-2 font-medium">{product.publisher}</td>
                </tr>
              )}
              {product.publicationYear && (
                <tr className="border-b border-[#F2E4D6]">
                  <td className="py-2 text-[#7A5644]">Publication Year</td>
                  <td className="py-2 font-medium">{product.publicationYear}</td>
                </tr>
              )}
              {(product.format || product.pages) && (
                <tr className="border-b border-[#F2E4D6]">
                  <td className="py-2 text-[#7A5644]">Format / Pages</td>
                  <td className="py-2 font-medium">
                    {[product.format, product.pages].filter(Boolean).join(' · ')}
                  </td>
                </tr>
              )}
              {product.language && (
                <tr className="border-b border-[#F2E4D6]">
                  <td className="py-2 text-[#7A5644]">Language</td>
                  <td className="py-2 font-medium">{product.language}</td>
                </tr>
              )}
              {product.isbn && (
                <tr className="border-b border-[#F2E4D6]">
                  <td className="py-2 text-[#7A5644]">ISBN</td>
                  <td className="py-2 font-medium">{product.isbn}</td>
                </tr>
              )}
              {product.dimensions && (
                <tr>
                  <td className="py-2 text-[#7A5644]">Dimensions</td>
                  <td className="py-2 font-medium">{product.dimensions}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="border-b border-[#F2E4D6]">
        <button
          type="button"
          aria-expanded={openSection === 'shipping'}
          onClick={() => setOpenSection(openSection === 'shipping' ? null : 'shipping')}
          className="w-full py-4 flex items-center justify-between text-left text-sm font-semibold text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer"
        >
          <span>Shipping &amp; Store Policies</span>
          {openSection === 'shipping' ? (
            <ChevronUp className="w-4 h-4 text-[#7A5644]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#7A5644]" />
          )}
        </button>
        <div
          className={
            openSection === 'shipping' ? 'pb-5 text-sm text-[#7A5644] leading-relaxed space-y-2' : 'hidden'
          }
        >
          <p>
            Orders placed before 3:00 PM WIB are dispatched on the same day. We provide nationwide
            delivery across Indonesia via JNE, J&amp;T, SiCepat, and instant couriers (GoSend/Grab)
            for the Greater Malang area.
          </p>
          <p>
            <strong>BabyShalls Guarantee:</strong> If the item received has printing defects or
            arrives damaged, we provide a replacement or 100% refund with an unboxing video submitted
            within 48 hours.
          </p>
        </div>
      </div>
    </div>
  );
}
