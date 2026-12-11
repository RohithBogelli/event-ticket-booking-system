import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ForbiddenError, UnauthorizedError } from '../domain/errors.js';
import { UserRole } from '../domain/types.js';
import { JwtPayload } from '../services/auth.service.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Verifies Bearer JWT tokens and attaches the authenticated user to req.user.
 */
export function requireAuth(jwtSecret: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing or malformed Authorization header'));
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return next(new UnauthorizedError('Authentication token is missing'));
    }

    try {
      const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
      req.user = {
        id: decoded.sub,
        email: decoded.email,
        role: decoded.role,
        name: decoded.name,
      };
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired authentication token'));
    }
  };
}

/**
 * Enforces role-based authorization after requireAuth has populated req.user.
 */
export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('Admin privileges are required for this action'));
    }
    next();
  };
}
