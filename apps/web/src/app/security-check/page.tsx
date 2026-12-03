import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TurnstileSecurityGate } from '@/components/security/TurnstileSecurityGate';
import { resolveTurnstileConfig, sanitizeReturnToPath } from '@/lib/security-gate';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Just a moment... | Lost & Found India',
  description: 'Performing security verification before accessing Lost & Found India.',
  robots: {
    index: false,
    follow: false,
  },
};

interface SecurityCheckPageProps {
  searchParams: Promise<{
    returnTo?: string;
  }>;
}

export default async function SecurityCheckPage({ searchParams }: SecurityCheckPageProps) {
  const params = await searchParams;
  const safeReturnTo = sanitizeReturnToPath(params.returnTo);
  const turnstileConfig = resolveTurnstileConfig();

  if (!turnstileConfig.enabled || !turnstileConfig.siteKey) {
    redirect(safeReturnTo);
  }

  return (
    <TurnstileSecurityGate
      siteKey={turnstileConfig.siteKey}
      returnTo={safeReturnTo}
      siteTitle="Lost & Found India"
    />
  );
}
