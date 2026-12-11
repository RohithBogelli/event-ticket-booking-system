import crypto from 'crypto';
import { DatabaseSync } from 'node:sqlite';
import { IUserRepository } from '../domain/interfaces.js';
import { User, UserRole } from '../domain/types.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

/**
 * SQLite-backed implementation of IUserRepository.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): User | undefined {
    const normalized = email.trim().toLowerCase();
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(normalized) as UserRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findById(id: string): User | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  create(input: { name: string; email: string; passwordHash: string; role: UserRole }): User {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const normalizedEmail = input.email.trim().toLowerCase();

    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, input.name.trim(), normalizedEmail, input.passwordHash, input.role, createdAt);

    return {
      id,
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt,
    };
  }

  private mapRow(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    };
  }
}
