export type StudioModule =
  | "swarm"
  | "rag"
  | "code"
  | "arena"
  | "workflow"
  | "telemetry";

export type AIProviderId = "local-neural" | "gemini" | "openai" | "ollama";

export interface AIProviderConfig {
  provider: AIProviderId;
  model: string;
  apiKey: string;
  customEndpoint: string;
  temperature: number;
  maxTokens: number;
}

export interface AgentNode {
  id: string;
  name: string;
  role: string;
  status: "idle" | "thinking" | "streaming" | "complete";
  confidence: number;
  tokens: number;
  latencyMs: number;
  output: string;
}

export interface RagDocument {
  id: string;
  title: string;
  category: string;
  content: string;
  addedAt: string;
}

export interface RagChunk {
  id: string;
  docId: string;
  docTitle: string;
  index: number;
  text: string;
  vec: Map<string, number>;
  x: number;
  y: number;
}

export interface RagHit {
  chunk: RagChunk;
  score: number;
}

export interface CodeFinding {
  severity: "critical" | "warning" | "info";
  title: string;
  lineHint: string;
  recommendation: string;
}

export interface CodeAuditResult {
  language: string;
  complexityScore: number;
  bigO: string;
  securityScore: number;
  maintainability: number;
  findings: CodeFinding[];
  refactoredSnippet: string;
  generatedTests: string;
}

export interface WorkflowNode {
  id: string;
  kind: "trigger" | "llm" | "rag" | "guardrail" | "export";
  title: string;
  subtitle: string;
  promptTemplate: string;
  x: number;
  y: number;
  status: "idle" | "running" | "done";
  lastOutput?: string;
}

export interface TelemetryEvent {
  id: number;
  timestamp: string;
  module: StudioModule;
  provider: string;
  tokens: number;
  latencyMs: number;
  costUsd: number;
  status: "OK" | "FALLBACK";
}
