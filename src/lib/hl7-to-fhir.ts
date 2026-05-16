import { HL7Message, HL7Segment } from "./hl7-parser";

export interface FHIRResource {
  resourceType: string;
  id?: string;
  meta?: { profile?: string[] };
  [key: string]: unknown;
}

export interface FHIRBundle {
  resourceType: "Bundle";
  type: "transaction";
  entry: { resource: FHIRResource; fullUrl: string }[];
}

export interface FieldMapping {
  hl7Field: string;      // e.g. "PID.5.1"
  hl7Name: string;       // e.g. "Family Name"
  fhirPath: string;      // e.g. "Patient.name[0].family"
  value: string;         // The actual value that was mapped
  notes?: string;        // Any transformation notes (e.g. "Gender code M → male")
}

export interface MappingLink {
  sourceSegment: string;
  sourceIndex: number;
  targetResource: string;
  targetIndex: number;
  description: string;
  fieldMappings: FieldMapping[];
}

function getField(segment: HL7Segment, index: number, component = 0): string {
  const field = segment.fields[index - 1];
  if (!field) return "";
  return field[component] || "";
}

function formatHL7Date(raw: string): string {
  if (!raw || raw.length < 8) return raw;
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}

function convertPIDToPatient(pid: HL7Segment): {
  resource: FHIRResource;
  fieldMappings: FieldMapping[];
} {
  const fieldMappings: FieldMapping[] = [];

  const familyName = getField(pid, 5, 0);
  const givenName = getField(pid, 5, 1);
  const middleName = getField(pid, 5, 2);
  const dob = getField(pid, 7);
  const gender = getField(pid, 8);
  const street = getField(pid, 11, 0);
  const city = getField(pid, 11, 2);
  const state = getField(pid, 11, 3);
  const postalCode = getField(pid, 11, 4);
  const mrn = getField(pid, 3, 0);

  const genderMap: Record<string, string> = {
    M: "male",
    F: "female",
    O: "other",
    U: "unknown",
  };

  // Track field mappings
  if (mrn) {
    fieldMappings.push({
      hl7Field: "PID.3.1",
      hl7Name: "Patient Identifier",
      fhirPath: "Patient.identifier[0].value",
      value: mrn,
    });
  }

  if (familyName) {
    fieldMappings.push({
      hl7Field: "PID.5.1",
      hl7Name: "Family Name",
      fhirPath: "Patient.name[0].family",
      value: familyName,
    });
  }

  if (givenName) {
    fieldMappings.push({
      hl7Field: "PID.5.2",
      hl7Name: "Given Name",
      fhirPath: "Patient.name[0].given[0]",
      value: givenName,
    });
  }

  if (middleName) {
    fieldMappings.push({
      hl7Field: "PID.5.3",
      hl7Name: "Middle Name",
      fhirPath: "Patient.name[0].given[1]",
      value: middleName,
    });
  }

  if (dob) {
    const formattedDob = formatHL7Date(dob);
    fieldMappings.push({
      hl7Field: "PID.7",
      hl7Name: "Date of Birth",
      fhirPath: "Patient.birthDate",
      value: formattedDob,
      notes: `Date format ${dob} → ${formattedDob}`,
    });
  }

  if (gender) {
    const mappedGender = genderMap[gender] || "unknown";
    fieldMappings.push({
      hl7Field: "PID.8",
      hl7Name: "Administrative Sex",
      fhirPath: "Patient.gender",
      value: mappedGender,
      notes: `Gender code ${gender} → ${mappedGender}`,
    });
  }

  if (street) {
    fieldMappings.push({
      hl7Field: "PID.11.1",
      hl7Name: "Street Address",
      fhirPath: "Patient.address[0].line[0]",
      value: street,
    });
  }

  if (city) {
    fieldMappings.push({
      hl7Field: "PID.11.3",
      hl7Name: "City",
      fhirPath: "Patient.address[0].city",
      value: city,
    });
  }

  if (state) {
    fieldMappings.push({
      hl7Field: "PID.11.4",
      hl7Name: "State",
      fhirPath: "Patient.address[0].state",
      value: state,
    });
  }

  if (postalCode) {
    fieldMappings.push({
      hl7Field: "PID.11.5",
      hl7Name: "Postal Code",
      fhirPath: "Patient.address[0].postalCode",
      value: postalCode,
    });
  }

  const patient: FHIRResource = {
    resourceType: "Patient",
    id: mrn || "patient-1",
    meta: {
      profile: ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient"],
    },
    identifier: [
      {
        use: "usual",
        type: {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/v2-0203",
              code: "MR",
              display: "Medical Record Number",
            },
          ],
        },
        value: mrn,
      },
    ],
    name: [
      {
        use: "official",
        family: familyName,
        given: [givenName, middleName].filter(Boolean),
      },
    ],
    gender: genderMap[gender] || "unknown",
    birthDate: dob ? formatHL7Date(dob) : undefined,
    address: [
      {
        use: "home",
        line: street ? [street] : undefined,
        city: city || undefined,
        state: state || undefined,
        postalCode: postalCode || undefined,
      },
    ],
  };

  return { resource: patient, fieldMappings };
}

