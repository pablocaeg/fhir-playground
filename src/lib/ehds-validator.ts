// =============================================================================
// EHDS Compliance Validator for FHIR Resources
// Based on Regulation (EU) 2025/327 — European Health Data Space
// =============================================================================

export interface ValidationRule {
  id: string;
  name: string;
  description: string;
  category: "patient-summary" | "eprescription" | "general" | "allergy" | "encounter";
  regulation: string;
  severity: "required" | "recommended" | "optional";
  context: string;
  check: (resource: Record<string, unknown>) => ValidationResult;
}

export interface ValidationResult {
  passed: boolean;
  message: string;
  details?: string;
  fix?: string;
  context?: string;
}

export interface ValidationReport {
  resourceType: string;
  totalRules: number;
  passed: number;
  failed: number;
  results: { rule: ValidationRule; result: ValidationResult }[];
}

// =============================================================================
// EHDS Implementation Timeline
// =============================================================================

export const EHDS_TIMELINE = {
  regulationAdopted: {
    date: "2025-03-26",
    description:
      "Regulation (EU) 2025/327 formally adopted by the European Parliament and Council",
  },
  primaryUseEnforcement: {
    date: "2027-03-26",
    description:
      "Mandatory enforcement of primary use provisions: patient access rights, cross-border patient summaries, ePrescriptions, and eDispensations must be supported by all EU Member States",
  },
  secondaryUseEnforcement: {
    date: "2029-03-26",
    description:
      "Mandatory enforcement of secondary use provisions: health data access bodies operational, data permits for research, innovation, and public health purposes available across all Member States",
  },
  fullCompliance: {
    date: "2031-03-26",
    description:
      "Full compliance deadline: all EHR systems must meet interoperability and certification requirements, including mandatory support for the European Electronic Health Record Exchange Format (EEHRxF)",
  },
} as const;

// =============================================================================
// Utility Functions
// =============================================================================

function hasField(obj: Record<string, unknown>, path: string): boolean {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return false;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current !== null && current !== undefined && current !== "";
}

function hasCodeableConceptWithSystem(
  obj: Record<string, unknown>,
  fieldPath: string,
  system: string
): boolean {
  const parts = fieldPath.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return false;
    }
    current = (current as Record<string, unknown>)[part];
  }

  if (!current || typeof current !== "object") return false;

  const concept = current as Record<string, unknown>;
  const coding = concept.coding;
  if (!Array.isArray(coding)) return false;

  return coding.some((c: Record<string, unknown>) => c.system === system);
}


// =============================================================================
// Patient Validation Rules
// =============================================================================

