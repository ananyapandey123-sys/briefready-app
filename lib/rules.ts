import type { View } from "./fields";
import type { Finding } from "./types";

/**
 * Deterministic reader. Used when no model key is set or the model fails,
 * and to flag vague words the model lets through.
 * Every value it returns is a piece of the pasted text.
 */

export const VAGUE: { re: RegExp; field: string }[] = [
  { re: /\b(modern|simple|clean|professional|nice|premium|attractive|beautiful|good[- ]looking|stylish|minimal(?:ist)?|sleek|cool|catchy|trendy|aesthetic|classy|eye[- ]catching|accha sa|acha sa|sundar)\b/gi, field: "style" },
  { re: /\b(asap|as soon as possible|quickly|quick|soon|urgent(?:ly)?|fast|at the earliest|whenever possible|no rush|jaldi|thoda jaldi|next week|next month|this week|this month|end of (?:the )?(?:week|month))\b/gi, field: "deadline" },
  { re: /\b(cheap|affordable|low[- ]cost|reasonable (?:price|budget|rate)|tight budget|not too expensive|sasta)\b/gi, field: "budget" },
  { re: /\b(user[- ]friendly|mobile[- ]friendly|responsive|secure|robust|scalable|smooth|seo[- ]friendly)\b/gi, field: "technical" },
  { re: /\b(a few|some|several|multiple|couple of) (pages|sections|screens)\b/gi, field: "pages" },
  { re: /\b(a few|some|several|multiple|couple of) (reels?|shorts|photos?|videos?|posts?|stories)\b/gi, field: "deliverable" },
  { re: /\b(etc\.?|and so on|and more|other stuff|the usual|as discussed|something like)(?!\w)/gi, field: "features" },
];

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NUM = "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|ek|do|teen|char|paanch)";

interface Rule {
  field: string;
  re: RegExp;
  views?: View[];
}

const R = (field: string, source: string, views?: View[]): Rule => ({
  field,
  re: new RegExp(source, "gi"),
  views,
});

const RULES: Rule[] = [
  R("deliverable", "\\b(?:e-?commerce |online |portfolio |company |business |personal )?(?:web ?site|web ?page|landing page|web ?app|mobile app|online store|e-?commerce store|blog|dashboard|portfolio)\\b", ["builder"]),
  R("deliverable", `\\b(?:${NUM} )?(?:instagram |ugc |youtube )?(?:reels?|shorts|photos?|videos?|posts?|carousels?|stories|thumbnails?)\\b`, ["creator"]),
  R("pages", `\\b${NUM}[- ]?(?:to ${NUM} )?(?:web ?)?(?:pages?|screens?|sections?)\\b`, ["builder"]),
  R("pages", "\\b(?:home|about(?: us)?|contact(?: us)?|services?|products?|pricing|gallery|blog|faq|portfolio|menu|team|careers|checkout)(?: page)?(?=\\s*(?:,|and|&|\\+|page))(?:\\s*(?:,|and|&|\\+)\\s*(?:home|about(?: us)?|contact(?: us)?|services?|products?|pricing|gallery|blog|faq|portfolio|menu|team|careers|checkout)\\b)+(?: pages?)?", ["builder"]),
  R("pages", "\\b(?:home|about|contact|services|pricing|gallery|checkout|product|faq) pages?\\b", ["builder"]),
  R("features", "\\b(?:contact|enquiry|inquiry|booking|registration|sign[- ]?up|order) form\\b|\\b(?:online )?(?:payments?(?: gateway)?(?! (?:terms|is|due|after|before|on|within))|booking system|bookings?|appointments?|shopping cart|add to cart|search(?: bar)?|filters?|log[- ]?in|user accounts?|admin panel|live chat|chatbot|newsletter|whatsapp (?:button|chat|link)|google maps?|map|reviews|testimonials|photo gallery|price list|catalogue|catalog|multi[- ]?language|dark mode)\\b", ["builder"]),
  R("content", "\\b(?:i|we)(?:'ll| will| can|'ve| have)? (?:send|share|provide|give|write|supply|upload)(?: you)?(?: the| our| all the| some)? (?:photos?|images?|pictures?|text|content|copy|logo|files?|videos?|details|samples?|references?|brand (?:kit|notes|guidelines))(?: and (?:the )?(?:photos?|images?|text|content|logo|copy))?\\b"),
  R("content", "\\byou(?:'ll| will| need to| have to| should)? (?:write|create|make|provide|arrange|take|source)(?: the| all the)? (?:photos?|images?|pictures?|text|content|copy|logo|script|captions?)\\b"),
  R("content", "\\b(?:photos?|images?|text|content|logo) (?:hum|main) (?:denge|dunga|bhej(?:enge|unga)?)\\b"),
  R("deadline", `\\b(?:by|before|on|till|until|deadline(?: is)?:?)\\s+(?:\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}(?: \\d{4})?|${MONTH} \\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?|(?:next |this )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\\b`),
  R("deadline", `\\b\\d{1,2}(?:st|nd|rd|th)? ${MONTH}(?: \\d{4})?(?: tak| se pehle)?\\b`),
  R("deadline", `\\b(?:in|within) ${NUM} (?:days?|weeks?|months?)\\b`),
  R("deadline", `\\b${NUM} (?:din|hafte|mahine) (?:mein|me|main)\\b`),
  R("budget", "(?:₹|\\brs\\.?|\\binr|\\$|£|€)\\s?\\d[\\d,]*(?:\\.\\d+)?\\s?(?:k\\b|lakh\\b|thousand\\b)?"),
  R("budget", "\\bbudget(?: is| of|:)?\\s*(?:around |about |up to |under )?\\d[\\d,]*\\s?(?:k\\b|lakh\\b|thousand\\b|rupees\\b)?"),
  R("budget", "\\b\\d[\\d,]*\\s?(?:rupees|/-)"),
  R("revisions", `\\b(?:${NUM}|unlimited|no) (?:rounds? of )?(?:revisions?|changes|edits)(?: rounds?)?\\b`),
  R("payment", `\\b\\d{1,3}\\s?% (?:advance|upfront|deposit|on delivery|after delivery)\\b|\\bpayment (?:is )?(?:due )?(?:on|after|within|before|in) [^.,;\\n]{3,40}`),
  R("responsibilities", "\\b[A-Z][a-z]+ (?:will|is going to) (?:approve|review|send|sign off|handle|manage|coordinate)[^.,;\\n]{0,40}"),
  R("responsibilities", "\\b(?:my|our) (?:manager|boss|partner|team|client|founder|marketing (?:team|head)) (?:will )?(?:approves?|reviews?|decides?|send|sends)[^.,;\\n]{0,40}"),
  R("audience", "\\b(?:target(?:ing)? (?:audience )?(?:is |are )?|audience is |aimed at |meant for |for (?=(?:students|parents|families|young|small businesses|working|tourists|patients|women|men|kids|professionals)))[^.,;\\n]{3,60}"),
  R("goal", "\\b(?:so (?:that )?(?:people|customers|clients|users|visitors) can|the (?:goal|aim|objective) is(?: to)?|we want to (?:get|increase|sell|attract|grow|promote|launch|showcase)|(?:to|in order to) (?:get more|increase|sell|attract|generate|promote|launch|showcase))[^.;\\n]{3,80}"),
  R("done", "\\b(?:done when|finished when|complete when|sign[- ]?off|approval (?:from|by)|go live once)[^.;\\n]{0,60}"),
  R("technical", "\\b(?:wordpress|shopify|wix|next\\.?js|react|flutter|android|ios|hosting|domain name|domain)\\b|\\b(?:work|works|open|opens) (?:well )?on (?:mobiles?|phones?|tablets?)[^.,;\\n]{0,20}", ["builder"]),
  R("style", "\\b(?:like|similar to) (?:https?://)?[\\w-]+\\.(?:com|in|org|co)\\b|\\b(?:brand )?colou?rs? (?:are|should be|:)\\s*[^.;\\n]{3,40}|\\b(?:blue|green|red|black|white|yellow|pink|purple|orange) (?:and (?:blue|green|red|black|white|gold) )?(?:theme|colou?r scheme)\\b"),
  R("product", "\\b(?:for|about|promoting|review(?:ing)?) (?:our|my|a|the) (?:new )?(?!(?:client|website|reel|video|post|photo)\\b)[\\w -]{3,40}?(?=[.,;\\n]|$| by | before )", ["creator"]),
  R("message", "\\b(?:angle|message|theme|hook)(?: is| should be|:)\\s*[^.;\\n]{3,80}", ["creator"]),
  R("usage", "\\b(?:use it (?:on|in|for)|usage rights?|for (?:paid )?ads|whitelisting|boost(?:ing)? (?:it|the post))[^.;\\n]{0,50}", ["creator"]),
];