function convertPV1ToEncounter(
  pv1: HL7Segment,
  patientId: string
): { resource: FHIRResource; fieldMappings: FieldMapping[] } {
  const fieldMappings: FieldMapping[] = [];

  const patientClass = getField(pv1, 2);
  const location = getField(pv1, 3, 0);
  const room = getField(pv1, 3, 1);
  const bed = getField(pv1, 3, 2);
  const attendingId = getField(pv1, 7, 0);
  const attendingFamily = getField(pv1, 7, 1);
  const attendingGiven = getField(pv1, 7, 2);
  const admitDate = getField(pv1, 44);

  const classMap: Record<string, { code: string; display: string }> = {
    I: { code: "IMP", display: "inpatient encounter" },
    O: { code: "AMB", display: "ambulatory" },
    E: { code: "EMER", display: "emergency" },
    P: { code: "PRENC", display: "pre-admission" },
  };

  const encounterClass = classMap[patientClass] || {
    code: "AMB",
    display: "ambulatory",
  };

  // Track field mappings
  if (patientClass) {
    fieldMappings.push({
      hl7Field: "PV1.2",
      hl7Name: "Patient Class",
      fhirPath: "Encounter.class[0].coding[0].code",
      value: encounterClass.code,
      notes: `Patient class ${patientClass} → ${encounterClass.code}`,
    });
  }

  if (location) {
    fieldMappings.push({
      hl7Field: "PV1.3.1",
      hl7Name: "Assigned Patient Location - Point of Care",
      fhirPath: "Encounter.location[0].location.display",
      value: location,
    });
  }

  if (room) {
    fieldMappings.push({
      hl7Field: "PV1.3.2",
      hl7Name: "Assigned Patient Location - Room",
      fhirPath: "Encounter.location[0].location.display",
      value: room,
      notes: "Combined with point of care and bed into location display",
    });
  }

  if (bed) {
    fieldMappings.push({
      hl7Field: "PV1.3.3",
      hl7Name: "Assigned Patient Location - Bed",
      fhirPath: "Encounter.location[0].location.display",
      value: bed,
      notes: "Combined with point of care and room into location display",
    });
  }

  if (attendingFamily) {
    fieldMappings.push({
      hl7Field: "PV1.7.2",
      hl7Name: "Attending Doctor - Family Name",
      fhirPath: "Encounter.participant[0].individual.display",
      value: attendingFamily,
    });
  }

  if (attendingGiven) {
    fieldMappings.push({
      hl7Field: "PV1.7.3",
      hl7Name: "Attending Doctor - Given Name",
      fhirPath: "Encounter.participant[0].individual.display",
      value: attendingGiven,
    });
  }

  if (attendingId) {
    fieldMappings.push({
      hl7Field: "PV1.7.1",
      hl7Name: "Attending Doctor - ID",
      fhirPath: "Encounter.participant[0].individual.identifier",
      value: attendingId,
    });
  }

  if (admitDate) {
    const formattedDate = formatHL7Date(admitDate);
    fieldMappings.push({
      hl7Field: "PV1.44",
      hl7Name: "Admit Date/Time",
      fhirPath: "Encounter.period.start",
      value: formattedDate,
      notes: admitDate !== formattedDate ? `Date format ${admitDate} → ${formattedDate}` : undefined,
    });
  }

  fieldMappings.push({
    hl7Field: "PV1",
    hl7Name: "Patient Visit (subject reference)",
    fhirPath: "Encounter.subject.reference",
    value: `Patient/${patientId}`,
    notes: "Reference to Patient resource derived from PID segment",
  });

  const resource: FHIRResource = {
    resourceType: "Encounter",
    id: "encounter-1",
    meta: {
      profile: ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-encounter"],
    },
    status: "in-progress",
    class: [
      {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
            code: encounterClass.code,
            display: encounterClass.display,
          },
        ],
      },
    ],
    subject: { reference: `Patient/${patientId}` },
    period: admitDate ? { start: formatHL7Date(admitDate) } : undefined,
    location: [
      {
        location: {
          display: [location, room, bed].filter(Boolean).join(" - "),
        },
      },
    ],
    participant: attendingFamily
      ? [
          {
            type: [
              {
                coding: [
                  {
                    system:
                      "http://terminology.hl7.org/CodeSystem/v3-ParticipationType",
                    code: "ATND",
                    display: "attender",
                  },
                ],
              },
            ],
            individual: {
              display: `${attendingGiven} ${attendingFamily}`.trim(),
              ...(attendingId
                ? { identifier: { value: attendingId } }
                : {}),
            },
          },
        ]
      : undefined,
  };

  return { resource, fieldMappings };
}

