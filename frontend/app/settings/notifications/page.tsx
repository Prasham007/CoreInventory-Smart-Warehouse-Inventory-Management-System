"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, FormField, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { Bell, Mail, MessageCircle, CheckCircle, XCircle, Send, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

interface NotificationStatus {
  email: { configured: boolean; server: string; from: string };
  whatsapp: { configured: boolean; from: string };
}

export default function NotificationsPage() {
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [testEmail, setTestEmail] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendingWA, setSendingWA] = useState(false);

  async function loadStatus() {
    try {
      const { data } = await api.get("/api/notifications/status");
      setStatus(data);
    } catch { toast.error("Failed to load notification status"); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadStatus(); }, []);

  async function handleTestEmail() {
    if (!testEmail) return toast.error("Enter an email address");
    setSendingEmail(true);
    try {
      const { data } = await api.post("/api/notifications/test-email", { to_email: testEmail });
      toast.success(data.message);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to send test email");
    } finally { setSendingEmail(false); }
  }

  async function handleTestWhatsApp() {
    if (!testPhone) return toast.error("Enter a phone number");
    setSendingWA(true);
    try {
      const { data } = await api.post("/api/notifications/test-whatsapp", { to_phone: testPhone });
      toast.success(data.message);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to send WhatsApp");
    } finally { setSendingWA(false); }
  }

  if (loading) return <AppLayout><Spinner /></AppLayout>;

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader
          title="Notification Settings"
          subtitle="Configure and test email and WhatsApp alerts"
          icon={Bell}
        />

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {/* Email Status */}
          <div className="glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(59,130,246,0.15)", color: "#60a5fa" }}>
                  <Mail size={18} />
                </div>
                <div>
                  <p className="font-semibold font-display" style={{ color: "var(--text-primary)" }}>Email (SMTP)</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>Gmail / any SMTP server</p>
                </div>
              </div>
              {status?.email.configured ? (
                <div className="flex items-center gap-1.5 text-sm" style={{ color: "#4ade80" }}>
                  <CheckCircle size={16} />
                  <span className="font-medium">Configured</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-sm" style={{ color: "#f87171" }}>
                  <XCircle size={16} />
                  <span className="font-medium">Not configured</span>
                </div>
              )}
            </div>

            {status?.email.configured ? (
              <div className="space-y-2">
                <div className="flex justify-between text-xs py-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <span style={{ color: "var(--text-muted)" }}>SMTP Server</span>
                  <span className="font-mono" style={{ color: "var(--text-secondary)" }}>{status.email.server}</span>
                </div>
                <div className="flex justify-between text-xs py-2">
                  <span style={{ color: "var(--text-muted)" }}>Sending From</span>
                  <span className="font-mono" style={{ color: "var(--accent)" }}>{status.email.from}</span>
                </div>
              </div>
            ) : (
              <div className="rounded-lg p-3 text-xs space-y-1"
                style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}>
                <p className="font-semibold" style={{ color: "#f87171" }}>Setup required in backend/.env:</p>
                <code className="block" style={{ color: "var(--text-secondary)" }}>MAIL_USERNAME=your@gmail.com</code>
                <code className="block" style={{ color: "var(--text-secondary)" }}>MAIL_PASSWORD=your-app-password</code>
                <code className="block" style={{ color: "var(--text-secondary)" }}>MAIL_FROM=your@gmail.com</code>
              </div>
            )}
          </div>

          {/* WhatsApp Status */}
          <div className="glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(34,197,94,0.15)", color: "#4ade80" }}>
                  <MessageCircle size={18} />
                </div>
                <div>
                  <p className="font-semibold font-display" style={{ color: "var(--text-primary)" }}>WhatsApp (Twilio)</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>Via Twilio WhatsApp API</p>
                </div>
              </div>
              {status?.whatsapp.configured ? (
                <div className="flex items-center gap-1.5 text-sm" style={{ color: "#4ade80" }}>
                  <CheckCircle size={16} />
                  <span className="font-medium">Configured</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-sm" style={{ color: "#f87171" }}>
                  <XCircle size={16} />
                  <span className="font-medium">Not configured</span>
                </div>
              )}
            </div>

            {status?.whatsapp.configured ? (
              <div className="flex justify-between text-xs py-2">
                <span style={{ color: "var(--text-muted)" }}>Sending From</span>
                <span className="font-mono" style={{ color: "var(--accent)" }}>{status.whatsapp.from}</span>
              </div>
            ) : (
              <div className="rounded-lg p-3 text-xs space-y-1"
                style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}>
                <p className="font-semibold" style={{ color: "#f87171" }}>Setup required in backend/.env:</p>
                <code className="block" style={{ color: "var(--text-secondary)" }}>TWILIO_ACCOUNT_SID=ACxxxxxxxx</code>
                <code className="block" style={{ color: "var(--text-secondary)" }}>TWILIO_AUTH_TOKEN=your-token</code>
                <a href="https://www.twilio.com" target="_blank"
                  className="inline-block mt-1 text-xs underline" style={{ color: "#60a5fa" }}>
                  Get free Twilio account →
                </a>
              </div>
            )}
          </div>
        </div>

        {/* When alerts are sent */}
        <div className="glass rounded-xl p-6 mb-8">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
            <AlertTriangle size={16} style={{ color: "var(--accent)" }} />
            When Alerts Are Sent Automatically
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              {
                trigger: "Stock drops below minimum level",
                email: "All managers & admins",
                wa: "All managers & admins (with phone)",
                color: "#f87171",
                icon: "⚠️"
              },
              {
                trigger: "Delivery order validated",
                email: "Customer (if email provided)",
                wa: "Customer (if phone provided)",
                color: "#4ade80",
                icon: "📦"
              },
              {
                trigger: "Receipt (GRN) validated",
                email: "All managers & admins",
                wa: "—",
                color: "#60a5fa",
                icon: "✅"
              },
              {
                trigger: "Password reset requested",
                email: "The user (OTP code)",
                wa: "—",
                color: "#fbbf24",
                icon: "🔐"
              },
            ].map((item) => (
              <div key={item.trigger} className="glass-elevated rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xl">{item.icon}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                      {item.trigger}
                    </p>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <Mail size={11} style={{ color: "#60a5fa" }} />
                        <span style={{ color: "var(--text-muted)" }}>Email:</span>
                        <span style={{ color: "var(--text-secondary)" }}>{item.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <MessageCircle size={11} style={{ color: "#4ade80" }} />
                        <span style={{ color: "var(--text-muted)" }}>WhatsApp:</span>
                        <span style={{ color: "var(--text-secondary)" }}>{item.wa}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Test Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Test Email */}
          <div className="glass rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <Mail size={16} style={{ color: "#60a5fa" }} />
              <h3 className="font-display font-semibold" style={{ color: "var(--text-primary)" }}>
                Send Test Email
              </h3>
            </div>
            <div className="space-y-4">
              <FormField label="Send test to">
                <input
                  className="input"
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="your@email.com"
                />
              </FormField>
              <button
                onClick={handleTestEmail}
                disabled={sendingEmail || !status?.email.configured}
                className="btn btn-primary w-full justify-center gap-2"
                title={!status?.email.configured ? "Configure email in .env first" : ""}
              >
                {sendingEmail ? (
                  <>
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Send Test Email
                  </>
                )}
              </button>
              {!status?.email.configured && (
                <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>
                  Configure MAIL_* variables in .env to enable
                </p>
              )}
            </div>
          </div>

          {/* Test WhatsApp */}
          <div className="glass rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <MessageCircle size={16} style={{ color: "#4ade80" }} />
              <h3 className="font-display font-semibold" style={{ color: "var(--text-primary)" }}>
                Send Test WhatsApp
              </h3>
            </div>
            <div className="space-y-4">
              <FormField label="Send test to">
                <input
                  className="input"
                  type="tel"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </FormField>
              <p className="text-xs -mt-2" style={{ color: "var(--text-muted)" }}>
                ⚠️ The recipient must first send "join &lt;sandbox-code&gt;" to the Twilio number
              </p>
              <button
                onClick={handleTestWhatsApp}
                disabled={sendingWA || !status?.whatsapp.configured}
                className="btn w-full justify-center gap-2"
                style={status?.whatsapp.configured
                  ? { background: "rgba(34,197,94,0.15)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.3)" }
                  : { background: "var(--bg-elevated)", color: "var(--text-muted)", border: "1px solid var(--border)" }
                }
                title={!status?.whatsapp.configured ? "Configure Twilio in .env first" : ""}
              >
                {sendingWA ? (
                  <>
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Send Test WhatsApp
                  </>
                )}
              </button>
              {!status?.whatsapp.configured && (
                <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>
                  Configure TWILIO_* variables in .env to enable
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Gmail App Password Guide */}
        <div className="glass rounded-xl p-6 mt-6">
          <h3 className="font-display font-semibold mb-4 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
            <Mail size={16} style={{ color: "#60a5fa" }} />
            How to Get a Gmail App Password (for Email)
          </h3>
          <ol className="space-y-2">
            {[
              "Go to your Google Account → Security",
              'Enable 2-Step Verification (required)',
              'Search for "App Passwords" in the search bar',
              'Select app: "Mail", device: "Other" → name it "CoreInventory"',
              "Copy the 16-character password shown",
              "Paste it as MAIL_PASSWORD in your backend/.env file",
            ].map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5"
                  style={{ background: "var(--accent-dim)", color: "var(--accent)" }}>
                  {i + 1}
                </span>
                <span style={{ color: "var(--text-secondary)" }}>{step}</span>
              </li>
            ))}
          </ol>
          <a href="https://myaccount.google.com/apppasswords" target="_blank"
            className="inline-flex items-center gap-2 mt-4 btn btn-secondary text-sm">
            Open Google App Passwords →
          </a>
        </div>
      </div>
    </AppLayout>
  );
}
