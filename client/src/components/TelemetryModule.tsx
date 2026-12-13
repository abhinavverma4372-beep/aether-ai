import { Activity, Cpu, DollarSign, Zap } from "lucide-react";
import { TelemetryEvent } from "../types";

interface TelemetryModuleProps {
  events: TelemetryEvent[];
}

export function TelemetryModule({ events }: TelemetryModuleProps) {
  const totalTokens = events.reduce((s, e) => s + e.tokens, 0);
  const avgLatency = events.length ? Math.round(events.reduce((s, e) => s + e.latencyMs, 0) / events.length) : 0;
  const totalCost = events.reduce((s, e) => s + e.costUsd, 0);

  const recent = events.slice(0, 14).reverse();
  const maxTok = Math.max(100, ...recent.map((r) => r.tokens));

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">Module 06 // Observability &amp; Cost</div>
          <h1 className="module-title">Neural Telemetry Console</h1>
          <p className="module-desc">Live inference latency, token throughput, provider routing, and cost telemetry.</p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 18 }}>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}>
            <span>AI Dispatches</span><Activity size={15} color="#00f0ff" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{events.length}</div>
          <span className="badge-glow badge-cyan">Session Live</span>
        </div>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}>
            <span>Total Tokens</span><Cpu size={15} color="#a855f7" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{totalTokens.toLocaleString()}</div>
          <span className="badge-glow badge-violet">Estimated</span>
        </div>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}>
            <span>Mean Latency</span><Zap size={15} color="#10b981" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{avgLatency} ms</div>
          <span className="badge-glow badge-emerald">Optimal</span>
        </div>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}>
            <span>Session Spend</span><DollarSign size={15} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>${totalCost.toFixed(4)}</div>
          <span className="badge-glow badge-amber">Token Cost</span>
        </div>
      </div>

      <div className="glass-panel">
        <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10 }}>Token Throughput per Inference Call</div>
        <svg viewBox="0 0 760 150" style={{ width: "100%", height: "auto", background: "#040814", borderRadius: 12, border: "1px solid rgba(56,189,248,0.16)" }}>
          {recent.length === 0 ? (
            <text x="380" y="78" textAnchor="middle" fill="#64748b" fontSize="13">
              Run any AI module (Swarm, RAG, Code Studio, Arena, Workflow) to stream telemetry.
            </text>
          ) : (
            recent.map((ev, i) => {
              const barW = 36;
              const x = 30 + i * 50;
              const h = Math.max(12, (ev.tokens / maxTok) * 95);
              return (
                <g key={ev.id}>
                  <rect x={x} y={120 - h} width={barW} height={h} rx="5" fill="#00f0ff" fillOpacity="0.65" />
                  <text x={x + barW / 2} y={136} textAnchor="middle" fill="#94a3b8" fontSize="9">
                    {ev.module}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      </div>

      <div className="glass-panel">
        <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10 }}>Inference Event Stream</div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", color: "#94a3b8", borderBottom: "1px solid rgba(56,189,248,0.18)" }}>
                <th style={{ padding: 10 }}>Time</th>
                <th style={{ padding: 10 }}>Module</th>
                <th style={{ padding: 10 }}>Provider / Model</th>
                <th style={{ padding: 10 }}>Tokens</th>
                <th style={{ padding: 10 }}>Latency</th>
                <th style={{ padding: 10 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id} style={{ borderBottom: "1px solid rgba(56,189,248,0.08)" }}>
                  <td className="mono" style={{ padding: 10 }}>{ev.timestamp}</td>
                  <td style={{ padding: 10, textTransform: "uppercase" }}>{ev.module}</td>
                  <td style={{ padding: 10 }}>{ev.provider}</td>
                  <td className="mono" style={{ padding: 10 }}>{ev.tokens}</td>
                  <td className="mono" style={{ padding: 10 }}>{ev.latencyMs} ms</td>
                  <td style={{ padding: 10 }}>
                    <span className={`badge-glow ${ev.status === "OK" ? "badge-emerald" : "badge-amber"}`}>{ev.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