const patientRules: ValidationRule[] = [
  {
    id: "PS-PAT-001",
    name: "Patient identifier present",
    description:
      "Patient must have at least one identifier (national ID, MRN, or EU-wide identifier)",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "Without a recognized identifier, a patient cannot be matched across borders. When a Finnish citizen is treated in Portugal, the receiving system must unambiguously identify them to retrieve their patient summary from the MyHealth@EU infrastructure.",
    check: (resource) => {
      const identifiers = resource.identifier;
      if (!Array.isArray(identifiers) || identifiers.length === 0) {
        return {
          passed: false,
          message: "Missing patient identifier",
          details:
            "EHDS requires at least one patient identifier for cross-border data exchange",
          fix: 'Add an "identifier" array with at least one entry containing "system" (the assigning authority URI) and "value" (the ID). Example: {"identifier": [{"system": "http://national-id.example.es/dni", "value": "12345678A"}]}',
          context:
            "Without an identifier, this patient record cannot participate in cross-border exchange via MyHealth@EU.",
        };
      }
      // Check if any identifier has both system and value
      const hasComplete = identifiers.some(
        (id: Record<string, unknown>) => id.system && id.value
      );
      if (!hasComplete) {
        return {
          passed: false,
          message: "Identifier present but missing system or value",
          details: "Each identifier must have a system URI and a value",
          fix: 'Ensure each identifier has both "system" (URI of the assigning authority, e.g., "urn:oid:1.2.3.4" or "http://hospital.example/mrn") and "value" (the actual ID string).',
          context:
            "An identifier without a system cannot be distinguished from identifiers issued by other authorities, leading to potential mismatches.",
        };
      }
      return { passed: true, message: "Patient identifier with system and value present" };
    },
  },
  {
    id: "PS-PAT-002",
    name: "Patient name present",
    description: "Patient must have a name with at least family name",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "The patient's name is the primary human-readable identifier used by clinicians in cross-border encounters. A missing family name prevents proper identification on printed documents, wristbands, and clinical displays.",
    check: (resource) => {
      const names = resource.name;
      if (!Array.isArray(names) || names.length === 0) {
        return {
          passed: false,
          message: "Missing patient name",
          fix: 'Add a "name" array with at least one HumanName containing "family". Example: {"name": [{"use": "official", "family": "Mueller", "given": ["Hans"]}]}',
          context:
            "Clinicians in another Member State cannot safely identify or address the patient without a name.",
        };
      }
      const hasFamily = names.some(
        (n: Record<string, unknown>) => n.family && (n.family as string).length > 0
      );
      if (!hasFamily) {
        return {
          passed: false,
          message: "Missing family name",
          fix: 'Add "family" to at least one entry in the "name" array. Example: {"name": [{"family": "Mueller", "given": ["Hans"]}]}',
          context:
            "In many EU healthcare systems, the family name is the primary lookup key for patient records.",
        };
      }
      return { passed: true, message: "Patient name with family name present" };
    },
  },
  {
    id: "PS-PAT-003",
    name: "Birth date present",
    description: "Patient date of birth is required for patient summary",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "Date of birth is essential for patient matching algorithms and is required by the International Patient Summary (IPS) standard. It prevents same-name confusion and is critical for pediatric dosing calculations.",
    check: (resource) => {
      if (!hasField(resource, "birthDate")) {
        return {
          passed: false,
          message: "Missing birth date",
          details: "Date of birth is mandatory in EU Patient Summary",
          fix: 'Add "birthDate" in YYYY-MM-DD format. Example: {"birthDate": "1990-06-15"}',
          context:
            "Without DOB, cross-border patient matching fails, and age-dependent clinical decision support cannot function.",
        };
      }
      // Validate format
      const birthDate = resource.birthDate as string;
      const dateRegex = /^\d{4}(-\d{2}(-\d{2})?)?$/;
      if (!dateRegex.test(birthDate)) {
        return {
          passed: false,
          message: `Invalid birth date format: ${birthDate}`,
          fix: 'Use ISO 8601 format: YYYY, YYYY-MM, or YYYY-MM-DD. Example: "1990-06-15"',
          context: "Non-standard date formats cause parsing failures in receiving systems.",
        };
      }
      return { passed: true, message: "Birth date present and properly formatted" };
    },
  },
  {
    id: "PS-PAT-004",
    name: "Administrative gender specified",
    description: "Administrative gender must be specified",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "Administrative gender is used for patient matching, clinical decision support (e.g., pregnancy-related alerts), and correct form-of-address in patient communications across Member States.",
    check: (resource) => {
      if (!hasField(resource, "gender")) {
        return {
          passed: false,
          message: "Missing administrative gender",
          fix: 'Add "gender" with one of: "male", "female", "other", "unknown". Example: {"gender": "female"}',
          context:
            "Gender is required for cross-border patient matching and clinical safety checks.",
        };
      }
      const valid = ["male", "female", "other", "unknown"];
      if (!valid.includes(resource.gender as string)) {
        return {
          passed: false,
          message: `Invalid gender value: "${resource.gender}"`,
          fix: `Change "gender" to one of the valid FHIR values: "male", "female", "other", or "unknown". Current value "${resource.gender}" is not in the allowed value set.`,
          context: "Non-standard gender values cause validation failures in receiving systems.",
        };
      }
      return { passed: true, message: "Valid administrative gender specified" };
    },
  },
  {
    id: "PS-PAT-005",
    name: "Country of affiliation",
    description: "Address with ISO 3166-1 country code for cross-border identification",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "The country code determines which National Contact Point for eHealth (NCPeH) to query for the patient's records. Without it, the MyHealth@EU infrastructure cannot route requests to the correct Member State.",
    check: (resource) => {
      const addresses = resource.address;
      if (!Array.isArray(addresses) || addresses.length === 0) {
        return {
          passed: false,
          message: "Missing address with country",
          details: "At least one address with country is required for EHDS cross-border exchange",
          fix: 'Add an "address" array with at least one entry containing "country" as an ISO 3166-1 alpha-2 code. Example: {"address": [{"country": "DE", "city": "Berlin"}]}',
          context:
            "The country code routes MyHealth@EU queries to the correct National Contact Point.",
        };
      }
      const hasCountry = addresses.some((a: Record<string, unknown>) => a.country);
      if (!hasCountry) {
        return {
          passed: false,
          message: "Address present but missing country code",
          details: "ISO 3166-1 alpha-2 country code required for cross-border exchange",
          fix: 'Add "country" to the address using ISO 3166-1 alpha-2 code (e.g., "DE" for Germany, "FR" for France, "ES" for Spain).',
          context:
            "Without the country code, automated routing of health data requests to the correct NCPeH is impossible.",
        };
      }
      return { passed: true, message: "Address with country code present" };
    },
  },
  {
    id: "PS-PAT-006",
    name: "Contact information",
    description: "At least one telecom contact for the patient",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "recommended",
    context:
      "Contact information enables healthcare providers in the treating Member State to reach the patient for follow-up, appointment confirmations, or urgent clinical communications.",
    check: (resource) => {
      const telecom = resource.telecom;
      if (!Array.isArray(telecom) || telecom.length === 0) {
        return {
          passed: false,
          message: "Missing telecom/contact information",
          details: "Recommended for care coordination across borders",
          fix: 'Add a "telecom" array with at least one ContactPoint. Example: {"telecom": [{"system": "phone", "value": "+33612345678", "use": "mobile"}]}',
          context:
            "Without contact details, a treating provider abroad cannot reach the patient for follow-up or urgent communications.",
        };
      }
      return { passed: true, message: "Contact information present" };
    },
  },
  {
    id: "PS-PAT-007",
    name: "Communication language",
    description: "Patient preferred communication language for cross-border care",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "recommended",
    context:
      "In cross-border scenarios, knowing the patient's preferred language enables the treating provider to arrange interpretation services proactively, improving informed consent and patient safety.",
    check: (resource) => {
      const communication = resource.communication;
      if (!Array.isArray(communication) || communication.length === 0) {
        return {
          passed: false,
          message: "Missing communication/language preference",
          fix: 'Add a "communication" array with language. Example: {"communication": [{"language": {"coding": [{"system": "urn:ietf:bcp:47", "code": "de"}]}, "preferred": true}]}',
          context:
            "Treating providers abroad need to know the patient's language to arrange interpreters and provide translated materials.",
        };
      }
      return { passed: true, message: "Communication language preference present" };
    },
  },
];

// =============================================================================
// Observation Validation Rules
// =============================================================================

