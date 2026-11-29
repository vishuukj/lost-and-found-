import type { Metadata } from 'next';
import { AmbientBackground } from '@/components/layout/AmbientBackground';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: 'Lost & Found India | Centralized Recovery Network',
  description:
    'A privacy-first, multi-tenant platform connecting citizens, campuses, transit hubs, and institutions across India to report, search, verify, and recover lost belongings.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-[#faf9f6] dark:bg-[#121210]">
      <body className="relative isolate antialiased min-h-screen bg-transparent text-stone-900 dark:text-stone-100 selection:bg-brand-900 selection:text-white dark:selection:bg-amber-600 dark:selection:text-white">
        <AmbientBackground />
        {children}
      </body>
    </html>
  );
}
