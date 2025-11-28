import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { Unit } from '@/types/units';
import type { AuthUnauthorizedResponse } from '@/types/auth';

/**
 * Force dynamic rendering since we use cookies for authentication.
 */
export const dynamic = 'force-dynamic';

/**
 * GET /api/units
 *
 * Fetches all units with their property information.
 * Used for unit listings and dropdowns.
 * Requires authentication to prevent unauthorized access to unit data.
 *
 * @returns JSON response with array of Unit objects, 401 if unauthorized, or error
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
    const units = await prisma.unit.findMany({
      select: {
        id: true,
        unitNumber: true,
        propertyId: true,
        property: {
          select: {
            id: true,
            name: true,
          },
        },
        // Explicitly exclude door_access_code
      },
      orderBy: [
        {
          property: {
            name: 'asc',
          },
        },
        {
          unitNumber: 'asc',
        },
      ],
    });

    // Transform Prisma result to match Unit type
    const typedUnits: Unit[] = units.map((unit) => ({
      id: unit.id,
      unitNumber: unit.unitNumber,
      propertyId: unit.propertyId,
      property: {
        id: unit.property.id,
        name: unit.property.name,
      },
    }));

    return NextResponse.json(typedUnits);
  } catch (error: unknown) {
    console.error('Error fetching units:', error);
    return NextResponse.json(
      { error: 'Failed to fetch units' },
      { status: 500 }
    );
  }
}