const observationRules: ValidationRule[] = [
  {
    id: "PS-OBS-001",
    name: "Observation code with standard terminology",
    description: "Observation must use LOINC or SNOMED CT coding",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(2)",
    severity: "required",
    context:
      "LOINC and SNOMED CT are the EU-endorsed terminologies for cross-border interoperability. Without standard coding, a lab result from Spain cannot be interpreted by a system in Germany, risking duplicate testing or missed critical values.",
    check: (resource) => {
      const hasLoinc = hasCodeableConceptWithSystem(resource, "code", "http://loinc.org");
      const hasSnomed = hasCodeableConceptWithSystem(resource, "code", "http://snomed.info/sct");
      if (!hasLoinc && !hasSnomed) {
        return {
          passed: false,
          message: "Missing standard terminology (LOINC or SNOMED CT)",
          details:
            "EHDS requires observations to be coded with internationally recognized terminologies",
          fix: 'Add a "coding" entry in the "code" field with system "http://loinc.org" (for lab/vital signs) or "http://snomed.info/sct" (for clinical findings). Example: {"code": {"coding": [{"system": "http://loinc.org", "code": "718-7", "display": "Hemoglobin [Mass/volume] in Blood"}]}}',
          context:
            "Without LOINC/SNOMED coding, receiving systems cannot map this result to their local terminology, rendering it unusable for clinical decision support.",
        };
      }
      return { passed: true, message: "Standard terminology coding present" };
    },
  },
  {
    id: "PS-OBS-002",
    name: "Observation status",
    description: "Status must be a valid FHIR observation status",
    category: "general",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "required",
    context:
      "The status field tells receiving clinicians whether a result is preliminary, final, or corrected. Sharing a preliminary result without proper status could lead to clinical decisions based on unconfirmed data.",
    check: (resource) => {
      const valid = [
        "registered",
        "preliminary",
        "final",
        "amended",
        "corrected",
        "cancelled",
        "entered-in-error",
        "unknown",
      ];
      if (!resource.status || !valid.includes(resource.status as string)) {
        return {
          passed: false,
          message: `Invalid or missing status: "${resource.status || "none"}"`,
          fix: `Set "status" to one of: ${valid.join(", ")}. For completed lab results use "final". Example: {"status": "final"}`,
          context:
            "A missing or invalid status means receiving clinicians cannot determine if this result is actionable or still pending confirmation.",
        };
      }
      return { passed: true, message: "Valid observation status" };
    },
  },
  {
    id: "PS-OBS-003",
    name: "Patient reference",
    description: "Observation must reference the patient (subject)",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "Every clinical observation must be linked to a specific patient. Without this reference, observations become orphaned data that cannot be included in any patient summary.",
    check: (resource) => {
      if (!hasField(resource, "subject.reference")) {
        return {
          passed: false,
          message: "Missing subject reference to Patient",
          fix: 'Add "subject" with a reference to the Patient resource. Example: {"subject": {"reference": "Patient/12345"}}',
          context:
            "Orphaned observations cannot be associated with any patient record and will be excluded from cross-border summaries.",
        };
      }
      return { passed: true, message: "Patient reference present" };
    },
  },
  {
    id: "PS-OBS-004",
    name: "Value or data absent reason",
    description: "Observation must have a value or a data absent reason",
    category: "general",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "required",
    context:
      "An observation without a value or explanation for its absence provides no clinical utility. The IPS standard mandates that if a result cannot be reported, a coded reason must explain why (e.g., sample hemolyzed, patient refused).",
    check: (resource) => {
      const hasValue =
        resource.valueQuantity ||
        resource.valueString ||
        resource.valueCodeableConcept ||
        resource.valueBoolean !== undefined ||
        resource.valueInteger !== undefined ||
        resource.valueRange ||
        resource.valueRatio ||
        resource.valuePeriod ||
        resource.valueDateTime ||
        resource.component;
      const hasAbsentReason = resource.dataAbsentReason;
      if (!hasValue && !hasAbsentReason) {
        return {
          passed: false,
          message: "Missing observation value and no data absent reason",
          fix: 'Add a value field (e.g., "valueQuantity", "valueCodeableConcept", "valueString") or add "dataAbsentReason" if no value is available. Example: {"valueQuantity": {"value": 7.2, "unit": "mmol/L", "system": "http://unitsofmeasure.org", "code": "mmol/L"}}',
          context:
            "Receiving systems cannot act on an observation with neither a value nor an explanation for its absence.",
        };
      }
      return { passed: true, message: "Observation value or data absent reason present" };
    },
  },
  {
    id: "PS-OBS-005",
    name: "Effective date/time",
    description: "Observation should record when the measurement was taken",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "recommended",
    context:
      "The clinically relevant time of an observation is essential for trending, drug interaction checks, and determining if a result is still current. A blood pressure from 3 years ago has very different clinical significance than one from today.",
    check: (resource) => {
      const hasEffective =
        resource.effectiveDateTime ||
        resource.effectivePeriod ||
        resource.effectiveInstant ||
        resource.effectiveTiming;
      if (!hasEffective) {
        return {
          passed: false,
          message: "Missing effective date/time",
          fix: 'Add "effectiveDateTime" (preferred) or "effectivePeriod". Example: {"effectiveDateTime": "2025-01-15T10:30:00+01:00"}',
          context:
            "Without timing, clinicians abroad cannot determine whether this result is recent or outdated, limiting its clinical utility.",
        };
      }
      return { passed: true, message: "Effective date/time present" };
    },
  },
  {
    id: "PS-OBS-006",
    name: "Units of measure (UCUM)",
    description: "Quantitative observations should use UCUM units",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(2)",
    severity: "recommended",
    context:
      "Different countries may use different units for the same measurement (mg/dL vs mmol/L for glucose). UCUM provides unambiguous, machine-convertible unit representation, preventing dangerous misinterpretation of values.",
    check: (resource) => {
      const valueQuantity = resource.valueQuantity as Record<string, unknown> | undefined;
      if (!valueQuantity) {
        // Not applicable if no quantity value
        return { passed: true, message: "Not a quantitative observation (rule not applicable)" };
      }
      if (valueQuantity.system !== "http://unitsofmeasure.org") {
        return {
          passed: false,
          message: "Quantity value not using UCUM unit system",
          fix: 'Set "system" in valueQuantity to "http://unitsofmeasure.org" and use UCUM "code". Example: {"valueQuantity": {"value": 5.5, "unit": "mmol/L", "system": "http://unitsofmeasure.org", "code": "mmol/L"}}',
          context:
            "Without UCUM coding, automated unit conversion fails. A glucose of 100 could be mg/dL or mmol/L — a potentially life-threatening difference.",
        };
      }
      return { passed: true, message: "UCUM unit system used" };
    },
  },
];

// =============================================================================
// MedicationRequest Validation Rules
// =============================================================================

