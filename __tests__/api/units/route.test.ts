import { GET } from '@/app/api/units/route';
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

describe('GET /api/units', () => {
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

  it('should return all units', async () => {
    // Create additional units
    await prisma.unit.create({
      data: {
        propertyId: scenario.property.id,
        unitNumber: '102',
        door_access_code: '5678',
      },
    });

    const request = new Request('http://localhost/api/units');
    const response = await GET(request);
    const units = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(units)).toBe(true);
    expect(units.length).toBeGreaterThanOrEqual(2);
  });

  it('should include property information', async () => {
    const request = new Request('http://localhost/api/units');
    const response = await GET(request);
    const units = await response.json();

    expect(response.status).toBe(200);
    if (units.length > 0) {
      expect(units[0]).toHaveProperty('property');
      expect(units[0].property).toHaveProperty('name');
    }
  });

  it('should NOT expose door_access_code in response', async () => {
    const request = new Request('http://localhost/api/units');
    const response = await GET(request);
    const units = await response.json();

    expect(response.status).toBe(200);
    if (units.length > 0) {
      expect(units[0]).not.toHaveProperty('door_access_code');
    }
  });
});

