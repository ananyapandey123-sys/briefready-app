import { FIELDS, type View } from "./fields";
import { VAGUE } from "./rules";
import type { Finding } from "./types";

const flat = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s/g, " ").toLowerCase();

/** The exact slice of `source` that matches `quote`, or null if the text never said it. */
export function findQuote(source: string, quote: string): string | null {
  const q = flat(quote.trim().replace(/^["']+|["']+$/g, ""));
  if (q.length < 2) return null;
  const at = flat(source).indexOf(q);
  return at === -1 ? null : source.slice(at, at + q.length);
}

const words = (s: string) => flat(s).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** True when the value uses only words and numbers that appear in the quote. */
export function supported(value: string, quote: string): boolean {
  const have = new Set(words(quote));
  return words(value).every((w) => have.has(w));
}

/**
 * The code, not the model, has the last word:
 * drop quotes that are not in the text, replace values that add anything,
 * and never let a vague word on its own count as Confirmed.
 */
export function verify(source: string, findings: Finding[], view: View): { findings: Finding[]; dropped: number } {
  const known = new Set(FIELDS[view].map((f) => f.id));
  const out: Finding[] = [];
  let dropped = 0;
  for (const f of findings) {
    const quote = findQuote(source, f.quote);
    if (!known.has(f.field) || !quote) {
      dropped++;
      continue;
    }
    const value = f.value.trim() && supported(f.value, quote) ? f.value.trim() : quote;
    let status = f.status;
    let rest = quote;
    for (const v of VAGUE) rest = rest.replace(v.re, " ");
    const filler = new Set(["a", "an", "the", "it", "and", "website", "site", "design", "look", "please", "need", "very", "build", "make"]);
    if (rest !== quote && words(rest).every((w) => filler.has(w)) && f.field !== "deliverable") status = "unclear";
    if (!out.some((o) => o.field === f.field && flat(o.quote) === flat(quote))) out.push({ field: f.field, status, value, quote });
  }
  return { findings: out, dropped };
}