function convertOBXToObservation(
  obx: HL7Segment,
  patientId: string,
  index: number
): { resource: FHIRResource; fieldMappings: FieldMapping[] } {
  const fieldMappings: FieldMapping[] = [];

  const valueType = getField(obx, 2);
  const observationId = getField(obx, 3, 0);
  const observationText = getField(obx, 3, 1);
  const observationSystem = getField(obx, 3, 2);
  const value = getField(obx, 5);
  const units = getField(obx, 6, 0);
  const unitsSystem = getField(obx, 6, 2);
  const refRange = getField(obx, 7);
  const abnormalFlag = getField(obx, 8);
  const status = getField(obx, 11);
  const observationDateTime = getField(obx, 14);

  const statusMap: Record<string, string> = {
    F: "final",
    P: "preliminary",
    C: "corrected",
    X: "cancelled",
  };

  // Track field mappings
  if (valueType) {
    fieldMappings.push({
      hl7Field: "OBX.2",
      hl7Name: "Value Type",
      fhirPath: valueType === "NM" ? "Observation.valueQuantity" : "Observation.valueString",
      value: valueType,
      notes: `Value type ${valueType} determines FHIR value[x] type (${valueType === "NM" ? "valueQuantity" : "valueString"})`,
    });
  }

  if (observationId) {
    fieldMappings.push({
      hl7Field: "OBX.3.1",
      hl7Name: "Observation Identifier - Code",
      fhirPath: "Observation.code.coding[0].code",
      value: observationId,
    });
  }

  if (observationText) {
    fieldMappings.push({
      hl7Field: "OBX.3.2",
      hl7Name: "Observation Identifier - Text",
      fhirPath: "Observation.code.coding[0].display",
      value: observationText,
    });
  }

  if (observationSystem) {
    fieldMappings.push({
      hl7Field: "OBX.3.3",
      hl7Name: "Observation Identifier - Coding System",
      fhirPath: "Observation.code.coding[0].system",
      value: "http://loinc.org",
      notes: `Coding system ${observationSystem} → http://loinc.org`,
    });
  }

  if (value) {
    if (valueType === "NM") {
      fieldMappings.push({
        hl7Field: "OBX.5",
        hl7Name: "Observation Value",
        fhirPath: "Observation.valueQuantity.value",
        value: value,
        notes: `Numeric value parsed as float: ${parseFloat(value)}`,
      });
    } else {
      fieldMappings.push({
        hl7Field: "OBX.5",
        hl7Name: "Observation Value",
        fhirPath: "Observation.valueString",
        value: value,
      });
    }
  }

  if (units) {
    fieldMappings.push({
      hl7Field: "OBX.6.1",
      hl7Name: "Units - Identifier",
      fhirPath: "Observation.valueQuantity.unit",
      value: units,
    });
  }

  if (refRange) {
    fieldMappings.push({
      hl7Field: "OBX.7",
      hl7Name: "Reference Range",
      fhirPath: "Observation.referenceRange[0].text",
      value: refRange,
    });
  }

  if (abnormalFlag) {
    fieldMappings.push({
      hl7Field: "OBX.8",
      hl7Name: "Abnormal Flags",
      fhirPath: "Observation.interpretation[0].coding[0].code",
      value: abnormalFlag,
    });
  }

  if (status) {
    const mappedStatus = statusMap[status] || "final";
    fieldMappings.push({
      hl7Field: "OBX.11",
      hl7Name: "Observation Result Status",
      fhirPath: "Observation.status",
      value: mappedStatus,
      notes: `Status code ${status} → ${mappedStatus}`,
    });
  }

  if (observationDateTime) {
    const formattedDate = formatHL7Date(observationDateTime);
    fieldMappings.push({
      hl7Field: "OBX.14",
      hl7Name: "Date/Time of Observation",
      fhirPath: "Observation.effectiveDateTime",
      value: formattedDate,
      notes: observationDateTime !== formattedDate
        ? `Date format ${observationDateTime} → ${formattedDate}`
        : undefined,
    });
  }

  fieldMappings.push({
    hl7Field: "OBX",
    hl7Name: "Observation (subject reference)",
    fhirPath: "Observation.subject.reference",
    value: `Patient/${patientId}`,
    notes: "Reference to Patient resource derived from PID segment",
  });

  const observation: FHIRResource = {
    resourceType: "Observation",
    id: `observation-${index}`,
    meta: {
      profile: ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab"],
    },
    status: statusMap[status] || "final",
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
          code: observationId,
          display: observationText || observationId,
        },
      ],
      text: observationText || observationId,
    },
    subject: { reference: `Patient/${patientId}` },
    effectiveDateTime: observationDateTime
      ? formatHL7Date(observationDateTime)
      : undefined,
    interpretation: abnormalFlag
      ? [
          {
            coding: [
              {
                system:
                  "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                code: abnormalFlag,
              },
            ],
          },
        ]
      : undefined,
    referenceRange: refRange ? [{ text: refRange }] : undefined,
  };

  if (valueType === "NM" && value) {
    observation.valueQuantity = {
      value: parseFloat(value),
      unit: units,
      system: unitsSystem || "http://unitsofmeasure.org",
      code: units,
    };
  } else if (value) {
    observation.valueString = value;
  }

  return { resource: observation, fieldMappings };
}

