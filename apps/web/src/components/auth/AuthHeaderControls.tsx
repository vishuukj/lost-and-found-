import Link from 'next/link';
import Image from 'next/image';
import { LogIn, LogOut } from 'lucide-react';
import { auth } from '@/auth';
import { signOutUser } from '@/app/login/actions';

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || 'U';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export async function AuthHeaderControls() {
  const session = await auth();

  if (!session?.user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-stone-800 dark:text-stone-100 bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
      >
        <LogIn className="w-3.5 h-3.5" />
        <span>Sign In</span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 transition-colors"
      >
        {session.user.image ? (
          <Image
            src={session.user.image}
            alt={session.user.name || 'User avatar'}
            width={22}
            height={22}
            className="w-5 h-5 rounded-full object-cover"
          />
        ) : (
          <span className="w-5 h-5 rounded-full bg-brand-900 dark:bg-stone-200 text-white dark:text-stone-900 text-[10px] font-bold flex items-center justify-center">
            {getInitials(session.user.name, session.user.email)}
          </span>
        )}
        <span className="text-xs font-medium text-stone-800 dark:text-stone-100 max-w-[130px] truncate">
          {session.user.name || session.user.email}
        </span>
      </Link>

      <form action={signOutUser}>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-700 dark:text-stone-200 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </form>
    </div>
  );
}
