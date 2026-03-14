"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, DataTable, Badge, Modal, FormField, EmptyState, Spinner, SearchInput, Pagination } from "@/components/ui";
import { productsApi, warehousesApi } from "@/lib/api";
import { formatNumber, formatCurrency } from "@/lib/utils";
import { Package, Plus, Edit, TrendingUp, Filter } from "lucide-react";
import toast from "react-hot-toast";

const EMPTY_FORM = {
  name: "", sku: "", barcode: "", category_id: "", unit_of_measure: "pcs",
  description: "", min_stock_level: "0", reorder_point: "0",
  reorder_quantity: "0", unit_price: "0", initial_stock: "0", warehouse_id: ""
};

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterLow, setFilterLow] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showForecast, setShowForecast] = useState<any>(null);
  const [forecast, setForecast] = useState<any>(null);
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCat, setNewCat] = useState("");

  async function load() {
    setLoading(true);
    try {
      const { data } = await productsApi.list({
        search: search || undefined, category_id: filterCat || undefined,
        low_stock: filterLow || undefined, page, limit: 20
      });
      setProducts(data.items); setTotal(data.total);
    } catch { toast.error("Failed to load products"); }
    finally { setLoading(false); }
  }

  async function loadMeta() {
    const [cats, whs] = await Promise.all([productsApi.categories(), warehousesApi.list()]);
    setCategories(cats.data); setWarehouses(whs.data || []);
  }

  useEffect(() => { loadMeta(); }, []);
  useEffect(() => { load(); }, [search, filterCat, filterLow, page]);

  const setF = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.name || !form.sku) return toast.error("Name and SKU are required");
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: form.category_id ? parseInt(form.category_id) : null,
        min_stock_level: parseFloat(form.min_stock_level) || 0,
        reorder_point: parseFloat(form.reorder_point) || 0,
        reorder_quantity: parseFloat(form.reorder_quantity) || 0,
        unit_price: parseFloat(form.unit_price) || 0,
        initial_stock: parseFloat(form.initial_stock) || 0,
        warehouse_id: form.warehouse_id ? parseInt(form.warehouse_id) : null,
      };
      if (editProduct) {
        await productsApi.update(editProduct.id, payload);
        toast.success("Product updated");
      } else {
        await productsApi.create(payload);
        toast.success("Product created");
      }
      setShowModal(false); setForm(EMPTY_FORM); setEditProduct(null);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Save failed");
    } finally { setSaving(false); }
  }

  async function loadForecast(product: any) {
    setShowForecast(product);
    try {
      const { data } = await productsApi.reorderSuggestions();
      const { data: f } = await fetch(`/api/analytics/demand-forecast?product_id=${product.id}`).then(r => r.json()).catch(() => ({ data: null }));
      setForecast(f);
    } catch { }
  }

  async function addCategory() {
    if (!newCat.trim()) return;
    try {
      await productsApi.createCategory({ name: newCat });
      toast.success("Category added");
      setNewCat(""); setShowCatModal(false);
      loadMeta();
    } catch { toast.error("Failed"); }
  }

  function openEdit(p: any) {
    setEditProduct(p);
    setForm({
      name: p.name, sku: p.sku, barcode: p.barcode || "",
      category_id: p.category_id || "", unit_of_measure: p.unit_of_measure,
      description: p.description || "",
      min_stock_level: p.min_stock_level, reorder_point: p.reorder_point,
      reorder_quantity: p.reorder_quantity, unit_price: p.unit_price,
      initial_stock: "0", warehouse_id: "",
    });
    setShowModal(true);
  }

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader
          title="Products"
          subtitle={`${total} products in system`}
          icon={Package}
          actions={
            <>
              <button onClick={() => setShowCatModal(true)} className="btn btn-secondary gap-2">
                <Filter size={15} /> Categories
              </button>
              <button onClick={() => { setEditProduct(null); setForm(EMPTY_FORM); setShowModal(true); }}
                className="btn btn-primary gap-2">
                <Plus size={16} /> New Product
              </button>
            </>
          }
        />

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <SearchInput value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Search name, SKU, barcode..." />
          <select className="input w-44"
            value={filterCat} onChange={e => { setFilterCat(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <label className="flex items-center gap-2 cursor-pointer text-sm" style={{ color: "var(--text-secondary)" }}>
            <input type="checkbox" checked={filterLow} onChange={e => { setFilterLow(e.target.checked); setPage(1); }}
              className="rounded" />
            Low Stock Only
          </label>
        </div>

        {loading ? <Spinner /> : (
          <>
            <DataTable>
              <thead>
                <tr>
                  <th>Product</th><th>SKU</th><th>Category</th>
                  <th>UOM</th><th>Stock</th><th>Unit Price</th>
                  <th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 && (
                  <tr><td colSpan={8}>
                    <EmptyState title="No products found" subtitle="Create your first product to get started"
                      action={<button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={15} /> Add Product
                      </button>} />
                  </td></tr>
                )}
                {products.map((p: any) => (
                  <tr key={p.id}>
                    <td>
                      <div>
                        <p className="font-medium" style={{ color: "var(--text-primary)" }}>{p.name}</p>
                        {p.barcode && <p className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>{p.barcode}</p>}
                      </div>
                    </td>
                    <td><code className="text-xs px-2 py-1 rounded" style={{ background: "var(--bg-elevated)", color: "var(--accent)" }}>{p.sku}</code></td>
                    <td style={{ color: "var(--text-secondary)" }}>{p.category || "—"}</td>
                    <td style={{ color: "var(--text-muted)" }}>{p.unit_of_measure}</td>
                    <td>
                      <span className="font-mono font-semibold" style={{
                        color: p.current_stock <= 0 ? "#f87171" : p.current_stock <= p.min_stock_level ? "#fb923c" : "#4ade80"
                      }}>
                        {formatNumber(p.current_stock)}
                      </span>
                      {p.reorder_point > 0 && <span className="text-xs ml-1" style={{ color: "var(--text-muted)" }}>/ {p.reorder_point} min</span>}
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>{formatCurrency(p.unit_price)}</td>
                    <td><Badge status={p.stock_status} /></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(p)} className="btn btn-secondary py-1.5 px-3 text-xs">
                          <Edit size={13} />
                        </button>
                        <button onClick={() => loadForecast(p)} className="btn btn-secondary py-1.5 px-3 text-xs">
                          <TrendingUp size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination page={page} total={total} limit={20} onChange={setPage} />
          </>
        )}

        {/* Create/Edit Modal */}
        <Modal open={showModal} onClose={() => { setShowModal(false); setEditProduct(null); }}
          title={editProduct ? "Edit Product" : "New Product"} size="lg">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Product Name" required>
              <input className="input" value={form.name} onChange={e => setF("name", e.target.value)} placeholder="e.g. Steel Rod 10mm" />
            </FormField>
            <FormField label="SKU / Code" required>
              <input className="input font-mono" value={form.sku} onChange={e => setF("sku", e.target.value.toUpperCase())} placeholder="e.g. STL-ROD-10" />
            </FormField>
            <FormField label="Barcode">
              <input className="input font-mono" value={form.barcode} onChange={e => setF("barcode", e.target.value)} placeholder="Optional" />
            </FormField>
            <FormField label="Category">
              <select className="input" value={form.category_id} onChange={e => setF("category_id", e.target.value)}>
                <option value="">Select category</option>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FormField>
            <FormField label="Unit of Measure">
              <select className="input" value={form.unit_of_measure} onChange={e => setF("unit_of_measure", e.target.value)}>
                {["pcs", "kg", "g", "l", "ml", "m", "cm", "box", "roll", "set"].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </FormField>
            <FormField label="Unit Price (₹)">
              <input className="input" type="number" value={form.unit_price} onChange={e => setF("unit_price", e.target.value)} />
            </FormField>
            <FormField label="Min Stock Level (Alert threshold)">
              <input className="input" type="number" value={form.min_stock_level} onChange={e => setF("min_stock_level", e.target.value)} />
            </FormField>
            <FormField label="Reorder Point">
              <input className="input" type="number" value={form.reorder_point} onChange={e => setF("reorder_point", e.target.value)} />
            </FormField>
            <FormField label="Reorder Quantity">
              <input className="input" type="number" value={form.reorder_quantity} onChange={e => setF("reorder_quantity", e.target.value)} />
            </FormField>
            {!editProduct && (
              <>
                <FormField label="Initial Stock">
                  <input className="input" type="number" value={form.initial_stock} onChange={e => setF("initial_stock", e.target.value)} />
                </FormField>
                <FormField label="Warehouse for initial stock">
                  <select className="input" value={form.warehouse_id} onChange={e => setF("warehouse_id", e.target.value)}>
                    <option value="">Select warehouse</option>
                    {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </FormField>
              </>
            )}
            <div className="col-span-2">
              <FormField label="Description">
                <textarea className="input resize-none" rows={2} value={form.description} onChange={e => setF("description", e.target.value)} placeholder="Optional" />
              </FormField>
            </div>
          </div>
          <div className="flex gap-3 justify-end mt-6 pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : editProduct ? "Update Product" : "Create Product"}
            </button>
          </div>
        </Modal>

        {/* Category Modal */}
        <Modal open={showCatModal} onClose={() => setShowCatModal(false)} title="Manage Categories" size="sm">
          <div className="space-y-3 mb-4">
            {categories.map((c: any) => (
              <div key={c.id} className="glass-elevated rounded-lg px-4 py-2.5 text-sm" style={{ color: "var(--text-primary)" }}>
                {c.name}
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <input className="input flex-1" placeholder="New category name" value={newCat} onChange={e => setNewCat(e.target.value)} />
            <button className="btn btn-primary" onClick={addCategory}>Add</button>
          </div>
        </Modal>
      </div>
    </AppLayout>
  );
}
