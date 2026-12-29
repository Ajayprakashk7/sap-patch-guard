#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { anonymiseAnalysis } from "./anonymise.js";
import { parseDate, isoDate } from "./csv.js";
import { analyze, TOOL_VERSION } from "./engine.js";
import { loadDataset, loadNotesFile, SCHEMAS } from "./loader.js";
import { renderHtml, renderMarkdown } from "./report.js";
import { nextPatchDay } from "./version.js";

const HELP = `sap-patch-guard ${TOOL_VERSION} — offline SAP Security Patch Day applicability, ageing and evidence tracker

Usage:
  sap-patch-guard analyze <export-dir> [options]
  sap-patch-guard init <dir>            write template exports + config
  sap-patch-guard schemas               print export schemas
  sap-patch-guard patch-day [--from YYYY-MM-DD]

analyze options:
  --out <dir>          report directory (default: current directory)
  --name <base>        report base name (default: patch-guard-report)
  --as-of <date>       ageing reference date (default: today)
  --previous <file>    previous notes export for Patch Day diff
  --anonymise          pseudonymise SID/host/transport in reports
  --fail-on <mode>     overdue (default) | open | unknown | never
                       exit 2 = SLA breached, 1 = gate tripped, 0 = pass

Metadata only. Never connects to SAP; never applies notes.
`;

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function init(dir: string): void {
  mkdirSync(dir, { recursive: true });
  const files: Record<string, string> = {
    "notes.csv": "note,title,component,cvss,priority,releaseDate,noteType,cves,version,supersededBy,affectedComponent,releaseFrom,releaseTo,spFrom,spTo\n",
    "systems.csv": "sid,environment,product,kernelRelease,kernelPatch,database,os,host\n",
    "components.csv": "sid,component,release,sp\n",
    "implemented.csv": "sid,note,status,implementedDate,transport,version\n",
    "config.json": JSON.stringify({
      sla: { days: { HotNews: 14, High: 30, Medium: 90, Low: 180 }, environmentMultipliers: { DEV: 0.5, QAS: 0.75, PRD: 1 } },
      componentMapping: {},
    }, null, 2) + "\n",
  };
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  console.log(`Templates written to ${dir}. Fill from your own exports — metadata only, never note body text.`);
}

function main(argv: string[]): number {
  const [command, ...rest] = argv;
  if (!command || command === "--help" || command === "-h") { console.log(HELP); return 0; }
  if (command === "--version" || command === "-v") { console.log(TOOL_VERSION); return 0; }
  if (command === "schemas") { console.log(SCHEMAS); return 0; }
  if (command === "init") {
    if (!rest[0]) { console.error("init needs a directory"); return 2; }
    init(rest[0]); return 0;
  }
  if (command === "patch-day") {
    const from = flag(rest, "--from");
    const ms = from ? parseDate(from) : Date.now();
    if (Number.isNaN(ms)) { console.error(`unparseable --from date: ${from}`); return 2; }
    const next = nextPatchDay(ms);
    const days = Math.round((next.getTime() - Date.UTC(new Date(ms).getUTCFullYear(), new Date(ms).getUTCMonth(), new Date(ms).getUTCDate())) / 86_400_000);
    console.log(`Next SAP Security Patch Day: ${isoDate(next.getTime())} (${days} days from ${isoDate(ms)})`);
    return 0;
  }
  if (command === "analyze") {
    const dir = rest.find((a) => !a.startsWith("--"));
    if (!dir) { console.error("analyze needs an export directory\n\n" + HELP); return 2; }
    const asOfRaw = flag(rest, "--as-of");
    const asOfMs = asOfRaw ? parseDate(asOfRaw) : Date.now();
    if (Number.isNaN(asOfMs)) { console.error(`unparseable --as-of date: ${asOfRaw}`); return 2; }
    const ds = loadDataset(dir);
    const previousPath = flag(rest, "--previous");
    const previous = previousPath ? loadNotesFile(previousPath) : undefined;
    let analysis = analyze(ds, asOfMs, previous);
    if (previousPath && previous) {
      analysis.sources.push({
        name: basename(previousPath),
        sha256: createHash("sha256").update(readFileSync(previousPath)).digest("hex"),
        rows: previous.length,
      });
    }
    if (rest.includes("--anonymise")) analysis = anonymiseAnalysis(analysis, ds);
    const outDir = flag(rest, "--out") ?? ".";
    const base = flag(rest, "--name") ?? "patch-guard-report";
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `${base}.md`), renderMarkdown(analysis));
    writeFileSync(join(outDir, `${base}.html`), renderHtml(analysis));
    writeFileSync(join(outDir, `${base}.json`), JSON.stringify(analysis, null, 2) + "\n");
    const s = analysis.summary;
    console.log(`Verdict: ${analysis.verdict} (as of ${analysis.asOf}; next Patch Day ${analysis.nextPatchDay}, ${analysis.daysToNextPatchDay}d)`);
    console.log(`${s.notes} notes x ${s.systems} systems: applies ${s.applies}, not-applicable ${s.notApplicable}, unknown ${s.unknown}, closed ${s.closed}, open ${s.open}, partly ${s.partly}, update-available ${s.updateAvailable}, overdue ${s.overdue}`);
    console.log(`Reports: ${join(outDir, base)}.md / .html / .json`);
    const failOn = flag(rest, "--fail-on") ?? "overdue";
    if (failOn === "never") return 0;
    if (s.overdue > 0) return 2;
    if (failOn === "open" && analysis.worklist.some((w) => w.status !== "UNKNOWN")) return 1;
    if (failOn === "unknown" && s.unknown > 0) return 1;
    if (failOn === "overdue") return 0;
    return 0;
  }
  console.error(`unknown command: ${command}\n\n${HELP}`);
  return 2;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  console.error(`sap-patch-guard: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 2;
}
