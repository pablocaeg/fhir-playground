"use client";

import { memo } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import {
  User,
  Stethoscope,
  FlaskConical,
  Pill,
  AlertTriangle,
  Activity,
} from "lucide-react";

export const RESOURCE_STYLES: Record<string, { bg: string; border: string; text: string; iconBg: string }> = {
  Patient: {
    bg: "#eff6ff",
    border: "#3b82f6",
    text: "#1e40af",
    iconBg: "#dbeafe",
  },
  Encounter: {
    bg: "#f5f3ff",
    border: "#8b5cf6",
    text: "#5b21b6",
    iconBg: "#ede9fe",
  },
  Observation: {
    bg: "#ecfdf5",
    border: "#10b981",
    text: "#065f46",
    iconBg: "#d1fae5",
  },
  Condition: {
    bg: "#fef2f2",
    border: "#ef4444",
    text: "#991b1b",
    iconBg: "#fee2e2",
  },
  MedicationRequest: {
    bg: "#fffbeb",
    border: "#f59e0b",
    text: "#92400e",
    iconBg: "#fef3c7",
  },
  AllergyIntolerance: {
    bg: "#fdf2f8",
    border: "#ec4899",
    text: "#9d174d",
    iconBg: "#fce7f3",
  },
};

const RESOURCE_ICONS: Record<string, React.ReactNode> = {
  Patient: <User className="w-4 h-4" />,
  Encounter: <Stethoscope className="w-4 h-4" />,
  Observation: <FlaskConical className="w-4 h-4" />,
  Condition: <Activity className="w-4 h-4" />,
  MedicationRequest: <Pill className="w-4 h-4" />,
  AllergyIntolerance: <AlertTriangle className="w-4 h-4" />,
};

export type ResourceNodeData = {
  resourceType: string;
  label: string;
  sublabel?: string;
};

function ResourceNodeComponent({ data }: NodeProps) {
  const nodeData = data as unknown as ResourceNodeData;
  const style = RESOURCE_STYLES[nodeData.resourceType] || RESOURCE_STYLES.Patient;
  const icon = RESOURCE_ICONS[nodeData.resourceType];

  return (
    <>
      <Handle type="target" position={Position.Top} className="!bg-transparent !border-0 !w-3 !h-1" />
      <div
        className="px-3.5 py-2.5 rounded-xl border shadow-sm cursor-pointer transition-all duration-150 hover:shadow-md hover:scale-[1.02]"
        style={{
          backgroundColor: style.bg,
          borderColor: style.border,
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: style.iconBg, color: style.text }}
          >
            {icon}
          </div>
          <div className="flex flex-col min-w-0">
            <span
              className="text-[10px] font-semibold uppercase tracking-wide leading-none"
              style={{ color: style.text, opacity: 0.7 }}
            >
              {nodeData.resourceType}
            </span>
            <span
              className="text-[13px] font-semibold leading-tight mt-0.5 truncate max-w-[140px]"
              style={{ color: style.text }}
            >
              {nodeData.label}
            </span>
            {nodeData.sublabel && (
              <span className="text-[10px] text-[#6b7280] leading-none mt-0.5 truncate max-w-[140px]">
                {nodeData.sublabel}
              </span>
            )}
          </div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-transparent !border-0 !w-3 !h-1" />
    </>
  );
}

export const ResourceNode = memo(ResourceNodeComponent);
