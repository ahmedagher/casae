import { PATCH } from '@/app/api/tickets/[id]/route';
import {
  createTestScenario,
  createTestUser,
  createAuthToken,
  cleanupTestData,
  prisma,
  toAuthenticatedUser,
} from '@/tests/utils/test-helpers';
import type { TicketStatus, TicketCriticalLevel } from '@/types/tickets';
import { randomUUID } from 'crypto';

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

describe('PATCH /api/tickets/[id]', () => {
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

  it('should update ticket status', async () => {
    const params = Promise.resolve({ id: scenario.ticket.id });
    const request = new Request('http://localhost/api/tickets/' + scenario.ticket.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'in_progress',
      }),
    });

    const response = await PATCH(request, { params });
    const ticket = await response.json();

    expect(response.status).toBe(200);
    expect(ticket.status).toBe('in_progress');
    
    // Verify type safety
    const status: TicketStatus = ticket.status;
    expect(['open', 'in_progress', 'resolved']).toContain(status);

    // Check that a log entry was created
    const logs = await prisma.ticketLog.findMany({
      where: { ticketId: scenario.ticket.id, logType: 'status' },
      orderBy: { createdAt: 'desc' },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].newValue).toBe('in_progress');
  });

  it('should update ticket critical level', async () => {
    const params = Promise.resolve({ id: scenario.ticket.id });
    const request = new Request('http://localhost/api/tickets/' + scenario.ticket.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        criticalLevel: 'high',
      }),
    });

    const response = await PATCH(request, { params });
    const ticket = await response.json();

    expect(response.status).toBe(200);
    expect(ticket.criticalLevel).toBe('high');
    
    // Verify type safety
    const criticalLevel: TicketCriticalLevel = ticket.criticalLevel;
    expect(['low', 'medium', 'high']).toContain(criticalLevel);

    // Check that a log entry was created
    const logs = await prisma.ticketLog.findMany({
      where: { ticketId: scenario.ticket.id, logType: 'criticalLevel' },
      orderBy: { createdAt: 'desc' },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].newValue).toBe('high');
  });

  it('should update both status and critical level', async () => {
    const params = Promise.resolve({ id: scenario.ticket.id });
    const request = new Request('http://localhost/api/tickets/' + scenario.ticket.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'resolved',
        criticalLevel: 'low',
      }),
    });

    const response = await PATCH(request, { params });
    const ticket = await response.json();

    expect(response.status).toBe(200);
    expect(ticket.status).toBe('resolved');
    expect(ticket.criticalLevel).toBe('low');

    // Check that log entries were created for both
    const logs = await prisma.ticketLog.findMany({
      where: { ticketId: scenario.ticket.id },
      orderBy: { createdAt: 'desc' },
    });
    expect(logs.some(log => log.logType === 'status' && log.newValue === 'resolved')).toBe(true);
    expect(logs.some(log => log.logType === 'criticalLevel' && log.newValue === 'low')).toBe(true);
  });

  it('should reject invalid status', async () => {
    const params = Promise.resolve({ id: scenario.ticket.id });
    const request = new Request('http://localhost/api/tickets/' + scenario.ticket.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'invalid_status',
      }),
    });

    const response = await PATCH(request, { params });
    expect(response.status).toBe(400);
  });

  it('should reject invalid critical level', async () => {
    const params = Promise.resolve({ id: scenario.ticket.id });
    const request = new Request('http://localhost/api/tickets/' + scenario.ticket.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        criticalLevel: 'invalid_level',
      }),
    });

    const response = await PATCH(request, { params });
    expect(response.status).toBe(400);
  });

  it('should return 404 for non-existent ticket', async () => {
    const params = Promise.resolve({ id: randomUUID() });
    const request = new Request('http://localhost/api/tickets/non-existent-id', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'resolved',
      }),
    });

    const response = await PATCH(request, { params });
    expect(response.status).toBe(404);
  });
});

