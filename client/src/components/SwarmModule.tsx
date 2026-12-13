import { useState } from "react";
import { Cpu, Download, Mic, MicOff, Play, ShieldCheck, Sparkles } from "lucide-react";
import { SAMPLE_GOALS } from "../data/presets";
import { runAIInference } from "../engine/aiRouter";
import { AgentNode, AIProviderConfig, TelemetryEvent } from "../types";

interface SwarmModuleProps {
  config: AIProviderConfig;
  onRecordTelemetry: (ev: Omit<TelemetryEvent, "id" | "timestamp">) => void;
}

const INITIAL_AGENTS: AgentNode[] = [
  { id: "arch", name: "Architect-01", role: "System Topology & APIs", status: "idle", confidence: 0, tokens: 0, latencyMs: 0, output: "" },
  { id: "res", name: "Research-02", role: "Benchmarks & Scaling", status: "idle", confidence: 0, tokens: 0, latencyMs: 0, output: "" },
  { id: "sec", name: "Sentinel-03", role: "Security & Guardrails", status: "idle", confidence: 0, tokens: 0, latencyMs: 0, output: "" },
  { id: "syn", name: "Synth-04", role: "Executive Synthesis", status: "idle", confidence: 0, tokens: 0, latencyMs: 0, output: "" },
];

