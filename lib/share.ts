import { z } from "zod";
import type { Project } from "./types";

// The whole project travels inside the link, after the "#". Browsers do not
// send that part to the server, and there is no database.

const Ev = z.object({ value: z.string(), quote: z.string(), message: z.number() });
export const ProjectSchema = z.object({
  id: z.string().max(60),
  name: z.string().max(120),
  view: z.enum(["builder", "creator"]),
  createdAt: z.number(),
  updatedAt: z.number(),
  messages: z.array(z.object({ kind: z.enum(["request", "reply"]), text: z.string().max(6000), at: z.number() })).min(1).max(50),
  items: z.record(
    z.string(),
    z.object({
      status: z.enum(["confirmed", "unclear", "missing"]),
      evidence: z.array(Ev),
      own: z.string().max(1000).optional(),
      ticked: z.boolean(),
      conflict: z.object({ before: Ev, after: Ev }).optional(),
    }),
  ),
});

const pipe = async (data: Uint8Array, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());

export async function encodeProject(p: Project): Promise<string> {
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(p)), new CompressionStream("deflate-raw"));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function decodeProject(s: string): Promise<Project> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = await pipe(Uint8Array.from(bin, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw"));
  if (bytes.length > 500_000) throw new Error("link too large");
  return ProjectSchema.parse(JSON.parse(new TextDecoder().decode(bytes))) as Project;
}
