import { ChangeEvent, useMemo, useState } from "react";
import { Database, FileUp, Plus, Search } from "lucide-react";
import { INITIAL_RAG_DOCS } from "../data/presets";
import { runAIInference } from "../engine/aiRouter";
import { buildVectorIndex, semanticSearch } from "../engine/ragEngine";
import { AIProviderConfig, RagDocument, RagHit, TelemetryEvent } from "../types";

interface RagVaultModuleProps {
  config: AIProviderConfig;
  onRecordTelemetry: (ev: Omit<TelemetryEvent, "id" | "timestamp">) => void;
}

export function RagVaultModule({ config, onRecordTelemetry }: RagVaultModuleProps) {
  const [docs, setDocs] = useState<RagDocument[]>(INITIAL_RAG_DOCS);
  const [query, setQuery] = useState("How does hybrid RAG prevent prompt injection and reduce latency?");
  const [hits, setHits] = useState<RagHit[]>([]);
  const [queryPt, setQueryPt] = useState<{ x: number; y: number } | null>(null);
  const [answer, setAnswer] = useState("");
  const [searching, setSearching] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");

  const index = useMemo(() => buildVectorIndex(docs), [docs]);

  async function handleSearch() {
    if (!query.trim()) return;
    setSearching(true);
    const { hits: topHits, queryPoint } = semanticSearch(query, index, 4);
    setHits(topHits);
    setQueryPt(queryPoint);

    const contextText = topHits
      .map((h, i) => `[Source ${i + 1}: ${h.chunk.docTitle} | score=${h.score}] ${h.chunk.text}`)
      .join("\n");
    const res = await runAIInference(
      config,
      `Answer the question strictly using these retrieved vector chunks:\n${contextText}\n\nQuestion: ${query}`,
      "You are AetherAI Grounded RAG Synthesizer. Cite sources [Source 1], [Source 2].",
    );
    setAnswer(res.text);
    onRecordTelemetry({
      module: "rag",
      provider: res.providerLabel,
      tokens: res.tokens,
      latencyMs: res.latencyMs,
      costUsd: res.costUsd,
      status: res.usedFallback ? "FALLBACK" : "OK",
    });
    setSearching(false);
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "").slice(0, 12000);
      if (!content.trim()) return;
      setDocs((prev) => [
        {
          id: `doc-${Date.now()}`,
          title: file.name,
          category: "Uploaded File",
          content,
          addedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
    };
    reader.readAsText(file);
  }

  function addCustomDoc() {
    if (!newTitle.trim() || !newBody.trim()) return;
    setDocs((prev) => [
      {
        id: `doc-${Date.now()}`,
        title: newTitle.trim(),
        category: "Custom Note",
        content: newBody.trim(),
        addedAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setNewTitle("");
    setNewBody("");
  }

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">Module 02 // Client-Side Vector Store</div>
          <h1 className="module-title">Semantic RAG Knowledge Vault</h1>
          <p className="module-desc">
            Real TF-IDF &amp; bigram vector embeddings, 2D embedding constellation map, and cosine similarity retrieval.
          </p>
        </div>
        <span className="badge-glow badge-cyan">
          <Database size={13} /> {docs.length} Docs · {index.chunks.length} Vector Chunks
        </span>
      </div>

      <div className="glass-panel">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            className="hud-input"
            style={{ flex: 1, minWidth: 260 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a natural-language question across your knowledge base..."
          />
          <button className="btn-neon" onClick={handleSearch} disabled={searching}>
            <Search size={15} /> {searching ? "Searching Vectors..." : "Semantic Query"}
          </button>
        </div>
      </div>

      <div className="grid-2">
        {/* 2D Vector Embedding Map */}
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>2D Vector Embedding Constellation</div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>Document chunks projected in semantic space</div>
            </div>
            <span className="badge-glow badge-violet">COSINE SPACE</span>
          </div>
          <svg viewBox="0 0 100 100" style={{ width: "100%", height: 240, background: "#040814", borderRadius: 12, border: "1px solid rgba(56,189,248,0.18)" }}>
            <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(56,189,248,0.08)" strokeWidth="0.4" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(56,189,248,0.08)" strokeWidth="0.4" />

            {queryPt &&
              hits.map((h) => (
                <line
                  key={`l-${h.chunk.id}`}
                  x1={queryPt.x}
                  y1={queryPt.y}
                  x2={h.chunk.x}
                  y2={h.chunk.y}
                  stroke="#00f0ff"
                  strokeOpacity={Math.max(0.25, h.score)}
                  strokeWidth="0.6"
                  strokeDasharray="1.5 1"
                />
              ))}

            {index.chunks.map((c) => {
              const isHit = hits.some((h) => h.chunk.id === c.id);
              return (
                <g key={c.id}>
                  <circle cx={c.x} cy={c.y} r={isHit ? 2.4 : 1.5} fill={isHit ? "#10b981" : "#64748b"} />
                  {isHit && (
                    <text x={c.x + 2.5} y={c.y + 1} fill="#6ee7b7" fontSize="3.2">
                      {c.docTitle.slice(0, 14)}
                    </text>
                  )}
                </g>
              );
            })}

            {queryPt && (
              <g>
                <circle cx={queryPt.x} cy={queryPt.y} r="3" fill="#00f0ff" fillOpacity="0.3" />
                <circle cx={queryPt.x} cy={queryPt.y} r="1.7" fill="#00f0ff" />
                <text x={queryPt.x + 2.5} y={queryPt.y - 1.5} fill="#67e8f9" fontSize="3.6" fontWeight="700">
                  QUERY
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Grounded Answer + Top-K Chunks */}
        <div className="glass-panel" style={{ marginBottom: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>Grounded AI Synthesis &amp; Top-K Citations</div>
          <div className="code-block" style={{ minHeight: 120, marginBottom: 12 }}>
            {answer || "// Run a semantic query to retrieve top matching chunks and synthesize a cited response."}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {hits.map((h, i) => (
              <div
                key={h.chunk.id}
                style={{
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: "rgba(6, 11, 23, 0.8)",
                  border: "1px solid rgba(56, 189, 248, 0.14)",
                  fontSize: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <b style={{ color: "#67e8f9" }}>
                    [{i + 1}] {h.chunk.docTitle}
                  </b>
                  <span className="badge-glow badge-emerald">sim: {h.score.toFixed(3)}</span>
                </div>
                <div style={{ color: "#cbd5e1" }}>{h.chunk.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ingest Knowledge */}
      <div className="glass-panel" style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Ingest Documents into Vector Vault</div>
          <label className="btn-ghost" style={{ cursor: "pointer" }}>
            <FileUp size={14} /> Upload .txt / .md / .json
            <input type="file" accept=".txt,.md,.json,.csv" onChange={handleFileUpload} style={{ display: "none" }} />
          </label>
        </div>
        <div className="grid-2">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="hud-input" placeholder="Document title..." value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            <textarea className="hud-textarea" placeholder="Paste technical docs, notes, or specs to vectorize..." value={newBody} onChange={(e) => setNewBody(e.target.value)} />
            <button className="btn-neon" style={{ width: "fit-content" }} onClick={addCustomDoc}>
              <Plus size={14} /> Index Document
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {docs.map((d) => (
              <div
                key={d.id}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "rgba(6, 11, 23, 0.72)",
                  border: "1px solid rgba(56, 189, 248, 0.14)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <b>{d.title}</b>
                  <span className="badge-glow badge-violet">{d.category}</span>
                </div>
                <div style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 4 }}>{d.content.slice(0, 110)}...</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
