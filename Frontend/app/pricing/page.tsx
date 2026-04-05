"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import AnimatedNav from "@/components/sections/AnimatedNav";
import AnimatedFooter from "@/components/sections/AnimatedFooter";

const COMMUNITY_FEATURES = [
  "All 4 modules: CI/CD, Runtime Debugger, Code Analyzer, Code Generation",
  "5 AI requests per month (shared across all modules)",
  "Full IntelliJ IDEA integration",
  "Hadolint & KubeLinter analysis",
  "Community support",
];

const ULTIMATE_FEATURES = [
  "Everything in Community",
  "Unlimited AI requests",
  "Priority AI responses via Claude Sonnet on AWS Bedrock",
  "Early access to new modules",
  "Priority support",
];

const COMPARISON = [
  { feature: "All 4 plugin modules", community: true, ultimate: true },
  { feature: "AI requests / month", community: "5", ultimate: "Unlimited" },
  { feature: "CI/CD pipeline generation", community: true, ultimate: true },
  { feature: "Runtime analysis", community: true, ultimate: true },
  { feature: "Code quality scanning", community: true, ultimate: true },
  { feature: "Code generation", community: true, ultimate: true },
  { feature: "Hadolint & KubeLinter", community: true, ultimate: true },
  { feature: "Priority support", community: false, ultimate: true },
  { feature: "Early access to new features", community: false, ultimate: true },
];

function Check() {
  return (
    <svg className="mx-auto h-5 w-5 text-accent" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function Cross() {
  return (
    <svg className="mx-auto h-5 w-5 text-content-muted" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay: i * 0.1, ease: "easeOut" },
  }),
};

