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
 * Route parameters interface for tenant detail routes.
 */
interface TenantDetailRouteParams {
  id: string;
}

/**
 * GET /api/tenants/[id]
 *
 * Fetches a single tenant by ID (without sensitive information).
 * Requires authentication to prevent unauthorized access to tenant data.
 *
 * @param request - The GET HTTP request
 * @param params - Next.js route parameters containing tenant ID
 * @returns JSON response with Tenant object, 404 if not found, 401 if unauthorized, or error
 */
export async function GET(
  request: Request,
  { params }: { params: TenantDetailRouteParams }
): Promise<Response> {
  try {
    // Require authentication
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json<AuthUnauthorizedResponse>(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = params;

    const tenant = await prisma.tenant.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        // Explicitly exclude sensitive fields: personal_phone, salary_chf
      },
    });

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant not found' },
        { status: 404 }
      );
    }

    // Transform Prisma result to match Tenant type
    const typedTenant: Tenant = {
      id: tenant.id,
      name: tenant.name,
      email: tenant.email,
    };

    return NextResponse.json(typedTenant);
  } catch (error: unknown) {
    console.error('Error fetching tenant:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tenant' },
      { status: 500 }
    );
  }
}

