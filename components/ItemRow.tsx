"use client";
import { useState } from "react";
import { resolveConflict, valueOf } from "@/lib/brief";
import type { Field } from "@/lib/fields";
import type { Item } from "@/lib/types";

export function ItemRow({ field, item, onChange }: { field: Field; item: Item; onChange: (item: Item) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const added = item.own !== undefined;
  const badge = item.conflict ? ["Conflict", "b-conflict"] : added ? ["Added by you", "b-added"] : item.status === "confirmed" ? ["Confirmed", "b-confirmed"] : item.status === "unclear" ? ["Unclear", "b-unclear"] : ["Missing", "b-missing"];
  const value = valueOf(item);

  const save = () => {
    const own = draft.trim();
    onChange({ ...item, own: own || undefined, conflict: own ? undefined : item.conflict });
    setEditing(false);
  };

  return (
    <li className="py-3" data-field={field.id}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`badge ${badge[1]}`}>{badge[0]}</span>
        <h3 className="font-semibold">{field.label}</h3>
        <button className="link ml-auto" onClick={() => { setDraft(value); setEditing(!editing); }} aria-label={`Edit ${field.label}`}>
          {editing ? "Cancel" : value ? "Edit" : "Add"}
        </button>
      </div>

      {editing ? (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <input autoFocus className="input flex-1" value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} aria-label={`${field.label} value`} placeholder="Leave empty to undo your edit" />
          <button className="btn-small">Save</button>
        </form>
      ) : (
        <p className={value ? "mt-1" : "mt-1 text-slate-600"}>{value || "To be confirmed"}</p>
      )}

      {item.evidence.length > 0 && (
        <p className="hint mt-1">
          From: {item.evidence.map((e, i) => <q key={i} className="mr-2">{e.quote}</q>)}
        </p>
      )}

      {item.conflict && (
        <div className="mt-2 rounded-lg border border-red-300 bg-red-50 p-3">
          <p className="text-sm">The messages disagree. Which is right?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="btn-small" onClick={() => onChange(resolveConflict(item, "before"))}>Earlier: {item.conflict.before.value}</button>
            <button className="btn-small" onClick={() => onChange(resolveConflict(item, "after"))}>Later: {item.conflict.after.value}</button>
          </div>
        </div>
      )}

      {item.status === "confirmed" && !added && !item.conflict && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={item.ticked} onChange={(e) => onChange({ ...item, ticked: e.target.checked })} />
          I checked the quote. Put this in the brief.
        </label>
      )}
    </li>
  );
}
