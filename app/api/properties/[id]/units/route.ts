import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import type { UnitOption } from '@/types/tickets';

/**
 * Route parameters interface for property units routes.
 */
interface PropertyUnitsRouteParams {
  id: string;
}

/**
 * GET /api/properties/[id]/units
 *
 * Fetches units for a specific property.
 * Used to populate the units dropdown when creating tickets.
 * Returns 404 if property doesn't exist.
 *
 * @param _request - The GET HTTP request (unused)
 * @param params - Route parameters containing property ID
 * @returns JSON response with array of UnitOption objects, 404 if property not found, or error
 */
export async function GET(
  _request: Request,
  { params }: { params: PropertyUnitsRouteParams }
): Promise<Response> {
  try {
    const { id } = params;

    // Verify property exists before fetching units
    const property = await prisma.property.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!property) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      );
    }

    const units = await prisma.unit.findMany({
      where: {
        propertyId: id, // Uses idx_unit_property index
      },
      select: {
        id: true,
        unitNumber: true,
        createdAt: true,
        // Explicitly exclude door_access_code from response (security)
      },
      orderBy: {
        unitNumber: 'asc',
      },
    });

    // Transform Prisma result to match UnitOption type
    // Note: UnitOption only requires id and unitNumber, createdAt is optional
    const typedUnits: UnitOption[] = units.map((unit) => ({
      id: unit.id,
      unitNumber: unit.unitNumber,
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

