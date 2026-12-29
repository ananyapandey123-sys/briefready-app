import { FIELDS, type Field, type View } from "./fields";
import type { Evidence, Finding, Item, Project } from "./types";

const unique = (values: string[]) => [...new Map(values.map((v) => [v.toLowerCase(), v])).values()];
const norm = (s: string) =>
  s.toLowerCase().replace(/^(by|before|on|till|until|in|within|budget(?: is| of|:)?)\s+/, "").replace(/(\d+)(st|nd|rd|th)\b/g, "$1").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
const NEG = /^(no|not|don'?t (need|want)|do not (need|want)|without|skip|remove|drop|nahi chahiye)\s+(?:(a|an|the|any|need for)\s+)?/i;

/** For pages, "5 pages" and the page names answer different questions. */
const kind = (fieldId: string, v: string) => (fieldId === "pages" ? (/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/i.test(v) ? "count" : "names") : "value");

function statusOf(evidence: Evidence[], confirmed: boolean): Item["status"] {
  return evidence.length === 0 ? "missing" : confirmed ? "confirmed" : "unclear";
}

/** Folds the findings from message number `message` into the items. */
export function mergeFindings(view: View, items: Record<string, Item>, findings: Finding[], message: number): Record<string, Item> {
  const next: Record<string, Item> = {};
  for (const field of FIELDS[view]) {
    const old: Item = items[field.id] ?? { status: "missing", evidence: [], ticked: false };
    const mine = findings.filter((f) => f.field === field.id);
    const sure: Evidence[] = mine.filter((f) => f.status === "confirmed").map((f) => ({ value: f.value, quote: f.quote, message }));
    const vague: Evidence[] = mine.filter((f) => f.status === "unclear").map((f) => ({ value: f.value, quote: f.quote, message }));
    if (mine.length === 0) {
      next[field.id] = old;
      continue;
    }

    if (sure.length === 0) {
      // Vague wording never overwrites something already confirmed.
      next[field.id] = old.status === "confirmed" ? old : { ...old, status: "unclear", evidence: [...old.evidence, ...vague], ticked: false };
      continue;
    }

    let evidence = old.status === "confirmed" ? [...old.evidence] : [];
    let conflict = old.conflict;
    for (const e of sure) {
      const clash = evidence.find((p) => {
        if (NEG.test(p.value) !== NEG.test(e.value)) return norm(p.value.replace(NEG, "")) === norm(e.value.replace(NEG, ""));
        return field.single && !NEG.test(e.value) && kind(field.id, p.value) === kind(field.id, e.value) && !norm(p.value).includes(norm(e.value)) && !norm(e.value).includes(norm(p.value));
      });
      if (clash) conflict = { before: clash, after: e };
      else if (!evidence.some((p) => norm(p.value) === norm(e.value))) evidence.push(e);
    }
    if (conflict) evidence = evidence.filter((p) => p !== conflict!.before);
    // Keep the old evidence visible until the user picks a side.
    if (conflict) evidence = [conflict.before, ...evidence];
    const changed = JSON.stringify(evidence) !== JSON.stringify(old.evidence) || conflict !== old.conflict;
    next[field.id] = { ...old, status: conflict ? "unclear" : statusOf(evidence, true), evidence, conflict, ticked: changed ? false : old.ticked };
  }
  return next;
}

export function resolveConflict(item: Item, keep: "before" | "after"): Item {
  if (!item.conflict) return item;
  const { before, after } = item.conflict;
  const chosen = keep === "before" ? before : after;
  const evidence = [...item.evidence.filter((e) => e !== before && JSON.stringify(e) !== JSON.stringify(before)), chosen];
  return { ...item, status: "confirmed", evidence, conflict: undefined, ticked: false };
}

export function valueOf(item: Item | undefined): string {
  if (!item) return "";
  if (item.own !== undefined) return item.own;
  return unique(item.evidence.map((e) => e.value)).join("; ");
}

/** Settled = safe to put in the brief as fact. */
export function settled(item: Item | undefined): boolean {
  if (!item || item.conflict) return false;
  if (item.own !== undefined) return item.own.trim() !== "";
  return item.status === "confirmed" && item.ticked;
}

export function openFields(p: Project): Field[] {
  return FIELDS[p.view]
    .filter((f) => !settled(p.items[f.id]) && !(p.items[f.id]?.status === "confirmed" && !p.items[f.id]?.conflict))
    .sort((a, b) => Number(b.must) - Number(a.must) || a.order - b.order);
}

export function questionFor(field: Field, item: Item | undefined): string {
  if (item?.conflict) return `You said "${item.conflict.before.quote}" and later "${item.conflict.after.quote}". Which should we follow for ${field.label.toLowerCase()}?`;
  const said = item?.status === "unclear" ? item.evidence[0]?.quote : undefined;
  return said ? `You mentioned "${said}". ${field.question}` : field.question;
}

export function questionsText(p: Project): string {
  const open = openFields(p);
  const list = (fields: Field[], from: number) => fields.map((f, i) => `${from + i}. ${questionFor(f, p.items[f.id])}`).join("\n");
  const first = open.filter((f) => f.must).slice(0, 5);
  const rest = open.filter((f) => !first.includes(f));
  const parts = ["Hi, a few questions so we build exactly what you need."];
  if (first.length) parts.push(`Before I quote:\n${list(first, 1)}`);
  if (rest.length) parts.push(`Also helpful:\n${list(rest, first.length + 1)}`);
  return open.length ? parts.join("\n\n") : "No open questions. Please confirm the brief.";
}

export function briefText(p: Project): string {
  const fields = FIELDS[p.view];
  const lines = fields.map((f) => {
    const item = p.items[f.id];
    if (!settled(item)) return `- ${f.label}: To be confirmed`;
    return `- ${f.label}: ${valueOf(item)}${item!.own !== undefined ? " (added by us)" : ""}`;
  });
  const checklist = fields
    .filter((f) => ["deliverable", "pages", "features", "content"].includes(f.id) && settled(p.items[f.id]))
    .flatMap((f) => valueOf(p.items[f.id]).split(";").map((v) => `[ ] ${f.label}: ${v.trim()}`));
  return [
    `PROJECT BRIEF: ${p.name}`,
    "",
    ...lines,
    "",
    "DELIVERABLES CHECKLIST",
    ...(checklist.length ? checklist : ["To be confirmed"]),
    "",
    "Please reply to confirm this brief or correct anything that is wrong.",
  ].join("\n");
}
