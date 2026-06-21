import { useState } from "react";

interface SummarizeResult {
  summary: string;
  chain_used: "stuff" | "map_reduce";
  word_count_in: number;
  word_count_out: number;
}

export default function App() {
  const [text, setText] = useState<string>("");
  const [result, setResult] = useState<SummarizeResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  async function handleSummarize(): Promise<void> {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("http://localhost:8000/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("Server error. Check your API key.");
      const data: SummarizeResult = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  const reduction = result
    ? Math.round((1 - result.word_count_out / result.word_count_in) * 100)
    : 0;

  return (
    <div
      style={{
        maxWidth: 720,
        margin: "40px auto",
        padding: "0 20px",
        fontFamily: "sans-serif",
      }}
    >
      <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4 }}>
        Text Summarizer
      </h1>
      <p style={{ color: "#666", marginBottom: 24, fontSize: 14 }}>
        Powered by LangChain + GPT-4o mini
      </p>

      <textarea
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste your text here..."
        style={{
          width: "100%",
          padding: 12,
          fontSize: 14,
          border: "1px solid #ddd",
          borderRadius: 8,
          resize: "vertical",
          boxSizing: "border-box",
          fontFamily: "inherit",
          lineHeight: 1.6,
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          margin: "10px 0 16px",
        }}
      >
        <span style={{ fontSize: 13, color: "#888" }}>{wordCount} words</span>
        <button
          onClick={handleSummarize}
          disabled={loading || !text.trim()}
          style={{
            background: loading ? "#aaa" : "#185FA5",
            color: "#fff",
            border: "none",
            padding: "9px 24px",
            borderRadius: 8,
            fontSize: 14,
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Summarizing..." : "Summarize"}
        </button>
      </div>

      {error && (
        <div
          style={{
            background: "#fff0f0",
            border: "1px solid #fcc",
            borderRadius: 8,
            padding: 12,
            color: "#c00",
            fontSize: 14,
          }}
        >
          {error}
        </div>
      )}

      {result && (
        <div
          style={{
            background: "#f8f9fa",
            border: "1px solid #e0e0e0",
            borderRadius: 8,
            padding: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <span style={{ fontWeight: 500, fontSize: 14 }}>Summary</span>
            <span
              style={{
                fontSize: 12,
                background: "#e8f4e8",
                color: "#2d6a2d",
                padding: "2px 10px",
                borderRadius: 20,
              }}
            >
              {result.chain_used} chain · {reduction}% reduction
            </span>
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7 }}>
            {result.summary}
          </p>
          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid #e0e0e0",
              display: "flex",
              gap: 24,
              fontSize: 13,
              color: "#666",
            }}
          >
            <span>
              Input: <strong>{result.word_count_in} words</strong>
            </span>
            <span>
              Output: <strong>{result.word_count_out} words</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
