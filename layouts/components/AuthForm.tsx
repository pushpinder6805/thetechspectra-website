"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@lib/auth-client";
import Icon from "@components/Icon";

export default function AuthForm({
  mode,
  defaultEmail = "",
  nextPath = "/dashboard",
}: {
  mode: "login" | "signup";
  defaultEmail?: string;
  nextPath?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({
          email,
          password,
          name,
          callbackURL: nextPath,
        });
        if (res.error) {
          throw new Error(res.error.message || "Unable to create account.");
        }
      } else {
        const res = await authClient.signIn.email({
          email,
          password,
          callbackURL: nextPath,
        });
        if (res.error) {
          throw new Error(res.error.message || "Invalid email or password.");
        }
      }

      window.location.href = nextPath;
    } catch (err: any) {
      setError(err.message || "Authentication failed.");
      setLoading(false);
    }
  }

  return (
    <form
      className="contact-form panel"
      style={{ maxWidth: 480, margin: "0 auto" }}
      onSubmit={handleSubmit}
    >
      <span className="p2-badge p2-badge-accent">
        {mode === "signup" ? "Create Client Portal Account" : "Portal Sign In"}
      </span>
      <h1 style={{ fontSize: 30, marginTop: 12 }}>
        {mode === "signup" ? "Set up your workspace login" : "Welcome back"}
      </h1>
      <p className="form-intro">
        {mode === "signup"
          ? "Use the email address from your Stripe checkout or consultation to link your projects automatically."
          : "Access your project phases, uploaded snapshots, PDF/Excel reports, onboarding, and support tickets."}
      </p>

      {mode === "signup" && (
        <div>
          <label htmlFor="auth-name">Full name</label>
          <input
            id="auth-name"
            className="form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Alex Morgan"
          />
        </div>
      )}

      <div>
        <label htmlFor="auth-email">Email address</label>
        <input
          id="auth-email"
          type="email"
          className="form-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="you@business.com"
        />
      </div>

      <div>
        <label htmlFor="auth-password">
          Password <span>(minimum 8 characters)</span>
        </label>
        <input
          id="auth-password"
          type="password"
          className="form-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          placeholder="••••••••"
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        disabled={loading}
        style={{ width: "100%" }}
      >
        {loading
          ? "Please wait…"
          : mode === "signup"
            ? "Create Account & Enter Portal"
            : "Sign In"}
        {!loading && <Icon size={16} />}
      </button>

      {error && (
        <p className="contact-notice contact-notice-error" role="alert">
          {error}
        </p>
      )}

      <p style={{ marginTop: 18, fontSize: 13, textAlign: "center" }}>
        {mode === "signup" ? (
          <>
            Already have a portal login?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              style={{ color: "#076f62", fontWeight: 700 }}
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            Need an account after checkout?{" "}
            <Link
              href={`/signup?next=${encodeURIComponent(nextPath)}`}
              style={{ color: "#076f62", fontWeight: 700 }}
            >
              Create account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