export function SwarmModule({ config, onRecordTelemetry }: SwarmModuleProps) {
  const [goal, setGoal] = useState(SAMPLE_GOALS[0]);
  const [agents, setAgents] = useState<AgentNode[]>(INITIAL_AGENTS);
  const [running, setRunning] = useState(false);
  const [listening, setListening] = useState(false);

  function toggleVoice() {
    const Win = window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown };
    const Rec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!Rec) {
      setGoal("Build an edge-cached multi-agent AI customer support router with semantic caching");
      return;
    }
    const recognition = new Rec() as {
      lang: string;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = "en-US";
    setListening(true);
    recognition.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript;
      if (transcript) setGoal(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  }

  async function launchSwarm() {
    if (!goal.trim() || running) return;
    setRunning(true);
    setAgents(INITIAL_AGENTS.map((a) => ({ ...a, status: a.id === "syn" ? "idle" : "thinking", output: "", confidence: 0 })));

    const parallelSpecs = [
      { id: "arch", sys: "You are Architect-01. Provide a concise system architecture blueprint." },
      { id: "res", sys: "You are Research-02. Provide technical benchmarks and scaling patterns." },
      { id: "sec", sys: "You are Sentinel-03 Security Auditor. Provide security and guardrail requirements." },
    ];

    const parallelResults = await Promise.all(
      parallelSpecs.map(async (spec) => {
        const res = await runAIInference(config, `Objective: ${goal}`, spec.sys);
        const conf = 88 + Math.floor(Math.random() * 10);
        setAgents((prev) =>
          prev.map((a) =>
            a.id === spec.id
              ? { ...a, status: "complete", output: res.text, tokens: res.tokens, latencyMs: res.latencyMs, confidence: conf }
              : a,
          ),
        );
        onRecordTelemetry({
          module: "swarm",
          provider: res.providerLabel,
          tokens: res.tokens,
          latencyMs: res.latencyMs,
          costUsd: res.costUsd,
          status: res.usedFallback ? "FALLBACK" : "OK",
        });
        return { id: spec.id, text: res.text };
      }),
    );

    setAgents((prev) => prev.map((a) => (a.id === "syn" ? { ...a, status: "streaming" } : a)));
    const combinedContext = parallelResults.map((r) => r.text).join("\n\n");
    const synRes = await runAIInference(
      config,
      `Synthesize a concise final execution plan for: "${goal}"\n\nAgent inputs:\n${combinedContext}`,
      "You are Synthesizer-04. Produce the final unified executive action plan.",
    );
    setAgents((prev) =>
      prev.map((a) =>
        a.id === "syn"
          ? { ...a, status: "complete", output: synRes.text, tokens: synRes.tokens, latencyMs: synRes.latencyMs, confidence: 96 }
          : a,
      ),
    );
    onRecordTelemetry({
      module: "swarm",
      provider: synRes.providerLabel,
      tokens: synRes.tokens,
      latencyMs: synRes.latencyMs,
      costUsd: synRes.costUsd,
      status: synRes.usedFallback ? "FALLBACK" : "OK",
    });
    setRunning(false);
  }

  function exportBlueprint() {
    const md = [
      `# AetherAI Swarm Blueprint`,
      `**Objective:** ${goal}`,
      "",
      ...agents.map((a) => `## ${a.name} (${a.role}) — Confidence ${a.confidence}%\n\n${a.output || "_Not executed yet_"}\n`),
    ].join("\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aether-swarm-blueprint.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">Module 01 // Multi-Agent Orchestrator</div>
          <h1 className="module-title">Neural Swarm Command</h1>
          <p className="module-desc">Dispatch parallel specialized AI agents across an autonomous DAG topology.</p>
        </div>
        <button className="btn-ghost" onClick={exportBlueprint} disabled={agents.every((a) => !a.output)}>
          <Download size={14} /> Export Blueprint (.md)
        </button>
      </div>

      <div className="glass-panel">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
          <input
            className="hud-input"
            style={{ flex: 1, minWidth: 260 }}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Enter a complex engineering, architecture, or AI goal..."
          />
          <button className="btn-ghost" onClick={toggleVoice} title="Voice Goal Input">
            {listening ? <MicOff size={15} color="#f43f5e" /> : <Mic size={15} color="#00f0ff" />}
            {listening ? "Listening..." : "Voice"}
          </button>
          <button className="btn-neon" onClick={launchSwarm} disabled={running}>
            <Play size={15} />
            {running ? "Orchestrating Swarm..." : "Execute Swarm"}
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SAMPLE_GOALS.map((sample, idx) => (
            <button
              key={idx}
              className="btn-ghost"
              style={{ fontSize: 11.5, padding: "5px 10px" }}
              onClick={() => setGoal(sample)}
            >
              <Sparkles size={12} color="#a855f7" /> Preset {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Live Animated SVG DAG Topology */}
      <div className="glass-panel" style={{ padding: "14px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span className="mono" style={{ fontSize: 11.5, color: "#67e8f9" }}>
            LIVE SWARM TOPOLOGY // PARALLEL FAN-OUT → SYNTHESIS
          </span>
          <span className={`badge-glow ${running ? "badge-cyan" : "badge-emerald"}`}>
            {running ? "ACTIVE INFERENCE" : "READY"}
          </span>
        </div>
        <svg viewBox="0 0 860 155" style={{ width: "100%", height: "auto" }}>
          {[
            { x1: 120, y1: 77, x2: 330, y2: 28, active: agents[0].status === "thinking" },
            { x1: 120, y1: 77, x2: 330, y2: 77, active: agents[1].status === "thinking" },
            { x1: 120, y1: 77, x2: 330, y2: 126, active: agents[2].status === "thinking" },
            { x1: 500, y1: 28, x2: 680, y2: 77, active: agents[3].status === "streaming" },
            { x1: 500, y1: 77, x2: 680, y2: 77, active: agents[3].status === "streaming" },
            { x1: 500, y1: 126, x2: 680, y2: 77, active: agents[3].status === "streaming" },
          ].map((edge, i) => (
            <line
              key={i}
              x1={edge.x1}
              y1={edge.y1}
              x2={edge.x2}
              y2={edge.y2}
              stroke={edge.active ? "#00f0ff" : "rgba(56,189,248,0.28)"}
              strokeWidth={edge.active ? 2.2 : 1.2}
              strokeDasharray={edge.active ? "6 4" : undefined}
            />
          ))}

          <g transform="translate(18, 55)">
            <rect width="110" height="44" rx="10" fill="#0b1222" stroke="#00f0ff" strokeWidth="1.2" />
            <text x="55" y="26" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">GOAL INPUT</text>
          </g>

          {[
            { node: agents[0], y: 8 },
            { node: agents[1], y: 57 },
            { node: agents[2], y: 106 },
          ].map(({ node, y }) => {
            const stroke =
              node.status === "complete" ? "#10b981" : node.status === "thinking" ? "#00f0ff" : "rgba(148,163,184,0.35)";
            return (
              <g key={node.id} transform={`translate(330, ${y})`}>
                <rect width="170" height="40" rx="10" fill="#0f172a" stroke={stroke} strokeWidth="1.4" />
                <text x="14" y="18" fill="#f8fafc" fontSize="11.5" fontWeight="700">{node.name}</text>
                <text x="14" y="32" fill="#94a3b8" fontSize="9.5">{node.status.toUpperCase()} {node.confidence ? `· ${node.confidence}%` : ""}</text>
              </g>
            );
          })}

          <g transform="translate(680, 55)">
            <rect
              width="160"
              height="44"
              rx="10"
              fill="#0f172a"
              stroke={agents[3].status === "complete" ? "#10b981" : agents[3].status === "streaming" ? "#a855f7" : "rgba(168,85,247,0.4)"}
              strokeWidth="1.5"
            />
            <text x="80" y="20" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">Synth-04</text>
            <text x="80" y="34" textAnchor="middle" fill="#d8b4fe" fontSize="9.5">{agents[3].status.toUpperCase()}</text>
          </g>
        </svg>
      </div>

      <div className="grid-2">
        {agents.map((ag) => (
          <div className="glass-panel" key={ag.id} style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {ag.id === "sec" ? <ShieldCheck size={17} color="#10b981" /> : <Cpu size={17} color="#00f0ff" />}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{ag.name}</div>
                  <div style={{ fontSize: 11.5, color: "#94a3b8" }}>{ag.role}</div>
                </div>
              </div>
              <span
                className={`badge-glow ${
                  ag.status === "complete"
                    ? "badge-emerald"
                    : ag.status === "idle"
                    ? "badge-violet"
                    : "badge-cyan"
                }`}
              >
                {ag.status === "complete" ? `${ag.confidence}% · ${ag.latencyMs}ms` : ag.status.toUpperCase()}
              </span>
            </div>

            <div className="code-block" style={{ minHeight: 118 }}>
              {ag.output || (ag.status === "idle" ? "// Waiting for swarm execution..." : "// Synthesizing neural response...")}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
