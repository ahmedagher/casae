import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import type { AuthTokenPayload, AuthAccessErrorResponse } from '@/types/auth';

// JWT secret for verifying/validating tokens.
// NOTE: Make sure to set JWT_SECRET in your production environment!
const secretKey = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const encodedKey = new TextEncoder().encode(secretKey);

// Routes that don't require authentication (publicly accessible)
const publicRoutes = ['/login', '/api/auth/login'] as const;

/**
 * Next.js Middleware for authentication and access control.
 * - Redirects authenticated users away from /login
 * - Protects all pages and API routes except those in `publicRoutes`
 * - Enforces 'PROPERTY_MANAGER' role on protected routes
 * - Returns 401/403 JSON on failed API access, or redirects on failed page access
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Try to get JWT token from 'casae-token' cookie; may be undefined
  const token = request.cookies.get('casae-token')?.value;

  // --- CASE 1: User has token and is trying to access login page ---
  // If already authenticated, redirect them to home to prevent access to login page
  if (pathname === '/login' && token) {
    try {
      // Attempt to verify the JWT token and decode the payload
      const { payload } = await jwtVerify(token, encodedKey);
      const { role } = payload as AuthTokenPayload;
      
      // Only redirect if token is valid and user has 'PROPERTY_MANAGER' role
      if (role === 'PROPERTY_MANAGER') {
        return NextResponse.redirect(new URL('/', request.url));
      }
    } catch (error) {
      // If token invalid or verification fails, let them see the login page
    }
  }

  // --- CASE 2: Public, non-authenticated routes ---
  // Allow access to any public route regardless of authentication status
  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // --- CASE 3: No token (unauthenticated) for protected routes ---
  // For APIs, respond with 401; for pages, redirect to login
  if (!token) {
    if (pathname.startsWith('/api/')) {
      // API access denied — unauthorized
      return NextResponse.json<AuthAccessErrorResponse>(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    // Page access denied — redirect to login
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // --- CASE 4: There is a token, try to verify it and check user role ---
  try {
    // Validate the JWT token
    const { payload } = await jwtVerify(token, encodedKey);
    const { role } = payload as AuthTokenPayload;

    // Only allow access if user is a PROPERTY_MANAGER
    if (role !== 'PROPERTY_MANAGER') {
      if (pathname.startsWith('/api/')) {
        // Authenticated, but forbidden role for this API
        return NextResponse.json<AuthAccessErrorResponse>(
          { error: 'Forbidden. PROPERTY_MANAGER role required.' },
          { status: 403 }
        );
      }
      // Not allowed to visit the page, redirect to login with error
      return NextResponse.redirect(new URL('/login?error=unauthorized', request.url));
    }

    // --- CASE 5: All checks passed, user can proceed to the route/page ---
    return NextResponse.next();
  } catch (error) {
    // Token was present but invalid (expired, malformed, etc.)
    if (pathname.startsWith('/api/')) {
      // Deny API access
      return NextResponse.json<AuthAccessErrorResponse>(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    // Deny page access, redirect to login with invalid token error
    return NextResponse.redirect(new URL('/login?error=invalid_token', request.url));
  }
}

/**
 * Middleware config—forwards all requests except some static/image assets and favicon.
 * See https://nextjs.org/docs/app/building-your-application/routing/middleware#matcher
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
