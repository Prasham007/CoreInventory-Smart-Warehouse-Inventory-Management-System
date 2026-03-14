"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, DataTable, Badge, Modal, FormField, EmptyState, Spinner, Pagination } from "@/components/ui";
import { transfersApi, adjustmentsApi, productsApi, warehousesApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { ArrowLeftRight, Plus, CheckCircle, X, SlidersHorizontal } from "lucide-react";
import toast from "react-hot-toast";

export function TransfersPage() {
  const [transfers, setTransfers] = useState<any[]>([]);
  const [total, setTotal] = useState(0); const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [form, setForm] = useState({ from_warehouse_id: "", to_warehouse_id: "", notes: "", scheduled_date: "", lines: [{ product_id: "", quantity: "" }] });

  async function load() {
    setLoading(true);
    try { const { data } = await transfersApi.list({ page, limit: 20 }); setTransfers(data.items); setTotal(data.total); }
    catch { toast.error("Failed"); } finally { setLoading(false); }
  }
  useEffect(() => { Promise.all([productsApi.list({ limit: 200 }), warehousesApi.list()]).then(([p, w]) => { setProducts(p.data.items || []); setWarehouses(w.data || []); }); }, []);
  useEffect(() => { load(); }, [page]);

  function addLine() { setForm(f => ({ ...f, lines: [...f.lines, { product_id: "", quantity: "" }] })); }
  function removeLine(i: number) { setForm(f => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) })); }
  function setLine(i: number, k: string, v: string) { setForm(f => { const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: v }; return { ...f, lines }; }); }

  async function handleCreate() {
    if (!form.from_warehouse_id || !form.to_warehouse_id) return toast.error("Select both warehouses");
    if (form.from_warehouse_id === form.to_warehouse_id) return toast.error("Source and destination must differ");
    try {
      await transfersApi.create({ ...form, from_warehouse_id: parseInt(form.from_warehouse_id), to_warehouse_id: parseInt(form.to_warehouse_id), lines: form.lines.map(l => ({ product_id: parseInt(l.product_id), quantity: parseFloat(l.quantity) })) });
      toast.success("Transfer created"); setShowCreate(false); load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  async function handleValidate(id: number, ref: string) {
    try { await transfersApi.validate(id); toast.success(`⇄ ${ref} completed. Stock moved.`); load(); }
    catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Internal Transfers" subtitle="Move stock between warehouses and locations" icon={ArrowLeftRight}
          actions={<button onClick={() => setShowCreate(true)} className="btn btn-primary gap-2"><Plus size={16} /> New Transfer</button>} />
        {loading ? <Spinner /> : (
          <>
            <DataTable>
              <thead><tr><th>Reference</th><th>From</th><th>To</th><th>Created</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {transfers.length === 0 && <tr><td colSpan={6}><EmptyState title="No transfers" subtitle="Move stock between warehouses" /></td></tr>}
                {transfers.map((t: any) => (
                  <tr key={t.id}>
                    <td><code style={{ color: "var(--accent)" }} className="font-mono text-sm">{t.reference}</code></td>
                    <td style={{ color: "var(--text-secondary)" }}>WH-{t.from_warehouse_id}</td>
                    <td style={{ color: "var(--text-secondary)" }}>WH-{t.to_warehouse_id}</td>
                    <td style={{ color: "var(--text-muted)" }}>{formatDateTime(t.created_at)}</td>
                    <td><Badge status={t.status} /></td>
                    <td>{t.status !== "done" && t.status !== "cancelled" && (
                      <button onClick={() => handleValidate(t.id, t.reference)} className="btn btn-success py-1.5 px-3 text-xs gap-1">
                        <CheckCircle size={13} /> Validate
                      </button>
                    )}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination page={page} total={total} limit={20} onChange={setPage} />
          </>
        )}
        <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Internal Transfer" size="xl">
          <div className="grid grid-cols-2 gap-4 mb-5">
            <FormField label="From Warehouse" required>
              <select className="input" value={form.from_warehouse_id} onChange={e => setForm(f => ({ ...f, from_warehouse_id: e.target.value }))}>
                <option value="">Select source</option>
                {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="To Warehouse" required>
              <select className="input" value={form.to_warehouse_id} onChange={e => setForm(f => ({ ...f, to_warehouse_id: e.target.value }))}>
                <option value="">Select destination</option>
                {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Scheduled Date">
              <input className="input" type="datetime-local" value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
            </FormField>
            <FormField label="Notes">
              <input className="input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </FormField>
          </div>
          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Products to Move</p>
              <button onClick={addLine} className="btn btn-secondary py-1 px-3 text-xs gap-1"><Plus size={12} /> Add</button>
            </div>
            {form.lines.map((line, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center mb-2">
                <div className="col-span-8"><select className="input" value={line.product_id} onChange={e => setLine(i, "product_id", e.target.value)}><option value="">Select product</option>{products.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select></div>
                <div className="col-span-3"><input className="input" type="number" placeholder="Qty" value={line.quantity} onChange={e => setLine(i, "quantity", e.target.value)} /></div>
                <div className="col-span-1">{form.lines.length > 1 && <button onClick={() => removeLine(i)} className="btn btn-danger py-2 px-2"><X size={14} /></button>}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-3 justify-end pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Create Transfer</button>
          </div>
        </Modal>
      </div>
    </AppLayout>
  );
}

export function AdjustmentsPage() {
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [total, setTotal] = useState(0); const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [form, setForm] = useState({ warehouse_id: "", reason: "", lines: [{ product_id: "", counted_qty: "" }] });

  async function load() {
    setLoading(true);
    try { const { data } = await adjustmentsApi.list({ page, limit: 20 }); setAdjustments(data.items); setTotal(data.total); }
    catch { toast.error("Failed"); } finally { setLoading(false); }
  }
  useEffect(() => { Promise.all([productsApi.list({ limit: 200 }), warehousesApi.list()]).then(([p, w]) => { setProducts(p.data.items || []); setWarehouses(w.data || []); }); }, []);
  useEffect(() => { load(); }, [page]);

  function addLine() { setForm(f => ({ ...f, lines: [...f.lines, { product_id: "", counted_qty: "" }] })); }
  function setLine(i: number, k: string, v: string) { setForm(f => { const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: v }; return { ...f, lines }; }); }

  async function handleCreate() {
    if (!form.warehouse_id) return toast.error("Select a warehouse");
    try {
      const { data } = await adjustmentsApi.create({ warehouse_id: parseInt(form.warehouse_id), reason: form.reason, lines: form.lines.map(l => ({ product_id: parseInt(l.product_id), counted_qty: parseFloat(l.counted_qty) })) });
      await adjustmentsApi.validate(data.id);
      toast.success("Stock adjustment applied and validated");
      setShowCreate(false); load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Stock Adjustments" subtitle="Fix discrepancies between recorded and physical count" icon={SlidersHorizontal}
          actions={<button onClick={() => setShowCreate(true)} className="btn btn-primary gap-2"><Plus size={16} /> New Adjustment</button>} />
        {loading ? <Spinner /> : (
          <>
            <DataTable>
              <thead><tr><th>Reference</th><th>Reason</th><th>Created</th><th>Status</th></tr></thead>
              <tbody>
                {adjustments.length === 0 && <tr><td colSpan={4}><EmptyState title="No adjustments" subtitle="Perform a physical count to correct stock levels" /></td></tr>}
                {adjustments.map((a: any) => (
                  <tr key={a.id}>
                    <td><code style={{ color: "var(--accent)" }} className="font-mono text-sm">{a.reference}</code></td>
                    <td style={{ color: "var(--text-secondary)" }}>{a.reason || "—"}</td>
                    <td style={{ color: "var(--text-muted)" }}>{formatDateTime(a.created_at)}</td>
                    <td><Badge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination page={page} total={total} limit={20} onChange={setPage} />
          </>
        )}
        <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Stock Adjustment" size="xl">
          <div className="grid grid-cols-2 gap-4 mb-5">
            <FormField label="Warehouse" required>
              <select className="input" value={form.warehouse_id} onChange={e => setForm(f => ({ ...f, warehouse_id: e.target.value }))}>
                <option value="">Select warehouse</option>
                {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Reason">
              <input className="input" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="e.g. Physical count, Damage, Theft" />
            </FormField>
          </div>
          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Counted Quantities</p>
              <button onClick={addLine} className="btn btn-secondary py-1 px-3 text-xs gap-1"><Plus size={12} /> Add</button>
            </div>
            {form.lines.map((line, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 mb-2">
                <select className="input" value={line.product_id} onChange={e => setLine(i, "product_id", e.target.value)}>
                  <option value="">Select product</option>
                  {products.map((p: any) => <option key={p.id} value={p.id}>{p.name} — Current: {p.current_stock} {p.unit_of_measure}</option>)}
                </select>
                <input className="input" type="number" placeholder="Actual counted quantity" value={line.counted_qty} onChange={e => setLine(i, "counted_qty", e.target.value)} />
              </div>
            ))}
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
