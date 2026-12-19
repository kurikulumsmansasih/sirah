import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { SwRegister } from '@/components/pwa/SwRegister';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'SIRAH — Sistem Ibadah Ramadhan dan Amaliyah Harian',
    template: '%s | SIRAH SMA Negeri 1 Sumberasih',
  },
  description:
    'Mencatat Jejak Kebaikan, Membangun Kebiasaan Ramadhan. Buku digital Ramadhan resmi SMA Negeri 1 Sumberasih.',
  applicationName: 'SIRAH',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SIRAH',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#065F46',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.className}>
      <body className="min-h-dvh bg-[#F8FAFC] text-slate-900 antialiased">
        <SwRegister />
        {children}
      </body>
    </html>
  );
}
