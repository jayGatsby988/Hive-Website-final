import './globals.css';
import type { Metadata } from 'next';
import { Fraunces, Manrope, JetBrains_Mono } from 'next/font/google';
import { OrganizationProvider } from '@/contexts/OrganizationContext';
import { AuthProvider } from '@/contexts/AuthContext';
import FloatingCreateEventButton from '@/components/common/FloatingCreateEventButton';

const display = Fraunces({
  subsets: ['latin'],
  axes: ['opsz', 'SOFT', 'WONK'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const sans = Manrope({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://hive-app.org'),
  title: {
    default: 'HIVE — Volunteer management',
    template: '%s · HIVE',
  },
  description:
    'HIVE is where organizations run volunteering: events with GPS check-in, verified hours, roles and an audit trail. Trusted by 400+ volunteers and a partner of Key Club.',
  openGraph: {
    title: 'HIVE — Volunteer management',
    description:
      'Events, check-ins, verified hours and roles for every organization you volunteer with.',
    url: 'https://hive-app.org',
    siteName: 'HIVE',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HIVE — Volunteer management',
    description: 'Every hour of good, counted.',
  },
  themeColor: '#fbf8f1',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-paper text-ink antialiased">
        <AuthProvider>
          <OrganizationProvider>
            {children}
            <FloatingCreateEventButton />
          </OrganizationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
