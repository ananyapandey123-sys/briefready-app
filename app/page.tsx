"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Workspace } from "@/components/Workspace";
import { mergeFindings } from "@/lib/brief";
import type { View } from "@/lib/fields";
import { redact } from "@/lib/redact";
import { decodeProject } from "@/lib/share";
import { loadProjects, saveProjects } from "@/lib/store";
import { MAX_INPUT, type AnalyzeResponse, type Item, type Project } from "@/lib/types";

const EXAMPLES: Record<View, string> = {
  builder: "Build a modern website quickly.",
  creator: "Hi! Need 2 reels for our new face serum, natural vibe. Post by 15 January. Budget ₹8,000.",
};

async function analyzeText(text: string, view: View): Promise<AnalyzeResponse> {
  const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, view }) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.findings) throw new Error(data?.error ?? "The server did not answer.");
  return data;
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("builder");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const imported = useRef(false);

  // Load saved projects, then take in a shared link if the address has one.
  const openLink = useCallback(async () => {
    const match = location.hash.match(/^#p=(.+)$/);
    if (!match) return;
    history.replaceState(null, "", location.pathname);
    try {
      const shared = await decodeProject(match[1]);
      setProjects((list) => {
        const mine = list.find((p) => p.id === shared.id);
        // Never overwrite a newer local copy with an older link.
        if (mine && mine.updatedAt >= shared.updatedAt) return list;
        return [shared, ...list.filter((p) => p.id !== shared.id)];
      });
      setCurrent(shared.id);
    } catch {
      setError("That link is incomplete or damaged. Ask for it again.");
    }
  }, []);

  useEffect(() => {
    if (!imported.current) {
      imported.current = true;
      setProjects(loadProjects());
      setReady(true);
      openLink();
    }
    window.addEventListener("hashchange", openLink);
    return () => window.removeEventListener("hashchange", openLink);
  }, [openLink]);

  useEffect(() => {
    if (ready && !saveProjects(projects)) setNotice("This browser is not saving projects. Copy your brief before closing the page.");
  }, [projects, ready]);

  const project = projects.find((p) => p.id === current);
  const update = (id: string, change: (p: Project) => Project) =>
    setProjects((list) => list.map((p) => (p.id === id ? { ...change(p), updatedAt: Date.now() } : p)));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const request = text.trim();
    setBusy(true);
    setError("");
    try {
      const result = await analyzeText(request, view);
      const id = newId();
      const now = Date.now();
      setProjects((list) => [{ id, name: request.slice(0, 40), view, createdAt: now, updatedAt: now, messages: [{ kind: "request", text: request, at: now }], items: mergeFindings(view, {}, result.findings, 0) }, ...list]);
      setNotice(result.notice ?? "");
      setCurrent(id);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function addReply(p: Project, reply: string) {
    setBusy(true);
    try {
      if (p.messages.length >= 50) throw new Error("This project has 50 messages. Start a new one.");
      const clean = reply.trim();
      const result = await analyzeText(clean, p.view);
      update(p.id, (old) => ({
        ...old,
        messages: [...old.messages, { kind: "reply", text: clean, at: Date.now() }],
        items: mergeFindings(old.view, old.items, result.findings, old.messages.length),
      }));
      setNotice(result.notice ?? "");
      return true;
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl p-4">
      <header className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-2xl font-bold text-teal-900">BriefReady</h1>
        <p className="text-slate-700">What is said, what is unclear, what is missing.</p>
      </header>

      {projects.length > 0 && (
        <nav aria-label="Projects" className="mb-4 flex flex-wrap items-center gap-2">
          <button className={`tab ${!project ? "tab-on" : ""}`} onClick={() => { setCurrent(null); setNotice(""); }}>+ New request</button>
          {projects.map((p) => (
            <span key={p.id} className="flex">
              <button className={`tab rounded-r-none ${p.id === current ? "tab-on" : ""}`} aria-current={p.id === current} onClick={() => { setCurrent(p.id); setNotice(""); }}>
                {(p.name || "Untitled").slice(0, 28)}
              </button>
              <button className="tab rounded-l-none border-l-0" aria-label={`Delete ${p.name}`} onClick={() => { if (confirm(`Delete "${p.name}"?`)) { setProjects((l) => l.filter((x) => x.id !== p.id)); if (current === p.id) setCurrent(null); } }}>×</button>
            </span>
          ))}
        </nav>
      )}

      {error && <p role="alert" className="mb-3 rounded-lg border border-red-300 bg-red-50 p-3">{error}</p>}

      {project ? (
        <Workspace
          key={project.id}
          project={project}
          notice={notice}
          busy={busy}
          onName={(name) => update(project.id, (p) => ({ ...p, name }))}
          onItem={(fieldId: string, item: Item) => update(project.id, (p) => ({ ...p, items: { ...p.items, [fieldId]: item } }))}
          onReply={(reply) => addReply(project, reply)}
        />
      ) : (
        <form onSubmit={create} className="card mx-auto max-w-3xl">
          <fieldset>
            <legend className="h2">Who is this for?</legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {([["builder", "Website or app builder"], ["creator", "Content creator"]] as const).map(([id, label]) => (
                <label key={id} className="flex items-center gap-2"><input type="radio" name="view" checked={view === id} onChange={() => setView(id)} />{label}</label>
              ))}
            </div>
          </fieldset>
          <label htmlFor="request" className="h2 mt-4 block">Paste one project request</label>
          <textarea id="request" className="input mt-2 w-full" rows={7} maxLength={MAX_INPUT} value={text} onChange={(e) => setText(e.target.value)} placeholder="Copy the client's message from WhatsApp, email or chat." />
          <p className="hint">{text.length} / {MAX_INPUT}. Remove names and private details first: the text may be sent to an AI provider.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn" disabled={busy || text.trim().length < 3}>{busy ? "Reading…" : "Make the brief"}</button>
            <button type="button" className="btn-small" onClick={() => setText(EXAMPLES[view])}>Try an example</button>
            <button type="button" className="btn-small" onClick={() => setText(redact(text))}>Hide emails and phones</button>
          </div>
        </form>
      )}

      <footer className="hint mt-8 border-t border-slate-200 pt-3">
        No login. Projects are saved only in this browser. Requests are sent to our server to be read, and to an AI provider when one is connected. We do not store them. Always check each quote before you rely on it.
      </footer>
    </main>
  );
}
