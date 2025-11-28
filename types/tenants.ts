/**
 * Types for tenant-related API responses and data structures.
 */

/**
 * Represents a tenant (without sensitive information).
 * Used in tenant listing and detail endpoints.
 * Excludes sensitive fields: personal_phone, salary_chf
 */
export interface Tenant {
  id: string; // Unique tenant ID
  name: string; // Tenant name
  email: string; // Tenant email address
}

