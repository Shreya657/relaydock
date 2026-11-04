import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@relaydock/db";

const baseURL = process.env.BETTER_AUTH_URL;
const secret = process.env.BETTER_AUTH_SECRET;

if (!baseURL) {
  throw new Error("BETTER_AUTH_URL is missing");
}

if (!secret || secret.length < 32) {
  throw new Error(
    "BETTER_AUTH_SECRET must be at least 32 characters",
  );
}

export const auth = betterAuth({
  appName: "RelayDock",

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  baseURL,
  secret,

  trustedOrigins: [
    "http://localhost:3001",
    "http://localhost:3000",
  ],

  emailAndPassword: {
    enabled: true,
  },
});