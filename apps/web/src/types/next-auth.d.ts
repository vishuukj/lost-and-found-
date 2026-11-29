import type { DefaultSession } from 'next-auth';
import type { AuthProviderId, UserRole } from '@lost-found/shared';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      provider?: AuthProviderId;
    } & DefaultSession['user'];
  }

  interface User {
    role?: UserRole;
    provider?: AuthProviderId;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    role?: UserRole;
    provider?: AuthProviderId;
    lastCheckedAt?: number;
  }
}
