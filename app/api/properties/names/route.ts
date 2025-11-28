import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import type { PropertyOption } from '@/types/tickets';

/**
 * GET /api/properties/names
 *
 * Fetches property names for dropdowns.
 * Returns only id and name for lightweight payload.
 * Results are cached client-side with 10-minute TTL.
 *
 * @returns JSON response with array of PropertyOption objects or error
 */
export async function GET(): Promise<Response> {
  try {
    const properties = await prisma.property.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc', // Uses idx_property_name index for efficient sorting
      },
    });

    // Transform Prisma result to match PropertyOption type
    const typedProperties: PropertyOption[] = properties.map((property) => ({
      id: property.id,
      name: property.name,
    }));

    return NextResponse.json({ properties: typedProperties });
  } catch (error: unknown) {
    console.error('Error fetching property names:', error);
    return NextResponse.json(
      { error: 'Failed to fetch properties' },
      { status: 500 }
    );
  }
}

