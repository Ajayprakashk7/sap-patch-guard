---
name: sap-patch-guard
description: Offline SAP Security Patch Day applicability, ageing and evidence review from exports. Read-only; human change control; never auto-apply notes.
---

# SAP Patch Guard runbook

Use when asked which SAP security notes apply to a landscape, what is overdue, or to
produce Patch Day audit evidence.

## Rules (non-negotiable)

1. **Read-only.** Never connect to SAP or the Support Portal, never implement notes,
   never edit exports to make results look better.
2. **Metadata only.** Work from note metadata exports. Never request, store or repeat
   SAP Note body text or correction instructions.
3. **Human change control.** Present the worklist; implementation is a human decision
   under the organisation's change process, DEV -> QAS -> PRD.
4. **UNKNOWN stays UNKNOWN.** Missing version evidence means "export the level and
   re-run", never an assumed verdict.
5. **Anonymise before sharing** reports outside the owning team (`--anonymise`).

## Steps

1. Collect exports per `sap-patch-guard schemas`: `notes.csv`, `systems.csv`,
   `components.csv`, `implemented.csv`, optional `config.json`, plus last month's
   notes export for the diff.
2. Run:
   `sap-patch-guard analyze <dir> --previous <last-month-notes.csv> --anonymise`
3. Report, in this order: verdict, overdue HotNews/High items with breach dates,
   PRD exposure, UNKNOWN items and exactly which export field is missing, Patch Day
   diff (new/updated/removed), next Patch Day countdown.
4. For every recommendation, state that applicability and steps must be confirmed in
   the full SAP note by a human before implementation.
5. Keep the Markdown/HTML/JSON report + source hashes as the audit evidence pack.
