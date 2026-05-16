"use client";

import { useState } from "react";
import {
  validateResource,
  ValidationReport,
  sampleResources,
} from "@/lib/ehds-validator";
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Wrench,
} from "lucide-react";

interface BundleReport {
  type: "bundle";
  reports: { resourceType: string; id?: string; report: ValidationReport }[];
  totalPassed: number;
  totalFailed: number;
  totalRules: number;
}

function validateInput(jsonInput: string): ValidationReport | BundleReport {
  const resource = JSON.parse(jsonInput);
  if (!resource.resourceType) throw new Error("Missing 'resourceType' field");

  if (resource.resourceType === "Bundle" && Array.isArray(resource.entry)) {
    const reports = resource.entry
      .filter((e: { resource?: { resourceType?: string } }) => e.resource?.resourceType)
      .map((e: { resource: Record<string, unknown> }) => {
        const r = e.resource;
        return {
          resourceType: r.resourceType as string,
          id: r.id as string | undefined,
          report: validateResource(r),
        };
      });

    const totalPassed = reports.reduce((a: number, r: { report: ValidationReport }) => a + r.report.passed, 0);
    const totalFailed = reports.reduce((a: number, r: { report: ValidationReport }) => a + r.report.failed, 0);
    return {
      type: "bundle",
      reports,
      totalPassed,
      totalFailed,
      totalRules: totalPassed + totalFailed,
    };
  }

  return validateResource(resource);
}

function isBundleReport(r: ValidationReport | BundleReport): r is BundleReport {
  return "type" in r && r.type === "bundle";
}

