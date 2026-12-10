/**
 * TDD: Auth Service Tests
 * Written BEFORE the implementation.
 * Red → Green → Refactor
 */

import { AuthService } from '../services/auth.service';

// Mock Prisma
jest.mock('../prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

import { prisma } from '../prisma';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
    jest.clearAllMocks();
  });

  // ─── register ───────────────────────────────────────────────────────────────

  describe('register', () => {
    it('creates a new user and returns a token', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (mockPrisma.user.create as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
        name: 'Alice',
        role: 'USER',
        password: 'hashed',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('user');
      expect(result.user.email).toBe('alice@example.com');
      expect(result.user).not.toHaveProperty('password');
    });

    it('throws ConflictError when email is already registered', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
      });

      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'password123',
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('throws BadRequestError when name is missing', async () => {
      await expect(
        authService.register({
          name: '',
          email: 'alice@example.com',
          password: 'password123',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when email format is invalid', async () => {
      await expect(
        authService.register({
          name: 'Alice',
          email: 'not-an-email',
          password: 'password123',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws BadRequestError when password is too short', async () => {
      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: '123',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── login ───────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('returns a token for valid credentials', async () => {
      // We need a real bcrypt hash for 'password123'
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('password123', 10);

      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
        name: 'Alice',
        role: 'USER',
        password: hash,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await authService.login({
        email: 'alice@example.com',
        password: 'password123',
      });

      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe('alice@example.com');
    });

    it('throws UnauthorizedError for wrong password', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('correct-password', 10);

      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
        name: 'Alice',
        role: 'USER',
        password: hash,
      });

      await expect(
        authService.login({ email: 'alice@example.com', password: 'wrong-password' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('throws UnauthorizedError when user does not exist', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        authService.login({ email: 'nobody@example.com', password: 'password123' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });
  });
});
