'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ChevronRight,
  Compass,
  ExternalLink,
  FileSearch,
  Home,
  LogIn,
  LogOut,
  Menu,
  PackageCheck,
  PackageSearch,
  PlusCircle,
  Search,
  ShieldCheck,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { ITEM_CATEGORIES, type UserRole } from '@lost-found/shared';
import { signOutUser } from '@/app/login/actions';

export interface SidebarUser {
  name?: string | null;
  email?: string | null;
  role: UserRole;
  provider?: string;
}

interface SlidingSidebarProps {
  user: SidebarUser | null;
}

export function SlidingSidebar({ user }: SlidingSidebarProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const navLinkClass = (active: boolean) =>
    `flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      active
        ? 'bg-brand-900 text-white dark:bg-stone-100 dark:text-stone-950'
        : 'text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-stone-800'
    }`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        aria-controls="lfi-sliding-sidebar"
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-800 dark:text-stone-100 bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
      >
        <Menu className="w-4 h-4" />
        <span className="hidden sm:inline">Menu</span>
      </button>

      {/* Backdrop Overlay */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden={!open}
        className={`fixed inset-0 z-40 bg-stone-950/50 backdrop-blur-[1px] transition-opacity duration-200 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Sliding Sidebar Drawer */}
      <aside
        id="lfi-sliding-sidebar"
        role="dialog"
        aria-modal="true"
        aria-label="Lost & Found India navigation"
        className={`fixed top-0 left-0 z-50 h-dvh w-80 max-w-[85vw] bg-[#faf9f6] dark:bg-[#171614] border-r border-stone-200 dark:border-stone-800 shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Accent & Header */}
        <div className="h-0.5 w-full bg-gradient-to-r from-clay-600 via-brand-900 to-teal-700 shrink-0" />
        <div className="px-4 py-3.5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-lg bg-brand-900 dark:bg-stone-100 text-white dark:text-stone-950 flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <span className="block text-sm font-bold text-stone-900 dark:text-stone-50 leading-tight">
                Lost &amp; Found India
              </span>
              <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                All Platform Features
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* Account Section */}
          <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1e1d1b]">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                      {user.name || 'Verified Member'}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                      {user.email}
                    </p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                      {user.role}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    Account
                  </Link>
                  <form action={signOutUser} className="flex-1">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 transition-colors"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Sign Out</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  Sign in with email or Google to file verified reports and manage your listings.
                </p>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              </div>
            )}
          </div>

          {/* Core Features */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Core Features
            </p>
            <Link href="/" onClick={() => setOpen(false)} className={navLinkClass(pathname === '/')}>
              <span className="inline-flex items-center gap-2.5">
                <Home className="w-4 h-4 shrink-0" />
                <span>Home</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </Link>

            <Link
              href="/items"
              onClick={() => setOpen(false)}
              className={navLinkClass(pathname === '/items')}
            >
              <span className="inline-flex items-center gap-2.5">
                <Search className="w-4 h-4 shrink-0" />
                <span>Search Public Registry</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </Link>

            <Link
              href="/items?type=LOST"
              onClick={() => setOpen(false)}
              className={navLinkClass(false)}
            >
              <span className="inline-flex items-center gap-2.5">
                <PackageSearch className="w-4 h-4 text-clay-600 dark:text-amber-400 shrink-0" />
                <span>Browse Lost Items</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </Link>

            <Link
              href="/items?type=FOUND"
              onClick={() => setOpen(false)}
              className={navLinkClass(false)}
            >
              <span className="inline-flex items-center gap-2.5">
                <PackageCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>Browse Found Items</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </Link>

            <Link
              href="/items?status=RECOVERED"
              onClick={() => setOpen(false)}
              className={navLinkClass(false)}
            >
              <span className="inline-flex items-center gap-2.5">
                <FileSearch className="w-4 h-4 text-stone-500 shrink-0" />
                <span>Recovered Belongings</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </Link>
          </div>

          {/* Quick Reporting Actions */}
          <div className="space-y-1.5">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              File a Report
            </p>
            <Link
              href="/report?type=LOST"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold bg-clay-50 hover:bg-clay-100 dark:bg-orange-950/40 dark:hover:bg-orange-950/60 text-clay-700 dark:text-orange-300 border border-clay-200 dark:border-orange-900 transition-colors"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Report a Lost Item</span>
            </Link>

            <Link
              href="/report?type=FOUND"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-900 transition-colors"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Report a Found Item</span>
            </Link>
          </div>

          {/* All 10 Categories */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Categories (10)
            </p>
            <div className="space-y-0.5">
              {ITEM_CATEGORIES.map((category) => (
                <Link
                  key={category.id}
                  href={`/items?category=${category.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
                >
                  <Tag className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span className="truncate">{category.name}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* System & Trust Links */}
          <div className="space-y-1 pt-2 border-t border-stone-200 dark:border-stone-800">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              System &amp; Trust
            </p>
            <Link
              href="/api/health"
              target="_blank"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Activity className="w-3.5 h-3.5" />
                <span>System &amp; Database Health</span>
              </span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </Link>

            <a
              href="https://github.com/vishuukj/lost-and-found-"
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-stone-500" />
                <span>GitHub Repository</span>
              </span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="px-4 py-3 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#121210] text-[11px] text-stone-500 dark:text-stone-400 shrink-0">
          DPDP privacy-first · Never pay advance fees to recover lost items.
        </div>
      </aside>
    </>
  );
}
