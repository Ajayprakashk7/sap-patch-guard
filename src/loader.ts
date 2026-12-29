import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isoDate, parseCsv, parseDate, pick } from "./csv.js";
import type {
  ComponentLevel, Config, Dataset, ImplementedNote, Priority,
  SapSystem, SecurityNote, SourceFile,
} from "./types.js";

export const DEFAULT_CONFIG: Config = {
  sla: {
    days: { HotNews: 14, High: 30, Medium: 90, Low: 180 },
    // Upstream systems get earlier deadlines so DEV -> QAS -> PRD
    // sequencing fits inside the PRD SLA window.
    environmentMultipliers: { DEV: 0.5, QAS: 0.75, PRD: 1 },
  },
  componentMapping: {},
};

export function normalisePriority(raw: string, cvss: number | null): Priority {
  const v = raw.trim().toLowerCase().replace(/[^a-z]/g, "");
  if (v === "hotnews" || v === "critical" || v === "veryhigh") return "HotNews";
  if (v === "high") return "High";
  if (v === "medium" || v === "moderate") return "Medium";
  if (v === "low") return "Low";
  // Fall back to CVSS bands only when the export omits priority.
  if (cvss !== null) {
    if (cvss >= 9) return "HotNews";
    if (cvss >= 7) return "High";
    if (cvss >= 4) return "Medium";
    return "Low";
  }
  return "Medium";
}

type Row = Record<string, unknown>;

function rowsFrom(text: string, name: string): Row[] {
  if (name.endsWith(".json")) {
    const parsed = JSON.parse(text) as unknown;
    if (Array.isArray(parsed)) return parsed as Row[];
    throw new Error(`${name}: expected a JSON array of row objects`);
  }
  return parseCsv(text) as Row[];
}

export function parseNotes(rows: Row[]): SecurityNote[] {
  const byId = new Map<string, SecurityNote>();
  for (const r of rows) {
    const id = pick(r, ["note", "note number", "noteNumber", "id", "sap note", "security note"]);
    if (!id) continue;
    const cvssRaw = pick(r, ["cvss", "cvss score", "cvssScore", "base score"]);
    const cvss = cvssRaw ? Number(cvssRaw.replace(",", ".")) : NaN;
    const versionRaw = pick(r, ["version", "note version", "noteVersion"]);
    const range = {
      component: pick(r, ["affected component", "affectedComponent", "software component", "component affected"]).toUpperCase(),
      releaseFrom: pick(r, ["release from", "releaseFrom", "from release", "affected from"]),
      releaseTo: pick(r, ["release to", "releaseTo", "to release", "affected to"]),
      spFrom: pick(r, ["sp from", "spFrom", "support package from", "patch from", "kernel patch from"]),
      spTo: pick(r, ["sp to", "spTo", "support package to", "patch to", "kernel patch to"]),
    };
    const existing = byId.get(id);
    if (existing) { existing.ranges.push(range); continue; } // one row per affected range
    byId.set(id, {
      id,
      title: pick(r, ["title", "description", "short text", "subject"]),
      component: pick(r, ["component", "application component", "applicationComponent"]).toUpperCase(),
      cvss: Number.isNaN(cvss) ? null : cvss,
      priority: normalisePriority(pick(r, ["priority", "severity"]), Number.isNaN(cvss) ? null : cvss),
      releaseDate: isoDate(parseDate(pick(r, ["release date", "releaseDate", "released", "date", "published"]))),
      noteType: pick(r, ["note type", "noteType", "type", "correction type"]) || "ABAP correction",
      cves: pick(r, ["cve", "cves", "cve ids"]).split(/[;,\s]+/).filter((c) => /^CVE-/i.test(c)).map((c) => c.toUpperCase()),
      version: versionRaw && /^\d+$/.test(versionRaw) ? Number(versionRaw) : null,
      supersededBy: pick(r, ["superseded by", "supersededBy", "successor", "replaced by"]),
      ranges: [range],
    });
  }
  return [...byId.values()];
}

export function parseSystems(rows: Row[]): SapSystem[] {
  return rows.flatMap((r) => {
    const sid = pick(r, ["sid", "system", "system id", "systemId"]).toUpperCase();
    if (!sid) return [];
    return [{
      sid,
      environment: (pick(r, ["environment", "env", "tier", "role"]) || "PRD").toUpperCase(),
      product: pick(r, ["product", "product version", "sap product"]),
      kernelRelease: pick(r, ["kernel release", "kernelRelease", "kernel"]),
      kernelPatch: pick(r, ["kernel patch", "kernelPatch", "patch level", "kernel patch level"]),
      database: pick(r, ["database", "db", "db type"]),
      os: pick(r, ["os", "operating system", "platform"]),
      host: pick(r, ["host", "hostname", "server"]),
    }];
  });
}

