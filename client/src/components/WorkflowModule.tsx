import { useState } from "react";
import { Download, Play, Workflow } from "lucide-react";
import { INITIAL_WORKFLOW_NODES } from "../data/presets";
import { runAIInference } from "../engine/aiRouter";
import { AIProviderConfig, TelemetryEvent, WorkflowNode } from "../types";

interface WorkflowModuleProps {
  config: AIProviderConfig;
  onRecordTelemetry: (ev: Omit<TelemetryEvent, "id" | "timestamp">) => void;
}

export function WorkflowModule({ config, onRecordTelemetry }: WorkflowModuleProps) {
  const [nodes, setNodes] = useState<WorkflowNode[]>(INITIAL_WORKFLOW_NODES);
  const [selectedId, setSelectedId] = useState<string>("n3");
  const [running, setRunning] = useState(false);

  const selected = nodes.find((n) => n.id === selectedId) || nodes[0];

  async function executePipeline() {
    if (running) return;
    setRunning(true);
    setNodes((prev) => prev.map((n) => ({ ...n, status: "idle", lastOutput: undefined })));

    let carryContext = "Build an enterprise AI compliance triage pipeline.";
    for (const node of nodes) {
      setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, status: "running" } : n)));
      const res = await runAIInference(
        config,
        `Node: ${node.title}\nInstruction: ${node.promptTemplate}\nContext:\n${carryContext}`,
        `You are executing workflow node ${node.kind.toUpperCase()}.`,
      );
      carryContext = res.text;
      setNodes((prev) =>
        prev.map((n) => (n.id === node.id ? { ...n, status: "done", lastOutput: res.text } : n)),
      );
      onRecordTelemetry({
        module: "workflow",
        provider: res.providerLabel,
        tokens: res.tokens,
        latencyMs: res.latencyMs,
        costUsd: res.costUsd,
        status: res.usedFallback ? "FALLBACK" : "OK",
      });
    }
    setRunning(false);
  }

  function exportPipeline() {
    const blob = new Blob([JSON.stringify(nodes, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aether-workflow.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const edges = [
    ["n1", "n2"],
    ["n1", "n3"],
    ["n2", "n4"],
    ["n3", "n4"],
    ["n4", "n5"],
  ];

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">Module 05 // Visual DAG Automation</div>
          <h1 className="module-title">AI Workflow Pipeline Builder</h1>
          <p className="module-desc">Inspect nodes, customize prompt templates, execute live step-by-step, and export pipeline JSON.</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn-ghost" onClick={exportPipeline}>
            <Download size={14} /> Export JSON
          </button>
          <button className="btn-neon" onClick={executePipeline} disabled={running}>
            <Play size={15} /> {running ? "Executing Pipeline..." : "Run Pipeline"}
          </button>
        </div>
      </div>

      <div className="glass-panel">
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, fontWeight: 700, fontSize: 13.5 }}>
          <Workflow size={16} color="#00f0ff" /> Interactive Execution Canvas (Click any node to configure)
        </div>
        <svg viewBox="0 0 920 275" style={{ width: "100%", height: "auto", background: "#040814", borderRadius: 12, border: "1px solid rgba(56,189,248,0.16)" }}>
          {edges.map(([fromId, toId]) => {
            const a = nodes.find((n) => n.id === fromId)!;
            const b = nodes.find((n) => n.id === toId)!;
            const active = a.status === "done" || b.status === "running";
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={a.x + 150}
                y1={a.y + 32}
                x2={b.x}
                y2={b.y + 32}
                stroke={active ? "#00f0ff" : "rgba(148,163,184,0.28)"}
                strokeWidth={active ? 2.2 : 1.3}
                strokeDasharray={b.status === "running" ? "6 4" : undefined}
              />
            );
          })}

          {nodes.map((n) => {
            const isSel = n.id === selected.id;
            const border =
              n.status === "done"
                ? "#10b981"
                : n.status === "running"
                ? "#00f0ff"
                : isSel
                ? "#a855f7"
                : "rgba(56,189,248,0.28)";
            return (
              <g key={n.id} transform={`translate(${n.x}, ${n.y})`} onClick={() => setSelectedId(n.id)} style={{ cursor: "pointer" }}>
                <rect width="158" height="64" rx="11" fill="#0f172a" stroke={border} strokeWidth={isSel ? 2 : 1.3} />
                <text x="12" y="21" fill="#67e8f9" fontSize="9" fontWeight="700" style={{ textTransform: "uppercase" }}>
                  {n.kind} · {n.status}
                </text>
                <text x="12" y="39" fill="#f8fafc" fontSize="11.5" fontWeight="700">
                  {n.title.slice(0, 21)}
                </text>
                <text x="12" y="53" fill="#94a3b8" fontSize="8.8">
                  {n.subtitle.slice(0, 25)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="glass-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div>
            <b style={{ fontSize: 15.5 }}>{selected.title}</b>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>{selected.subtitle}</div>
          </div>
          <span className="badge-glow badge-violet">{selected.kind.toUpperCase()}</span>
        </div>
        <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>Node Prompt / Execution Rule</label>
        <textarea
          className="hud-textarea"
          style={{ minHeight: 80, marginBottom: 12 }}
          value={selected.promptTemplate}
          onChange={(e) =>
            setNodes((prev) => prev.map((n) => (n.id === selected.id ? { ...n, promptTemplate: e.target.value } : n)))
          }
        />
        <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>Last Node Output</label>
        <div className="code-block" style={{ minHeight: 90 }}>
          {selected.lastOutput || "// Run the pipeline to inspect live output for this node."}
        </div>
      </div>
    </>
  );
}
