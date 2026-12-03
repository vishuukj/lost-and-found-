import { prisma } from '@lost-found/database';
import {
  LoginWithEmailInputSchema,
  OAuthProfileInputSchema,
  RegisterWithEmailInputSchema,
  ResendVerificationInputSchema,
  VerifyEmailTokenInputSchema,
  type AuthenticatedUser,
  type OAuthProviderId,
  type UserRole,
} from '@lost-found/shared';
import { getAppBaseUrl, sendVerificationEmail } from '@/lib/email-service';
import {
  DEMO_ACCOUNT_EMAIL,
  DEMO_ACCOUNT_FULL_NAME,
  DEMO_ACCOUNT_USER_ID,
  isDevDemoEnabled,
  matchesDemoCredentials,
} from '@/lib/dev-demo';
import { logger } from '@/lib/logger';
import {
  generateVerificationToken,
  hashPassword,
  hashVerificationToken,
  verifyPassword,
} from '@/lib/password';

type PrismaOAuthProvider = 'GOOGLE';

const PROVIDER_MAP: Record<OAuthProviderId, PrismaOAuthProvider> = {
  google: 'GOOGLE',
};

const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export class AuthAccountDisabledError extends Error {
  constructor() {
    super('This account has been deactivated.');
    this.name = 'AuthAccountDisabledError';
  }
}

export class AuthAccountLinkingRequiredError extends Error {
  constructor() {
    super('Automatic account linking requires verified email ownership on both accounts.');
    this.name = 'AuthAccountLinkingRequiredError';
  }
}

export class AuthEmailAlreadyExistsError extends Error {
  constructor() {
    super('An account with this email address already exists. Please sign in instead.');
    this.name = 'AuthEmailAlreadyExistsError';
  }
}

export class AuthInvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password.');
    this.name = 'AuthInvalidCredentialsError';
  }
}

export class AuthEmailNotVerifiedError extends Error {
  constructor() {
    super('Please verify your email address before signing in.');
    this.name = 'AuthEmailNotVerifiedError';
  }
}

export class AuthInvalidVerificationTokenError extends Error {
  constructor() {
    super('This verification link is invalid or has expired. Please request a new one.');
    this.name = 'AuthInvalidVerificationTokenError';
  }
}

export class AuthPersistenceError extends Error {
  constructor() {
    super('Unable to complete authentication due to a service error.');
    this.name = 'AuthPersistenceError';
  }
}

export interface ActiveUserSessionState {
  active: boolean;
  role?: UserRole;
}

export interface RegisterWithEmailResult {
  userId: string;
  email: string;
  requiresEmailVerification: true;
  emailDelivered: boolean;
  devVerificationUrl?: string;
}

export interface VerifyEmailResult {
  verified: true;
  email: string;
}

export interface ResendVerificationResult {
  sent: true;
  emailDelivered: boolean;
  devVerificationUrl?: string;
}

async function writeAuditLogSafe(data: {
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, string | boolean>;
}): Promise<void> {
  try {
    await prisma.auditLog.create({ data });
  } catch (auditError: unknown) {
    logger.warn(`Failed to write ${data.action} audit log`, {
      userId: data.userId,
      error: auditError,
    });
  }
}

async function issueEmailVerificationToken(userId: string): Promise<{
  rawToken: string;
  verificationUrl: string;
}> {
  const rawToken = generateVerificationToken();
  const tokenHash = hashVerificationToken(rawToken);
  const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

  await prisma.emailVerificationToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  const verificationUrl = `${getAppBaseUrl()}/verify-email?token=${rawToken}`;
  return { rawToken, verificationUrl };
}

