export interface HL7Example {
  name: string;
  description: string;
  messageType: string;
  message: string;
  clinicalContext: string;
  realWorldUsage: string;
}

export const hl7Examples: HL7Example[] = [
  {
    name: "Patient Admission",
    description:
      "ADT^A01 — Triggered when a patient is formally admitted to a hospital bed",
    messageType: "ADT^A01",
    clinicalContext:
      "Maria Garcia, 39, arrives at Hospital de Madrid ER with chest pain. After initial evaluation, she's admitted to Cardiology with a suspected STEMI. This message notifies all connected systems (lab, pharmacy, radiology, billing) that a new inpatient exists.",
    realWorldUsage:
      "ADT^A01 is the most common trigger for downstream workflows. Labs won't process orders, pharmacy won't dispense medications, and billing won't activate insurance coverage until this message is received. In a typical 500-bed hospital, 50-100 ADT^A01 messages are generated daily.",
    message: `MSH|^~\\&|ADM_SYSTEM|HOSP_MADRID_IS|EHR_CENTRAL|EHR|20250924103000||ADT^A01|MSG00001|P|2.5|||AL|NE
EVN|A01|20250924103000|||OPRUIZ^OPERATOR^RUIZ
PID|1||12345^^^HOSP_MADRID^MR~98765432A^^^MSAN^NNESP||GARCIA^MARIA^LUISA^^SRA||19850315|F|||CALLE MAYOR 42^^MADRID^MD^28013^ES||+34612345678^PRN^PH|||S|||98765432A
NK1|1|GARCIA^CARLOS^^^SR|SPO|CALLE MAYOR 42^^MADRID^MD^28013^ES|+34698765432^PRN^PH
PV1|1|I|CARDIO^201^A^HOSP_MADRID^^^^N|||7890^MARTINEZ^ANA^M^^^DR|5678^LOPEZ^PEDRO^^^DR||CARDIOLOGY|||||||7890^MARTINEZ^ANA^M^^^DR|IN||||||||||||||||||HOSP_MADRID|||20250924103000
AL1|1|DA|^PENICILLIN^L|SV|ANAPHYLAXIS^RASH
DG1|1||I21.0^ST elevation myocardial infarction, anterior wall^I10|||A|||||||||||1`,
  },
  {
    name: "Laboratory Results",
    description:
      "ORU^R01 — Carries completed laboratory observation results from the lab system to the EHR",
    messageType: "ORU^R01",
    clinicalContext:
      "Maria's blood draw from this morning has been processed by the lab. The Complete Blood Count (CBC) results are ready. WBC is slightly elevated (11.5) which is expected given acute cardiac stress. All other values are within normal range.",
    realWorldUsage:
      "ORU^R01 is the workhorse of lab integration. A mid-size hospital lab generates 2,000-5,000 ORU messages per day. Each OBX segment carries one discrete result value. Critical values (flagged 'H' or 'L') often trigger automatic alerts to the ordering physician. This message type accounts for ~40% of all HL7 traffic in a hospital.",
    message: `MSH|^~\\&|LAB_ROCHE|HOSP_MADRID_LAB|EHR_CENTRAL|EHR|20250924141500||ORU^R01|LAB88042|P|2.5|||AL|NE
PID|1||12345^^^HOSP_MADRID^MR||GARCIA^MARIA^LUISA||19850315|F
PV1|1|I|CARDIO^201^A
ORC|RE|ORD98001^EHR|RES98001^LAB||CM||||20250924080000|||7890^MARTINEZ^ANA^M^^^DR
OBR|1|ORD98001^EHR|RES98001^LAB|58410-2^CBC panel - Blood by Automated count^LN|||20250924080000|||||||20250924081000||7890^MARTINEZ^ANA^M^^^DR||||||20250924141000|||F
OBX|1|NM|718-7^Hemoglobin [Mass/volume] in Blood^LN||13.2|g/dL|12.0-16.0|N|||F|||20250924141000
OBX|2|NM|4544-3^Hematocrit [Volume Fraction] of Blood^LN||39.8|%|36.0-46.0|N|||F|||20250924141000
OBX|3|NM|6690-2^Leukocytes [#/volume] in Blood^LN||11.5|10*3/uL|4.5-11.0|H|||F|||20250924141000
OBX|4|NM|777-3^Platelets [#/volume] in Blood^LN||245|10*3/uL|150-400|N|||F|||20250924141000
OBX|5|NM|789-8^Erythrocytes [#/volume] in Blood^LN||4.52|10*6/uL|4.0-5.5|N|||F|||20250924141000
OBX|6|NM|6598-7^Troponin T.cardiac [Mass/volume] in Serum^LN||0.45|ng/mL|0.00-0.04|HH|||F|||20250924141000`,
  },
  {
    name: "Patient Transfer",
    description:
      "ADT^A02 — Notifies systems when a patient physically moves between units or beds",
    messageType: "ADT^A02",
    clinicalContext:
      "After 24 hours of stabilization in Cardiology, Maria is transferred to the Medical ward (room 305, bed B) under Dr. Lopez's care. The transfer affects nursing assignments, medication delivery schedules, and dietary services routing.",
    realWorldUsage:
      "Transfer messages update bed management systems, route meal trays, reassign nursing alerts, and adjust telemetry monitoring. In hospitals without automated ADT feeds, transfers create 'lost patients' — orders go to the wrong floor, labs can't find the patient for draws, and pharmacy delivers to an empty bed.",
    message: `MSH|^~\\&|ADM_SYSTEM|HOSP_MADRID_IS|EHR_CENTRAL|EHR|20250925090000||ADT^A02|MSG00015|P|2.5|||AL|NE
EVN|A02|20250925090000
PID|1||12345^^^HOSP_MADRID^MR||GARCIA^MARIA^LUISA||19850315|F|||CALLE MAYOR 42^^MADRID^MD^28013^ES
PV1|1|I|MED^305^B^HOSP_MADRID^^^^N|||5678^LOPEZ^PEDRO^^^DR|7890^MARTINEZ^ANA^M^^^DR||MEDICINE|||||||5678^LOPEZ^PEDRO^^^DR|IN||||||||||||||||||HOSP_MADRID|||20250924103000|20250925090000`,
  },
  {
    name: "Patient Discharge",
    description:
      "ADT^A03 — Final message in the admission lifecycle, triggers billing and follow-up workflows",
    messageType: "ADT^A03",
    clinicalContext:
      "Maria is discharged after 4 days with diagnoses of anterior STEMI (primary) and essential hypertension (secondary). She'll need cardiac rehabilitation and follow-up in 2 weeks. This message closes her encounter and triggers the discharge summary generation.",
    realWorldUsage:
      "ADT^A03 triggers: final billing to insurance, bed release for new patients, discharge summary creation (now mandated by EHDS for cross-border access), follow-up appointment scheduling, and medication reconciliation. The discharge diagnosis codes (DG1) feed into DRG grouping for hospital reimbursement — incorrect coding can mean thousands of euros in lost revenue.",
    message: `MSH|^~\\&|ADM_SYSTEM|HOSP_MADRID_IS|EHR_CENTRAL|EHR|20250928160000||ADT^A03|MSG00023|P|2.5|||AL|NE
EVN|A03|20250928160000
PID|1||12345^^^HOSP_MADRID^MR||GARCIA^MARIA^LUISA||19850315|F|||CALLE MAYOR 42^^MADRID^MD^28013^ES||+34612345678^PRN^PH
PV1|1|I|MED^305^B^HOSP_MADRID^^^^N|||5678^LOPEZ^PEDRO^^^DR|||MEDICINE||||||||5678^LOPEZ^PEDRO^^^DR|IN||||||||||||||||||HOSP_MADRID|||20250924103000|20250928160000
DG1|1||I21.0^ST elevation myocardial infarction, anterior wall^I10|||A|||||||||||1
DG1|2||I10^Essential (primary) hypertension^I10|||S|||||||||||2`,
  },
];
