import assert from "node:assert/strict";
import { test } from "node:test";
import { briefText, mergeFindings, openFields, questionsText, resolveConflict } from "../lib/brief";
import { redact } from "../lib/redact";
import { readWithRules } from "../lib/rules";
import { decodeProject, encodeProject } from "../lib/share";
import type { Project } from "../lib/types";
import { findQuote, verify } from "../lib/verify";

const read = (text: string, view: "builder" | "creator" = "builder") => verify(text, readWithRules(text, view), view).findings;

function project(text: string): Project {
  return { id: "p1", name: "Test", view: "builder", createdAt: 1, updatedAt: 1, messages: [{ kind: "request", text, at: 1 }], items: mergeFindings("builder", {}, read(text), 0) };
}

test("the example from the problem statement", () => {
  const p = project("Build a modern website quickly.");
  assert.equal(p.items.deliverable.status, "confirmed");
  assert.equal(p.items.style.status, "unclear");
  assert.equal(p.items.deadline.status, "unclear");
  for (const id of ["pages", "features", "content", "budget", "done"]) assert.equal(p.items[id].status, "missing", id);
});

test("the client reply from the deck updates the brief", () => {
  const p = project("Build a modern website quickly.");
  const reply = "5 pages. Need it by 20 January. I'll send photos, you write the text.";
  const items = mergeFindings("builder", p.items, read(reply), 1);
  assert.equal(items.pages.status, "confirmed");
  assert.equal(items.deadline.status, "confirmed");
  assert.match(items.deadline.evidence.map((e) => e.value).join(), /20 January/);
  assert.equal(items.content.evidence.length, 2);
  assert.equal(items.budget.status, "missing");
});

test("a later, different value is flagged as a conflict", () => {
  const p = project("I need 5 pages by 20 January.");
  const items = mergeFindings("builder", p.items, read("Actually 7 pages, by 25 January."), 1);
  assert.ok(items.pages.conflict);
  assert.ok(items.deadline.conflict);
  const fixed = resolveConflict(items.pages, "after");
  assert.equal(fixed.conflict, undefined);
  assert.deepEqual(fixed.evidence.map((e) => e.value), ["7 pages"]);
});

test("a feature that is later refused is a conflict", () => {
  const p = project("Add a contact form.");
  const items = mergeFindings("builder", p.items, read("No contact form please."), 1);
  assert.ok(items.features.conflict);
});

test("page names do not conflict with a page count", () => {
  const p = project("I need 3 pages.");
  const items = mergeFindings("builder", p.items, read("Home, About and Contact pages."), 1);
  assert.equal(items.pages.conflict, undefined);
});

test("quote check drops invented quotes and invented values", () => {
  const { findings, dropped } = verify(
    "I want a website for my bakery",
    [
      { field: "features", status: "confirmed", value: "gift boxes", quote: "sell gift boxes" },
      { field: "deliverable", status: "confirmed", value: "website with opening hours", quote: "a website" },
    ],
    "builder",
  );
  assert.equal(dropped, 1);
  assert.equal(findings[0].value, "a website");
  assert.equal(findQuote("It’s MODERN", "it's modern"), "It’s MODERN");
});

test("a vague word cannot be Confirmed", () => {
  const { findings } = verify("make it modern", [{ field: "style", status: "confirmed", value: "modern", quote: "modern" }], "builder");
  assert.equal(findings[0].status, "unclear");
});

test("brief shows only ticked or typed items as fact", () => {
  const p = project("I need a website with a contact form.");
  assert.match(briefText(p), /Features: To be confirmed/);
  p.items.features.ticked = true;
  assert.match(briefText(p), /Features: contact form/);
  p.items.budget.own = "₹15,000";
  assert.match(briefText(p), /Budget: ₹15,000 \(added by us\)/);
});

test("questions put at most five must-answers first", () => {
  const p = project("Build a modern website quickly.");
  assert.ok(openFields(p)[0].must);
  const first = questionsText(p).split("Also helpful")[0];
  assert.equal(first.match(/^\d\./gm)!.length, 5);
});

test("Hindi-English wording", () => {
  const found = read("Mujhe ek accha sa website chahiye, 2 hafte mein, budget 8000");
  assert.ok(found.some((f) => f.field === "style" && f.status === "unclear"));
  assert.ok(found.some((f) => f.field === "deadline"));
  assert.ok(found.some((f) => f.field === "budget"));
});

test("share link round trip keeps the project", async () => {
  const p = project("Website by 20 January, budget ₹10,000.");
  assert.deepEqual(await decodeProject(await encodeProject(p)), JSON.parse(JSON.stringify(p)));
  await assert.rejects(decodeProject("garbage"));
});

test("contact details are removed", () => {
  assert.equal(redact("Mail a@b.com or call +91 98765 43210, budget 15000"), "Mail [email] or call [phone], budget 15000");
});
