import { POST } from '@/app/api/tickets/[id]/messages/route';
import {
  createTestScenario,
  createTestUser,
  cleanupTestData,
  prisma,
  toAuthenticatedUser,
} from '@/tests/utils/test-helpers';
import { randomUUID } from 'crypto';
import { formatRoleTitle } from '@/lib/format';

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

describe('POST /api/tickets/[id]/messages', () => {
  let user: Awaited<ReturnType<typeof createTestUser>>;
  let scenario: Awaited<ReturnType<typeof createTestScenario>>;
  const propertyManagerTitle = formatRoleTitle('PROPERTY_MANAGER');

  beforeEach(async () => {
    await cleanupTestData();
    user = await createTestUser(undefined, 'test123', 'Alice Manager');
    scenario = await createTestScenario();

    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue(toAuthenticatedUser(user));
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  it('should append signature automatically when creating a message', async () => {
    const params = Promise.resolve({ id: scenario.ticket.id });
    const request = new Request(
      `http://localhost/api/tickets/${scenario.ticket.id}/messages`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: 'Follow-up visit',
          body: 'Please confirm if tomorrow 10:00 works for you.',
        }),
      }
    );

    const response = await POST(request, { params });
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.body).toContain(`Alice Manager, ${propertyManagerTitle}`);
    expect(data.body).toContain('Casae -');

    const storedMessage = await prisma.message.findUnique({
      where: { id: data.id },
    });
    expect(storedMessage?.body).toContain(`Alice Manager, ${propertyManagerTitle}`);
  });

  it('should return 401 when user is not authenticated', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValueOnce(null);

    const params = Promise.resolve({ id: scenario.ticket.id });
    const request = new Request(
      `http://localhost/api/tickets/${scenario.ticket.id}/messages`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: 'Test',
          body: 'Body',
        }),
      }
    );

    const response = await POST(request, { params });
    expect(response.status).toBe(401);
  });

  it('should return 404 for non-existent ticket', async () => {
    const params = Promise.resolve({ id: randomUUID() });
    const request = new Request('http://localhost/api/tickets/non-existent/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: 'Test',
        body: 'Body',
      }),
    });

    const response = await POST(request, { params });
    expect(response.status).toBe(404);
  });
});

