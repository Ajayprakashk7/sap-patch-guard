import { DAY, isoDate, parseDate } from "./csv.js";
import { mapComponent } from "./mapping.js";
import { inRange, nextPatchDay } from "./version.js";
import type {
  Analysis, Assessment, Dataset, DiffEntry, ImplementedNote,
  ProofStep, SapSystem, SecurityNote,
} from "./types.js";

export const TOOL_VERSION = "1.0.0";
const PRIORITY_ORDER: Record<string, number> = { HotNews: 0, High: 1, Medium: 2, Low: 3 };
const ENV_RISK: Record<string, number> = { PRD: 0, QAS: 1, DEV: 2 };

function inventoryFor(ds: Dataset, system: SapSystem): Map<string, { release: string; sp: string }> {
  const map = new Map<string, { release: string; sp: string }>();
  for (const c of ds.components) {
    if (c.sid === system.sid) map.set(c.component, { release: c.release, sp: c.sp });
  }
  if (system.kernelRelease || system.kernelPatch) {
    map.set("KERNEL", { release: system.kernelRelease, sp: system.kernelPatch });
  }
  return map;
}

function assessApplicability(
  ds: Dataset, note: SecurityNote, system: SapSystem,
): { verdict: Assessment["applicability"]; reason: string; proof: ProofStep[]; batchComponent: string } {
  const inventory = inventoryFor(ds, system);
  const proof: ProofStep[] = [];
  let sawUnknown = false;
  let batchComponent = "";

  for (const range of note.ranges) {
    let targets: string[];
    if (range.component) {
      targets = [range.component];
      proof.push({ check: "component source", inventory: system.sid, affected: range.component, result: "explicit affected software component from note export" });
    } else {
      const mapped = mapComponent(note.component, ds.config.componentMapping);
      targets = mapped.components;
      proof.push({ check: "component mapping", inventory: system.sid, affected: note.component || "(none)", result: mapped.via });
      if (targets.length === 0) {
        return { verdict: "UNKNOWN", reason: mapped.via, proof, batchComponent: note.component || "UNMAPPED" };
      }
    }
    for (const target of targets) {
      batchComponent = batchComponent || target;
      const level = inventory.get(target);
      const affectedText = `${target} release ${range.releaseFrom || "…"}..${range.releaseTo || "…"} SP/patch ${range.spFrom || "…"}..${range.spTo || "…"}`;
      if (!level) {
        if (inventory.size === 0) {
          sawUnknown = true;
          proof.push({ check: "inventory presence", inventory: `${system.sid}: no component inventory exported`, affected: affectedText, result: "UNKNOWN — cannot prove absence" });
        } else {
          proof.push({ check: "inventory presence", inventory: `${system.sid}: ${target} not installed`, affected: affectedText, result: "component absent from inventory" });
        }
        continue;
      }
      const r = inRange(level.release, level.sp, range.releaseFrom, range.releaseTo, range.spFrom, range.spTo);
      proof.push({
        check: "version range",
        inventory: `${system.sid} ${target} release ${level.release || "(empty)"} SP/patch ${level.sp || "(empty)"}`,
        affected: affectedText,
        result: `${r.result} — ${r.detail}`,
      });
      if (r.result === "IN") {
        return { verdict: "APPLIES", reason: `${target} ${level.release}${level.sp ? ` SP/patch ${level.sp}` : ""} is in the affected range`, proof, batchComponent: target };
      }
      if (r.result === "UNKNOWN") sawUnknown = true;
    }
  }
  if (sawUnknown) {
    return { verdict: "UNKNOWN", reason: "insufficient version evidence — export the missing component/kernel level; never guessed", proof, batchComponent };
  }
  return { verdict: "NOT-APPLICABLE", reason: "installed component/release/SP is outside every affected range (see proof chain)", proof, batchComponent };
}

function implementedState(raw: string): "done" | "partly" | "obsolete" | "other" {
  const v = raw.toLowerCase();
  if (/partly|partial|incomplete/.test(v)) return "partly";
  if (/obsolete|superseded|not applicable|n\/a/.test(v)) return "obsolete";
  if (/implemented|complete|closed|done|applied/.test(v)) return "done";
  return "other";
}

