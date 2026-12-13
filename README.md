# AetherAI — Autonomous Neural Command Center

A futuristic, cyber-glass **Multi-Agent AI Command Center & Neural Workspace** combining autonomous agent orchestration, client-side semantic vector RAG, static + AI code security auditing, prompt A/B evaluation, visual workflow pipelines, and multi-provider inference routing.

**Live Demo:** https://abhinavverma4372-beep.github.io/aether-ai/

## Core Modules

1. **Multi-Agent Swarm Command:** Parallel fan-out across Architect, Research, and Sentinel Security agents followed by Executive Synthesis, rendered over a live animated SVG DAG topology with optional Web Speech voice input and Markdown export.
2. **Semantic RAG Knowledge Vault:** Pure-TypeScript TF-IDF & bigram vector embeddings, 2D embedding constellation visualization, `.txt`/`.md`/`.json` ingestion, and cosine-similarity grounded Q&A.
3. **AI Code & Architecture Studio:** AST/heuristic security scanner (`eval`, XSS, hardcoded secrets, SQL interpolation), Big-O estimation, maintainability scoring, refactored output, and generated unit-test specs.
4. **Prompt A/B Arena:** Side-by-side prompt benchmarking across temperature settings with an automated 5-axis SVG Evaluation Radar.
5. **Visual AI Workflow Pipeline:** Interactive 5-node DAG execution canvas (`Trigger -> RAG -> Planner -> Critic -> Export`) with JSON export.
6. **Neural Telemetry Console:** Live session latency, token throughput charts, cost tracking, and inference event stream.

## Multi-Provider AI Integration

- **Zero-Key Neural Engine** out of the box (works immediately with no API key)
- **Google Gemini API** (BYO Key in UI or server `.env`)
- **OpenAI API** (BYO Key in UI or server `.env`)
- **Local Ollama / OpenAI-Compatible Endpoints**

## Local Setup

```bash
# Frontend
cd client
npm install
npm run dev

# Backend AI Router Proxy (optional for server-side API keys)
cd server
npm install
npm run dev
```