function convertMSHToMessageHeader(msh: HL7Segment): {
  resource: FHIRResource;
  fieldMappings: FieldMapping[];
} {
  const fieldMappings: FieldMapping[] = [];

  const sendingApp = getField(msh, 3);
  const sendingFacility = getField(msh, 4);
  const receivingApp = getField(msh, 5);
  const receivingFacility = getField(msh, 6);
  const messageDateTime = getField(msh, 7);
  const messageType = getField(msh, 9, 0);
  const messageEvent = getField(msh, 9, 1);
  const messageControlId = getField(msh, 10);
  const version = getField(msh, 12);

  if (sendingApp) {
    fieldMappings.push({
      hl7Field: "MSH.3",
      hl7Name: "Sending Application",
      fhirPath: "MessageHeader.source.name",
      value: sendingApp,
    });
  }

  if (sendingFacility) {
    fieldMappings.push({
      hl7Field: "MSH.4",
      hl7Name: "Sending Facility",
      fhirPath: "MessageHeader.source.endpoint",
      value: `urn:oid:${sendingFacility}`,
      notes: `Facility ID wrapped as URN: ${sendingFacility} → urn:oid:${sendingFacility}`,
    });
  }

  if (receivingApp) {
    fieldMappings.push({
      hl7Field: "MSH.5",
      hl7Name: "Receiving Application",
      fhirPath: "MessageHeader.destination[0].name",
      value: receivingApp,
    });
  }

  if (receivingFacility) {
    fieldMappings.push({
      hl7Field: "MSH.6",
      hl7Name: "Receiving Facility",
      fhirPath: "MessageHeader.destination[0].endpoint",
      value: `urn:oid:${receivingFacility}`,
      notes: `Facility ID wrapped as URN: ${receivingFacility} → urn:oid:${receivingFacility}`,
    });
  }

  if (messageDateTime) {
    const formattedDate = formatHL7Date(messageDateTime);
    fieldMappings.push({
      hl7Field: "MSH.7",
      hl7Name: "Date/Time of Message",
      fhirPath: "MessageHeader.meta.lastUpdated",
      value: formattedDate,
      notes: messageDateTime !== formattedDate
        ? `Date format ${messageDateTime} → ${formattedDate}`
        : undefined,
    });
  }

  if (messageType && messageEvent) {
    fieldMappings.push({
      hl7Field: "MSH.9.1",
      hl7Name: "Message Type",
      fhirPath: "MessageHeader.eventCoding.code",
      value: `${messageType}^${messageEvent}`,
    });
  }

  if (messageControlId) {
    fieldMappings.push({
      hl7Field: "MSH.10",
      hl7Name: "Message Control ID",
      fhirPath: "MessageHeader.id",
      value: messageControlId,
    });
  }

  if (version) {
    fieldMappings.push({
      hl7Field: "MSH.12",
      hl7Name: "Version ID",
      fhirPath: "MessageHeader.definition",
      value: version,
      notes: `HL7 version ${version} mapped to FHIR R4 MessageHeader`,
    });
  }

  const resource: FHIRResource = {
    resourceType: "MessageHeader",
    id: messageControlId || "message-header-1",
    meta: {
      lastUpdated: messageDateTime ? formatHL7Date(messageDateTime) : undefined,
    } as { profile?: string[]; lastUpdated?: string },
    eventCoding: {
      system: "http://terminology.hl7.org/CodeSystem/v2-0003",
      code: `${messageType}^${messageEvent}`,
    },
    source: {
      name: sendingApp,
      endpoint: `urn:oid:${sendingFacility || "unknown"}`,
    },
    destination: [
      {
        name: receivingApp,
        endpoint: `urn:oid:${receivingFacility || "unknown"}`,
      },
    ],
  };

  return { resource, fieldMappings };
}

