export interface HL7Segment {
  name: string;
  fields: string[][];
  raw: string;
}

export interface HL7Message {
  segments: HL7Segment[];
  messageType: string;
  messageEvent: string;
  version: string;
  raw: string;
}

export interface FieldDefinition {
  position: number;
  name: string;
  description: string;
  fhirPath?: string;
  example?: string;
}

export const SEGMENT_FIELD_DEFINITIONS: Record<string, FieldDefinition[]> = {
  MSH: [
    {
      position: 3,
      name: "Sending Application",
      description: "Identifies the application that sent the message",
      fhirPath: "MessageHeader.source.name",
      example: "LAB_SYSTEM",
    },
    {
      position: 4,
      name: "Sending Facility",
      description: "Identifies the facility or organization that sent the message",
      fhirPath: "MessageHeader.source.endpoint",
      example: "HOSPITAL_A",
    },
    {
      position: 5,
      name: "Receiving Application",
      description: "Identifies the application that is intended to receive the message",
      fhirPath: "MessageHeader.destination.name",
      example: "EHR_SYSTEM",
    },
    {
      position: 6,
      name: "Receiving Facility",
      description: "Identifies the facility or organization intended to receive the message",
      fhirPath: "MessageHeader.destination.endpoint",
      example: "HOSPITAL_B",
    },
    {
      position: 7,
      name: "Date/Time of Message",
      description: "The date and time the message was created by the sending system",
      fhirPath: "MessageHeader.extension[dateTime]",
      example: "20240115143025",
    },
    {
      position: 9,
      name: "Message Type",
      description:
        "The message type and trigger event (e.g., ADT^A01 for an Admit/Visit Notification)",
      fhirPath: "MessageHeader.eventCoding",
      example: "ADT^A01",
    },
    {
      position: 10,
      name: "Message Control ID",
      description:
        "A unique identifier for this message instance, used for acknowledgment tracking",
      fhirPath: "Bundle.identifier",
      example: "MSG00001",
    },
    {
      position: 11,
      name: "Processing ID",
      description:
        "Indicates whether the message is part of production (P), training (T), or debugging (D)",
      fhirPath: "MessageHeader.meta.tag",
      example: "P",
    },
    {
      position: 12,
      name: "Version ID",
      description: "The HL7 version used to encode this message",
      example: "2.5.1",
    },
  ],
  PID: [
    {
      position: 3,
      name: "Patient Identifier List",
      description:
        "The primary patient identifier(s) such as MRN, assigned by the healthcare facility",
      fhirPath: "Patient.identifier",
      example: "12345^^^HOSP_A^MR",
    },
    {
      position: 5,
      name: "Patient Name",
      description: "The full legal name of the patient in the format: Last^First^Middle^Suffix",
      fhirPath: "Patient.name",
      example: "DOE^JOHN^A^^^",
    },
    {
      position: 7,
      name: "Date/Time of Birth",
      description: "The patient's date of birth in HL7 date format (YYYYMMDD)",
      fhirPath: "Patient.birthDate",
      example: "19800115",
    },
    {
      position: 8,
      name: "Administrative Sex",
      description: "The patient's administrative sex (M=Male, F=Female, O=Other, U=Unknown)",
      fhirPath: "Patient.gender",
      example: "M",
    },
    {
      position: 11,
      name: "Patient Address",
      description:
        "The patient's mailing address in the format: Street^Other^City^State^Zip^Country",
      fhirPath: "Patient.address",
      example: "123 MAIN ST^^ANYTOWN^CA^90210^US",
    },
    {
      position: 13,
      name: "Phone Number - Home",
      description: "The patient's home phone number, may include area code and extension",
      fhirPath: "Patient.telecom",
      example: "(555)555-1234",
    },
  ],
  PV1: [
    {
      position: 2,
      name: "Patient Class",
      description:
        "Categorizes the patient visit (I=Inpatient, O=Outpatient, E=Emergency, P=Preadmit)",
      fhirPath: "Encounter.class",
      example: "I",
    },
    {
      position: 3,
      name: "Assigned Patient Location",
      description:
        "The patient's assigned location including point of care, room, and bed (e.g., Unit^Room^Bed)",
      fhirPath: "Encounter.location.location",
      example: "4EAST^401^A",
    },
    {
      position: 7,
      name: "Attending Doctor",
      description:
        "The attending physician responsible for the patient, includes ID and name components",
      fhirPath: "Encounter.participant.individual (type=ATND)",
      example: "1234^SMITH^ROBERT^J^^^MD",
    },
    {
      position: 19,
      name: "Visit Number",
      description:
        "A unique identifier for this particular patient visit or encounter",
      fhirPath: "Encounter.identifier",
      example: "V1234567",
    },
  ],
  OBX: [
    {
      position: 2,
      name: "Value Type",
      description:
        "The data type of the observation value (NM=Numeric, ST=String, CE=Coded Entry, TX=Text)",
      fhirPath: "Observation.value[x] (type selector)",
      example: "NM",
    },
    {
      position: 3,
      name: "Observation Identifier",
      description:
        "A coded identifier for the observation (e.g., LOINC code), describing what was measured or observed",
      fhirPath: "Observation.code",
      example: "2345-7^Glucose^LN",
    },
    {
      position: 5,
      name: "Observation Value",
      description: "The actual result value of the observation or measurement",
      fhirPath: "Observation.value[x]",
      example: "120",
    },
    {
      position: 6,
      name: "Units",
      description: "The units of measurement for the observation value (e.g., mg/dL, mmHg)",
      fhirPath: "Observation.valueQuantity.unit",
      example: "mg/dL",
    },
    {
      position: 7,
      name: "Reference Range",
      description:
        "The normal reference range for the observation, used to determine if a value is abnormal",
      fhirPath: "Observation.referenceRange",
      example: "70-110",
    },
    {
      position: 8,
      name: "Abnormal Flags",
      description:
        "Flags indicating abnormality (H=High, L=Low, HH=Critical High, LL=Critical Low, N=Normal)",
      fhirPath: "Observation.interpretation",
      example: "H",
    },
    {
      position: 11,
      name: "Observation Result Status",
      description:
        "The status of the observation result (F=Final, P=Preliminary, C=Correction, X=Cancelled)",
      fhirPath: "Observation.status",
      example: "F",
    },
  ],
  OBR: [
    {
      position: 2,
      name: "Placer Order Number",
      description:
        "The order number assigned by the system that placed the order (ordering system's identifier)",
      fhirPath: "ServiceRequest.identifier (type=PLAC)",
      example: "ORD123456",
    },
    {
      position: 3,
      name: "Filler Order Number",
      description:
        "The order number assigned by the system that fulfills the order (performing system's identifier)",
      fhirPath: "ServiceRequest.identifier (type=FILL)",
      example: "LAB789012",
    },
    {
      position: 4,
      name: "Universal Service Identifier",
      description:
        "A coded identifier for the ordered test or procedure, often a LOINC or local code",
      fhirPath: "ServiceRequest.code",
      example: "24321-2^Basic Metabolic Panel^LN",
    },
    {
      position: 7,
      name: "Observation Date/Time",
      description: "The date and time the observation or specimen was collected",
      fhirPath: "ServiceRequest.occurrenceDateTime",
      example: "20240115083000",
    },
  ],
  AL1: [
    {
      position: 2,
      name: "Allergen Type Code",
      description:
        "The category of allergen (DA=Drug Allergy, FA=Food Allergy, MA=Misc Allergy, EA=Environmental)",
      fhirPath: "AllergyIntolerance.category",
      example: "DA",
    },
    {
      position: 3,
      name: "Allergen Code/Description",
      description: "The specific allergen identified, may include a coded value and text description",
      fhirPath: "AllergyIntolerance.code",
      example: "70618^Penicillin^RxNorm",
    },
    {
      position: 4,
      name: "Allergy Severity Code",
      description:
        "The severity of the allergic reaction (SV=Severe, MO=Moderate, MI=Mild, U=Unknown)",
      fhirPath: "AllergyIntolerance.reaction.severity",
      example: "SV",
    },
    {
      position: 5,
      name: "Allergy Reaction Code",
      description: "The type of reaction the patient experiences upon exposure to the allergen",
      fhirPath: "AllergyIntolerance.reaction.manifestation",
      example: "Anaphylaxis",
    },
  ],
  DG1: [
    {
      position: 3,
      name: "Diagnosis Code",
      description:
        "The coded diagnosis value including the code, description text, and coding system (e.g., ICD-10)",
      fhirPath: "Condition.code",
      example: "J18.9^Pneumonia, unspecified^ICD-10",
    },
    {
      position: 3.1,
      name: "Diagnosis Description",
      description: "The human-readable text description of the diagnosis (component 2 of field 3)",
      fhirPath: "Condition.code.text",
      example: "Pneumonia, unspecified",
    },
    {
      position: 3.2,
      name: "Coding System",
      description:
        "The coding system used for the diagnosis code (e.g., ICD-10-CM, ICD-9, SNOMED CT)",
      fhirPath: "Condition.code.coding.system",
      example: "ICD-10",
    },
  ],
  EVN: [
    {
      position: 1,
      name: "Event Type Code",
      description:
        "The specific event type that triggered this message (e.g., A01=Admit, A08=Update)",
      fhirPath: "MessageHeader.eventCoding.code",
      example: "A01",
    },
    {
      position: 2,
      name: "Recorded Date/Time",
      description: "The date and time the event was recorded in the sending system",
      fhirPath: "MessageHeader.extension[recordedDate]",
      example: "20240115143025",
    },
  ],
  NK1: [
    {
      position: 2,
      name: "Name",
      description: "The name of the next of kin or associated person in the format: Last^First^Middle",
      fhirPath: "RelatedPerson.name",
      example: "DOE^JANE^M^^^",
    },
    {
      position: 3,
      name: "Relationship",
      description:
        "The relationship of the next of kin to the patient (e.g., SPO=Spouse, PAR=Parent, SIB=Sibling)",
      fhirPath: "RelatedPerson.relationship",
      example: "SPO^Spouse^HL70063",
    },
    {
      position: 4,
      name: "Address",
      description:
        "The mailing address of the next of kin in the format: Street^Other^City^State^Zip^Country",
      fhirPath: "RelatedPerson.address",
      example: "123 MAIN ST^^ANYTOWN^CA^90210^US",
    },
    {
      position: 5,
      name: "Phone Number",
      description: "The phone number of the next of kin, may include area code",
      fhirPath: "RelatedPerson.telecom",
      example: "(555)555-5678",
    },
  ],
};

