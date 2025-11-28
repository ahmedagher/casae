import { POST } from '@/app/api/tickets/route';
import {
  createTestScenario,
  createTestUser,
  createAuthToken,
  cleanupTestData,
  prisma,
  toAuthenticatedUser,
} from '@/tests/utils/test-helpers';

// Mock next/headers
const mockCookies = {
  get: jest.fn(),
};

jest.mock('next/headers', () => ({
  cookies: jest.fn(() => mockCookies),
}));

// Mock getCurrentUser
jest.mock('@/lib/auth', () => ({
  ...jest.requireActual('@/lib/auth'),
  getCurrentUser: jest.fn(),
}));

describe('POST /api/tickets', () => {
  let user: Awaited<ReturnType<typeof createTestUser>>;
  let token: string;
  let scenario: Awaited<ReturnType<typeof createTestScenario>>;

  beforeEach(async () => {
    await cleanupTestData();
    user = await createTestUser();
    token = await createAuthToken(user.id, user.email, user.role);
    scenario = await createTestScenario();

    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue(toAuthenticatedUser(user));
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  it('should create a new ticket', async () => {
    const request = new Request('http://localhost/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'New Ticket',
        description: 'Ticket description',
        criticalLevel: 'high',
      }),
    });

    const response = await POST(request);
    const ticket = await response.json();

    expect(response.status).toBe(201);
    expect(ticket).toBeDefined();
    expect(ticket.title).toBe('New Ticket');
    expect(ticket.criticalLevel).toBe('high');
    expect(ticket.status).toBe('open');
  });

  it('should create ticket logs for initial status and critical level', async () => {
    const request = new Request('http://localhost/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'New Ticket',
        description: 'Ticket description',
        criticalLevel: 'high',
      }),
    });

    const response = await POST(request);
    const ticket = await response.json();

    // Check that ticket logs were created
    const logs = await prisma.ticketLog.findMany({
      where: { ticketId: ticket.id },
    });

    expect(logs.length).toBeGreaterThanOrEqual(2);
    expect(logs.some(log => log.logType === 'status')).toBe(true);
    expect(logs.some(log => log.logType === 'criticalLevel')).toBe(true);
  });

  it('should reject invalid unitId', async () => {
    const request = new Request('http://localhost/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unitId: 'invalid-uuid',
        tenantId: scenario.tenant.id,
        title: 'New Ticket',
        description: 'Ticket description',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('should reject missing required fields', async () => {
    const request = new Request('http://localhost/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'New Ticket',
        // Missing unitId, tenantId, description
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('should default critical level to medium if not provided', async () => {
    const request = new Request('http://localhost/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unitId: scenario.unit.id,
        tenantId: scenario.tenant.id,
        title: 'New Ticket',
        description: 'Ticket description',
      }),
    });

    const response = await POST(request);
    const ticket = await response.json();

    expect(response.status).toBe(201);
    expect(ticket.criticalLevel).toBe('medium');
  });
});

// Helper function
async function createTestTicket(unitId: string, tenantId: string, title: string, description: string, status: string, criticalLevel: string) {
  return await prisma.ticket.create({
    data: {
      unitId,
      tenantId,
      title,
      description,
      status,
      criticalLevel,
    },
  });
}

