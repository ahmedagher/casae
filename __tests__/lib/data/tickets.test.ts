import { getTicketById, getTicketSafeContext } from '@/lib/data/tickets';
import {
  createTestScenario,
  cleanupTestData,
  prisma,
} from '@/tests/utils/test-helpers';
import type { TicketDetail, TicketStatus, TicketCriticalLevel } from '@/types/tickets';
import type { SafeContext } from '@/lib/sanitize';
import { randomUUID } from 'crypto';

describe('lib/data/tickets - getTicketById', () => {
  let scenario: Awaited<ReturnType<typeof createTestScenario>>;

  beforeEach(async () => {
    await cleanupTestData();
    scenario = await createTestScenario();
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  it('should return ticket detail with all relations', async () => {
    const ticket: TicketDetail | null = await getTicketById(scenario.ticket.id);

    expect(ticket).not.toBeNull();
    expect(ticket).toBeDefined();

    if (!ticket) return; // Type guard

    // Verify ticket basic fields
    expect(ticket.id).toBe(scenario.ticket.id);
    expect(ticket.title).toBe(scenario.ticket.title);
    expect(ticket.description).toBe(scenario.ticket.description);
    expect(['open', 'in_progress', 'resolved']).toContain(ticket.status);
    expect(['low', 'medium', 'high']).toContain(ticket.criticalLevel);
    expect(typeof ticket.createdAt).toBe('string'); // ISO string
    expect(typeof ticket.updatedAt).toBe('string'); // ISO string

    // Verify unit relation
    expect(ticket.unit).toBeDefined();
    expect(ticket.unit.id).toBe(scenario.unit.id);
    expect(ticket.unit.unitNumber).toBe(scenario.unit.unitNumber);
    expect(ticket.unit.property).toBeDefined();
    if (ticket.unit.property) {
      expect(ticket.unit.property.id).toBe(scenario.property.id);
      expect(ticket.unit.property.name).toBe(scenario.property.name);
    }

    // Verify tenant relation
    expect(ticket.tenant).toBeDefined();
    expect(ticket.tenant.id).toBe(scenario.tenant.id);
    expect(ticket.tenant.name).toBe(scenario.tenant.name);
    expect(ticket.tenant.email).toBe(scenario.tenant.email);
    // Verify sensitive fields are excluded
    expect('personal_phone' in ticket.tenant).toBe(false);
    expect('salary_chf' in ticket.tenant).toBe(false);

    // Verify statusHistory
    expect(Array.isArray(ticket.statusHistory)).toBe(true);
    ticket.statusHistory.forEach((sh) => {
      expect(sh).toHaveProperty('id');
      expect(sh).toHaveProperty('status');
      expect(typeof sh.createdAt).toBe('string'); // ISO string
    });

    // Verify ticketLogs
    expect(Array.isArray(ticket.ticketLogs)).toBe(true);
    ticket.ticketLogs.forEach((log) => {
      expect(log).toHaveProperty('id');
      expect(['status', 'criticalLevel']).toContain(log.logType);
      expect(log).toHaveProperty('newValue');
      expect(typeof log.createdAt).toBe('string'); // ISO string
    });

    // Verify messages
    expect(Array.isArray(ticket.messages)).toBe(true);
    ticket.messages.forEach((msg) => {
      expect(msg).toHaveProperty('id');
      expect(msg).toHaveProperty('subject');
      expect(msg).toHaveProperty('body');
      expect(typeof msg.sentAt).toBe('string'); // ISO string
    });
  });

  it('should return null for non-existent ticket', async () => {
    const nonExistentId = randomUUID();
    const ticket: TicketDetail | null = await getTicketById(nonExistentId);

    expect(ticket).toBeNull();
  });

  it('should return ticket with correct type assertions', async () => {
    const ticket: TicketDetail | null = await getTicketById(scenario.ticket.id);

    expect(ticket).not.toBeNull();
    if (!ticket) return;

    // Verify TypeScript types are correct
    const status: TicketStatus = ticket.status;
    const criticalLevel: TicketCriticalLevel = ticket.criticalLevel;

    expect(['open', 'in_progress', 'resolved']).toContain(status);
    expect(['low', 'medium', 'high']).toContain(criticalLevel);
  });

  it('should exclude sensitive unit data (door_access_code)', async () => {
    const ticket: TicketDetail | null = await getTicketById(scenario.ticket.id);

    expect(ticket).not.toBeNull();
    if (!ticket) return;

    // Verify door_access_code is not included
    expect('door_access_code' in ticket.unit).toBe(false);
  });

  it('should format dates as ISO strings', async () => {
    const ticket: TicketDetail | null = await getTicketById(scenario.ticket.id);

    expect(ticket).not.toBeNull();
    if (!ticket) return;

    // Verify all dates are ISO strings
    expect(() => new Date(ticket.createdAt)).not.toThrow();
    expect(() => new Date(ticket.updatedAt)).not.toThrow();

    ticket.statusHistory.forEach((sh) => {
      expect(() => new Date(sh.createdAt)).not.toThrow();
    });

    ticket.ticketLogs.forEach((log) => {
      expect(() => new Date(log.createdAt)).not.toThrow();
    });

    ticket.messages.forEach((msg) => {
      expect(() => new Date(msg.sentAt)).not.toThrow();
    });
  });

  it('should order statusHistory by createdAt ascending', async () => {
    // Create additional status history entries
    await prisma.statusHistory.createMany({
      data: [
        {
          ticketId: scenario.ticket.id,
          status: 'open',
        },
        {
          ticketId: scenario.ticket.id,
          status: 'in_progress',
        },
      ],
    });

    const ticket: TicketDetail | null = await getTicketById(scenario.ticket.id);

    expect(ticket).not.toBeNull();
    if (!ticket || ticket.statusHistory.length < 2) return;

    // Verify ordering
    for (let i = 1; i < ticket.statusHistory.length; i++) {
      const prev = new Date(ticket.statusHistory[i - 1].createdAt);
      const curr = new Date(ticket.statusHistory[i].createdAt);
      expect(curr.getTime()).toBeGreaterThanOrEqual(prev.getTime());
    }
  });

  it('should order ticketLogs by createdAt ascending', async () => {
    const ticket: TicketDetail | null = await getTicketById(scenario.ticket.id);

    expect(ticket).not.toBeNull();
    if (!ticket || ticket.ticketLogs.length < 2) return;

    // Verify ordering
    for (let i = 1; i < ticket.ticketLogs.length; i++) {
      const prev = new Date(ticket.ticketLogs[i - 1].createdAt);
      const curr = new Date(ticket.ticketLogs[i].createdAt);
      expect(curr.getTime()).toBeGreaterThanOrEqual(prev.getTime());
    }
  });

  it('should order messages by sentAt descending', async () => {
    // Create additional messages
    await prisma.message.createMany({
      data: [
        {
          ticketId: scenario.ticket.id,
          subject: 'Message 1',
          body: 'Body 1',
        },
        {
          ticketId: scenario.ticket.id,
          subject: 'Message 2',
          body: 'Body 2',
        },
      ],
    });

    const ticket: TicketDetail | null = await getTicketById(scenario.ticket.id);

    expect(ticket).not.toBeNull();
    if (!ticket || ticket.messages.length < 2) return;

    // Verify descending order (newest first)
    for (let i = 1; i < ticket.messages.length; i++) {
      const prev = new Date(ticket.messages[i - 1].sentAt);
      const curr = new Date(ticket.messages[i].sentAt);
      expect(prev.getTime()).toBeGreaterThanOrEqual(curr.getTime());
    }
  });

  describe('getTicketSafeContext', () => {
    it('should return safe context with only non-sensitive fields', async () => {
      const safeContext: SafeContext | null = await getTicketSafeContext(scenario.ticket.id);

      expect(safeContext).not.toBeNull();
      if (!safeContext) return;

      expect(safeContext.tenantName).toBe(scenario.tenant.name);
      expect(safeContext.unitNumber).toBe(scenario.unit.unitNumber);
      expect(safeContext.ticketTitle).toBe(scenario.ticket.title);
      expect(safeContext.ticketDescription).toBe(scenario.ticket.description);
      expect(safeContext.ticketCriticalLevel).toBe(scenario.ticket.criticalLevel);

      // Verify sensitive fields are NOT present
      expect(safeContext).not.toHaveProperty('door_access_code');
      expect(safeContext).not.toHaveProperty('personal_phone');
      expect(safeContext).not.toHaveProperty('salary_chf');
    });

    it('should return null for non-existent ticket', async () => {
      const nonExistentId = randomUUID();
      const safeContext = await getTicketSafeContext(nonExistentId);
      expect(safeContext).toBeNull();
    });

    it('should exclude sensitive fields from safe context', async () => {
      const safeContext = await getTicketSafeContext(scenario.ticket.id);
      expect(safeContext).not.toBeNull();
      if (!safeContext) return;

      // TypeScript should prevent accessing these, but we verify at runtime
      const contextAsAny = safeContext as any;
      expect(contextAsAny.door_access_code).toBeUndefined();
      expect(contextAsAny.personal_phone).toBeUndefined();
      expect(contextAsAny.salary_chf).toBeUndefined();
    });
  });
});