const medicationRules: ValidationRule[] = [
  {
    id: "EP-MED-001",
    name: "Medication coding with international terminology",
    description: "Medication must be coded with ATC, SNOMED CT, or a recognized terminology",
    category: "eprescription",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(c)",
    severity: "required",
    context:
      "When a patient presents an ePrescription abroad, the dispensing pharmacy must identify the exact medication. ATC codes enable cross-border substitution with locally available equivalents while maintaining therapeutic equivalence.",
    check: (resource) => {
      const hasRxNorm = hasCodeableConceptWithSystem(
        resource,
        "medicationCodeableConcept",
        "http://www.nlm.nih.gov/research/umls/rxnorm"
      );
      const hasATC = hasCodeableConceptWithSystem(
        resource,
        "medicationCodeableConcept",
        "http://www.whocc.no/atc"
      );
      const hasSnomed = hasCodeableConceptWithSystem(
        resource,
        "medicationCodeableConcept",
        "http://snomed.info/sct"
      );
      const hasEMA = hasCodeableConceptWithSystem(
        resource,
        "medicationCodeableConcept",
        "https://spor.ema.europa.eu/pmid"
      );
      if (!hasRxNorm && !hasATC && !hasSnomed && !hasEMA) {
        return {
          passed: false,
          message: "Missing standard medication coding (ATC, SNOMED CT, EMA SPOR, or RxNorm)",
          details:
            "EHDS ePrescription requires medications coded with international terminologies",
          fix: 'Add a "coding" entry in "medicationCodeableConcept" with system "http://www.whocc.no/atc" (preferred for EU cross-border) or "http://snomed.info/sct". Example: {"medicationCodeableConcept": {"coding": [{"system": "http://www.whocc.no/atc", "code": "N02BE01", "display": "Paracetamol"}]}}',
          context:
            "Without an ATC or SNOMED code, a pharmacy in another Member State cannot identify an equivalent product, blocking cross-border dispensation.",
        };
      }
      return { passed: true, message: "Standard medication coding present" };
    },
  },
  {
    id: "EP-MED-002",
    name: "Dosage instructions",
    description: "ePrescription must include structured dosage instructions",
    category: "eprescription",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(c)",
    severity: "required",
    context:
      "Dosage instructions must be machine-readable for automated dispensing checks and patient-friendly labels in the local language. Free-text-only dosages cannot be reliably translated or validated for drug interactions.",
    check: (resource) => {
      const dosage = resource.dosageInstruction;
      if (!Array.isArray(dosage) || dosage.length === 0) {
        return {
          passed: false,
          message: "Missing dosage instructions",
          details: "Dosage is mandatory for cross-border ePrescription dispensation",
          fix: 'Add "dosageInstruction" array with structured dosage. Example: {"dosageInstruction": [{"timing": {"repeat": {"frequency": 1, "period": 1, "periodUnit": "d"}}, "route": {"coding": [{"system": "http://snomed.info/sct", "code": "26643006", "display": "Oral route"}]}, "doseAndRate": [{"doseQuantity": {"value": 500, "unit": "mg", "system": "http://unitsofmeasure.org", "code": "mg"}}]}]}',
          context:
            "A pharmacy abroad cannot safely dispense without knowing dose, frequency, and route of administration.",
        };
      }
      return { passed: true, message: "Dosage instructions present" };
    },
  },
  {
    id: "EP-MED-003",
    name: "Request intent",
    description: "MedicationRequest must have a valid intent",
    category: "eprescription",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(c)",
    severity: "required",
    context:
      "The intent distinguishes a binding prescription ('order') from a clinical suggestion ('proposal'). A dispensing pharmacy must verify that the intent is 'order' before providing medication — dispensing a 'proposal' would be clinically inappropriate.",
    check: (resource) => {
      const valid = [
        "proposal",
        "plan",
        "order",
        "original-order",
        "reflex-order",
        "filler-order",
        "instance-order",
        "option",
      ];
      if (!resource.intent || !valid.includes(resource.intent as string)) {
        return {
          passed: false,
          message: `Invalid or missing intent: "${resource.intent || "none"}"`,
          fix: `Set "intent" to one of: ${valid.join(", ")}. For ePrescriptions, use "order". Example: {"intent": "order"}`,
          context:
            "Without a valid intent, the dispensing system cannot determine whether this is an actionable prescription or merely a proposal.",
        };
      }
      return { passed: true, message: "Valid request intent" };
    },
  },
  {
    id: "EP-MED-004",
    name: "Patient reference",
    description: "Prescription must reference the patient",
    category: "eprescription",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "A prescription not linked to a specific patient is a safety hazard — it could be dispensed to the wrong person. Cross-border systems require this link to verify patient identity before dispensation.",
    check: (resource) => {
      if (!hasField(resource, "subject.reference")) {
        return {
          passed: false,
          message: "Missing subject reference to Patient",
          fix: 'Add "subject" with a reference to the Patient resource. Example: {"subject": {"reference": "Patient/12345"}}',
          context:
            "An unlinked prescription cannot be verified against the patient presenting at the pharmacy, creating a patient safety risk.",
        };
      }
      return { passed: true, message: "Patient reference present" };
    },
  },
  {
    id: "EP-MED-005",
    name: "Prescriber reference",
    description: "ePrescription must identify the prescribing practitioner",
    category: "eprescription",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(c)",
    severity: "required",
    context:
      "Cross-border dispensation requires verification that the prescriber is a licensed healthcare professional. The dispensing pharmacy must be able to trace the prescription back to an authorized prescriber for legal and safety purposes.",
    check: (resource) => {
      const hasRequester = hasField(resource, "requester.reference") || hasField(resource, "requester.display");
      if (!hasRequester) {
        return {
          passed: false,
          message: "Missing prescriber (requester) reference",
          fix: 'Add "requester" with a reference to the prescribing Practitioner. Example: {"requester": {"reference": "Practitioner/dr-smith-123", "display": "Dr. Anna Smith"}}',
          context:
            "Without prescriber identification, the dispensing pharmacy cannot verify prescribing authority, which is legally required in all EU Member States.",
        };
      }
      return { passed: true, message: "Prescriber reference present" };
    },
  },
  {
    id: "EP-MED-006",
    name: "Prescription validity period",
    description: "ePrescription should specify validity period for cross-border dispensation",
    category: "eprescription",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(c)",
    severity: "recommended",
    context:
      "Prescription validity periods vary between Member States. An explicit validity period prevents disputes at cross-border pharmacies and ensures medications are not dispensed from expired prescriptions.",
    check: (resource) => {
      const hasDispenseRequest = resource.dispenseRequest as Record<string, unknown> | undefined;
      const hasValidityPeriod = hasDispenseRequest && hasField(hasDispenseRequest, "validityPeriod.start");
      if (!hasValidityPeriod) {
        return {
          passed: false,
          message: "Missing prescription validity period",
          fix: 'Add "dispenseRequest.validityPeriod" with start and end dates. Example: {"dispenseRequest": {"validityPeriod": {"start": "2025-01-01", "end": "2025-04-01"}}}',
          context:
            "Without a validity period, cross-border pharmacies may refuse to dispense, as they cannot verify the prescription has not expired.",
        };
      }
      return { passed: true, message: "Prescription validity period present" };
    },
  },
];

