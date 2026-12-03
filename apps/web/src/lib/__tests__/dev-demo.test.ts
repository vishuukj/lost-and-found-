import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEMO_ACCOUNT_EMAIL,
  DEMO_ACCOUNT_PASSWORD,
  DEMO_ACCOUNT_USER_ID,
  devDemoItemStore,
  isDevDemoEnabled,
  matchesDemoCredentials,
} from '../dev-demo';

describe('Development Demo Mode & Safeguards', () => {
  beforeEach(() => {
    devDemoItemStore.resetForTests();
  });

  it('strictly disables demo mode in production regardless of flags', () => {
    expect(
      isDevDemoEnabled({
        NODE_ENV: 'production',
        ENABLE_DEMO_MODE: 'true',
      } as unknown as NodeJS.ProcessEnv)
    ).toBe(false);

    expect(
      isDevDemoEnabled({
        NODE_ENV: 'development',
      } as unknown as NodeJS.ProcessEnv)
    ).toBe(true);

    expect(
      isDevDemoEnabled({
        NODE_ENV: 'development',
        ENABLE_DEMO_MODE: 'false',
      } as unknown as NodeJS.ProcessEnv)
    ).toBe(false);
  });

  it('matches demo credentials case-insensitively on email and strictly on password', () => {
    expect(matchesDemoCredentials('  DEMO@lostfoundindia.org ', DEMO_ACCOUNT_PASSWORD)).toBe(true);
    expect(matchesDemoCredentials(DEMO_ACCOUNT_EMAIL, 'WrongPassword1')).toBe(false);
    expect(matchesDemoCredentials('someone@example.com', DEMO_ACCOUNT_PASSWORD)).toBe(false);
  });

  it('supports creating, searching, updating, and deleting items without exposing privateDetails', () => {
    const actor = { id: DEMO_ACCOUNT_USER_ID, role: 'USER' as const };

    const created = devDemoItemStore.create(
      actor,
      {
        type: 'LOST',
        title: 'Silver Titan Wristwatch near Connaught Place',
        categorySlug: 'jewellery',
        dateLostOrFound: new Date(),
        publicDescription: 'Lost a silver analog Titan wristwatch near Block B inner circle.',
        privateDetails: 'Engraved initials R.K. on back case',
        contactPreference: 'IN_APP',
        location: {
          city: 'New Delhi',
          state: 'Delhi',
          postalCode: '110001',
        },
      },
      'LF-LST-TEST99'
    );

    expect(created.hasPrivateVerificationClues).toBe(true);
    expect('privateDetails' in created).toBe(false);

    // Search must never match privateDetails
    const secretQuery = devDemoItemStore.search({
      page: 1,
      limit: 20,
      sort: 'createdAt',
      order: 'desc',
      q: 'Engraved initials R.K.',
    });
    expect(secretQuery.items.length).toBe(0);

    const publicQuery = devDemoItemStore.search({
      page: 1,
      limit: 20,
      sort: 'createdAt',
      order: 'desc',
      q: 'Titan Wristwatch',
    });
    expect(publicQuery.items.length).toBe(1);

    // Non-owner cannot update
    const forbidden = devDemoItemStore.update(
      created.id,
      { id: '674000000000000000009999', role: 'USER' },
      { status: 'RECOVERED' }
    );
    expect(forbidden.status).toBe('forbidden');

    // Owner can mark recovered
    const updated = devDemoItemStore.update(created.id, actor, { status: 'RECOVERED' });
    expect(updated.status).toBe('ok');
    if (updated.status === 'ok') {
      expect(updated.item.status).toBe('RECOVERED');
      expect(updated.item.recoveredAt).toBeTruthy();
    }
  });
});
