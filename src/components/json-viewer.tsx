"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

interface JsonViewerProps {
  data: unknown;
  maxHeight?: string;
  showCopy?: boolean;
}

function highlightJSON(json: string): string {
  return json.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = "syntax-number";
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = "syntax-key";
          match = match.replace(/:$/, "");
          return `<span class="${cls}">${match}</span>:`;
        } else {
          cls = "syntax-string";
        }
      } else if (/true|false/.test(match)) {
        cls = "syntax-boolean";
      } else if (/null/.test(match)) {
        cls = "syntax-null";
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

export function JsonViewer({ data, maxHeight = "600px", showCopy = true }: JsonViewerProps) {
  const [copied, setCopied] = useState(false);
  const formatted = JSON.stringify(data, null, 2);
  const highlighted = highlightJSON(formatted);

  function handleCopy() {
    navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative group">
      {showCopy && (
        <button
          onClick={handleCopy}
          className="absolute top-3 right-3 p-1.5 rounded-md bg-surface border border-border text-muted hover:text-fg opacity-0 group-hover:opacity-100 transition-all z-10"
          aria-label="Copy JSON"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      )}
      <div
        className="overflow-auto rounded-lg bg-surface border border-border-subtle p-4 font-mono text-[13px] leading-6"
        style={{ maxHeight }}
      >
        <pre
          className="whitespace-pre-wrap break-words"
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      </div>
    </div>
  );
}
