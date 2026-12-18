"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

type RoleTab = "admin" | "employee" | "customer";

export default function LoginPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<RoleTab>("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || "/api";
      const res = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(
          data.details ? `${data.error}: ${data.details}` : data.error || "Login failed"
        );
        setLoading(false);
        return;
      }

      if (rememberMe) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
      } else {
        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem("user", JSON.stringify(data.user));
      }

      const role = data.user?.role || selectedRole;
      if (role === "admin") router.push("/admin");
      else if (role === "employee") router.push("/employee");
      else router.push("/customer");
    } catch {
      setError("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  }

  const fillDemo = (role: RoleTab) => {
    setSelectedRole(role);
    if (role === "admin") {
      setEmail("admin@microfinance.lk");
      setPassword("admin123");
    } else if (role === "employee") {
      setEmail("employee@microfinance.lk");
      setPassword("employee123");
    } else {
      setEmail("customer@microfinance.lk");
      setPassword("customer123");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Panel */}
        <div className="lg:col-span-5 relative bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 text-white p-8 sm:p-10 flex flex-col justify-between gap-8 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-emerald-400/10 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-teal-300/10 blur-2xl pointer-events-none" />

          <div className="relative flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white border border-white/30 flex items-center justify-center overflow-hidden shadow-xs">
              <img
                src="/images/logo.jpg"
                alt="LAEL Investment Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight leading-tight">
                LAEL Investment
              </h2>
              <p className="text-xs text-emerald-100/80">Management System</p>
            </div>
          </div>

          <div className="relative space-y-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug tracking-tight">
              Empowering People, Building a Better Tomorrow
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
              Manage loans, daily collections, field officers, and customer accounts from one unified platform.
            </p>
          </div>

          <div className="relative flex flex-wrap gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              Role-Based Access
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              Real-time Collections
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
              <Lock className="w-3.5 h-3.5 text-emerald-300" />
              Secure Ledger
            </span>
          </div>
        </div>

        {/* Right Panel */}
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold uppercase tracking-wider mb-3">
              Unified Portal
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Sign In
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your credentials to access your dashboard
            </p>
          </div>

          {/* Segmented Role Switcher */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70 mb-5">
            {(["admin", "employee", "customer"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => fillDemo(r)}
                className={`py-2 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                  selectedRole === r
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@microfinance.lk"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Remember me
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={loading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="w-full"
            >
              {loading ? "Signing In..." : "Sign In"}
            </Button>
          </form>

          {/* Quick Demo Fill */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Quick Demo Credentials
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(["admin", "employee", "customer"] as const).map((r) => (
                <Button
                  key={r}
                  variant="secondary"
                  size="xs"
                  onClick={() => fillDemo(r)}
                  className="capitalize"
                >
                  {r}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
