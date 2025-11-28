import { prisma } from '@/lib/db';
import { sanitizeForAI } from '@/lib/sanitize';
import type { SafeContext } from '@/lib/sanitize';
import type { 
  TicketsPageResult, 
  Ticket, 
  TicketStatsSummary, 
  TicketFilters, 
  PaginationInfo,
  DateRange,
  TicketSortBy,
  SortOrder,
  TicketStatus,
  TicketCriticalLevel,
  TicketDetail
} from '@/types/tickets';

/**
 * Server-side data fetching function for the tickets page.
 * 
 * Fetches tickets with filters, pagination, and statistics.
 * 
 * @param filters - Filter parameters for tickets
 * @param page - Page number (1-indexed) to fetch (default: 1)
 * @param limit - Number of tickets per page (default: 20)
 * @returns TicketsPageResult containing tickets, stats, and pagination info
 */
export async function getTicketsPage(
  filters: TicketFilters = {},
  page: number = 1,
  limit: number = 20
): Promise<TicketsPageResult> {
  // Calculate the number of items to skip for pagination
  const skip: number = (page - 1) * limit;

  // Destructure filters with default values
  const {
    propertyId,
    unitId,
    status,
    criticalLevel,
    dateRange = 'all' as DateRange,
    sortBy = 'updatedAt' as TicketSortBy,
    sortOrder = 'desc' as SortOrder,
    search = '',
  } = filters;

  // Build base where clause (excluding status and critical level filters for statistics calculation)
  const baseWhere: Record<string, unknown> = {};

  // Search functionality - search across ticket title, description, tenant info, unit number, property name
  if (search) {
    const searchTerm: string = search.trim();
    baseWhere.OR = [
      { title: { contains: searchTerm, mode: 'insensitive' } },
      { description: { contains: searchTerm, mode: 'insensitive' } },
      { tenant: { name: { contains: searchTerm, mode: 'insensitive' } } },
      { tenant: { email: { contains: searchTerm, mode: 'insensitive' } } },
      { unit: { unitNumber: { contains: searchTerm, mode: 'insensitive' } } },
      { unit: { property: { name: { contains: searchTerm, mode: 'insensitive' } } } },
    ];
  }

  // If unitId is provided, filter by unit
  if (unitId) {
    baseWhere.unitId = unitId;
  }

  // If propertyId is provided, filter by property (via unit relation)
  if (propertyId) {
    baseWhere.unit = {
      propertyId: propertyId,
    };
  }

  // Date range filter (using ticket createdAt); determines start date for the filter
  if (dateRange !== 'all') {
    const now: Date = new Date();
    let startDate: Date;

    switch (dateRange) {
      case 'last7days':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'last30days':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'thismonth':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      default:
        startDate = new Date(0); // Fallback to all time
    }

    baseWhere.createdAt = {
      gte: startDate,
    };
  }

  // Build full where clause (includes status and critical level filters for ticket query)
  const where: Record<string, unknown> = { ...baseWhere };

  // Handle "status" filter, which can be a CSV of values
  if (status) {
    // Support comma-separated status values for multi-select
    const statusArray: string[] = status.split(',').filter((s: string) => s.trim());
    if (statusArray.length > 0) {
      where.status = {
        in: statusArray,
      };
    }
  }

  // Handle "criticalLevel" filter, which can be a CSV of values
  if (criticalLevel) {
    // Support comma-separated critical level values for multi-select
    const criticalLevelArray: string[] = criticalLevel.split(',').filter((l: string) => l.trim());
    if (criticalLevelArray.length > 0) {
      where.criticalLevel = {
        in: criticalLevelArray,
      };
    }
  }

  // Get total count for pagination (uses all filters in the 'where' clause)
  const totalCount: number = await prisma.ticket.count({ where });

  // ---- STATISTICS SECTION ----
  // All statistics respect base filters (property, unit, date, search), but only apply status and critical level
  // filters for specific computations (like when filtering on status/critical level)

  // Parse status filter into array
  const statusArray: string[] = status ? status.split(',').filter((s: string) => s.trim()) : [];
  const hasStatusFilter: boolean = statusArray.length > 0;
  const includesResolved: boolean = hasStatusFilter && statusArray.includes('resolved');
  // When there is no status filter, unresolved statuses include both "open" and "in_progress"
  // Otherwise, use only the unresolved status values contained in the filter
  const unresolvedStatuses: string[] = hasStatusFilter 
    ? statusArray.filter((s: string) => s === 'open' || s === 'in_progress')
    : ['open', 'in_progress'];

  // Parse critical level filter into array
  const criticalLevelArray: string[] = criticalLevel ? criticalLevel.split(',').filter((l: string) => l.trim()) : [];
  const hasCriticalLevelFilter: boolean = criticalLevelArray.length > 0;

  // Use single groupBy query instead of 4 separate count queries
  // The index on (status, criticalLevel, updatedAt) helps optimize this query
  const grouped = await prisma.ticket.groupBy({
    by: ['status', 'criticalLevel'],
    where: baseWhere, // Important: use baseWhere (excludes status/criticalLevel filters) for accurate stats
    _count: { _all: true },
  });

  // Convert grouped results to a lookup map: counts[status][criticalLevel] = count
  const counts: Record<string, Record<string, number>> = {};
  for (const row of grouped) {
    if (!counts[row.status]) {
      counts[row.status] = {};
    }
    counts[row.status][row.criticalLevel] = row._count._all;
  }

  // Calculate resolved count for statistics card
  // If there is no status filter, count all resolved tickets with current criticalLevel and base filters.
  // If status filter exists, only count resolved if 'resolved' is in the filter.
  let resolvedCount: number = 0;
  if (!hasStatusFilter || includesResolved) {
    // Sum all resolved tickets, respecting criticalLevel filter if present
    const resolvedStatusCounts = counts['resolved'] || {};
    if (hasCriticalLevelFilter) {
      // Only count critical levels in the filter
      resolvedCount = criticalLevelArray.reduce((sum, level) => {
        return sum + (resolvedStatusCounts[level] || 0);
      }, 0);
    } else {
      // Count all resolved tickets regardless of critical level
      resolvedCount = Object.values(resolvedStatusCounts).reduce((sum, count) => sum + count, 0);
    }
  }

  /**
   * Helper to get the unresolved ticket count for a specific critical level ("high"|"medium"|"low").
   * Uses the grouped counts map instead of a separate query.
   */
  const getUnresolvedCount = (criticalLevelValue: string): number => {
    if (unresolvedStatuses.length === 0) {
      return 0; // No unresolved statuses in filter
    }
    if (hasCriticalLevelFilter && !criticalLevelArray.includes(criticalLevelValue)) {
      return 0; // This critical level not in filter
    }
    // Sum counts across all unresolved statuses for this critical level
    return unresolvedStatuses.reduce((sum, status) => {
      return sum + (counts[status]?.[criticalLevelValue] || 0);
    }, 0);
  };

  // Calculate unresolved counts using the grouped data (no additional queries needed)
  const highUnresolvedCount: number = getUnresolvedCount('high');
  const mediumUnresolvedCount: number = getUnresolvedCount('medium');
  const lowUnresolvedCount: number = getUnresolvedCount('low');

  // ---- TICKETS QUERY SECTION ----

  // Define Type for Prisma's orderBy clause
  type PrismaOrderBy = 
    | { createdAt: SortOrder }
    | { updatedAt: SortOrder };
  
  // Build Prisma orderBy (default to updatedAt descending)
  let orderBy: PrismaOrderBy;
  if (sortBy === 'createdAt' || sortBy === 'updatedAt') {
    orderBy = { [sortBy]: sortOrder } as PrismaOrderBy;
  } else {
    // Default to updatedAt desc
    orderBy = { updatedAt: 'desc' };
  }

  // Query tickets from the database, include related unit (with property) and tenant (only public info)
  const ticketsData = await prisma.ticket.findMany({
    where,
    skip,
    take: limit,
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
          // NOTE: door_access_code intentionally excluded for privacy/security reasons
        },
      },
      tenant: {
        select: {
          id: true,
          name: true,
          email: true,
          // NOTE: personal_phone and salary_chf intentionally excluded for privacy
        },
      },
    },
    orderBy,
  });

  // Transform Prisma results to Ticket interface (convert Date to ISO string, include only needed fields)
  const tickets: Ticket[] = ticketsData.map((ticket) => ({
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status as TicketStatus,
    criticalLevel: ticket.criticalLevel as TicketCriticalLevel,
    createdAt: ticket.createdAt.toISOString(),
    unit: {
      id: ticket.unit.id,
      unitNumber: ticket.unit.unitNumber,
      property: ticket.unit.property ? {
        id: ticket.unit.property.id,
        name: ticket.unit.property.name,
      } : undefined,
    },
    tenant: {
      id: ticket.tenant.id,
      name: ticket.tenant.name,
      email: ticket.tenant.email,
    },
  }));

  // Build stats summary for UI cards
  const stats: TicketStatsSummary = {
    highUnresolved: highUnresolvedCount,
    mediumUnresolved: mediumUnresolvedCount,
    lowUnresolved: lowUnresolvedCount,
    resolved: resolvedCount,
    all: totalCount,
  };

  // Build pagination info for UI
  const pagination: PaginationInfo = {
    page,
    limit,
    total: totalCount,
    totalPages: Math.ceil(totalCount / limit),
    hasNext: page * limit < totalCount,
    hasPrev: page > 1,
  };

  // Return tickets, stats, and pagination information
  return {
    tickets,
    stats,
    pagination,
  };
}

