"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, Modal, FormField, DataTable, EmptyState, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { User, Lock, Shield, Users, Plus, Eye, EyeOff, Activity } from "lucide-react";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { user, setAuth } = useAuthStore();
  const [tab, setTab] = useState<"profile" | "password" | "users" | "audit">("profile");
  const [profileForm, setProfileForm] = useState({ full_name: "", phone: "" });
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showNewUser, setShowNewUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ full_name: "", email: "", password: "", phone: "", role: "staff" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setProfileForm({ full_name: user.name, phone: "" });
    api.get("/api/profile").then(({ data }) => {
      setProfileForm({ full_name: data.full_name, phone: data.phone || "" });
    });
  }, []);

  async function loadUsers() {
    setLoading(true);
    try { const { data } = await api.get("/api/users"); setUsers(data); }
    catch { } finally { setLoading(false); }
  }

  async function loadAudit() {
    setLoading(true);
    try { const { data } = await api.get("/api/profile/audit-log"); setAuditLogs(data); }
    catch { } finally { setLoading(false); }
  }

  useEffect(() => {
    if (tab === "users") loadUsers();
    if (tab === "audit") loadAudit();
  }, [tab]);

  async function saveProfile() {
    setSaving(true);
    try {
      await api.put("/api/profile", profileForm);
      const token = localStorage.getItem("ci_token")!;
      setAuth({ ...user!, name: profileForm.full_name }, token);
      toast.success("Profile updated");
    } catch { toast.error("Failed to update"); }
    finally { setSaving(false); }
  }

  async function changePassword() {
    if (pwForm.new_password !== pwForm.confirm) return toast.error("Passwords don't match");
    if (pwForm.new_password.length < 6) return toast.error("Password too short");
    setSaving(true);
    try {
      await api.post("/api/profile/change-password", {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      toast.success("Password changed successfully");
      setPwForm({ current_password: "", new_password: "", confirm: "" });
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setSaving(false); }
  }

  async function createUser() {
    try {
      await api.post("/api/users", newUserForm);
      toast.success("User created");
      setShowNewUser(false);
      setNewUserForm({ full_name: "", email: "", password: "", phone: "", role: "staff" });
      loadUsers();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  async function removeUser(userId: number, name: string) {
    if (!confirm(`Deactivate ${name}?`)) return;
    try {
      await api.delete(`/api/users/${userId}`);
      toast.success("User deactivated");
      loadUsers();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  const actionColors: Record<string, string> = {
    VALIDATE_RECEIPT: "#4ade80", VALIDATE_DELIVERY: "#4ade80",
    CREATE_RECEIPT: "#60a5fa", CREATE_DELIVERY: "#60a5fa",
    LOGIN: "#fbbf24", LOGOUT: "#94a3b8",
  };

  const tabs = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "password", label: "Password", icon: Lock },
    ...(user?.role === "admin" ? [
      { id: "users", label: "Team", icon: Users },
      { id: "audit", label: "Audit Log", icon: Activity },
    ] : []),
  ];

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Profile & Settings" subtitle="Manage your account and team" icon={User} />

        {/* Avatar Header */}
        <div className="glass rounded-2xl p-6 mb-6 flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-bold font-display flex-shrink-0"
            style={{ background: "var(--accent-dim)", color: "var(--accent)", border: "2px solid var(--accent)" }}>
            {user?.name?.charAt(0).toUpperCase() || "U"}
          </div>
          <div>
            <h2 className="text-2xl font-display font-bold" style={{ color: "var(--text-primary)" }}>{user?.name}</h2>
            <p style={{ color: "var(--text-secondary)" }}>{user?.email}</p>
            <span className={`badge mt-2 ${user?.role === "admin" ? "badge-ready" : user?.role === "manager" ? "badge-waiting" : "badge-done"}`}>
              <Shield size={11} /> {user?.role?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit" style={{ background: "var(--bg-elevated)" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all"
              style={tab === t.id
                ? { background: "var(--accent)", color: "#0f172a" }
                : { color: "var(--text-secondary)" }}>
              <t.icon size={15} /> {t.label}
            </button>
          ))}
        </div>

        {/* Profile Tab */}
        {tab === "profile" && (
          <div className="glass rounded-xl p-6 max-w-lg">
            <h3 className="font-display font-semibold mb-5" style={{ color: "var(--text-primary)" }}>Personal Information</h3>
            <div className="space-y-4">
              <FormField label="Full Name">
                <input className="input" value={profileForm.full_name}
                  onChange={e => setProfileForm(f => ({ ...f, full_name: e.target.value }))} />
              </FormField>
              <FormField label="Email">
                <input className="input opacity-60" value={user?.email || ""} readOnly
                  title="Email cannot be changed" />
              </FormField>
              <FormField label="Phone (for WhatsApp alerts)">
                <input className="input" value={profileForm.phone}
                  placeholder="+91 98765 43210"
                  onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))} />
              </FormField>
              <FormField label="Role">
                <input className="input opacity-60 capitalize" value={user?.role || ""} readOnly />
              </FormField>
            </div>
            <div className="pt-5 mt-5 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        )}

        {/* Password Tab */}
        {tab === "password" && (
          <div className="glass rounded-xl p-6 max-w-lg">
            <h3 className="font-display font-semibold mb-5" style={{ color: "var(--text-primary)" }}>Change Password</h3>
            <div className="space-y-4">
              <FormField label="Current Password">
                <div className="relative">
                  <input className="input pr-10" type={showPw ? "text" : "password"}
                    value={pwForm.current_password}
                    onChange={e => setPwForm(f => ({ ...f, current_password: e.target.value }))} />
                  <button onClick={() => setShowPw(!showPw)} type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-70">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </FormField>
              <FormField label="New Password">
                <input className="input" type="password" value={pwForm.new_password}
                  onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))}
                  placeholder="Minimum 6 characters" />
              </FormField>
              <FormField label="Confirm New Password">
                <input className="input" type="password" value={pwForm.confirm}
                  onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} />
                {pwForm.confirm && pwForm.new_password !== pwForm.confirm && (
                  <p className="text-xs mt-1" style={{ color: "#f87171" }}>Passwords don't match</p>
                )}
              </FormField>
            </div>
            <div className="pt-5 mt-5 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <button className="btn btn-primary" onClick={changePassword} disabled={saving}>
                {saving ? "Updating..." : "Update Password"}
              </button>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === "users" && (
          <>
            <div className="flex justify-end mb-4">
              <button onClick={() => setShowNewUser(true)} className="btn btn-primary gap-2">
                <Plus size={16} /> Add Team Member
              </button>
            </div>
            {loading ? <Spinner /> : (
              <DataTable>
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {users.length === 0 && (
                    <tr><td colSpan={6}><EmptyState title="No team members" /></td></tr>
                  )}
                  {users.map((u: any) => (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
                            style={{ background: "var(--accent-dim)", color: "var(--accent)" }}>
                            {u.full_name?.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ color: "var(--text-primary)" }}>{u.full_name}</span>
                        </div>
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>{u.email}</td>
                      <td style={{ color: "var(--text-muted)" }}>{u.phone || "—"}</td>
                      <td>
                        <span className={`badge capitalize ${u.role === "admin" ? "badge-ready" : u.role === "manager" ? "badge-waiting" : "badge-done"}`}>
                          {u.role}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-muted)" }} className="text-xs">{formatDateTime(u.created_at)}</td>
                      <td>
                        {u.id !== user?.id && (
                          <button onClick={() => removeUser(u.id, u.full_name)}
                            className="btn btn-danger py-1.5 px-3 text-xs">Remove</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}

            <Modal open={showNewUser} onClose={() => setShowNewUser(false)} title="Add Team Member" size="md">
              <div className="space-y-4">
                <FormField label="Full Name" required>
                  <input className="input" value={newUserForm.full_name}
                    onChange={e => setNewUserForm(f => ({ ...f, full_name: e.target.value }))} />
                </FormField>
                <FormField label="Email" required>
                  <input className="input" type="email" value={newUserForm.email}
                    onChange={e => setNewUserForm(f => ({ ...f, email: e.target.value }))} />
                </FormField>
                <FormField label="Phone">
                  <input className="input" value={newUserForm.phone}
                    onChange={e => setNewUserForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="+91 for WhatsApp alerts" />
                </FormField>
                <FormField label="Temporary Password" required>
                  <input className="input" type="password" value={newUserForm.password}
                    onChange={e => setNewUserForm(f => ({ ...f, password: e.target.value }))} />
                </FormField>
                <FormField label="Role">
                  <select className="input" value={newUserForm.role}
                    onChange={e => setNewUserForm(f => ({ ...f, role: e.target.value }))}>
                    <option value="staff">Warehouse Staff</option>
                    <option value="manager">Inventory Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </FormField>
              </div>
              <div className="flex gap-3 justify-end mt-5 pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                <button className="btn btn-secondary" onClick={() => setShowNewUser(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={createUser}>Create Account</button>
              </div>
            </Modal>
          </>
        )}

        {/* Audit Log Tab */}
        {tab === "audit" && (
          <>
            {loading ? <Spinner /> : (
              <div className="glass rounded-xl">
                {auditLogs.length === 0 && <EmptyState title="No audit logs yet" />}
                <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {auditLogs.map((log: any) => (
                    <div key={log.id} className="flex items-start gap-4 p-4 hover:bg-[var(--bg-elevated)] transition-colors">
                      <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0"
                        style={{ background: actionColors[log.action] || "var(--text-muted)" }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{log.user_name}</span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded"
                            style={{ background: "var(--bg-elevated)", color: actionColors[log.action] || "var(--text-muted)" }}>
                            {log.action}
                          </span>
                          {log.details?.reference && (
                            <code className="text-xs" style={{ color: "var(--accent)" }}>{log.details.reference}</code>
                          )}
                        </div>
                        <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                          {log.entity_type} #{log.entity_id} • {formatDateTime(log.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