export async function registerWithEmailPassword(
  rawInput: unknown
): Promise<RegisterWithEmailResult> {
  const parsed = RegisterWithEmailInputSchema.parse(rawInput);
  const normalizedEmail = parsed.email.toLowerCase();

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      throw new AuthEmailAlreadyExistsError();
    }

    const passwordHash = await hashPassword(parsed.password);
    const createdUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: parsed.fullName,
        role: 'USER',
        isEmailVerified: false,
        emailVerifiedAt: null,
      },
    });

    const { rawToken, verificationUrl } = await issueEmailVerificationToken(createdUser.id);
    const delivery = await sendVerificationEmail({
      to: createdUser.email,
      fullName: createdUser.fullName,
      verificationUrl,
    });

    await writeAuditLogSafe({
      userId: createdUser.id,
      action: 'USER_EMAIL_REGISTERED',
      entityType: 'User',
      entityId: createdUser.id,
      details: {
        provider: 'credentials',
        emailDelivered: delivery.delivered,
      },
    });

    const includeDirectLink =
      !delivery.delivered &&
      (process.env.NODE_ENV !== 'production' || delivery.provider === 'unconfigured');

    return {
      userId: createdUser.id,
      email: createdUser.email,
      requiresEmailVerification: true,
      emailDelivered: delivery.delivered,
      ...(includeDirectLink ? { devVerificationUrl: `/verify-email?token=${rawToken}` } : {}),
    };
  } catch (error: unknown) {
    if (error instanceof AuthEmailAlreadyExistsError) {
      throw error;
    }

    logger.error('Failed to register email/password user', { error });
    throw new AuthPersistenceError();
  }
}

export async function verifyEmailWithToken(rawInput: unknown): Promise<VerifyEmailResult> {
  const parsed = VerifyEmailTokenInputSchema.parse(rawInput);
  const tokenHash = hashVerificationToken(parsed.token);

  try {
    const tokenRecord = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: {
        user: true,
      },
    });

    if (
      !tokenRecord ||
      tokenRecord.usedAt !== null ||
      tokenRecord.expiresAt.getTime() < Date.now() ||
      tokenRecord.user.deletedAt !== null
    ) {
      throw new AuthInvalidVerificationTokenError();
    }

    const now = new Date();
    await prisma.emailVerificationToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: now },
    });

    await prisma.user.update({
      where: { id: tokenRecord.userId },
      data: {
        isEmailVerified: true,
        emailVerifiedAt: now,
      },
    });

    await writeAuditLogSafe({
      userId: tokenRecord.userId,
      action: 'USER_EMAIL_VERIFIED',
      entityType: 'User',
      entityId: tokenRecord.userId,
    });

    return {
      verified: true,
      email: tokenRecord.user.email,
    };
  } catch (error: unknown) {
    if (error instanceof AuthInvalidVerificationTokenError) {
      throw error;
    }

    logger.error('Failed to verify email token', { error });
    throw new AuthPersistenceError();
  }
}

export async function resendVerificationEmail(
  rawInput: unknown
): Promise<ResendVerificationResult> {
  const parsed = ResendVerificationInputSchema.parse(rawInput);
  const normalizedEmail = parsed.email.toLowerCase();

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        fullName: true,
        isEmailVerified: true,
        deletedAt: true,
      },
    });

    // Anti-enumeration: always return a neutral success response when user is missing,
    // disabled, or already verified.
    if (!user || user.deletedAt || user.isEmailVerified) {
      return { sent: true, emailDelivered: false };
    }

    const { verificationUrl } = await issueEmailVerificationToken(user.id);
    const delivery = await sendVerificationEmail({
      to: user.email,
      fullName: user.fullName,
      verificationUrl,
    });

    await writeAuditLogSafe({
      userId: user.id,
      action: 'USER_VERIFICATION_RESENT',
      entityType: 'User',
      entityId: user.id,
      details: { emailDelivered: delivery.delivered },
    });

    const includeDevLink = process.env.NODE_ENV !== 'production' && !delivery.delivered;

    return {
      sent: true,
      emailDelivered: delivery.delivered,
      ...(includeDevLink ? { devVerificationUrl: verificationUrl } : {}),
    };
  } catch (error: unknown) {
    logger.error('Failed to resend verification email', { error });
    throw new AuthPersistenceError();
  }
}

