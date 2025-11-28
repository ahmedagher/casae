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
 * Route parameters interface for unit detail routes.
 */
interface UnitDetailRouteParams {
  id: string;
}

/**
 * GET /api/units/[id]
 *
 * Fetches a single unit by ID with its property information.
 * Requires authentication to prevent unauthorized access to unit data.
 *
 * @param request - The GET HTTP request
 * @param params - Next.js route parameters containing unit ID
 * @returns JSON response with Unit object, 404 if not found, 401 if unauthorized, or error
 */
export async function GET(
  request: Request,
  { params }: { params: UnitDetailRouteParams }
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

    const unit = await prisma.unit.findUnique({
      where: { id },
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
      },
    });

    if (!unit) {
      return NextResponse.json(
        { error: 'Unit not found' },
        { status: 404 }
      );
    }

    // Transform Prisma result to match Unit type
    const typedUnit: Unit = {
      id: unit.id,
      unitNumber: unit.unitNumber,
      propertyId: unit.propertyId,
      property: {
        id: unit.property.id,
        name: unit.property.name,
      },
    };

    return NextResponse.json(typedUnit);
  } catch (error: unknown) {
    console.error('Error fetching unit:', error);
    return NextResponse.json(
      { error: 'Failed to fetch unit' },
      { status: 500 }
    );
  }
}