function convertAL1ToAllergyIntolerance(
  al1: HL7Segment,
  patientId: string,
  segIndex: number
): { resource: FHIRResource; fieldMappings: FieldMapping[] } {
  const fieldMappings: FieldMapping[] = [];

  const allergyType = getField(al1, 2);
  const allergenCode = getField(al1, 3, 0);
  const allergenText = getField(al1, 3, 1);
  const allergenSystem = getField(al1, 3, 2);
  const severity = getField(al1, 4);
  const reaction = getField(al1, 5, 0);

  const typeMap: Record<string, string> = {
    DA: "medication",
    FA: "food",
    EA: "environment",
  };

  const severityMap: Record<string, string> = {
    SV: "severe",
    MO: "moderate",
    MI: "mild",
  };

  if (allergyType) {
    const mappedType = typeMap[allergyType] || allergyType;
    fieldMappings.push({
      hl7Field: "AL1.2",
      hl7Name: "Allergy Type",
      fhirPath: "AllergyIntolerance.category[0]",
      value: mappedType,
      notes: allergyType !== mappedType
        ? `Allergy type ${allergyType} → ${mappedType}`
        : undefined,
    });
  }

  if (allergenCode) {
    fieldMappings.push({
      hl7Field: "AL1.3.1",
      hl7Name: "Allergen Code",
      fhirPath: "AllergyIntolerance.code.coding[0].code",
      value: allergenCode,
    });
  }

  if (allergenText) {
    fieldMappings.push({
      hl7Field: "AL1.3.2",
      hl7Name: "Allergen Description",
      fhirPath: "AllergyIntolerance.code.text",
      value: allergenText,
    });
  }

  if (allergenSystem) {
    fieldMappings.push({
      hl7Field: "AL1.3.3",
      hl7Name: "Allergen Coding System",
      fhirPath: "AllergyIntolerance.code.coding[0].system",
      value: allergenSystem,
    });
  }

  if (severity) {
    const mappedSeverity = severityMap[severity] || "mild";
    fieldMappings.push({
      hl7Field: "AL1.4",
      hl7Name: "Allergy Severity",
      fhirPath: "AllergyIntolerance.reaction[0].severity",
      value: mappedSeverity,
      notes: `Severity code ${severity} → ${mappedSeverity}`,
    });
  }

  if (reaction) {
    fieldMappings.push({
      hl7Field: "AL1.5.1",
      hl7Name: "Allergy Reaction",
      fhirPath: "AllergyIntolerance.reaction[0].manifestation[0].text",
      value: reaction,
    });
  }

  fieldMappings.push({
    hl7Field: "AL1",
    hl7Name: "Allergy (patient reference)",
    fhirPath: "AllergyIntolerance.patient.reference",
    value: `Patient/${patientId}`,
    notes: "Reference to Patient resource derived from PID segment",
  });

  const resource: FHIRResource = {
    resourceType: "AllergyIntolerance",
    id: `allergy-${segIndex}`,
    meta: {
      profile: ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-allergyintolerance"],
    },
    clinicalStatus: {
      coding: [
        {
          system:
            "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical",
          code: "active",
          display: "Active",
        },
      ],
    },
    verificationStatus: {
      coding: [
        {
          system:
            "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification",
          code: "confirmed",
          display: "Confirmed",
        },
      ],
    },
    category: allergyType && typeMap[allergyType]
      ? [typeMap[allergyType]]
      : undefined,
    code: {
      coding: allergenCode
        ? [
            {
              system: allergenSystem || undefined,
              code: allergenCode,
              display: allergenText || allergenCode,
            },
          ]
        : undefined,
      text: allergenText,
    },
    patient: { reference: `Patient/${patientId}` },
    reaction: reaction
      ? [
          {
            manifestation: [
              {
                coding: [
                  {
                    display: reaction,
                  },
                ],
                text: reaction,
              },
            ],
            severity: severityMap[severity] || "mild",
          },
        ]
      : undefined,
  };

  return { resource, fieldMappings };
}