export function ValidatorPanel() {
  const [jsonInput, setJsonInput] = useState(
    JSON.stringify(sampleResources[0].resource, null, 2)
  );
  const [report, setReport] = useState<ValidationReport | BundleReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);

  function handleValidate() {
    setError(null);
    setReport(null);
    try {
      setReport(validateInput(jsonInput));
    } catch (e) {
      setError(e instanceof SyntaxError ? "Invalid JSON: " + e.message : (e instanceof Error ? e.message : "Error"));
    }
  }

  function handleExampleSelect(resource: Record<string, unknown>) {
    setJsonInput(JSON.stringify(resource, null, 2));
    setShowExamples(false);
    setReport(null);
    setError(null);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-border flex items-center justify-between bg-white">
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
              <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-border rounded-lg shadow-lg z-30 overflow-hidden max-h-80 overflow-y-auto">
                {sampleResources.map((s) => (
                  <button
                    key={s.name}
                    onClick={() => handleExampleSelect(s.resource)}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface transition-colors border-b border-border-subtle last:border-b-0"
                  >
                    <div className="text-sm font-medium text-fg">{s.name}</div>
                    <div className="text-xs text-muted">{s.resourceType}</div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <button
          onClick={handleValidate}
          className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Validate
        </button>
      </div>

      {/* Split view */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border overflow-hidden">
        {/* Input */}
        <div className="flex flex-col overflow-hidden">
          <div className="px-5 py-2 border-b border-border-subtle">
            <span className="text-sm font-medium text-fg">FHIR Resource or Bundle</span>
          </div>
          <div className="flex-1 p-4 overflow-hidden">
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="w-full h-full bg-white border border-border rounded-lg p-4 font-mono text-[13px] text-fg resize-none focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
              placeholder="Paste a FHIR resource or Bundle..."
              spellCheck={false}
            />
          </div>
        </div>

        {/* Results */}
        <div className="flex flex-col overflow-hidden">
          <div className="px-5 py-2 border-b border-border-subtle">
            <span className="text-sm font-medium text-fg">Results</span>
          </div>
          <div className="flex-1 overflow-auto p-4">
            {error && (
              <div className="p-3 bg-error-muted border border-error/20 rounded-lg text-sm text-error">{error}</div>
            )}
            {report && !isBundleReport(report) && <ReportView report={report} />}
            {report && isBundleReport(report) && <BundleReportView bundle={report} />}
            {!report && !error && (
              <div className="flex items-center justify-center h-full text-sm text-muted">
                Paste a FHIR resource and click Validate
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function BundleReportView({ bundle }: { bundle: BundleReport }) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const pct = bundle.totalRules > 0 ? Math.round((bundle.totalPassed / bundle.totalRules) * 100) : 0;
  const ok = bundle.totalFailed === 0;

  return (
    <div className="space-y-4 animate-enter">
      {/* Summary */}
      <div className={`p-4 rounded-lg border ${ok ? "bg-success-muted border-success/20" : "bg-warning-muted border-warning/20"}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {ok ? <ShieldCheck className="w-5 h-5 text-success" /> : <ShieldAlert className="w-5 h-5 text-warning" />}
            <div>
              <div className="text-sm font-semibold text-fg">
                Bundle: {bundle.reports.length} resource{bundle.reports.length !== 1 ? "s" : ""} validated
              </div>
              <div className="text-xs text-muted">{bundle.totalPassed}/{bundle.totalRules} checks passed</div>
            </div>
          </div>
          <span className={`text-xl font-bold ${ok ? "text-success" : "text-warning"}`}>{pct}%</span>
        </div>
      </div>

      {/* Per-resource reports */}
      <div className="space-y-2">
        {bundle.reports.map((entry, idx) => {
          const isOpen = expandedIdx === idx;
          const entryOk = entry.report.failed === 0;
          return (
            <div key={idx} className="border border-border rounded-lg overflow-hidden">
              <button
                onClick={() => setExpandedIdx(isOpen ? null : idx)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface transition-colors"
              >
                {entryOk
                  ? <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                  : <XCircle className="w-4 h-4 text-error flex-shrink-0" />
                }
                <span className="text-sm font-medium text-fg flex-1">
                  {entry.resourceType}{entry.id ? ` / ${entry.id}` : ""}
                </span>
                <span className="text-xs text-muted">{entry.report.passed}/{entry.report.totalRules}</span>
                <ChevronRight className={`w-3.5 h-3.5 text-muted transition-transform ${isOpen ? "rotate-90" : ""}`} />
              </button>
              {isOpen && (
                <div className="border-t border-border-subtle px-4 py-3">
                  <ReportView report={entry.report} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReportView({ report }: { report: ValidationReport }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const pct = Math.round((report.passed / report.totalRules) * 100);
  const ok = report.failed === 0;

  return (
    <div className="space-y-3 animate-enter">
      {/* Score */}
      <div className={`p-3 rounded-lg border ${ok ? "bg-success-muted border-success/20" : "bg-warning-muted border-warning/20"}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {ok ? <ShieldCheck className="w-4 h-4 text-success" /> : <ShieldAlert className="w-4 h-4 text-warning" />}
            <span className="text-sm font-medium text-fg">{ok ? "Compliant" : `${report.failed} issue${report.failed > 1 ? "s" : ""}`}</span>
          </div>
          <span className={`text-sm font-bold ${ok ? "text-success" : "text-warning"}`}>{pct}%</span>
        </div>
      </div>

      {/* Rules */}
      <div className="space-y-1">
        {report.results.map(({ rule, result }) => {
          const isOpen = expanded.has(rule.id);
          return (
            <div key={rule.id} className={`rounded-lg border ${result.passed ? "border-border-subtle" : "border-error/20 bg-error-muted/30"}`}>
              <button
                onClick={() => { const n = new Set(expanded); if (isOpen) { n.delete(rule.id); } else { n.add(rule.id); } setExpanded(n); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left"
              >
                {result.passed
                  ? <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                  : <XCircle className="w-4 h-4 text-error flex-shrink-0" />
                }
                <span className="text-sm text-fg flex-1">{rule.name}</span>
                <ChevronRight className={`w-3.5 h-3.5 text-muted transition-transform ${isOpen ? "rotate-90" : ""}`} />
              </button>
              {isOpen && (
                <div className="px-3 pb-3 pl-9 space-y-2 text-sm">
                  <p className="text-muted">{result.message}</p>
                  {result.fix && (
                    <div className="flex items-start gap-2 p-2 rounded bg-accent-subtle border border-accent-muted/30">
                      <Wrench className="w-3.5 h-3.5 text-accent mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-fg-secondary">{result.fix}</p>
                    </div>
                  )}
                  <p className="text-xs text-muted">{rule.regulation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
