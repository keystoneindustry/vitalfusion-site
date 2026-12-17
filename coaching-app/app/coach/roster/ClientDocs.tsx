"use client";

import { useEffect, useState, useTransition } from "react";
import { clientDocsAction, type DocsResult } from "./actions";

const KIND: [RegExp, string][] = [[/pdf/, "PDF"], [/document/, "Doc"], [/spreadsheet/, "Sheet"], [/presentation/, "Slides"], [/image/, "Image"], [/video/, "Video"]];
const when = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso)) : "");

/** A client's documents, read from their Google Drive folder the first time their row is opened. */
export default function ClientDocs({ id, manual, open }: { id: string; manual: boolean; open: boolean }) {
  const [res, setRes] = useState<DocsResult | null>(null);
  const [pending, start] = useTransition();
  const load = (create = false) => start(async () => setRes(await clientDocsAction(id, manual, create)));

  useEffect(() => {
    if (open && !res && !pending) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <h3>Documents</h3>
      {!res && <p className="small muted" style={{ margin: "0 0 14px" }}>{pending ? "Looking in their Drive folder…" : ""}</p>}
      {res && !res.ok && (
        <p className="small muted" style={{ margin: "0 0 14px" }}>
          {res.error}{" "}
          {res.noFolder && (
            <button type="button" className="btn-link" disabled={pending} onClick={() => load(true)}>
              {pending ? "Linking…" : "Find or make their folder"}
            </button>
          )}
        </p>
      )}
      {res?.ok && (
        <>
          {res.files.length === 0 ? (
            <p className="small muted" style={{ margin: "0 0 8px" }}>Their folder is empty.</p>
          ) : (
            <ul className="c-docs">
              {res.files.map((f) => (
                <li key={f.url}>
                  <a href={f.url} target="_blank" rel="noopener noreferrer">
                    {f.name}
                  </a>
                  <small>
                    {KIND.find(([re]) => re.test(f.type))?.[1] ?? "File"} · {when(f.updated)}
                  </small>
                </li>
              ))}
            </ul>
          )}
          <p className="c-lead-actions" style={{ margin: "0 0 14px" }}>
            {res.folderUrl && (
              <a className="btn-link" href={res.folderUrl} target="_blank" rel="noopener noreferrer">
                Open folder in Drive
              </a>
            )}
            <button type="button" className="btn-link muted" disabled={pending} onClick={() => load()}>
              {pending ? "Refreshing…" : "Refresh"}
            </button>
          </p>
        </>
      )}
    </>
  );
}
