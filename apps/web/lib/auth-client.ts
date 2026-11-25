import { createAuthClient } from "better-auth/react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL;

export const authClient = createAuthClient({
//  baseURL:
//     typeof window !== "undefined"
//       ? `${window.location.origin}/api/auth`
//       : "http://localhost:3000/api/auth",
baseURL: `${API_URL}/api/auth`,
  // fetchOptions: {
  //   credentials: "include",
  // },
});

export const { signIn, signUp, useSession, signOut } = authClient;