// =============================================================================
// Condition Validation Rules
// =============================================================================

const conditionRules: ValidationRule[] = [
  {
    id: "PS-CON-001",
    name: "Condition code with ICD-10 or SNOMED CT",
    description: "Conditions must use ICD-10 or SNOMED CT coding",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(2)",
    severity: "required",
    context:
      "ICD-10 and SNOMED CT are mandatory for cross-border diagnosis exchange. A treating clinician abroad needs to understand the patient's conditions regardless of the original language — standardized codes provide this semantic interoperability.",
    check: (resource) => {
      const hasICD10 = hasCodeableConceptWithSystem(
        resource,
        "code",
        "http://hl7.org/fhir/sid/icd-10"
      );
      const hasICD10CM = hasCodeableConceptWithSystem(
        resource,
        "code",
        "http://hl7.org/fhir/sid/icd-10-cm"
      );
      const hasSnomed = hasCodeableConceptWithSystem(
        resource,
        "code",
        "http://snomed.info/sct"
      );
      if (!hasICD10 && !hasICD10CM && !hasSnomed) {
        return {
          passed: false,
          message: "Missing ICD-10 or SNOMED CT coding for condition",
          details:
            "EHDS requires conditions coded with internationally recognized terminologies",
          fix: 'Add a "coding" entry in the "code" field with system "http://hl7.org/fhir/sid/icd-10" or "http://snomed.info/sct". Example: {"code": {"coding": [{"system": "http://hl7.org/fhir/sid/icd-10", "code": "E11", "display": "Type 2 diabetes mellitus"}]}}',
          context:
            "Without standard coding, conditions described in one language/system become opaque to clinicians and systems in other Member States.",
        };
      }
      return { passed: true, message: "Standard condition coding present" };
    },
  },
  {
    id: "PS-CON-002",
    name: "Clinical status",
    description: "Condition must have a clinical status",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "required",
    context:
      "Clinical status distinguishes active problems from resolved ones. A treating clinician abroad must know if 'Type 2 Diabetes' is an active condition requiring ongoing management or a resolved historical entry.",
    check: (resource) => {
      if (!resource.clinicalStatus) {
        return {
          passed: false,
          message: "Missing clinical status",
          fix: 'Add "clinicalStatus" as a CodeableConcept. Example: {"clinicalStatus": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-clinical", "code": "active", "display": "Active"}]}}',
          context:
            "Without clinical status, treating clinicians cannot determine if this condition requires active management or is historical.",
        };
      }
      return { passed: true, message: "Clinical status present" };
    },
  },
  {
    id: "PS-CON-003",
    name: "Patient reference",
    description: "Condition must reference the patient",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "Each condition must be unambiguously linked to a patient for inclusion in their cross-border patient summary. Unlinked conditions are excluded from summary generation.",
    check: (resource) => {
      if (!hasField(resource, "subject.reference")) {
        return {
          passed: false,
          message: "Missing subject reference to Patient",
          fix: 'Add "subject" with a reference to the Patient resource. Example: {"subject": {"reference": "Patient/12345"}}',
          context:
            "Without a patient link, this condition cannot appear in any patient summary and is invisible to cross-border systems.",
        };
      }
      return { passed: true, message: "Patient reference present" };
    },
  },
  {
    id: "PS-CON-004",
    name: "Verification status",
    description: "Condition should have a verification status",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "recommended",
    context:
      "Verification status indicates whether a diagnosis is confirmed, provisional, or entered-in-error. Sharing an unverified 'suspected cancer' diagnosis without this context could cause unnecessary distress or inappropriate treatment abroad.",
    check: (resource) => {
      if (!resource.verificationStatus) {
        return {
          passed: false,
          message: "Missing verification status",
          fix: 'Add "verificationStatus" as a CodeableConcept. Example: {"verificationStatus": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-ver-status", "code": "confirmed", "display": "Confirmed"}]}}',
          context:
            "Without verification status, clinicians abroad cannot distinguish confirmed diagnoses from working hypotheses.",
        };
      }
      return { passed: true, message: "Verification status present" };
    },
  },
  {
    id: "PS-CON-005",
    name: "Onset date or period",
    description: "Condition should record when it started",
    category: "patient-summary",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "recommended",
    context:
      "Onset timing is critical for assessing disease progression. A clinician abroad treating a diabetic patient needs to know if the condition started 20 years ago (likely advanced) or 2 months ago (early management phase).",
    check: (resource) => {
      const hasOnset =
        resource.onsetDateTime || resource.onsetAge || resource.onsetPeriod || resource.onsetRange || resource.onsetString;
      if (!hasOnset) {
        return {
          passed: false,
          message: "Missing onset date/period",
          fix: 'Add "onsetDateTime" or another onset variant. Example: {"onsetDateTime": "2020-03-15"}',
          context:
            "Without onset information, treating clinicians cannot assess disease duration or progression stage.",
        };
      }
      return { passed: true, message: "Onset information present" };
    },
  },
];

// =============================================================================
// AllergyIntolerance Validation Rules
// =============================================================================

