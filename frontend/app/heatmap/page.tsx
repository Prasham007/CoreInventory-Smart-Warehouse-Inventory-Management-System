"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, Spinner, EmptyState } from "@/components/ui";
import { analyticsApi, warehousesApi } from "@/lib/api";
import { Warehouse } from "lucide-react";
import toast from "react-hot-toast";

export default function HeatmapPage() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [selectedWH, setSelectedWH] = useState<number | null>(null);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    warehousesApi.list().then(({ data }) => {
      setWarehouses(data || []);
      if (data?.[0]) { setSelectedWH(data[0].id); }
    });
  }, []);

  useEffect(() => {
    if (!selectedWH) return;
    setLoading(true);
    analyticsApi.heatmap(selectedWH)
      .then(({ data }) => setHeatmapData(data))
      .catch(() => toast.error("Failed to load heatmap"))
      .finally(() => setLoading(false));
  }, [selectedWH]);

  const totalStock = heatmapData.reduce((s, l) => s + l.stock, 0);
  const highCount = heatmapData.filter(l => l.level === "high").length;
  const lowCount = heatmapData.filter(l => l.level === "low").length;

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Warehouse Heatmap" subtitle="Visual stock distribution across storage locations" icon={Warehouse}
          actions={
            <select className="input w-48" value={selectedWH || ""} onChange={e => setSelectedWH(parseInt(e.target.value))}>
              {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          }
        />

        {/* Legend */}
        <div className="flex items-center gap-6 mb-6">
          {[
            { label: "High (>70%)", cls: "heatmap-high", count: highCount },
            { label: "Medium (30–70%)", cls: "heatmap-medium", count: heatmapData.filter(l => l.level === "medium").length },
            { label: "Low (<30%)", cls: "heatmap-low", count: lowCount },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-2">
              <div className={`w-5 h-5 rounded border ${l.cls}`} />
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{l.label}</span>
              <span className="text-xs font-mono px-1.5 py-0.5 rounded" style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}>
                {l.count}
              </span>
            </div>
          ))}
          <div className="ml-auto text-sm" style={{ color: "var(--text-secondary)" }}>
            Total stock: <strong style={{ color: "var(--accent)" }}>{totalStock.toLocaleString()}</strong>
          </div>
        </div>

        {loading ? <Spinner /> : heatmapData.length === 0 ? (
          <div className="glass rounded-xl">
            <EmptyState title="No locations found"
              subtitle="Add locations to this warehouse in Settings to see the heatmap" />
          </div>
        ) : (
          <div className="glass rounded-xl p-6">
            <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
              {heatmapData.map((loc: any) => (
                <div key={loc.location_id}
                  className={`rounded-xl border p-4 transition-all cursor-default hover:scale-105 heatmap-${loc.level}`}>
                  <div className="flex items-start justify-between mb-2">
                    <p className="text-sm font-semibold leading-tight">{loc.location_name}</p>
                    <span className="text-xs font-mono opacity-70">{loc.utilization_pct}%</span>
                  </div>
                  <div className="mt-2">
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <div className="h-full rounded-full transition-all" style={{
                        width: `${loc.utilization_pct}%`,
                        background: loc.level === "high" ? "#ef4444" : loc.level === "medium" ? "#f97316" : "#22c55e",
                      }} />
                    </div>
                  </div>
                  <div className="flex justify-between mt-2 text-xs opacity-80">
                    <span>{loc.stock} units</span>
                    <span>/ {loc.capacity}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary grid */}
            <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              {[
                { label: "Locations", value: heatmapData.length, color: "var(--accent)" },
                { label: "Avg Utilization", value: `${(heatmapData.reduce((s, l) => s + l.utilization_pct, 0) / (heatmapData.length || 1)).toFixed(1)}%`, color: "var(--text-primary)" },
                { label: "Overloaded (>70%)", value: highCount, color: "#f87171" },
              ].map(s => (
                <div key={s.label} className="glass-elevated rounded-lg p-4 text-center">
                  <p className="text-2xl font-display font-bold" style={{ color: s.color }}>{s.value}</p>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
