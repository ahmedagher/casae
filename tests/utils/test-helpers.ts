import { PrismaClient } from '@prisma/client';
import { hashPassword, signToken } from '@/lib/auth';
import type { AuthenticatedUser, UserRole } from '@/types/auth';

const prisma = new PrismaClient();

/**
 * Creates a test user in the database
 */
export async function createTestUser(
  email?: string,
  password: string = 'test123',
  name: string = 'Test User'
): Promise<{
  id: string;
  email: string;
  name: string;
  password: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}> {
  const uniqueEmail =
    email ?? `test-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const hashedPassword = await hashPassword(password);

  const createdUser = await prisma.user.create({
    data: {
      email: uniqueEmail,
      name,
      password: hashedPassword,
      role: 'PROPERTY_MANAGER',
    },
  });
  return {
    ...createdUser,
    role: createdUser.role as UserRole,
  };
}

/**
 * Creates a test property
 */
export async function createTestProperty(name: string = 'Test Property', address: string = '123 Test St') {
  return await prisma.property.create({
    data: {
      name,
      address,
    },
  });
}

/**
 * Creates a test unit
 */
export async function createTestUnit(propertyId: string, unitNumber: string = '101', doorAccessCode: string = '1234') {
  return await prisma.unit.create({
    data: {
      propertyId,
      unitNumber,
      door_access_code: doorAccessCode,
    },
  });
}

/**
 * Creates a test tenant
 */
export async function createTestTenant(
  name: string = 'John Doe',
  email: string = 'john@example.com',
  phone: string = '+41 79 123 45 67',
  salary: number = 5000
) {
  return await prisma.tenant.create({
    data: {
      name,
      email,
      personal_phone: phone,
      salary_chf: salary,
    },
  });
}

/**
 * Creates a test ticket
 */
export async function createTestTicket(
  unitId: string,
  tenantId: string,
  title: string = 'Test Ticket',
  description: string = 'Test Description',
  status: string = 'open',
  criticalLevel: string = 'medium'
) {
  return await prisma.ticket.create({
    data: {
      unitId,
      tenantId,
      title,
      description,
      status,
      criticalLevel,
    },
    include: {
      unit: true,
      tenant: true,
    },
  });
}

/**
 * Creates an authentication token for testing
 */
export async function createAuthToken(
  userId: string,
  email: string,
  role: UserRole = 'PROPERTY_MANAGER'
) {
  return await signToken({ userId, email, role });
}

/**
 * Cleans up test data
 */
export async function cleanupTestData() {
  await prisma.ticketLog.deleteMany({});
  await prisma.message.deleteMany({});
  await prisma.statusHistory.deleteMany({});
  await prisma.ticket.deleteMany({});
  await prisma.tenantUnit.deleteMany({});
  await prisma.tenant.deleteMany({});
  await prisma.unit.deleteMany({});
  await prisma.property.deleteMany({});
  await prisma.user.deleteMany({});
}

/**
 * Creates a complete test scenario with property, unit, tenant, and ticket
 */
export async function createTestScenario() {
  const property = await createTestProperty();
  const unit = await createTestUnit(property.id);
  const tenant = await createTestTenant();
  const ticket = await createTestTicket(unit.id, tenant.id);

  // Create tenant-unit relationship
  await prisma.tenantUnit.create({
    data: {
      tenantId: tenant.id,
      unitId: unit.id,
      isActive: true,
    },
  });

  return { property, unit, tenant, ticket };
}

export { prisma };

/**
 * Converts a database user record into an AuthenticatedUser shape.
 */
export function toAuthenticatedUser(user: {
  id: string;
  email: string;
  name: string;
  role: string;
}): AuthenticatedUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
  };
}

/**
 * Creates a mock authenticated user payload for tests without hitting the DB.
 */
export function buildMockAuthenticatedUser(
  overrides: Partial<AuthenticatedUser> = {}
): AuthenticatedUser {
  return {
    id: overrides.id ?? 'test-user-id',
    email: overrides.email ?? 'test-user@example.com',
    name: overrides.name ?? 'Test User',
    role: overrides.role ?? 'PROPERTY_MANAGER',
  };
}