const allergyIntoleranceRules: ValidationRule[] = [
  {
    id: "PS-ALG-001",
    name: "Allergy code with standard terminology",
    description: "Allergy must be coded with SNOMED CT or other recognized terminology",
    category: "allergy",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "required",
    context:
      "Allergy information is among the most safety-critical data in cross-border care. A patient allergic to penicillin must have this coded in SNOMED CT so that any EU pharmacy's interaction-checking system can flag contraindicated prescriptions, regardless of language.",
    check: (resource) => {
      const hasSnomed = hasCodeableConceptWithSystem(resource, "code", "http://snomed.info/sct");
      const hasNDF = hasCodeableConceptWithSystem(
        resource,
        "code",
        "http://hl7.org/fhir/ndfrt"
      );
      if (!hasSnomed && !hasNDF) {
        return {
          passed: false,
          message: "Missing standard terminology coding for allergy substance",
          fix: 'Add SNOMED CT coding to the "code" field. Example: {"code": {"coding": [{"system": "http://snomed.info/sct", "code": "764146007", "display": "Penicillin"}]}}',
          context:
            "Without standardized allergy coding, drug interaction checks fail across borders, creating a direct patient safety risk.",
        };
      }
      return { passed: true, message: "Standard allergy coding present" };
    },
  },
  {
    id: "PS-ALG-002",
    name: "Clinical status",
    description: "AllergyIntolerance must have a clinical status (active, inactive, resolved)",
    category: "allergy",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "required",
    context:
      "An allergy that was disproven or has resolved should not trigger alerts. Without clinical status, systems must treat all allergies as active, leading to alert fatigue that paradoxically reduces patient safety.",
    check: (resource) => {
      if (!resource.clinicalStatus) {
        return {
          passed: false,
          message: "Missing clinical status for allergy",
          fix: 'Add "clinicalStatus" with an appropriate code. Example: {"clinicalStatus": {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical", "code": "active", "display": "Active"}]}}',
          context:
            "Without status, all allergies appear active, causing excessive alerts and potential 'alert fatigue' that may lead clinicians to dismiss real warnings.",
        };
      }
      return { passed: true, message: "Clinical status present" };
    },
  },
  {
    id: "PS-ALG-003",
    name: "Patient reference",
    description: "AllergyIntolerance must reference the patient",
    category: "allergy",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "Allergy records must be linked to the correct patient. An unlinked allergy record is both clinically useless and potentially dangerous if incorrectly associated with another patient.",
    check: (resource) => {
      if (!hasField(resource, "patient.reference")) {
        return {
          passed: false,
          message: "Missing patient reference",
          fix: 'Add "patient" with a reference to the Patient resource. Example: {"patient": {"reference": "Patient/12345"}}',
          context:
            "Unlinked allergy records cannot be included in patient summaries and are invisible to clinical decision support systems.",
        };
      }
      return { passed: true, message: "Patient reference present" };
    },
  },
  {
    id: "PS-ALG-004",
    name: "Allergy type classification",
    description: "Should specify whether this is an allergy or intolerance",
    category: "allergy",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "recommended",
    context:
      "The distinction between allergy (immune-mediated, potentially life-threatening) and intolerance (non-immune, uncomfortable but rarely dangerous) affects clinical decision-making. A true penicillin allergy contraindicates all beta-lactams; an intolerance may allow careful administration under observation.",
    check: (resource) => {
      const valid = ["allergy", "intolerance"];
      if (!resource.type || !valid.includes(resource.type as string)) {
        return {
          passed: false,
          message: `Missing or invalid type: "${resource.type || "none"}"`,
          fix: 'Set "type" to either "allergy" (immune-mediated) or "intolerance" (non-immune). Example: {"type": "allergy"}',
          context:
            "Without type classification, clinicians cannot distinguish life-threatening allergies from manageable intolerances, affecting treatment decisions.",
        };
      }
      return { passed: true, message: "Allergy type classification present" };
    },
  },
  {
    id: "PS-ALG-005",
    name: "Criticality level",
    description: "Should indicate the potential clinical harm (low, high, unable-to-assess)",
    category: "allergy",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "recommended",
    context:
      "Criticality helps triage allergies. A 'high' criticality (e.g., anaphylaxis to peanuts) demands absolute avoidance, while 'low' criticality (e.g., mild rash from adhesive tape) allows more flexibility in treatment planning.",
    check: (resource) => {
      const valid = ["low", "high", "unable-to-assess"];
      if (!resource.criticality || !valid.includes(resource.criticality as string)) {
        return {
          passed: false,
          message: `Missing or invalid criticality: "${resource.criticality || "none"}"`,
          fix: 'Set "criticality" to one of: "low", "high", or "unable-to-assess". Example: {"criticality": "high"}',
          context:
            "Without criticality, emergency teams abroad cannot quickly assess which allergies pose immediate life-threatening risks.",
        };
      }
      return { passed: true, message: "Criticality level specified" };
    },
  },
  {
    id: "PS-ALG-006",
    name: "Reaction details",
    description: "Should include at least one reaction with manifestation",
    category: "allergy",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "optional",
    context:
      "Reaction details (e.g., 'anaphylaxis', 'urticaria') provide clinicians with crucial context for risk assessment. A penicillin allergy with 'mild rash' has very different implications than one with 'anaphylactic shock'.",
    check: (resource) => {
      const reactions = resource.reaction;
      if (!Array.isArray(reactions) || reactions.length === 0) {
        return {
          passed: false,
          message: "Missing reaction details",
          fix: 'Add "reaction" array with manifestation. Example: {"reaction": [{"manifestation": [{"coding": [{"system": "http://snomed.info/sct", "code": "39579001", "display": "Anaphylaxis"}]}], "severity": "severe"}]}',
          context:
            "Reaction details help clinicians abroad assess the severity and nature of past reactions to make informed treatment decisions.",
        };
      }
      return { passed: true, message: "Reaction details present" };
    },
  },
];

// =============================================================================
// Encounter Validation Rules
// =============================================================================

