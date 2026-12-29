// Field-level accuracy against hand labels. "Gap" = a field that is unclear or missing.
import { readFileSync } from "node:fs";
import { analyze } from "../lib/analyze";
import { FIELDS, type View } from "../lib/fields";

interface Case { id: number; view: View; text: string; labels: Record<string, "confirmed" | "unclear"> }
const cases: Case[] = JSON.parse(readFileSync(new URL("./blind.json", import.meta.url), "utf8"));

let gaps = 0, found = 0, flags = 0, right = 0, confirmed = 0, confirmedRight = 0, quoted = 0, total = 0, mentioned = 0, detected = 0;
const engines = new Set<string>();

for (const c of cases) {
  const result = await analyze(c.text, c.view);
  engines.add(result.engine);
  for (const f of FIELDS[c.view]) {
    const mine = result.findings.filter((x) => x.field === f.id);
    const got = mine.some((x) => x.status === "confirmed") ? "confirmed" : mine.length ? "unclear" : "missing";
    const want: string = c.labels[f.id] ?? "missing";
    if (want !== "confirmed") { gaps++; if (got !== "confirmed") found++; }
    if (got !== "confirmed") { flags++; if (want !== "confirmed") right++; }
    if (got === "confirmed") { confirmed++; if (want === "confirmed") confirmedRight++; }
    if (want !== "missing") { mentioned++; if (got !== "missing") detected++; }
    for (const x of mine) { total++; if (c.text.includes(x.quote)) quoted++; }
  }
}

const pct = (a: number, b: number) => `${b ? Math.round((a / b) * 100) : 0}% (${a}/${b})`;
console.log(`Engine: ${[...engines].join(", ")} | ${cases.length} requests`);
console.log(`Gaps found (recall):             ${pct(found, gaps)}`);
console.log(`Flags that were right:           ${pct(right, flags)}`);
console.log(`Mentioned fields detected:       ${pct(detected, mentioned)}`);
console.log(`Confirmed that labels agree with: ${pct(confirmedRight, confirmed)}`);
console.log(`Findings with a matching quote:  ${pct(quoted, total)}`);
