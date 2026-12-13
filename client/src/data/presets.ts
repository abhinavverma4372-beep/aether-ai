import { RagDocument, WorkflowNode } from "../types";

export const SAMPLE_GOALS = [
  "Design a distributed real-time RAG + Multi-Agent customer support platform under 150ms latency",
  "Audit and optimize a high-traffic Node.js + PostgreSQL checkout pipeline for 10k RPS",
  "Architect an autonomous AI code review & security scanning CI/CD workflow",
];

export const INITIAL_RAG_DOCS: RagDocument[] = [
  {
    id: "doc-1",
    title: "Aether Hybrid RAG Architecture Spec",
    category: "Architecture",
    addedAt: "2026-12-13",
    content:
      "Hybrid retrieval combines sparse BM25 lexical matching with dense vector cosine similarity. Reciprocal Rank Fusion merges top candidates before re-ranking. Chunk sizes of 250 to 400 tokens with 15% overlap preserve cross-sentence context. Semantic caching in Redis reduces repeat query latency below 25ms.",
  },
  {
    id: "doc-2",
    title: "Multi-Agent Guardrails & Token Routing",
    category: "Safety & Ops",
    addedAt: "2026-12-12",
    content:
      "Model routing sends intent classification and JSON extraction to Flash models while reserving reasoning models for multi-step planning. All untrusted RAG documents must be sandboxed inside explicit context delimiters to prevent indirect prompt injection. Token quotas and circuit breakers enforce predictable cloud spend.",
  },
  {
    id: "doc-3",
    title: "PostgreSQL & Prisma Scaling Playbook",
    category: "Database",
    addedAt: "2026-12-11",
    content:
      "Composite B-tree indexes should place equality predicates before range filters. Connection pooling with PgBouncer prevents socket exhaustion under serverless bursts. Cursor pagination outperforms high-offset LIMIT queries on tables exceeding one million rows.",
  },
];

export const SAMPLE_CODE_AUDIT = `async function processCheckout(userId: any, items: any[]) {
  const apiKey = "sk-live-demo-9812731923";
  let query = \`SELECT * FROM orders WHERE user_id = \${userId}\`;
  const res = await fetch("https://payments.example.com/charge");
  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < items.length; j++) {
      if (items[i].id === items[j].id) console.log(items[i]);
    }
  }
  return eval("res.status");
}`;

export const INITIAL_WORKFLOW_NODES: WorkflowNode[] = [
  {
    id: "n1",
    kind: "trigger",
    title: "Webhook / User Prompt",
    subtitle: "Ingests incoming task payload",
    promptTemplate: "Analyze incoming product engineering brief and extract key constraints.",
    x: 40,
    y: 120,
    status: "idle",
  },
  {
    id: "n2",
    kind: "rag",
    title: "Semantic RAG Retriever",
    subtitle: "Top-K cosine lookup from Vault",
    promptTemplate: "Retrieve relevant architecture & security guardrails from indexed knowledge base.",
    x: 260,
    y: 50,
    status: "idle",
  },
  {
    id: "n3",
    kind: "llm",
    title: "Neural Planner LLM",
    subtitle: "Synthesizes step-by-step plan",
    promptTemplate: "Generate an executable technical blueprint grounded in retrieved context.",
    x: 260,
    y: 195,
    status: "idle",
  },
  {
    id: "n4",
    kind: "guardrail",
    title: "Safety & Schema Critic",
    subtitle: "Validates JSON & policy rules",
    promptTemplate: "Verify output adheres to security constraints, latency budget, and structured schema.",
    x: 500,
    y: 120,
    status: "idle",
  },
  {
    id: "n5",
    kind: "export",
    title: "Action Dispatch / Export",
    subtitle: "Streams final artifact & logs",
    promptTemplate: "Format verified response as Markdown and emit telemetry metrics.",
    x: 720,
    y: 120,
    status: "idle",
  },
];
