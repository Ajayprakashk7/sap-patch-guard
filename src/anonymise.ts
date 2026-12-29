import type { Analysis, Dataset } from "./types.js";

/** Stable pseudonyms for SIDs, hosts and transports. Token-boundary safe. */
export function buildAnonymiser(ds: Dataset): (text: string) => string {
  const map = new Map<string, string>();
  const counters = new Map<string, number>();
  const add = (value: string, prefix: string) => {
    if (!value || map.has(value)) return;
    const n = (counters.get(prefix) ?? 0) + 1;
    counters.set(prefix, n);
    map.set(value, `${prefix}-${String(n).padStart(3, "0")}`);
  };
  for (const s of ds.systems) { add(s.sid, "SID"); add(s.host, "HOST"); }
  for (const c of ds.components) add(c.sid, "SID");
  for (const i of ds.implemented) { add(i.sid, "SID"); add(i.transport, "TR"); }
  const entries = [...map.entries()].sort((a, b) => b[0].length - a[0].length);
  return (text: string) => {
    let out = text;
    for (const [from, to] of entries) {
      out = out.replace(
        new RegExp(`(?<![A-Za-z0-9])${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`, "g"),
        to,
      );
    }
    return out;
  };
}

export function anonymiseAnalysis(a: Analysis, ds: Dataset): Analysis {
  const anon = buildAnonymiser(ds);
  const clone: Analysis = JSON.parse(JSON.stringify(a)) as Analysis;
  const fix = (x: Analysis["assessments"][number]) => {
    x.sid = anon(x.sid);
    x.applicabilityReason = anon(x.applicabilityReason);
    x.implementedEvidence = anon(x.implementedEvidence);
    x.action = anon(x.action);
    for (const p of x.proof) { p.inventory = anon(p.inventory); p.affected = anon(p.affected); p.result = anon(p.result); }
  };
  clone.assessments.forEach(fix);
  clone.worklist.forEach(fix);
  clone.summary.bySystemOpen = Object.fromEntries(
    Object.entries(clone.summary.bySystemOpen).map(([k, v]) => [anon(k), v]),
  );
  clone.sequencing = clone.sequencing.map(anon);
  return clone;
}
