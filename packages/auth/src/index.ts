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
  
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    },
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },

  baseURL,
  secret,

  trustedOrigins: [
    "http://localhost:3001",
    "http://localhost:3000",
    "http://localhost:9000",
    "http://localhost:9001",
    ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
  ],
  advanced: {
    defaultCookieAttributes: {
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
    },
  },

  emailAndPassword: {
    enabled: true,
  },
});