/**
 * Server-side data fetching function for a single ticket detail.
 * Fetches ticket with all relations: unit, property, tenant, status history, logs, and messages.
 * 
 * @param ticketId - The unique identifier of the ticket to fetch
 * @returns TicketDetail with all relations, or null if not found
 */
export async function getTicketById(ticketId: string): Promise<TicketDetail | null> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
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
          // Exclude door_access_code for security
        },
      },
      tenant: {
        select: {
          id: true,
          name: true,
          email: true,
          // Exclude personal_phone and salary_chf for privacy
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

  if (!ticket) {
    return null;
  }

  // Transform Prisma result to TicketDetail interface (convert Dates to ISO strings)
  return {
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status as TicketStatus,
    criticalLevel: ticket.criticalLevel as TicketCriticalLevel,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
    unit: {
      id: ticket.unit.id,
      unitNumber: ticket.unit.unitNumber,
      property: ticket.unit.property ? {
        id: ticket.unit.property.id,
        name: ticket.unit.property.name,
      } : undefined,
    },
    tenant: {
      id: ticket.tenant.id,
      name: ticket.tenant.name,
      email: ticket.tenant.email,
    },
    statusHistory: ticket.statusHistory.map((sh) => ({
      id: sh.id,
      status: sh.status,
      createdAt: sh.createdAt.toISOString(),
    })),
    ticketLogs: ticket.ticketLogs.map((log) => ({
      id: log.id,
      logType: log.logType as 'status' | 'criticalLevel',
      oldValue: log.oldValue,
      newValue: log.newValue,
      createdAt: log.createdAt.toISOString(),
    })),
    messages: ticket.messages.map((msg) => ({
      id: msg.id,
      subject: msg.subject,
      body: msg.body,
      sentAt: msg.sentAt.toISOString(),
    })),
  };
}

/**
 * Server-side function to get safe context for AI generation.
 * Fetches ticket with tenant and unit, then sanitizes for AI.
 * 
 * @param ticketId - The unique identifier of the ticket
 * @returns SafeContext object suitable for AI, or null if ticket not found
 */
export async function getTicketSafeContext(ticketId: string): Promise<SafeContext | null> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      tenant: true, // Includes sensitive fields - will be sanitized
      unit: true,    // Includes sensitive fields - will be sanitized
    },
  });

  if (!ticket) {
    return null;
  }

  // Sanitize data before returning - excludes PII
  return sanitizeForAI(ticket, ticket.tenant, ticket.unit);
}
