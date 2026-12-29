import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  analyze, anonymiseAnalysis, compareRelease, diffNotes, inRange, loadDataset,
  loadNotesFile, mapComponent, nextPatchDay, normalisePriority, parseCsv,
  parseDate, parseNotes, parseSp, patchDay, renderHtml, renderMarkdown,
} from "../dist/index.js";

const SAMPLE = new URL("../examples/sample-exports", import.meta.url).pathname;
const AS_OF = Date.UTC(2026, 11, 30);
const sample = () => analyze(loadDataset(SAMPLE), AS_OF, loadNotesFile(join(SAMPLE, "previous-notes.csv")));
const find = (a, note, sid) => a.assessments.find((x) => x.note === note && x.sid === sid);

test("release comparison: 750 = 7.50, kernel 793, years", () => {
  assert.equal(compareRelease("750", "7.50"), 0);
  assert.equal(compareRelease("7.5", "750"), 0);
  assert.equal(compareRelease("793", "7.92"), 1);
  assert.equal(compareRelease("2021", "2023"), -1);
  assert.equal(compareRelease("756", "757"), -1);
  assert.equal(compareRelease("", "757"), null);
  assert.equal(compareRelease("abc", "757"), null);
});

test("SP parsing", () => {
  assert.equal(parseSp("0012"), 12);
  assert.equal(parseSp("SP3"), 3);
  assert.equal(parseSp(""), null);
  assert.equal(parseSp("x"), null);
});

test("range matching incl. SP fix boundary and UNKNOWN evidence", () => {
  assert.equal(inRange("757", "10", "750", "757", "0", "25").result, "IN");
  assert.equal(inRange("757", "26", "750", "757", "0", "25").result, "OUT"); // fix in SP26
  assert.equal(inRange("758", "1", "750", "757", "", "").result, "OUT");
  assert.equal(inRange("749", "1", "750", "757", "", "").result, "OUT");
  assert.equal(inRange("", "3", "754", "758", "", "").result, "UNKNOWN");
  assert.equal(inRange("757", "", "750", "757", "0", "25").result, "UNKNOWN");
  assert.equal(inRange("793", "50", "793", "793", "0", "80").result, "IN"); // kernel patch
  assert.equal(inRange("793", "100", "793", "793", "0", "80").result, "OUT");
});

test("component mapping: longest prefix, overrides, unmapped", () => {
  assert.deepEqual(mapComponent("BC-SEC-SSL", {}).components, ["SAP_BASIS"]);
  assert.deepEqual(mapComponent("BC-CST-KRN", {}).components, ["KERNEL"]);
  assert.deepEqual(mapComponent("FI-GL", {}).components, ["SAP_FIN"]);
  assert.deepEqual(mapComponent("BC-SEC-SSL", { "BC-SEC": ["SAP_ABA"] }).components, ["SAP_ABA"]);
  assert.deepEqual(mapComponent("ZZ-UNKNOWN", {}).components, []);
});

test("priority normalisation + CVSS fallback", () => {
  assert.equal(normalisePriority("HotNews", null), "HotNews");
  assert.equal(normalisePriority("critical", null), "HotNews");
  assert.equal(normalisePriority("", 9.8), "HotNews");
  assert.equal(normalisePriority("", 7.1), "High");
  assert.equal(normalisePriority("", null), "Medium");
});

test("CSV tolerance: semicolons, quotes, BOM, SAP dates", () => {
  const rows = parseCsv("\uFEFFnote;title\r\n1;\"a; b\"\r\n2;plain\r\n");
  assert.equal(rows[0].title, "a; b");
  assert.equal(new Date(parseDate("20261208")).toISOString().slice(0, 10), "2026-12-08");
  assert.equal(new Date(parseDate("08.12.2026")).toISOString().slice(0, 10), "2026-12-08");
});

test("multi-row notes merge affected ranges", () => {
  const notes = parseNotes([
    { note: "1", priority: "High", affectedComponent: "SAP_BASIS", releaseFrom: "750", releaseTo: "750" },
    { note: "1", priority: "High", affectedComponent: "SAP_BASIS", releaseFrom: "756", releaseTo: "757" },
  ]);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].ranges.length, 2);
});

test("Patch Day is the second Tuesday", () => {
  assert.equal(patchDay(2026, 11).toISOString().slice(0, 10), "2026-12-08");
  assert.equal(patchDay(2027, 0).toISOString().slice(0, 10), "2027-01-12");
  assert.equal(nextPatchDay(Date.UTC(2026, 11, 30)).toISOString().slice(0, 10), "2027-01-12");
  assert.equal(nextPatchDay(Date.UTC(2026, 11, 8)).toISOString().slice(0, 10), "2026-12-08"); // same day
  assert.equal(nextPatchDay(Date.UTC(2026, 11, 9)).toISOString().slice(0, 10), "2027-01-12");
});

