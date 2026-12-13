import { useState } from "react";
import { AlertOctagon, Check, Code2, Copy, ShieldAlert, Zap } from "lucide-react";
import { SAMPLE_CODE_AUDIT } from "../data/presets";
import { runAIInference } from "../engine/aiRouter";
import { analyzeCodeLocally } from "../engine/codeAnalyzer";
import { AIProviderConfig, CodeAuditResult, TelemetryEvent } from "../types";

interface CodeStudioModuleProps {
  config: AIProviderConfig;
  onRecordTelemetry: (ev: Omit<TelemetryEvent, "id" | "timestamp">) => void;
}

export function CodeStudioModule({ config, onRecordTelemetry }: CodeStudioModuleProps) {
  const [code, setCode] = useState(SAMPLE_CODE_AUDIT);
  const [result, setResult] = useState<CodeAuditResult>(() => analyzeCodeLocally(SAMPLE_CODE_AUDIT));
  const [aiReview, setAiReview] = useState("");
  const [auditing, setAuditing] = useState(false);
  const [copied, setCopied] = useState(false);

  async function runAudit() {
    if (!code.trim()) return;
    setAuditing(true);
    const staticRes = analyzeCodeLocally(code);
    setResult(staticRes);

    const res = await runAIInference(
      config,
      `Audit this ${staticRes.language} code for security vulnerabilities, time complexity, and architecture improvements:\n\n${code}`,
      "You are AetherAI Principal Security & Code Auditor.",
    );
    setAiReview(res.text);
    onRecordTelemetry({
      module: "code",
      provider: res.providerLabel,
      tokens: res.tokens,
      latencyMs: res.latencyMs,
      costUsd: res.costUsd,
      status: res.usedFallback ? "FALLBACK" : "OK",
    });
    setAuditing(false);
  }

  function copyRefactor() {
    navigator.clipboard.writeText(result.refactoredSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">Module 03 // AST &amp; Security Intelligence</div>
          <h1 className="module-title">AI Code &amp; Architecture Studio</h1>
          <p className="module-desc">Instant vulnerability detection, Big-O complexity scoring, refactoring, and unit-test generation.</p>
        </div>
        <button className="btn-neon" onClick={runAudit} disabled={auditing}>
          <Zap size={15} /> {auditing ? "Auditing..." : "Run Deep AI Audit"}
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: 18 }}>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>Security Score</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: result.securityScore < 60 ? "#fb7185" : "#34d399" }}>
            {result.securityScore}/100
          </div>
          <span className="badge-glow badge-rose">{result.findings.filter((f) => f.severity === "critical").length} Critical</span>
        </div>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>Time Complexity</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#67e8f9" }}>{result.bigO}</div>
          <span className="badge-glow badge-cyan">Complexity Index {result.complexityScore}</span>
        </div>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>Maintainability</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#d8b4fe" }}>{result.maintainability}%</div>
          <span className="badge-glow badge-violet">{result.language}</span>
        </div>
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>Total Findings</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{result.findings.length}</div>
          <span className="badge-glow badge-amber">Static + AI</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, fontWeight: 700 }}>
            <Code2 size={16} color="#00f0ff" /> Source Code Input
          </div>
          <textarea
            className="hud-textarea mono"
            style={{ minHeight: 240, fontSize: 12.5 }}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <div style={{ marginTop: 14, fontWeight: 700, marginBottom: 8 }}>Detected Findings</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {result.findings.map((f, i) => (
              <div
                key={i}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "rgba(6, 11, 23, 0.8)",
                  border: `1px solid ${f.severity === "critical" ? "rgba(244,63,94,0.45)" : "rgba(245,158,11,0.35)"}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <b style={{ fontSize: 13, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {f.severity === "critical" ? <AlertOctagon size={14} color="#f43f5e" /> : <ShieldAlert size={14} color="#f59e0b" />}
                    {f.title}
                  </b>
                  <span className={`badge-glow ${f.severity === "critical" ? "badge-rose" : f.severity === "warning" ? "badge-amber" : "badge-cyan"}`}>
                    {f.severity.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#cbd5e1" }}>{f.recommendation}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <b style={{ fontSize: 14.5 }}>Hardened Refactor</b>
            <button className="btn-ghost" onClick={copyRefactor}>
              {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />} {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="code-block mono" style={{ marginBottom: 14 }}>{result.refactoredSnippet}</div>

          <b style={{ fontSize: 14.5, display: "block", marginBottom: 8 }}>Generated Unit Test Spec</b>
          <div className="code-block mono" style={{ marginBottom: 14 }}>{result.generatedTests}</div>

          <b style={{ fontSize: 14.5, display: "block", marginBottom: 8 }}>AI Architectural Review</b>
          <div className="code-block" style={{ minHeight: 90 }}>
            {aiReview || "// Click 'Run Deep AI Audit' for full AI synthesis alongside static checks."}
          </div>
        </div>
      </div>
    </>
  );
}
