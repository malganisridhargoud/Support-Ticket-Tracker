import { describe, it, expect } from "bun:test";
import {
  validateTicketTitle,
  validateTicketDescription,
  validatePriority,
  validateCommentContent,
  validateStatusTransition,
} from "../../../src/validation/ticket.validation.js";

describe("Ticket Validation & Rules", () => {
  describe("Field Validation", () => {
    it("should reject empty ticket title", () => {
      expect(() => validateTicketTitle("   ")).toThrow("Ticket title cannot be empty");
    });

    it("should accept valid ticket title", () => {
      expect(validateTicketTitle("  Database issue  ")).toBe("Database issue");
    });

    it("should reject empty ticket description", () => {
      expect(() => validateTicketDescription("")).toThrow("Ticket description cannot be empty");
    });

    it("should reject invalid priority", () => {
      expect(() => validatePriority("EXTREME" as any)).toThrow("Invalid priority");
    });

    it("should accept valid priorities", () => {
      expect(validatePriority("URGENT")).toBe("URGENT");
      expect(validatePriority("HIGH")).toBe("HIGH");
      expect(validatePriority("MEDIUM")).toBe("MEDIUM");
      expect(validatePriority("LOW")).toBe("LOW");
    });

    it("should reject empty comment content", () => {
      expect(() => validateCommentContent("  ")).toThrow("Comment content cannot be empty");
    });
  });

  describe("Status Transitions", () => {
    it("should allow valid transition OPEN -> IN_PROGRESS", () => {
      expect(() => validateStatusTransition("OPEN", "IN_PROGRESS")).not.toThrow();
    });

    it("should allow valid transition IN_PROGRESS -> RESOLVED", () => {
      expect(() => validateStatusTransition("IN_PROGRESS", "RESOLVED")).not.toThrow();
    });

    it("should allow valid transition RESOLVED -> CLOSED", () => {
      expect(() => validateStatusTransition("RESOLVED", "CLOSED")).not.toThrow();
    });

    it("should allow valid transition CLOSED -> OPEN (reopen)", () => {
      expect(() => validateStatusTransition("CLOSED", "OPEN")).not.toThrow();
    });

    it("should REJECT invalid transition CLOSED -> IN_PROGRESS without reopening", () => {
      expect(() => validateStatusTransition("CLOSED", "IN_PROGRESS")).toThrow(
        "Ticket cannot transition from CLOSED to IN_PROGRESS"
      );
    });

    it("should REJECT invalid transition OPEN -> RESOLVED (must go through IN_PROGRESS)", () => {
      expect(() => validateStatusTransition("OPEN", "RESOLVED")).toThrow(
        "Ticket cannot transition from OPEN to RESOLVED"
      );
    });
  });
});
