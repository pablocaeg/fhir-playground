"use client";

import { useState } from "react";
import { parseHL7 } from "@/lib/hl7-parser";
import { convertHL7ToFHIR, MappingLink, FieldMapping } from "@/lib/hl7-to-fhir";
import { hl7Examples } from "@/lib/hl7-examples";
import { JsonViewer } from "@/components/json-viewer";
import {
  Play,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Lightbulb,
} from "lucide-react";

function FieldMappingTable({ mappings }: { mappings: FieldMapping[] }) {
  if (mappings.length === 0) return null;
  return (
    <div className="space-y-1">
      {mappings.map((fm, i) => (
        <div key={i} className="grid grid-cols-[90px_1fr_20px_1fr] gap-2 items-center text-xs px-2 py-1.5 rounded bg-surface border border-border-subtle">
          <code className="font-mono font-semibold text-[#8250df] truncate">{fm.hl7Field}</code>
          <span className="text-muted truncate">{fm.hl7Name}</span>
          <ArrowRight className="w-3 h-3 text-muted" />
          <code className="font-mono font-semibold text-accent truncate">{fm.fhirPath}</code>
        </div>
      ))}
      {mappings.some((m) => m.notes) && (
        <div className="mt-1.5 space-y-0.5">
          {mappings.filter((m) => m.notes).map((m, i) => (
            <div key={i} className="flex items-center gap-1.5 text-xs text-muted pl-2">
              <Lightbulb className="w-3 h-3 text-warning flex-shrink-0" />
              <code className="font-mono">{m.value}</code>
              <span>— {m.notes}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TranslatorPanel() {
  const [hl7Input, setHl7Input] = useState(hl7Examples[0].message);
  const [fhirOutput, setFhirOutput] = useState<object | null>(null);
  const [mappings, setMappings] = useState<MappingLink[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);
  const [expandedMapping, setExpandedMapping] = useState<number | null>(null);

  function handleTranslate() {
    setError(null);
    setFhirOutput(null);
    setMappings([]);
    setExpandedMapping(null);
    try {
      const parsed = parseHL7(hl7Input);
      const { bundle, mappings: m } = convertHL7ToFHIR(parsed);
      setFhirOutput(bundle);
      setMappings(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Parse error");
    }
  }

  function handleExampleSelect(idx: number) {
    setHl7Input(hl7Examples[idx].message);
    setShowExamples(false);
    setFhirOutput(null);
    setMappings([]);
    setError(null);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-border flex items-center justify-between bg-white">
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowExamples(!showExamples)}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface transition-colors"
            >
              <span className="font-medium text-fg">Load example</span>
              <ChevronDown className={`w-4 h-4 text-muted transition-transform ${showExamples ? "rotate-180" : ""}`} />
            </button>
            {showExamples && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setShowExamples(false)} />
                <div className="absolute top-full left-0 mt-1 w-72 bg-white border border-border rounded-lg shadow-lg z-30 overflow-hidden">
                  {hl7Examples.map((ex, idx) => (
                    <button
                      key={ex.name}
                      onClick={() => handleExampleSelect(idx)}
                      className="w-full text-left px-4 py-2.5 hover:bg-surface transition-colors border-b border-border-subtle last:border-b-0"
                    >
                      <div className="text-sm font-medium text-fg">{ex.name}</div>
                      <div className="text-xs text-muted">{ex.messageType}</div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <button
          onClick={handleTranslate}
          className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Play className="w-4 h-4" />
          Translate
        </button>
      </div>

      {/* Split view */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border overflow-hidden">
        {/* HL7 input — always editable, prominent */}
        <div className="flex flex-col overflow-hidden">
          <div className="px-5 py-2.5 border-b border-border-subtle flex items-center justify-between">
            <span className="text-sm font-semibold text-fg">HL7 v2 Input</span>
            <span className="text-xs text-muted">Paste or edit directly</span>
          </div>
          <div className="flex-1 p-3 overflow-hidden">
            <textarea
              value={hl7Input}
              onChange={(e) => setHl7Input(e.target.value)}
              className="w-full h-full bg-surface border-2 border-border hover:border-accent/30 rounded-lg p-5 font-mono text-sm text-fg resize-none focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all leading-relaxed"
              placeholder={"Paste any HL7 v2 message here...\n\nExample:\nMSH|^~\\&|SYSTEM|HOSPITAL|EHR|...\nPID|1||12345||DOE^JOHN||19800101|M\nPV1|1|I|ICU^001"}
              spellCheck={false}
            />
          </div>
        </div>

        {/* FHIR output */}
        <div className="flex flex-col overflow-hidden">
          <div className="px-5 py-2 border-b border-border-subtle flex items-center justify-between">
            <span className="text-sm font-medium text-fg">FHIR R4 Output</span>
            {fhirOutput && (
              <span className="text-xs text-success font-medium">
                {(fhirOutput as { entry?: unknown[] }).entry?.length || 0} resources
              </span>
            )}
          </div>
          <div className="flex-1 overflow-auto p-4">
            {error && (
              <div className="p-3 bg-error-muted border border-error/20 rounded-lg text-sm text-error">
                {error}
              </div>
            )}
            {fhirOutput && <JsonViewer data={fhirOutput} maxHeight="100%" />}
            {!fhirOutput && !error && (
              <div className="flex items-center justify-center h-full text-sm text-muted">
                Click Translate to convert
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mappings — collapsed by default */}
      {mappings.length > 0 && (
        <div className="border-t border-border bg-white overflow-auto max-h-[220px]">
          <div className="px-5 py-2.5 flex items-center justify-between sticky top-0 bg-white border-b border-border-subtle z-10">
            <span className="text-sm font-medium text-fg">Field Mappings</span>
            <span className="text-xs text-muted">
              {mappings.reduce((a, m) => a + (m.fieldMappings?.length || 0), 0)} transformations
            </span>
          </div>
          <div className="px-5 py-2 space-y-1">
            {mappings.map((mapping, idx) => (
              <div key={idx} className="border border-border-subtle rounded-lg overflow-hidden">
                <button
                  onClick={() => setExpandedMapping(expandedMapping === idx ? null : idx)}
                  className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface transition-colors text-left"
                >
                  <ChevronRight className={`w-3.5 h-3.5 text-muted transition-transform ${expandedMapping === idx ? "rotate-90" : ""}`} />
                  <code className="text-xs font-mono font-semibold text-[#8250df]">{mapping.sourceSegment}</code>
                  <ArrowRight className="w-3 h-3 text-muted" />
                  <code className="text-xs font-mono font-semibold text-accent">{mapping.targetResource}</code>
                  <span className="text-xs text-muted ml-auto">{mapping.fieldMappings?.length || 0} fields</span>
                </button>
                {expandedMapping === idx && mapping.fieldMappings && (
                  <div className="px-3 pb-2 pt-1 border-t border-border-subtle bg-surface">
                    <FieldMappingTable mappings={mapping.fieldMappings} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
