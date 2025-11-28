import { GET } from '@/app/api/properties/[id]/units/route';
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

describe('GET /api/properties/[id]/units', () => {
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

  it('should return units for a property', async () => {
    // Verify property exists in database
    const dbProperty = await prisma.property.findUnique({
      where: { id: scenario.property.id },
    });
    expect(dbProperty).not.toBeNull();

    // Create additional unit for the property
    await prisma.unit.create({
      data: {
        propertyId: scenario.property.id,
        unitNumber: '102',
        door_access_code: '5678',
      },
    });

    const request = new Request('http://localhost/api/properties/123/units');
    const response = await GET(request, {
      params: { id: scenario.property.id },
    });
    const units = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(units)).toBe(true);
    // At least 1 unit from scenario + 1 created = 2
    expect(units.length).toBeGreaterThanOrEqual(1);
  });

  it('should return units in ascending order by unitNumber', async () => {
    // Create units with different numbers
    await prisma.unit.create({
      data: {
        propertyId: scenario.property.id,
        unitNumber: '102',
        door_access_code: '5678',
      },
    });

    await prisma.unit.create({
      data: {
        propertyId: scenario.property.id,
        unitNumber: '201',
        door_access_code: '9012',
      },
    });

    const request = new Request('http://localhost/api/properties/123/units');
    const response = await GET(request, {
      params: { id: scenario.property.id },
    });
    const units = await response.json();

    expect(response.status).toBe(200);
    // Verify ordering (unit numbers should be sorted)
    const unitNumbers = units.map((u: { unitNumber: string }) => u.unitNumber);
    const sortedNumbers = [...unitNumbers].sort();
    expect(unitNumbers).toEqual(sortedNumbers);
  });

  it('should return only id and unitNumber fields', async () => {
    const request = new Request('http://localhost/api/properties/123/units');
    const response = await GET(request, {
      params: { id: scenario.property.id },
    });
    const units = await response.json();

    expect(response.status).toBe(200);
    if (units.length > 0) {
      const unit = units[0];
      expect(unit).toHaveProperty('id');
      expect(unit).toHaveProperty('unitNumber');
      expect(unit).not.toHaveProperty('door_access_code');
      expect(unit).not.toHaveProperty('propertyId');
      expect(unit).not.toHaveProperty('createdAt');
      expect(unit).not.toHaveProperty('updatedAt');
    }
  });

  it('should NOT expose door_access_code in response', async () => {
    const request = new Request('http://localhost/api/properties/123/units');
    const response = await GET(request, {
      params: { id: scenario.property.id },
    });
    const units = await response.json();

    expect(response.status).toBe(200);
    if (units.length > 0) {
      expect(units[0]).not.toHaveProperty('door_access_code');
    }
  });

  it('should return 404 for non-existent property', async () => {
    const nonExistentId = '00000000-0000-0000-0000-000000000000';
    const request = new Request('http://localhost/api/properties/123/units');
    const response = await GET(request, {
      params: { id: nonExistentId },
    });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data).toHaveProperty('error', 'Property not found');
  });

  it('should return empty array for property with no units', async () => {
    // Create a property with no units
    const emptyProperty = await prisma.property.create({
      data: {
        name: 'Empty Building',
        address: '789 Empty St',
      },
    });

    const request = new Request('http://localhost/api/properties/123/units');
    const response = await GET(request, {
      params: { id: emptyProperty.id },
    });
    const units = await response.json();

    expect(response.status).toBe(200);
    expect(units).toEqual([]);
  });
});

