import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clean existing data
  await prisma.comment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.user.deleteMany();

  // Create users
  const reporterPassword = await bcrypt.hash("reporter123", 10);
  const agentPassword = await bcrypt.hash("agent123", 10);

  const reporter = await prisma.user.create({
    data: {
      name: "Jane Reporter",
      email: "reporter@example.com",
      passwordHash: reporterPassword,
      role: "REPORTER",
    },
  });
  console.log(`  ✅ Reporter: ${reporter.email} (password: reporter123)`);

  const agent = await prisma.user.create({
    data: {
      name: "John Agent",
      email: "agent@example.com",
      passwordHash: agentPassword,
      role: "AGENT",
    },
  });
  console.log(`  ✅ Agent: ${agent.email} (password: agent123)`);

  const agent2Password = await bcrypt.hash("agent456", 10);
  const agent2 = await prisma.user.create({
    data: {
      name: "Sarah Support",
      email: "sarah@example.com",
      passwordHash: agent2Password,
      role: "AGENT",
    },
  });
  console.log(`  ✅ Agent: ${agent2.email} (password: agent456)`);

  // Create holidays
  const holiday1 = await prisma.holiday.create({
    data: {
      date: new Date("2026-08-15T00:00:00.000Z"),
      name: "Independence Day",
    },
  });
  const holiday2 = await prisma.holiday.create({
    data: {
      date: new Date("2026-10-02T00:00:00.000Z"),
      name: "Gandhi Jayanti",
    },
  });
  const holiday3 = await prisma.holiday.create({
    data: {
      date: new Date("2026-11-04T00:00:00.000Z"),
      name: "Diwali",
    },
  });
  console.log(`  ✅ Holidays: ${holiday1.name}, ${holiday2.name}, ${holiday3.name}`);

  // Create tickets with different priorities and statuses
  // Ticket 1: URGENT, IN_PROGRESS (assigned, first response given)
  const ticket1 = await prisma.ticket.create({
    data: {
      title: "Payment gateway returning 500 errors",
      description: "Customers are unable to complete purchases. The Stripe integration is returning HTTP 500 errors on all checkout attempts. This is blocking all revenue.",
      priority: "URGENT",
      status: "IN_PROGRESS",
      reporterId: reporter.id,
      assigneeId: agent.id,
      firstResponseAt: new Date(Date.now() - 30 * 60 * 1000), // 30 min ago
    },
  });
  await prisma.comment.create({
    data: {
      content: "I cannot complete any purchase. Getting an error page every time I try to checkout.",
      ticketId: ticket1.id,
      authorId: reporter.id,
      createdAt: new Date(Date.now() - 45 * 60 * 1000),
    },
  });
  await prisma.comment.create({
    data: {
      content: "I'm looking into this now. Can you confirm which payment method you were using?",
      ticketId: ticket1.id,
      authorId: agent.id,
      createdAt: new Date(Date.now() - 30 * 60 * 1000),
    },
  });
  console.log(`  ✅ Ticket: ${ticket1.title} [URGENT/IN_PROGRESS]`);

  // Ticket 2: HIGH, OPEN (no assignment yet)
  const ticket2 = await prisma.ticket.create({
    data: {
      title: "Login page shows blank screen on mobile",
      description: "When accessing the login page from a mobile browser (Chrome on Android), the page renders completely blank. Desktop works fine.",
      priority: "HIGH",
      status: "OPEN",
      reporterId: reporter.id,
    },
  });
  await prisma.comment.create({
    data: {
      content: "This started happening after the last deployment. Tested on three different phones.",
      ticketId: ticket2.id,
      authorId: reporter.id,
    },
  });
  console.log(`  ✅ Ticket: ${ticket2.title} [HIGH/OPEN]`);

  // Ticket 3: MEDIUM, RESOLVED
  const ticket3 = await prisma.ticket.create({
    data: {
      title: "Dashboard charts not loading for some users",
      description: "Some users report that the analytics dashboard charts show a loading spinner indefinitely. Affects about 10% of users.",
      priority: "MEDIUM",
      status: "RESOLVED",
      reporterId: reporter.id,
      assigneeId: agent2.id,
      firstResponseAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      resolvedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
    },
  });
  await prisma.comment.create({
    data: {
      content: "Found the issue - it was a caching problem with the CDN. Cleared the cache and deployed a fix.",
      ticketId: ticket3.id,
      authorId: agent2.id,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
  });
  console.log(`  ✅ Ticket: ${ticket3.title} [MEDIUM/RESOLVED]`);

  // Ticket 4: LOW, OPEN
  const ticket4 = await prisma.ticket.create({
    data: {
      title: "Typo in footer copyright text",
      description: "The footer shows '2025' instead of '2026' in the copyright notice.",
      priority: "LOW",
      status: "OPEN",
      reporterId: reporter.id,
    },
  });
  console.log(`  ✅ Ticket: ${ticket4.title} [LOW/OPEN]`);

  // Ticket 5: URGENT, OPEN (will be breached soon)
  const ticket5 = await prisma.ticket.create({
    data: {
      title: "Database connection pool exhausted",
      description: "Production database is hitting max connections. Response times are degraded and some requests are timing out.",
      priority: "URGENT",
      status: "OPEN",
      reporterId: reporter.id,
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
    },
  });
  console.log(`  ✅ Ticket: ${ticket5.title} [URGENT/OPEN - likely breached]`);

  // Ticket 6: HIGH, CLOSED
  const ticket6 = await prisma.ticket.create({
    data: {
      title: "Email notifications not being sent",
      description: "Users are not receiving email notifications for password reset requests.",
      priority: "HIGH",
      status: "CLOSED",
      reporterId: reporter.id,
      assigneeId: agent.id,
      firstResponseAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      resolvedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    },
  });
  console.log(`  ✅ Ticket: ${ticket6.title} [HIGH/CLOSED]`);

  console.log("\n✨ Seed complete!");
  console.log("\n📋 Login credentials:");
  console.log("  Reporter: reporter@example.com / reporter123");
  console.log("  Agent:    agent@example.com / agent123");
  console.log("  Agent 2:  sarah@example.com / agent456");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
