/**
 * SAP release comparison.
 * "750", "7.50" and "7.5" are the same release; "753" (kernel) = 7.53;
 * "2021" / "2023" (S/4HANA-style years) stay years; "1909" stays 1909.
 * Returns null when unparseable — callers must treat that as UNKNOWN, never guess.
 */
export function parseRelease(value: string): number[] | null {
  const v = (value ?? "").trim().replace(/^v/i, "");
  if (!v) return null;
  if (/^\d+\.\d+(\.\d+)*$/.test(v)) {
    const parts = v.split(".");
    // SAP shorthand: "7.5" means 7.50 (two-digit minor), not 7.05.
    if (parts[1].length === 1) parts[1] = `${parts[1]}0`;
    return parts.map(Number);
  }
  if (/^\d{3}$/.test(v)) return [Number(v[0]), Number(v.slice(1))]; // 750 -> 7.50
  if (/^\d+$/.test(v)) return [Number(v)];                            // 2021, 1909
  const m = v.match(/^(\d+)\.(\d+)$/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export function compareRelease(a: string, b: string): number | null {
  const pa = parseRelease(a), pb = parseRelease(b);
  if (!pa || !pb) return null;
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** SP / kernel patch level: "0012", "12", "SP12" -> 12. Null if unparseable/empty. */
export function parseSp(value: string): number | null {
  const v = (value ?? "").trim().replace(/^sp/i, "");
  if (!/^\d+$/.test(v)) return null;
  return Number(v);
}

export type RangeResult = "IN" | "OUT" | "UNKNOWN";

/**
 * Is (release, sp) inside [releaseFrom..releaseTo] x [spFrom..spTo]?
 * Empty bound = open. SP bounds describe the exported row: export one row
 * per affected release when SP limits differ per release (documented schema).
 * Missing/unparseable inventory evidence -> UNKNOWN, never a guess.
 */
export function inRange(
  release: string, sp: string,
  releaseFrom: string, releaseTo: string, spFrom: string, spTo: string,
): { result: RangeResult; detail: string } {
  if (!parseRelease(release)) {
    return { result: "UNKNOWN", detail: `inventory release "${release || "(empty)"}" is missing/unparseable` };
  }
  if (releaseFrom) {
    const c = compareRelease(release, releaseFrom);
    if (c === null) return { result: "UNKNOWN", detail: `affected-from "${releaseFrom}" is unparseable` };
    if (c < 0) return { result: "OUT", detail: `release ${release} is below affected-from ${releaseFrom}` };
  }
  if (releaseTo) {
    const c = compareRelease(release, releaseTo);
    if (c === null) return { result: "UNKNOWN", detail: `affected-to "${releaseTo}" is unparseable` };
    if (c > 0) return { result: "OUT", detail: `release ${release} is above affected-to ${releaseTo}` };
  }
  const lo = parseSp(spFrom), hi = parseSp(spTo);
  if (lo !== null || hi !== null) {
    const level = parseSp(sp);
    if (level === null) {
      return { result: "UNKNOWN", detail: `SP/patch bounds [${spFrom || "…"}..${spTo || "…"}] given but inventory SP "${sp || "(empty)"}" is missing/unparseable` };
    }
    if (lo !== null && level < lo) return { result: "OUT", detail: `SP/patch ${level} is below affected-from ${lo}` };
    if (hi !== null && level > hi) return { result: "OUT", detail: `SP/patch ${level} is above affected-to ${hi} (fix already in SP)` };
  }
  return { result: "IN", detail: `release ${release}${sp ? ` SP/patch ${sp}` : ""} is inside the affected range` };
}

/** SAP Security Patch Day: second Tuesday of the month. */
export function patchDay(year: number, monthIndex: number): Date {
  const d = new Date(Date.UTC(year, monthIndex, 1));
  const offset = (2 - d.getUTCDay() + 7) % 7; // days to first Tuesday (2)
  return new Date(Date.UTC(year, monthIndex, 1 + offset + 7));
}

export function nextPatchDay(fromMs: number): Date {
  const from = new Date(fromMs);
  const dayStart = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  let candidate = patchDay(from.getUTCFullYear(), from.getUTCMonth());
  if (candidate.getTime() < dayStart) {
    candidate = patchDay(from.getUTCFullYear(), from.getUTCMonth() + 1);
  }
  return candidate;
}
