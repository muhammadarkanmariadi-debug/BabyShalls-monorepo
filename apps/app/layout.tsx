import type { Metadata } from 'next';
import { Poppins, Quicksand } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { CmsProvider } from '@/context/CmsContext';
import { QueryProvider } from '@/context/QueryProvider';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { Toaster } from 'react-hot-toast';
import { absoluteUrl, DEFAULT_OG_IMAGE, getSiteUrl, SITE_NAME } from '@/lib/seo';

const poppins = Poppins({
  subsets: ['latin'],
  variable: '--font-poppins',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-quicksand',
  display: 'swap',
  weight: ['500', '600', '700'],
});

const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'BabyShalls — Curated Children’s Books & Educational Toys | Malang',
    template: '%s | BabyShalls Malang',
  },
  description:
    'Children’s book boutique and educational wooden toys in Citraland Malang. Curated board books, classic picture books, gift hampers, UV-C preloved books, and sensory play workshops.',
  keywords: [
    'BabyShalls',
    'Children Bookstore Malang',
    'Montessori Wooden Toys',
    'Curated Picture Books',
    'Citraland Malang',
    'Preloved Children Books Indonesia',
    'Kids Gift Hampers Malang',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: SITE_NAME,
    title: 'BabyShalls — Curated Children’s Books & Educational Toys | Malang',
    description:
      'Children’s book boutique and educational wooden toys in Citraland Malang. Shipped nationwide across Indonesia.',
    url: getSiteUrl(),
    images: [
      {
        url: absoluteUrl(DEFAULT_OG_IMAGE),
        width: 1200,
        height: 630,
        alt: 'BabyShalls Citraland Malang Children’s Bookstore',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BabyShalls — Curated Children’s Books & Educational Toys | Malang',
    description:
      'Curated children’s books, Montessori wooden toys, gift hampers, and weekend kids workshops in Malang.',
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  ...(googleSiteVerification
    ? {
        verification: {
          google: googleSiteVerification,
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${poppins.variable} ${quicksand.variable} scroll-smooth`}>
      <body className="min-h-screen bg-[#FFFFFF] text-[#4A2A1C] font-sans antialiased selection:bg-[#FBE6D8] selection:text-[#B05A26]">
        <QueryProvider>
          <CmsProvider>
            <CartProvider>
              <StorefrontShell>{children}</StorefrontShell>
              <Toaster
                position="top-center"
                toastOptions={{
                  duration: 3500,
                  style: {
                    background: '#FFFBF5',
                    color: '#4A2A1C',
                    border: '1px solid #E6D2C0',
                    borderRadius: '2px',
                    fontSize: '13px',
                    fontFamily: 'var(--font-poppins)',
                  },
                  success: {
                    iconTheme: {
                      primary: '#2A6E37',
                      secondary: '#FFFBF5',
                    },
                  },
                  error: {
                    iconTheme: {
                      primary: '#C0392B',
                      secondary: '#FFFBF5',
                    },
                  },
                }}
              />
            </CartProvider>
          </CmsProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
