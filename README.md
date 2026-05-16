# FHIR Playground

[![CI](https://github.com/pablocaeg/fhir-playground/actions/workflows/ci.yaml/badge.svg)](https://github.com/pablocaeg/fhir-playground/actions/workflows/ci.yaml)
[![Deploy](https://github.com/pablocaeg/fhir-playground/actions/workflows/pages.yaml/badge.svg)](https://github.com/pablocaeg/fhir-playground/actions/workflows/pages.yaml)

Interactive toolkit for exploring healthcare data standards. Translate HL7 v2 messages, visualize FHIR resource graphs, and validate EHDS compliance — entirely in the browser.

**[Live Demo](https://pablocaeg.github.io/fhir-playground/)** | All processing happens client-side. No data leaves your browser.

## The problem

Healthcare systems speak different languages. A hospital's lab system sends HL7 v2 pipe-delimited messages from 1987. The modern EHR expects FHIR R4 JSON. The EU requires both to be EHDS-compliant by 2027. Understanding how these standards relate is the first step to integrating them.

## What it does

### Translator

Paste any HL7 v2 message (ADT, ORU, etc.) and get the equivalent FHIR R4 Bundle. See exactly how each field transforms — `PID.5.1` (Family Name) becomes `Patient.name[0].family`, date formats convert from `19850315` to `1985-03-15`, gender codes map from `F` to `female`.

Includes pre-loaded examples: patient admission (ADT^A01), lab results (ORU^R01), transfer (ADT^A02), discharge (ADT^A03).

### Explorer

Interactive graph showing how FHIR resources connect to form a patient record. The layout tells a clinical story: Patient → Encounters → Conditions/Observations → Medications. Every edge represents a real FHIR reference. Click any node to inspect its JSON.

### Validator

Check FHIR resources against the European Health Data Space regulation (EU 2025/327). 36 rules across 6 resource types (Patient, Observation, MedicationRequest, Condition, AllergyIntolerance, Encounter). Each failing rule includes a fix suggestion with JSON examples.

Handles both individual resources and Bundles (validates each entry separately).

## Tech stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, static export) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4 |
| Graph | React Flow (@xyflow/react) |
| Icons | Lucide React |
| HL7 Parsing | Custom zero-dependency parser |
| Deploy | GitHub Pages |

## Quick start

```sh
git clone https://github.com/pablocaeg/fhir-playground.git
cd fhir-playground
npm install
npm run dev
```

## Standards reference

- [HL7 FHIR R4](https://www.hl7.org/fhir/) — Fast Healthcare Interoperability Resources
- [HL7 v2.x](https://www.hl7.org/implement/standards/product_brief.cfm?product_id=185) — Legacy messaging standard
- [EHDS Regulation](https://health.ec.europa.eu/ehealth-digital-health-and-care/european-health-data-space_en) — European Health Data Space (EU 2025/327)
- [International Patient Summary](https://international-patient-summary.net/) — IPS implementation guide

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
