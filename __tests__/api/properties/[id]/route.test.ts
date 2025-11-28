import { GET } from '@/app/api/properties/[id]/route';
import {
  createTestScenario,
  createTestUser,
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

describe('GET /api/properties/[id]', () => {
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

  it('should return property by ID', async () => {
    // Verify property exists in database
    const dbProperty = await prisma.property.findUnique({
      where: { id: scenario.property.id },
    });
    expect(dbProperty).not.toBeNull();

    const request = new Request('http://localhost/api/properties/123');
    const response = await GET(request, {
      params: { id: scenario.property.id },
    });
    const property = await response.json();

    expect(response.status).toBe(200);
    expect(property).toHaveProperty('id', scenario.property.id);
    expect(property).toHaveProperty('name', scenario.property.name);
    expect(property).toHaveProperty('address', scenario.property.address);
  });

  it('should return only id, name, and address fields', async () => {
    const request = new Request('http://localhost/api/properties/123');
    const response = await GET(request, {
      params: { id: scenario.property.id },
    });
    const property = await response.json();

    expect(response.status).toBe(200);
    expect(property).toHaveProperty('id');
    expect(property).toHaveProperty('name');
    expect(property).toHaveProperty('address');
    expect(property).not.toHaveProperty('createdAt');
    expect(property).not.toHaveProperty('updatedAt');
    expect(property).not.toHaveProperty('units');
  });

  it('should return 404 for non-existent property', async () => {
    const nonExistentId = '00000000-0000-0000-0000-000000000000';
    const request = new Request('http://localhost/api/properties/123');
    const response = await GET(request, {
      params: { id: nonExistentId },
    });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data).toHaveProperty('error', 'Property not found');
  });

  it('should handle invalid UUID format gracefully', async () => {
    const request = new Request('http://localhost/api/properties/123');
    const response = await GET(request, {
      params: { id: 'invalid-uuid' },
    });
    const data = await response.json();

    // Prisma will return null for invalid UUID format, resulting in 404
    // (Prisma doesn't throw for invalid UUIDs, it just returns null)
    expect(response.status).toBe(404);
    expect(data).toHaveProperty('error', 'Property not found');
  });
});

