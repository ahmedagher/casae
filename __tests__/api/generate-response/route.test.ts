import { POST } from '@/app/api/generate-response/route';
import {
  createTestScenario,
  createTestUser,
  cleanupTestData,
  prisma,
  toAuthenticatedUser,
} from '@/tests/utils/test-helpers';
import { formatRoleTitle } from '@/lib/format';
import { sanitizeForAI } from '@/lib/sanitize';
import type { SafeContext } from '@/lib/sanitize';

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

// Mock AI generation
const propertyManagerTitle = formatRoleTitle('PROPERTY_MANAGER');

const mockGenerateEmailDraft = jest.fn((context, userInfo) => ({
  draft: `Subject: Test Email\n\nDear ${context.tenantName},\n\nTest email body.`,
  signature: `${userInfo.name}, ${propertyManagerTitle}\nCasae - ${userInfo.email}`,
  prompt: 'Test prompt',
  isMockResponse: false,
}));

jest.mock('@/lib/ai', () => ({
  generateEmailDraft: (...args: [any, any]) => mockGenerateEmailDraft(...args),
}));

describe('POST /api/generate-response', () => {
  let user: Awaited<ReturnType<typeof createTestUser>>;
  let scenario: Awaited<ReturnType<typeof createTestScenario>>;
  let safeContext: SafeContext;

  beforeEach(async () => {
    await cleanupTestData();
    user = await createTestUser();
    scenario = await createTestScenario();

    // Create safeContext from scenario (simulating what server component does)
    safeContext = sanitizeForAI(scenario.ticket, scenario.tenant, scenario.unit);

    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue(toAuthenticatedUser(user));
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  it('should generate email draft with safeContext', async () => {
    const request = new Request('http://localhost/api/generate-response', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ safeContext }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('draft');
    expect(data).toHaveProperty('signature');
    expect(data.signature).toContain(user.name);
    expect(data).toHaveProperty('isMockResponse');
    expect(data).toHaveProperty('safeContext');
    expect(data.safeContext.tenantName).toBe(scenario.tenant.name);
    expect(data.safeContext.unitNumber).toBe(scenario.unit.unitNumber);
    expect(data.safeContext.ticketTitle).toBe(scenario.ticket.title);
  });

  it('should NOT include sensitive fields in safe context', async () => {
    const request = new Request('http://localhost/api/generate-response', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ safeContext }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.safeContext).not.toHaveProperty('door_access_code');
    expect(data.safeContext).not.toHaveProperty('personal_phone');
    expect(data.safeContext).not.toHaveProperty('salary_chf');
    expect(data.safeContext).not.toHaveProperty('status');
  });

  it('should include critical level in safe context', async () => {
    // Update ticket to have high critical level
    await prisma.ticket.update({
      where: { id: scenario.ticket.id },
      data: { criticalLevel: 'high' },
    });

    // Re-create safeContext with updated critical level
    const updatedSafeContext = sanitizeForAI(scenario.ticket, scenario.tenant, scenario.unit);
    // Manually update since we need to refetch
    const updatedTicket = await prisma.ticket.findUnique({
      where: { id: scenario.ticket.id },
      include: { tenant: true, unit: true },
    });
    const updatedContext = updatedTicket ? sanitizeForAI(updatedTicket, updatedTicket.tenant, updatedTicket.unit) : safeContext;

    const request = new Request('http://localhost/api/generate-response', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ safeContext: updatedContext }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.safeContext.ticketCriticalLevel).toBe('high');
  });

  it('should call generateEmailDraft with sanitized context and user info', async () => {
    const request = new Request('http://localhost/api/generate-response', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ safeContext }),
    });

    await POST(request);

    expect(mockGenerateEmailDraft).toHaveBeenCalled();
    const lastCall = mockGenerateEmailDraft.mock.calls.at(-1)!;
    const [context, userInfo] = lastCall;
    expect(context).toMatchObject(safeContext);
    expect(userInfo).toMatchObject({
      email: user.email,
      name: user.name,
      role: user.role,
    });
  });

  it('should reject missing safeContext', async () => {
    const request = new Request('http://localhost/api/generate-response', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('should reject invalid safeContext', async () => {
    const invalidSafeContext = {
      tenantName: scenario.tenant.name,
      // Missing required fields
    };

    const request = new Request('http://localhost/api/generate-response', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        safeContext: invalidSafeContext,
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('should validate safe context before sending to AI', async () => {
    const request = new Request('http://localhost/api/generate-response', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ safeContext }),
    });

    const response = await POST(request);
    // Should succeed because validation should pass
    expect(response.status).toBe(200);
  });
});

