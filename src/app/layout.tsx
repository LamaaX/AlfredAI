import type { Metadata, Viewport } from 'next';
import { Inter, Outfit, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider }   from '@/components/ui/theme-provider';
import RootLayout          from '@/components/layout/RootLayout';
import PageTransition      from '@/components/layout/PageTransition';
import { APP_NAME, APP_DESCRIPTION } from '@/lib/constants';

// ─── Google Fonts (Next.js font optimisation) ─────────────────────────────────
const inter = Inter({
  subsets:  ['latin'],
  variable: '--font-sans',
  display:  'swap',
  weight:   ['300', '400', '500', '600', '700', '800'],
});

const outfit = Outfit({
  subsets:  ['latin'],
  variable: '--font-display',
  display:  'swap',
  weight:   ['300', '400', '500', '600', '700', '800', '900'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets:  ['latin'],
  variable: '--font-mono',
  display:  'swap',
  weight:   ['400', '500', '600'],
});

// ─── Metadata ─────────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: {
    template: `%s | ${APP_NAME}`,
    default:  `${APP_NAME} — Recursive Understanding Engine Plus`,
  },
  description: APP_DESCRIPTION,
  keywords: [
    'AI', 'multi-agent', 'LangGraph', 'Mistral AI',
    'learning system', 'recursive understanding',
  ],
  authors:  [{ name: 'RUE+ Team' }],
  creator:  'RUE+ Team',
  metadataBase: new URL(process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:3000'),
  openGraph: {
    type:        'website',
    title:       `${APP_NAME} — Recursive Understanding Engine Plus`,
    description: APP_DESCRIPTION,
    siteName:    APP_NAME,
  },
  robots: {
    index:  true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor:          '#080C1A',
  colorScheme:         'dark',
  width:               'device-width',
  initialScale:        1,
  maximumScale:        1,
};

// ─── Root Layout ──────────────────────────────────────────────────────────────
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={[
        inter.variable,
        outfit.variable,
        jetbrainsMono.variable,
        'dark',
      ].join(' ')}
    >
      <body className="bg-background text-foreground font-sans antialiased overflow-x-hidden">
        <ThemeProvider defaultTheme="dark" attribute="class" storageKey="rue-theme">
          <RootLayout>
            {/* PageTransition wraps children — route-change fade + Y-shift */}
            <PageTransition>
              {children}
            </PageTransition>
          </RootLayout>
        </ThemeProvider>
      </body>
    </html>
  );
}
