import "dotenv/config";
import cors from "cors";
import express from "express";

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "online",
    engine: "AetherAI Neural Router",
    providers: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
      ollama: process.env.OLLAMA_URL || "http://localhost:11434",
    },
  });
});

app.post("/api/ai/complete", async (req, res) => {
  const { provider = "gemini", model, systemPrompt, prompt, temperature = 0.4, maxTokens = 1024 } = req.body || {};
  if (!prompt) {
    return res.status(400).json({ error: "Missing prompt" });
  }

  const startedAt = Date.now();
  try {
    if (provider === "gemini") {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) return res.status(400).json({ error: "GEMINI_API_KEY not configured on server" });
      const targetModel = model || "gemini-2.5-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey}`;
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
      });
      const data = await r.json();
      if (!r.ok) return res.status(r.status).json(data);
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
      return res.json({ text, latencyMs: Date.now() - startedAt, provider, model: targetModel });
    }

    if (provider === "openai" || provider === "ollama") {
      const baseUrl =
        provider === "ollama"
          ? `${process.env.OLLAMA_URL || "http://localhost:11434"}/v1`
          : "https://api.openai.com/v1";
      const apiKey = provider === "ollama" ? "ollama" : process.env.OPENAI_API_KEY;
      if (!apiKey) return res.status(400).json({ error: "OPENAI_API_KEY not configured on server" });
      const targetModel = model || (provider === "ollama" ? "llama3.2" : "gpt-4o-mini");
      const r = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: targetModel,
          temperature,
          max_tokens: maxTokens,
          messages: [
            ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
            { role: "user", content: prompt },
          ],
        }),
      });
      const data = await r.json();
      if (!r.ok) return res.status(r.status).json(data);
      const text = data.choices?.[0]?.message?.content || "";
      return res.json({ text, latencyMs: Date.now() - startedAt, provider, model: targetModel });
    }

    return res.status(400).json({ error: `Unsupported provider: ${provider}` });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`AetherAI backend listening on http://localhost:${PORT}`);
});
