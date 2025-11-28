/**
 * Valid ticket status values.
 * - 'open': Ticket is newly created and unassigned/unstarted.
 * - 'in_progress': Ticket is being worked on.
 * - 'resolved': Ticket has been completed/resolved.
 */
export type TicketStatus = 'open' | 'in_progress' | 'resolved';

/**
 * Valid ticket critical level values.
 * - 'low': Low criticality, not urgent.
 * - 'medium': Medium criticality.
 * - 'high': High criticality, urgent attention needed.
 */
export type TicketCriticalLevel = 'low' | 'medium' | 'high';

/**
 * Valid date range options for filtering tickets.
 * - 'all': No date range filter (show all).
 * - 'last7days': Tickets from the last 7 days.
 * - 'last30days': Tickets from the last 30 days.
 * - 'thismonth': Tickets from the current calendar month.
 */
export type DateRange = 'all' | 'last7days' | 'last30days' | 'thismonth';

/**
 * Valid fields by which the tickets list can be sorted.
 * - 'createdAt': Sort by ticket creation date/time.
 * - 'updatedAt': Sort by last updated date/time.
 */
export type TicketSortBy = 'createdAt' | 'updatedAt';

/**
 * Valid sort order values for lists.
 * - 'asc': Ascending order.
 * - 'desc': Descending order.
 */
export type SortOrder = 'asc' | 'desc';

/**
 * Represents a ticket for display in the tickets list.
 */
export interface Ticket {
  id: string; // Unique ticket ID
  title: string; // Ticket subject/title
  description: string; // Full text description of the issue/request
  status: TicketStatus; // Current workflow status
  criticalLevel: TicketCriticalLevel; // Importance/urgency
  createdAt: string; // ISO string date
  unit: {
    id: string; // Unit ID
    unitNumber: string; // Unit number or label
    property?: {
      id: string;   // Parent property ID
      name: string; // Parent property name
    };
  };
  tenant: {
    id: string;    // Tenant (reporter) ID
    name: string;  // Tenant name
    email: string; // Tenant email address
  };
}

/**
 * Status history entry for a ticket.
 */
export interface StatusHistory {
  id: string;
  status: string;
  createdAt: string; // ISO string date
}

/**
 * Ticket log entry tracking changes.
 */
export interface TicketLog {
  id: string;
  logType: 'status' | 'criticalLevel';
  oldValue: string | null;
  newValue: string;
  createdAt: string; // ISO string date
}

/**
 * Message sent for a ticket.
 */
export interface TicketMessage {
  id: string;
  subject: string;
  body: string;
  sentAt: string; // ISO string date
}

/**
 * Full ticket detail with all relations (for detail page).
 * Includes status history, logs, and messages.
 */
export interface TicketDetail {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  criticalLevel: TicketCriticalLevel;
  createdAt: string; // ISO string date
  updatedAt: string; // ISO string date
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
  statusHistory: StatusHistory[];
  ticketLogs: TicketLog[];
  messages: TicketMessage[];
}

/**
 * Ticket statistics summary for the dashboard.
 * - highUnresolved, mediumUnresolved, lowUnresolved: Unresolved tickets by criticality.
 * - resolved: Resolved tickets count.
 * - all: Total tickets matching filter.
 */
export interface TicketStatsSummary {
  highUnresolved: number;
  mediumUnresolved: number;
  lowUnresolved: number;
  resolved: number;
  all: number;
}

import type { PaginationInfo as CommonPaginationInfo } from '@/types/common';

/**
 * Pagination metadata for tickets page (re-exported from common types for convenience)
 * Includes properties like page, totalPages, pageSize, and totalCount.
 */
export type PaginationInfo = CommonPaginationInfo;

/**
 * Combined result for the tickets page data fetch.
 * - tickets: Current page's ticket objects.
 * - stats: Dashboard statistics for tickets.
 * - pagination: Pagination information.
 */
export interface TicketsPageResult {
  tickets: Ticket[];
  stats: TicketStatsSummary;
  pagination: PaginationInfo;
}

/**
 * Filter parameters for fetching tickets.
 * Each property is optional. Used for querying/filtering tickets list.
 * - propertyId: Filter for a specific property (if provided).
 * - unitId: Filter for a specific unit (if provided).
 * - status: Comma-separated string of valid TicketStatus values.
 * - criticalLevel: Comma-separated string of valid TicketCriticalLevel values.
 * - dateRange: Date range filter, e.g., "last7days".
 * - sortBy: Sort field (createdAt or updatedAt).
 * - sortOrder: Sort direction (asc or desc).
 * - search: Free-text search string.
 */
export interface TicketFilters {
  propertyId?: string;
  unitId?: string;
  status?: string; // Comma-separated values from TicketStatus
  criticalLevel?: string; // Comma-separated values from TicketCriticalLevel
  dateRange?: DateRange;
  sortBy?: TicketSortBy;
  sortOrder?: SortOrder;
  search?: string;
}

/**
 * Property option for dropdowns (used in filters).
 * Used to select/filter tickets by property.
 */
export interface PropertyOption {
  id: string;   // Property ID
  name: string; // Property name
}

/**
 * Unit option for dropdowns (used in filters).
 * Used to select/filter tickets by unit.
 */
export interface UnitOption {
  id: string;         // Unit ID
  unitNumber: string; // Unit number or label
}

/**
 * Re-export SafeContext from sanitize module for convenience.
 * Safe context object that contains only non-sensitive information suitable for AI.
 */
export type { SafeContext } from '@/lib/sanitize';
