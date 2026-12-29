"use client";
import { useState } from "react";
import { briefText, questionFor, questionsText, openFields } from "@/lib/brief";
import { FIELDS } from "@/lib/fields";
import { redact } from "@/lib/redact";
import { encodeProject } from "@/lib/share";
import { MAX_INPUT, type Item, type Project } from "@/lib/types";
import { ItemRow } from "./ItemRow";
import { Original } from "./Original";

interface Props {
  project: Project;
  notice: string;
  busy: boolean;
  onItem: (fieldId: string, item: Item) => void;
  onName: (name: string) => void;
  onReply: (text: string) => Promise<boolean>;
}

export function Workspace({ project, notice, busy, onItem, onName, onReply }: Props) {
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState("");
  const [fallback, setFallback] = useState("");
  const fields = FIELDS[project.view];
  const open = openFields(project);
  const unticked = fields.filter((f) => { const i = project.items[f.id]; return i?.status === "confirmed" && !i.ticked && i.own === undefined && !i.conflict; });

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setFallback("");
      setStatus(`${what} copied.`);
    } catch {
      setFallback(text);
      setStatus("Your browser blocked copying. Select the text below and copy it.");
    }
  };

  const shareLink = async () => {
    const url = `${location.origin}${location.pathname}#p=${await encodeProject(project)}`;
    await copy(url, url.length > 8000 ? "Link (very long, some apps may cut it)" : "Link");
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-md flex-1 font-semibold" aria-label="Project name" value={project.name} maxLength={120} onChange={(e) => onName(e.target.value)} />
        <button className="btn-small" onClick={shareLink}>Copy link for another device</button>
      </div>
      <p className="hint mt-1">Anyone who has the link can read this project.</p>
      {notice && <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">{notice}</p>}
      <p role="status" className="mt-2 min-h-5 text-sm font-medium text-teal-800">{status}</p>
      {fallback && <textarea className="input w-full" rows={6} readOnly value={fallback} onFocus={(e) => e.target.select()} aria-label="Text to copy" />}

      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Original project={project} />

        <div className="space-y-4">
          <section aria-labelledby="review" className="card">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="review" className="h2">Review</h2>
              {unticked.length > 0 && (
                <button className="link ml-auto" onClick={() => unticked.forEach((f) => onItem(f.id, { ...project.items[f.id], ticked: true }))}>
                  I checked all {unticked.length} quotes: tick them
                </button>
              )}
            </div>
            <ul className="divide-y divide-slate-200">
              {fields.map((f) => <ItemRow key={f.id} field={f} item={project.items[f.id] ?? { status: "missing", evidence: [], ticked: false }} onChange={(item) => onItem(f.id, item)} />)}
            </ul>
          </section>

          <section aria-labelledby="ask" className="card">
            <h2 id="ask" className="h2">Questions for the client</h2>
            {open.length === 0 ? <p className="mt-2">Nothing open. Send the brief to confirm.</p> : (
              <ol className="mt-2 list-decimal space-y-2 pl-5">
                {open.map((f, i) => (
                  <li key={f.id}>
                    {f.must && i < 5 && <span className="badge b-conflict mr-2">Before you quote</span>}
                    {questionFor(f, project.items[f.id])}
                    <span className="hint block">Protects against: {f.risk.toLowerCase()}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn" onClick={() => copy(questionsText(project), "Questions")}>Copy questions</button>
              <a className="btn-small" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(questionsText(project))}`}>Send on WhatsApp</a>
            </div>
          </section>

          <section aria-labelledby="reply" className="card">
            <h2 id="reply" className="h2">Client replied?</h2>
            <form onSubmit={async (e) => { e.preventDefault(); if (await onReply(reply)) { setReply(""); setStatus("Brief updated."); } }}>
              <textarea className="input mt-2 w-full" rows={4} maxLength={MAX_INPUT} value={reply} onChange={(e) => setReply(e.target.value)} aria-label="Client reply" placeholder="Paste the reply here. Nothing needs retyping." />
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn" disabled={busy || reply.trim().length < 3}>{busy ? "Reading…" : "Update brief"}</button>
                <button type="button" className="btn-small" onClick={() => setReply(redact(reply))}>Hide emails and phones</button>
              </div>
            </form>
          </section>

          <section aria-labelledby="brief" className="card">
            <h2 id="brief" className="h2">Brief and checklist</h2>
            <p className="hint">Only ticked or typed items appear as fact.</p>
            <pre className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-100 p-3 text-sm" data-testid="brief">{briefText(project)}</pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn" onClick={() => copy(briefText(project), "Brief")}>Copy brief</button>
              <a className="btn-small" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(briefText(project))}`}>Send on WhatsApp</a>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
