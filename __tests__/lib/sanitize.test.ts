import { sanitizeForAI, validateSafeContext, type SafeContext } from '@/lib/sanitize';
import type { Ticket, Tenant, Unit } from '@prisma/client';

describe('sanitizeForAI', () => {
  const mockTicket: Ticket = {
    id: 'ticket-1',
    unitId: 'unit-1',
    tenantId: 'tenant-1',
    title: 'Leaking faucet',
    description: 'The faucet in the kitchen is leaking',
    status: 'open',
    criticalLevel: 'high',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTenant: Tenant = {
    id: 'tenant-1',
    name: 'John Doe',
    email: 'john@example.com',
    personal_phone: '+41 79 123 45 67', // SENSITIVE
    salary_chf: 5000, // SENSITIVE
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUnit: Unit = {
    id: 'unit-1',
    propertyId: 'property-1',
    unitNumber: '101',
    door_access_code: '1234', // SENSITIVE
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should create a safe context with only non-sensitive fields', () => {
    const safeContext = sanitizeForAI(mockTicket, mockTenant, mockUnit);

    expect(safeContext).toEqual({
      tenantName: 'John Doe',
      unitNumber: '101',
      ticketTitle: 'Leaking faucet',
      ticketDescription: 'The faucet in the kitchen is leaking',
      ticketCriticalLevel: 'high',
    });
  });

  it('should NOT include sensitive fields', () => {
    const safeContext = sanitizeForAI(mockTicket, mockTenant, mockUnit);

    expect(safeContext).not.toHaveProperty('door_access_code');
    expect(safeContext).not.toHaveProperty('personal_phone');
    expect(safeContext).not.toHaveProperty('salary_chf');
    expect(safeContext).not.toHaveProperty('status');
  });

  it('should handle all critical levels', () => {
    const levels = ['low', 'medium', 'high'] as const;
    
    levels.forEach(level => {
      const ticket = { ...mockTicket, criticalLevel: level };
      const safeContext = sanitizeForAI(ticket, mockTenant, mockUnit);
      expect(safeContext.ticketCriticalLevel).toBe(level);
    });
  });
});

describe('validateSafeContext', () => {
  it('should validate a correct safe context', () => {
    const validContext: SafeContext = {
      tenantName: 'John Doe',
      unitNumber: '101',
      ticketTitle: 'Leaking faucet',
      ticketDescription: 'The faucet is leaking',
      ticketCriticalLevel: 'high',
    };

    expect(validateSafeContext(validContext)).toBe(true);
  });

  it('should reject context with sensitive fields', () => {
    const invalidContext = {
      tenantName: 'John Doe',
      unitNumber: '101',
      ticketTitle: 'Leaking faucet',
      ticketDescription: 'The faucet is leaking',
      ticketCriticalLevel: 'high',
      door_access_code: '1234', // SENSITIVE - should cause error
    };

    expect(() => validateSafeContext(invalidContext)).toThrow(
      "Security violation: Sensitive field 'door_access_code' detected in safe context!"
    );
  });

  it('should reject context missing required fields', () => {
    const invalidContext = {
      tenantName: 'John Doe',
      // Missing other required fields
    };

    expect(validateSafeContext(invalidContext)).toBe(false);
  });

  it('should reject null or non-object values', () => {
    expect(validateSafeContext(null)).toBe(false);
    expect(validateSafeContext(undefined)).toBe(false);
    expect(validateSafeContext('string')).toBe(false);
    expect(validateSafeContext(123)).toBe(false);
  });

  it('should check for all sensitive fields', () => {
    const sensitiveFields = ['door_access_code', 'personal_phone', 'salary_chf'];
    
    sensitiveFields.forEach(field => {
      const invalidContext = {
        tenantName: 'John Doe',
        unitNumber: '101',
        ticketTitle: 'Leaking faucet',
        ticketDescription: 'The faucet is leaking',
        ticketCriticalLevel: 'high',
        [field]: 'sensitive-value',
      };

      expect(() => validateSafeContext(invalidContext)).toThrow(
        `Security violation: Sensitive field '${field}' detected in safe context!`
      );
    });
  });
});

