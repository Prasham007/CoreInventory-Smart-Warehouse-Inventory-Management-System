"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, DataTable, EmptyState, Spinner, SearchInput, Pagination } from "@/components/ui";
import { movementsApi, productsApi, warehousesApi } from "@/lib/api";
import { formatDateTime, getMovementColor, getMovementIcon } from "@/lib/utils";
import { History, Clock } from "lucide-react";
import toast from "react-hot-toast";

export default function MovementsPage() {
  const [movements, setMovements] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("");
  const [view, setView] = useState<"table" | "timeline">("timeline");

  async function load() {
    setLoading(true);
    try {
      const { data } = await movementsApi.list({
        movement_type: filterType || undefined, page, limit: 50
      });
      setMovements(data.items); setTotal(data.total);
    } catch { toast.error("Failed"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [filterType, page]);

  const movementTypes = ["", "receipt", "delivery", "transfer", "adjustment"];
  const typeLabels: Record<string, string> = { "": "All", receipt: "Receipts", delivery: "Deliveries", transfer: "Transfers", adjustment: "Adjustments" };

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Move History" subtitle="Complete stock ledger — every movement logged" icon={History}
          actions={
            <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "var(--border)" }}>
              {(["timeline", "table"] as const).map(v => (
                <button key={v} onClick={() => setView(v)}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${view === v ? "btn-primary" : ""}`}
                  style={view !== v ? { background: "var(--bg-elevated)", color: "var(--text-secondary)" } : {}}>
                  {v === "timeline" ? "Timeline" : "Table"}
                </button>
              ))}
            </div>
          }
        />

        {/* Filters */}
        <div className="flex gap-3 mb-6 flex-wrap">
          {movementTypes.map(t => (
            <button key={t} onClick={() => { setFilterType(t); setPage(1); }}
              className={`btn text-sm ${filterType === t ? "btn-primary" : "btn-secondary"}`}>
              {typeLabels[t]}
            </button>
          ))}
        </div>

        {loading ? <Spinner /> : (
          <>
            {view === "timeline" ? (
              <div className="glass rounded-xl p-6">
                {movements.length === 0 && <EmptyState title="No movements yet" subtitle="Stock activity will appear here" />}
                <div className="space-y-0">
                  {movements.map((m: any, i) => (
                    <div key={m.id} className="flex gap-4 pb-6 last:pb-0">
                      {/* Timeline line */}
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 rounded-full flex-shrink-0 mt-1.5" style={{
                          background: m.movement_type === "receipt" ? "#22c55e" :
                            m.movement_type === "delivery" ? "#ef4444" :
                              m.movement_type === "transfer" ? "#3b82f6" : "#f59e0b",
                          boxShadow: `0 0 8px ${m.movement_type === "receipt" ? "#22c55e" : m.movement_type === "delivery" ? "#ef4444" : "#f59e0b"}40`
                        }} />
                        {i < movements.length - 1 && (
                          <div className="w-px flex-1 mt-1" style={{ background: "var(--border-subtle)", minHeight: "24px" }} />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className={`text-xs font-mono font-semibold px-1.5 py-0.5 rounded ${getMovementColor(m.movement_type)}`}
                                style={{ background: "rgba(255,255,255,0.04)" }}>
                                {getMovementIcon(m.movement_type)} {m.movement_type?.toUpperCase()}
                              </span>
                              <code className="text-xs" style={{ color: "var(--accent)" }}>{m.reference_code}</code>
                            </div>
                            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                              {m.product_name}
                              <span className={`ml-2 font-mono font-bold ${m.quantity_change > 0 ? "text-green-400" : "text-red-400"}`}>
                                {m.quantity_change > 0 ? "+" : ""}{m.quantity_change}
                              </span>
                            </p>
                            <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                              {m.quantity_before} → {m.quantity_after} units
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0" style={{ color: "var(--text-muted)" }}>
                            <Clock size={12} />
                            <span className="text-xs whitespace-nowrap">{formatDateTime(m.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <DataTable>
                <thead>
                  <tr><th>Type</th><th>Reference</th><th>Product</th><th>Change</th><th>Before</th><th>After</th><th>Date</th></tr>
                </thead>
                <tbody>
                  {movements.length === 0 && <tr><td colSpan={7}><EmptyState title="No movements" /></td></tr>}
                  {movements.map((m: any) => (
                    <tr key={m.id}>
                      <td>
                        <span className={`text-xs font-mono font-semibold ${getMovementColor(m.movement_type)}`}>
                          {getMovementIcon(m.movement_type)} {m.movement_type}
                        </span>
                      </td>
                      <td><code style={{ color: "var(--accent)" }} className="text-xs">{m.reference_code}</code></td>
                      <td style={{ color: "var(--text-primary)" }}>{m.product_name}</td>
                      <td>
                        <span className={`font-mono font-bold ${m.quantity_change > 0 ? "text-green-400" : "text-red-400"}`}>
                          {m.quantity_change > 0 ? "+" : ""}{m.quantity_change}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-muted)" }} className="font-mono">{m.quantity_before}</td>
                      <td style={{ color: "var(--text-secondary)" }} className="font-mono">{m.quantity_after}</td>
                      <td style={{ color: "var(--text-muted)" }} className="text-xs">{formatDateTime(m.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
            <Pagination page={page} total={total} limit={50} onChange={setPage} />
          </>
        )}
      </div>
    </AppLayout>
  );
}
