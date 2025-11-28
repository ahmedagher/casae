import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { formatSignature } from '@/lib/ai';
import { z, ZodError, ZodIssue } from 'zod';
import type { AuthUnauthorizedResponse } from '@/types/auth';

/**
 * Force dynamic rendering since we use cookies for authentication.
 */
export const dynamic = 'force-dynamic';

/**
 * TicketMessage interface representing a single ticket message returned by the API.
 */
export type TicketMessage = {
  id: string;
  subject: string;
  body: string;
  sentAt: string; // ISO string
};

/**
 * Interface for params object provided by Next.js dynamic routes.
 */
interface TicketMessageRouteParams {
  id: string;
}

/**
 * Zod schema for validating the create message payload.
 */
const createMessageSchema = z.object({
  subject: z.string().min(1, { message: "Subject is required" }),
  body: z.string().min(1, { message: "Body is required" }),
});

/**
 * POST handler for /api/tickets/[id]/messages
 *
 * Accepts a message request, appends a signature, stores it in the database, and returns the message details.
 * Signature is generated based on the current user.
 * Requires ticket to exist and user to be authenticated.
 *
 * Used by: components/tickets/TicketDetailClient.tsx
 *
 * @param request - The POST HTTP request containing JSON body
 * @param params - Next.js route parameters containing ticket ID
 * @returns JSON response with created TicketMessage or error details
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<TicketMessageRouteParams> }
): Promise<Response> {
  try {
    // Await route params to get the ticket ID
    const { id }: TicketMessageRouteParams = await params;

    // Parse and validate request body
    const body: unknown = await request.json();
    const validatedData = createMessageSchema.parse(body);

    // Get the currently authenticated user for signature
    const user = await getCurrentUser();
    if (!user) {
      // User not authenticated
      return NextResponse.json<AuthUnauthorizedResponse>(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Build the signature from the user data
    const signature: string = formatSignature({
      email: user.email,
      name: user.name,
      role: user.role,
    });

    // Combine the user-composed body and the signature, separated by two newlines
    const bodyWithSignature: string = `${validatedData.body.trim()}\n\n${signature}`;

    // Combine ticket check + message create in transaction for atomicity
    const message = await prisma.$transaction(async (tx) => {
      // Check that the corresponding ticket exists in the database
      const ticket = await tx.ticket.findUnique({
        where: { id },
      });

      if (!ticket) {
        throw new Error('TICKET_NOT_FOUND');
      }

      // Store the message in the database, linking it to the ticket
      return await tx.message.create({
        data: {
          ticketId: id,
          subject: validatedData.subject,
          body: bodyWithSignature,
        },
      });
    });

    // Prepare API response object for the created message
    const responseMessage: TicketMessage = {
      id: message.id,
      subject: message.subject,
      body: message.body,
      sentAt: message.sentAt.toISOString(),
    };

    // Return created message as JSON with HTTP 201 Created
    return NextResponse.json(responseMessage, { status: 201 });
  } catch (error: unknown) {
    // Handle request validation errors with field-level detail for the client
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors as ZodIssue[] },
        { status: 400 }
      );
    }

    // Handle ticket not found error from transaction
    if (error instanceof Error && error.message === 'TICKET_NOT_FOUND') {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }

    // Handle all other server or database errors
    console.error('Error creating message:', error);
    return NextResponse.json(
      { error: 'Failed to create message' },
      { status: 500 }
    );
  }
}
