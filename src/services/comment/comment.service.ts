import prisma from "../../db/client.js";
import { ticketNotFound } from "../../errors/app-error.js";
import { validateCommentContent } from "../../validation/ticket.validation.js";

export async function addComment(
  ticketId: string,
  content: string,
  authorId: string
) {
  const validContent = validateCommentContent(content);

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, reporterId: true, firstResponseAt: true },
  });

  if (!ticket) throw ticketNotFound(ticketId);

  // Create the comment
  const comment = await prisma.comment.create({
    data: {
      content: validContent,
      ticketId,
      authorId,
    },
    include: {
      author: true,
    },
  });

  // Check if this is the first response (non-reporter comment)
  if (!ticket.firstResponseAt && authorId !== ticket.reporterId) {
    await prisma.ticket.update({
      where: { id: ticketId },
      data: { firstResponseAt: comment.createdAt },
    });
  }

  return comment;
}

export async function getCommentsByTicketId(ticketId: string) {
  return prisma.comment.findMany({
    where: { ticketId },
    include: { author: true },
    orderBy: { createdAt: "asc" },
  });
}