export function diffNotes(current: SecurityNote[], previous: SecurityNote[]): DiffEntry[] {
  const prev = new Map(previous.map((n) => [n.id, n]));
  const cur = new Map(current.map((n) => [n.id, n]));
  const out: DiffEntry[] = [];
  for (const n of current) {
    const p = prev.get(n.id);
    if (!p) { out.push({ note: n.id, change: "NEW", detail: `${n.priority} · ${n.component} · released ${n.releaseDate || "?"}` }); continue; }
    const changes: string[] = [];
    if (p.version !== n.version) changes.push(`version ${p.version ?? "?"} -> ${n.version ?? "?"}`);
    if (p.priority !== n.priority) changes.push(`priority ${p.priority} -> ${n.priority}`);
    if (p.releaseDate !== n.releaseDate) changes.push(`release date ${p.releaseDate} -> ${n.releaseDate}`);
    if (JSON.stringify(p.ranges) !== JSON.stringify(n.ranges)) changes.push("affected ranges changed");
    if (p.supersededBy !== n.supersededBy && n.supersededBy) changes.push(`now superseded by ${n.supersededBy}`);
    if (changes.length) out.push({ note: n.id, change: "UPDATED", detail: changes.join("; ") });
  }
  for (const p of previous) {
    if (!cur.has(p.id)) out.push({ note: p.id, change: "REMOVED", detail: "in previous export, absent now — confirm withdrawn vs export gap" });
  }
  return out.sort((a, b) => a.note.localeCompare(b.note));
}

