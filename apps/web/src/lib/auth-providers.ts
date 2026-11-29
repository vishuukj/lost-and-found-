import type { OAuthProviderId, OAuthProviderStatus } from '@lost-found/shared';

export interface ProviderCredentials {
  clientId: string;
  clientSecret: string;
  configured: boolean;
}

export interface OAuthProvidersConfig {
  google: ProviderCredentials;
}

function normalizeCredential(value: string | undefined): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) {
    return '';
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('your-') ||
    lower.startsWith('your_') ||
    lower === 'changeme' ||
    lower === 'replace-me'
  ) {
    return '';
  }

  return trimmed;
}

export function getOAuthProvidersConfig(
  env: NodeJS.ProcessEnv = process.env
): OAuthProvidersConfig {
  const googleClientId = normalizeCredential(env.AUTH_GOOGLE_ID ?? env.GOOGLE_CLIENT_ID);
  const googleClientSecret = normalizeCredential(
    env.AUTH_GOOGLE_SECRET ?? env.GOOGLE_CLIENT_SECRET
  );

  return {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      configured: Boolean(googleClientId && googleClientSecret),
    },
  };
}

export function getOAuthProviderStatuses(
  env: NodeJS.ProcessEnv = process.env
): OAuthProviderStatus[] {
  const config = getOAuthProvidersConfig(env);

  return [
    {
      id: 'google',
      name: 'Google',
      configured: config.google.configured,
    },
  ];
}

export function isOAuthProviderConfigured(
  provider: OAuthProviderId,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  const config = getOAuthProvidersConfig(env);
  return config[provider].configured;
}

export function getAuthSecret(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return normalizeCredential(env.AUTH_SECRET ?? env.NEXTAUTH_SECRET) || undefined;
}