function PricingContent() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [currentTier, setCurrentTier] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    const payment = searchParams.get("payment");
    if (payment === "success") {
      setAlert({ type: "success", message: "You're now on Ultimate! Enjoy unlimited AI requests." });
    } else if (payment === "cancelled") {
      setAlert({ type: "error", message: "Checkout cancelled. You can upgrade anytime." });
    }

    const t = localStorage.getItem("sf_token");
    setToken(t);
    if (t) {
      fetch("/api/subscription/status", {
        headers: { Authorization: `Bearer ${t}` },
      })
        .then((r) => r.json())
        .then((data) => {
          setCurrentTier(data.tier);
          setExpiresAt(data.expiresAt ?? null);
        })
        .catch(() => {});
    }
  }, [searchParams]);

  const handleUpgrade = useCallback(async () => {
    if (!token) {
      window.location.href = "/login?redirect=/pricing";
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      const res = await fetch("/api/subscription/create-checkout-session", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setAlert({ type: "error", message: data.message ?? "Failed to start checkout." });
      }
    } catch {
      setAlert({ type: "error", message: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  }, [token]);

  const handleCancel = useCallback(async () => {
    if (!token) return;
    if (!confirm("Cancel your Ultimate subscription? You'll keep access until the end of your billing period.")) return;
    setCancelling(true);
    setAlert(null);
    try {
      const res = await fetch("/api/subscription/cancel", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAlert({ type: "success", message: data.message });
        // Refresh status to pick up expiresAt
        const statusRes = await fetch("/api/subscription/status", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const statusData = await statusRes.json();
        setCurrentTier(statusData.tier);
        setExpiresAt(statusData.expiresAt ?? null);
      } else {
        setAlert({ type: "error", message: data.message ?? "Failed to cancel subscription." });
      }
    } catch {
      setAlert({ type: "error", message: "Network error. Please try again." });
    } finally {
      setCancelling(false);
    }
  }, [token]);

  return (
    <main className="min-h-screen bg-dark-base">
      <AnimatedNav />

      <section className="px-6 py-24">
        <div className="mx-auto max-w-5xl">

          {/* Header */}
          <motion.div
            className="mb-16 text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-accent">
              Pricing
            </span>
            <h1 className="mt-4 text-5xl font-extrabold tracking-tight text-content-primary">
              Simple, transparent pricing
            </h1>
            <p className="mt-4 text-lg text-content-secondary">
              Start free. Upgrade when you need unlimited AI power.
            </p>
          </motion.div>

          {alert && (
            <div className={`mb-8 rounded-xl border px-4 py-3 text-sm text-center ${
              alert.type === "error"
                ? "border-red-500/30 bg-red-500/10 text-red-400"
                : "border-accent/30 bg-accent/10 text-accent"
            }`}>
              {alert.message}
            </div>
          )}

          {/* Pricing Cards */}
          <div className="grid gap-6 md:grid-cols-2">

            {/* Community */}
            <motion.div
              custom={0}
              variants={fadeUp}
              initial="hidden"
              animate="show"
              className="rounded-2xl border border-dark-border bg-dark-card p-8 flex flex-col"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-content-secondary">Community</p>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-5xl font-extrabold text-content-primary">$0</span>
                  <span className="mb-1 text-content-secondary">/ month</span>
                </div>
                <p className="mt-2 text-sm text-content-secondary">Free forever. No credit card required.</p>

                <ul className="mt-8 space-y-3">
                  {COMMUNITY_FEATURES.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-content-secondary">
                      <Check />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                {currentTier === "COMMUNITY" ? (
                  <div className="w-full rounded-xl border border-accent/30 bg-accent/10 py-3 text-center text-sm font-semibold text-accent">
                    ✓ Current plan
                  </div>
                ) : (
                  <Link
                    href="/#download"
                    className="block w-full rounded-xl border border-dark-border py-3 text-center text-sm font-semibold text-content-secondary transition hover:border-accent/40 hover:text-accent"
                  >
                    Get started free
                  </Link>
                )}
              </div>
            </motion.div>

            {/* Ultimate */}
            <motion.div
              custom={1}
              variants={fadeUp}
              initial="hidden"
              animate="show"
              className="relative rounded-2xl border border-accent/30 bg-dark-card p-8 flex flex-col shadow-[0_0_40px_rgba(0,255,170,0.08)]"
            >
              {/* Recommended badge */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="rounded-full bg-accent px-4 py-1 text-xs font-bold uppercase tracking-wider text-black">
                  Recommended
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">Ultimate</p>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-5xl font-extrabold text-content-primary">$9</span>
                  <span className="mb-1 text-content-secondary">/ month</span>
                </div>
                <p className="mt-2 text-sm text-content-secondary">Unlimited AI. No throttling. Ever.</p>

                <ul className="mt-8 space-y-3">
                  {ULTIMATE_FEATURES.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-content-secondary">
                      <Check />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 space-y-3">
                {currentTier === "ULTIMATE" ? (
                  <>
                    <div className="w-full rounded-xl border border-accent/30 bg-accent/10 py-3 text-center text-sm font-semibold text-accent">
                      ✦ Current plan
                    </div>
                    {expiresAt ? (
                      <div className="w-full rounded-xl border border-yellow-500/30 bg-yellow-500/10 py-2.5 text-center text-sm text-yellow-400">
                        Cancels on {new Date(expiresAt).toLocaleDateString()}
                      </div>
                    ) : (
                      <button
                        onClick={handleCancel}
                        disabled={cancelling}
                        className="w-full rounded-xl border border-red-500/30 py-2.5 text-sm font-medium text-red-400 transition hover:border-red-400 hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {cancelling ? "Cancelling…" : "Cancel subscription"}
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    onClick={handleUpgrade}
                    disabled={loading}
                    className="w-full rounded-xl bg-accent py-3 text-sm font-semibold text-black transition hover:bg-accent-dark hover:shadow-[0_0_30px_rgba(0,255,170,0.35)] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "Redirecting to Stripe…" : !token ? "Sign in to upgrade" : "Upgrade to Ultimate — $9/month"}
                  </button>
                )}
              </div>
            </motion.div>
          </div>

          {/* Comparison Table */}
          <motion.div
            className="mt-20"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <h2 className="mb-8 text-center text-2xl font-bold text-content-primary">Full comparison</h2>
            <div className="overflow-hidden rounded-2xl border border-dark-border">
              {/* Table header */}
              <div className="grid grid-cols-3 border-b border-dark-border bg-dark-card px-6 py-4">
                <span className="text-sm font-semibold text-content-secondary">Feature</span>
                <span className="text-center text-sm font-semibold text-content-secondary">Community</span>
                <span className="text-center text-sm font-semibold text-accent">Ultimate</span>
              </div>
              {/* Rows */}
              {COMPARISON.map((row, i) => (
                <div
                  key={row.feature}
                  className={`grid grid-cols-3 items-center px-6 py-4 ${
                    i < COMPARISON.length - 1 ? "border-b border-dark-border" : ""
                  } ${i % 2 === 0 ? "bg-dark-base" : "bg-dark-card"}`}
                >
                  <span className="text-sm text-content-secondary">{row.feature}</span>
                  <span className="text-center text-sm">
                    {typeof row.community === "boolean"
                      ? row.community ? <Check /> : <Cross />
                      : <span className="font-semibold text-content-primary">{row.community}</span>
                    }
                  </span>
                  <span className="text-center text-sm">
                    {typeof row.ultimate === "boolean"
                      ? row.ultimate ? <Check /> : <Cross />
                      : <span className="font-semibold text-accent">{row.ultimate}</span>
                    }
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Bottom CTA */}
          <motion.div
            className="mt-16 rounded-2xl border border-dark-border bg-dark-card p-10 text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <h2 className="text-2xl font-bold text-content-primary">Ready to go unlimited?</h2>
            <p className="mt-3 text-content-secondary">
              Cancel anytime. Billed monthly via Stripe.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={handleUpgrade}
                disabled={loading || currentTier === "ULTIMATE"}
                className="rounded-xl bg-accent px-8 py-3.5 text-base font-semibold text-black transition hover:bg-accent-dark hover:shadow-[0_0_30px_rgba(0,255,170,0.35)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {currentTier === "ULTIMATE" ? "✦ You're on Ultimate" : "Upgrade Now — $9/month"}
              </button>
              <Link
                href="/#download"
                className="rounded-xl border border-dark-border px-8 py-3.5 text-base font-medium text-content-secondary transition hover:border-accent/40 hover:text-accent"
              >
                Download free plugin
              </Link>
            </div>
          </motion.div>

        </div>
      </section>

      <AnimatedFooter />
    </main>
  );
}

export default function PricingPage() {
  return (
    <Suspense>
      <PricingContent />
    </Suspense>
  );
}
