export type Priority = "HotNews" | "High" | "Medium" | "Low";
export type Applicability = "APPLIES" | "NOT-APPLICABLE" | "UNKNOWN";
export type Status =
  | "CLOSED" | "OPEN" | "PARTLY-IMPLEMENTED" | "UPDATE-AVAILABLE"
  | "SUPERSEDED" | "NOT-APPLICABLE" | "UNKNOWN";

export interface AffectedRange {
  component: string;          // software component, e.g. SAP_BASIS, KERNEL; "" = derive from application component
  releaseFrom: string;        // inclusive, "" = open
  releaseTo: string;          // inclusive, "" = open
  spFrom: string;             // inclusive SP / kernel patch, "" = open
  spTo: string;               // inclusive SP / kernel patch, "" = open
}

export interface SecurityNote {
  id: string;
  title: string;
  component: string;          // application component, e.g. BC-SEC-SSL
  cvss: number | null;
  priority: Priority;
  releaseDate: string;        // ISO date
  noteType: string;           // ABAP correction | kernel | manual | ...
  cves: string[];
  version: number | null;     // note version, if exported
  supersededBy: string;       // successor note id, "" if none
  ranges: AffectedRange[];
}

export interface SapSystem {
  sid: string;
  environment: string;        // DEV | QAS | PRD | other
  product: string;
  kernelRelease: string;
  kernelPatch: string;
  database: string;
  os: string;
  host: string;
}

export interface ComponentLevel {
  sid: string;
  component: string;
  release: string;
  sp: string;
}

export interface ImplementedNote {
  sid: string;
  note: string;
  status: string;             // raw SNOTE/RSECNOTE-style status
  implementedDate: string;
  transport: string;
  version: number | null;
}

export interface SlaPolicy {
  days: Record<Priority, number>;
  environmentMultipliers: Record<string, number>;
}

export interface Config {
  sla: SlaPolicy;
  /** application-component prefix -> software components (overrides/extends defaults) */
  componentMapping: Record<string, string[]>;
}

export interface SourceFile { name: string; sha256: string; rows: number }

export interface Dataset {
  notes: SecurityNote[];
  systems: SapSystem[];
  components: ComponentLevel[];
  implemented: ImplementedNote[];
  config: Config;
  sources: SourceFile[];
}

export interface ProofStep { check: string; inventory: string; affected: string; result: string }

export interface Assessment {
  note: string;
  title: string;
  priority: Priority;
  cvss: number | null;
  noteType: string;
  cves: string[];
  sid: string;
  environment: string;
  applicability: Applicability;
  applicabilityReason: string;
  proof: ProofStep[];
  status: Status;
  implementedEvidence: string;
  ageDays: number | null;
  slaDays: number | null;
  breachDate: string;
  daysToBreach: number | null;
  overdue: boolean;
  batch: string;
  action: string;
}

export interface DiffEntry { note: string; change: "NEW" | "UPDATED" | "REMOVED"; detail: string }

export interface Analysis {
  tool: string;
  version: string;
  asOf: string;
  nextPatchDay: string;
  daysToNextPatchDay: number;
  verdict: "COMPLIANT" | "ACTION-REQUIRED" | "SLA-BREACHED";
  summary: {
    notes: number; systems: number; assessments: number;
    applies: number; notApplicable: number; unknown: number;
    closed: number; open: number; partly: number; updateAvailable: number;
    superseded: number; overdue: number;
    byPriorityOpen: Record<string, number>;
    bySystemOpen: Record<string, number>;
  };
  worklist: Assessment[];
  assessments: Assessment[];
  diff: DiffEntry[];
  sequencing: string[];
  sources: SourceFile[];
  limits: string[];
}