const NEGATION = /\b(?:no|not|don'?t (?:need|want)|do not (?:need|want)|without|skip|remove|drop|nahi chahiye)\s+(?:(?:a|an|the|any|need for)\s+)?$/i;

/** Split into clauses so "not sure" and questions stay with their own clause. */
const HEDGE = /\b(maybe|might|not sure|possibly|probably|if possible|or so|we'?ll see|tbd|to be decided|shayad|around|approx(?:imately)?|roughly)\b/i;

function clauseAround(text: string, start: number, end: number): string {
  const left = text.slice(0, start).search(/[^.!?;\n]*$/);
  const right = text.slice(end).search(/[.!?;\n]/);
  return text.slice(left, right === -1 ? text.length : end + right + 1);
}

export function readWithRules(text: string, view: View): Finding[] {
  const found: (Finding & { start: number; end: number })[] = [];
  const add = (field: string, status: Finding["status"], start: number, raw: string) => {
    const quote = raw.trim().replace(/[,:]$/, "");
    if (!quote) return;
    const end = start + quote.length;
    const overlaps = found.some((x) => x.field === field && start < x.end && end > x.start);
    if (!overlaps) found.push({ field, status, value: quote, quote, start, end });
  };

  for (const rule of RULES) {
    if (rule.views && !rule.views.includes(view)) continue;
    for (const m of text.matchAll(rule.re)) {
      let start = m.index!;
      let raw = m[0];
      const before = text.slice(Math.max(0, start - 30), start);
      const neg = before.match(NEGATION);
      if (neg) {
        raw = neg[0] + raw;
        start -= neg[0].length;
      }
      const clause = clauseAround(text, start, start + raw.length);
      const unsure = HEDGE.test(clause) || /\?\s*$/.test(clause);
      add(rule.field, unsure ? "unclear" : "confirmed", start, raw);
    }
  }

  for (const { re, field } of VAGUE) {
    for (const m of text.matchAll(re)) {
      // Creator briefs have no technical or pages field.
      const target = view === "creator" && (field === "technical" || field === "pages") ? "style" : view === "creator" && field === "features" ? "deliverable" : field;
      add(target, "unclear", m.index!, m[0]);
    }
  }

  return found.sort((a, b) => a.start - b.start).map(({ field, status, value, quote }) => ({ field, status, value, quote }));
}
