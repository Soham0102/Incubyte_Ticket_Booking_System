/**
 * TDD: Auth Routes Integration Tests
 * Tests the HTTP layer — input validation, status codes, and response shapes.
 */

// Mock Prisma before app imports it
jest.mock('../prisma', () => ({
  prisma: {},
}));

// Mock the entire auth service so these tests stay unit-fast
jest.mock('../services/auth.service', () => {
  return {
    AuthService: jest.fn().mockImplementation(() => ({
      register: jest.fn().mockResolvedValue({
        token: 'mock-jwt-token',
        user: { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER' },
      }),
      login: jest.fn().mockResolvedValue({
        token: 'mock-jwt-token',
        user: { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER' },
      }),
    })),
  };
});

import request from 'supertest';
import app from '../app';

describe('Auth Routes', () => {
  describe('POST /api/auth/register', () => {
    it('returns 201 with token on successful registration', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: 'password123' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user).toHaveProperty('email', 'alice@example.com');
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 with token on successful login', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
    });
  });
});
