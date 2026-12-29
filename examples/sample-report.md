# SAP Patch Guard — evidence report

**Verdict: SLA-BREACHED** · as of 2026-12-30 · next Security Patch Day 2027-01-12 (13 days)

| Metric | Count |
|---|---:|
| Notes assessed | 8 |
| Systems | 3 |
| Note×system assessments | 24 |
| Applies | 18 |
| Not applicable (with proof) | 5 |
| Unknown (insufficient evidence) | 1 |
| Closed with evidence | 6 |
| Open | 6 |
| Partly implemented | 2 |
| Update available | 1 |
| Superseded | 3 |
| **Overdue vs SLA** | **3** |

Open by priority: HotNews 1 · High 4 · Medium 2 · Low 2  
Open by system: SID-003 5 · SID-001 2 · SID-002 2

## Prioritised worklist (risk order — implement DEV → QAS → PRD)

| # | Priority | Note | System | Status | Ageing | Batch | Action |
|---:|---|---|---|---|---|---|---|
| 1 | HotNews (CVSS 9.8) | 9000001 [FICTIONAL] TLS handshake hardening | SID-003 (PRD) | OPEN ⚠ OVERDUE | 22d old / SLA 14d · BREACHED 2026-12-22 (8d over) | SAP_BASIS | Implement note 9000001 in SID-003 via SNOTE under change control, DEV -> QAS -> PRD; confirm prerequisites in the full note. |
| 2 | High (CVSS 8.1) | 9000002 [FICTIONAL] Kernel memory handling fix | SID-003 (PRD) | OPEN ⚠ OVERDUE | 50d old / SLA 30d · BREACHED 2026-12-10 (20d over) | KERNEL | Plan a kernel patch for SID-003 to a fixed level under change control; confirm exact fixed patch in the full note. |
| 3 | High (CVSS 7.5) | 9000006 [FICTIONAL] Gateway check revised | SID-001 (DEV) | UPDATE-AVAILABLE ⚠ OVERDUE | 22d old / SLA 15d · BREACHED 2026-12-23 (7d over) | SAP_BASIS | Re-implement note 9000006 version 2 via SNOTE under change control (implemented version 1); retest DEV -> QAS -> PRD. |
| 4 | High (CVSS 7.5) | 9000006 [FICTIONAL] Gateway check revised | SID-002 (QAS) | OPEN | 22d old / SLA 23d · breach 2026-12-31 (1d left) | SAP_BASIS | Implement note 9000006 in SID-002 via SNOTE under change control, DEV -> QAS -> PRD; confirm prerequisites in the full note. |
| 5 | High (CVSS 7.5) | 9000006 [FICTIONAL] Gateway check revised | SID-003 (PRD) | OPEN | 22d old / SLA 30d · breach 2027-01-07 (8d left) | SAP_BASIS | Implement note 9000006 in SID-003 via SNOTE under change control, DEV -> QAS -> PRD; confirm prerequisites in the full note. |
| 6 | Medium (CVSS 6.5) | 9000008 [FICTIONAL] Manual profile parameter hardening | SID-003 (PRD) | PARTLY-IMPLEMENTED | 50d old / SLA 90d · breach 2027-02-08 (40d left) | SAP_BASIS | Complete the remaining manual/correction steps for note 9000008 in SID-003; confirm in the full note, then record evidence. |
| 7 | Medium (CVSS 5.4) | 9000003 [FICTIONAL] FI posting authorisation check | SID-003 (PRD) | PARTLY-IMPLEMENTED | 22d old / SLA 90d · breach 2027-03-08 (68d left) | SAP_FIN | Complete the remaining manual/correction steps for note 9000003 in SID-003; confirm in the full note, then record evidence. |
| 8 | Low (CVSS 3.1) | 9000004 [FICTIONAL] UI rendering sanitisation | SID-001 (DEV) | OPEN | 22d old / SLA 90d · breach 2027-03-08 (68d left) | SAP_UI | Implement note 9000004 in SID-001 via SNOTE under change control, DEV -> QAS -> PRD; confirm prerequisites in the full note. |
| 9 | Low (CVSS 3.1) | 9000004 [FICTIONAL] UI rendering sanitisation | SID-002 (QAS) | OPEN | 22d old / SLA 135d · breach 2027-04-22 (113d left) | SAP_UI | Implement note 9000004 in SID-002 via SNOTE under change control, DEV -> QAS -> PRD; confirm prerequisites in the full note. |
| 10 | Low (CVSS 3.1) | 9000004 [FICTIONAL] UI rendering sanitisation | SID-003 (PRD) | UNKNOWN | 22d old | SAP_UI | Export the missing component/kernel level for this SID and re-run; do not assume either way. |

