import { NextResponse } from 'next/server';
import { removeAuthCookie } from '@/lib/auth';
import type { LogoutResponseBody } from '@/types/auth';

/**
 * Force dynamic rendering since we use cookies for authentication.
 */
export const dynamic = 'force-dynamic';

/**
 * Handles the logout POST request.
 * Removes the authentication cookie, effectively logging the user out,
 * and returns a JSON response indicating successful logout.
 */
export async function POST() {
  // Remove the authentication cookie using helper from lib/auth
  await removeAuthCookie();

  // Respond with a success message
  return NextResponse.json<LogoutResponseBody>({ message: 'Logged out successfully' });
}
