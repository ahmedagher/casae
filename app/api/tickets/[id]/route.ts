import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z, ZodError, ZodIssue } from 'zod';
import type { TicketCriticalLevel, TicketStatus } from '@/types/tickets';

/**
 * Valid status values for Zod schema validation.
 */
const TICKET_STATUSES = ['open', 'in_progress', 'resolved'] as const satisfies readonly TicketStatus[];

/**
 * Valid critical level values for Zod schema validation.
 */
const CRITICAL_LEVELS = ['low', 'medium', 'high'] as const satisfies readonly TicketCriticalLevel[];

/**
 * Zod schema for updating a ticket's status or critical level.
 * Both fields are optional, but at least one must be present.
 */
const updateTicketSchema = z.object({
  status: z.enum(TICKET_STATUSES).optional(),
  criticalLevel: z.enum(CRITICAL_LEVELS).optional(),
}).refine(
  data => data.status !== undefined || data.criticalLevel !== undefined,
  {
    message: "At least one of 'status' or 'criticalLevel' must be provided.",
    path: ['status', 'criticalLevel'],
  }
);

/**
 * TypeScript type for the PATCH body payload inferred from Zod schema.
 */
type UpdateTicketBody = z.infer<typeof updateTicketSchema>;

/**
 * TypeScript type for ticket with related entities used in responses.
 */
export type TicketWithRelationsAndLogs = {
  id: string;
  unitId: string;
  tenantId: string;
  title: string;
  description: string;
  status: TicketStatus;
  criticalLevel: TicketCriticalLevel;
  createdAt: string | Date;
  updatedAt: string | Date;
  unit: {
    id: string;
    unitNumber: string;
    property?: {
      id: string;
      name: string;
    };
  };
  tenant: {
    id: string;
    name: string;
    email: string;
  };
  statusHistory: Array<{
    id: string;
    status: string;
    createdAt: Date | string;
  }>;
  ticketLogs?: Array<{
    id: string;
    logType: 'status' | 'criticalLevel';
    oldValue: string | null;
    newValue: string;
    createdAt: Date | string;
  }>;
  messages?: Array<{
    id: string;
    subject: string;
    body: string;
    sentAt: Date | string;
  }>;
};

/**
 * PATCH /api/tickets/[id]
 * Updates ticket status and/or critical level. Also creates appropriate
 * history and log entries for any changes made to these fields.
 *
 * Used by: components/tickets/TicketDetailClient.tsx
 *
 * @param request - The PATCH request containing update data (JSON)
 * @param params - Route parameters containing ticket ID (must have shape { id: string })
 * @returns JSON response with updated ticket object and related entities, or error details
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    // Destructure and get ticket id from params (params is a Promise in Next 13/14)
    const { id } = await params;

    // Parse and validate incoming request body
    const body: unknown = await request.json();
    const validatedData: UpdateTicketBody = updateTicketSchema.parse(body);

    // Fetch current ticket to compare previous values
    const currentTicket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!currentTicket) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }

    // Prepare data for update based on validated input
    const updateData: Partial<Pick<TicketWithRelationsAndLogs, 'status' | 'criticalLevel'>> = {};
    if (validatedData.status !== undefined) {
      updateData.status = validatedData.status;
    }
    if (validatedData.criticalLevel !== undefined) {
      updateData.criticalLevel = validatedData.criticalLevel;
    }

    // Use transaction to atomically update ticket + create logs/history
    // Fetch the updated ticket AFTER creating logs so the response includes the new log entries
    const updatedTicket = await prisma.$transaction(async (tx) => {
      // Update ticket in database
      await tx.ticket.update({
        where: { id },
        data: updateData,
      });

      // Check for status change and add log/histories
      if (
        validatedData.status !== undefined &&
        currentTicket.status !== validatedData.status
      ) {
        // If reopening (resolved -> open), mark as "re-opened" in logs and statusHistory for compatibility
        const statusToRecord =
          currentTicket.status === 'resolved' && validatedData.status === 'open'
            ? 're-opened'
            : validatedData.status;

        // Insert statusHistory entry (for legacy/compatibility)
        await tx.statusHistory.create({
          data: {
            ticketId: id,
            status: statusToRecord,
          },
        });

        // Insert ticketLog for status
        await tx.ticketLog.create({
          data: {
            ticketId: id,
            logType: 'status',
            oldValue: currentTicket.status,
            newValue: statusToRecord,
          },
        });
      }

      // Check for critical level change and add log entry
      if (
        validatedData.criticalLevel !== undefined &&
        currentTicket.criticalLevel !== validatedData.criticalLevel
      ) {
        await tx.ticketLog.create({
          data: {
            ticketId: id,
            logType: 'criticalLevel',
            oldValue: currentTicket.criticalLevel,
            newValue: validatedData.criticalLevel,
          },
        });
      }

      // Fetch the updated ticket with all relations AFTER creating logs
      // This ensures the response includes the newly created log entries
      return await tx.ticket.findUnique({
        where: { id },
        include: {
          unit: {
            select: {
              id: true,
              unitNumber: true,
              property: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          tenant: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          statusHistory: {
            orderBy: {
              createdAt: 'asc',
            },
          },
          ticketLogs: {
            orderBy: {
              createdAt: 'asc',
            },
          },
          messages: {
            orderBy: {
              sentAt: 'desc',
            },
          },
        },
      });
    });

    if (!updatedTicket) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }

    // Transform Prisma result to match TicketWithRelationsAndLogs type
    const ticketResponse: TicketWithRelationsAndLogs = {
      ...updatedTicket,
      status: updatedTicket.status as TicketStatus,
      criticalLevel: updatedTicket.criticalLevel as TicketCriticalLevel,
      ticketLogs: updatedTicket.ticketLogs.map(log => ({
        id: log.id,
        logType: log.logType as 'status' | 'criticalLevel',
        oldValue: log.oldValue,
        newValue: log.newValue,
        createdAt: log.createdAt,
      })),
    };

    return NextResponse.json(ticketResponse);
  } catch (error: unknown) {
    // Handle Zod validation error with validation details for frontend
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors as ZodIssue[] },
        { status: 400 }
      );
    }

    // Handle Prisma "Record to update not found" error
    if (error instanceof Error && error.message.includes('Record to update not found')) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }

    // Log and respond to any other errors
    console.error('Error updating ticket:', error);
    return NextResponse.json(
      { error: 'Failed to update ticket' },
      { status: 500 }
    );
  }
}
