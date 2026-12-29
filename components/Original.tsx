import type { Project } from "@/lib/types";

/** The client's words, untouched, with quoted phrases marked. */
export function Original({ project }: { project: Project }) {
  return (
    <section aria-labelledby="orig" className="card lg:sticky lg:top-4 lg:self-start lg:max-h-[90vh] lg:overflow-auto">
      <h2 id="orig" className="h2">Original messages</h2>
      {project.messages.map((m, i) => (
        <div key={i} className="mt-3">
          <p className="label">{m.kind === "request" ? "Request" : `Reply ${i}`}</p>
          <p className="mt-1 whitespace-pre-wrap break-words leading-7">{marked(project, i)}</p>
        </div>
      ))}
      <p className="hint mt-4">
        <mark className="m-confirmed">solid underline</mark> confirmed · <mark className="m-unclear">dashed underline</mark> unclear
      </p>
    </section>
  );
}

function marked(project: Project, index: number) {
  const text = project.messages[index].text;
  const spans = Object.values(project.items)
    .flatMap((item) => item.evidence.filter((e) => e.message === index).map((e) => ({ start: text.indexOf(e.quote), end: text.indexOf(e.quote) + e.quote.length, unclear: item.status !== "confirmed" })))
    .filter((s) => s.start >= 0)
    .sort((a, b) => a.start - b.start);
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start < at) continue;
    out.push(text.slice(at, s.start));
    out.push(<mark key={s.start} className={s.unclear ? "m-unclear" : "m-confirmed"}>{text.slice(s.start, s.end)}</mark>);
    at = s.end;
  }
  out.push(text.slice(at));
  return out;
}
