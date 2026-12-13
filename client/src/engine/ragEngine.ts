import { RagChunk, RagDocument, RagHit } from "../types";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
  "have", "has", "had", "into", "over", "under", "about", "using", "used",
  "when", "where", "which", "will", "would", "should", "could", "your", "their",
]);

function tokenize(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  const bigrams: string[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    bigrams.push(`${words[i]}_${words[i + 1]}`);
  }
  return [...words, ...bigrams];
}

function hashCoord(str: string, seed: number): number {
  let h = seed;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 2654435761);
  }
  return ((h >>> 0) % 1000) / 1000;
}

function project2D(vec: Map<string, number>): { x: number; y: number } {
  let sx = 0;
  let sy = 0;
  let wSum = 0;
  for (const [term, w] of vec.entries()) {
    sx += w * (hashCoord(term, 17) * 2 - 1);
    sy += w * (hashCoord(term, 53) * 2 - 1);
    wSum += w;
  }
  const nx = wSum > 0 ? sx / wSum : 0;
  const ny = wSum > 0 ? sy / wSum : 0;
  return {
    x: Math.max(10, Math.min(90, 50 + nx * 65)),
    y: Math.max(12, Math.min(88, 50 + ny * 65)),
  };
}

export function buildVectorIndex(docs: RagDocument[]): { chunks: RagChunk[]; idf: Map<string, number> } {
  const rawChunks: { docId: string; docTitle: string; index: number; text: string; tokens: string[] }[] = [];

  for (const doc of docs) {
    const sentences = doc.content
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    // Group 2-3 sentences per chunk for rich semantic context
    for (let i = 0; i < sentences.length; i += 2) {
      const piece = sentences.slice(i, i + 3).join(" ");
      if (!piece) continue;
      rawChunks.push({
        docId: doc.id,
        docTitle: doc.title,
        index: rawChunks.length,
        text: piece,
        tokens: tokenize(piece),
      });
    }
  }

  const df = new Map<string, number>();
  for (const ch of rawChunks) {
    for (const term of new Set(ch.tokens)) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const nDocs = Math.max(1, rawChunks.length);
  const idf = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((nDocs + 1) / (count + 1)) + 1);
  }

  const chunks: RagChunk[] = rawChunks.map((ch) => {
    const tf = new Map<string, number>();
    for (const t of ch.tokens) tf.set(t, (tf.get(t) || 0) + 1);

    const vec = new Map<string, number>();
    let normSq = 0;
    for (const [t, f] of tf.entries()) {
      const val = (1 + Math.log(f)) * (idf.get(t) || 1);
      vec.set(t, val);
      normSq += val * val;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (const [t, val] of vec.entries()) vec.set(t, val / norm);

    const { x, y } = project2D(vec);
    return {
      id: `${ch.docId}-${ch.index}`,
      docId: ch.docId,
      docTitle: ch.docTitle,
      index: ch.index,
      text: ch.text,
      vec,
      x,
      y,
    };
  });

  return { chunks, idf };
}

export function semanticSearch(
  query: string,
  index: { chunks: RagChunk[]; idf: Map<string, number> },
  topK = 4,
): { hits: RagHit[]; queryPoint: { x: number; y: number } } {
  const qTokens = tokenize(query);
  const tf = new Map<string, number>();
  for (const t of qTokens) tf.set(t, (tf.get(t) || 0) + 1);

  const qVec = new Map<string, number>();
  let normSq = 0;
  for (const [t, f] of tf.entries()) {
    const val = (1 + Math.log(f)) * (index.idf.get(t) || 1.2);
    qVec.set(t, val);
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (const [t, val] of qVec.entries()) qVec.set(t, val / norm);

  const scored: RagHit[] = index.chunks.map((chunk) => {
    let dot = 0;
    for (const [t, qVal] of qVec.entries()) {
      const cVal = chunk.vec.get(t);
      if (cVal) dot += qVal * cVal;
    }
    return { chunk, score: Number(dot.toFixed(3)) };
  });

  scored.sort((a, b) => b.score - a.score);
  return {
    hits: scored.slice(0, topK),
    queryPoint: project2D(qVec),
  };
}
