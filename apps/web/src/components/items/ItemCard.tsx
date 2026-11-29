import Link from 'next/link';
import { Building2, Calendar, Lock, MapPin, Tag } from 'lucide-react';
import type { PublicItemSummary } from '@lost-found/shared';

interface ItemCardProps {
  item: PublicItemSummary;
}

const STATUS_BADGE_MAP: Record<PublicItemSummary['status'], { label: string; className: string }> = {
  OPEN: {
    label: 'Open',
    className:
      'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200 border-stone-200 dark:border-stone-700',
  },
  CLAIM_PENDING: {
    label: 'Claim Pending',
    className:
      'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  RECOVERED: {
    label: 'Recovered',
    className:
      'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800',
  },
  CLOSED: {
    label: 'Closed',
    className:
      'bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400 border-stone-200 dark:border-stone-700',
  },
  EXPIRED: {
    label: 'Expired',
    className:
      'bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400 border-stone-200 dark:border-stone-700',
  },
};

function formatDateIndia(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function ItemCard({ item }: ItemCardProps) {
  const isLost = item.type === 'LOST';
  const statusBadge = STATUS_BADGE_MAP[item.status];

  return (
    <Link
      href={`/items/${item.id}`}
      className="group flex flex-col justify-between p-5 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/85 dark:bg-[#191816]/85 backdrop-blur-sm hover:bg-white/95 dark:hover:bg-[#191816]/95 hover:border-brand-900/50 dark:hover:border-stone-600 shadow-sm transition-all"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wide border ${
              isLost
                ? 'bg-clay-50 text-clay-700 border-clay-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900'
                : 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-900'
            }`}
          >
            {isLost ? 'Lost' : 'Found'}
          </span>

          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusBadge.className}`}
          >
            {statusBadge.label}
          </span>
        </div>

        <div>
          <h3 className="text-base font-bold text-stone-900 dark:text-stone-50 group-hover:text-brand-900 dark:group-hover:text-white transition-colors line-clamp-2">
            {item.title}
          </h3>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 line-clamp-3 leading-relaxed">
            {item.publicDescription}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-800 space-y-2 text-xs text-stone-500 dark:text-stone-400">
        <div className="flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-stone-400 shrink-0" />
          <span className="truncate font-medium text-stone-700 dark:text-stone-300">
            {item.category.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
          <span className="truncate">
            {item.location.landmark ? `${item.location.landmark}, ` : ''}
            {item.location.city}, {item.location.state}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            <span>{formatDateIndia(item.dateLostOrFound)}</span>
          </span>

          {item.hasPrivateVerificationClues && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400"
              title="Hidden ownership verification clues are securely stored off public listings"
            >
              <Lock className="w-3 h-3" />
              <span>Clues Locked</span>
            </span>
          )}
        </div>

        {item.institution && (
          <div className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-brand-900 dark:text-stone-300">
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{item.institution.name}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
