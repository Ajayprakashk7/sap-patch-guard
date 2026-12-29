# Contributing

Thanks for helping BASIS teams patch on time.

## Ground rules

- **Metadata only.** Never commit SAP Note body text, correction instructions,
  screenshots of notes, real SIDs/hostnames, or employer/client data. Fixtures are
  fictional (note numbers `900000x`, titles marked `[FICTIONAL]`).
- **UNKNOWN over guessing.** If evidence is insufficient, the verdict is `UNKNOWN`.
  A change that turns missing evidence into a confident verdict will not be merged.
- Zero runtime dependencies, Node >= 20, TypeScript strict.

## Easiest valuable contribution: component mapping entries

`src/mapping.ts` maps application-component prefixes (e.g. `BC-SEC`) to the software
component(s) the fix lands in. Add an entry with a one-line rationale comment, plus a
test in `test/guard.test.mjs`. Explain how you verified it without quoting note text.

## Other contributions

- New export adapters (header aliases in `src/loader.ts`) with a fictional fixture.
- New reconciliation rules in `src/engine.ts`: rule + sample row + test.
- Report improvements that keep HTML self-contained and escaped.

## Workflow

```bash
npm install
npm test          # build + node --test test/
npm run example   # regenerate the sample report
```

Keep the sample report regenerated when engine output changes.
