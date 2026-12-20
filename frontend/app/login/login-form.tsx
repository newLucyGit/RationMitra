"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  LockKeyhole,
  Mail,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../components/auth-provider";

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email, password });
      router.replace("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-decoration">
        <div className="login-decoration-content">
          <div className="login-brand-mark">र</div>
          <h1>रेशन मित्र</h1>
          <p className="login-brand-english">RATION MITRA</p>

          <div className="login-divider" />

          <h2>सुलभ सेवा. पारदर्शक प्रक्रिया.</h2>
          <p>
            An AI-assisted workspace designed to help officers organise
            and review ration card applications.
          </p>

          <div className="login-security">
            <ShieldCheck size={18} />
            Secure officer workspace
          </div>
        </div>
      </div>

      <div className="login-form-section">
        <div className="login-form-container">
          <div className="login-mobile-brand">
            <div className="brand-mark">र</div>
            <strong>रेशन मित्र</strong>
          </div>

          <div className="login-heading">
            <span>WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your officer credentials to continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <label htmlFor="email">Email address</label>

            <div className="login-input-wrapper">
              <Mail size={18} />
              <input
                id="email"
                type="email"
                placeholder="officer@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <label htmlFor="password">Password</label>

            <div className="login-input-wrapper">
              <LockKeyhole size={18} />
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            {error && <div className="login-error">{error}</div>}

            <button
              type="submit"
              className="login-submit"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign in"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="login-disclaimer">
            <ShieldCheck size={15} />
            Authorised demonstration users only.
          </div>

          <p className="login-copyright">
            रेशन मित्र · Ration Mitra
            <br />
            Assessment prototype · Synthetic demonstration data
          </p>
        </div>
      </div>
    </div>
  );
}