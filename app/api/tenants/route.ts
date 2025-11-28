import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { Tenant } from '@/types/tenants';
import type { AuthUnauthorizedResponse } from '@/types/auth';

/**
 * Force dynamic rendering since we use cookies for authentication.
 */
export const dynamic = 'force-dynamic';

/**
 * GET /api/tenants
 *
 * Fetches all tenants (without sensitive information).
 * Used for tenant listings and dropdowns.
 * Requires authentication to prevent unauthorized access to tenant data.
 *
 * @returns JSON response with array of Tenant objects, 401 if unauthorized, or error
 */
export async function GET(): Promise<Response> {
  try {
    // Require authentication
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json<AuthUnauthorizedResponse>(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    const tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        // Explicitly exclude sensitive fields: personal_phone, salary_chf
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Transform Prisma result to match Tenant type
    const typedTenants: Tenant[] = tenants.map((tenant) => ({
      id: tenant.id,
      name: tenant.name,
      email: tenant.email,
    }));

    return NextResponse.json(typedTenants);
  } catch (error: unknown) {
    console.error('Error fetching tenants:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tenants' },
      { status: 500 }
    );
  }
}

