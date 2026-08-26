import * as commentService from "../../services/comment/comment.service.js";
import { unauthorized } from "../../errors/app-error.js";
import type { AuthContext } from "../../auth/middleware.js";

export const commentResolvers = {
  Mutation: {
    addComment: async (
      _parent: unknown,
      args: { ticketId: string; content: string },
      context: { auth: AuthContext }
    ) => {
      if (!context.auth.user) throw unauthorized();
      return commentService.addComment(
        args.ticketId,
        args.content,
        context.auth.user.userId
      );
    },
  },

  Comment: {
    createdAt: (parent: { createdAt: Date }) => parent.createdAt.toISOString(),
  },
};
