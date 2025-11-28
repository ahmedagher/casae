import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { comparePassword, signToken, setAuthCookie } from '@/lib/auth';
import type { LoginResponseBody } from '@/types/auth';
import type { User } from '@prisma/client';
import { z, ZodError } from 'zod';

/**
 * Force dynamic rendering since we use cookies for authentication.
 */
export const dynamic = 'force-dynamic';

/**
 * Zod schema for validating the login request body.
 * Enforces that email is a valid email string and password is non-empty.
 */
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/**
 * Handles POST requests for user login.
 * @param request - The incoming HTTP request object.
 * @returns NextResponse with LoginResponseBody and appropriate status code.
 */
export async function POST(request: Request): Promise<NextResponse<LoginResponseBody>> {
  try {
    // Parse the incoming JSON body, ensuring it matches the required schema.
    const body: unknown = await request.json();
    const loginPayload = loginSchema.parse(body);
    const { email, password } = loginPayload;

    // Fetch user by email from the database.
    const user: User | null = await prisma.user.findUnique({
      where: { email },
    });

    // Return 401 if user not found.
    if (!user) {
      return NextResponse.json<LoginResponseBody>(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Compare the provided password with the stored hashed password.
    // comparePassword returns a Promise<boolean>
    const isValidPassword: boolean = await comparePassword(password, user.password);

    // Return 401 if password is invalid.
    if (!isValidPassword) {
      return NextResponse.json<LoginResponseBody>(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check user's role: only PROPERTY_MANAGER is permitted.
    if (user.role !== 'PROPERTY_MANAGER') {
      return NextResponse.json<LoginResponseBody>(
        { error: 'Access denied. PROPERTY_MANAGER role required.' },
        { status: 403 }
      );
    }

    // Generate JWT token embedding user ID, email, and role.
    const token: string = await signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Set authentication cookie (httpOnly, secure, with JWT).
    await setAuthCookie(token);

    // Respond with basic non-sensitive user info (no password, etc).
    return NextResponse.json<LoginResponseBody>({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error: unknown) {
    // Handle Zod validation errors.
    if (error instanceof ZodError) {
      return NextResponse.json<LoginResponseBody>(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    // Log unexpected errors for debugging.
    // In production, consider not logging sensitive info.
    console.error('Login error:', error);

    // Respond with a generic server error.
    return NextResponse.json<LoginResponseBody>(
      { error: 'Failed to login' },
      { status: 500 }
    );
  }
}
