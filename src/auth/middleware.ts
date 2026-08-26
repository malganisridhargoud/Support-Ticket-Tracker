import type { UserRole } from "@prisma/client";
import { verifyToken } from "../services/auth/auth.service.js";
import type { JwtPayload } from "../services/auth/auth.service.js";

export interface AuthContext {
  user: JwtPayload | null;
}

/**
 * Extract user information from the Authorization header.
 * Returns null user if no valid token is present (allows unauthenticated queries).
 */
export function extractAuth(request: Request): AuthContext {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { user: null };
  }

  const token = authHeader.slice(7);
  try {
    const payload = verifyToken(token);
    return { user: payload };
  } catch {
    return { user: null };
  }
}

/**
 * Require an authenticated user. Throws UNAUTHORIZED if not logged in.
 */
export function requireAuth(ctx: AuthContext): JwtPayload {
  if (!ctx.user) {
    const { unauthorized } = require("../errors/app-error.js");
    throw unauthorized();
  }
  return ctx.user;
}

/**
 * Require a specific role. Throws FORBIDDEN if role doesn't match.
 */
export function requireRole(ctx: AuthContext, role: UserRole): JwtPayload {
  const user = requireAuth(ctx);
  if (user.role !== role) {
    const { forbidden } = require("../errors/app-error.js");
    throw forbidden(`This action requires the ${role} role`);
  }
  return user;
}
