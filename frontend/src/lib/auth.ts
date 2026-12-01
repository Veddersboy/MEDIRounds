import { betterAuth } from "better-auth";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { authPool?: Pool };

const pool =
  globalForPg.authPool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForPg.authPool = pool;

const appURL =
  process.env.BETTER_AUTH_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://medirounds-frontend-266108938448.us-east1.run.app"
    : "http://localhost:3000");

export const auth = betterAuth({
  database: pool,
  baseURL: appURL,
  trustedOrigins: [appURL],
  emailAndPassword: {
    enabled: true,
  },
});
