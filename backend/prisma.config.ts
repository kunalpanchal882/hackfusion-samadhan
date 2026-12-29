import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Not `env()`: `prisma generate` must work before a .env file exists.
    url: process.env.DATABASE_URL ?? "",
  },
});
