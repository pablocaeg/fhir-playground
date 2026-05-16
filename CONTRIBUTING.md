# Contributing to FHIR Playground

## Development

### Prerequisites

- Node.js 20+
- npm

### Running locally

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Building

```sh
npm run build    # Production build (static export to ./out)
npm run lint     # ESLint
npx tsc --noEmit # Type check
```

## Project structure

```
src/
├── app/                    # Next.js App Router (page, layout, styles)
├── components/
│   ├── translator/         # HL7 v2 → FHIR translation panel
│   ├── explorer/           # Resource graph visualization
│   └── validator/          # EHDS compliance checker
└── lib/
    ├── hl7-parser.ts       # HL7 v2 message parser with field definitions
    ├── hl7-to-fhir.ts      # Conversion engine with field-level mapping
    ├── hl7-examples.ts     # Sample HL7 messages
    ├── fhir-examples.ts    # Complete patient scenario with cross-references
    └── ehds-validator.ts   # 36-rule EHDS compliance engine
```

## Adding features

### New HL7 segment support

1. Add field definitions to `SEGMENT_FIELD_DEFINITIONS` in `src/lib/hl7-parser.ts`
2. Add conversion logic in `src/lib/hl7-to-fhir.ts` (include field mappings)
3. Update example messages in `src/lib/hl7-examples.ts` if relevant

### New validation rules

1. Add rules to the appropriate array in `src/lib/ehds-validator.ts`
2. Each rule must have: `id`, `name`, `description`, `category`, `regulation` (full citation), `severity`, `context`, and a `check` function that returns `fix` suggestions on failure

### New resource types in the explorer

1. Add sample data to `src/lib/fhir-examples.ts` with proper cross-references
2. Add resource style/colors to `src/components/explorer/resource-node.tsx`
3. Update graph layout positions in `src/components/explorer/explorer-panel.tsx`

## Code style

- TypeScript strict mode
- No comments unless the "why" is non-obvious
- Tailwind CSS for styling (light theme, zinc-based palette)
- All processing client-side (no API routes, no server-side data fetching)

## Pull requests

- One feature per PR
- Build must pass (`npm run build`)
- Types must pass (`npx tsc --noEmit`)
- Lint must pass (`npm run lint`)
