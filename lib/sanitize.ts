/**
 * PII Sanitization Utility
 * 
 * This module ensures that sensitive Personally Identifiable Information (PII)
 * is NEVER sent to third-party LLM providers, in compliance with revDSG/GDPR.
 * 
 * Sensitive fields that must be excluded:
 * - door_access_code (Unit)
 * - personal_phone (Tenant)
 * - salary_chf (Tenant)
 */

import type { Ticket, Tenant, Unit } from '@prisma/client';
import type { TicketCriticalLevel } from '@/types/tickets';

/**
 * Safe context object that contains only non-sensitive information
 * suitable for sending to AI providers.
 */
export interface SafeContext {
  tenantName: string;
  unitNumber: string;
  ticketTitle: string;
  ticketDescription: string;
  ticketCriticalLevel: TicketCriticalLevel;
  // Explicitly excluded:
  // - tenantEmail (PII, not used in AI prompt)
  // - door_access_code
  // - personal_phone
  // - salary_chf
  // - ticketStatus
}

/**
 * Sanitizes ticket, tenant, and unit data to create a safe context
 * that can be sent to AI providers without exposing PII.
 * 
 * @param ticket - Full ticket object from database
 * @param tenant - Full tenant object from database (includes sensitive fields)
 * @param unit - Full unit object from database (includes sensitive fields)
 * @returns Safe context object with only non-sensitive fields
 */
export function sanitizeForAI(
  ticket: Ticket,
  tenant: Tenant,
  unit: Unit
): SafeContext {
  // Explicitly construct safe context - only include whitelisted fields
  return {
    tenantName: tenant.name,
    unitNumber: unit.unitNumber,
    ticketTitle: ticket.title,
    ticketDescription: ticket.description,
    ticketCriticalLevel: ticket.criticalLevel as TicketCriticalLevel,
    // CRITICAL: tenantEmail, door_access_code, personal_phone, salary_chf, and ticketStatus are
    // intentionally excluded and will NEVER be included in this object
  };
}

/**
 * Validates that a context object does not contain any sensitive fields.
 * This is a safety check to ensure sanitization is working correctly.
 */
export function validateSafeContext(context: unknown): context is SafeContext {
  if (typeof context !== 'object' || context === null) {
    return false;
  }

  const ctx = context as Record<string, unknown>;
  
  // Check that sensitive fields are NOT present
  const sensitiveFields = ['door_access_code', 'personal_phone', 'salary_chf'];
  for (const field of sensitiveFields) {
    if (field in ctx) {
      throw new Error(
        `Security violation: Sensitive field '${field}' detected in safe context!`
      );
    }
  }

  // Check that required safe fields are present
  const requiredFields = ['tenantName', 'unitNumber', 'ticketTitle', 'ticketDescription', 'ticketCriticalLevel'];
  for (const field of requiredFields) {
    if (field === 'ticketCriticalLevel') {
      // Special handling for enum type
      if (!(field in ctx) || !['low', 'medium', 'high'].includes(ctx[field] as string)) {
        return false;
      }
    } else if (!(field in ctx) || typeof ctx[field] !== 'string') {
      return false;
    }
  }

  return true;
}

