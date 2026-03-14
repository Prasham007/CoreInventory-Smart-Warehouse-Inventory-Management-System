"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, DataTable, Badge, Modal, FormField, EmptyState, Spinner, Pagination } from "@/components/ui";
import { receiptsApi, productsApi, warehousesApi, suppliersApi } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/utils";
import { ArrowDownToLine, Plus, CheckCircle, Download, Eye, X } from "lucide-react";
import toast from "react-hot-toast";

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [viewReceipt, setViewReceipt] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [validating, setValidating] = useState(false);

  const [form, setForm] = useState({
    supplier_id: "", warehouse_id: "", notes: "", scheduled_date: "",
    lines: [{ product_id: "", expected_qty: "", unit_price: "" }]
  });

  async function load() {
    setLoading(true);
    try {
      const { data } = await receiptsApi.list({ status: filterStatus || undefined, page, limit: 20 });
      setReceipts(data.items); setTotal(data.total);
    } catch { toast.error("Failed to load"); }
    finally { setLoading(false); }
  }

  async function loadMeta() {
    const [p, w, s] = await Promise.all([
      productsApi.list({ limit: 200 }), warehousesApi.list(), suppliersApi.list()
    ]);
    setProducts(p.data.items || []); setWarehouses(w.data || []); setSuppliers(s.data || []);
  }

  useEffect(() => { loadMeta(); }, []);
  useEffect(() => { load(); }, [filterStatus, page]);

  async function loadDetail(id: number) {
    try {
      const { data } = await receiptsApi.get(id);
      setViewReceipt(data);
    } catch { toast.error("Failed to load receipt"); }
  }

  function addLine() {
    setForm(f => ({ ...f, lines: [...f.lines, { product_id: "", expected_qty: "", unit_price: "" }] }));
  }
  function removeLine(i: number) {
    setForm(f => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) }));
  }
  function setLine(i: number, k: string, v: string) {
    setForm(f => {
      const lines = [...f.lines];
      lines[i] = { ...lines[i], [k]: v };
      return { ...f, lines };
    });
  }

  async function handleCreate() {
    if (!form.warehouse_id) return toast.error("Select a warehouse");
    if (form.lines.some(l => !l.product_id || !l.expected_qty)) return toast.error("Fill all line items");
    try {
      await receiptsApi.create({
        supplier_id: form.supplier_id ? parseInt(form.supplier_id) : null,
        warehouse_id: parseInt(form.warehouse_id),
        notes: form.notes,
        scheduled_date: form.scheduled_date || null,
        lines: form.lines.map(l => ({
          product_id: parseInt(l.product_id),
          expected_qty: parseFloat(l.expected_qty),
          unit_price: parseFloat(l.unit_price) || 0,
        }))
      });
      toast.success("Receipt created");
      setShowCreate(false);
      load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Failed"); }
  }

  async function handleValidate(receipt: any) {
    setValidating(true);
    try {
      const quantities = receipt.lines.map((l: any) => ({ line_id: l.id, received_qty: l.received_qty || l.expected_qty }));
      await receiptsApi.validate(receipt.id, quantities);
      toast.success(`✅ ${receipt.reference} validated! Stock updated.`);
      setViewReceipt(null);
      load();
    } catch (err: any) { toast.error(err.response?.data?.detail || "Validation failed"); }
    finally { setValidating(false); }
  }

  function downloadPdf(id: number) {
    const token = localStorage.getItem("ci_token");
    window.open(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/invoices/receipt/${id}?token=${token}`, "_blank");
  }

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Receipts" subtitle="Incoming stock from vendors" icon={ArrowDownToLine}
          actions={
            <button onClick={() => setShowCreate(true)} className="btn btn-primary gap-2">
              <Plus size={16} /> New Receipt
            </button>
          }
        />

        {/* Filters */}
        <div className="flex gap-3 mb-6 flex-wrap">
          {["", "draft", "ready", "done", "cancelled"].map(s => (
            <button key={s}
              onClick={() => { setFilterStatus(s); setPage(1); }}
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
                  <th>Reference</th><th>Supplier</th><th>Warehouse</th>
                  <th>Scheduled</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {receipts.length === 0 && (
                  <tr><td colSpan={6}><EmptyState title="No receipts" subtitle="Create a receipt when goods arrive" /></td></tr>
                )}
                {receipts.map((r: any) => (
                  <tr key={r.id}>
                    <td><code style={{ color: "var(--accent)" }} className="text-sm font-mono">{r.reference}</code></td>
                    <td style={{ color: "var(--text-secondary)" }}>{r.supplier || "—"}</td>
                    <td style={{ color: "var(--text-secondary)" }}>WH-{r.warehouse_id}</td>
                    <td style={{ color: "var(--text-muted)" }}>{formatDate(r.scheduled_date)}</td>
                    <td><Badge status={r.status} /></td>
                    <td>
                      <div className="flex gap-2">
                        <button onClick={() => loadDetail(r.id)} className="btn btn-secondary py-1.5 px-3 text-xs gap-1">
                          <Eye size={13} /> View
                        </button>
                        {r.status === "done" && (
                          <button onClick={() => downloadPdf(r.id)} className="btn btn-secondary py-1.5 px-3 text-xs gap-1">
                            <Download size={13} /> GRN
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
        <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Receipt" size="xl">
          <div className="grid grid-cols-2 gap-4 mb-5">
            <FormField label="Warehouse" required>
              <select className="input" value={form.warehouse_id} onChange={e => setForm(f => ({ ...f, warehouse_id: e.target.value }))}>
                <option value="">Select warehouse</option>
                {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Supplier">
              <select className="input" value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))}>
                <option value="">Select supplier (optional)</option>
                {suppliers.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </FormField>
            <FormField label="Scheduled Date">
              <input className="input" type="datetime-local" value={form.scheduled_date}
                onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
            </FormField>
            <FormField label="Notes">
              <input className="input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
            </FormField>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Products</p>
              <button onClick={addLine} className="btn btn-secondary py-1 px-3 text-xs gap-1"><Plus size={12} /> Add Line</button>
            </div>
            <div className="space-y-2">
              {form.lines.map((line, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-6">
                    <select className="input" value={line.product_id} onChange={e => setLine(i, "product_id", e.target.value)}>
                      <option value="">Select product</option>
                      {products.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <input className="input" type="number" placeholder="Qty" value={line.expected_qty}
                      onChange={e => setLine(i, "expected_qty", e.target.value)} />
                  </div>
                  <div className="col-span-3">
                    <input className="input" type="number" placeholder="Unit price ₹" value={line.unit_price}
                      onChange={e => setLine(i, "unit_price", e.target.value)} />
                  </div>
                  <div className="col-span-1">
                    {form.lines.length > 1 && (
                      <button onClick={() => removeLine(i)} className="btn btn-danger py-2 px-2">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Create Receipt</button>
          </div>
        </Modal>

        {/* View/Validate Modal */}
        {viewReceipt && (
          <Modal open={!!viewReceipt} onClose={() => setViewReceipt(null)} title={`Receipt: ${viewReceipt.reference}`} size="lg">
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Status", value: <Badge status={viewReceipt.status} /> },
                  { label: "Supplier", value: viewReceipt.supplier || "—" },
                  { label: "Created", value: formatDateTime(viewReceipt.created_at) },
                ].map(f => (
                  <div key={f.label} className="glass-elevated rounded-lg p-3">
                    <p className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>{f.label}</p>
                    <div style={{ color: "var(--text-primary)" }}>{f.value}</div>
                  </div>
                ))}
              </div>

              <table className="data-table w-full">
                <thead>
                  <tr><th>Product</th><th>SKU</th><th>Expected</th><th>Received</th></tr>
                </thead>
                <tbody>
                  {viewReceipt.lines?.map((l: any) => (
                    <tr key={l.id}>
                      <td style={{ color: "var(--text-primary)" }}>{l.product_name}</td>
                      <td><code style={{ color: "var(--accent)" }} className="text-xs">{l.sku}</code></td>
                      <td style={{ color: "var(--text-secondary)" }}>{l.expected_qty}</td>
                      <td>
                        {viewReceipt.status !== "done" ? (
                          <input type="number" className="input py-1 px-2 w-24 text-sm"
                            defaultValue={l.expected_qty}
                            onChange={e => {
                              const lines = [...viewReceipt.lines];
                              const idx = lines.findIndex((x: any) => x.id === l.id);
                              lines[idx] = { ...lines[idx], received_qty: parseFloat(e.target.value) };
                              setViewReceipt({ ...viewReceipt, lines });
                            }} />
                        ) : (
                          <span className="text-green-400 font-medium">{l.received_qty}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex gap-3 justify-end pt-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                {viewReceipt.status === "done" && (
                  <button onClick={() => downloadPdf(viewReceipt.id)} className="btn btn-secondary gap-2">
                    <Download size={15} /> Download GRN
                  </button>
                )}
                {viewReceipt.status !== "done" && viewReceipt.status !== "cancelled" && (
                  <button onClick={() => handleValidate(viewReceipt)} disabled={validating}
                    className="btn btn-success gap-2">
                    <CheckCircle size={15} /> {validating ? "Validating..." : "Validate & Update Stock"}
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
