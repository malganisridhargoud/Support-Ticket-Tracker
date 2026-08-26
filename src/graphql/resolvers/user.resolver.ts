import * as authService from "../../services/auth/auth.service.js";
import * as userService from "../../services/user/user.service.js";
import { unauthorized } from "../../errors/app-error.js";
import type { AuthContext } from "../../auth/middleware.js";
import type { UserRole } from "@prisma/client";

export const userResolvers = {
  Query: {
    users: async (
      _parent: unknown,
      args: { role?: UserRole },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      return userService.getUsers(args.role);
    },

    me: async (
      _parent: unknown,
      _args: unknown,
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) return null;
      return userService.getUserById(context.auth.user.userId);
    },
  },

  Mutation: {
    register: async (
      _parent: unknown,
      args: { name: string; email: string; password: string; role: UserRole }
    ) => {
      return authService.register(args.name, args.email, args.password, args.role);
    },

    login: async (
      _parent: unknown,
      args: { email: string; password: string }
    ) => {
      return authService.login(args.email, args.password);
    },
  },

  User: {
    createdAt: (parent: { createdAt: Date }) => parent.createdAt.toISOString(),
  },
};
