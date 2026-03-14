"use client";
import { useEffect, useState, useRef } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { StatCard, EmptyState, Spinner } from "@/components/ui";
import { dashboardApi, productsApi } from "@/lib/api";
import { formatDateTime, getMovementColor, getMovementIcon, timeAgo } from "@/lib/utils";
import {
  Package, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight,
  AlertTriangle, Activity, TrendingUp, ShoppingCart, Mic, MicOff
} from "lucide-react";
import toast from "react-hot-toast";
import io from "socket.io-client";
import Link from "next/link";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [reorder, setReorder] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [listening, setListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState("");
  const recognitionRef = useRef<any>(null);

  async function fetchDashboard() {
    try {
      const [dash, ro] = await Promise.all([dashboardApi.get(), productsApi.reorderSuggestions()]);
      setData(dash.data);
      setReorder(ro.data);
    } catch { toast.error("Failed to load dashboard"); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    fetchDashboard();

    // WebSocket real-time updates
    const socket = io(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000");
    socket.on("stock_updated", () => fetchDashboard());
    return () => { socket.disconnect(); };
  }, []);

  // Voice input
  function toggleVoice() {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      toast.error("Voice input not supported in this browser"); return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false); return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setVoiceResult(text);
      toast(`🎤 Heard: "${text}"`, { duration: 4000 });
    };
    recognition.onerror = () => { toast.error("Voice error"); setListening(false); };
    recognition.onend = () => setListening(false);
    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
  }

  if (loading) return <AppLayout><Spinner /></AppLayout>;

  const kpis = data?.kpis || {};

  return (
    <AppLayout>
      <div className="p-8 page-enter">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-sm font-medium mb-1" style={{ color: "var(--accent)" }}>Overview</p>
            <h1 className="text-3xl font-display font-bold" style={{ color: "var(--text-primary)" }}>Dashboard</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              Real-time inventory snapshot
            </p>
          </div>
          <button onClick={toggleVoice}
            className={`btn ${listening ? "btn-danger animate-pulse-slow" : "btn-secondary"} gap-2`}>
            {listening ? <><MicOff size={16} /> Listening...</> : <><Mic size={16} /> Voice Input</>}
          </button>
        </div>

        {/* Voice Result */}
        {voiceResult && (
          <div className="glass-elevated rounded-xl p-4 mb-6 flex items-center gap-3" style={{ borderColor: "var(--accent)", border: "1px solid" }}>
            <Mic size={16} style={{ color: "var(--accent)" }} />
            <p style={{ color: "var(--text-primary)" }}>Voice heard: <strong>"{voiceResult}"</strong></p>
            <Link href={`/products?search=${encodeURIComponent(voiceResult)}`}
              className="btn btn-primary py-1.5 px-3 text-xs ml-auto">Search Product</Link>
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <StatCard label="Total Products" value={kpis.total_products || 0} icon={Package} color="amber"
            sub="Active in system" />
          <StatCard label="Low Stock" value={kpis.low_stock_items || 0} icon={AlertTriangle} color="orange"
            sub="Below minimum level" />
          <StatCard label="Out of Stock" value={kpis.out_of_stock_items || 0} icon={AlertTriangle} color="red"
            sub="Needs immediate action" />
          <StatCard label="Pending Receipts" value={kpis.pending_receipts || 0} icon={ArrowDownToLine} color="blue"
            sub="Awaiting validation" />
          <StatCard label="Pending Deliveries" value={kpis.pending_deliveries || 0} icon={ArrowUpFromLine} color="green"
            sub="Awaiting dispatch" />
          <StatCard label="Internal Transfers" value={kpis.pending_transfers || 0} icon={ArrowLeftRight} color="amber"
            sub="Scheduled movements" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Movements Timeline */}
          <div className="lg:col-span-2 glass rounded-xl">
            <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center gap-2">
                <Activity size={16} style={{ color: "var(--accent)" }} />
                <h3 className="font-display font-semibold" style={{ color: "var(--text-primary)" }}>
                  Inventory Timeline
                </h3>
              </div>
              <Link href="/movements" className="text-xs" style={{ color: "var(--accent)" }}>View all →</Link>
            </div>
            <div className="p-5 space-y-0">
              {data?.recent_movements?.length === 0 && (
                <EmptyState title="No recent movements" subtitle="Stock activity will appear here" />
              )}
              {data?.recent_movements?.map((m: any, i: number) => (
                <div key={i} className="flex items-start gap-4 py-3.5 border-b last:border-0"
                  style={{ borderColor: "var(--border-subtle)" }}>
                  <div className="flex flex-col items-center gap-1">
                    <div className="timeline-dot" />
                    {i < (data?.recent_movements?.length - 1) && (
                      <div className="w-px h-6" style={{ background: "var(--border-subtle)" }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-base font-mono ${getMovementColor(m.movement_type)}`}>
                        {m.quantity_change > 0 ? "+" : ""}{m.quantity_change}
                      </span>
                      <span className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                        {m.product_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${getMovementColor(m.movement_type)}`}
                        style={{ background: "rgba(255,255,255,0.04)" }}>
                        {getMovementIcon(m.movement_type)} {m.movement_type}
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>{m.reference_code}</span>
                      <span className="text-xs ml-auto" style={{ color: "var(--text-muted)" }}>{timeAgo(m.created_at)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Smart Reorder */}
          <div className="glass rounded-xl">
            <div className="flex items-center gap-2 p-5 border-b" style={{ borderColor: "var(--border-subtle)" }}>
              <ShoppingCart size={16} style={{ color: "var(--accent)" }} />
              <h3 className="font-display font-semibold" style={{ color: "var(--text-primary)" }}>Reorder Alerts</h3>
              {reorder.length > 0 && (
                <span className="ml-auto badge badge-low_stock">{reorder.length}</span>
              )}
            </div>
            <div className="p-4 space-y-3">
              {reorder.length === 0 && (
                <div className="py-8 text-center">
                  <TrendingUp size={28} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>All stock levels healthy</p>
                </div>
              )}
              {reorder.map((r: any) => (
                <div key={r.product_id} className="glass-elevated rounded-lg p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{r.product_name}</p>
                    <span className={`badge ${r.urgency === "critical" ? "badge-out_of_stock" : "badge-low_stock"} text-xs`}>
                      {r.urgency}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
                    <span>Stock: <strong style={{ color: "#fb923c" }}>{r.current_stock} {r.unit}</strong></span>
                    <span>Min: {r.reorder_point}</span>
                  </div>
                  <div className="pt-1 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      💡 Order <strong style={{ color: "var(--accent)" }}>{r.suggested_order_qty} {r.unit}</strong>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
