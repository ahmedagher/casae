import { GET } from '@/app/api/tenants/route';
import {
  createTestScenario,
  createTestUser,
  createAuthToken,
  cleanupTestData,
  prisma,
  toAuthenticatedUser,
} from '@/tests/utils/test-helpers';

// Mock next/headers
jest.mock('next/headers', () => ({
  cookies: jest.fn(() => ({
    get: jest.fn(),
  })),
}));

// Mock getCurrentUser
jest.mock('@/lib/auth', () => ({
  ...jest.requireActual('@/lib/auth'),
  getCurrentUser: jest.fn(),
}));

describe('GET /api/tenants', () => {
  let user: Awaited<ReturnType<typeof createTestUser>>;
  let scenario: Awaited<ReturnType<typeof createTestScenario>>;

  beforeEach(async () => {
    await cleanupTestData();
    user = await createTestUser();
    scenario = await createTestScenario();

    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue(toAuthenticatedUser(user));
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  it('should return all tenants', async () => {
    // Create additional tenant
    await prisma.tenant.create({
      data: {
        name: 'Jane Doe',
        email: 'jane@example.com',
        personal_phone: '+41 79 999 99 99',
        salary_chf: 6000,
      },
    });

    const request = new Request('http://localhost/api/tenants');
    const response = await GET(request);
    const tenants = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(tenants)).toBe(true);
    expect(tenants.length).toBeGreaterThanOrEqual(2);
  });

  it('should NOT expose sensitive fields in response', async () => {
    const request = new Request('http://localhost/api/tenants');
    const response = await GET(request);
    const tenants = await response.json();

    expect(response.status).toBe(200);
    if (tenants.length > 0) {
      expect(tenants[0]).not.toHaveProperty('personal_phone');
      expect(tenants[0]).not.toHaveProperty('salary_chf');
    }
  });

  it('should include safe fields in response', async () => {
    const request = new Request('http://localhost/api/tenants');
    const response = await GET(request);
    const tenants = await response.json();

    expect(response.status).toBe(200);
    if (tenants.length > 0) {
      expect(tenants[0]).toHaveProperty('name');
      expect(tenants[0]).toHaveProperty('email');
      expect(tenants[0]).toHaveProperty('id');
    }
  });
});

