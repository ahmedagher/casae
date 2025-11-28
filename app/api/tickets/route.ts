import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z, ZodError, ZodIssue } from 'zod';
import type { TicketCriticalLevel } from '@/types/tickets';

/**
 * All valid values for ticket critical level, referenced for schema validation.
 * Ensures only allowed values are accepted from client requests.
 */
const CRITICAL_LEVELS = ['low', 'medium', 'high'] as const satisfies readonly TicketCriticalLevel[];

/**
 * Zod validation schema for creating a new ticket.
 * Protects against missing or invalid fields at API layer.
 */
const createTicketSchema = z.object({
  unitId: z.string().uuid(),
  tenantId: z.string().uuid(),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  criticalLevel: z.enum(CRITICAL_LEVELS).optional().default('medium'),
});

/**
 * TypeScript type for a create ticket request body.
 * Derived from the Zod schema, includes all validated fields.
 */
type CreateTicketBody = z.infer<typeof createTicketSchema>;

/**
 * Type describing the structure of the created ticket, including
 * selected related unit and tenant fields.
 */
type TicketWithRelations = {
  id: string;
  unitId: string;
  tenantId: string;
  title: string;
  description: string;
  status: string;
  criticalLevel: TicketCriticalLevel;
  createdAt: string | Date;
  updatedAt: string | Date;
  unit: {
    id: string;
    unitNumber: string;
  };
  tenant: {
    id: string;
    name: string;
    email: string;
  };
};

/**
 * Type describing the request object expected by this route handler.
 */
type TicketPostRequest = Request;

/**
 * Type describing the response returned by this route handler.
 */
type TicketPostResponse = Response;

/**
 * POST /api/tickets
 * Receives ticket creation data, validates it, writes the ticket and its
 * initial status/critical logs/history to database, and returns JSON response.
 * Used by: components/CreateTicketForm.tsx
 *
 * @param request - The POST Request object containing new ticket data in JSON body.
 * @returns Response with status code and new ticket object, or error object.
 */
export async function POST(
  request: TicketPostRequest
): Promise<TicketPostResponse> {
  try {
    // Parse and validate incoming JSON data using Zod schema.
    const body: unknown = await request.json();
    const validatedData: CreateTicketBody = createTicketSchema.parse(body);

    // Wrap ticket creation + logs + history in a transaction
    // This ensures atomicity (all-or-nothing) and reduces DB round-trips
    const ticket = await prisma.$transaction(async (tx) => {
      // Create the ticket in the database, then include unit and tenant relations.
      const createdTicket = await tx.ticket.create({
        data: {
          unitId: validatedData.unitId,
          tenantId: validatedData.tenantId,
          title: validatedData.title,
          description: validatedData.description,
          status: 'open', // Set initial status to 'open'
          criticalLevel: validatedData.criticalLevel || 'medium',
        },
        include: {
          unit: {
            select: {
              id: true,
              unitNumber: true,
            },
          },
          tenant: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Insert a status history entry.
      await tx.statusHistory.create({
        data: {
          ticketId: createdTicket.id,
          status: 'open',
        },
      });

      // Add a ticket log for the initial status value.
      await tx.ticketLog.create({
        data: {
          ticketId: createdTicket.id,
          logType: 'status',
          oldValue: null,
          newValue: 'open',
        },
      });

      // Add a ticket log for the initial critical level.
      await tx.ticketLog.create({
        data: {
          ticketId: createdTicket.id,
          logType: 'criticalLevel',
          oldValue: null,
          newValue: validatedData.criticalLevel || 'medium',
        },
      });

      return createdTicket;
    });

    // Transform Prisma result to match TicketWithRelations type
    const ticketResponse: TicketWithRelations = {
      ...ticket,
      status: ticket.status as string,
      criticalLevel: ticket.criticalLevel as TicketCriticalLevel,
    };

    // Respond with the newly created ticket and correct HTTP status code.
    return NextResponse.json(ticketResponse, { status: 201 });
  } catch (error: unknown) {
    // Handle known Zod validation errors including error details for client
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors as ZodIssue[] },
        { status: 400 }
      );
    }

    // Log and respond to all other unhandled errors
    console.error('Error creating ticket:', error);
    return NextResponse.json(
      { error: 'Failed to create ticket' },
      { status: 500 }
    );
  }
}
