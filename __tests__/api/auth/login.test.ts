import { POST } from '@/app/api/auth/login/route';
import { createTestUser, cleanupTestData, prisma } from '@/tests/utils/test-helpers';
import type { LoginResponseBody } from '@/types/auth';

// Mock next/headers
const mockCookies = {
  set: jest.fn(),
};

jest.mock('next/headers', () => ({
  cookies: jest.fn(() => mockCookies),
}));

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  it('should login with valid credentials', async () => {
    const user = await createTestUser('test@example.com', 'password123');

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: 'password123',
      }),
    });

    const response = await POST(request);
    const data: LoginResponseBody = await response.json();

    expect(response.status).toBe(200);
    expect('user' in data).toBe(true);
    if ('user' in data) {
      expect(data.user.email).toBe(user.email);
    } else {
      throw new Error('Expected login response to include user payload');
    }
    expect(mockCookies.set).toHaveBeenCalled();
  });

  it('should reject invalid email', async () => {
    await createTestUser('real@example.com', 'password123');

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'wrong@example.com',
        password: 'password123',
      }),
    });

    const response = await POST(request);
    const data: LoginResponseBody = await response.json();

    expect(response.status).toBe(401);
    if ('error' in data) {
      expect(data.error).toContain('Invalid email or password');
    } else {
      throw new Error('Expected login error response to include error message');
    }
  });

  it('should reject invalid password', async () => {
    const user = await createTestUser('test@example.com', 'password123');

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: 'wrongpassword',
      }),
    });

    const response = await POST(request);
    const data: LoginResponseBody = await response.json();

    expect(response.status).toBe(401);
    if ('error' in data) {
      expect(data.error).toContain('Invalid email or password');
    } else {
      throw new Error('Expected login error response to include error message');
    }
  });

  it('should reject missing email', async () => {
    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        password: 'password123',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('should reject missing password', async () => {
    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('should only allow PROPERTY_MANAGER role', async () => {
    const user = await createTestUser('admin@example.com', 'password123');
    await prisma.user.update({
      where: { id: user.id },
      data: { role: 'ADMIN' },
    });

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: 'password123',
      }),
    });

    const response = await POST(request);
    const data: LoginResponseBody = await response.json();

    expect(response.status).toBe(403);
    if ('error' in data) {
      expect(data.error).toContain('PROPERTY_MANAGER');
    } else {
      throw new Error('Expected login error response to include error message');
    }
  });
});

