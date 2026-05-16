"use client";

import { useState, useCallback, useMemo } from "react";
import {
  ReactFlow,
  Node,
  Edge,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  ReactFlowProvider,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { samplePatientScenario } from "@/lib/fhir-examples";
import { FHIRResource } from "@/lib/hl7-to-fhir";
import { JsonViewer } from "@/components/json-viewer";
import { ResourceNode, RESOURCE_STYLES, ResourceNodeData } from "./resource-node";
import { X } from "lucide-react";

const nodeTypes = { resource: ResourceNode };

function getResourceLabel(resource: FHIRResource): string {
  switch (resource.resourceType) {
    case "Patient": {
      const name = resource.name as { family?: string; given?: string[] }[];
      if (name?.[0]) return `${name[0].given?.[0] || ""} ${name[0].family || ""}`.trim();
      return "Patient";
    }
    case "Encounter": {
      const type = resource.type as { coding?: { display?: string }[] }[];
      return type?.[0]?.coding?.[0]?.display || "Encounter";
    }
    case "Observation": {
      const code = resource.code as { coding?: { display?: string }[] };
      return code?.coding?.[0]?.display || "Observation";
    }
    case "Condition": {
      const code = resource.code as { coding?: { display?: string }[] };
      return code?.coding?.[0]?.display || "Condition";
    }
    case "MedicationRequest": {
      const med = resource.medicationCodeableConcept as { coding?: { display?: string }[] };
      return med?.coding?.[0]?.display || "Medication";
    }
    case "AllergyIntolerance": {
      const code = resource.code as { coding?: { display?: string }[] };
      return code?.coding?.[0]?.display || "Allergy";
    }
    default:
      return resource.resourceType;
  }
}

function getResourceSublabel(resource: FHIRResource): string | undefined {
  switch (resource.resourceType) {
    case "Observation": {
      const qty = resource.valueQuantity as { value?: number; unit?: string } | undefined;
      if (qty?.value != null) return `${qty.value} ${qty.unit || ""}`.trim();
      return undefined;
    }
    case "MedicationRequest": {
      const dosage = resource.dosageInstruction as { text?: string }[] | undefined;
      return dosage?.[0]?.text;
    }
    case "Condition": {
      const code = resource.code as { coding?: { code?: string }[] };
      return code?.coding?.[0]?.code;
    }
    default:
      return undefined;
  }
}

function buildGraphData(): { nodes: Node[]; edges: Edge[] } {
  const s = samplePatientScenario;
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  // Layout designed for zero edge crossings:
  // Patient at top center
  // Admission left-center, Follow-up far right
  // Left branch flows straight down: Conditions → Medications
  // Right branch flows straight down: Observations
  // Allergy separate on far right

  const layout: Record<string, { x: number; y: number }> = {
    "patient-maria-garcia": { x: 400, y: 0 },
    // Encounters
    "encounter-admission": { x: 250, y: 180 },
    "encounter-followup": { x: 850, y: 180 },
    // Conditions (below admission, left side)
    "cond-stemi": { x: 70, y: 380 },
    "cond-hypertension": { x: 310, y: 380 },
    // Observations (below admission, right side — 2x2 grid)
    "obs-hemoglobin": { x: 530, y: 360 },
    "obs-wbc": { x: 730, y: 360 },
    "obs-troponin": { x: 530, y: 470 },
    "obs-bp": { x: 730, y: 470 },
    // Medications (below conditions)
    "med-aspirin": { x: 0, y: 560 },
    "med-atorvastatin": { x: 190, y: 560 },
    "med-metoprolol": { x: 380, y: 560 },
    // Allergy (far right, below follow-up)
    "allergy-penicillin": { x: 850, y: 360 },
  };

  const allResources = [
    s.patient, ...s.encounters, ...s.observations,
    ...s.conditions, ...s.medications, ...s.allergies,
  ];

  allResources.forEach((resource) => {
    const id = resource.id as string;
    const pos = layout[id] || { x: 0, y: 0 };
    nodes.push({
      id,
      type: "resource",
      position: pos,
      data: {
        resourceType: resource.resourceType,
        label: getResourceLabel(resource),
        sublabel: getResourceSublabel(resource),
      } satisfies ResourceNodeData,
    });
  });

  // Every node must be connected. Layout is designed to minimize crossings:
  // Left branch: Encounter-admission → Conditions → Medications
  // Right branch: Encounter-admission → Observations
  // Far right: Encounter-followup, Allergy
  const meaningfulEdges: { from: string; to: string; label: string }[] = [
    // Patient → Encounters
    { from: "patient-maria-garcia", to: "encounter-admission", label: "admitted" },
    { from: "patient-maria-garcia", to: "encounter-followup", label: "follow-up" },
    // Admission → Conditions (left)
    { from: "encounter-admission", to: "cond-stemi", label: "diagnosed" },
    { from: "encounter-admission", to: "cond-hypertension", label: "diagnosed" },
    // Admission → All Observations (right)
    { from: "encounter-admission", to: "obs-hemoglobin", label: "lab" },
    { from: "encounter-admission", to: "obs-wbc", label: "lab" },
    { from: "encounter-admission", to: "obs-troponin", label: "lab" },
    { from: "encounter-admission", to: "obs-bp", label: "vital" },
    // Conditions → Medications
    { from: "cond-stemi", to: "med-aspirin", label: "treats" },
    { from: "cond-stemi", to: "med-atorvastatin", label: "treats" },
    { from: "cond-hypertension", to: "med-metoprolol", label: "treats" },
    // Follow-up → Allergy (noted during follow-up)
    { from: "encounter-followup", to: "allergy-penicillin", label: "noted" },
  ];

  meaningfulEdges.forEach(({ from, to, label }) => {
    const targetNode = allResources.find((r) => r.id === to);
    const color = targetNode ? RESOURCE_STYLES[targetNode.resourceType]?.border : "#94a3b8";

    edges.push({
      id: `${from}->${to}`,
      source: from,
      target: to,
      type: "default",
      label,
      labelStyle: { fontSize: 10, fill: "#6b7280", fontWeight: 500 },
      labelBgStyle: { fill: "#fafbfc", fillOpacity: 0.95 },
      labelBgPadding: [6, 3] as [number, number],
      labelBgBorderRadius: 4,
      style: { stroke: color, strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: color },
    });
  });

  return { nodes, edges };
}

function GraphContent({ onNodeSelect }: { onNodeSelect: (r: FHIRResource | null) => void }) {
  const graphData = useMemo(() => buildGraphData(), []);
  const [nodes, , onNodesChange] = useNodesState(graphData.nodes);
  const [edges, , onEdgesChange] = useEdgesState(graphData.edges);

  const allResources = useMemo(() => {
    const s = samplePatientScenario;
    return [s.patient, ...s.encounters, ...s.observations, ...s.conditions, ...s.medications, ...s.allergies];
  }, []);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const resource = allResources.find((r) => r.id === node.id);
    if (resource) onNodeSelect(resource);
  }, [allResources, onNodeSelect]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      proOptions={{ hideAttribution: true }}
      style={{ background: "#fafbfc" }}
      minZoom={0.4}
      maxZoom={2}
      nodesDraggable
      nodesConnectable={false}
    >
      <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#d1d5db" />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
  );
}

export function ExplorerPanel() {
  const [selectedResource, setSelectedResource] = useState<FHIRResource | null>(null);

  return (
    <div className="flex h-full">
      <div className="flex-1 relative">
        <ReactFlowProvider>
          <GraphContent onNodeSelect={setSelectedResource} />
        </ReactFlowProvider>
      </div>

      {selectedResource && (
        <div className="w-[380px] border-l border-border bg-white flex flex-col overflow-hidden animate-enter">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold"
                style={{
                  backgroundColor: RESOURCE_STYLES[selectedResource.resourceType]?.iconBg,
                  color: RESOURCE_STYLES[selectedResource.resourceType]?.text,
                }}
              >
                {selectedResource.resourceType.charAt(0)}
              </div>
              <div>
                <div className="text-sm font-semibold text-fg">{getResourceLabel(selectedResource)}</div>
                <div className="text-xs text-muted font-mono">{selectedResource.resourceType}/{selectedResource.id}</div>
              </div>
            </div>
            <button onClick={() => setSelectedResource(null)} className="p-1 text-muted hover:text-fg rounded transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-auto p-4">
            <JsonViewer data={selectedResource} maxHeight="100%" />
          </div>
        </div>
      )}
    </div>
  );
}
