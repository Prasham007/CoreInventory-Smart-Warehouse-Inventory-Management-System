"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { PageHeader, Spinner } from "@/components/ui";
import { analyticsApi } from "@/lib/api";
import { BarChart3, TrendingUp } from "lucide-react";
import toast from "react-hot-toast";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { formatDate } from "@/lib/utils";

const COLORS = ["#f59e0b", "#3b82f6", "#22c55e", "#ef4444", "#a855f7", "#06b6d4"];

const customTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-elevated rounded-xl p-3 text-sm shadow-xl" style={{ border: "1px solid var(--border)" }}>
      <p className="font-semibold mb-2" style={{ color: "var(--text-primary)" }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [stockChart, setStockChart] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [distribution, setDistribution] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  async function load() {
    setLoading(true);
    try {
      const [sc, tp, dist] = await Promise.all([
        analyticsApi.stockChart(days),
        analyticsApi.topProducts(),
        analyticsApi.warehouseDistribution(),
      ]);
      setStockChart(sc.data);
      setTopProducts(tp.data);
      setDistribution(dist.data);
    } catch { toast.error("Failed to load analytics"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [days]);

  if (loading) return <AppLayout><Spinner /></AppLayout>;

  const maxMovement = Math.max(...topProducts.map((p: any) => p.total_movement), 1);

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        <PageHeader title="Analytics" subtitle="Inventory insights and trends" icon={BarChart3}
          actions={
            <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "var(--border)" }}>
              {[7, 30, 90].map(d => (
                <button key={d} onClick={() => setDays(d)}
                  className={`px-4 py-2 text-sm font-medium transition-colors`}
                  style={days === d ? { background: "var(--accent)", color: "#0f172a" } : { background: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                  {d}d
                </button>
              ))}
            </div>
          }
        />

        {/* Stock Movement Area Chart */}
        <div className="glass rounded-xl p-6 mb-6">
          <h3 className="font-display font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
            Stock Movement — Last {days} days
          </h3>
          {stockChart.length === 0 ? (
            <div className="flex items-center justify-center h-48" style={{ color: "var(--text-muted)" }}>No movement data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={stockChart} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="incoming" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="outgoing" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <Tooltip content={customTooltip} />
                <Legend wrapperStyle={{ color: "var(--text-secondary)", fontSize: 13 }} />
                <Area type="monotone" dataKey="incoming" stroke="#22c55e" strokeWidth={2}
                  fill="url(#incoming)" name="Incoming Stock" />
                <Area type="monotone" dataKey="outgoing" stroke="#ef4444" strokeWidth={2}
                  fill="url(#outgoing)" name="Outgoing Stock" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Top Products */}
          <div className="glass rounded-xl p-6">
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
              <TrendingUp size={16} style={{ color: "var(--accent)" }} /> Top Products by Movement
            </h3>
            {topProducts.length === 0 ? (
              <div className="text-center py-8" style={{ color: "var(--text-muted)" }}>No data yet</div>
            ) : (
              <div className="space-y-3">
                {topProducts.slice(0, 8).map((p: any, i) => (
                  <div key={p.sku}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono w-5 text-right" style={{ color: "var(--text-muted)" }}>{i + 1}</span>
                        <span style={{ color: "var(--text-primary)" }}>{p.name}</span>
                        <code className="text-xs" style={{ color: "var(--text-muted)" }}>{p.sku}</code>
                      </div>
                      <span className="font-mono font-semibold" style={{ color: "var(--accent)" }}>{p.total_movement}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
                      <div className="h-full rounded-full transition-all" style={{
                        width: `${(p.total_movement / maxMovement) * 100}%`,
                        background: `linear-gradient(90deg, ${COLORS[i % COLORS.length]}, ${COLORS[(i + 1) % COLORS.length]})`,
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Warehouse Distribution */}
          <div className="glass rounded-xl p-6">
            <h3 className="font-display font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
              Warehouse Distribution
            </h3>
            {distribution.length === 0 ? (
              <div className="text-center py-8" style={{ color: "var(--text-muted)" }}>No warehouse data</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={distribution} cx="50%" cy="50%" outerRadius={80} dataKey="stock" nameKey="warehouse" label>
                      {distribution.map((_: any, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={customTooltip} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {distribution.map((d: any, i: number) => (
                    <div key={d.warehouse} className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                      <span style={{ color: "var(--text-secondary)" }} className="truncate">{d.warehouse}</span>
                      <span className="ml-auto font-mono font-semibold" style={{ color: "var(--text-primary)" }}>{d.stock}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bar Chart */}
        <div className="glass rounded-xl p-6">
          <h3 className="font-display font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
            Daily In vs Out
          </h3>
          {stockChart.length === 0 ? (
            <div className="flex items-center justify-center h-48" style={{ color: "var(--text-muted)" }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stockChart} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: "var(--text-muted)", fontSize: 11 }} tickFormatter={v => v.slice(5)} />
                <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <Tooltip content={customTooltip} />
                <Legend wrapperStyle={{ color: "var(--text-secondary)", fontSize: 13 }} />
                <Bar dataKey="incoming" fill="#22c55e" name="Incoming" radius={[3, 3, 0, 0]} />
                <Bar dataKey="outgoing" fill="#ef4444" name="Outgoing" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
