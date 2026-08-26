import { extractAuth } from "./auth/middleware.js";
import type { AuthContext } from "./auth/middleware.js";

export interface GraphQLContext {
  auth: AuthContext;
}

export function createContext(request: Request): GraphQLContext {
  const auth = extractAuth(request);
  return { auth };
}
