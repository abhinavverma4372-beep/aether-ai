import { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  Code2,
  Command,
  Cpu,
  Database,
  FlaskConical,
  Settings,
  Workflow,
} from "lucide-react";
import { ArenaModule } from "./components/ArenaModule";
import { CodeStudioModule } from "./components/CodeStudioModule";
import { NeuralCanvas } from "./components/NeuralCanvas";
import { RagVaultModule } from "./components/RagVaultModule";
import { SettingsModal } from "./components/SettingsModal";
import { SwarmModule } from "./components/SwarmModule";
import { TelemetryModule } from "./components/TelemetryModule";
import { WorkflowModule } from "./components/WorkflowModule";
import { AIProviderConfig, StudioModule, TelemetryEvent } from "./types";

const MODULES: { id: StudioModule; label: string; kbd: string; icon: typeof Bot }[] = [
  { id: "swarm", label: "Multi-Agent Swarm", kbd: "1", icon: Bot },
  { id: "rag", label: "Semantic RAG Vault", kbd: "2", icon: Database },
  { id: "code", label: "Code & Sec Studio", kbd: "3", icon: Code2 },
  { id: "arena", label: "Prompt A/B Arena", kbd: "4", icon: FlaskConical },
  { id: "workflow", label: "Workflow Builder", kbd: "5", icon: Workflow },
  { id: "telemetry", label: "Neural Telemetry", kbd: "6", icon: Activity },
];

export function App() {
  const [active, setActive] = useState<StudioModule>("swarm");
  const [showSettings, setShowSettings] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");

  const [config, setConfig] = useState<AIProviderConfig>({
    provider: "local-neural",
    model: "aether-neural-v2",
    apiKey: "",
    customEndpoint: "http://localhost:11434/v1",
    temperature: 0.4,
    maxTokens: 1024,
  });

  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>([
    {
      id: 1,
      timestamp: "22:30:12",
      module: "swarm",
      provider: "Aether Neural Engine",
      tokens: 412,
      latencyMs: 310,
      costUsd: 0,
      status: "OK",
    },
    {
      id: 2,
      timestamp: "22:31:04",
      module: "rag",
      provider: "Aether Neural Engine",
      tokens: 286,
      latencyMs: 184,
      costUsd: 0,
      status: "OK",
    },
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowPalette((v) => !v);
      } else if (e.key === "Escape") {
        setShowPalette(false);
        setShowSettings(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function recordTelemetry(ev: Omit<TelemetryEvent, "id" | "timestamp">) {
    const ts = new Date().toTimeString().slice(0, 8);
    setTelemetry((prev) => [{ id: prev.length + 1, timestamp: ts, ...ev }, ...prev]);
  }

  return (
    <>
      <NeuralCanvas />
      <div className="hud-grid-overlay" />

      <div className="hud-shell">
        <aside className="hud-sidebar">
          <div>
            <div className="brand-box">
              <div className="brand-tag">
                <span className="pulse-dot" /> SYS.ONLINE // v2.4
              </div>
              <div className="brand-title">AetherAI</div>
              <div className="brand-sub">Autonomous Neural Cockpit</div>
            </div>

            <nav className="nav-stack">
              {MODULES.map(({ id, label, kbd, icon: Icon }) => (
                <button
                  key={id}
                  className={`nav-btn ${active === id ? "active" : ""}`}
                  onClick={() => setActive(id)}
                >
                  <span className="nav-left">
                    <Icon size={16} />
                    <span>{label}</span>
                  </span>
                  <span className="nav-kbd mono">{kbd}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="sidebar-status">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "#94a3b8" }}>Active Router</span>
              <span className="mono" style={{ color: "#67e8f9" }}>{config.provider}</span>
            </div>
            <div style={{ color: "#cbd5e1", fontSize: 11, marginBottom: 10 }} className="mono">
              {config.model}
            </div>
            <button className="btn-ghost" style={{ width: "100%", justifyContent: "center" }} onClick={() => setShowSettings(true)}>
              <Settings size={14} /> Configure AI Keys
            </button>
          </div>
        </aside>

        <div className="hud-main">
          <header className="hud-topbar">
            <button className="cmd-trigger" onClick={() => setShowPalette(true)}>
              <Command size={14} color="#00f0ff" />
              <span>Jump to module or command...</span>
              <span className="nav-kbd mono">Ctrl+K</span>
            </button>

            <div className="topbar-right">
              <span className="hud-chip mono">
                <Cpu size={13} color="#00f0ff" />
                {telemetry[0]?.latencyMs ?? 190}ms
              </span>
              <button className="hud-chip" style={{ cursor: "pointer" }} onClick={() => setShowSettings(true)}>
                <span className="pulse-dot" />
                {config.provider === "local-neural" ? "Zero-Key Neural" : config.provider.toUpperCase()}
              </button>
            </div>
          </header>

          <main className="hud-content">
            {active === "swarm" && <SwarmModule config={config} onRecordTelemetry={recordTelemetry} />}
            {active === "rag" && <RagVaultModule config={config} onRecordTelemetry={recordTelemetry} />}
            {active === "code" && <CodeStudioModule config={config} onRecordTelemetry={recordTelemetry} />}
            {active === "arena" && <ArenaModule config={config} onRecordTelemetry={recordTelemetry} />}
            {active === "workflow" && <WorkflowModule config={config} onRecordTelemetry={recordTelemetry} />}
            {active === "telemetry" && <TelemetryModule events={telemetry} />}
          </main>
        </div>
      </div>

      {showSettings && <SettingsModal config={config} onChange={setConfig} onClose={() => setShowSettings(false)} />}

      {showPalette && (
        <div className="modal-backdrop" onClick={() => setShowPalette(false)}>
          <div className="modal-hud" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              className="hud-input"
              style={{ marginBottom: 12 }}
              placeholder="Type a module name or 'settings'..."
              value={paletteQuery}
              onChange={(e) => setPaletteQuery(e.target.value)}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {MODULES.filter((m) => m.label.toLowerCase().includes(paletteQuery.toLowerCase())).map((m) => (
                <button
                  key={m.id}
                  className="nav-btn"
                  onClick={() => {
                    setActive(m.id);
                    setShowPalette(false);
                    setPaletteQuery("");
                  }}
                >
                  <span className="nav-left">
                    <m.icon size={15} color="#00f0ff" /> {m.label}
                  </span>
                  <span className="nav-kbd mono">Module</span>
                </button>
              ))}
              <button
                className="nav-btn"
                onClick={() => {
                  setShowPalette(false);
                  setShowSettings(true);
                }}
              >
                <span className="nav-left">
                  <Settings size={15} color="#a855f7" /> Configure AI Provider / API Keys
                </span>
                <span className="nav-kbd mono">Config</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
