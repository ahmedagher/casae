import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

/**
 * Route parameters interface for property detail routes.
 */
interface PropertyDetailRouteParams {
  id: string;
}

/**
 * GET /api/properties/[id]
 *
 * Fetches a single property by ID.
 *
 * @param _request - The GET HTTP request (unused)
 * @param params - Route parameters containing property ID
 * @returns JSON response with property object, 404 if not found, or error
 */
export async function GET(
  _request: Request,
  { params }: { params: PropertyDetailRouteParams }
): Promise<Response> {
  try {
    const { id } = params;

    const property = await prisma.property.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        address: true,
      },
    });

    if (!property) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(property);
  } catch (error: unknown) {
    console.error('Error fetching property:', error);
    return NextResponse.json(
      { error: 'Failed to fetch property' },
      { status: 500 }
    );
  }
}

