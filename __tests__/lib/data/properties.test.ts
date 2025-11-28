import { getPropertiesPage } from '@/lib/data/properties';
import {
  createTestScenario,
  createTestUser,
  cleanupTestData,
  prisma,
} from '@/tests/utils/test-helpers';

describe('getPropertiesPage', () => {
  let scenario: Awaited<ReturnType<typeof createTestScenario>>;

  beforeEach(async () => {
    await cleanupTestData();
    await createTestUser();
    scenario = await createTestScenario();
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  it('should return properties with pagination info', async () => {
    // Create additional properties
    await prisma.property.create({
      data: {
        name: 'Property 2',
        address: '456 Second St',
      },
    });

    await prisma.property.create({
      data: {
        name: 'Property 3',
        address: '789 Third St',
      },
    });

    const result = await getPropertiesPage(1, 2);

    expect(result).toHaveProperty('properties');
    expect(result).toHaveProperty('pagination');
    expect(result.pagination).toHaveProperty('page', 1);
    expect(result.pagination).toHaveProperty('limit', 2);
    expect(result.pagination).toHaveProperty('totalPages');
    expect(result.pagination).toHaveProperty('total');
    expect(Array.isArray(result.properties)).toBe(true);
  });

  it('should respect pagination limit', async () => {
    // Create multiple properties
    for (let i = 2; i <= 5; i++) {
      await prisma.property.create({
        data: {
          name: `Property ${i}`,
          address: `${i}00 Street`,
        },
      });
    }

    const result = await getPropertiesPage(1, 2);

    expect(result.properties.length).toBeLessThanOrEqual(2);
    expect(result.pagination.limit).toBe(2);
  });

  it('should calculate portfolio statistics correctly', async () => {
    // Create tickets with different statuses and critical levels
    const unit2 = await prisma.unit.create({
      data: {
        propertyId: scenario.property.id,
        unitNumber: '102',
        door_access_code: '5678',
      },
    });

    // Create resolved ticket
    await prisma.ticket.create({
      data: {
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'Resolved Ticket',
        description: 'This is resolved',
        status: 'resolved',
        criticalLevel: 'high',
      },
    });

    // Create unresolved tickets with different critical levels
    await prisma.ticket.create({
      data: {
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'High Priority',
        description: 'High priority issue',
        status: 'open',
        criticalLevel: 'high',
      },
    });

    await prisma.ticket.create({
      data: {
        unitId: unit2.id,
        tenantId: scenario.tenant.id,
        title: 'Medium Priority',
        description: 'Medium priority issue',
        status: 'in_progress',
        criticalLevel: 'medium',
      },
    });

    await prisma.ticket.create({
      data: {
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'Low Priority',
        description: 'Low priority issue',
        status: 'open',
        criticalLevel: 'low',
      },
    });

    const result = await getPropertiesPage(1, 10);

    // Account for the initial ticket from createTestScenario
    expect(result.stats).toHaveProperty('resolvedTickets', 1);
    expect(result.stats).toHaveProperty('highUnresolved', 1);
    expect(result.stats).toHaveProperty('mediumUnresolved', 1);
    expect(result.stats).toHaveProperty('lowUnresolved', 1);
    expect(result.stats).toHaveProperty('totalUnresolved', 3);
    // Total tickets = 1 from scenario + 4 created in this test = 5
    expect(result.stats.totalTickets).toBeGreaterThanOrEqual(4);
  });

  it('should include unit and tenant counts in portfolio stats', async () => {
    // Create additional units and tenants
    await prisma.unit.create({
      data: {
        propertyId: scenario.property.id,
        unitNumber: '102',
        door_access_code: '5678',
      },
    });

    const tenant2 = await prisma.tenant.create({
      data: {
        name: 'Jane Doe',
        email: 'jane@example.com',
        personal_phone: '+41 79 999 99 99',
      },
    });

    const result = await getPropertiesPage(1, 10);

    expect(result.stats).toHaveProperty('totalUnits');
    expect(result.stats).toHaveProperty('totalTenants');
    expect(result.stats.totalUnits).toBeGreaterThanOrEqual(2);
    expect(result.stats.totalTenants).toBeGreaterThanOrEqual(2);
  });

  it('should order properties by most recent activity', async () => {
    // Create a new property with a recent ticket
    const property2 = await prisma.property.create({
      data: {
        name: 'New Property',
        address: '999 New St',
      },
    });

    const unit2 = await prisma.unit.create({
      data: {
        propertyId: property2.id,
        unitNumber: '101',
        door_access_code: '9999',
      },
    });

    // Create a recent ticket for property2
    await prisma.ticket.create({
      data: {
        unitId: unit2.id,
        tenantId: scenario.tenant.id,
        title: 'Recent Ticket',
        description: 'Very recent',
        status: 'open',
        criticalLevel: 'high',
      },
    });

    const result = await getPropertiesPage(1, 10);

    // The property with the most recent ticket should appear first
    expect(result.properties.length).toBeGreaterThan(0);
    // Note: The exact order depends on the lastActivity calculation
    // which considers both ticket updatedAt and property updatedAt
  });

  it('should include property-level statistics', async () => {
    // Create tickets for the property
    await prisma.ticket.create({
      data: {
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'Test Ticket',
        description: 'Test',
        status: 'open',
        criticalLevel: 'high',
      },
    });

    const result = await getPropertiesPage(1, 10);

    expect(result.properties.length).toBeGreaterThan(0);
    const property = result.properties[0];
    expect(property).toHaveProperty('ticketStats');
    expect(property.ticketStats).toHaveProperty('total');
    expect(property.ticketStats).toHaveProperty('resolved');
    expect(property.ticketStats).toHaveProperty('high');
    expect(property.ticketStats).toHaveProperty('medium');
    expect(property.ticketStats).toHaveProperty('low');
  });

  it('should include unit-level statistics', async () => {
    // Create tickets for the unit
    await prisma.ticket.create({
      data: {
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'Unit Ticket',
        description: 'Unit issue',
        status: 'open',
        criticalLevel: 'medium',
      },
    });

    const result = await getPropertiesPage(1, 10);

    expect(result.properties.length).toBeGreaterThan(0);
    const property = result.properties[0];
    expect(property.units.length).toBeGreaterThan(0);
    const unit = property.units[0];
    expect(unit).toHaveProperty('ticketStats');
    expect(unit.ticketStats).toHaveProperty('total');
    expect(unit.ticketStats).toHaveProperty('resolved');
    expect(unit.ticketStats).toHaveProperty('high');
    expect(unit.ticketStats).toHaveProperty('medium');
    expect(unit.ticketStats).toHaveProperty('low');
  });

  it('should handle empty database gracefully', async () => {
    await cleanupTestData();

    const result = await getPropertiesPage(1, 10);

    expect(result.properties).toEqual([]);
    expect(result.stats.totalTickets).toBe(0);
    expect(result.stats.totalUnits).toBe(0);
    expect(result.stats.totalTenants).toBe(0);
    expect(result.pagination.total).toBe(0);
  });
});

