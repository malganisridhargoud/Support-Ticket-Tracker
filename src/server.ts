import { createServer } from "http";
import { createYoga, createSchema } from "graphql-yoga";
import { readFileSync } from "fs";
import { join } from "path";
import { config } from "./config.js";
import { resolvers } from "./graphql/resolvers/index.js";
import { createContext } from "./context.js";

// Load the schema file
const typeDefs = readFileSync(
  join(import.meta.dir, "graphql", "schema", "schema.graphql"),
  "utf-8"
);

const schema = createSchema({
  typeDefs,
  resolvers,
});

const yoga = createYoga({
  schema,
  context: ({ request }) => createContext(request),
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    credentials: true,
    methods: ["POST", "GET", "OPTIONS"],
  },
  maskedErrors: false, // Show full error details in development
  graphiql: true,
});

const server = createServer(yoga);

server.listen(config.port, () => {
  console.log(`🚀 SLA Ticket Tracker API running at http://localhost:${config.port}/graphql`);
  console.log(`📊 GraphiQL available at http://localhost:${config.port}/graphql`);
  console.log(`🕐 Business timezone: ${config.businessTimezone}`);
  console.log(`⏰ Business hours: ${config.businessHourStart}:00 - ${config.businessHourEnd}:00`);
});
