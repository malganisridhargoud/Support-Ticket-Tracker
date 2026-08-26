A production-grade, full-stack Support Ticket & SLA Tracking platform built with **Bun**, **TypeScript**, **Prisma**, **GraphQL Yoga**, and **React + Vite**. It features a business-hours-aware SLA calculation engine that respects operating hours (09:00–17:00 IST), skips weekends and company holidays, dynamically monitors SLA breaches, and freezes SLA countdowns upon response and resolution.

---

## 🌟 Key Features

- ⏰ **Business-Hours SLA Engine**: Real-time calculation of First Response & Resolution SLA targets adhering strictly to business hours (09:00–17:00 IST), automatically pausing during off-hours, weekends, and official company holidays.
- 🎯 **Dynamic SLA States & Real-Time Badges**: Dynamic status transitions (`ON_TRACK`, `AT_RISK` when >75% of time budget is consumed, `BREACHED` when overdue) with auto-updating visual countdown timers.
- 🛡️ **Role-Based Access Control**:
  - **Reporters**: Submit tickets, view reported tickets, post comments.
  - **Support Agents**: Assign/reassign tickets, execute lifecycle status transitions (`OPEN` → `IN_PROGRESS` → `RESOLVED` → `CLOSED`), manage company holiday schedules.
- 📊 **Executive Dashboard**: Instant metrics overview displaying counts of Open, In Progress, SLA At-Risk, and SLA Breached tickets with 1-click filtering.
- 💬 **Interactive Discussion Stream**: Live comment threads where an agent's first response automatically freezes the First Response SLA clock.
- ⚡ **1-Click Demo Login Switcher**: Seamlessly switch between test accounts (`Jane Reporter`, `John Agent`, `Sarah Agent`) right from the top navigation bar.

---

## 🛠️ Technology Stack

- **Backend**: Bun v1.4, TypeScript, GraphQL Yoga, Prisma ORM, SQLite / Embedded Postgres, JWT Authentication, bcryptjs.
- **Frontend**: React 18, Vite 5, URQL (GraphQL Client), Lucide Icons, Modern CSS Design System (Plus Jakarta Sans & JetBrains Mono).
- **Testing**: Bun Test runner with 27 unit & integration tests.

---

## 🚀 Quick Start Guide

### Prerequisites
- [Bun](https://bun.sh) (v1.0.0 or higher)

### 1. Install Dependencies
```bash
# Install root (backend) dependencies
bun install

# Install frontend dependencies
cd frontend && bun install && cd ..
```

### 2. Database Migration & Seed
```bash
# Generate Prisma Client & apply migrations
bun run generate

# Seed sample users, tickets, comments, and holidays
bun run seed
```

### 3. Start Application Servers
In two terminal windows:

**Backend Server (Port 4000):**
```bash
bun run dev
# 🚀 GraphQL API running at http://localhost:4000/graphql
# 📊 GraphiQL IDE at http://localhost:4000/graphql
```

**Frontend App (Port 5173):**
```bash
cd frontend
bun run dev
# ➜ Local: http://localhost:5173/
```

---

## 🔑 Demo Account Credentials

| Role | Email | Password |
|---|---|---|
| **Reporter** | `reporter@example.com` | `reporter123` |
| **Agent 1** | `agent@example.com` | `agent123` |
| **Agent 2** | `sarah@example.com` | `agent456` |

---

## 🧪 Running Tests

To run the complete test suite (27 unit & integration tests covering SLA business hours, SLA engine state transitions, ticket validation, and full persistence lifecycle):

```bash
bun test:all
```

---

## 📁 Architecture Documentation

For an in-depth breakdown of system architecture, database schema, SLA engine algorithms, GraphQL design, and engineering trade-offs, please read [ARCHITECTURE.md](./ARCHITECTURE.md).
