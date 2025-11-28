import Link from 'next/link';
import type { Ticket, TicketStatus, TicketCriticalLevel } from '@/types/tickets';

interface TicketsListProps {
  tickets: Ticket[];
}

/**
 * Helper function to get status badge color classes.
 */
function getStatusColor(status: TicketStatus): string {
  switch (status) {
    case 'open':
      return 'bg-red-100 text-red-800';
    case 'in_progress':
      return 'bg-yellow-100 text-yellow-800';
    case 'resolved':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

/**
 * Helper function to get critical level badge color classes.
 */
function getCriticalLevelColor(level: TicketCriticalLevel): string {
  switch (level) {
    case 'low':
      return 'bg-yellow-100 text-yellow-800';
    case 'medium':
      return 'bg-orange-100 text-orange-800';
    case 'high':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

/**
 * Server component to display the list of tickets.
 */
export function TicketsList({ tickets }: TicketsListProps): JSX.Element {
  if (tickets.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg shadow-md">
        <p className="text-gray-500">No tickets found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {tickets.map((ticket) => (
        <Link
          key={ticket.id}
          href={`/tickets/${ticket.id}`}
          className="block bg-white rounded-lg shadow-md p-4 sm:p-6 hover:shadow-lg transition-shadow"
        >
          {/* Title and badges - wrap on mobile */}
          <div className="mb-3">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2 sm:mb-0 sm:inline-block sm:mr-2">
              {ticket.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2 sm:inline-flex">
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(
                  ticket.status
                )}`}
              >
                {ticket.status.replace('_', ' ')}
              </span>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium capitalize whitespace-nowrap ${getCriticalLevelColor(
                  ticket.criticalLevel
                )}`}
              >
                {ticket.criticalLevel}
              </span>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm sm:text-base text-gray-600 mb-3 line-clamp-2">
            {ticket.description}
          </p>

          {/* Details - stack vertically on mobile, horizontal on larger screens */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 text-xs sm:text-sm text-gray-500">
            <div className="flex items-center gap-1.5 sm:gap-0">
              <span className="font-medium text-gray-700 sm:font-normal sm:text-gray-500">Unit:</span>
              <span className="truncate">{ticket.unit.unitNumber}</span>
            </div>
            {ticket.unit.property?.name && (
              <>
                <span className="hidden sm:inline">•</span>
                <div className="flex items-center gap-1.5 sm:gap-0">
                  <span className="font-medium text-gray-700 sm:font-normal sm:text-gray-500">Property:</span>
                  <span className="truncate" title={ticket.unit.property.name}>
                    {ticket.unit.property.name}
                  </span>
                </div>
              </>
            )}
            <span className="hidden sm:inline">•</span>
            <div className="flex items-center gap-1.5 sm:gap-0">
              <span className="font-medium text-gray-700 sm:font-normal sm:text-gray-500">Tenant:</span>
              <span className="truncate">{ticket.tenant.name}</span>
            </div>
            <span className="hidden sm:inline">•</span>
            <div className="flex items-center gap-1.5 sm:gap-0">
              <span className="font-medium text-gray-700 sm:font-normal sm:text-gray-500">Date:</span>
              <span className="whitespace-nowrap">
                {new Date(ticket.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

