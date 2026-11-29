import { describe, it, expect } from 'vitest';
import {
  getAuthSecret,
  getOAuthProvidersConfig,
  getOAuthProviderStatuses,
  isOAuthProviderConfigured,
} from '../auth-providers';

describe('OAuth Provider Configuration Helpers', () => {
  it('marks Google as unconfigured when env vars are missing or placeholders', () => {
    const env = {
      AUTH_GOOGLE_ID: 'your-google-client-id',
      AUTH_GOOGLE_SECRET: '',
    } as unknown as NodeJS.ProcessEnv;

    const config = getOAuthProvidersConfig(env);
    expect(config.google.configured).toBe(false);
    expect(isOAuthProviderConfigured('google', env)).toBe(false);
  });

  it('detects valid AUTH_* credentials for Google only', () => {
    const env = {
      AUTH_GOOGLE_ID: '1234567890.apps.googleusercontent.com',
      AUTH_GOOGLE_SECRET: 'GOCSPX-real-secret-value',
    } as unknown as NodeJS.ProcessEnv;

    const statuses = getOAuthProviderStatuses(env);
    expect(statuses).toEqual([{ id: 'google', name: 'Google', configured: true }]);
  });

  it('falls back to GOOGLE_CLIENT_* and NEXTAUTH_SECRET environment variables', () => {
    const env = {
      GOOGLE_CLIENT_ID: 'google-client-id-fallback',
      GOOGLE_CLIENT_SECRET: 'google-secret-fallback',
      NEXTAUTH_SECRET: 'fallback-secret-32-chars-minimum-value',
    } as unknown as NodeJS.ProcessEnv;

    expect(isOAuthProviderConfigured('google', env)).toBe(true);
    expect(getAuthSecret(env)).toBe('fallback-secret-32-chars-minimum-value');
  });
});
