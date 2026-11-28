"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { FaGithub, FaGoogle } from "react-icons/fa6";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error: authError } = await authClient.signUp.email({
      email,
      password,
      name,
    });

    setLoading(false);

    if (authError) {
      setError(authError.message || "Failed to create account");
      return;
    }

    router.push("/dashboard");
  };

  const handleSocialSignUp = async (provider: "github" | "google") => {
    await authClient.signIn.social({
      provider,
      callbackURL: `${window.location.origin}/dashboard`,
      errorCallbackURL: `${window.location.origin}/sign-up`,
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-zinc-100 font-mono">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 backdrop-blur-md">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Create Account</h1>
          <p className="text-xs text-zinc-400">
            Start managing webhooks with RelayDock
          </p>
        </div>

        {error && (
          <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-400">
            {error}
          </div>
        )}

        {/* Social Auth Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleSocialSignUp("github")}
            className="w-full"
          >
            <FaGithub className="mr-2 h-4 w-4" />
            GitHub
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleSocialSignUp("google")}
            className="w-full"
          >
            <FaGoogle className="mr-2 h-4 w-4 text-red-400" />
            Google
          </Button>
        </div>

        <div className="relative flex items-center justify-center">
          <span className="absolute bg-zinc-900 px-2 text-[10px] text-zinc-500 uppercase tracking-widest">
            Or continue with
          </span>
          <div className="w-full border-t border-zinc-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-zinc-400">Full Name</label>
            <Input
              type="text"
              placeholder="Shreya Bera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 border-zinc-600"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400">Email Address</label>
            <Input
              type="email"
              placeholder="developer@relaydock.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1 border-zinc-600"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400">Password</label>
            <div className="relative mt-1">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="pr-10 border-zinc-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Sign Up"}
          </Button>
        </form>

        <p className="text-center text-xs text-zinc-500">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-zinc-300 underline hover:text-white">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}