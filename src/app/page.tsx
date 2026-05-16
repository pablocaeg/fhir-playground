"use client";

import { useState } from "react";
import { TranslatorPanel } from "@/components/translator/translator-panel";
import { ExplorerPanel } from "@/components/explorer/explorer-panel";
import { ValidatorPanel } from "@/components/validator/validator-panel";
import { ArrowRightLeft, Network, ShieldCheck } from "lucide-react";

type Tab = "translator" | "explorer" | "validator";

const tools: { id: Tab; icon: React.ReactNode; title: string; subtitle: string }[] = [
  {
    id: "translator",
    icon: <ArrowRightLeft className="w-5 h-5" />,
    title: "Translator",
    subtitle: "HL7 v2 → FHIR R4",
  },
  {
    id: "explorer",
    icon: <Network className="w-5 h-5" />,
    title: "Explorer",
    subtitle: "Resource Graph",
  },
  {
    id: "validator",
    icon: <ShieldCheck className="w-5 h-5" />,
    title: "Validator",
    subtitle: "EHDS Compliance",
  },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("translator");

  return (
    <div className="h-screen flex flex-col">
      {/* ─── Header ─── */}
      <header className="flex-shrink-0 bg-white border-b border-border">
        {/* Brand row */}
        <div className="px-6 pt-5 pb-4">
          <div className="flex items-baseline justify-between">
            <div>
              <h1 className="text-xl font-bold text-fg tracking-tight">
                FHIR Playground
              </h1>
              <p className="text-sm text-muted mt-0.5">
                Interactive healthcare data standards toolkit
              </p>
            </div>
            <a
              href="https://github.com/pablocaeg/fhir-playground"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted hover:text-fg transition-colors"
            >
              GitHub →
            </a>
          </div>
        </div>

        {/* ─── Tab Selector ─── */}
        <div className="px-6 flex gap-2">
          {tools.map((tool) => {
            const isActive = activeTab === tool.id;
            return (
              <button
                key={tool.id}
                onClick={() => setActiveTab(tool.id)}
                className={`
                  relative flex items-center gap-3 px-5 py-3 rounded-t-lg text-left transition-all
                  ${isActive
                    ? "bg-surface text-fg border border-border border-b-surface -mb-px"
                    : "text-muted hover:text-fg hover:bg-surface/50"
                  }
                `}
              >
                <span className={isActive ? "text-accent" : ""}>
                  {tool.icon}
                </span>
                <div>
                  <div className={`text-sm font-semibold ${isActive ? "text-fg" : ""}`}>
                    {tool.title}
                  </div>
                  <div className="text-xs text-muted">
                    {tool.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </header>

      {/* ─── Content ─── */}
      <main className="flex-1 overflow-hidden bg-surface animate-enter">
        {activeTab === "translator" && <TranslatorPanel />}
        {activeTab === "explorer" && <ExplorerPanel />}
        {activeTab === "validator" && <ValidatorPanel />}
      </main>
    </div>
  );
}