## Patch Day diff vs previous export

| Note | Change | Detail |
|---|---|---|
| 9000001 | NEW | HotNews · BC-SEC-SSL · released 2026-12-08 |
| 9000003 | NEW | Medium · FI-GL · released 2026-12-08 |
| 9000004 | NEW | Low · BC-FES-GUI · released 2026-12-08 |
| 9000005 | NEW | High · BC-SEC-GW · released 2026-10-13 |
| 9000006 | UPDATED | version 1 -> 2; release date 2026-11-10 -> 2026-12-08 |
| 9000007 | NEW | Medium · HR-PA · released 2026-12-08 |
| 9000008 | NEW | Medium · BC-SEC · released 2026-11-10 |
| 9000099 | REMOVED | in previous export, absent now — confirm withdrawn vs export gap |

## Sequencing

- Implement in DEV first, test, then QAS, then PRD — the worklist is sorted by risk (PRD exposure first), not implementation order.
- Group notes by batch component into shared transports/change windows where your change process allows; kernel notes need a restart window.
- Never auto-apply: every note is confirmed in the full SAP note and implemented under human change control.

## Applicability proof chain (audit evidence)

### Note 9000001 × SID-001 (DEV) — APPLIES / CLOSED

HotNews · CVSS 9.8 · ABAP correction · CVE-2026-00000 · [FICTIONAL] TLS handshake hardening

Reason: SAP_BASIS 757 SP/patch 0010 is in the affected range. Implemented evidence: implemented on 2026-12-10 via TR-001 (note version 1). Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-001 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-001 SAP_BASIS release 757 SP/patch 0010 | SAP_BASIS release 750..757 SP/patch 0..25 | IN — release 757 SP/patch 0010 is inside the affected range |

### Note 9000001 × SID-002 (QAS) — APPLIES / CLOSED

HotNews · CVSS 9.8 · ABAP correction · CVE-2026-00000 · [FICTIONAL] TLS handshake hardening

Reason: SAP_BASIS 757 SP/patch 0008 is in the affected range. Implemented evidence: implemented on 2026-12-15 via TR-002 (note version 1). Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-002 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-002 SAP_BASIS release 757 SP/patch 0008 | SAP_BASIS release 750..757 SP/patch 0..25 | IN — release 757 SP/patch 0008 is inside the affected range |

### Note 9000001 × SID-003 (PRD) — APPLIES / OPEN

HotNews · CVSS 9.8 · ABAP correction · CVE-2026-00000 · [FICTIONAL] TLS handshake hardening

Reason: SAP_BASIS 756 SP/patch 0020 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 22d old / SLA 14d · BREACHED 2026-12-22 (8d over).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-003 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-003 SAP_BASIS release 756 SP/patch 0020 | SAP_BASIS release 750..757 SP/patch 0..25 | IN — release 756 SP/patch 0020 is inside the affected range |

### Note 9000002 × SID-001 (DEV) — NOT-APPLICABLE / NOT-APPLICABLE

High · CVSS 8.1 · kernel · [FICTIONAL] Kernel memory handling fix

Reason: installed component/release/SP is outside every affected range (see proof chain). Implemented evidence: no implemented record exported. Ageing: 50d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-001 | KERNEL | explicit affected software component from note export |
| version range | SID-001 KERNEL release 793 SP/patch 100 | KERNEL release 793..793 SP/patch 0..80 | OUT — SP/patch 100 is above affected-to 80 (fix already in SP) |

