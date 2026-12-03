import crypto from 'node:crypto';
import {
  ITEM_CATEGORIES,
  type CreateItemInput,
  type ItemSearchQuery,
  type PaginatedItemsResponse,
  type PublicItemDetail,
  type PublicItemSummary,
  type UpdateItemInput,
  type UserRole,
} from '@lost-found/shared';

export const DEMO_ACCOUNT_EMAIL = 'demo@lostfoundindia.org';
export const DEMO_ACCOUNT_PASSWORD = 'DemoPass123';
export const DEMO_ACCOUNT_FULL_NAME = 'Aarav Verma (Demo)';
export const DEMO_ACCOUNT_USER_ID = '67400000000000000000de01';

/**
 * Strictly restricts demo login & offline fallback to local development.
 * NEVER enabled in production (`NODE_ENV === 'production'`).
 */
export function isDevDemoEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV === 'production') {
    return false;
  }

  const flag = env.ENABLE_DEMO_MODE?.trim().toLowerCase();
  if (flag === 'false' || flag === '0') {
    return false;
  }

  if (env.NODE_ENV === 'test') {
    return flag === 'true' || flag === '1';
  }

  return env.NODE_ENV === 'development';
}

export function matchesDemoCredentials(email: string, password: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== DEMO_ACCOUNT_EMAIL) {
    return false;
  }

  const actualBytes = Buffer.from(password, 'utf8');
  const expectedBytes = Buffer.from(DEMO_ACCOUNT_PASSWORD, 'utf8');
  if (actualBytes.length !== expectedBytes.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBytes, expectedBytes);
}

interface DevStoredItem {
  id: string;
  type: 'LOST' | 'FOUND';
  status: 'OPEN' | 'CLAIM_PENDING' | 'RECOVERED' | 'CLOSED' | 'EXPIRED';
  title: string;
  publicDescription: string;
  privateDetails: string | null;
  contactPreference: 'IN_APP' | 'EMAIL' | 'INSTITUTION_DESK';
  dateLostOrFound: Date;
  createdAt: Date;
  updatedAt: Date;
  recoveredAt: Date | null;
  deletedAt: Date | null;
  isPublished: boolean;
  reportedByUserId: string;
  reportedByFullName: string;
  institutionId: string | null;
  categorySlug: string;
  referenceNumber: string;
  location: {
    address: string | null;
    landmark: string | null;
    city: string;
    state: string;
    postalCode: string | null;
  };
}

function getCategoryMeta(slug: string) {
  const found = ITEM_CATEGORIES.find((c) => c.id === slug);
  return {
    id: `6740ca7e00000000000000${String(Math.max(0, ITEM_CATEGORIES.findIndex((c) => c.id === slug))).padStart(2, '0')}`,
    slug: found?.id ?? slug,
    name: found?.name ?? 'Other Belongings',
    iconName: null,
  };
}

function formatDisplayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return parts[0] || 'Verified Member';
  }
  const first = parts[0]!;
  const lastInitial = parts[parts.length - 1]![0]?.toUpperCase() ?? '';
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

function toSummary(item: DevStoredItem): PublicItemSummary {
  return {
    id: item.id,
    type: item.type,
    status: item.status,
    title: item.title,
    publicDescription: item.publicDescription,
    dateLostOrFound: item.dateLostOrFound.toISOString(),
    createdAt: item.createdAt.toISOString(),
    recoveredAt: item.recoveredAt ? item.recoveredAt.toISOString() : null,
    category: getCategoryMeta(item.categorySlug),
    location: {
      city: item.location.city,
      state: item.location.state,
      landmark: item.location.landmark,
      postalCode: item.location.postalCode,
    },
    institution: null,
    primaryImage: null,
    referenceNumber: item.referenceNumber,
    hasPrivateVerificationClues: Boolean(item.privateDetails && item.privateDetails.trim().length > 0),
  };
}

