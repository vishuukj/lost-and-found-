import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileBadge2,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
  UserCheck,
} from 'lucide-react';
import { ZodError } from 'zod';
import { auth } from '@/auth';
import { getPublicItemById, ItemNotFoundError } from '@/lib/item-service';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ItemOwnerControls } from '@/components/items/ItemOwnerControls';

export const dynamic = 'force-dynamic';

interface ItemDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}

function formatDateIndia(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

export default async function ItemDetailPage({ params, searchParams }: ItemDetailPageProps) {
  const [{ id }, query, session] = await Promise.all([params, searchParams, auth()]);
  const viewer = session?.user?.id ? { id: session.user.id, role: session.user.role } : null;

  let item;
  try {
    item = await getPublicItemById(id, viewer);
  } catch (error: unknown) {
    if (error instanceof ZodError || error instanceof ItemNotFoundError) {
      notFound();
    }
    throw error;
  }

  const isLost = item.type === 'LOST';

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Link
          href="/items"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Registry</span>
        </Link>

        {query.created === '1' && (
          <div
            role="status"
            className="flex items-start gap-3 p-4 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-950 dark:text-teal-200 text-sm"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-teal-700 dark:text-teal-400" />
            <div>
              <p className="font-bold">Your report has been published</p>
              <p className="text-xs mt-0.5 opacity-90">
                Save your reference number{' '}
                {item.referenceNumber ? (
                  <strong className="font-mono">{item.referenceNumber}</strong>
                ) : (
                  'from this page'
                )}{' '}
                for tracking and handover verification. Any private clues you submitted are hidden
                from public view.
              </p>
            </div>
          </div>
        )}

        <article className="p-6 sm:p-8 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/85 dark:bg-[#191816]/85 backdrop-blur-md shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center flex-wrap gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wide border ${
                  isLost
                    ? 'bg-clay-50 text-clay-700 border-clay-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900'
                    : 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-900'
                }`}
              >
                {isLost ? 'Lost Item' : 'Found Item'}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700">
                Status: {item.status.replace('_', ' ')}
              </span>
            </div>

            {item.referenceNumber && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#faf9f6] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs font-mono text-stone-700 dark:text-stone-300">
                <FileBadge2 className="w-3.5 h-3.5 text-brand-900 dark:text-stone-400" />
                <span>{item.referenceNumber}</span>
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
              {item.title}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed whitespace-pre-line">
              {item.publicDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-stone-200 dark:border-stone-800 text-sm">
            <div className="flex items-start gap-3">
              <Tag className="w-4 h-4 text-stone-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Category
                </p>
                <p className="font-medium text-stone-900 dark:text-white">{item.category.name}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-stone-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Date {isLost ? 'Lost' : 'Found'}
                </p>
                <p className="font-medium text-stone-900 dark:text-white">
                  {formatDateIndia(item.dateLostOrFound)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-stone-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Location
                </p>
                <p className="font-medium text-stone-900 dark:text-white">
                  {item.location.landmark ? `${item.location.landmark}, ` : ''}
                  {item.location.city}, {item.location.state}
                  {item.location.postalCode ? ` - ${item.location.postalCode}` : ''}
                </p>
                {item.address && (
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    {item.address}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <UserCheck className="w-4 h-4 text-stone-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                  Reported By
                </p>
                <p className="font-medium text-stone-900 dark:text-white">
                  {item.reportedByDisplayName}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Posted {formatDateIndia(item.createdAt)}</span>
                </p>
              </div>
            </div>
          </div>

          {item.institution && (
            <div className="p-4 rounded-lg bg-[#faf9f6] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex items-start gap-3">
              <Building2 className="w-5 h-5 text-brand-900 dark:text-stone-300 shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-stone-900 dark:text-white">
                  Managed by Institutional Tenant: {item.institution.name}
                </p>
                <p className="text-stone-500 dark:text-stone-400">
                  {item.institution.city}, {item.institution.state} · Code: {item.institution.code}
                </p>
              </div>
            </div>
          )}

          {/* Privacy & Ownership Verification Banner */}
          <div className="p-5 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 flex items-start gap-3">
            <Lock className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
              <p className="font-bold text-sm text-stone-900 dark:text-stone-100">
                Protected Ownership Verification
              </p>
              <p>
                {item.hasPrivateVerificationClues
                  ? 'The reporter recorded private identifying clues that are intentionally hidden from this public page. To prevent fraudulent claims, ownership must be proven with matching details or receipts before handover.'
                  : 'To protect privacy under India’s DPDP Act, direct phone numbers and personal emails are withheld from public listings.'}
              </p>
            </div>
          </div>
        </article>

        {item.canManage ? (
          <ItemOwnerControls itemId={item.id} currentStatus={item.status} />
        ) : (
          <div className="p-6 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/85 dark:bg-[#191816]/85 backdrop-blur-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                  {isLost ? 'Have you found this item?' : 'Does this belong to you?'}
                </h2>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  File a matching {isLost ? 'Found Item' : 'Lost Item'} report with private
                  ownership clues so both records can be linked and verified safely.
                </p>
              </div>
            </div>
            <Link
              href={`/report?type=${isLost ? 'FOUND' : 'LOST'}`}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-xs font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 transition-colors shrink-0"
            >
              File Matching Report
            </Link>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
