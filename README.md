# BriefReady

Paste a client's project request. Get what is **confirmed**, what is **unclear** and what is **missing**, an editable brief and checklist, and questions to send back.

**Live link:** https://briefready-app-nu.vercel.app

## Run it

```
npm install
npm run dev        # http://localhost:3000
npm test           # engine tests
npm run eval       # accuracy on eval/blind.json
```

Needs Node 20.9 or newer. No database, no login.

### AI model (recommended)

Copy `.env.example` to `.env.local` and set `LLM_API_KEY`. The default endpoint is the Gemini API's OpenAI-compatible one; `LLM_API_URL` and `LLM_MODEL` switch provider. Without a key, or if the model fails twice, a rule-based reader answers and the page says so.

## Architecture

```
Browser ── POST /api/analyze ──► server (holds the key, limits input and rate)
                                   ├─ model call (1 retry)  or  rule reader
                                   └─ quote check (lib/verify.ts)
Browser ◄── findings ── merge, review, edit, tick (lib/brief.ts) ── localStorage
```

| Decision | Why |
|---|---|
| Code checks every quote | A finding whose quote is not in the message is dropped. A value with words outside the quote is replaced by the quote. |
| Vague words are never Confirmed on their own | "modern" or "ASAP" needs an answer, whatever the model says. |
| Only ticked or typed items enter the brief | A real quote can still be misread, so a person approves. |
| Rule-based fallback | The link stays usable if the model or key fails. |
| Project travels in the link after `#` | Opens on another device with no database. That part is not sent to the server. |
| Message treated as data | The model is told not to follow instructions inside it, and output is validated with Zod. |

## Against the Round 1 plan

| Planned | Status |
|---|---|
| Paste, extract, classify with quotes | Built |
| Builder and creator views | Built |
| Editable brief, checklist, "Added by you" | Built |
| Prioritised questions, up to 5 first | Built |
| Reply update | Built |
| Improvement 1: project list | Built |
| Improvement 2: WhatsApp and device link | Built |
| Improvement 3: conflicting messages | Built for single-answer fields (pages, deadline, budget, revisions, payment) and refused features |
| LLM with schema and quote checks | Built. Live model (gemini-3.5-flash-lite) answers on the deployed site; accuracy not yet measured |
| Test about 30 requests against plain ChatGPT | 30 requests run on the rule reader; model and ChatGPT comparison still to do |

Changes from the plan: after two model failures the app uses the rule reader instead of showing an empty checklist. The model is asked for JSON with the schema in the prompt, then checked with Zod.

## Test results

Browser test of the full flow (paste, reply, conflict, edit, copy, share link, reload, 375 px width, damaged link) passed.

`npm run eval`, **rule reader only**, 30 synthetic requests written and labelled by a separate AI helper that had not seen the rules:

| Measure | Result | Plan target |
|---|---|---|
| Gaps found (recall) | 99% (310/313) | at least 80% |
| Flags that were right | 82% (310/380) | at least 60% |
| **Mentioned fields detected** | **35% (50/142)** | none set |
| Confirmed items the labels agree with | 93% (37/40) | none set |
| Findings with a matching quote | 100% (60/60) | 100% |

Read the first two with the third: "Missing" is the default, so gap recall is high even when the reader overlooks what a client did say. The rule reader is a safety net, not the product. The labels are AI-written, not from real clients.

## Privacy, security, accessibility

- The page warns before pasting and can hide emails and phone numbers. Names must be removed by hand.
- Projects stay in the browser. The server does not store messages. A connected AI provider receives the text under its own terms.
- Anyone with a share link can read that project.
- The key stays on the server. Input is capped at 5,000 characters. The rate limit (20 per minute per address) is per server instance, so it is not a hard quota.
- Labelled fields, keyboard-usable controls, text labels on every status. Not tested with a screen reader.

## Known limits

- Rule reader misses unusual wording and most free-form goals and audiences; Hindi-English coverage is small.
- A reply such as "yes, the first one" is not linked to the question it answers. Type it into the field.
- Long projects make long links, which some apps cut.

## Disclosure

- **AI assistance:** the application code, tests, test set and this README were written by Claude (Anthropic).
- **Libraries:** Next.js, React, Zod, Tailwind CSS (MIT); TypeScript (Apache-2.0); tsx (MIT). No templates or datasets.
- **External service:** Gemini API or another OpenAI-compatible provider, only if a key is set.

## Team and contribution

Ananya Pandey: wrote the Round 1 plan, set up the GitHub repository, connected the Gemini API key, deployed the site on Vercel and checked that the live link works. Application code, tests and documentation were written by me and steps are performed by me during deployment.
