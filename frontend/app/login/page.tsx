"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      return;
    }
    setError(null);
    setSubmitting(true);
    router.push("/admin");
  }

  return (
    <div className="min-h-screen bg-[#F7F7F8] flex items-center justify-center p-4">
      <div className="w-full max-w-[380px] bg-white rounded-2xl p-6">
        <div className="mb-6">
          <div className="flex justify-center mb-4">
            <Image
              src="/logo.webp"
              alt="Starcare Medical Centre"
              width={140}
              height={58}
              className="h-10 w-auto object-contain"
              priority
            />
          </div>
          <h1 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
            Sign in
          </h1>
          <p className="text-[13px] text-[#71717A] mt-1">
            Enter your staff credentials to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[12px] font-medium">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="signin-email"
              className="block text-[12px] font-medium text-[#52525B] mb-1.5"
            >
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@starcare.org"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] placeholder:text-[#71717A] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="block text-[12px] font-medium text-[#52525B] mb-1.5"
            >
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] placeholder:text-[#71717A] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[14px] font-medium tactile-press disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
