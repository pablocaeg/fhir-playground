import { FHIRResource } from "./hl7-to-fhir";

export interface PatientScenario {
  patient: FHIRResource;
  encounters: FHIRResource[];
  observations: FHIRResource[];
  conditions: FHIRResource[];
  medications: FHIRResource[];
  allergies: FHIRResource[];
}

export const samplePatientScenario: PatientScenario = {
  patient: {
    resourceType: "Patient",
    id: "patient-maria-garcia",
    identifier: [
      {
        use: "usual",
        type: {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/v2-0203",
              code: "MR",
            },
          ],
        },
        system: "http://hospital-madrid.es/mrn",
        value: "12345",
      },
    ],
    name: [
      {
        use: "official",
        family: "Garcia",
        given: ["Maria", "L"],
      },
    ],
    gender: "female",
    birthDate: "1985-03-15",
    address: [
      {
        use: "home",
        line: ["Calle Mayor 42"],
        city: "Madrid",
        postalCode: "28013",
        country: "ES",
      },
    ],
    telecom: [
      {
        system: "phone",
        value: "+34612345678",
        use: "mobile",
      },
    ],
  },

  encounters: [
    {
      resourceType: "Encounter",
      id: "encounter-admission",
      status: "finished",
      class: [
        {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
              code: "IMP",
              display: "inpatient encounter",
            },
          ],
        },
      ],
      type: [
        {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: "32485007",
              display: "Hospital admission",
            },
          ],
        },
      ],
      subject: { reference: "Patient/patient-maria-garcia" },
      period: {
        start: "2025-09-24T10:30:00Z",
        end: "2025-09-28T16:00:00Z",
      },
      reasonCode: [
        {
          coding: [
            {
              system: "http://hl7.org/fhir/sid/icd-10",
              code: "I21.0",
              display: "ST elevation myocardial infarction",
            },
          ],
        },
      ],
    },
    {
      resourceType: "Encounter",
      id: "encounter-followup",
      status: "finished",
      class: [
        {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
              code: "AMB",
              display: "ambulatory",
            },
          ],
        },
      ],
      type: [
        {
          coding: [
            {
              system: "http://snomed.info/sct",
              code: "185349003",
              display: "Follow-up visit",
            },
          ],
        },
      ],
      subject: { reference: "Patient/patient-maria-garcia" },
      period: {
        start: "2025-10-15T09:00:00Z",
        end: "2025-10-15T09:30:00Z",
      },
    },
  ],

  observations: [
    {
      resourceType: "Observation",
      id: "obs-hemoglobin",
      status: "final",
      category: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/observation-category",
              code: "laboratory",
            },
          ],
        },
      ],
      code: {
        coding: [
          { system: "http://loinc.org", code: "718-7", display: "Hemoglobin" },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      encounter: { reference: "Encounter/encounter-admission" },
      valueQuantity: { value: 13.2, unit: "g/dL", system: "http://unitsofmeasure.org" },
      referenceRange: [{ low: { value: 12.0 }, high: { value: 16.0 } }],
    },
    {
      resourceType: "Observation",
      id: "obs-wbc",
      status: "final",
      category: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/observation-category",
              code: "laboratory",
            },
          ],
        },
      ],
      code: {
        coding: [{ system: "http://loinc.org", code: "6690-2", display: "WBC" }],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      encounter: { reference: "Encounter/encounter-admission" },
      valueQuantity: { value: 11.5, unit: "10*3/uL", system: "http://unitsofmeasure.org" },
      interpretation: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
              code: "H",
              display: "High",
            },
          ],
        },
      ],
      referenceRange: [{ low: { value: 4.5 }, high: { value: 11.0 } }],
    },
    {
      resourceType: "Observation",
      id: "obs-bp",
      status: "final",
      category: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/observation-category",
              code: "vital-signs",
            },
          ],
        },
      ],
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "85354-9",
            display: "Blood pressure panel",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      component: [
        {
          code: {
            coding: [
              { system: "http://loinc.org", code: "8480-6", display: "Systolic" },
            ],
          },
          valueQuantity: { value: 142, unit: "mmHg" },
        },
        {
          code: {
            coding: [
              { system: "http://loinc.org", code: "8462-4", display: "Diastolic" },
            ],
          },
          valueQuantity: { value: 88, unit: "mmHg" },
        },
      ],
    },
    {
      resourceType: "Observation",
      id: "obs-troponin",
      status: "final",
      category: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/observation-category",
              code: "laboratory",
            },
          ],
        },
      ],
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "6598-7",
            display: "Troponin T",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      encounter: { reference: "Encounter/encounter-admission" },
      valueQuantity: { value: 0.45, unit: "ng/mL", system: "http://unitsofmeasure.org" },
      interpretation: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
              code: "H",
              display: "High",
            },
          ],
        },
      ],
      referenceRange: [{ high: { value: 0.04 } }],
    },
  ],

  conditions: [
    {
      resourceType: "Condition",
      id: "cond-stemi",
      clinicalStatus: {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/condition-clinical",
            code: "active",
          },
        ],
      },
      verificationStatus: {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/condition-ver-status",
            code: "confirmed",
          },
        ],
      },
      code: {
        coding: [
          {
            system: "http://hl7.org/fhir/sid/icd-10",
            code: "I21.0",
            display: "ST elevation myocardial infarction",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      encounter: { reference: "Encounter/encounter-admission" },
      onsetDateTime: "2025-09-24",
    },
    {
      resourceType: "Condition",
      id: "cond-hypertension",
      clinicalStatus: {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/condition-clinical",
            code: "active",
          },
        ],
      },
      code: {
        coding: [
          {
            system: "http://hl7.org/fhir/sid/icd-10",
            code: "I10",
            display: "Essential hypertension",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      onsetDateTime: "2020-06-01",
    },
  ],

  medications: [
    {
      resourceType: "MedicationRequest",
      id: "med-aspirin",
      status: "active",
      intent: "order",
      medicationCodeableConcept: {
        coding: [
          {
            system: "http://www.nlm.nih.gov/research/umls/rxnorm",
            code: "1191",
            display: "Aspirin",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      reasonReference: [{ reference: "Condition/cond-stemi" }],
      dosageInstruction: [
        {
          text: "100mg once daily",
          timing: { repeat: { frequency: 1, period: 1, periodUnit: "d" } },
          doseAndRate: [
            {
              doseQuantity: { value: 100, unit: "mg" },
            },
          ],
        },
      ],
    },
    {
      resourceType: "MedicationRequest",
      id: "med-atorvastatin",
      status: "active",
      intent: "order",
      medicationCodeableConcept: {
        coding: [
          {
            system: "http://www.nlm.nih.gov/research/umls/rxnorm",
            code: "83367",
            display: "Atorvastatin",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      reasonReference: [{ reference: "Condition/cond-stemi" }],
      dosageInstruction: [
        {
          text: "40mg once daily at bedtime",
          timing: { repeat: { frequency: 1, period: 1, periodUnit: "d" } },
          doseAndRate: [
            {
              doseQuantity: { value: 40, unit: "mg" },
            },
          ],
        },
      ],
    },
    {
      resourceType: "MedicationRequest",
      id: "med-metoprolol",
      status: "active",
      intent: "order",
      medicationCodeableConcept: {
        coding: [
          {
            system: "http://www.nlm.nih.gov/research/umls/rxnorm",
            code: "6918",
            display: "Metoprolol",
          },
        ],
      },
      subject: { reference: "Patient/patient-maria-garcia" },
      reasonReference: [{ reference: "Condition/cond-hypertension" }],
      dosageInstruction: [
        {
          text: "50mg twice daily",
          timing: { repeat: { frequency: 2, period: 1, periodUnit: "d" } },
          doseAndRate: [
            {
              doseQuantity: { value: 50, unit: "mg" },
            },
          ],
        },
      ],
    },
  ],

  allergies: [
    {
      resourceType: "AllergyIntolerance",
      id: "allergy-penicillin",
      clinicalStatus: {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical",
            code: "active",
          },
        ],
      },
      type: "allergy",
      category: ["medication"],
      criticality: "high",
      code: {
        coding: [
          {
            system: "http://www.nlm.nih.gov/research/umls/rxnorm",
            code: "7980",
            display: "Penicillin",
          },
        ],
      },
      patient: { reference: "Patient/patient-maria-garcia" },
      reaction: [
        {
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
  ],
};
