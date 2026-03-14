"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, DataTable, Badge, Modal, FormField, EmptyState, Spinner, Pagination } from "@/components/ui";
import { deliveriesApi, productsApi, warehousesApi } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/utils";
import { ArrowUpFromLine, Plus, CheckCircle, Download, Eye, X, Package } from "lucide-react";
import toast from "react-hot-toast";

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [viewDelivery, setViewDelivery] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);

  const [form, setForm] = useState({
    customer_name: "", customer_email: "", customer_phone: "",
    warehouse_id: "", notes: "", scheduled_date: "",
    lines: [{ product_id: "", requested_qty: "" }]
  });

  async function load() {
    setLoading(true);
    try {
      const { data } = await deliveriesApi.list({ status: filterStatus || undefined, page, limit: 20 });
      setDeliveries(data.items); setTotal(data.total);
    } catch { toast.error("Failed to load"); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    Promise.all([productsApi.list({ limit: 200 }), warehousesApi.list()]).then(([p, w]) => {
      setProducts(p.data.items || []); setWarehouses(w.data || []);
    });
  }, []);
  useEffect(() => { load(); }, [filterStatus, page]);

  async function loadDetail(id: number) {
    const { data } = await deliveriesApi.get(id);
    setViewDelivery(data);
  }

  function addLine() { setForm(f => ({ ...f, lines: [...f.lines, { product_id: "", requested_qty: "" }] })); }
  function removeLine(i: number) { setForm(f => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) })); }
  function setLine(i: number, k: string, v: string) {
    setForm(f => { const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: v }; return { ...f, lines }; });
  }

  async function handleCreate() {
    if (!form.warehouse_id) return toast.error("Select a warehouse");
    if (form.lines.some(l => !l.product_id || !l.requested_qty)) return toast.error("Fill all line items");
    setSaving(true);
    try {
      await deliveriesApi.create({
        customer_name: form.customer_name, customer_email: form.customer_email,
        customer_phone: form.customer_phone, warehouse_id: parseInt(form.warehouse_id),
        notes: form.notes, scheduled_date: form.scheduled_date || null,
        lines: form.lines.map(l => ({ product_id: parseInt(l.product_id), requested_qty: parseFloat(l.requested_qty) }))
      });
      toast.success("Delivery order created");
      setShowCreate(false);
      load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setSaving(false); }
  }

  async function handleValidate(delivery: any) {
    setValidating(true);
    try {
      await deliveriesApi.validate(delivery.id);
      toast.success(`📦 ${delivery.reference} shipped! Stock reduced.`);
      setViewDelivery(null);
      load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Validation failed"); }
    finally { setValidating(false); }
  }

  function downloadInvoice(id: number) {
    const token = localStorage.getItem("ci_token");
    window.open(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/invoices/delivery/${id}`, "_blank");
  }

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Deliveries" subtitle="Outgoing stock to customers" icon={ArrowUpFromLine}
          actions={
            <button onClick={() => setShowCreate(true)} className="btn btn-primary gap-2">
              <Plus size={16} /> New Delivery
            </button>
          }
        />

        {/* Status filters */}
        <div className="flex gap-3 mb-6 flex-wrap">
          {["", "draft", "ready", "done", "cancelled"].map(s => (
            <button key={s} onClick={() => { setFilterStatus(s); setPage(1); }}
              className={`btn text-sm ${filterStatus === s ? "btn-primary" : "btn-secondary"}`}>
              {s === "" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {loading ? <Spinner /> : (
          <>
            <DataTable>
              <thead>
                <tr>
                  <th>Reference</th><th>Customer</th><th>Items</th>
                  <th>Scheduled</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.length === 0 && (
                  <tr><td colSpan={6}><EmptyState title="No deliveries yet" subtitle="Create a delivery order to ship stock" /></td></tr>
                )}
                {deliveries.map((d: any) => (
                  <tr key={d.id}>
                    <td><code style={{ color: "var(--accent)" }} className="text-sm font-mono">{d.reference}</code></td>
                    <td>
                      <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{d.customer_name || "—"}</p>
                    </td>
                    <td>
                      <span className="flex items-center gap-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                        <Package size={13} /> {d.line_count} items
                      </span>
                    </td>
                    <td style={{ color: "var(--text-muted)" }}>{formatDate(d.scheduled_date)}</td>
                    <td><Badge status={d.status} /></td>
                    <td>
                      <div className="flex gap-2">
                        <button onClick={() => loadDetail(d.id)} className="btn btn-secondary py-1.5 px-3 text-xs gap-1">
                          <Eye size={13} /> View
                        </button>
                        {d.status === "done" && (
                          <button onClick={() => downloadInvoice(d.id)} className="btn btn-secondary py-1.5 px-3 text-xs gap-1">
                            <Download size={13} /> Invoice
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination page={page} total={total} limit={20} onChange={setPage} />
          </>
        )}

        {/* Create Modal */}
        <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Delivery Order" size="xl">
          <div className="grid grid-cols-2 gap-4 mb-5">
            <FormField label="Customer Name">
              <input className="input" value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} placeholder="Customer / Company" />
            </FormField>
            <FormField label="Customer Email">
              <input className="input" type="email" value={form.customer_email} onChange={e => setForm(f => ({ ...f, customer_email: e.target.value }))} placeholder="For invoice delivery" />
            </FormField>
            <FormField label="Customer Phone">
              <input className="input" value={form.customer_phone} onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} />
            </FormField>
            <FormField label="Warehouse" required>
              <select className="input" value={form.warehouse_id} onChange={e => setForm(f => ({ ...f, warehouse_id: e.target.value }))}>
                <option value="">Select warehouse</option>
                {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Scheduled Date">
              <input className="input" type="datetime-local" value={form.scheduled_date}
                onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
            </FormField>
            <FormField label="Notes">
              <input className="input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </FormField>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Items to Deliver</p>
              <button onClick={addLine} className="btn btn-secondary py-1 px-3 text-xs gap-1"><Plus size={12} /> Add Line</button>
            </div>
            <div className="space-y-2">
              {form.lines.map((line, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-8">
                    <select className="input" value={line.product_id} onChange={e => setLine(i, "product_id", e.target.value)}>
                      <option value="">Select product</option>
                      {products.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({p.sku}) — Stock: {p.current_stock}</option>)}
                    </select>
                  </div>
                  <div className="col-span-3">
                    <input className="input" type="number" placeholder="Quantity"
                      value={line.requested_qty} onChange={e => setLine(i, "requested_qty", e.target.value)} />
                  </div>
                  <div className="col-span-1">
                    {form.lines.length > 1 && (
                      <button onClick={() => removeLine(i)} className="btn btn-danger py-2 px-2"><X size={14} /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
              {saving ? "Creating..." : "Create Delivery"}
            </button>
          </div>
        </Modal>

        {/* View Modal */}
        {viewDelivery && (
          <Modal open={!!viewDelivery} onClose={() => setViewDelivery(null)} title={`Delivery: ${viewDelivery.reference}`} size="lg">
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Status", value: <Badge status={viewDelivery.status} /> },
                  { label: "Customer", value: viewDelivery.customer_name || "—" },
                  { label: "Created", value: formatDateTime(viewDelivery.created_at) },
                ].map(f => (
                  <div key={f.label} className="glass-elevated rounded-lg p-3">
                    <p className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>{f.label}</p>
                    <div style={{ color: "var(--text-primary)" }}>{f.value}</div>
                  </div>
                ))}
              </div>
              <table className="data-table w-full">
                <thead><tr><th>Product</th><th>SKU</th><th>Requested</th><th>Delivered</th></tr></thead>
                <tbody>
                  {viewDelivery.lines?.map((l: any) => (
                    <tr key={l.id}>
                      <td style={{ color: "var(--text-primary)" }}>{l.product_name}</td>
                      <td><code style={{ color: "var(--accent)" }} className="text-xs">{l.sku}</code></td>
                      <td style={{ color: "var(--text-secondary)" }}>{l.requested_qty}</td>
                      <td><span className={l.delivered_qty ? "text-green-400" : "text-amber-400"}>{l.delivered_qty || "Pending"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex gap-3 justify-end pt-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                {viewDelivery.status === "done" && (
                  <button onClick={() => downloadInvoice(viewDelivery.id)} className="btn btn-secondary gap-2">
                    <Download size={15} /> Download Invoice
                  </button>
                )}
                {viewDelivery.status !== "done" && viewDelivery.status !== "cancelled" && (
                  <button onClick={() => handleValidate(viewDelivery)} disabled={validating} className="btn btn-success gap-2">
                    <CheckCircle size={15} /> {validating ? "Processing..." : "Pick → Pack → Validate"}
                  </button>
                )}
              </div>
            </div>
          </Modal>
        )}
      </div>
    </AppLayout>
  );
}
