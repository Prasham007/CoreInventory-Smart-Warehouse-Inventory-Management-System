"use client";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, DataTable, Badge, Modal, FormField, EmptyState, Spinner, Pagination } from "@/components/ui";
import { adjustmentsApi, productsApi, warehousesApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { SlidersHorizontal, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export default function AdjustmentsPage() {
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [form, setForm] = useState({
    warehouse_id: "", reason: "",
    lines: [{ product_id: "", counted_qty: "" }]
  });

  async function load() {
    setLoading(true);
    try {
      const { data } = await adjustmentsApi.list({ page, limit: 20 });
      setAdjustments(data.items); setTotal(data.total);
    } catch { toast.error("Failed to load"); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    Promise.all([productsApi.list({ limit: 200 }), warehousesApi.list()]).then(([p, w]) => {
      setProducts(p.data.items || []); setWarehouses(w.data || []);
    });
  }, []);
  useEffect(() => { load(); }, [page]);

  function addLine() {
    setForm(f => ({ ...f, lines: [...f.lines, { product_id: "", counted_qty: "" }] }));
  }
  function setLine(i: number, k: string, v: string) {
    setForm(f => { const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: v }; return { ...f, lines }; });
  }

  async function handleCreate() {
    if (!form.warehouse_id) return toast.error("Select a warehouse");
    if (form.lines.some(l => !l.product_id || l.counted_qty === "")) return toast.error("Fill all line items");
    try {
      const { data } = await adjustmentsApi.create({
        warehouse_id: parseInt(form.warehouse_id),
        reason: form.reason,
        lines: form.lines.map(l => ({
          product_id: parseInt(l.product_id),
          counted_qty: parseFloat(l.counted_qty),
        }))
      });
      await adjustmentsApi.validate(data.id);
      toast.success("⚡ Stock adjustment validated and applied");
      setShowCreate(false);
      setForm({ warehouse_id: "", reason: "", lines: [{ product_id: "", counted_qty: "" }] });
      load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader
          title="Stock Adjustments"
          subtitle="Fix discrepancies between recorded and physical count"
          icon={SlidersHorizontal}
          actions={
            <button onClick={() => setShowCreate(true)} className="btn btn-primary gap-2">
              <Plus size={16} /> New Adjustment
            </button>
          }
        />

        {/* Info banner */}
        <div className="rounded-xl p-4 mb-6 flex items-start gap-3"
          style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}>
          <span className="text-lg">💡</span>
          <div>
            <p className="text-sm font-medium" style={{ color: "var(--accent)" }}>How adjustments work</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
              Enter the <strong>actual counted quantity</strong> from your physical count. The system will automatically
              calculate the difference and update stock. Every adjustment is logged in the ledger.
            </p>
          </div>
        </div>

        {loading ? <Spinner /> : (
          <>
            <DataTable>
              <thead>
                <tr><th>Reference</th><th>Warehouse</th><th>Reason</th><th>Created</th><th>Status</th></tr>
              </thead>
              <tbody>
                {adjustments.length === 0 && (
                  <tr><td colSpan={5}>
                    <EmptyState title="No adjustments yet"
                      subtitle="Perform a physical count to correct stock discrepancies" />
                  </td></tr>
                )}
                {adjustments.map((a: any) => (
                  <tr key={a.id}>
                    <td><code style={{ color: "var(--accent)" }} className="font-mono text-sm">{a.reference}</code></td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {warehouses.find(w => w.id === a.warehouse_id)?.name || `WH-${a.warehouse_id}`}
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>{a.reason || "—"}</td>
                    <td style={{ color: "var(--text-muted)" }} className="text-xs">{formatDateTime(a.created_at)}</td>
                    <td><Badge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination page={page} total={total} limit={20} onChange={setPage} />
          </>
        )}

        <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Stock Adjustment" size="xl">
          <div className="grid grid-cols-2 gap-4 mb-5">
            <FormField label="Warehouse" required>
              <select className="input" value={form.warehouse_id}
                onChange={e => setForm(f => ({ ...f, warehouse_id: e.target.value }))}>
                <option value="">Select warehouse</option>
                {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Reason">
              <input className="input" value={form.reason}
                onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
                placeholder="e.g. Physical count, Damage, Theft, Expiry" />
            </FormField>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                Counted Quantities
              </p>
              <button onClick={addLine} className="btn btn-secondary py-1 px-3 text-xs gap-1">
                <Plus size={12} /> Add Product
              </button>
            </div>
            <div className="space-y-2">
              {form.lines.map((line, i) => (
                <div key={i} className="grid grid-cols-2 gap-3">
                  <select className="input" value={line.product_id}
                    onChange={e => setLine(i, "product_id", e.target.value)}>
                    <option value="">Select product</option>
                    {products.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — Current: {p.current_stock} {p.unit_of_measure}
                      </option>
                    ))}
                  </select>
                  <input className="input" type="number" min="0"
                    placeholder="Actual counted quantity"
                    value={line.counted_qty}
                    onChange={e => setLine(i, "counted_qty", e.target.value)} />
                </div>
              ))}
            </div>
            <p className="text-xs mt-3" style={{ color: "var(--text-muted)" }}>
              ⚠️ This will immediately update stock levels and cannot be undone.
            </p>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Apply Adjustment</button>
          </div>
        </Modal>
      </div>
    </AppLayout>
  );
}
