import { NextResponse, type NextRequest } from 'next/server';
import {
  SECURITY_CHECK_PATH,
  SECURITY_VERIFICATION_COOKIE,
  resolveSecurityGateSecret,
  resolveTurnstileConfig,
  sanitizeReturnToPath,
  shouldBypassSecurityGatePath,
  verifySecurityVerificationCookieValue,
} from '@/lib/security-gate';

export async function middleware(request: NextRequest) {
  const config = resolveTurnstileConfig();
  if (!config.enabled) {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;

  let secret: string;
  try {
    secret = resolveSecurityGateSecret();
  } catch {
    return NextResponse.next();
  }

  const cookieValue = request.cookies.get(SECURITY_VERIFICATION_COOKIE)?.value;
  const userAgent = request.headers.get('user-agent') ?? '';

  // If visitor is on /security-check and already holds a valid verification cookie, send them onward
  if (pathname === SECURITY_CHECK_PATH || pathname.startsWith(`${SECURITY_CHECK_PATH}/`)) {
    if (cookieValue) {
      const alreadyVerified = await verifySecurityVerificationCookieValue({
        cookieValue,
        secret,
        userAgent,
      });
      if (alreadyVerified) {
        const destination = sanitizeReturnToPath(request.nextUrl.searchParams.get('returnTo'));
        return NextResponse.redirect(new URL(destination, request.url), {
          status: 307,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        });
      }
    }
    return NextResponse.next();
  }

  if (shouldBypassSecurityGatePath(pathname)) {
    return NextResponse.next();
  }

  const isVerified = await verifySecurityVerificationCookieValue({
    cookieValue,
    secret,
    userAgent,
  });

  if (isVerified) {
    return NextResponse.next();
  }

  const gateUrl = new URL(SECURITY_CHECK_PATH, request.url);
  const targetPath = `${pathname}${search}`;
  if (targetPath && targetPath !== '/') {
    gateUrl.searchParams.set('returnTo', targetPath);
  }

  return NextResponse.redirect(gateUrl, {
    status: 307,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)'],
};
