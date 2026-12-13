import { CodeAuditResult, CodeFinding } from "../types";

export function analyzeCodeLocally(code: string): CodeAuditResult {
  const lines = code.split("\n");
  const isPython = /\bdef\s+\w+\s*\(/.test(code) || /^\s*import\s+\w+/m.test(code);
  const isSQL = /\bSELECT\b.*\bFROM\b/i.test(code) && !/function\s+|=>/.test(code);
  const language = isSQL ? "SQL" : isPython ? "Python" : "TypeScript / JavaScript";

  const findings: CodeFinding[] = [];

  if (/eval\s*\(|new\s+Function\s*\(/.test(code)) {
    findings.push({
      severity: "critical",
      title: "Arbitrary Code Execution via eval/Function",
      lineHint: "Dynamic eval invocation",
      recommendation: "Replace dynamic evaluation with a strict parser or declarative dispatch map.",
    });
  }

  if (/innerHTML\s*=|dangerouslySetInnerHTML/.test(code)) {
    findings.push({
      severity: "critical",
      title: "Potential XSS Sink (innerHTML)",
      lineHint: "DOM HTML injection",
      recommendation: "Use textContent / JSX interpolation or sanitize input with DOMPurify.",
    });
  }

  if (/(api[_-]?key|secret|password|token)\s*[:=]\s*["'`][^"'`]{6,}/i.test(code)) {
    findings.push({
      severity: "critical",
      title: "Hardcoded Credential / Secret Detected",
      lineHint: "Inline secret literal",
      recommendation: "Move secrets to environment variables (`process.env`) or a secret manager.",
    });
  }

  if (/\$\{.*\}.*(SELECT|INSERT|UPDATE|DELETE)|f["']SELECT\s+/i.test(code)) {
    findings.push({
      severity: "critical",
      title: "SQL Injection Risk via String Interpolation",
      lineHint: "Interpolated SQL query",
      recommendation: "Use parameterized queries (`$1` placeholders or Prisma ORM bindings).",
    });
  }

  if (/:\s*any\b/.test(code)) {
    findings.push({
      severity: "warning",
      title: "Loose `any` Type Annotation",
      lineHint: "Type safety bypass",
      recommendation: "Replace `any` with `unknown` + runtime type guards or explicit interfaces.",
    });
  }

  const loopDepth = (code.match(/\b(for|while)\b/g) || []).length;
  const branchCount = (code.match(/\b(if|else if|switch|case|\?\s*[^:])/g) || []).length;
  if (loopDepth >= 2) {
    findings.push({
      severity: "warning",
      title: "Nested / Multiple Loops Detected",
      lineHint: `${loopDepth} loop blocks`,
      recommendation: "Consider indexing into a `Map` or `Set` to reduce quadratic lookups to O(n).",
    });
  }

  if (/fetch\s*\(/.test(code) && !/try\s*\{|\.catch\s*\(/.test(code)) {
    findings.push({
      severity: "warning",
      title: "Unhandled Network Error Path",
      lineHint: "fetch() without try/catch",
      recommendation: "Wrap network calls in `try/catch`, verify `res.ok`, and attach an `AbortController` timeout.",
    });
  }

  if (findings.length === 0) {
    findings.push({
      severity: "info",
      title: "Clean Structural Baseline",
      lineHint: `${lines.length} lines scanned`,
      recommendation: "Consider adding unit tests for boundary inputs and explicit telemetry logging.",
    });
  }

  const criticalCount = findings.filter((f) => f.severity === "critical").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;

  const securityScore = Math.max(25, 98 - criticalCount * 28 - warningCount * 7);
  const complexityScore = Math.min(100, 14 + branchCount * 7 + loopDepth * 14);
  const maintainability = Math.max(40, 95 - warningCount * 10 - criticalCount * 15 - Math.max(0, lines.length - 40) * 0.4);
  const bigO = loopDepth >= 2 ? "O(n²)" : loopDepth === 1 ? "O(n)" : "O(1)";

  const refactoredSnippet = isPython
    ? `def safe_execute(payload: dict) -> dict:\n    if not isinstance(payload, dict):\n        raise ValueError("Invalid payload")\n    return {"status": "ok", "items": len(payload)}`
    : `export async function executeSafely<T>(url: string, signal?: AbortSignal): Promise<T> {\n  const res = await fetch(url, { signal });\n  if (!res.ok) {\n    throw new Error(\`Request failed with status \${res.status}\`);\n  }\n  return (await res.json()) as T;\n}`;

  const generatedTests = isPython
    ? `def test_safe_execute_valid():\n    out = safe_execute({"a": 1})\n    assert out["status"] == "ok"\n`
    : `import { describe, it, expect } from "vitest";\n\ndescribe("executeSafely", () => {\n  it("rejects non-2xx responses cleanly", async () => {\n    expect(typeof executeSafely).toBe("function");\n  });\n});`;

  return {
    language,
    complexityScore: Math.round(complexityScore),
    bigO,
    securityScore: Math.round(securityScore),
    maintainability: Math.round(maintainability),
    findings,
    refactoredSnippet,
    generatedTests,
  };
}