/**
 * Returns the field definition metadata for a specific field within a segment.
 * Useful for rendering educational annotations and tooltips.
 *
 * @param segmentName - The segment type (e.g., "MSH", "PID", "OBX")
 * @param fieldIndex - The 1-based field position within the segment
 * @returns The FieldDefinition if found, or undefined
 */
export function getFieldDefinition(
  segmentName: string,
  fieldIndex: number
): FieldDefinition | undefined {
  const definitions = SEGMENT_FIELD_DEFINITIONS[segmentName];
  if (!definitions) {
    return undefined;
  }
  return definitions.find((def) => def.position === fieldIndex);
}

export function parseHL7(raw: string): HL7Message {
  const lines = raw
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) {
    throw new Error("Empty HL7 message");
  }

  const mshLine = lines[0];
  if (!mshLine.startsWith("MSH")) {
    throw new Error("Message must start with MSH segment");
  }

  const fieldSep = mshLine[3];
  const encodingChars = mshLine.substring(4, 8);
  const componentSep = encodingChars[0];

  const segments: HL7Segment[] = lines.map((line) => {
    const fields = line.split(fieldSep);
    const name = fields[0];

    const parsedFields = fields.slice(1).map((field) => {
      return field.split(componentSep);
    });

    if (name === "MSH") {
      parsedFields.unshift([fieldSep]);
    }

    return { name, fields: parsedFields, raw: line };
  });

  const msh = segments[0];
  const messageTypeField = msh.fields[8] || [""];
  const messageType = messageTypeField[0] || "UNKNOWN";
  const messageEvent = messageTypeField[1] || "";
  const version = (msh.fields[11] || [""])[0] || "2.5";

  return {
    segments,
    messageType,
    messageEvent,
    version,
    raw,
  };
}

export function getSegmentDescription(name: string): string {
  const descriptions: Record<string, string> = {
    MSH: "Message Header",
    EVN: "Event Type",
    PID: "Patient Identification",
    PV1: "Patient Visit",
    PV2: "Patient Visit - Additional",
    NK1: "Next of Kin",
    OBR: "Observation Request",
    OBX: "Observation Result",
    ORC: "Common Order",
    RXA: "Pharmacy Administration",
    RXE: "Pharmacy Encoded Order",
    AL1: "Allergy Information",
    DG1: "Diagnosis",
    IN1: "Insurance",
    GT1: "Guarantor",
    MRG: "Merge Patient Information",
    SCH: "Scheduling Activity",
    AIS: "Appointment Information",
    AIL: "Appointment Location",
    AIP: "Appointment Personnel",
  };
  return descriptions[name] || "Unknown Segment";
}
