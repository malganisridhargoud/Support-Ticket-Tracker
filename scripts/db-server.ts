import EmbeddedPostgres from "embedded-postgres";
import { mkdirSync, existsSync } from "fs";

const dataDir = "./.pgdata";
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const pg = new EmbeddedPostgres({
  port: 5432,
  user: "postgres",
  password: "postgres",
  database: "sla_tracker",
  persistent: true,
  dataDir,
});

async function start() {
  console.log("🐘 Starting Embedded PostgreSQL on port 5432...");
  try {
    await pg.initialise();
  } catch {
    // Already initialised
  }
  await pg.start();
  try {
    await pg.createDatabase("sla_tracker");
  } catch {
    // Already exists
  }
  console.log("✅ PostgreSQL is running at postgresql://postgres:postgres@localhost:5432/sla_tracker");
}

start().catch(console.error);

process.on("SIGINT", async () => {
  console.log("Stopping PostgreSQL...");
  await pg.stop();
  process.exit(0);
});
