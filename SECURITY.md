# Security policy

`sap-patch-guard` is an offline analysis tool. It makes no network calls, connects to
no SAP system or portal, stores no credentials, and never applies notes. Inputs are
files you supply; treat them as sensitive landscape data anyway — use `--anonymise`
before sharing reports outside your organisation.

Never put SAP Note body text or correction instructions into exports, issues or pull
requests. Metadata only.

Report vulnerabilities in this tool via GitHub private vulnerability reporting on the
repository. Please do not include real landscape data in reports.
