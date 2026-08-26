import { GraphQLError } from "graphql";

export type AppErrorCode =
  | "VALIDATION_ERROR"
  | "TICKET_NOT_FOUND"
  | "USER_NOT_FOUND"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "INVALID_STATUS_TRANSITION"
  | "INVALID_PRIORITY"
  | "INVALID_COMMENT"
  | "DUPLICATE_EMAIL"
  | "INVALID_CREDENTIALS"
  | "HOLIDAY_NOT_FOUND"
  | "DUPLICATE_HOLIDAY";

export class AppError extends GraphQLError {
  constructor(message: string, code: AppErrorCode) {
    super(message, {
      extensions: {
        code,
      },
    });
  }
}

export function validationError(message: string): AppError {
  return new AppError(message, "VALIDATION_ERROR");
}

export function ticketNotFound(ticketId: string): AppError {
  return new AppError(`Ticket with id '${ticketId}' not found`, "TICKET_NOT_FOUND");
}

export function userNotFound(userId: string): AppError {
  return new AppError(`User with id '${userId}' not found`, "USER_NOT_FOUND");
}

export function unauthorized(message = "Authentication required"): AppError {
  return new AppError(message, "UNAUTHORIZED");
}

export function forbidden(message = "You do not have permission to perform this action"): AppError {
  return new AppError(message, "FORBIDDEN");
}

export function invalidStatusTransition(from: string, to: string): AppError {
  return new AppError(
    `Ticket cannot transition from ${from} to ${to}`,
    "INVALID_STATUS_TRANSITION"
  );
}

export function duplicateEmail(email: string): AppError {
  return new AppError(`A user with email '${email}' already exists`, "DUPLICATE_EMAIL");
}

export function invalidCredentials(): AppError {
  return new AppError("Invalid email or password", "INVALID_CREDENTIALS");
}

export function holidayNotFound(id: string): AppError {
  return new AppError(`Holiday with id '${id}' not found`, "HOLIDAY_NOT_FOUND");
}

export function duplicateHoliday(date: string): AppError {
  return new AppError(`A holiday already exists for date '${date}'`, "DUPLICATE_HOLIDAY");
}
