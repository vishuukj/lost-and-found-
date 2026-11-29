import Link from 'next/link';
import { Compass, Plus } from 'lucide-react';
import { auth } from '@/auth';
import { AuthHeaderControls } from '@/components/auth/AuthHeaderControls';
import { SlidingSidebar } from '@/components/layout/SlidingSidebar';

export async function SiteHeader() {
  const session = await auth();
  const sidebarUser = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
        provider: session.user.provider,
      }
    : null;

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 dark:border-stone-800/80 bg-[#faf9f6]/80 dark:bg-[#121210]/80 backdrop-blur-md">
      {/* Subtle 2px heritage top accent bar */}
      <div className="h-0.5 w-full bg-gradient-to-r from-clay-600 via-brand-900 to-teal-700" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SlidingSidebar user={sidebarUser} />

          <Link href="/" className="flex items-center gap-2.5 group min-w-0">
            <div className="w-8 h-8 rounded-lg bg-brand-900 dark:bg-stone-100 text-white dark:text-stone-950 flex items-center justify-center shadow-sm group-hover:bg-brand-800 dark:group-hover:bg-white transition-colors shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-50 leading-tight truncate">
                Lost &amp; Found India
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-stone-500 dark:text-stone-400">
                Verified Public Recovery Registry
              </span>
            </div>
          </Link>
        </div>

        <nav aria-label="Quick actions" className="flex items-center gap-2 shrink-0">
          <Link
            href="/report"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Report</span>
          </Link>
          <AuthHeaderControls />
        </nav>
      </div>
    </header>
  );
}
