import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import SmoothScroll from '@/components/shared/SmoothScroll';
import Navigation from '@/components/shared/Navigation';
import Footer from '@/components/shared/Footer';

// Self-hosted (app/fonts, both under the SIL Open Font License), so builds
// never depend on reaching Google Fonts.
const display = localFont({
  src: [
    { path: './fonts/cormorant-garamond-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './fonts/cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
    { path: './fonts/cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-600-italic.woff2', weight: '600', style: 'italic' },
  ],
  variable: '--font-display',
  display: 'swap',
});
const sans = localFont({
  src: './fonts/inter-latin.woff2',
  weight: '100 900',
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Erin Scott: Lead Product Designer',
  description:
    'Portfolio of Erin Scott, lead product designer and frontend developer: AI platforms, mobile apps and design systems, presented as a sculpture gallery.',
  keywords: ['UX Design', 'UI Design', 'Product Designer', 'Frontend Development', 'Portfolio'],
};

export const viewport: Viewport = {
  themeColor: '#0c0a08',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="overflow-x-hidden bg-ink text-ivory antialiased">
        <SmoothScroll />
        <Navigation />
        <main className="relative">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
