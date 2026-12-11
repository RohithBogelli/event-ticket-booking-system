import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ConflictError, UnauthorizedError, ValidationError } from '../../src/domain/errors.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { AuthService } from '../../src/services/auth.service.js';
import { createTestDb, TestDbContext } from '../helpers/testDb.js';

describe('AuthService (Unit)', () => {
  let ctx: TestDbContext;
  let authService: AuthService;

  beforeEach(() => {
    ctx = createTestDb();
    const userRepo = new UserRepository(ctx.db);
    authService = new AuthService(userRepo, 'test-jwt-secret', '1h');
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('registers a new user with hashed password and returns a JWT token', async () => {
    const result = await authService.register({
      name: 'Alice Johnson',
      email: 'Alice@Example.com',
      password: 'Password123!',
    });

    expect(result.token).toBeTruthy();
    expect(result.user.id).toBeTruthy();
    expect(result.user.name).toBe('Alice Johnson');
    expect(result.user.email).toBe('alice@example.com');
    expect(result.user.role).toBe('user');
    expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
  });

  it('rejects duplicate email registration with ConflictError', async () => {
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    await expect(
      authService.register({
        name: 'Alice Clone',
        email: 'ALICE@example.com',
        password: 'Password123!',
      })
    ).rejects.toThrow(ConflictError);
  });

  it('rejects invalid email or short password on registration', async () => {
    await expect(
      authService.register({ name: 'Bob', email: 'not-an-email', password: 'Password123!' })
    ).rejects.toThrow(ValidationError);

    await expect(
      authService.register({ name: 'Bob', email: 'bob@example.com', password: '123' })
    ).rejects.toThrow(ValidationError);

    await expect(
      authService.register({ name: '  ', email: 'bob@example.com', password: 'Password123!' })
    ).rejects.toThrow(ValidationError);
  });

  it('logs in an existing user with valid credentials', async () => {
    await authService.register({
      name: 'Charlie',
      email: 'charlie@example.com',
      password: 'SecretPassword1',
    });

    const loginResult = await authService.login({
      email: 'CHARLIE@example.com',
      password: 'SecretPassword1',
    });

    expect(loginResult.token).toBeTruthy();
    expect(loginResult.user.email).toBe('charlie@example.com');
  });

  it('rejects login with wrong password or unknown email', async () => {
    await authService.register({
      name: 'Charlie',
      email: 'charlie@example.com',
      password: 'SecretPassword1',
    });

    await expect(
      authService.login({ email: 'charlie@example.com', password: 'WrongPassword' })
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      authService.login({ email: 'unknown@example.com', password: 'SecretPassword1' })
    ).rejects.toThrow(UnauthorizedError);
  });
});