const encounterRules: ValidationRule[] = [
  {
    id: "PS-ENC-001",
    name: "Encounter status",
    description: "Encounter must have a valid status",
    category: "encounter",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "required",
    context:
      "Encounter status determines whether clinical data from this visit is final and trustworthy. Sharing data from an 'in-progress' encounter may include preliminary assessments not yet reviewed by the attending physician.",
    check: (resource) => {
      const valid = [
        "planned",
        "arrived",
        "triaged",
        "in-progress",
        "onleave",
        "finished",
        "cancelled",
        "entered-in-error",
        "unknown",
      ];
      if (!resource.status || !valid.includes(resource.status as string)) {
        return {
          passed: false,
          message: `Invalid or missing encounter status: "${resource.status || "none"}"`,
          fix: `Set "status" to one of: ${valid.join(", ")}. Example: {"status": "finished"}`,
          context:
            "Without a valid status, cross-border systems cannot determine if this encounter's data is complete and reliable.",
        };
      }
      return { passed: true, message: "Valid encounter status" };
    },
  },
  {
    id: "PS-ENC-002",
    name: "Encounter class",
    description: "Encounter must specify the class (inpatient, outpatient, emergency, etc.)",
    category: "encounter",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "required",
    context:
      "Encounter class (ambulatory, inpatient, emergency) determines the clinical context and expected data content. An emergency encounter abroad triggers different follow-up protocols than a routine outpatient visit.",
    check: (resource) => {
      if (!resource.class) {
        return {
          passed: false,
          message: "Missing encounter class",
          fix: 'Add "class" as a Coding with the encounter class. Example: {"class": {"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode", "code": "AMB", "display": "ambulatory"}}',
          context:
            "Without encounter class, receiving systems cannot contextualize the clinical data or apply appropriate care protocols.",
        };
      }
      return { passed: true, message: "Encounter class specified" };
    },
  },
  {
    id: "PS-ENC-003",
    name: "Patient reference",
    description: "Encounter must reference the patient",
    category: "encounter",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(a)",
    severity: "required",
    context:
      "An encounter record must be linked to a patient to form part of their health history. Without this link, clinical observations and diagnoses from the encounter cannot be attributed to the correct patient.",
    check: (resource) => {
      if (!hasField(resource, "subject.reference")) {
        return {
          passed: false,
          message: "Missing subject reference to Patient",
          fix: 'Add "subject" with a reference to the Patient resource. Example: {"subject": {"reference": "Patient/12345"}}',
          context:
            "Without a patient reference, this encounter and all its associated clinical data become orphaned and clinically useless.",
        };
      }
      return { passed: true, message: "Patient reference present" };
    },
  },
  {
    id: "PS-ENC-004",
    name: "Encounter period",
    description: "Encounter should have a period with at least a start date",
    category: "encounter",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "recommended",
    context:
      "Encounter timing establishes when care was delivered, which is essential for constructing a chronological health timeline and determining whether findings are current or historical.",
    check: (resource) => {
      const period = resource.period as Record<string, unknown> | undefined;
      if (!period || !period.start) {
        return {
          passed: false,
          message: "Missing encounter period (start date)",
          fix: 'Add "period" with at least a "start" date. Example: {"period": {"start": "2025-01-15T09:00:00+01:00", "end": "2025-01-15T09:45:00+01:00"}}',
          context:
            "Without timing information, this encounter cannot be placed in the patient's health timeline, limiting clinical utility.",
        };
      }
      return { passed: true, message: "Encounter period with start date present" };
    },
  },
  {
    id: "PS-ENC-005",
    name: "Encounter type",
    description: "Encounter should specify the type of service provided",
    category: "encounter",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "recommended",
    context:
      "Encounter type (e.g., consultation, follow-up, procedure) provides clinical context about what occurred during the visit. This helps foreign clinicians understand the purpose and scope of the encounter.",
    check: (resource) => {
      const types = resource.type;
      if (!Array.isArray(types) || types.length === 0) {
        return {
          passed: false,
          message: "Missing encounter type",
          fix: 'Add "type" array with coded encounter type. Example: {"type": [{"coding": [{"system": "http://snomed.info/sct", "code": "11429006", "display": "Consultation"}]}]}',
          context:
            "Without encounter type, clinicians abroad cannot determine what kind of clinical visit this was, limiting their ability to interpret the associated findings.",
        };
      }
      return { passed: true, message: "Encounter type specified" };
    },
  },
  {
    id: "PS-ENC-006",
    name: "Service provider organization",
    description: "Encounter should identify the healthcare organization",
    category: "encounter",
    regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)(b)",
    severity: "optional",
    context:
      "Identifying the treating organization enables follow-up communication between healthcare providers across borders and supports continuity of care when patients return home.",
    check: (resource) => {
      const hasServiceProvider =
        hasField(resource, "serviceProvider.reference") ||
        hasField(resource, "serviceProvider.display");
      if (!hasServiceProvider) {
        return {
          passed: false,
          message: "Missing service provider (organization) reference",
          fix: 'Add "serviceProvider" with a reference or display. Example: {"serviceProvider": {"reference": "Organization/hospital-123", "display": "Hospital Universitario La Paz"}}',
          context:
            "Without organization identification, the patient's home clinician cannot contact the treating facility for clinical queries or record requests.",
        };
      }
      return { passed: true, message: "Service provider organization identified" };
    },
  },
];

// =============================================================================
// Validation Engine
// =============================================================================

export function validateResource(
  resource: Record<string, unknown>
): ValidationReport {
  const resourceType = resource.resourceType as string;
  let rules: ValidationRule[];

  switch (resourceType) {
    case "Patient":
      rules = patientRules;
      break;
    case "Observation":
      rules = observationRules;
      break;
    case "MedicationRequest":
      rules = medicationRules;
      break;
    case "Condition":
      rules = conditionRules;
      break;
    case "AllergyIntolerance":
      rules = allergyIntoleranceRules;
      break;
    case "Encounter":
      rules = encounterRules;
      break;
    default:
      rules = [
        {
          id: "GEN-001",
          name: "Resource type supported",
          description: "Check if the resource type is supported for EHDS validation",
          category: "general",
          regulation: "EHDS Regulation (EU) 2025/327, Article 5(1)",
          severity: "required",
          context:
            "The EHDS mandates specific data categories for cross-border exchange. Only supported resource types can be validated against EHDS requirements.",
          check: () => ({
            passed: false,
            message: `Resource type "${resourceType}" is not yet supported for EHDS validation. Supported types: Patient, Observation, MedicationRequest, Condition, AllergyIntolerance, Encounter`,
            fix: `Use one of the supported FHIR resource types: Patient, Observation, MedicationRequest, Condition, AllergyIntolerance, or Encounter. If "${resourceType}" is needed, it may need to be mapped to one of these types.`,
            context:
              "The EHDS initially focuses on patient summaries, ePrescriptions, lab results, discharge reports, and medical imaging — each mapped to specific FHIR resource types.",
          }),
        },
      ];
  }

  const results = rules.map((rule) => ({
    rule,
    result: rule.check(resource),
  }));

  return {
    resourceType,
    totalRules: results.length,
    passed: results.filter((r) => r.result.passed).length,
    failed: results.filter((r) => !r.result.passed).length,
    results,
  };
}

// =============================================================================
// Sample Resources — Realistic clinical data demonstrating various compliance states
// =============================================================================