### Note 9000002 × SID-002 (QAS) — NOT-APPLICABLE / NOT-APPLICABLE

High · CVSS 8.1 · kernel · [FICTIONAL] Kernel memory handling fix

Reason: installed component/release/SP is outside every affected range (see proof chain). Implemented evidence: no implemented record exported. Ageing: 50d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-002 | KERNEL | explicit affected software component from note export |
| version range | SID-002 KERNEL release 793 SP/patch 100 | KERNEL release 793..793 SP/patch 0..80 | OUT — SP/patch 100 is above affected-to 80 (fix already in SP) |

### Note 9000002 × SID-003 (PRD) — APPLIES / OPEN

High · CVSS 8.1 · kernel · [FICTIONAL] Kernel memory handling fix

Reason: KERNEL 793 SP/patch 50 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 50d old / SLA 30d · BREACHED 2026-12-10 (20d over).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-003 | KERNEL | explicit affected software component from note export |
| version range | SID-003 KERNEL release 793 SP/patch 50 | KERNEL release 793..793 SP/patch 0..80 | IN — release 793 SP/patch 50 is inside the affected range |

### Note 9000003 × SID-001 (DEV) — APPLIES / CLOSED

Medium · CVSS 5.4 · ABAP correction · [FICTIONAL] FI posting authorisation check

Reason: SAP_FIN 757 SP/patch 0008 is in the affected range. Implemented evidence: implemented on 2026-12-12 via TR-003 (note version 1). Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component mapping | SID-001 | FI-GL | application component FI-GL mapped via prefix FI -> SAP_FIN |
| version range | SID-001 SAP_FIN release 757 SP/patch 0008 | SAP_FIN release 750..757 SP/patch …..… | IN — release 757 SP/patch 0008 is inside the affected range |

### Note 9000003 × SID-002 (QAS) — APPLIES / CLOSED

Medium · CVSS 5.4 · ABAP correction · [FICTIONAL] FI posting authorisation check

Reason: SAP_FIN 757 SP/patch 0008 is in the affected range. Implemented evidence: implemented on 2026-12-16 via TR-004 (note version 1). Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component mapping | SID-002 | FI-GL | application component FI-GL mapped via prefix FI -> SAP_FIN |
| version range | SID-002 SAP_FIN release 757 SP/patch 0008 | SAP_FIN release 750..757 SP/patch …..… | IN — release 757 SP/patch 0008 is inside the affected range |

### Note 9000003 × SID-003 (PRD) — APPLIES / PARTLY-IMPLEMENTED

Medium · CVSS 5.4 · ABAP correction · [FICTIONAL] FI posting authorisation check

Reason: SAP_FIN 756 SP/patch 0015 is in the affected range. Implemented evidence: partly implemented on 2026-12-20 via TR-005 (note version 1). Ageing: 22d old / SLA 90d · breach 2027-03-08 (68d left).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component mapping | SID-003 | FI-GL | application component FI-GL mapped via prefix FI -> SAP_FIN |
| version range | SID-003 SAP_FIN release 756 SP/patch 0015 | SAP_FIN release 750..757 SP/patch …..… | IN — release 756 SP/patch 0015 is inside the affected range |

### Note 9000004 × SID-001 (DEV) — APPLIES / OPEN

Low · CVSS 3.1 · ABAP correction · [FICTIONAL] UI rendering sanitisation

Reason: SAP_UI 758 SP/patch 0005 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 22d old / SLA 90d · breach 2027-03-08 (68d left).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-001 | SAP_UI | explicit affected software component from note export |
| version range | SID-001 SAP_UI release 758 SP/patch 0005 | SAP_UI release 754..758 SP/patch …..… | IN — release 758 SP/patch 0005 is inside the affected range |

### Note 9000004 × SID-002 (QAS) — APPLIES / OPEN

Low · CVSS 3.1 · ABAP correction · [FICTIONAL] UI rendering sanitisation