function toDetail(item: DevStoredItem, canManage: boolean): PublicItemDetail {
  return {
    ...toSummary(item),
    contactPreference: item.contactPreference,
    images: [],
    address: item.location.address,
    reportedByDisplayName: formatDisplayName(item.reportedByFullName),
    canManage,
  };
}

function createInitialDevItems(): DevStoredItem[] {
  const now = Date.now();
  return [
    {
      id: '6740de000000000000000001',
      type: 'LOST',
      status: 'OPEN',
      title: 'Black Leather Bifold Wallet near Rajiv Chowk Gate 6',
      publicDescription:
        'Lost a matte black leather bifold wallet while switching from Yellow Line to Blue Line during evening rush hour.',
      privateDetails: 'Contains college library card ending in 4829 and a silver Ganesh coin inside.',
      contactPreference: 'IN_APP',
      dateLostOrFound: new Date(now - 2 * 24 * 60 * 60 * 1000),
      createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
      recoveredAt: null,
      deletedAt: null,
      isPublished: true,
      reportedByUserId: DEMO_ACCOUNT_USER_ID,
      reportedByFullName: DEMO_ACCOUNT_FULL_NAME,
      institutionId: null,
      categorySlug: 'wallets_bags',
      referenceNumber: 'LF-LST-DEMO01',
      location: {
        address: 'Rajiv Chowk Metro Station Concourse',
        landmark: 'Gate 6 Escalator',
        city: 'New Delhi',
        state: 'Delhi',
        postalCode: '110001',
      },
    },
    {
      id: '6740de000000000000000002',
      type: 'FOUND',
      status: 'OPEN',
      title: 'Blue Canvas Laptop Sleeve Found at Terminal 2',
      publicDescription:
        'Found a navy blue 14-inch zippered laptop sleeve on a seating bench near Domestic Departure Gate 14.',
      privateDetails: 'Has two hackathon stickers on the inner pocket and a USB-C presenter dongle.',
      contactPreference: 'IN_APP',
      dateLostOrFound: new Date(now - 1 * 24 * 60 * 60 * 1000),
      createdAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
      recoveredAt: null,
      deletedAt: null,
      isPublished: true,
      reportedByUserId: '67400000000000000000de02',
      reportedByFullName: 'Meera Nair',
      institutionId: null,
      categorySlug: 'electronics',
      referenceNumber: 'LF-FND-DEMO02',
      location: {
        address: 'Kempegowda International Airport T2',
        landmark: 'Domestic Departure Gate 14',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560300',
      },
    },
  ];
}

const globalForDevDemo = globalThis as unknown as {
  devDemoItems?: DevStoredItem[];
};

function getStore(): DevStoredItem[] {
  if (!globalForDevDemo.devDemoItems) {
    globalForDevDemo.devDemoItems = createInitialDevItems();
  }
  return globalForDevDemo.devDemoItems;
}

function canManageDevItem(
  item: DevStoredItem,
  actor?: { id: string; role: UserRole } | null
): boolean {
  if (!actor) {
    return false;
  }
  if (actor.role === 'PLATFORM_ADMIN') {
    return true;
  }
  return item.reportedByUserId === actor.id;
}

