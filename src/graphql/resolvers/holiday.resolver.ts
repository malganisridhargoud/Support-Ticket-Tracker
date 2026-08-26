import * as holidayService from "../../services/holiday/holiday.service.js";
import { unauthorized, forbidden } from "../../errors/app-error.js";
import type { AuthContext } from "../../auth/middleware.js";

export const holidayResolvers = {
  Query: {
    holidays: async (
      _parent: unknown,
      _args: unknown,
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      return holidayService.getHolidays();
    },
  },

  Mutation: {
    addHoliday: async (
      _parent: unknown,
      args: { date: string; name: string },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      if (context.auth.user.role !== "AGENT") {
        throw forbidden("Only agents can manage holidays");
      }
      return holidayService.addHoliday(args.date, args.name);
    },

    removeHoliday: async (
      _parent: unknown,
      args: { id: string },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      if (context.auth.user.role !== "AGENT") {
        throw forbidden("Only agents can manage holidays");
      }
      return holidayService.removeHoliday(args.id);
    },
  },

  Holiday: {
    date: (parent: { date: Date }) => {
      // Format as YYYY-MM-DD
      const year = parent.date.getUTCFullYear();
      const month = String(parent.date.getUTCMonth() + 1).padStart(2, "0");
      const day = String(parent.date.getUTCDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    },
  },
};
