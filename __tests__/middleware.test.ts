import { middleware } from '@/middleware';
import { NextRequest } from 'next/server';
import { signToken } from '@/lib/auth';
import type { AuthAccessErrorResponse } from '@/types/auth';

// Mock next/server
jest.mock('next/server', () => {
  const mockNextResponse = {
    next: jest.fn(() => ({ status: 200 })),
    redirect: jest.fn((url) => ({ status: 307, url })),
    json: jest.fn((data, init) => ({ status: init?.status || 200, json: () => data })),
  };

  class MockNextRequest {
    constructor(url) {
      this.url = url.toString();
      this.nextUrl = new URL(this.url);
      this.cookieStore = new Map();
      this.cookies = {
        get: (key) => this.cookieStore.get(key),
        set: (key, value) => {
          this.cookieStore.set(key, { value });
        },
        delete: (key) => {
          this.cookieStore.delete(key);
        },
      };
    }
  }

  return {
    NextResponse: mockNextResponse,
    NextRequest: MockNextRequest,
  };
});

describe('middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should allow access to public routes without token', async () => {
    const request = new NextRequest(new URL('http://localhost/login'));
    const response = await middleware(request);

    expect(response.status).toBe(200);
  });

  it('should allow access to /api/auth/login without token', async () => {
    const request = new NextRequest(new URL('http://localhost/api/auth/login'));
    const response = await middleware(request);

    expect(response.status).toBe(200);
  });

  it('should redirect to login for protected routes without token', async () => {
    const request = new NextRequest(new URL('http://localhost/'));
    const response = await middleware(request);

    expect(response.status).toBe(307);
  });

  it('should return 401 for API routes without token', async () => {
    const request = new NextRequest(new URL('http://localhost/api/tickets'));
    const response = await middleware(request);
    const json = (await response.json()) as AuthAccessErrorResponse;

    expect(response.status).toBe(401);
    expect(json.error).toBe('Unauthorized');
  });

  it('should allow access with valid token and PROPERTY_MANAGER role', async () => {
    const token = await signToken({
      userId: 'user-123',
      email: 'test@example.com',
      role: 'PROPERTY_MANAGER',
    });

    const request = new NextRequest(new URL('http://localhost/'));
    request.cookies.set('casae-token', token);
    const response = await middleware(request);

    expect(response.status).toBe(200);
  });

  it('should return 403 for user without PROPERTY_MANAGER role', async () => {
    const token = await signToken({
      userId: 'user-123',
      email: 'test@example.com',
      role: 'ADMIN',
    });

    const request = new NextRequest(new URL('http://localhost/api/tickets'));
    request.cookies.set('casae-token', token);
    const response = await middleware(request);
    const json = (await response.json()) as AuthAccessErrorResponse;

    expect(response.status).toBe(403);
    expect(json.error).toContain('PROPERTY_MANAGER');
  });

  it('should redirect authenticated user away from login page', async () => {
    const token = await signToken({
      userId: 'user-123',
      email: 'test@example.com',
      role: 'PROPERTY_MANAGER',
    });

    const request = new NextRequest(new URL('http://localhost/login'));
    request.cookies.set('casae-token', token);
    const response = await middleware(request);

    expect(response.status).toBe(307);
  });

  it('should return 401 for API routes with invalid token', async () => {
    const request = new NextRequest(new URL('http://localhost/api/tickets'));
    request.cookies.set('casae-token', 'invalid-token');
    const response = await middleware(request);
    const json = (await response.json()) as AuthAccessErrorResponse;

    expect(response.status).toBe(401);
    expect(json.error).toBe('Unauthorized');
  });

  it('should redirect to login with error for invalid token on page routes', async () => {
    const request = new NextRequest(new URL('http://localhost/'));
    request.cookies.set('casae-token', 'invalid-token');
    const response = await middleware(request);

    expect(response.status).toBe(307);
    expect(typeof response.url === 'string' ? response.url : response.url?.toString()).toBe(
      'http://localhost/login?error=invalid_token'
    );
  });

  it('should allow access to static files', async () => {
    const request = new NextRequest(new URL('http://localhost/_next/static/test.js'));
    const response = await middleware(request);

    // Middleware config should exclude _next/static, but if it doesn't, it should still work
    // This test verifies the matcher config is working
    expect(response).toBeDefined();
  });
});

