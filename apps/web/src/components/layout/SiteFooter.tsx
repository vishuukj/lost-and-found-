import Link from 'next/link';
import {
  Activity,
  Building2,
  Compass,
  ExternalLink,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export function SiteFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-stone-200/80 dark:border-stone-800 bg-stone-900/90 backdrop-blur-md text-stone-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-stone-800">
          {/* Brand & Mission Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-stone-100 text-stone-950 flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <span className="block text-sm font-bold text-white tracking-tight">
                  Lost &amp; Found India
                </span>
                <span className="block text-[11px] text-stone-400">
                  Public &amp; Institutional Recovery Network
                </span>
              </div>
            </Link>

            <p className="text-xs leading-relaxed text-stone-400 max-w-sm">
              A centralized, privacy-first digital registry connecting citizens, universities,
              airports, railway stations, metro hubs, and public venues across India to recover
              misplaced belongings safely.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-stone-800/80 border border-stone-700/80 text-[11px] text-stone-200">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>Designed around India&apos;s DPDP Act data minimization</span>
            </div>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Platform
            </h2>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/items" className="text-stone-400 hover:text-white transition-colors">
                  Search Public Registry
                </Link>
              </li>
              <li>
                <Link
                  href="/report?type=LOST"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Report a Lost Item
                </Link>
              </li>
              <li>
                <Link
                  href="/report?type=FOUND"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Report a Found Item
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-stone-400 hover:text-white transition-colors">
                  Account Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Categories */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Browse Categories
            </h2>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link
                  href="/items?category=electronics"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Electronics &amp; Gadgets
                </Link>
              </li>
              <li>
                <Link
                  href="/items?category=documents"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  IDs &amp; Official Documents
                </Link>
              </li>
              <li>
                <Link
                  href="/items?category=wallets_bags"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Wallets, Purses &amp; Bags
                </Link>
              </li>
              <li>
                <Link
                  href="/items?category=keys"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Keys &amp; Access Cards
                </Link>
              </li>
              <li>
                <Link
                  href="/items?category=cards"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Bank &amp; Metro Smart Cards
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust, Safety & Operations */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-100">
              Trust &amp; Operations
            </h2>
            <ul className="space-y-2.5 text-xs text-stone-400">
              <li className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                <span>Private verification clues are never indexed or shown publicly.</span>
              </li>
              <li className="flex items-start gap-2">
                <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>Multi-tenant ready for campuses, airports, and transit desks.</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                <span>Coverage across all 36 Indian States &amp; Union Territories.</span>
              </li>
              <li className="pt-1 flex items-center gap-4">
                <Link
                  href="/api/health"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 text-teal-400 hover:text-teal-300 font-medium transition-colors"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>API Status</span>
                </Link>
                <a
                  href="https://github.com/vishuukj/lost-and-found-"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-stone-300 hover:text-white font-medium transition-colors"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Safety Advisory Strip */}
        <div className="py-4 border-b border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-stone-400">
          <p>
            <strong className="text-stone-200">Safety Advisory:</strong> Never pay advance UPI or
            transfer fees to recover a lost item. Always verify ownership and meet at a public
            institutional desk or police helpdesk.
          </p>
          <span className="shrink-0 inline-flex items-center gap-1.5 text-teal-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-teal-400" aria-hidden="true" />
            <span>Registry Online</span>
          </span>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-stone-500">
          <p>
            © {currentYear} Lost &amp; Found India. Independent digital recovery platform — not
            affiliated with any government authority unless formally accredited.
          </p>
          <p className="text-stone-400">India · English (IN)</p>
        </div>
      </div>
    </footer>
  );
}
