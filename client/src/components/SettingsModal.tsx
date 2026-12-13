import { KeyRound, X } from "lucide-react";
import { AIProviderConfig, AIProviderId } from "../types";

interface SettingsModalProps {
  config: AIProviderConfig;
  onChange: (next: AIProviderConfig) => void;
  onClose: () => void;
}

export function SettingsModal({ config, onChange, onClose }: SettingsModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-hud" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 16 }}>
            <KeyRound size={17} color="#00f0ff" /> AI Provider &amp; Neural Router Config
          </div>
          <button className="btn-ghost" style={{ padding: 6 }} onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>Inference Provider</label>
        <select
          className="hud-select"
          style={{ marginBottom: 12 }}
          value={config.provider}
          onChange={(e) => {
            const p = e.target.value as AIProviderId;
            const defaultModel =
              p === "gemini" ? "gemini-2.5-flash" : p === "openai" ? "gpt-4o-mini" : p === "ollama" ? "llama3.2" : "aether-neural-v2";
            onChange({ ...config, provider: p, model: defaultModel });
          }}
        >
          <option value="local-neural">Aether Neural Engine (Built-in Zero-Key)</option>
          <option value="gemini">Google Gemini API (BYO Key)</option>
          <option value="openai">OpenAI API (BYO Key)</option>
          <option value="ollama">Local Ollama / OpenAI-Compatible Endpoint</option>
        </select>

        <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>Model ID</label>
        <input
          className="hud-input"
          style={{ marginBottom: 12 }}
          value={config.model}
          onChange={(e) => onChange({ ...config, model: e.target.value })}
        />

        {(config.provider === "gemini" || config.provider === "openai") && (
          <>
            <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>
              API Key (kept in browser memory/session only)
            </label>
            <input
              type="password"
              className="hud-input"
              style={{ marginBottom: 12 }}
              placeholder={config.provider === "gemini" ? "AIza..." : "sk-..."}
              value={config.apiKey}
              onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
            />
          </>
        )}

        {config.provider === "ollama" && (
          <>
            <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>Endpoint Base URL</label>
            <input
              className="hud-input"
              style={{ marginBottom: 12 }}
              value={config.customEndpoint}
              onChange={(e) => onChange({ ...config, customEndpoint: e.target.value })}
            />
          </>
        )}

        <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>
          Temperature: {config.temperature.toFixed(1)}
        </label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={config.temperature}
          onChange={(e) => onChange({ ...config, temperature: Number(e.target.value) })}
          style={{ width: "100%", marginBottom: 16 }}
        />

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button className="btn-neon" onClick={onClose}>
            Apply Configuration
          </button>
        </div>
      </div>
    </div>
  );
}
