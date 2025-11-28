// Shared types for property-related data structures

import type { PaginationInfo as CommonPaginationInfo } from '@/types/common';

/**
 * Ticket counts and statistics for a property or unit.
 * Includes unresolved (by critical level), resolved, and total counts.
 */
export interface TicketStats {
  high: number; // Number of unresolved high critical tickets
  medium: number; // Number of unresolved medium critical tickets
  low: number; // Number of unresolved low critical tickets
  resolved: number; // Number of resolved tickets
  total: number; // Total tickets for this property/unit
}

/**
 * Describes a tenant linked to a unit.
 */
export interface TenantUnit {
  tenant: {
    id: string;
    name: string;
    email: string;
  };
}

/**
 * Describes a single unit within a property, including ticket stats and tenant(s).
 */
export interface PropertyUnit {
  id: string; // Unique unit ID
  unitNumber: string; // Unit/display number
  ticketStats: TicketStats; // Ticket stats for this unit
  tenantUnits?: TenantUnit[]; // Active tenants in this unit (optional, may be empty)
}

/**
 * Describes a property, including all its units and ticket statistics.
 */
export interface Property {
  id: string; // Unique property ID
  name: string;
  address: string;
  ticketStats: TicketStats; // Aggregate ticket stats for this property
  lastTicketActivity?: string; // Datetime string for the most recent ticket or activity (optional)
  units: PropertyUnit[]; // Child units belonging to this property
}

/**
 * Pagination metadata for paged property/unit API responses.
 */
export type PaginationInfo = CommonPaginationInfo;

/**
 * Portfolio-level statistics for the entire property portfolio.
 */
export interface PortfolioStats {
  totalProperties: number; // Number of properties in the system
  totalUnits: number; // Number of units across all properties
  totalTenants: number; // Number of active tenants
  totalTickets: number; // Total number of tickets
  highUnresolved: number; // Unresolved high-criticality tickets (portfolio wide)
  mediumUnresolved: number; // Unresolved medium-criticality tickets
  lowUnresolved: number; // Unresolved low-criticality tickets
  totalUnresolved: number; // Total unresolved tickets
  resolvedTickets: number; // Total resolved tickets
}

/**
 * The full payload returned by the property listing/page query.
 */
export interface PropertiesPageResult {
  properties: Property[]; // Array of properties for this page
  stats: PortfolioStats; // Portfolio-wide stats
  pagination: PaginationInfo; // Pagination state for frontend controls
}