export async function authenticateWithEmailPassword(
  rawInput: unknown
): Promise<AuthenticatedUser> {
  const parsed = LoginWithEmailInputSchema.parse(rawInput);
  const normalizedEmail = parsed.email.toLowerCase();

  if (isDevDemoEnabled() && matchesDemoCredentials(normalizedEmail, parsed.password)) {
    try {
      const passwordHash = await hashPassword(parsed.password);
      const demoUser = await prisma.user.upsert({
        where: { email: DEMO_ACCOUNT_EMAIL },
        update: {
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          deletedAt: null,
        },
        create: {
          email: DEMO_ACCOUNT_EMAIL,
          passwordHash,
          fullName: DEMO_ACCOUNT_FULL_NAME,
          role: 'USER',
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
        },
      });

      await writeAuditLogSafe({
        userId: demoUser.id,
        action: 'USER_DEMO_LOGIN',
        entityType: 'User',
        entityId: demoUser.id,
        details: { provider: 'credentials', demo: true },
      });

      return {
        id: demoUser.id,
        email: demoUser.email,
        fullName: demoUser.fullName,
        role: demoUser.role as UserRole,
        avatarUrl: demoUser.avatarUrl,
        provider: 'credentials',
      };
    } catch (demoDbError: unknown) {
      logger.warn('MongoDB unreachable in development; activating local demo session', {
        error: demoDbError,
      });
      return {
        id: DEMO_ACCOUNT_USER_ID,
        email: DEMO_ACCOUNT_EMAIL,
        fullName: DEMO_ACCOUNT_FULL_NAME,
        role: 'USER',
        avatarUrl: null,
        provider: 'credentials',
      };
    }
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || !user.passwordHash) {
      throw new AuthInvalidCredentialsError();
    }

    if (user.deletedAt) {
      throw new AuthAccountDisabledError();
    }

    const passwordMatches = await verifyPassword(parsed.password, user.passwordHash);
    if (!passwordMatches) {
      await writeAuditLogSafe({
        userId: user.id,
        action: 'USER_LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        details: { provider: 'credentials' },
      });
      throw new AuthInvalidCredentialsError();
    }

    if (!user.isEmailVerified) {
      throw new AuthEmailNotVerifiedError();
    }

    await writeAuditLogSafe({
      userId: user.id,
      action: 'USER_CREDENTIALS_LOGIN',
      entityType: 'User',
      entityId: user.id,
      details: { provider: 'credentials' },
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role as UserRole,
      avatarUrl: user.avatarUrl,
      provider: 'credentials',
    };
  } catch (error: unknown) {
    if (
      error instanceof AuthInvalidCredentialsError ||
      error instanceof AuthAccountDisabledError ||
      error instanceof AuthEmailNotVerifiedError
    ) {
      throw error;
    }

    logger.error('Failed to authenticate email/password user', { error });
    throw new AuthPersistenceError();
  }
}

