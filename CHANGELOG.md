# Changelog

## 1.0.0 — 2026-12-30

Initial release.

- Offline Patch Day applicability matching (explicit affected component or
  application-component mapping), release/SP and kernel-patch range evaluation,
  APPLIES / NOT-APPLICABLE / UNKNOWN verdicts with proof chains.
- Implemented-note reconciliation: closed, open, partly implemented,
  update-available, superseded.
- Ageing vs configurable SLA policy with environment multipliers, breach forecast.
- Prioritised landscape worklist, component batching, DEV -> QAS -> PRD sequencing.
- Patch Day diff (new/updated/removed) and second-Tuesday calendar.
- Markdown/HTML/JSON audit evidence reports with source SHA-256, exit-code gate,
  SID/host/transport anonymiser.
- Agent Skill runbook, fictional worked-month sample, CI on Node 20/22/24.
