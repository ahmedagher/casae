/**
 * Types for unit-related API responses and data structures.
 */

/**
 * Represents a unit with its property information.
 * Used in unit listing and detail endpoints.
 */
export interface Unit {
  id: string; // Unique unit ID
  unitNumber: string; // Unit number or label
  propertyId: string; // ID of the parent property
  property: {
    id: string; // Property ID
    name: string; // Property name
  };
}

/**
 * Represents a minimal unit (without property details).
 * Used in dropdowns and simple listings.
 * Re-exported from tickets types for consistency.
 */
export type { UnitOption } from '@/types/tickets';

/**
 * Represents a tenant associated with a unit.
 * Used when fetching tenants for a specific unit.
 * Re-exported from tenants types for consistency.
 */
export type { Tenant as UnitTenant } from '@/types/tenants';

