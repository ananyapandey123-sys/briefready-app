import type { View } from "./fields";
import { hasModel, readWithModel } from "./llm";
import { readWithRules } from "./rules";
import type { AnalyzeResponse } from "./types";
import { verify } from "./verify";

export async function analyze(text: string, view: View): Promise<AnalyzeResponse> {
  const rules = verify(text, readWithRules(text, view), view).findings;
  if (!hasModel()) {
    return { findings: rules, engine: "rules", notice: "No AI model is connected, so a rule-based reader was used. It misses unusual wording. Check the Missing fields yourself." };
  }
  try {
    const model = verify(text, await readWithModel(text, view), view).findings;
    // Keep the rules' vague-word flags for fields the model said nothing about.
    const covered = new Set(model.map((f) => f.field));
    return { findings: [...model, ...rules.filter((f) => f.status === "unclear" && !covered.has(f.field))], engine: "model" };
  } catch (e) {
    console.error("model failed:", e instanceof Error ? e.message : e);
    return { findings: rules, engine: "rules", notice: "The AI model did not answer, so a rule-based reader was used. Check the Missing fields yourself." };
  }
}
