import { signToken, verifyToken, hashPassword, comparePassword } from '@/lib/auth';

// Mock next/headers
jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}));

describe('signToken', () => {
  it('should sign a JWT token with user information', async () => {
    const payload = {
      userId: 'user-123',
      email: 'test@example.com',
      role: 'PROPERTY_MANAGER',
    };

    const token = await signToken(payload);
    
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(0);
  });

  it('should create different tokens for different payloads', async () => {
    const payload1 = {
      userId: 'user-1',
      email: 'test1@example.com',
      role: 'PROPERTY_MANAGER',
    };

    const payload2 = {
      userId: 'user-2',
      email: 'test2@example.com',
      role: 'PROPERTY_MANAGER',
    };

    const token1 = await signToken(payload1);
    const token2 = await signToken(payload2);

    expect(token1).not.toBe(token2);
  });
});

describe('verifyToken', () => {
  it('should verify a valid token and return payload', async () => {
    const payload = {
      userId: 'user-123',
      email: 'test@example.com',
      role: 'PROPERTY_MANAGER',
    };

    const token = await signToken(payload);
    const verified = await verifyToken(token);

    expect(verified.userId).toBe(payload.userId);
    expect(verified.email).toBe(payload.email);
    expect(verified.role).toBe(payload.role);
    expect(verified.iat).toBeDefined();
    expect(verified.exp).toBeDefined();
  });

  it('should throw error for invalid token', async () => {
    const invalidToken = 'invalid.token.here';

    await expect(verifyToken(invalidToken)).rejects.toThrow();
  });

  it('should throw error for tampered token', async () => {
    const payload = {
      userId: 'user-123',
      email: 'test@example.com',
      role: 'PROPERTY_MANAGER',
    };

    const token = await signToken(payload);
    const tamperedToken = token.slice(0, -5) + 'xxxxx';

    await expect(verifyToken(tamperedToken)).rejects.toThrow();
  });
});

describe('hashPassword', () => {
  it('should hash a password', async () => {
    const password = 'testpassword123';
    const hashed = await hashPassword(password);

    expect(hashed).toBeDefined();
    expect(typeof hashed).toBe('string');
    expect(hashed).not.toBe(password);
    expect(hashed.length).toBeGreaterThan(0);
  });

  it('should create different hashes for the same password (salt)', async () => {
    const password = 'testpassword123';
    const hashed1 = await hashPassword(password);
    const hashed2 = await hashPassword(password);

    // Different salts should produce different hashes
    expect(hashed1).not.toBe(hashed2);
  });
});

describe('comparePassword', () => {
  it('should return true for matching password and hash', async () => {
    const password = 'testpassword123';
    const hashed = await hashPassword(password);

    const result = await comparePassword(password, hashed);
    expect(result).toBe(true);
  });

  it('should return false for non-matching password and hash', async () => {
    const password = 'testpassword123';
    const wrongPassword = 'wrongpassword';
    const hashed = await hashPassword(password);

    const result = await comparePassword(wrongPassword, hashed);
    expect(result).toBe(false);
  });

  it('should handle empty passwords', async () => {
    const password = '';
    const hashed = await hashPassword(password);

    const result = await comparePassword(password, hashed);
    expect(result).toBe(true);
  });
});

