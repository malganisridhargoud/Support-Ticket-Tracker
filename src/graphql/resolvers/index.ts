import { ticketResolvers } from "./ticket.resolver.js";
import { userResolvers } from "./user.resolver.js";
import { commentResolvers } from "./comment.resolver.js";
import { holidayResolvers } from "./holiday.resolver.js";

// Deep merge resolver objects
function mergeResolvers(
  ...resolverSets: Record<string, Record<string, unknown>>[]
): Record<string, Record<string, unknown>> {
  const merged: Record<string, Record<string, unknown>> = {};

  for (const resolvers of resolverSets) {
    for (const [typeName, typeResolvers] of Object.entries(resolvers)) {
      if (!merged[typeName]) {
        merged[typeName] = {};
      }
      Object.assign(merged[typeName], typeResolvers);
    }
  }

  return merged;
}

export const resolvers = mergeResolvers(
  ticketResolvers as Record<string, Record<string, unknown>>,
  userResolvers as Record<string, Record<string, unknown>>,
  commentResolvers as Record<string, Record<string, unknown>>,
  holidayResolvers as Record<string, Record<string, unknown>>
);
