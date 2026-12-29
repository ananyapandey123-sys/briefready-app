import { z } from "zod";
import { analyze } from "@/lib/analyze";
import { MAX_INPUT } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ text: z.string().trim().min(3).max(MAX_INPUT), view: z.enum(["builder", "creator"]) });

// Per server instance. Good enough to stop accidental loops; not a hard quota.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (limited(ip)) return Response.json({ error: "Too many requests. Wait a minute and try again." }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: `Paste between 3 and ${MAX_INPUT} characters.` }, { status: 400 });
  return Response.json(await analyze(body.data.text, body.data.view));
}
