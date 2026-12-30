"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getDefaultRouteForRole } from "@/lib/authRoutes";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  clearAuthError,
  fetchAuthMe,
  loginUser,
} from "@/lib/store/slices/authSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import { formatUserName } from "@/lib/types";

export default function SignInPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, initialized, loading, error: authError } = useAppSelector(
    (state) => state.auth,
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) {
      void dispatch(fetchAuthMe());
    }
  }, [dispatch, initialized]);

  useEffect(() => {
    if (initialized && user) {
      router.replace(getDefaultRouteForRole(user.role));
    }
  }, [initialized, router, user]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setValidationError("Please enter both email and password.");
      return;
    }

    setValidationError(null);
    try {
      const payload = await dispatch(
        loginUser({ email: email.trim(), password }),
      ).unwrap();
      dispatch(
        addToast({
          variant: "success",
          title: "Signed in",
          message: `Welcome back, ${formatUserName(payload.user)}.`,
        }),
      );
      router.replace(getDefaultRouteForRole(payload.user.role));
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Sign in failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Invalid email or password.",
        }),
      );
    }
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    if (validationError) setValidationError(null);
    if (authError) dispatch(clearAuthError());
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    if (validationError) setValidationError(null);
    if (authError) dispatch(clearAuthError());
  }

  const displayError = validationError ?? authError;

  return (
    <div className="min-h-screen bg-[#F7F7F8] flex items-center justify-center p-4">
      <div className="w-full max-w-[380px] bg-white rounded-2xl p-6">
        <div className="mb-6">
          <div className="flex justify-center mb-4">
            <Image
              src="/Starcare_Logo.png"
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
          {displayError && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[12px] font-medium">
              {displayError}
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
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder="Enter email address"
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
              onChange={(e) => handlePasswordChange(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] placeholder:text-[#71717A] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[14px] font-medium tactile-press disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
