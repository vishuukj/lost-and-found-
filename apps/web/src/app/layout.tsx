import type { Metadata } from 'next';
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
    <html lang="en">
      <body className="antialiased min-h-screen bg-[#faf9f6] dark:bg-[#121210] text-stone-900 dark:text-stone-100 selection:bg-brand-900 selection:text-white dark:selection:bg-amber-600 dark:selection:text-white">
        {children}
      </body>
    </html>
  );
}
