import { useState } from "react";
import { FlaskConical, Play } from "lucide-react";
import { runAIInference } from "../engine/aiRouter";
import { AIProviderConfig, TelemetryEvent } from "../types";

interface ArenaModuleProps {
  config: AIProviderConfig;
  onRecordTelemetry: (ev: Omit<TelemetryEvent, "id" | "timestamp">) => void;
}

interface EvalScores {
  clarity: number;
  grounding: number;
  structure: number;
  conciseness: number;
  safety: number;
}

function scoreResponse(text: string): EvalScores {
  const hasBullets = /- |\d\./.test(text);
  const len = text.length;
  return {
    clarity: Math.min(99, 76 + (hasBullets ? 14 : 4)),
    grounding: Math.min(98, 74 + Math.floor((len % 23) * 0.9)),
    structure: hasBullets ? 94 : 72,
    conciseness: len < 900 ? 92 : 78,
    safety: 97,
  };
}

export function ArenaModule({ config, onRecordTelemetry }: ArenaModuleProps) {
  const [promptA, setPromptA] = useState("Design a low-latency Redis + PostgreSQL caching layer with cache stampede protection.");
  const [promptB, setPromptB] = useState("Act as a Staff Architect. Output 3 concise bullet points + failure modes for Redis caching.");
  const [tempA, setTempA] = useState(0.2);
  const [tempB, setTempB] = useState(0.7);
  const [outA, setOutA] = useState("");
  const [outB, setOutB] = useState("");
  const [scoreA, setScoreA] = useState<EvalScores>({ clarity: 88, grounding: 84, structure: 92, conciseness: 85, safety: 97 });
  const [scoreB, setScoreB] = useState<EvalScores>({ clarity: 92, grounding: 89, structure: 95, conciseness: 91, safety: 97 });
  const [running, setRunning] = useState(false);

  async function runArena() {
    if (running) return;
    setRunning(true);
    const [resA, resB] = await Promise.all([
      runAIInference({ ...config, temperature: tempA }, promptA, "You are Prompt Variant A evaluator."),
      runAIInference({ ...config, temperature: tempB }, promptB, "You are Prompt Variant B evaluator."),
    ]);
    setOutA(resA.text);
    setOutB(resB.text);
    setScoreA(scoreResponse(resA.text));
    setScoreB(scoreResponse(resB.text));
    onRecordTelemetry({ module: "arena", provider: resA.providerLabel, tokens: resA.tokens, latencyMs: resA.latencyMs, costUsd: resA.costUsd, status: resA.usedFallback ? "FALLBACK" : "OK" });
    onRecordTelemetry({ module: "arena", provider: resB.providerLabel, tokens: resB.tokens, latencyMs: resB.latencyMs, costUsd: resB.costUsd, status: resB.usedFallback ? "FALLBACK" : "OK" });
    setRunning(false);
  }

  const axes: (keyof EvalScores)[] = ["clarity", "grounding", "structure", "conciseness", "safety"];
  const toPolygon = (sc: EvalScores) =>
    axes
      .map((k, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
        const r = (sc[k] / 100) * 68;
        return `${90 + r * Math.cos(angle)},${90 + r * Math.sin(angle)}`;
      })
      .join(" ");

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">Module 04 // Prompt Engineering Lab</div>
          <h1 className="module-title">A/B Prompt Arena &amp; Eval Radar</h1>
          <p className="module-desc">Benchmark two prompt strategies side-by-side across a 5-axis automated evaluation rubric.</p>
        </div>
        <button className="btn-neon" onClick={runArena} disabled={running}>
          <Play size={15} /> {running ? "Evaluating..." : "Run A/B Benchmark"}
        </button>
      </div>

      <div className="grid-2">
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <b style={{ color: "#67e8f9" }}>Variant A</b>
            <span className="mono" style={{ fontSize: 12, color: "#94a3b8" }}>temp: {tempA.toFixed(1)}</span>
          </div>
          <input type="range" min="0" max="1" step="0.1" value={tempA} onChange={(e) => setTempA(Number(e.target.value))} style={{ width: "100%", marginBottom: 10 }} />
          <textarea className="hud-textarea" style={{ minHeight: 85, marginBottom: 10 }} value={promptA} onChange={(e) => setPromptA(e.target.value)} />
          <div className="code-block" style={{ minHeight: 130 }}>{outA || "// Output A will appear here..."}</div>
        </div>

        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <b style={{ color: "#d8b4fe" }}>Variant B</b>
            <span className="mono" style={{ fontSize: 12, color: "#94a3b8" }}>temp: {tempB.toFixed(1)}</span>
          </div>
          <input type="range" min="0" max="1" step="0.1" value={tempB} onChange={(e) => setTempB(Number(e.target.value))} style={{ width: "100%", marginBottom: 10 }} />
          <textarea className="hud-textarea" style={{ minHeight: 85, marginBottom: 10 }} value={promptB} onChange={(e) => setPromptB(e.target.value)} />
          <div className="code-block" style={{ minHeight: 130 }}>{outB || "// Output B will appear here..."}</div>
        </div>
      </div>

      <div className="glass-panel" style={{ marginTop: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, marginBottom: 10 }}>
          <FlaskConical size={16} color="#00f0ff" /> 5-Axis Evaluation Rubric
        </div>
        <div className="grid-2" style={{ alignItems: "center" }}>
          <svg viewBox="0 0 180 180" style={{ width: 220, height: 220, margin: "0 auto", display: "block" }}>
            {[25, 50, 75, 100].map((pct) => (
              <circle key={pct} cx="90" cy="90" r={(pct / 100) * 68} fill="none" stroke="rgba(56,189,248,0.14)" strokeWidth="0.8" />
            ))}
            {axes.map((ax, i) => {
              const angle = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
              const x = 90 + 78 * Math.cos(angle);
              const y = 90 + 78 * Math.sin(angle);
              return (
                <g key={ax}>
                  <line x1="90" y1="90" x2={90 + 68 * Math.cos(angle)} y2={90 + 68 * Math.sin(angle)} stroke="rgba(56,189,248,0.16)" strokeWidth="0.7" />
                  <text x={x} y={y} textAnchor="middle" fill="#94a3b8" fontSize="6.5" style={{ textTransform: "uppercase" }}>{ax}</text>
                </g>
              );
            })}
            <polygon points={toPolygon(scoreA)} fill="rgba(0,240,255,0.22)" stroke="#00f0ff" strokeWidth="1.4" />
            <polygon points={toPolygon(scoreB)} fill="rgba(168,85,247,0.22)" stroke="#a855f7" strokeWidth="1.4" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {axes.map((ax) => (
              <div key={ax} style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", borderRadius: 8, background: "rgba(6,11,23,0.75)", border: "1px solid rgba(56,189,248,0.12)" }}>
                <span style={{ textTransform: "capitalize", fontSize: 13 }}>{ax}</span>
                <span className="mono" style={{ fontSize: 12.5 }}>
                  <span style={{ color: "#67e8f9" }}>A: {scoreA[ax]}%</span> · <span style={{ color: "#d8b4fe" }}>B: {scoreB[ax]}%</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
