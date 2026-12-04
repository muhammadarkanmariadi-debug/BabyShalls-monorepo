'use client';

import React from 'react';
import { UploadCloud } from 'lucide-react';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

interface RequestBookFormProps {
  bookTitle: string;
  onBookTitleChange: (val: string) => void;
  author: string;
  onAuthorChange: (val: string) => void;
  isbn: string;
  onIsbnChange: (val: string) => void;
  format: string;
  onFormatChange: (val: string) => void;
  conditionPreference: string;
  onConditionPreferenceChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  whatsapp: string;
  onWhatsappChange: (val: string) => void;
  email: string;
  onEmailChange: (val: string) => void;
  onTurnstileTokenChange: (token: string) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function RequestBookForm(props: RequestBookFormProps) {
  return (
    <form onSubmit={props.onSubmit} className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-medium text-[#4A2A1C] pb-3 border-b border-[#F2E4D6] mb-4">
          1. Details of the Book You Need
        </h2>

        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-[#7A5644] font-medium mb-1">Book Title *</label>
            <input
              type="text"
              required
              value={props.bookTitle}
              onChange={(e) => props.onBookTitleChange(e.target.value)}
              placeholder="e.g. The Wonderful Things You Will Be"
              className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#7A5644] font-medium mb-1">
                Author / Illustrator (Optional)
              </label>
              <input
                type="text"
                value={props.author}
                onChange={(e) => props.onAuthorChange(e.target.value)}
                placeholder="e.g. Emily Winfield Martin"
                className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>

            <div>
              <label className="block text-[#7A5644] font-medium mb-1">
                Publisher / ISBN (Optional)
              </label>
              <input
                type="text"
                value={props.isbn}
                onChange={(e) => props.onIsbnChange(e.target.value)}
                placeholder="e.g. 978-0385376716"
                className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#7A5644] font-medium mb-1">Preferred Format</label>
              <select
                value={props.format}
                onChange={(e) => props.onFormatChange(e.target.value)}
                className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] bg-white focus:outline-none focus:border-[#B05A26]"
              >
                <option value="Board Book">Board Book (Sturdy)</option>
                <option value="Hardcover">Hardcover</option>
                <option value="Paperback">Paperback</option>
                <option value="Any Available">Any Available Format</option>
              </select>
            </div>

            <div>
              <label className="block text-[#7A5644] font-medium mb-1">
                Condition Preference
              </label>
              <select
                value={props.conditionPreference}
                onChange={(e) => props.onConditionPreferenceChange(e.target.value)}
                className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] bg-white focus:outline-none focus:border-[#B05A26]"
              >
                <option value="Brand New Only">Brand New Only</option>
                <option value="Preloved Welcome">Preloved Welcome (Good Condition)</option>
                <option value="Any Condition">Any (Brand New / Preloved)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[#7A5644] font-medium mb-1">
              Book Cover Photo (Optional)
            </label>
            <div className="border border-dashed border-[#C9B3A5] bg-[#FFFBF5] p-5 rounded-[2px] flex flex-col items-center justify-center text-center cursor-pointer hover:border-[#B05A26] transition-colors">
              <UploadCloud className="w-6 h-6 text-[#B05A26] mb-1" />
              <span className="text-xs text-[#4A2A1C] font-medium">
                Click or drag book cover image here
              </span>
              <span className="text-[11px] text-[#7A5644]">JPG, PNG format (Max 5 MB)</span>
            </div>
          </div>

          <div>
            <label className="block text-[#7A5644] font-medium mb-1">
              Special Instructions / Notes
            </label>
            <textarea
              rows={2}
              value={props.notes}
              onChange={(e) => props.onNotesChange(e.target.value)}
              placeholder="e.g. Needed before December 10 for a birthday gift."
              className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-medium text-[#4A2A1C] pb-3 border-b border-[#F2E4D6] mb-4">
          2. Customer Contact Information
        </h2>

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#7A5644] font-medium mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={props.customerName}
                onChange={(e) => props.onCustomerNameChange(e.target.value)}
                placeholder="e.g. Dina Permata"
                className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>

            <div>
              <label className="block text-[#7A5644] font-medium mb-1">WhatsApp Number *</label>
              <input
                type="tel"
                required
                value={props.whatsapp}
                onChange={(e) => props.onWhatsappChange(e.target.value)}
                placeholder="0812-xxxx-xxxx"
                className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#7A5644] font-medium mb-1">Email (Optional)</label>
            <input
              type="email"
              value={props.email}
              onChange={(e) => props.onEmailChange(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </div>
        </div>
      </div>

      <div className="py-1">
        <TurnstileWidget
          onVerify={(t) => props.onTurnstileTokenChange(t)}
          onExpire={() => props.onTurnstileTokenChange('')}
        />
      </div>

      <div>
        <button
          type="submit"
          disabled={props.isSubmitting}
          className="w-full py-3.5 bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold text-xs rounded-[2px] transition-colors cursor-pointer shadow-sm disabled:bg-[#E6D2C0] disabled:text-[#7A5644] disabled:cursor-not-allowed"
        >
          {props.isSubmitting ? 'Submitting Request...' : 'Submit Book Request'}
        </button>
        <p className="text-[11px] text-[#7A5644] text-center mt-2.5">
          Already have an account? Track your request status in{' '}
          <strong>Account → My Book Requests</strong>.
        </p>
      </div>
    </form>
  );
}

