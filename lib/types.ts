import { z } from "zod";
import type { View } from "./fields";

export const FindingSchema = z.object({
  field: z.string(),
  status: z.enum(["confirmed", "unclear"]),
  value: z.string(),
  quote: z.string(),
});
export type Finding = z.infer<typeof FindingSchema>;

export const ModelOutputSchema = z.object({ findings: z.array(FindingSchema).max(60) });

export interface Evidence {
  value: string;
  quote: string;
  message: number;
}

export type Status = "confirmed" | "unclear" | "missing";

export interface Item {
  status: Status;
  evidence: Evidence[];
  /** Text the user typed. Shown as "Added by you" and wins over evidence. */
  own?: string;
  ticked: boolean;
  /** A later message disagrees with what was said before. */
  conflict?: { before: Evidence; after: Evidence };
}

export interface Message {
  kind: "request" | "reply";
  text: string;
  at: number;
}

export interface Project {
  id: string;
  name: string;
  view: View;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  items: Record<string, Item>;
}

export interface AnalyzeResponse {
  findings: Finding[];
  engine: "model" | "rules";
  notice?: string;
}

export const MAX_INPUT = 5000;