export function parseComponents(rows: Row[]): ComponentLevel[] {
  return rows.flatMap((r) => {
    const sid = pick(r, ["sid", "system", "system id"]).toUpperCase();
    const component = pick(r, ["component", "software component", "name"]).toUpperCase();
    if (!sid || !component) return [];
    return [{
      sid, component,
      release: pick(r, ["release", "version", "component release"]),
      sp: pick(r, ["sp", "support package", "sp level", "patch", "level"]),
    }];
  });
}

export function parseImplemented(rows: Row[]): ImplementedNote[] {
  return rows.flatMap((r) => {
    const sid = pick(r, ["sid", "system", "system id"]).toUpperCase();
    const note = pick(r, ["note", "note number", "noteNumber", "id"]);
    if (!sid || !note) return [];
    const versionRaw = pick(r, ["version", "note version", "implemented version"]);
    return [{
      sid, note,
      status: pick(r, ["status", "implementation status", "state"]),
      implementedDate: isoDate(parseDate(pick(r, ["implemented date", "implementedDate", "implemented on", "date"]))),
      transport: pick(r, ["transport", "transport request", "request"]),
      version: versionRaw && /^\d+$/.test(versionRaw) ? Number(versionRaw) : null,
    }];
  });
}

function findFile(dir: string, stems: string[]): string | null {
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir);
  for (const stem of stems) {
    const hit = files.find((f) => f.toLowerCase() === `${stem}.csv` || f.toLowerCase() === `${stem}.json`);
    if (hit) return hit;
  }
  return null;
}

function readRows(dir: string, stems: string[], sources: SourceFile[], required: boolean): Row[] {
  const name = findFile(dir, stems);
  if (!name) {
    if (required) throw new Error(`missing required export in ${dir}: one of ${stems.map((s) => `${s}.csv/.json`).join(", ")}`);
    return [];
  }
  const text = readFileSync(join(dir, name), "utf8");
  const rows = rowsFrom(text, name);
  sources.push({ name, sha256: createHash("sha256").update(text).digest("hex"), rows: rows.length });
  return rows;
}

export function loadDataset(dir: string): Dataset {
  const sources: SourceFile[] = [];
  const notes = parseNotes(readRows(dir, ["notes", "security-notes", "patch-notes"], sources, true));
  const systems = parseSystems(readRows(dir, ["systems", "inventory", "landscape"], sources, true));
  const components = parseComponents(readRows(dir, ["components", "component-levels", "cvers"], sources, false));
  const implemented = parseImplemented(readRows(dir, ["implemented", "implemented-notes", "snote"], sources, false));

  let config: Config = JSON.parse(JSON.stringify(DEFAULT_CONFIG)) as Config;
  const configName = findFile(dir, ["config", "policy"]);
  if (configName) {
    const text = readFileSync(join(dir, configName), "utf8");
    sources.push({ name: configName, sha256: createHash("sha256").update(text).digest("hex"), rows: 1 });
    const raw = JSON.parse(text) as Partial<Config> & { sla?: Partial<Config["sla"]> };
    if (raw.sla?.days) Object.assign(config.sla.days, raw.sla.days);
    if (raw.sla?.environmentMultipliers) {
      config.sla.environmentMultipliers = { ...config.sla.environmentMultipliers, ...raw.sla.environmentMultipliers };
    }
    if (raw.componentMapping) config.componentMapping = raw.componentMapping;
  }
  if (systems.length === 0) throw new Error("systems export contains no systems");
  return { notes, systems, components, implemented, config, sources };
}

/** Load a standalone notes export (for --previous diffing). */
export function loadNotesFile(path: string): SecurityNote[] {
  const text = readFileSync(path, "utf8");
  return parseNotes(rowsFrom(text, path.toLowerCase()));
}

export const SCHEMAS = `sap-patch-guard export schemas (CSV or JSON array; header aliases accepted)

notes.csv — security-note METADATA you export yourself (never note body text).
  One row per affected range; repeat the note number for extra ranges.
  note, title, component (application, e.g. BC-SEC-SSL), cvss, priority
  (HotNews|High|Medium|Low), releaseDate, noteType (ABAP correction|kernel|manual),
  cves (; separated), version, supersededBy,
  affectedComponent (software component, e.g. SAP_BASIS or KERNEL; blank = map
  from application component), releaseFrom, releaseTo, spFrom, spTo
  (inclusive bounds; blank = open; for kernel notes sp = kernel patch level)

systems.csv — one row per SID.
  sid, environment (DEV|QAS|PRD), product, kernelRelease, kernelPatch,
  database, os, host

components.csv — CVERS-style software component levels, one row per SID+component.
  sid, component, release, sp

implemented.csv — SNOTE/RSECNOTE-style implemented notes per SID.
  sid, note, status (implemented|partly implemented|obsolete|...),
  implementedDate, transport, version

config.json — optional SLA policy + component-mapping overrides.
  { "sla": { "days": {"HotNews":14,"High":30,"Medium":90,"Low":180},
             "environmentMultipliers": {"DEV":0.5,"QAS":0.75,"PRD":1} },
    "componentMapping": { "BC-XYZ": ["SAP_BASIS"] } }
`;