test("sample: verdict, HotNews PRD overdue, kernel overdue", () => {
  const a = sample();
  assert.equal(a.verdict, "SLA-BREACHED");
  assert.equal(a.nextPatchDay, "2027-01-12");
  assert.equal(a.daysToNextPatchDay, 13);
  const hot = find(a, "9000001", "P01");
  assert.equal(hot.status, "OPEN");
  assert.equal(hot.overdue, true);
  assert.equal(hot.ageDays, 22);
  assert.equal(hot.slaDays, 14);
  assert.equal(hot.breachDate, "2026-12-22");
  assert.equal(find(a, "9000001", "D01").status, "CLOSED");
  const kernel = find(a, "9000002", "P01");
  assert.equal(kernel.status, "OPEN");
  assert.equal(kernel.overdue, true);
  assert.equal(find(a, "9000002", "D01").status, "NOT-APPLICABLE"); // patch 100 > 80
});

test("sample: mapping, partly, superseded, update, unknown, absent component", () => {
  const a = sample();
  assert.equal(find(a, "9000003", "P01").status, "PARTLY-IMPLEMENTED"); // FI -> SAP_FIN mapping
  assert.equal(find(a, "9000005", "P01").status, "SUPERSEDED");
  assert.equal(find(a, "9000006", "D01").status, "UPDATE-AVAILABLE"); // v1 implemented, v2 current
  assert.equal(find(a, "9000004", "P01").status, "UNKNOWN"); // blank SAP_UI release, never guessed
  assert.equal(find(a, "9000007", "P01").status, "NOT-APPLICABLE"); // SAP_HR not installed
  assert.equal(find(a, "9000008", "P01").status, "PARTLY-IMPLEMENTED");
  assert.ok(a.summary.overdue >= 2);
  assert.equal(a.worklist[0].priority, "HotNews");
});

test("proof chain carries inventory vs affected evidence + source hashes", () => {
  const a = sample();
  const hot = find(a, "9000001", "P01");
  assert.ok(hot.proof.some((p) => p.inventory.includes("756") && p.affected.includes("SAP_BASIS")));
  assert.ok(a.sources.every((s) => /^[0-9a-f]{64}$/.test(s.sha256)));
  assert.ok(a.sources.some((s) => s.name === "notes.csv"));
});

test("diff: new, updated, removed", () => {
  const a = sample();
  const byNote = Object.fromEntries(a.diff.map((d) => [d.note, d.change]));
  assert.equal(byNote["9000001"], "NEW");
  assert.equal(byNote["9000006"], "UPDATED");
  assert.equal(byNote["9000099"], "REMOVED");
  assert.equal(diffNotes([], []).length, 0);
});

test("anonymiser removes SID/host/transport, keeps structure", () => {
  const ds = loadDataset(SAMPLE);
  const anon = anonymiseAnalysis(analyze(ds, AS_OF), ds);
  const text = JSON.stringify(anon);
  for (const secret of ["P01", "D01", "Q01", "prd-host-01", "P01K900105"]) {
    assert.ok(!text.includes(secret), `leaked ${secret}`);
  }
  assert.ok(text.includes("SID-"));
});

test("reports render, escape HTML, state limits", () => {
  const a = sample();
  const md = renderMarkdown(a);
  assert.match(md, /SLA-BREACHED/);
  assert.match(md, /proof chain/);
  assert.match(md, /SHA-256/);
  const evil = JSON.parse(JSON.stringify(a));
  evil.assessments[0].title = "<script>alert(1)</script>";
  const html = renderHtml(evil);
  assert.ok(!html.includes("<script>alert"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.match(html, /Metadata only/);
});

test("CLI exit codes: overdue=2, never=0, patch-day, schemas, init", () => {
  const out = mkdtempSync(join(tmpdir(), "spg-"));
  try {
    const run = (args) => spawnSync("node", ["dist/cli.js", ...args], { encoding: "utf8" });
    assert.equal(run(["analyze", SAMPLE, "--as-of", "2026-12-30", "--out", out]).status, 2);
    assert.equal(run(["analyze", SAMPLE, "--as-of", "2026-12-30", "--out", out, "--fail-on", "never"]).status, 0);
    assert.match(readFileSync(join(out, "patch-guard-report.md"), "utf8"), /Verdict: SLA-BREACHED/);
    const pd = execFileSync("node", ["dist/cli.js", "patch-day", "--from", "2026-12-30"], { encoding: "utf8" });
    assert.match(pd, /2027-01-12/);
    assert.match(execFileSync("node", ["dist/cli.js", "schemas"], { encoding: "utf8" }), /notes\.csv/);
    const initDir = join(out, "tpl");
    execFileSync("node", ["dist/cli.js", "init", initDir], { encoding: "utf8" });
    assert.match(readFileSync(join(initDir, "notes.csv"), "utf8"), /affectedComponent/);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("compliant landscape passes the gate", () => {
  const ds = loadDataset(SAMPLE);
  ds.implemented = ds.notes.flatMap((n) =>
    ds.systems.map((s) => ({ sid: s.sid, note: n.id, status: "implemented", implementedDate: "2026-12-20", transport: "", version: n.version })));
  // SAP_UI release still blank on P01 -> UNKNOWN remains; fill it to prove full compliance path.
  for (const c of ds.components) if (!c.release) c.release = "758";
  const a = analyze(ds, AS_OF);
  assert.equal(a.summary.overdue, 0);
  assert.equal(a.verdict, "COMPLIANT");
});