function convertDG1ToCondition(
  dg1: HL7Segment,
  patientId: string,
  segIndex: number
): { resource: FHIRResource; fieldMappings: FieldMapping[] } {
  const fieldMappings: FieldMapping[] = [];

  const diagCode = getField(dg1, 3, 0);
  const diagText = getField(dg1, 3, 1);
  const diagSystem = getField(dg1, 3, 2);
  const diagType = getField(dg1, 6);
  const diagDateTime = getField(dg1, 5);

  const systemMap: Record<string, string> = {
    I10: "http://hl7.org/fhir/sid/icd-10",
    I9: "http://hl7.org/fhir/sid/icd-9-cm",
    SCT: "http://snomed.info/sct",
  };

  if (diagCode) {
    fieldMappings.push({
      hl7Field: "DG1.3.1",
      hl7Name: "Diagnosis Code",
      fhirPath: "Condition.code.coding[0].code",
      value: diagCode,
    });
  }

  if (diagText) {
    fieldMappings.push({
      hl7Field: "DG1.3.2",
      hl7Name: "Diagnosis Description",
      fhirPath: "Condition.code.coding[0].display",
      value: diagText,
    });
  }

  if (diagSystem) {
    const mappedSystem = systemMap[diagSystem] || "http://snomed.info/sct";
    fieldMappings.push({
      hl7Field: "DG1.3.3",
      hl7Name: "Diagnosis Coding System",
      fhirPath: "Condition.code.coding[0].system",
      value: mappedSystem,
      notes: `Coding system ${diagSystem} → ${mappedSystem}`,
    });
  }

  if (diagDateTime) {
    const formattedDate = formatHL7Date(diagDateTime);
    fieldMappings.push({
      hl7Field: "DG1.5",
      hl7Name: "Diagnosis Date/Time",
      fhirPath: "Condition.onsetDateTime",
      value: formattedDate,
      notes: diagDateTime !== formattedDate
        ? `Date format ${diagDateTime} → ${formattedDate}`
        : undefined,
    });
  }

  if (diagType) {
    const categoryMap: Record<string, string> = {
      A: "encounter-diagnosis",
      W: "problem-list-item",
      F: "encounter-diagnosis",
    };
    const mappedCategory = categoryMap[diagType] || "encounter-diagnosis";
    fieldMappings.push({
      hl7Field: "DG1.6",
      hl7Name: "Diagnosis Type",
      fhirPath: "Condition.category[0].coding[0].code",
      value: mappedCategory,
      notes: `Diagnosis type ${diagType} → ${mappedCategory}`,
    });
  }

  fieldMappings.push({
    hl7Field: "DG1",
    hl7Name: "Diagnosis (subject reference)",
    fhirPath: "Condition.subject.reference",
    value: `Patient/${patientId}`,
    notes: "Reference to Patient resource derived from PID segment",
  });

  const diagCategoryCode = diagType === "W" ? "problem-list-item" : "encounter-diagnosis";

  const resource: FHIRResource = {
    resourceType: "Condition",
    id: `condition-${segIndex}`,
    meta: {
      profile: ["http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-encounter-diagnosis"],
    },
    clinicalStatus: {
      coding: [
        {
          system: "http://terminology.hl7.org/CodeSystem/condition-clinical",
          code: "active",
          display: "Active",
        },
      ],
    },
    verificationStatus: {
      coding: [
        {
          system: "http://terminology.hl7.org/CodeSystem/condition-ver-status",
          code: "confirmed",
          display: "Confirmed",
        },
      ],
    },
    category: [
      {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/condition-category",
            code: diagCategoryCode,
            display: diagCategoryCode === "encounter-diagnosis"
              ? "Encounter Diagnosis"
              : "Problem List Item",
          },
        ],
      },
    ],
    code: {
      coding: [
        {
          system: systemMap[diagSystem] || "http://snomed.info/sct",
          code: diagCode,
          display: diagText,
        },
      ],
      text: diagText,
    },
    subject: { reference: `Patient/${patientId}` },
    onsetDateTime: diagDateTime ? formatHL7Date(diagDateTime) : undefined,
  };

  return { resource, fieldMappings };
}

