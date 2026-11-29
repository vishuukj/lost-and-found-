import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  FileCheck2,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { INDIAN_STATES_AND_UTS, ITEM_CATEGORIES } from '@lost-found/shared';
import { auth } from '@/auth';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Band — Utility-First, Left-Aligned Editorial Layout */}
        <section className="border-b border-stone-200/80 dark:border-stone-800/80 bg-white/50 dark:bg-[#171614]/50 backdrop-blur-[2px]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-clay-600 dark:text-amber-400">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>All 36 States &amp; Union Territories · India</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-stone-900 dark:text-stone-50 leading-[1.12]">
                  Report and recover lost belongings without exposing personal data.
                </h1>

                <p className="text-base text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
                  A structured public and institutional Lost &amp; Found registry built for railway
                  stations, metro networks, airports, university campuses, and everyday commuters
                  across India.
                </p>

                {/* Instant Search Bar directly in Hero */}
                <form
                  action="/items"
                  method="GET"
                  className="p-2 rounded-xl border border-stone-300/90 dark:border-stone-700/90 bg-[#faf9f6]/85 dark:bg-[#121210]/85 backdrop-blur-md shadow-sm flex flex-col sm:flex-row gap-2"
                >
                  <div className="relative flex-1">
                    <label htmlFor="hero-search" className="sr-only">
                      Search lost or found items
                    </label>
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="hero-search"
                      name="q"
                      type="search"
                      placeholder="Search item, transit station, city, or LFI reference..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-900 dark:focus:ring-stone-400"
                    />
                  </div>
                  <div className="sm:w-44">
                    <label htmlFor="hero-state" className="sr-only">
                      Select State or UT
                    </label>
                    <select
                      id="hero-state"
                      name="state"
                      className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-sm text-stone-700 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-900 dark:focus:ring-stone-400"
                    >
                      <option value="">All India</option>
                      {INDIAN_STATES_AND_UTS.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 transition-colors shrink-0"
                  >
                    Search
                  </button>
                </form>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/report?type=LOST"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-clay-600 hover:bg-clay-700 text-white transition-colors"
                  >
                    <span>Report a Lost Item</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/report?type=FOUND"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors"
                  >
                    <span>Report a Found Item</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  {session?.user && (
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      Signed in as{' '}
                      <strong className="text-stone-800 dark:text-stone-200">
                        {session.user.name || session.user.email}
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Right Column — Verification Standard Card */}
              <div className="lg:col-span-5 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-[#faf9f6]/85 dark:bg-[#121210]/85 backdrop-blur-md p-6 space-y-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300">
                    How Verified Recovery Works
                  </span>
                  <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                    DPDP-Aligned
                  </span>
                </div>

                <ol className="space-y-4">
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded bg-brand-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      01
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        File a Structured Report
                      </h2>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 leading-relaxed">
                        Log category, city, landmark, date, and receive a unique{' '}
                        <span className="font-mono text-stone-800 dark:text-stone-200">LFI</span>{' '}
                        tracking reference.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded bg-brand-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      02
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Keep Secret Clues Off Public Pages
                      </h2>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 leading-relaxed">
                        Identifying details like lock screens, engravings, or serial fragments are
                        stored separately and never shown in search results.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded bg-brand-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      03
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Verify &amp; Hand Over Safely
                      </h2>
                      <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 leading-relaxed">
                        Every status change and institutional handover is audit-logged without
                        storing full Aadhaar, PAN, or government ID numbers.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Category Directory Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
                Browse by Item Category
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                Jump directly into filtered public reports across 10 standardized categories.
              </p>
            </div>
            <Link
              href="/items"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-900 dark:text-stone-200 hover:underline"
            >
              <span>View full registry</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {ITEM_CATEGORIES.map((category) => (
              <Link
                key={category.id}
                href={`/items?category=${category.id}`}
                className="group p-4 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/80 dark:bg-[#191816]/80 backdrop-blur-sm hover:bg-white/95 dark:hover:bg-[#191816]/95 hover:border-brand-900/50 dark:hover:border-stone-500 transition-all flex flex-col justify-between shadow-sm"
              >
                <span className="text-sm font-semibold text-stone-900 dark:text-stone-100 group-hover:text-brand-900 dark:group-hover:text-white">
                  {category.name}
                </span>
                <span className="mt-1.5 text-xs text-stone-500 dark:text-stone-400 line-clamp-2 leading-relaxed">
                  {category.description}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Platform Pillars Band */}
        <section className="border-t border-stone-200/80 dark:border-stone-800/80 bg-white/55 dark:bg-[#171614]/55 backdrop-blur-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2">
                <Lock className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  Zero Public Clue Leakage
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  Strict server-side field projections keep hidden ownership details, reporter
                  emails, and phone numbers out of public APIs and search indices.
                </p>
              </div>

              <div className="space-y-2">
                <Building2 className="w-5 h-5 text-brand-900 dark:text-stone-200" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  Built for Institutional Desks
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  Tenant-scoped data boundaries let universities, airports, metro stations, and
                  hospitals manage found property with staff role controls.
                </p>
              </div>

              <div className="space-y-2">
                <FileCheck2 className="w-5 h-5 text-clay-600 dark:text-amber-400" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  Auditable Reference Trails
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  Every report, status update, and authentication event is logged with standardized
                  LFI reference numbers for transparent dispute resolution.
                </p>
              </div>
            </div>

            <div className="mt-10 p-5 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-[#faf9f6]/85 dark:bg-[#121210]/85 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-stone-900 dark:text-stone-100">
                    Found an Aadhaar, PAN card, wallet, or phone?
                  </p>
                  <p className="text-stone-600 dark:text-stone-400 mt-0.5">
                    Never post full document numbers or card details publicly. Use the private
                    verification field so only the verified owner can claim it.
                  </p>
                </div>
              </div>
              <Link
                href="/report?type=FOUND"
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 transition-colors shrink-0"
              >
                Log a Found Item
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
