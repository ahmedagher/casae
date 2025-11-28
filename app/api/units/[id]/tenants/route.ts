import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { UnitTenant } from '@/types/units';
import type { AuthUnauthorizedResponse } from '@/types/auth';

/**
 * Force dynamic rendering since we use cookies for authentication.
 */
export const dynamic = 'force-dynamic';

/**
 * Route parameters interface for unit tenants routes.
 */
interface UnitTenantsRouteParams {
  id: string;
}

/**
 * GET /api/units/[id]/tenants
 *
 * Fetches all active tenants for a specific unit.
 * This is used to populate the tenant dropdown when creating a ticket.
 * Requires authentication to prevent unauthorized access to tenant data.
 *
 * @param request - The GET HTTP request
 * @param params - Next.js route parameters containing unit ID
 * @returns JSON response with array of UnitTenant objects, 401 if unauthorized, or error
 */
export async function GET(
  request: Request,
  { params }: { params: UnitTenantsRouteParams }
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

    // Find all active tenant-unit relationships for this unit
    const tenantUnits = await prisma.tenantUnit.findMany({
      where: {
        unitId: id,
        isActive: true,
        movedOut: null, // Only currently active tenants
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            email: true,
            // Exclude sensitive fields (personal_phone, salary_chf)
          },
        },
      },
      orderBy: {
        movedIn: 'desc', // Most recent first
      },
    });

    // Transform Prisma result to match UnitTenant type
    const tenants: UnitTenant[] = tenantUnits.map((tu) => ({
      id: tu.tenant.id,
      name: tu.tenant.name,
      email: tu.tenant.email,
    }));

    return NextResponse.json(tenants);
  } catch (error: unknown) {
    console.error('Error fetching tenants for unit:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tenants' },
      { status: 500 }
    );
  }
}

