'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { BackButton } from '@/components/common/BackButton';
import { useCms } from '@/context/CmsContext';

const REGISTERED_PHONE_RAW = '081384086083';
const REGISTERED_WA_INTL = '6281384086083';

const POLICY_LINKS = [
  {
    href: '/faq',
    title: 'Help Center (FAQ)',
    desc: 'Answers on ordering, shipping from Malang, preloved curation, and workshops.',
  },
  {
    href: '/terms-and-policy',
    title: 'Terms & Privacy Policy',
    desc: 'Merchant terms, payment gateway security, and personal data protection.',
  },
  {
    href: '/refund-policy',
    title: 'Refund & Return Policy',
    desc: 'Cancellation rules, 3-day return window, and refund disbursement timelines.',
  },
] as const;

export function ContactView() {
  const { cms } = useCms();
  const store = cms.store;

  const storeName = store.storeName || "Baby Shall's Books & Gifts";
  const address = store.address || 'Citraland Puncak Tidar Blok HH-26, Malang';
  const city = store.city || 'Kota Malang, Jawa Timur 65146';
  const email = store.email || 'halo@babyshalls.com';
  const operatingHours = store.operatingHours || 'Daily 10:00 AM – 5:00 PM WIB';
  const mapsUrl =
    store.googleMapsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang';

  const waMessage = encodeURIComponent(
    'Hello BabyShalls Team, I would like to ask about your books, orders, or boutique services.'
  );
  const waUrl = `https://wa.me/${REGISTERED_WA_INTL}?text=${waMessage}`;

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#4A2A1C]">
      {/* Editorial Header Band */}
      <section className="bg-[#FFF6EA] py-10 sm:py-14 border-b border-[#F2E4D6]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-8">
          <div className="mb-5">
            <BackButton
              fallbackUrl="/"
              label="Back to Home"
              className="px-0 pt-0 pb-0 max-w-none"
            />
          </div>

          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B05A26] block mb-2">
              CONTACT US
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#4A2A1C] leading-tight tracking-tight mb-3">
              Visit or Reach BabyShalls Malang
            </h1>
            <p className="text-sm sm:text-base text-[#7A5644] leading-relaxed">
              Have a question about an order, gift hamper, custom book request,
              or weekend workshop? Our team in Citraland Puncak Tidar, Malang is
              happy to help.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Details Grid */}
      <section className="py-10 sm:py-14 bg-white">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Phone & WhatsApp Card */}
            <article className="bg-[#FFFBF5] border border-[#F2E4D6] rounded-md p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-[#FBE6D8] text-[#B05A26]">
                  <Phone className="w-5 h-5" />
                </div>
                <h2 className="font-heading text-lg font-bold text-[#4A2A1C]">
                  Phone &amp; Official WhatsApp
                </h2>
                <p className="text-sm text-[#7A5644] leading-relaxed">
                  Reach our registered merchant line for order support, payment
                  confirmation, returns, and workshop inquiries.
                </p>
                <div className="pt-1 space-y-1">
                  <p className="font-heading text-xl font-bold text-[#4A2A1C] tracking-tight">
                    <a
                      href={`tel:+${REGISTERED_WA_INTL}`}
                      className="hover:text-[#B05A26] transition-colors"
                    >
                      {REGISTERED_PHONE_RAW}
                    </a>
                  </p>
                  <p className="text-xs text-[#7A5644]">
                    International format: +62 813-8408-6083
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>
                <a
                  href={`tel:+${REGISTERED_WA_INTL}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#B05A26]" />
                  <span>Call Now</span>
                </a>
              </div>
            </article>

            {/* Boutique Location Card */}
            <article className="bg-[#FFFBF5] border border-[#F2E4D6] rounded-md p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-[#FBE6D8] text-[#B05A26]">
                  <MapPin className="w-5 h-5" />
                </div>
                <h2 className="font-heading text-lg font-bold text-[#4A2A1C]">
                  Business Location &amp; Boutique
                </h2>
                <p className="text-sm font-semibold text-[#4A2A1C]">
                  {storeName}
                </p>
                <address className="not-italic text-sm text-[#7A5644] leading-relaxed">
                  {address}
                  <br />
                  {city}
                  <br />
                  Indonesia
                </address>
              </div>

              <div>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#B05A26]" />
                </a>
              </div>
            </article>
          </div>

          {/* Email & Operating Hours Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#F2E4D6] rounded-md p-6 flex items-start gap-4">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-[#DDF1E5] text-[#2A6E37] shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold text-[#4A2A1C]">
                  Official Email
                </h2>
                <a
                  href={`mailto:${email}`}
                  className="text-sm font-semibold text-[#B05A26] hover:text-[#8E431A] underline underline-offset-4 transition-colors block"
                >
                  {email}
                </a>
                <p className="text-xs text-[#7A5644]">
                  For formal inquiries, partnerships, billing, and data privacy requests.
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#F2E4D6] rounded-md p-6 flex items-start gap-4">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-[#FFF1C7] text-[#8A5A00] shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold text-[#4A2A1C]">
                  Operating Hours
                </h2>
                <p className="text-sm font-semibold text-[#4A2A1C]">
                  {operatingHours}
                </p>
                <p className="text-xs text-[#7A5644]">
                  In-store shopping, reading rug, and complimentary self pick-up available daily.
                </p>
              </div>
            </div>
          </div>

          {/* Helpful Policies & Support Links */}
          <div className="pt-4 border-t border-[#F2E4D6]">
            <h2 className="font-heading text-lg font-bold text-[#4A2A1C] mb-4">
              Helpful Resources &amp; Policies
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {POLICY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="bg-white border border-[#E6D2C0] hover:border-[#B05A26] rounded-md p-5 transition-colors group flex flex-col justify-between gap-2"
                >
                  <div>
                    <span className="font-heading text-sm font-bold text-[#4A2A1C] group-hover:text-[#B05A26] flex items-center justify-between gap-2 transition-colors">
                      <span>{item.title}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </span>
                    <p className="text-xs text-[#7A5644] mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

