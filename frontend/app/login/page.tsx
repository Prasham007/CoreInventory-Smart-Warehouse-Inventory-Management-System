"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import toast from "react-hot-toast";
import { Boxes, Eye, EyeOff, ArrowRight, Mail, Lock, User, Phone } from "lucide-react";

type Mode = "login" | "signup" | "forgot" | "reset";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [mode, setMode] = useState<Mode>("login");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({
    full_name: "", email: "", password: "", phone: "",
    otp: "", new_password: "", role: "staff"
  });

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        const { data } = await authApi.login({ email: form.email, password: form.password });
        setAuth(data.user, data.access_token);
        router.push("/dashboard");
        toast.success(`Welcome back, ${data.user.name}!`);
      } else if (mode === "signup") {
        const { data } = await authApi.signup(form);
        setAuth(data.user, data.access_token);
        router.push("/dashboard");
        toast.success("Account created! Welcome to CoreInventory.");
      } else if (mode === "forgot") {
        await authApi.forgotPassword(form.email);
        toast.success("OTP sent to your email");
        setMode("reset");
      } else if (mode === "reset") {
        await authApi.resetPassword({ email: form.email, otp: form.otp, new_password: form.new_password });
        toast.success("Password reset! Please login.");
        setMode("login");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const titles = {
    login: "Welcome back", signup: "Create account",
    forgot: "Reset password", reset: "Enter OTP"
  };
  const subtitles = {
    login: "Sign in to CoreInventory", signup: "Start managing your inventory",
    forgot: "We'll send an OTP to your email", reset: "Enter the OTP and new password"
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--bg-base)" }}>
      {/* Left — branding */}
      <div className="hidden lg:flex flex-col justify-between w-[480px] p-12 relative overflow-hidden"
        style={{ background: "var(--bg-surface)", borderRight: "1px solid var(--border-subtle)" }}>
        {/* Ambient glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 70%)" }} />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #3b82f6 0%, transparent 70%)" }} />

        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "var(--accent)", color: "#0f172a" }}>
            <Boxes size={20} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-xl" style={{ color: "var(--text-primary)" }}>
            Core<span style={{ color: "var(--accent)" }}>Inventory</span>
          </span>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl font-display font-bold leading-tight mb-4" style={{ color: "var(--text-primary)" }}>
              Smart Inventory<br />
              <span style={{ color: "var(--accent)" }}>Management</span>
            </h2>
            <p style={{ color: "var(--text-secondary)" }}>
              Real-time stock tracking, automated alerts, and actionable analytics — all in one place.
            </p>
          </div>
          {[
            { label: "Real-time Stock Updates", desc: "WebSocket-powered live dashboard" },
            { label: "Multi-warehouse Support", desc: "Manage all locations from one view" },
            { label: "Smart Reordering", desc: "Auto-suggest purchase orders" },
            { label: "Voice-enabled Input", desc: "Add stock with your voice" },
          ].map(f => (
            <div key={f.label} className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0"
                style={{ background: "var(--accent-dim)", color: "var(--accent)" }}>
                <span className="text-xs">✓</span>
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{f.label}</p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>{f.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs relative z-10" style={{ color: "var(--text-muted)" }}>
          © 2025 CoreInventory. Built for modern warehouses.
        </p>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold mb-1" style={{ color: "var(--text-primary)" }}>
              {titles[mode]}
            </h1>
            <p style={{ color: "var(--text-secondary)" }}>{subtitles[mode]}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" style={{ color: "var(--text-secondary)" }} />
                <input className="input pl-10" placeholder="Full Name" value={form.full_name}
                  onChange={e => set("full_name", e.target.value)} required />
              </div>
            )}

            {mode !== "reset" && (
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" style={{ color: "var(--text-secondary)" }} />
                <input className="input pl-10" type="email" placeholder="Email address" value={form.email}
                  onChange={e => set("email", e.target.value)} required />
              </div>
            )}

            {mode === "signup" && (
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" style={{ color: "var(--text-secondary)" }} />
                <input className="input pl-10" placeholder="Phone (for WhatsApp alerts)" value={form.phone}
                  onChange={e => set("phone", e.target.value)} />
              </div>
            )}

            {mode === "signup" && (
              <select className="input" value={form.role} onChange={e => set("role", e.target.value)}>
                <option value="staff">Warehouse Staff</option>
                <option value="manager">Inventory Manager</option>
                <option value="admin">Admin</option>
              </select>
            )}

            {(mode === "login" || mode === "signup") && (
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" style={{ color: "var(--text-secondary)" }} />
                <input className="input pl-10 pr-10" type={showPw ? "text" : "password"}
                  placeholder="Password" value={form.password}
                  onChange={e => set("password", e.target.value)} required />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-70">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            )}

            {mode === "reset" && (
              <>
                <input className="input" placeholder="Email address" value={form.email}
                  onChange={e => set("email", e.target.value)} required />
                <input className="input font-mono tracking-widest text-center text-xl" 
                  placeholder="Enter 6-digit OTP" maxLength={6} value={form.otp}
                  onChange={e => set("otp", e.target.value)} required />
                <div className="relative">
                  <input className="input pr-10" type={showPw ? "text" : "password"}
                    placeholder="New Password" value={form.new_password}
                    onChange={e => set("new_password", e.target.value)} required />
                  <button type="button" onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </>
            )}

            {mode === "login" && (
              <div className="flex justify-end">
                <button type="button" onClick={() => setMode("forgot")}
                  className="text-sm" style={{ color: "var(--accent)" }}>
                  Forgot password?
                </button>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="btn btn-primary w-full justify-center py-3 text-base mt-2">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Processing...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {mode === "login" ? "Sign In" : mode === "signup" ? "Create Account" : mode === "forgot" ? "Send OTP" : "Reset Password"}
                  <ArrowRight size={16} />
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            {mode === "login" ? (
              <p style={{ color: "var(--text-muted)" }}>
                No account?{" "}
                <button onClick={() => setMode("signup")} className="font-medium" style={{ color: "var(--accent)" }}>
                  Sign up free
                </button>
              </p>
            ) : mode !== "forgot" && mode !== "reset" ? (
              <p style={{ color: "var(--text-muted)" }}>
                Already have an account?{" "}
                <button onClick={() => setMode("login")} className="font-medium" style={{ color: "var(--accent)" }}>
                  Sign in
                </button>
              </p>
            ) : (
              <button onClick={() => setMode("login")} className="text-sm" style={{ color: "var(--text-muted)" }}>
                ← Back to login
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