export async function syncOAuthUser(rawInput: unknown): Promise<AuthenticatedUser> {
  const parsed = OAuthProfileInputSchema.parse(rawInput);
  const prismaProvider = PROVIDER_MAP[parsed.provider];
  const normalizedEmail = parsed.email.toLowerCase();

  try {
    const existingOAuthAccount = await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: prismaProvider,
          providerAccountId: parsed.providerAccountId,
        },
      },
      include: {
        user: true,
      },
    });

    if (existingOAuthAccount) {
      if (existingOAuthAccount.user.deletedAt) {
        throw new AuthAccountDisabledError();
      }

      // DPDP & security data minimization: do not persist plaintext OAuth tokens.
      await prisma.oAuthAccount.update({
        where: { id: existingOAuthAccount.id },
        data: {
          accessToken: null,
          refreshToken: null,
          expiresAt: parsed.expiresAt ?? existingOAuthAccount.expiresAt,
          tokenType: parsed.tokenType ?? existingOAuthAccount.tokenType,
          scope: parsed.scope ?? existingOAuthAccount.scope,
        },
      });

      const updatedUser = await prisma.user.update({
        where: { id: existingOAuthAccount.userId },
        data: {
          avatarUrl: parsed.avatarUrl ?? existingOAuthAccount.user.avatarUrl,
          ...(parsed.emailVerified && !existingOAuthAccount.user.isEmailVerified
            ? { isEmailVerified: true, emailVerifiedAt: new Date() }
            : {}),
        },
      });

      await writeAuditLogSafe({
        userId: updatedUser.id,
        action: 'USER_OAUTH_LOGIN',
        entityType: 'User',
        entityId: updatedUser.id,
        details: { provider: parsed.provider },
      });

      return {
        id: updatedUser.id,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        role: updatedUser.role as UserRole,
        avatarUrl: updatedUser.avatarUrl,
        provider: parsed.provider,
      };
    }

    const existingUserByEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUserByEmail) {
      if (existingUserByEmail.deletedAt) {
        throw new AuthAccountDisabledError();
      }

      // Prevent OAuth account takeover: only auto-link when BOTH the OAuth provider
      // and the existing user account have explicitly verified email ownership.
      if (!parsed.emailVerified || !existingUserByEmail.isEmailVerified) {
        await writeAuditLogSafe({
          userId: existingUserByEmail.id,
          action: 'USER_OAUTH_LINK_BLOCKED',
          entityType: 'User',
          entityId: existingUserByEmail.id,
          details: {
            provider: parsed.provider,
            providerEmailVerified: parsed.emailVerified,
            existingEmailVerified: existingUserByEmail.isEmailVerified,
          },
        });

        throw new AuthAccountLinkingRequiredError();
      }

      await prisma.oAuthAccount.create({
        data: {
          userId: existingUserByEmail.id,
          provider: prismaProvider,
          providerAccountId: parsed.providerAccountId,
          accessToken: null,
          refreshToken: null,
          expiresAt: parsed.expiresAt ?? null,
          tokenType: parsed.tokenType ?? null,
          scope: parsed.scope ?? null,
        },
      });

      const linkedUser = await prisma.user.update({
        where: { id: existingUserByEmail.id },
        data: {
          avatarUrl: existingUserByEmail.avatarUrl ?? parsed.avatarUrl ?? null,
        },
      });

      await writeAuditLogSafe({
        userId: linkedUser.id,
        action: 'USER_OAUTH_ACCOUNT_LINKED',
        entityType: 'OAuthAccount',
        entityId: linkedUser.id,
        details: { provider: parsed.provider },
      });

      await writeAuditLogSafe({
        userId: linkedUser.id,
        action: 'USER_OAUTH_LOGIN',
        entityType: 'User',
        entityId: linkedUser.id,
        details: { provider: parsed.provider },
      });

      return {
        id: linkedUser.id,
        email: linkedUser.email,
        fullName: linkedUser.fullName,
        role: linkedUser.role as UserRole,
        avatarUrl: linkedUser.avatarUrl,
        provider: parsed.provider,
      };
    }

    const createdUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash: null,
        fullName: parsed.fullName,
        avatarUrl: parsed.avatarUrl ?? null,
        role: 'USER',
        isEmailVerified: parsed.emailVerified,
        emailVerifiedAt: parsed.emailVerified ? new Date() : null,
      },
    });

    await prisma.oAuthAccount.create({
      data: {
        userId: createdUser.id,
        provider: prismaProvider,
        providerAccountId: parsed.providerAccountId,
        accessToken: null,
        refreshToken: null,
        expiresAt: parsed.expiresAt ?? null,
        tokenType: parsed.tokenType ?? null,
        scope: parsed.scope ?? null,
      },
    });

    await writeAuditLogSafe({
      userId: createdUser.id,
      action: 'USER_OAUTH_REGISTERED',
      entityType: 'User',
      entityId: createdUser.id,
      details: { provider: parsed.provider },
    });

    await writeAuditLogSafe({
      userId: createdUser.id,
      action: 'USER_OAUTH_LOGIN',
      entityType: 'User',
      entityId: createdUser.id,
      details: { provider: parsed.provider },
    });

    return {
      id: createdUser.id,
      email: createdUser.email,
      fullName: createdUser.fullName,
      role: createdUser.role as UserRole,
      avatarUrl: createdUser.avatarUrl,
      provider: parsed.provider,
    };
  } catch (error: unknown) {
    if (
      error instanceof AuthAccountDisabledError ||
      error instanceof AuthAccountLinkingRequiredError
    ) {
      throw error;
    }

    logger.error('Failed to persist OAuth user session', {
      provider: parsed.provider,
      error,
    });
    throw new AuthPersistenceError();
  }
}

export async function getActiveUserSessionState(
  userId: string
): Promise<ActiveUserSessionState | null> {
  if (!userId) {
    return { active: false };
  }

  if (isDevDemoEnabled() && userId === DEMO_ACCOUNT_USER_ID) {
    return { active: true, role: 'USER' };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt) {
      return { active: false };
    }

    return {
      active: true,
      role: user.role as UserRole,
    };
  } catch (error: unknown) {
    logger.warn('Skipping periodic session validation due to database error', {
      userId,
      error,
    });
    return null;
  }
}

export async function recordUserLogout(userId: string): Promise<void> {
  if (!userId) {
    return;
  }

  await writeAuditLogSafe({
    userId,
    action: 'USER_LOGOUT',
    entityType: 'User',
    entityId: userId,
  });
}
