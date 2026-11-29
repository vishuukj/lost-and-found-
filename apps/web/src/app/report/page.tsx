import Link from 'next/link';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { auth } from '@/auth';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ReportItemForm } from '@/components/items/ReportItemForm';

export const dynamic = 'force-dynamic';

interface ReportItemPageProps {
  searchParams: Promise<{
    type?: string;
  }>;
}

export default async function ReportItemPage({ searchParams }: ReportItemPageProps) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  const initialType = params.type === 'FOUND' ? 'FOUND' : 'LOST';

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-2 border-b border-stone-200 dark:border-stone-800 pb-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Filing</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
            Report a Lost or Found Item
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Provide clear public details for searchability while keeping secret verification marks
            strictly confidential.
          </p>
        </div>

        {session?.user ? (
          <div className="p-6 sm:p-8 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/85 dark:bg-[#191816]/85 backdrop-blur-md shadow-sm">
            <ReportItemForm initialType={initialType} />
          </div>
        ) : (
          <div className="p-8 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/85 dark:bg-[#191816]/85 backdrop-blur-md shadow-sm text-center space-y-5">
            <div className="w-11 h-11 rounded-lg bg-stone-100 dark:bg-stone-800 text-brand-900 dark:text-stone-200 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                Sign in required to file a report
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Authenticating reporters prevents spam, enables secure claim updates, and preserves
                a tamper-evident audit trail for handovers.
              </p>
            </div>
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(
                params.type ? `/report?type=${initialType}` : '/report'
              )}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 shadow-sm transition-colors"
            >
              <span>Sign in to Continue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