export const sampleResources: {
  name: string;
  resourceType: string;
  resource: Record<string, unknown>;
}[] = [
  {
    name: "Fully Compliant EU Patient (Maria Garcia, Spain)",
    resourceType: "Patient",
    resource: {
      resourceType: "Patient",
      id: "patient-maria-garcia",
      identifier: [
        {
          system: "http://spain.es/dni",
          value: "12345678A",
          type: {
            coding: [
              {
                system: "http://terminology.hl7.org/CodeSystem/v2-0203",
                code: "NNCOUNTRY",
                display: "National Person Identifier",
              },
            ],
          },
        },
        { system: "http://hospital-la-paz.es/mrn", value: "MRN-2024-78432" },
      ],
      name: [
        { use: "official", family: "Garcia Lopez", given: ["Maria", "Elena"] },
      ],
      gender: "female",
      birthDate: "1985-03-15",
      address: [
        {
          use: "home",
          line: ["Calle Gran Via 42, 3B"],
          city: "Madrid",
          state: "Madrid",
          postalCode: "28013",
          country: "ES",
        },
      ],
      telecom: [
        { system: "phone", value: "+34612345678", use: "mobile" },
        { system: "email", value: "maria.garcia@email.es", use: "home" },
      ],
      communication: [
        {
          language: {
            coding: [{ system: "urn:ietf:bcp:47", code: "es" }],
            text: "Spanish",
          },
          preferred: true,
        },
      ],
    },
  },
  {
    name: "Non-Compliant Patient (missing critical fields)",
    resourceType: "Patient",
    resource: {
      resourceType: "Patient",
      id: "patient-incomplete",
      name: [{ given: ["John"] }],
      gender: "male",
    },
  },
  {
    name: "Lab Result — HbA1c (LOINC coded, UCUM units)",
    resourceType: "Observation",
    resource: {
      resourceType: "Observation",
      id: "obs-hba1c-001",
      status: "final",
      category: [
        {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/observation-category",
              code: "laboratory",
              display: "Laboratory",
            },
          ],
        },
      ],
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "4548-4",
            display: "Hemoglobin A1c/Hemoglobin.total in Blood",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      effectiveDateTime: "2025-01-10T08:30:00+01:00",
      valueQuantity: {
        value: 6.8,
        unit: "%",
        system: "http://unitsofmeasure.org",
        code: "%",
      },
      interpretation: [
        {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
              code: "H",
              display: "High",
            },
          ],
        },
      ],
      referenceRange: [
        {
          low: { value: 4.0, unit: "%" },
          high: { value: 5.6, unit: "%" },
          text: "Normal: 4.0-5.6%",
        },
      ],
    },
  },
  {
    name: "Observation — Missing terminology and units (non-compliant)",
    resourceType: "Observation",
    resource: {
      resourceType: "Observation",
      id: "obs-glucose-bad",
      status: "final",
      code: { text: "Fasting blood glucose" },
      subject: { reference: "Patient/patient-maria-garcia" },
      valueQuantity: { value: 126, unit: "mg/dL" },
    },
  },
  {
    name: "ePrescription — Metformin (fully compliant)",
    resourceType: "MedicationRequest",
    resource: {
      resourceType: "MedicationRequest",
      id: "rx-metformin-001",
      status: "active",
      intent: "order",
      medicationCodeableConcept: {
        coding: [
          {
            system: "http://www.whocc.no/atc",
            code: "A10BA02",
            display: "Metformin",
          },
          {
            system: "http://snomed.info/sct",
            code: "109081006",
            display: "Metformin hydrochloride (substance)",
          },
        ],
        text: "Metformin 850mg tablets",
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      requester: {
        reference: "Practitioner/dr-rodriguez-456",
        display: "Dr. Carlos Rodriguez Fernandez",
      },
      dosageInstruction: [
        {
          sequence: 1,
          text: "Take one tablet twice daily with meals",
          timing: {
            repeat: {
              frequency: 2,
              period: 1,
              periodUnit: "d",
            },
          },
          route: {
            coding: [
              {
                system: "http://snomed.info/sct",
                code: "26643006",
                display: "Oral route",
              },
            ],
          },
          doseAndRate: [
            {
              doseQuantity: {
                value: 850,
                unit: "mg",
                system: "http://unitsofmeasure.org",
                code: "mg",
              },
            },
          ],
        },
      ],
      dispenseRequest: {
        validityPeriod: {
          start: "2025-01-10",
          end: "2025-07-10",
        },
        numberOfRepeatsAllowed: 5,
        quantity: {
          value: 60,
          unit: "tablets",
        },
      },
    },
  },
  {
    name: "Penicillin Allergy (high criticality, with reaction)",
    resourceType: "AllergyIntolerance",
    resource: {
      resourceType: "AllergyIntolerance",
      id: "allergy-penicillin-001",
      clinicalStatus: {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical",
            code: "active",
            display: "Active",
          },
        ],
      },
      verificationStatus: {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification",
            code: "confirmed",
            display: "Confirmed",
          },
        ],
      },
      type: "allergy",
      category: ["medication"],
      criticality: "high",
      code: {
        coding: [
          {
            system: "http://snomed.info/sct",
            code: "764146007",
            display: "Penicillin (substance)",
          },
        ],
      },
      patient: { reference: "Patient/patient-maria-garcia" },
      onsetDateTime: "2010-05-20",
      reaction: [
        {
          substance: {
            coding: [
              {
                system: "http://snomed.info/sct",
                code: "764146007",
                display: "Penicillin",
              },
            ],
          },
          manifestation: [
            {
              coding: [
                {
                  system: "http://snomed.info/sct",
                  code: "39579001",
                  display: "Anaphylaxis",
                },
              ],
            },
          ],
          severity: "severe",
        },
      ],
    },
  },
  {
    name: "Emergency Encounter (fully documented)",
    resourceType: "Encounter",
    resource: {
      resourceType: "Encounter",
      id: "encounter-er-001",
      status: "finished",
      class: {
        system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
        code: "EMER",
        display: "emergency",
      },
      type: [
        {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: "50849002",
              display: "Emergency department patient visit",
            },
          ],
        },
      ],
      subject: { reference: "Patient/patient-maria-garcia" },
      period: {
        start: "2025-01-08T22:15:00+01:00",
        end: "2025-01-09T03:45:00+01:00",
      },
      reasonCode: [
        {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: "29857009",
              display: "Chest pain",
            },
          ],
        },
      ],
      serviceProvider: {
        reference: "Organization/hospital-la-paz",
        display: "Hospital Universitario La Paz, Madrid",
      },
    },
  },
];