export function analyze(ds: Dataset, asOfMs: number, previous?: SecurityNote[]): Analysis {
  const asOf = isoDate(asOfMs);
  const implByKey = new Map<string, ImplementedNote>();
  for (const i of ds.implemented) implByKey.set(`${i.sid}|${i.note}`, i);
  const noteIds = new Set(ds.notes.map((n) => n.id));

  const assessments: Assessment[] = [];
  for (const note of ds.notes) {
    for (const system of ds.systems) {
      const app = assessApplicability(ds, note, system);
      const impl = implByKey.get(`${system.sid}|${note.id}`);
      const implState = impl ? implementedState(impl.status) : "other";
      const releaseMs = parseDate(note.releaseDate);
      const ageDays = Number.isNaN(releaseMs) ? null : Math.max(0, Math.floor((asOfMs - releaseMs) / DAY));
      const multiplier = ds.config.sla.environmentMultipliers[system.environment] ?? 1;
      const slaDays = Math.round(ds.config.sla.days[note.priority] * multiplier);
      const breachMs = Number.isNaN(releaseMs) ? NaN : releaseMs + slaDays * DAY;
      const daysToBreach = Number.isNaN(breachMs) ? null : Math.ceil((breachMs - asOfMs) / DAY);

      let status: Assessment["status"];
      let action: string;
      if (note.supersededBy && noteIds.has(note.supersededBy)) {
        status = "SUPERSEDED";
        action = `Do not implement; assess successor note ${note.supersededBy} instead.`;
      } else if (app.verdict === "NOT-APPLICABLE") {
        status = "NOT-APPLICABLE";
        action = "No action; retain proof chain as audit evidence.";
      } else if (app.verdict === "UNKNOWN") {
        status = "UNKNOWN";
        action = "Export the missing component/kernel level for this SID and re-run; do not assume either way.";
      } else if (impl && implState === "done" && note.version !== null && impl.version !== null && impl.version < note.version) {
        status = "UPDATE-AVAILABLE";
        action = `Re-implement note ${note.id} version ${note.version} via SNOTE under change control (implemented version ${impl.version}); retest DEV -> QAS -> PRD.`;
      } else if (impl && implState === "done") {
        status = "CLOSED";
        action = "Closed with implemented evidence; retain for audit.";
      } else if (impl && implState === "partly") {
        status = "PARTLY-IMPLEMENTED";
        action = `Complete the remaining manual/correction steps for note ${note.id} in ${system.sid}; confirm in the full note, then record evidence.`;
      } else if (impl && implState === "obsolete" && note.supersededBy) {
        status = "SUPERSEDED";
        action = `Marked obsolete and superseded by ${note.supersededBy}; assess the successor.`;
      } else {
        status = "OPEN";
        action = /kernel/i.test(note.noteType)
          ? `Plan a kernel patch for ${system.sid} to a fixed level under change control; confirm exact fixed patch in the full note.`
          : /manual/i.test(note.noteType)
            ? `Perform the manual steps for note ${note.id} in ${system.sid} under change control; confirm steps in the full note.`
            : `Implement note ${note.id} in ${system.sid} via SNOTE under change control, DEV -> QAS -> PRD; confirm prerequisites in the full note.`;
      }
      const openish = status === "OPEN" || status === "PARTLY-IMPLEMENTED" || status === "UPDATE-AVAILABLE";
      assessments.push({
        note: note.id, title: note.title, priority: note.priority, cvss: note.cvss,
        noteType: note.noteType, cves: note.cves,
        sid: system.sid, environment: system.environment,
        applicability: app.verdict, applicabilityReason: app.reason, proof: app.proof,
        status,
        implementedEvidence: impl
          ? `${impl.status || "recorded"}${impl.implementedDate ? ` on ${impl.implementedDate}` : ""}${impl.transport ? ` via ${impl.transport}` : ""}${impl.version !== null ? ` (note version ${impl.version})` : ""}`
          : "no implemented record exported",
        ageDays: openish || status === "UNKNOWN" ? ageDays : ageDays,
        slaDays: openish ? slaDays : null,
        breachDate: openish && !Number.isNaN(breachMs) ? isoDate(breachMs) : "",
        daysToBreach: openish ? daysToBreach : null,
        overdue: openish && daysToBreach !== null && daysToBreach < 0,
        batch: app.batchComponent,
        action,
      });
    }
  }

  const worklist = assessments
    .filter((a) => ["OPEN", "PARTLY-IMPLEMENTED", "UPDATE-AVAILABLE", "UNKNOWN"].includes(a.status))
    .sort((a, b) =>
      (PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]) ||
      (Number(b.overdue) - Number(a.overdue)) ||
      ((a.daysToBreach ?? 9999) - (b.daysToBreach ?? 9999)) ||
      ((ENV_RISK[a.environment] ?? 3) - (ENV_RISK[b.environment] ?? 3)) ||
      a.note.localeCompare(b.note) || a.sid.localeCompare(b.sid));

  const count = (s: Assessment["status"]) => assessments.filter((a) => a.status === s).length;
  const byPriorityOpen: Record<string, number> = {};
  const bySystemOpen: Record<string, number> = {};
  for (const a of worklist) {
    if (a.status === "UNKNOWN") continue;
    byPriorityOpen[a.priority] = (byPriorityOpen[a.priority] ?? 0) + 1;
    bySystemOpen[a.sid] = (bySystemOpen[a.sid] ?? 0) + 1;
  }
  const overdue = assessments.filter((a) => a.overdue).length;
  const next = nextPatchDay(asOfMs);
  const envs = [...new Set(ds.systems.map((s) => s.environment))];
  const sequencing = [
    "Implement in DEV first, test, then QAS, then PRD — the worklist is sorted by risk (PRD exposure first), not implementation order.",
    ...(envs.includes("PRD") && !envs.includes("QAS") ? ["No QAS system in inventory: PRD changes have no pre-production test stage in this landscape export."] : []),
    "Group notes by batch component into shared transports/change windows where your change process allows; kernel notes need a restart window.",
    "Never auto-apply: every note is confirmed in the full SAP note and implemented under human change control.",
  ];

  return {
    tool: "sap-patch-guard", version: TOOL_VERSION, asOf,
    nextPatchDay: isoDate(next.getTime()),
    daysToNextPatchDay: Math.round((next.getTime() - Date.UTC(new Date(asOfMs).getUTCFullYear(), new Date(asOfMs).getUTCMonth(), new Date(asOfMs).getUTCDate())) / DAY),
    verdict: overdue > 0 ? "SLA-BREACHED" : worklist.length > 0 ? "ACTION-REQUIRED" : "COMPLIANT",
    summary: {
      notes: ds.notes.length, systems: ds.systems.length, assessments: assessments.length,
      applies: assessments.filter((a) => a.applicability === "APPLIES").length,
      notApplicable: assessments.filter((a) => a.applicability === "NOT-APPLICABLE").length,
      unknown: count("UNKNOWN"),
      closed: count("CLOSED"), open: count("OPEN"), partly: count("PARTLY-IMPLEMENTED"),
      updateAvailable: count("UPDATE-AVAILABLE"), superseded: count("SUPERSEDED"),
      overdue, byPriorityOpen, bySystemOpen,
    },
    worklist, assessments,
    diff: previous ? diffNotes(ds.notes, previous) : [],
    sequencing,
    sources: ds.sources,
    limits: [
      "Metadata only: this tool never contains SAP Note body text or correction instructions. Confirm applicability, prerequisites and manual steps in the full note before acting.",
      "Applicability is only as good as the exports: missing component/kernel levels yield UNKNOWN, never a guess.",
      "The application-component mapping is a documented starter table, not SAP-authoritative; explicit affected components in the export always win.",
      "Unofficial tool, not affiliated with SAP. It never connects to SAP systems or the SAP Support Portal and never applies notes.",
    ],
  };
}
