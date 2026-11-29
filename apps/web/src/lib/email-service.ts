import { logger } from '@/lib/logger';

export interface VerificationEmailPayload {
  to: string;
  fullName: string;
  verificationUrl: string;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: 'resend' | 'unconfigured';
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getAppBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const configured = (env.NEXT_PUBLIC_APP_URL ?? env.NEXTAUTH_URL ?? '').trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const vercelProdUrl = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) {
    return `https://${vercelProdUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  const vercelUrl = env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  return 'http://localhost:3000';
}

export async function sendVerificationEmail(
  payload: VerificationEmailPayload,
  env: NodeJS.ProcessEnv = process.env
): Promise<EmailDeliveryResult> {
  const resendApiKey = env.RESEND_API_KEY?.trim();
  const emailFrom = env.EMAIL_FROM?.trim() || 'Lost & Found India <onboarding@resend.dev>';

  if (!resendApiKey) {
    logger.warn('RESEND_API_KEY not configured; verification email was not dispatched externally', {
      recipientDomain: payload.to.split('@')[1] ?? 'unknown',
    });
    return { delivered: false, provider: 'unconfigured' };
  }

  const safeName = escapeHtml(payload.fullName);
  const safeUrl = escapeHtml(payload.verificationUrl);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #1c1917;">
      <h2 style="margin: 0 0 12px; color: #14213d;">Verify your email for Lost &amp; Found India</h2>
      <p style="margin: 0 0 16px; line-height: 1.6;">Hi ${safeName},</p>
      <p style="margin: 0 0 20px; line-height: 1.6;">
        Please verify your email address to activate your account so you can file lost or found reports and manage recoveries securely.
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${safeUrl}" style="display: inline-block; background-color: #14213d; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: 600;">
          Verify Email Address
        </a>
      </p>
      <p style="margin: 0 0 8px; font-size: 13px; color: #57534e;">
        Or copy and paste this link into your browser (expires in 24 hours):
      </p>
      <p style="margin: 0 0 20px; font-size: 12px; word-break: break-all; color: #0f766e;">
        ${safeUrl}
      </p>
      <hr style="border: none; border-top: 1px solid #e7e5e0; margin: 20px 0;" />
      <p style="margin: 0; font-size: 12px; color: #78716c;">
        If you did not create an account on Lost &amp; Found India, you can safely ignore this email.
      </p>
    </div>
  `.trim();

  const text = [
    `Hi ${payload.fullName},`,
    '',
    'Verify your email address to activate your Lost & Found India account:',
    payload.verificationUrl,
    '',
    'This verification link expires in 24 hours.',
    'If you did not create this account, you can safely ignore this message.',
  ].join('\n');

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [payload.to],
        subject: 'Verify your email — Lost & Found India',
        html,
        text,
      }),
    });

    if (!response.ok) {
      logger.error('Verification email delivery failed via Resend API', {
        status: response.status,
      });
      return { delivered: false, provider: 'resend' };
    }

    return { delivered: true, provider: 'resend' };
  } catch (error: unknown) {
    logger.error('Network error sending verification email', { error });
    return { delivered: false, provider: 'resend' };
  }
}
