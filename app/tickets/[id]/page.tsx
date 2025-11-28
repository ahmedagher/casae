import Link from 'next/link';
import TicketDetailClient from '@/components/tickets/TicketDetailClient';
import { getTicketById, getTicketSafeContext } from '@/lib/data/tickets';
import type { TicketDetail, SafeContext } from '@/types/tickets';

/**
 * Props for the Ticket Detail page component.
 * @property params - Route parameters containing the ticket ID as a string.
 */
interface TicketDetailPageProps {
  params: { id: string };
}

/**
 * Async server component which renders the Ticket Detail page.
 * 
 * Responsibilities:
 * - Receive the ticket ID from route params.
 * - Fetch the ticket details and safe context (for AI email writer) directly from the database.
 * - If ticket or context not found, render a user-friendly error message and a link to return to the ticket list.
 * - On success, render the TicketDetailClient client component for interactivity (status, AI, logs, etc.).
 * 
 * @param props - Page props containing route parameters.
 * @returns The JSX to render the ticket detail view or error state.
 */
export default async function TicketDetailPage(
  { params }: TicketDetailPageProps
): Promise<JSX.Element> {
  // Destructure id from route params (always a string)
  const { id } = params;

  // Fetch ticket data and safe context for AI functionality in parallel
  const [ticket, safeContext]: [TicketDetail | null, SafeContext | null] = await Promise.all([
    getTicketById(id),
    getTicketSafeContext(id),
  ]);

  // Handle ticket not found or missing safe context (return error message and navigation link)
  if (!ticket || !safeContext) {
    return (
      <div className="min-h-screen bg-gray-50">
        <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
            <div className="text-center">
              <div className="text-red-600 mb-4" role="alert" aria-live="assertive">
                Error: Ticket not found
              </div>
              <Link
                href="/tickets"
                className="text-blue-600 hover:text-blue-700"
                aria-label="Back to Tickets"
              >
                Back to Tickets
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Render the main detail UI when ticket and context are present
  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Client-side detail handler: handles status, logs, and AI reply */}
        <TicketDetailClient ticket={ticket} safeContext={safeContext} />
      </main>
    </div>
  );
}
