import { SignJWT, jwtVerify, type JWTPayload } from 'jose'; // For JWT signing and verifying
import { cookies } from 'next/headers'; // Next.js cookies helper
import bcrypt from 'bcryptjs'; // For password hashing/comparison
import { prisma } from '@/lib/db'; // Database client
import type { AuthenticatedUser, AuthTokenPayload } from '@/types/auth';

/**
 * The secret key used for signing JWTs.
 * Fallbacks to a default string in development, should be overridden in production.
 */
const secretKey: string = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Encoded signing key to be used with jose JWT library.
 */
const encodedKey: Uint8Array = new TextEncoder().encode(secretKey);

/**
 * Signs a JWT token with user information (user id, email, role, etc).
 * @param payload - The payload to embed in the token (excluding iat and exp which will be set by jose).
 * @returns Promise<string> - The signed JWT as a string.
 */
export async function signToken(
  payload: Omit<AuthTokenPayload, 'iat' | 'exp'>
): Promise<string> {
  // jose's SignJWT infers type as JWTPayload
  const token: string = await new SignJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: 'HS256' }) // Specify HMAC-SHA256
    .setIssuedAt() // Set issued-at field (iat)
    .setExpirationTime('7d') // Set token to expire in 7 days
    .sign(encodedKey); // Use secret for signing

  return token;
}

/**
 * Verifies a JWT token and returns the decoded payload.
 * Throws if the JWT is invalid or expired.
 * @param token - The JWT string to decode and verify.
 * @returns Promise<AuthTokenPayload> - The verified and decoded payload conforming to AuthTokenPayload.
 */
export async function verifyToken(token: string): Promise<AuthTokenPayload> {
  // jwtVerify returns { payload, ... }
  const { payload } = await jwtVerify(token, encodedKey); // Throws if invalid, if expired, or bad signature
  // Type assertion is considered safe as this app exclusively signs/accepts AuthTokenPayload shape
  return payload as AuthTokenPayload;
}

/**
 * Gets the current user for the request by validating the JWT token from cookies and fetching the user from the database.
 *
 * Workflow:
 * 1. Checks for the 'casae-token' cookie; returns null if not present.
 * 2. Verifies the JWT.
 * 3. Fetches the user by userId from the payload, returns minimal user info for session context.
 * 4. Returns null if there's no valid user or the token is invalid/expired.
 *
 * @returns Promise<AuthenticatedUser | null> - AuthenticatedUser object or null if not authenticated.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token: string | undefined = cookieStore.get('casae-token')?.value; // Get JWT from cookies

  if (!token) {
    // No authentication cookie set
    return null;
  }

  try {
    const payload: AuthTokenPayload = await verifyToken(token); // Validate token and decode payload
    // Query user by supplied userId in token
    const user: AuthenticatedUser | null = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    return user; // May be null if user was deleted
  } catch (error: unknown) {
    // Token was invalid, tampered, expired, or user lookup failed
    return null;
  }
}

/**
 * Hashes a plaintext password using bcrypt with 10 salt rounds.
 * This should be called before storing a user's password in the database.
 *
 * @param password - The raw user password to hash.
 * @returns Promise<string> - The hashed password string.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Compares a provided plaintext password to a securely stored bcrypt hash.
 * Returns true if the password matches the hash, false otherwise.
 *
 * @param plainPassword - The raw user input password.
 * @param hashedPassword - The bcrypt hashed/salted password from the database.
 * @returns Promise<boolean> - True if passwords match, false if not.
 */
export async function comparePassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

/**
 * Sets the authentication cookie with the provided JWT token.
 * Cookie is httpOnly, secure in production, sameSite=lax, valid for 7 days, and scoped to the root path.
 *
 * @param token - The signed JWT string to set in the cookie.
 * @returns Promise<void>
 */
export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set('casae-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
    path: '/',
  });
}

/**
 * Removes the authentication cookie, effectively logging the user out.
 * @returns Promise<void>
 */
export async function removeAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('casae-token');
}
