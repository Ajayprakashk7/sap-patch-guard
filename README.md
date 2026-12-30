# sap-patch-guard

![sap-patch-guard](assets/readme-banner.png)

[![CI](https://github.com/Ajayprakashk7/sap-patch-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/Ajayprakashk7/sap-patch-guard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Offline **SAP Security Patch Day applicability, ageing and evidence tracker** for BASIS teams.

Every second Tuesday, SAP publishes security notes. Someone then has to read each note
against every system in the landscape — *does this apply to our SAP_BASIS 756 SP20? is the
kernel patch level already fixed? did QAS get it but PRD not? how long has that HotNews
been open?* — and prove the answers to an auditor months later. Commercial tools
(Avantra, SecurityBridge, Solution Manager System Recommendations) do this with agents
and licences. Everyone else does it in a spreadsheet, by hand, every month.

`sap-patch-guard` does it offline from exports you already can produce. It never connects
to SAP, never touches the Support Portal, and **never contains SAP Note body text or
correction instructions — metadata only, supplied by you**.

## What it does

- **Applicability matching** per note × system: explicit affected software component
  from your export, or application-component → software-component mapping (documented
  starter table, overridable) when the export only names e.g. `BC-SEC-SSL`.
  Release/SP and kernel-patch range evaluation (`750` = `7.50`, SP fix boundaries,
  kernel patch thresholds). Verdicts: `APPLIES` / `NOT-APPLICABLE` (with reason) /
  `UNKNOWN` when version evidence is missing — **never guessed**.
- **Status reconciliation** against implemented-notes exports (SNOTE/RSECNOTE-style):
  closed with evidence, open, partly implemented, update-available (note version moved),
  superseded by a successor note.
- **Ageing & SLA**: days open vs your policy by priority (HotNews/High/Medium/Low) with
  environment multipliers (DEV/QAS get earlier deadlines so DEV → QAS → PRD sequencing
  fits inside the PRD window), breach date and days remaining.
- **Prioritised worklist** for the landscape: HotNews first, overdue first, PRD exposure
  first — with an explicit reminder that implementation order is DEV → QAS → PRD, plus
  batching by component for shared transports/change windows.
- **Patch Day diff**: new / updated / removed notes versus last month's export.
- **Audit evidence report** (Markdown + self-contained HTML + JSON): per note × system
  proof chain (inventory value vs affected range), implemented evidence, ageing, and
  SHA-256 of every source file. Exit codes for a monthly gate. Optional anonymisation
  of SID/host/transport.
- **Calendar**: next Security Patch Day (second Tuesday) and countdown in every report.

## Quick start (<60 seconds)

Not yet published to npm — clone and run (Node ≥ 20, zero runtime dependencies):

```bash
git clone https://github.com/Ajayprakashk7/sap-patch-guard.git
cd sap-patch-guard
npm install && npm run build

# try the fictional worked month
node dist/cli.js analyze examples/sample-exports \
  --previous examples/sample-exports/previous-notes.csv \
  --as-of 2026-12-30 --anonymise --fail-on never

# your landscape
node dist/cli.js init my-exports     # templates
node dist/cli.js schemas             # export schemas
node dist/cli.js analyze my-exports --previous last-month-notes.csv
node dist/cli.js patch-day
```

Exit codes: `2` = SLA breached (or usage error), `1` = gate tripped
(`--fail-on open|unknown`), `0` = pass. `--fail-on never` always exits 0.

## Worked fictional month

`examples/sample-exports` is a fictional DEV/QAS/PRD landscape assessed on 2026-12-30
(all note numbers, titles and CVEs invented). The generated
[sample report](examples/sample-report.md) verdict is **SLA-BREACHED**, because:

- A fictional **HotNews** (8 Dec Patch Day) was implemented in DEV and QAS but never
  reached PRD — 22 days old against a 14-day SLA, breached 2026-12-22.
- A fictional **kernel** note still applies to PRD (patch 50 ≤ 80) while DEV/QAS are
  already past the fixed level — correctly `NOT-APPLICABLE` there, with proof.
- One note is **partly implemented** in PRD, one has an **update available** (implemented
  v1, current v2), one is **superseded**, one is **UNKNOWN** on PRD because the SAP_UI
  release was blank in the inventory export, and one targets SAP_HR, which is not
  installed anywhere — `NOT-APPLICABLE` with the proof chain retained for audit.
- The diff vs last month shows the HotNews as **NEW**, the gateway note **UPDATED**,
  and one **REMOVED** note to confirm as withdrawn vs export gap.

## Inputs

CSV or JSON, tolerant headers/delimiters/dates. Run `sap-patch-guard schemas` for the
full spec. In short:

| File | Contents | Typical source |
|---|---|---|
| `notes.csv` | Note **metadata**: number, title, application component, CVSS, priority, release date, type, CVEs, version, superseded-by, affected component + release/SP ranges (one row per range) | Your own export from the Support Portal / System Recommendations |
| `systems.csv` | SID, environment, product, kernel release/patch, DB, OS, host | Landscape inventory |
| `components.csv` | Software component release/SP per SID (CVERS-style) | `CVERS` / system status export |
| `implemented.csv` | Implemented notes per SID: status, date, transport, version | SNOTE / RSECNOTE-style export |
| `config.json` | SLA days by priority, environment multipliers, mapping overrides | Your policy |

## Honest limits

- **Metadata only.** This tool cannot tell you correction instructions, prerequisites or
  manual steps, and must not be used as a substitute for reading the full SAP note.
  Confirm applicability and steps in the note itself before acting.
- Applicability is only as good as your exports. Missing levels produce `UNKNOWN`,
  not a guess — fix the export, re-run.
- The component mapping table is a documented starting point, **not SAP-authoritative**.
  Explicit affected components in your export always win; extend the table in
  `config.json` (see [CONTRIBUTING](CONTRIBUTING.md)).
- It never applies notes. Implementation stays a human, change-controlled activity.
- Unofficial, not affiliated with SAP. SAP, S/4HANA and other marks belong to SAP SE.

## Library use

```ts
import { loadDataset, analyze, renderMarkdown } from "sap-patch-guard";

const analysis = analyze(loadDataset("my-exports"), Date.now());
console.log(analysis.verdict, analysis.summary.overdue);
```

## Agent Skill

`skills/sap-patch-guard/SKILL.md` is a read-only runbook for AI agents: export,
anonymise, analyse, present the worklist — with human change control and a hard
never-auto-apply rule.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), or start with a
[good first issue](https://github.com/Ajayprakashk7/sap-patch-guard/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) — a component-mapping entry or a fixture is a
good first contribution. Fictional data only; never commit real landscape exports.

## Licence

MIT. See [LICENSE](LICENSE), [SECURITY.md](SECURITY.md), [CHANGELOG.md](CHANGELOG.md).
