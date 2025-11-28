import { GET } from '@/app/api/properties/names/route';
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

describe('GET /api/properties/names', () => {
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

  it('should return property names in alphabetical order', async () => {
    // Create additional properties with different names
    await prisma.property.create({
      data: {
        name: 'Zebra Apartments',
        address: '123 Zebra St',
      },
    });

    await prisma.property.create({
      data: {
        name: 'Alpha Building',
        address: '456 Alpha Ave',
      },
    });

    const request = new Request('http://localhost/api/properties/names');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('properties');
    expect(Array.isArray(data.properties)).toBe(true);
    expect(data.properties.length).toBeGreaterThanOrEqual(3);

    // Verify alphabetical ordering
    const names = data.properties.map((p: { name: string }) => p.name);
    const sortedNames = [...names].sort();
    expect(names).toEqual(sortedNames);
  });

  it('should return only id and name fields', async () => {
    const request = new Request('http://localhost/api/properties/names');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    if (data.properties.length > 0) {
      const property = data.properties[0];
      expect(property).toHaveProperty('id');
      expect(property).toHaveProperty('name');
      expect(property).not.toHaveProperty('address');
      expect(property).not.toHaveProperty('createdAt');
      expect(property).not.toHaveProperty('updatedAt');
    }
  });

  it('should return empty array when no properties exist', async () => {
    await cleanupTestData();

    const request = new Request('http://localhost/api/properties/names');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.properties).toEqual([]);
  });
});