export const devDemoItemStore = {
  create(
    actor: { id: string; role: UserRole },
    input: CreateItemInput,
    referenceNumber: string
  ): PublicItemDetail {
    const now = new Date();
    const id = crypto.randomBytes(12).toString('hex');
    const created: DevStoredItem = {
      id,
      type: input.type,
      status: 'OPEN',
      title: input.title,
      publicDescription: input.publicDescription,
      privateDetails: input.privateDetails ?? null,
      contactPreference: input.contactPreference,
      dateLostOrFound: input.dateLostOrFound,
      createdAt: now,
      updatedAt: now,
      recoveredAt: null,
      deletedAt: null,
      isPublished: true,
      reportedByUserId: actor.id,
      reportedByFullName: DEMO_ACCOUNT_FULL_NAME,
      institutionId: input.institutionId ?? null,
      categorySlug: input.categorySlug,
      referenceNumber,
      location: {
        address: input.location.address ?? null,
        landmark: input.location.landmark ?? null,
        city: input.location.city,
        state: input.location.state,
        postalCode: input.location.postalCode ?? null,
      },
    };

    getStore().unshift(created);
    return toDetail(created, true);
  },

  search(query: ItemSearchQuery): PaginatedItemsResponse {
    let items = getStore().filter((item) => item.deletedAt === null && item.isPublished);

    if (query.type) {
      items = items.filter((i) => i.type === query.type);
    }
    if (query.status) {
      items = items.filter((i) => i.status === query.status);
    }
    if (query.category) {
      items = items.filter((i) => i.categorySlug === query.category);
    }
    if (query.state) {
      items = items.filter((i) => i.location.state === query.state);
    }
    if (query.city) {
      const cityLower = query.city.toLowerCase();
      items = items.filter((i) => i.location.city.toLowerCase().includes(cityLower));
    }
    if (query.q) {
      const qLower = query.q.toLowerCase();
      // Privacy invariant: NEVER match against privateDetails
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(qLower) ||
          i.publicDescription.toLowerCase().includes(qLower) ||
          i.location.city.toLowerCase().includes(qLower) ||
          (i.location.landmark?.toLowerCase().includes(qLower) ?? false) ||
          i.referenceNumber.toLowerCase().includes(qLower)
      );
    }

    const dir = query.order === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      const aTime = a[query.sort].getTime();
      const bTime = b[query.sort].getTime();
      return (aTime - bTime) * dir;
    });

    const total = items.length;
    const start = (query.page - 1) * query.limit;
    const paged = items.slice(start, start + query.limit);

    return {
      items: paged.map(toSummary),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  getById(id: string, viewer?: { id: string; role: UserRole } | null): PublicItemDetail | null {
    const found = getStore().find((i) => i.id === id && i.deletedAt === null);
    if (!found) {
      return null;
    }
    const canManage = canManageDevItem(found, viewer);
    if (!found.isPublished && !canManage) {
      return null;
    }
    return toDetail(found, canManage);
  },

  update(
    id: string,
    actor: { id: string; role: UserRole },
    input: UpdateItemInput
  ): { status: 'ok'; item: PublicItemDetail } | { status: 'not_found' | 'forbidden' } {
    const found = getStore().find((i) => i.id === id && i.deletedAt === null);
    if (!found) {
      return { status: 'not_found' };
    }
    if (!canManageDevItem(found, actor)) {
      return { status: 'forbidden' };
    }

    if (input.title !== undefined) found.title = input.title;
    if (input.publicDescription !== undefined) found.publicDescription = input.publicDescription;
    if (input.privateDetails !== undefined) found.privateDetails = input.privateDetails;
    if (input.contactPreference !== undefined) found.contactPreference = input.contactPreference;
    if (input.isPublished !== undefined) found.isPublished = input.isPublished;
    if (input.status !== undefined) {
      found.status = input.status;
      found.recoveredAt = input.status === 'RECOVERED' ? new Date() : null;
    }
    found.updatedAt = new Date();

    return { status: 'ok', item: toDetail(found, true) };
  },

  softDelete(
    id: string,
    actor: { id: string; role: UserRole }
  ): 'ok' | 'not_found' | 'forbidden' {
    const found = getStore().find((i) => i.id === id && i.deletedAt === null);
    if (!found) {
      return 'not_found';
    }
    if (!canManageDevItem(found, actor)) {
      return 'forbidden';
    }

    found.deletedAt = new Date();
    found.isPublished = false;
    found.status = 'CLOSED';
    found.updatedAt = new Date();
    return 'ok';
  },

  resetForTests(): void {
    globalForDevDemo.devDemoItems = createInitialDevItems();
  },
};
