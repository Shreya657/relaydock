import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      BETTER_AUTH_URL: "http://localhost:3001",
      BETTER_AUTH_SECRET: "test-secret-key-for-vitest-ci-only-32chars",
      DATABASE_URL: "postgresql://test:test@localhost:5432/relaydock_test",
      GITHUB_CLIENT_ID: "test_github_client_id",
      GITHUB_CLIENT_SECRET: "test_github_client_secret",
      GOOGLE_CLIENT_ID: "test_google_client_id",
      GOOGLE_CLIENT_SECRET: "test_google_client_secret",
    },
  },
});