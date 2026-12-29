/**
 * Starter application-component -> software-component mapping.
 *
 * SAP security notes name an application component (e.g. BC-SEC-SSL); the
 * fix lands in a software component (e.g. SAP_BASIS) or the kernel. This
 * table is a documented starting point, NOT SAP-authoritative: when the
 * note export carries an explicit affected software component it always
 * wins, and teams extend/override this table in config.json
 * ("componentMapping"). Longest prefix wins. Rationale per entry below.
 */
export const DEFAULT_MAPPING: Record<string, string[]> = {
  // Basis / security core ships in SAP_BASIS (ABAP platform layer).
  "BC-ABA": ["SAP_BASIS"],
  "BC-SEC": ["SAP_BASIS"],
  "BC-SRV": ["SAP_BASIS"],
  "BC-MID": ["SAP_BASIS"],
  "BC-DWB": ["SAP_BASIS"],
  "BC-CTS": ["SAP_BASIS"],
  "BC-UPG": ["SAP_BASIS"],
  // Kernel / C-stack: fixes are kernel patches, not SNOTE corrections.
  "BC-CST": ["KERNEL"],
  "BC-OP": ["KERNEL"],
  "BC-DB": ["KERNEL"],
  // Application layer above Basis.
  "BC-BMT": ["SAP_ABA"],
  "CA": ["SAP_ABA"],
  "FI": ["SAP_FIN"],
  "CO": ["SAP_FIN"],
  "MM": ["SAP_APPL"],
  "SD": ["SAP_APPL"],
  "PP": ["SAP_APPL"],
  "PM": ["SAP_APPL"],
  "QM": ["SAP_APPL"],
  "PS": ["SAP_APPL"],
  "HR": ["SAP_HR"],
  "PY": ["SAP_HR"],
  // UI / gateway stacks.
  "BC-FES": ["SAP_UI"],
  "CA-UI2": ["SAP_UI"],
  "OPU": ["SAP_GWFND"],
  "BC-ESI": ["SAP_GWFND"],
  // Java stack.
  "BC-JAS": ["J2EE-APPS"],
  "BC-JVA": ["J2EE-APPS"],
};

export function mapComponent(
  applicationComponent: string,
  overrides: Record<string, string[]>,
): { components: string[]; via: string } {
  const app = (applicationComponent ?? "").trim().toUpperCase();
  if (!app) return { components: [], via: "no application component in export" };
  const table: Record<string, string[]> = { ...DEFAULT_MAPPING };
  for (const [k, v] of Object.entries(overrides)) table[k.toUpperCase()] = v;
  let best = "";
  for (const prefix of Object.keys(table)) {
    if ((app === prefix || app.startsWith(prefix + "-") || app.startsWith(prefix)) && prefix.length > best.length) {
      best = prefix;
    }
  }
  if (!best) return { components: [], via: `no mapping for application component ${app} — add one in config.json` };
  return {
    components: table[best].map((c) => c.toUpperCase()),
    via: `application component ${app} mapped via prefix ${best} -> ${table[best].join(", ")}`,
  };
}