export function convertHL7ToFHIR(message: HL7Message): {
  bundle: FHIRBundle;
  mappings: MappingLink[];
} {
  const entries: { resource: FHIRResource; fullUrl: string }[] = [];
  const mappings: MappingLink[] = [];
  let patientId = "patient-1";
  let obxIndex = 0;

  message.segments.forEach((segment, segIndex) => {
    switch (segment.name) {
      case "MSH": {
        const { resource, fieldMappings } = convertMSHToMessageHeader(segment);
        entries.push({
          resource,
          fullUrl: `urn:uuid:${resource.id || "message-header-1"}`,
        });
        mappings.push({
          sourceSegment: "MSH",
          sourceIndex: segIndex,
          targetResource: "MessageHeader",
          targetIndex: entries.length - 1,
          description: "Message metadata → MessageHeader",
          fieldMappings,
        });
        break;
      }
      case "PID": {
        const { resource, fieldMappings } = convertPIDToPatient(segment);
        patientId = (resource.id as string) || "patient-1";
        entries.push({
          resource,
          fullUrl: `urn:uuid:${patientId}`,
        });
        mappings.push({
          sourceSegment: "PID",
          sourceIndex: segIndex,
          targetResource: "Patient",
          targetIndex: entries.length - 1,
          description: "Patient demographics → Patient",
          fieldMappings,
        });
        break;
      }
      case "PV1": {
        const { resource, fieldMappings } = convertPV1ToEncounter(
          segment,
          patientId
        );
        entries.push({
          resource,
          fullUrl: `urn:uuid:encounter-1`,
        });
        mappings.push({
          sourceSegment: "PV1",
          sourceIndex: segIndex,
          targetResource: "Encounter",
          targetIndex: entries.length - 1,
          description: "Visit info → Encounter",
          fieldMappings,
        });
        break;
      }
      case "OBX": {
        obxIndex++;
        const { resource, fieldMappings } = convertOBXToObservation(
          segment,
          patientId,
          obxIndex
        );
        entries.push({
          resource,
          fullUrl: `urn:uuid:observation-${obxIndex}`,
        });
        mappings.push({
          sourceSegment: "OBX",
          sourceIndex: segIndex,
          targetResource: "Observation",
          targetIndex: entries.length - 1,
          description: `Lab result → Observation #${obxIndex}`,
          fieldMappings,
        });
        break;
      }
      case "AL1": {
        const { resource, fieldMappings } = convertAL1ToAllergyIntolerance(
          segment,
          patientId,
          segIndex
        );
        entries.push({
          resource,
          fullUrl: `urn:uuid:allergy-${segIndex}`,
        });
        mappings.push({
          sourceSegment: "AL1",
          sourceIndex: segIndex,
          targetResource: "AllergyIntolerance",
          targetIndex: entries.length - 1,
          description: "Allergy → AllergyIntolerance",
          fieldMappings,
        });
        break;
      }
      case "DG1": {
        const { resource, fieldMappings } = convertDG1ToCondition(
          segment,
          patientId,
          segIndex
        );
        entries.push({
          resource,
          fullUrl: `urn:uuid:condition-${segIndex}`,
        });
        mappings.push({
          sourceSegment: "DG1",
          sourceIndex: segIndex,
          targetResource: "Condition",
          targetIndex: entries.length - 1,
          description: "Diagnosis → Condition",
          fieldMappings,
        });
        break;
      }
    }
  });

  return {
    bundle: {
      resourceType: "Bundle",
      type: "transaction",
      entry: entries,
    },
    mappings,
  };
}
