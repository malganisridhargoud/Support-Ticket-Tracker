# System Architecture & Technical Design Document

This document details the architectural decisions, database models, business-hours SLA engine algorithms, GraphQL implementation, testing methodology, and engineering trade-offs for the **Support Ticket & SLA Tracker**.

---

## 1. System Overview & Setup

### High-Level Architecture
The application is built using a modern full-stack TypeScript architecture designed for execution speed, strict type safety, and real-time responsiveness.

```
┌────────────────────────────────────────────────────────┐
│             React 18 Single Page App (Vite)            │
│       URQL GraphQL Client + Auto-polling & Timers       │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP POST /graphql (JWT Auth)
┌───────────────────────────▼────────────────────────────┐
│              GraphQL Yoga Server (Node/Bun)             │
│   Schema-First GraphQL API + JWT Context Middleware    │
└───────────────────────────┬────────────────────────────┘
                            │ Prisma ORM
┌───────────────────────────▼────────────────────────────┐
│           SQLite / Embedded PostgreSQL Database        │
│        (Users, Tickets, Comments, Business Holidays)   │
└────────────────────────────────────────────────────────┘
```

### Local Environment Setup & Execution

#### Option A: Quick Run with Bun (Recommended)
```bash
# 1. Install workspace dependencies
bun install
cd frontend && bun install && cd ..

# 2. Initialize database schema & seed sample data
bun run generate
bun run seed

# 3. Launch Backend API Server (Port 4000)
bun run dev

# 4. In a separate terminal, launch Frontend App (Port 5173)
cd frontend
bun run dev
```

#### Option B: Docker Compose
```bash
# Spin up PostgreSQL database container
docker-compose up -d

# Run Prisma migrations & start API server
bun run migrate
bun run dev
```

---

## 2. Database Design

The relational database model is designed in `prisma/schema.prisma` to support strict data integrity, fast index-assisted queries, and clear separation between system roles (**Reporters** vs **Support Agents**).

```
 ┌─────────────────┐       1:N (Reporter)       ┌──────────────────┐
 │      User       ├───────────────────────────►│      Ticket      │
 │ ─────────────── │                            │ ──────────────── │
 │ id (UUID, PK)   │       1:N (Assignee)       │ id (UUID, PK)    │
 │ name            ├───────────────────────────►│ title            │
 │ email (UNIQUE)  │                            │ description      │
 │ role (Enum)     │ ──┐                        │ priority (Enum)  │
 └────────┬────────┘   │                        │ status (Enum)    │
          │            │ 1:N (Author)           │ reporterId (FK)  │
          │            └───────────────────────►│ assigneeId (FK)  │
          │                                     │ createdAt        │
          │                                     │ firstResponseAt  │
          │                                     │ resolvedAt       │
          │                                     └────────┬─────────┘
          │                                              │
          │                1:N (Ticket)                  │
          └──────────────────────────────────────────────┘
```

### Model Rationale

1. **User Model (`UserRole` Enum: `REPORTER` | `AGENT`)**:
   - `reportedTickets`: One-to-many relationship linking a customer/reporter to tickets they created.
   - `assignedTickets`: Optional one-to-many relationship linking a ticket to an assigned support agent.
   - Indexed on `[role]` for fast agent lookup during assignment dropdown populating.