Reason: SAP_UI 758 SP/patch 0005 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 22d old / SLA 135d · breach 2027-04-22 (113d left).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-002 | SAP_UI | explicit affected software component from note export |
| version range | SID-002 SAP_UI release 758 SP/patch 0005 | SAP_UI release 754..758 SP/patch …..… | IN — release 758 SP/patch 0005 is inside the affected range |

### Note 9000004 × SID-003 (PRD) — UNKNOWN / UNKNOWN

Low · CVSS 3.1 · ABAP correction · [FICTIONAL] UI rendering sanitisation

Reason: insufficient version evidence — export the missing component/kernel level; never guessed. Implemented evidence: no implemented record exported. Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-003 | SAP_UI | explicit affected software component from note export |
| version range | SID-003 SAP_UI release (empty) SP/patch 0003 | SAP_UI release 754..758 SP/patch …..… | UNKNOWN — inventory release "(empty)" is missing/unparseable |

### Note 9000005 × SID-001 (DEV) — APPLIES / SUPERSEDED

High · CVSS 7.5 · ABAP correction · [FICTIONAL] Superseded gateway check

Reason: SAP_BASIS 757 SP/patch 0010 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 78d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-001 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-001 SAP_BASIS release 757 SP/patch 0010 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 757 SP/patch 0010 is inside the affected range |

### Note 9000005 × SID-002 (QAS) — APPLIES / SUPERSEDED

High · CVSS 7.5 · ABAP correction · [FICTIONAL] Superseded gateway check

Reason: SAP_BASIS 757 SP/patch 0008 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 78d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-002 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-002 SAP_BASIS release 757 SP/patch 0008 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 757 SP/patch 0008 is inside the affected range |

### Note 9000005 × SID-003 (PRD) — APPLIES / SUPERSEDED

High · CVSS 7.5 · ABAP correction · [FICTIONAL] Superseded gateway check

Reason: SAP_BASIS 756 SP/patch 0020 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 78d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-003 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-003 SAP_BASIS release 756 SP/patch 0020 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 756 SP/patch 0020 is inside the affected range |

### Note 9000006 × SID-001 (DEV) — APPLIES / UPDATE-AVAILABLE

High · CVSS 7.5 · ABAP correction · [FICTIONAL] Gateway check revised

Reason: SAP_BASIS 757 SP/patch 0010 is in the affected range. Implemented evidence: implemented on 2026-12-11 via TR-006 (note version 1). Ageing: 22d old / SLA 15d · BREACHED 2026-12-23 (7d over).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-001 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-001 SAP_BASIS release 757 SP/patch 0010 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 757 SP/patch 0010 is inside the affected range |

### Note 9000006 × SID-002 (QAS) — APPLIES / OPEN

High · CVSS 7.5 · ABAP correction · [FICTIONAL] Gateway check revised

Reason: SAP_BASIS 757 SP/patch 0008 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 22d old / SLA 23d · breach 2026-12-31 (1d left).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-002 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-002 SAP_BASIS release 757 SP/patch 0008 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 757 SP/patch 0008 is inside the affected range |

### Note 9000006 × SID-003 (PRD) — APPLIES / OPEN

High · CVSS 7.5 · ABAP correction · [FICTIONAL] Gateway check revised

Reason: SAP_BASIS 756 SP/patch 0020 is in the affected range. Implemented evidence: no implemented record exported. Ageing: 22d old / SLA 30d · breach 2027-01-07 (8d left).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-003 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-003 SAP_BASIS release 756 SP/patch 0020 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 756 SP/patch 0020 is inside the affected range |

### Note 9000007 × SID-001 (DEV) — NOT-APPLICABLE / NOT-APPLICABLE

Medium · CVSS 6 · ABAP correction · [FICTIONAL] HR infotype check

Reason: installed component/release/SP is outside every affected range (see proof chain). Implemented evidence: no implemented record exported. Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-001 | SAP_HR | explicit affected software component from note export |
| inventory presence | SID-001: SAP_HR not installed | SAP_HR release 604..608 SP/patch …..… | component absent from inventory |

### Note 9000007 × SID-002 (QAS) — NOT-APPLICABLE / NOT-APPLICABLE

Medium · CVSS 6 · ABAP correction · [FICTIONAL] HR infotype check

