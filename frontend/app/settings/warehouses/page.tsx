"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, DataTable, Modal, FormField, EmptyState, Spinner } from "@/components/ui";
import { warehousesApi, suppliersApi } from "@/lib/api";
import { Boxes, Plus, Truck } from "lucide-react";
import toast from "react-hot-toast";

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"warehouses" | "suppliers">("warehouses");
  const [showWHModal, setShowWHModal] = useState(false);
  const [showSupModal, setShowSupModal] = useState(false);
  const [whForm, setWhForm] = useState({ name: "", code: "", address: "" });
  const [supForm, setSupForm] = useState({ name: "", contact_person: "", email: "", phone: "", address: "", lead_time_days: "1" });

  async function load() {
    setLoading(true);
    try {
      const [w, s] = await Promise.all([warehousesApi.list(), suppliersApi.list()]);
      setWarehouses(w.data || []); setSuppliers(s.data || []);
    } catch { toast.error("Failed to load settings"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function createWarehouse() {
    if (!whForm.name || !whForm.code) return toast.error("Name and code required");
    try {
      await warehousesApi.create(whForm);
      toast.success("Warehouse created");
      setShowWHModal(false);
      setWhForm({ name: "", code: "", address: "" });
      load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  async function createSupplier() {
    if (!supForm.name) return toast.error("Supplier name required");
    try {
      await suppliersApi.create({ ...supForm, lead_time_days: parseInt(supForm.lead_time_days) });
      toast.success("Supplier added");
      setShowSupModal(false);
      setSupForm({ name: "", contact_person: "", email: "", phone: "", address: "", lead_time_days: "1" });
      load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Settings" subtitle="Manage warehouses and suppliers" icon={Boxes} />

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit" style={{ background: "var(--bg-elevated)" }}>
          {[{ id: "warehouses", label: "Warehouses", Icon: Boxes }, { id: "suppliers", label: "Suppliers", Icon: Truck }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all`}
              style={tab === t.id ? { background: "var(--accent)", color: "#0f172a" } : { color: "var(--text-secondary)" }}>
              <t.Icon size={15} /> {t.label}
            </button>
          ))}
        </div>

        {loading ? <Spinner /> : (
          <>
            {tab === "warehouses" && (
              <>
                <div className="flex justify-end mb-4">
                  <button onClick={() => setShowWHModal(true)} className="btn btn-primary gap-2">
                    <Plus size={16} /> Add Warehouse
                  </button>
                </div>
                <DataTable>
                  <thead><tr><th>Name</th><th>Code</th><th>Address</th><th>Status</th></tr></thead>
                  <tbody>
                    {warehouses.length === 0 && <tr><td colSpan={4}><EmptyState title="No warehouses" subtitle="Add your first warehouse" /></td></tr>}
                    {warehouses.map((w: any) => (
                      <tr key={w.id}>
                        <td className="font-medium" style={{ color: "var(--text-primary)" }}>{w.name}</td>
                        <td><code style={{ color: "var(--accent)" }} className="text-xs">{w.code}</code></td>
                        <td style={{ color: "var(--text-secondary)" }}>{w.address || "—"}</td>
                        <td>
                          <span className={`badge ${w.is_active ? "badge-done" : "badge-cancelled"}`}>
                            {w.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </>
            )}

            {tab === "suppliers" && (
              <>
                <div className="flex justify-end mb-4">
                  <button onClick={() => setShowSupModal(true)} className="btn btn-primary gap-2">
                    <Plus size={16} /> Add Supplier
                  </button>
                </div>
                <DataTable>
                  <thead><tr><th>Name</th><th>Contact</th><th>Email</th><th>Phone</th><th>Lead Time</th></tr></thead>
                  <tbody>
                    {suppliers.length === 0 && <tr><td colSpan={5}><EmptyState title="No suppliers" subtitle="Add your first supplier" /></td></tr>}
                    {suppliers.map((s: any) => (
                      <tr key={s.id}>
                        <td className="font-medium" style={{ color: "var(--text-primary)" }}>{s.name}</td>
                        <td style={{ color: "var(--text-secondary)" }}>{s.contact_person || "—"}</td>
                        <td style={{ color: "var(--text-secondary)" }}>{s.email || "—"}</td>
                        <td style={{ color: "var(--text-secondary)" }}>{s.phone || "—"}</td>
                        <td>
                          <span className="badge badge-waiting">{s.lead_time_days}d</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </>
            )}
          </>
        )}

        {/* Warehouse Modal */}
        <Modal open={showWHModal} onClose={() => setShowWHModal(false)} title="New Warehouse" size="sm">
          <div className="space-y-3">
            <FormField label="Warehouse Name" required>
              <input className="input" value={whForm.name} onChange={e => setWhForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Main Warehouse" />
            </FormField>
            <FormField label="Code" required>
              <input className="input font-mono" value={whForm.code} onChange={e => setWhForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="e.g. WH01" />
            </FormField>
            <FormField label="Address">
              <textarea className="input resize-none" rows={2} value={whForm.address} onChange={e => setWhForm(f => ({ ...f, address: e.target.value }))} />
            </FormField>
          </div>
          <div className="flex gap-3 justify-end mt-5 pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <button className="btn btn-secondary" onClick={() => setShowWHModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createWarehouse}>Create</button>
          </div>
        </Modal>

        {/* Supplier Modal */}
        <Modal open={showSupModal} onClose={() => setShowSupModal(false)} title="New Supplier" size="md">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <FormField label="Supplier Name" required>
                <input className="input" value={supForm.name} onChange={e => setSupForm(f => ({ ...f, name: e.target.value }))} />
              </FormField>
            </div>
            <FormField label="Contact Person">
              <input className="input" value={supForm.contact_person} onChange={e => setSupForm(f => ({ ...f, contact_person: e.target.value }))} />
            </FormField>
            <FormField label="Email">
              <input className="input" type="email" value={supForm.email} onChange={e => setSupForm(f => ({ ...f, email: e.target.value }))} />
            </FormField>
            <FormField label="Phone">
              <input className="input" value={supForm.phone} onChange={e => setSupForm(f => ({ ...f, phone: e.target.value }))} />
            </FormField>
            <FormField label="Lead Time (days)">
              <input className="input" type="number" value={supForm.lead_time_days} onChange={e => setSupForm(f => ({ ...f, lead_time_days: e.target.value }))} />
            </FormField>
          </div>
          <div className="flex gap-3 justify-end mt-5 pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <button className="btn btn-secondary" onClick={() => setShowSupModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createSupplier}>Add Supplier</button>
          </div>
        </Modal>
      </div>
    </AppLayout>
  );
}