2. **Ticket Model (`Priority` & `TicketStatus` Enums)**:
   - Tracks priority (`LOW`, `MEDIUM`, `HIGH`, `URGENT`) which determines SLA target budgets.
   - Tracks status (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`).
   - Timestamps `firstResponseAt` and `resolvedAt` are nullable fields. Once set, they act as permanent SLA clock freezes.
   - Indexed on `[status]`, `[priority]`, `[assigneeId]`, and `[createdAt]` to optimize multi-filter dashboard queries.

3. **Comment Model**:
   - Stores discussion threads linked to `ticketId` and `authorId`.
   - When an agent posts the first comment on an unresponded ticket, `firstResponseAt` is automatically set to `comment.createdAt`.

4. **Holiday Model**:
   - Stores official company holidays (`date` and `name`).
   - Indexed uniquely on `[date]`. The SLA engine subtracts full business days for any dates matching this table.

---

## 3. The SLA Logic (Crucial Section)

Calculating SLAs in customer support software requires accounting for **business operating hours**, **weekends**, and **company holidays**. Standard raw timestamp math (e.g. `now + 4 hours`) fails because tickets created at 16:30 on Friday would incorrectly breach at 20:30 on Friday night.

### Business Operating Hours Configuration
- **Operating Window**: `09:00` to `17:00 IST` (Asia/Kolkata timezone, 8 working hours per day).
- **Weekend Days**: Saturday and Sunday (0 working minutes).
- **Company Holidays**: Excluded from working calculations.

### Priority SLA Targets

| Priority | First Response SLA Target | Resolution SLA Target |
|---|---|---|
| **URGENT** | 1 Business Hour (60 mins) | 4 Business Hours (240 mins) |
| **HIGH** | 2 Business Hours (120 mins) | 8 Business Hours (480 mins) |
| **MEDIUM** | 4 Business Hours (240 mins) | 24 Business Hours (1440 mins / 3 business days) |
| **LOW** | 8 Business Hours (480 mins) | 48 Business Hours (2880 mins / 6 business days) |

### Engine Implementation & Utility Functions (`src/services/sla/business-hours.ts`)

1. **`snapToBusinessStart(date)`**:
   - If a ticket is created before business hours (e.g. 07:00 IST), the SLA clock starts at `09:00 IST` on the same day.
   - If created after business hours (e.g. 18:00 IST) or on a weekend/holiday, the SLA clock snaps to `09:00 IST` on the **next business day**.

2. **`addBusinessMinutes(startDate, minutesToAdd)`**:
   - Iterates minute budget through operating windows. When the clock hits `17:00 IST`, it automatically rolls over to `09:00 IST` on the next non-weekend, non-holiday morning.

3. **`getBusinessMinutesBetween(startDate, endDate)`**:
   - Calculates exact active working minutes elapsed between two timestamps, completely ignoring non-business hours, weekends, and holidays.

### SLA State Rules & Clock Freezing (`src/services/sla/sla.service.ts`)

- **On-the-Fly Calculation**:
  SLA due dates (`firstResponseDueAt`, `resolutionDueAt`) and remaining business minutes are calculated dynamically when requested by queries. This eliminates asynchronous state lag and guarantees 100% real-time accuracy.
- **Clock Freezing**:
  - **First Response SLA**: Once `firstResponseAt` is recorded (when an agent comments), the First Response SLA state is permanently frozen to `ON_TRACK` or `BREACHED` based on whether `firstResponseAt <= firstResponseDueAt`.
  - **Resolution SLA**: Once `resolvedAt` is recorded (when status becomes `RESOLVED`), the Resolution SLA state is permanently frozen.
- **State Thresholds**:
  - **`ON_TRACK`**: Budget remaining > 25%.
  - **`AT_RISK`**: Budget remaining <= 25% (visual amber pulse warning).
  - **`BREACHED`**: Target deadline passed before completion (visual red alert).

---

## 4. GraphQL Implementation

The project follows a **Schema-First GraphQL Architecture** using `graphql-yoga`.

### Schema Definition (`src/graphql/schema/schema.graphql`)
```graphql
type Ticket {
  id: ID!
  title: String!
  description: String!
  priority: Priority!
  status: TicketStatus!
  reporter: User!
  assignee: User
  createdAt: String!
  firstResponseAt: String
  resolvedAt: String
  sla: SLAInfo!
  comments: [Comment!]!
}

type SLAInfo {
  firstResponseDueAt: String!
  resolutionDueAt: String!
  firstResponseState: SLAState!
  resolutionState: SLAState!
  firstResponseRemainingMinutes: Int!
  resolutionRemainingMinutes: Int!
}
```

### Context & JWT Authentication Middleware (`src/context.ts` & `src/auth/middleware.ts`)
Each incoming GraphQL request passes through context middleware that extracts the `Authorization: Bearer <token>` header, verifies the JWT token, and attaches `{ auth: { user: { userId, email, role } } }` to the resolver context.

### Field Resolvers
Instead of bloat in service layers, custom field resolvers (e.g. `Ticket.sla`, `Ticket.createdAt`) compute derived representations cleanly on demand.

---

## 5. Testing Strategy

Given the strict delivery timeline, automated tests were prioritized on business-critical core logic and persistence rules.

```
                  ┌───────────────────────────────────┐
                  │      Integration Tests (1)        │
                  │   Full Ticket Lifecycle Flow      │
                  └─────────────────┬─────────────────┘
                                    │
                  ┌─────────────────┴─────────────────┐
                  │        Unit Test Suite (26)       │
                  │  • Business Hours Math (9)        │
                  │  • SLA Engine & Freezing (5)      │
                  │  • Field & Transition Validation (12) │
                  └───────────────────────────────────┘
```

### Test Coverage Highlights (`bun test:all`)
1. **Business Hours Calculations (`tests/unit/sla/business-hours.test.ts`)**:
   - Validates weekend jumping (Friday 17:59 IST to Monday 09:00 IST).
   - Validates holiday exclusion math.
   - Validates snap-to-business-start for off-hour tickets.
2. **SLA State Engine (`tests/unit/sla/sla-engine.test.ts`)**:
   - Tests transition from `ON_TRACK` to `AT_RISK` when budget drops below 25%.
   - Tests `BREACHED` transition when current time exceeds due time.
   - Tests clock freezing behavior on `firstResponseAt` and `resolvedAt`.
3. **Validation & State Machine Rules (`tests/unit/validation/ticket-validation.test.ts`)**:
   - Rejects invalid transitions (e.g. `OPEN` directly to `RESOLVED` without `IN_PROGRESS`).
   - Enforces non-empty title/description constraints.
4. **Integration Test (`tests/integration/ticket-lifecycle.test.ts`)**:
   - Executes an end-to-end lifecycle test against the SQLite/Postgres database.

---

## 6. Trade-offs & Future Improvements

To deliver a working, high-quality application within the target window, specific pragmatic trade-offs were made. Here is how the architecture would evolve for massive enterprise scale:

1. **On-Demand SLA Calculations vs Background Cron Workers**:
   - *Current*: SLA states are computed dynamically during GraphQL resolver execution.
   - *Future Improvement*: For millions of open tickets, move SLA evaluation to a background queue (e.g. BullMQ / Redis worker) that evaluates state transitions every 60 seconds and updates DB flags, enabling instant indexing and push notifications.

2. **Client Polling vs GraphQL Subscriptions / WebSockets**:
   - *Current*: The React frontend polls GraphQL every 10 seconds for real-time SLA updates.
   - *Future Improvement*: Implement GraphQL Subscriptions via WebSockets so SLA breach events are pushed instantly to agent screens without network overhead.

3. **Redis Caching Layer**:
   - *Current*: Database queries hit Prisma directly.
   - *Future Improvement*: Add a Redis caching layer for `tickets` listing and `dashboard` stats, invalidating keys on `createTicket` or status mutation calls.