Reason: installed component/release/SP is outside every affected range (see proof chain). Implemented evidence: no implemented record exported. Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-002 | SAP_HR | explicit affected software component from note export |
| inventory presence | SID-002: SAP_HR not installed | SAP_HR release 604..608 SP/patch …..… | component absent from inventory |

### Note 9000007 × SID-003 (PRD) — NOT-APPLICABLE / NOT-APPLICABLE

Medium · CVSS 6 · ABAP correction · [FICTIONAL] HR infotype check

Reason: installed component/release/SP is outside every affected range (see proof chain). Implemented evidence: no implemented record exported. Ageing: 22d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-003 | SAP_HR | explicit affected software component from note export |
| inventory presence | SID-003: SAP_HR not installed | SAP_HR release 604..608 SP/patch …..… | component absent from inventory |

### Note 9000008 × SID-001 (DEV) — APPLIES / CLOSED

Medium · CVSS 6.5 · manual · [FICTIONAL] Manual profile parameter hardening

Reason: SAP_BASIS 757 SP/patch 0010 is in the affected range. Implemented evidence: implemented on 2026-11-20 via TR-007 (note version 1). Ageing: 50d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-001 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-001 SAP_BASIS release 757 SP/patch 0010 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 757 SP/patch 0010 is inside the affected range |

### Note 9000008 × SID-002 (QAS) — APPLIES / CLOSED

Medium · CVSS 6.5 · manual · [FICTIONAL] Manual profile parameter hardening

Reason: SAP_BASIS 757 SP/patch 0008 is in the affected range. Implemented evidence: implemented on 2026-11-25 via TR-008 (note version 1). Ageing: 50d old.

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-002 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-002 SAP_BASIS release 757 SP/patch 0008 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 757 SP/patch 0008 is inside the affected range |

### Note 9000008 × SID-003 (PRD) — APPLIES / PARTLY-IMPLEMENTED

Medium · CVSS 6.5 · manual · [FICTIONAL] Manual profile parameter hardening

Reason: SAP_BASIS 756 SP/patch 0020 is in the affected range. Implemented evidence: partly implemented on 2026-12-01 via TR-009 (note version 1). Ageing: 50d old / SLA 90d · breach 2027-02-08 (40d left).

| Check | Inventory evidence | Affected range | Result |
|---|---|---|---|
| component source | SID-003 | SAP_BASIS | explicit affected software component from note export |
| version range | SID-003 SAP_BASIS release 756 SP/patch 0020 | SAP_BASIS release 750..757 SP/patch …..… | IN — release 756 SP/patch 0020 is inside the affected range |

## Source files (SHA-256)

| File | Rows | SHA-256 |
|---|---:|---|
| notes.csv | 8 | `e578ce6ce78ace551ca669785c046dde5b8b8ce3194252d0b6dab06e55feb68e` |
| systems.csv | 3 | `02ed9911204331b6d7d676fe7ca44b9f894f33ea741f5a6a6c42de9b3c02b299` |
| components.csv | 12 | `3f7c3921267f9985707b4d75ec206d7c856f48eaf80d2cd4dcea70d42a970889` |
| implemented.csv | 9 | `c7d907195c5514968fe7a37082934c6da1d52fccf812135254a36dda07279783` |
| config.json | 1 | `c1064f1e690694134d1bca49984a0d6edf4c79a9805061a464d90489e867f413` |
| previous-notes.csv | 3 | `f042597a3118a3338113de687111c2937c3d7cd644e0a9781c1e08d8d91226f0` |

## Limits

- Metadata only: this tool never contains SAP Note body text or correction instructions. Confirm applicability, prerequisites and manual steps in the full note before acting.
- Applicability is only as good as the exports: missing component/kernel levels yield UNKNOWN, never a guess.
- The application-component mapping is a documented starter table, not SAP-authoritative; explicit affected components in the export always win.
- Unofficial tool, not affiliated with SAP. It never connects to SAP systems or the SAP Support Portal and never applies notes.

Generated by sap-patch-guard 1.0.0. Metadata only — no SAP Note text.
