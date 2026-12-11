"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ApplicationsWorkspace } from "@/components/applications/applications-workspace";
import type { WorkspaceState, WorkspaceView } from "@/components/applications/contract";
import { Icon } from "@ingot/icons";

function downloadBlob(filename: string, mimeType: string, bytes: BlobPart) {
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ApplicationsScreen() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | undefined>();
  const [flash, setFlash] = useState<WorkspaceState | null>(null);
  const workspace = useQuery(
    api.applications.workspace,
    selectedId ? { applicationId: selectedId as Id<"applications"> } : {},
  );
  const prepare = useMutation(api.applications.prepare);
  const start = useMutation(api.applications.startApplication);
  const setTrack = useMutation(api.applications.setTrack);
  const saveField = useMutation(api.applications.saveField);
  const attest = useMutation(api.applications.attest);
  const attach = useMutation(api.applications.attachDocument);
  const submit = useMutation(api.applications.submit);
  const assistant = useMutation(api.applications.requestAssistant);
  const watcher = useMutation(api.applications.refreshWatcher);
  const download = useMutation(api.applications.downloadPack);
  const exampleCorrection = useMutation(api.applications.requestExampleCorrection);
  const respond = useMutation(api.applications.respondToCorrection);
  const markRead = useMutation(api.applications.markNoticeRead);

  useEffect(() => {
    void prepare({}).catch(() => undefined);
  }, [prepare]);

  if (workspace === undefined) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <ApplicationsWorkspace state="loading" />
      </main>
    );
  }
  if (workspace.status === "permission-denied" || workspace.status === "unauthenticated") {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <ApplicationsWorkspace
          state="permission-denied"
          message={
            workspace.status === "unauthenticated"
              ? "Sign in to open your applications."
              : "A student can open only their own applications."
          }
        />
      </main>
    );
  }
  if (workspace.status === "incomplete") {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <ApplicationsWorkspace
          state="incomplete"
          message="Finish account setup, then open applications again."
          actions={{ onPrepare: () => void prepare({}) }}
        />
      </main>
    );
  }

  const view = workspace as WorkspaceView & { status: "ready" };
  const selected = view.selected;
  const state: WorkspaceState =
    flash ??
    (selected?.frozen
      ? "frozen"
      : selected && selected.completeness.blocking.length > 0
        ? "incomplete"
        : selected && selected.completeness.totalCount === 0
          ? "ready"
          : "ready");

  const applicationId = selected?.id as Id<"applications"> | undefined;

  async function run(action: () => Promise<{ ok?: boolean; message?: string; status?: string } | unknown>) {
    setMessage(undefined);
    setFlash(null);
    try {
      const result = (await action()) as { ok?: boolean; message?: string; status?: string } | undefined;
      if (result && result.ok === false) {
        setMessage(result.message ?? "The change could not be saved.");
        setFlash(result.status === "permission-denied" ? "permission-denied" : result.status === "incomplete" ? "incomplete" : "error");
        return;
      }
      setFlash("success");
    } catch {
      setMessage("The change could not be saved.");
      setFlash("error");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col px-4 py-8">
      <a href="/account" className="mb-6 flex items-center gap-2 text-fu-ink">
        <Icon name="layers" size={20} />
        <span className="text-base font-medium tracking-tight">Continua applications</span>
      </a>
      <h1 className="text-2xl font-medium tracking-tight text-fu-ink">Applications</h1>
      <p className="mt-2 text-sm leading-6 text-fu-body">
        Synthetic nursing applications for this account. External notifications stay off.
      </p>
      <div className="mt-6">
        <ApplicationsWorkspace
          key={selected?.id ?? "none"}
          state={state}
          view={view}
          message={message}
          actions={{
            onPrepare: () => void prepare({}),
            onStart: (programKey, trackKey) =>
              void run(async () => {
                const result = await start({ programKey, trackKey });
                if (result.ok && "applicationId" in result) setSelectedId(result.applicationId);
                return result;
              }),
            onSelect: (id) => {
              setSelectedId(id);
              setFlash(null);
            },
            onTrack: (trackKey) => {
              if (applicationId) void run(() => setTrack({ applicationId, trackKey }));
            },
            onSaveField: (collegeStudentId) => {
              if (applicationId) void run(() => saveField({ applicationId, collegeStudentId }));
            },
            onAttest: (attested) => {
              if (applicationId) void run(() => attest({ applicationId, attested }));
            },
            onUpload: (kind, file) => {
              if (!applicationId) return;
              void run(async () => {
                const content = await file.text().catch(() => "");
                const encoded = content || `${file.name}:${file.size}:${file.type}`;
                return attach({
                  applicationId,
                  kind,
                  originalName: file.name,
                  mimeType: file.type || "application/octet-stream",
                  size: file.size,
                  content: encoded.slice(0, 200000),
                });
              });
            },
            onSubmit: () => {
              if (applicationId) void run(() => submit({ applicationId }));
            },
            onAssistant: () => {
              if (applicationId) void run(() => assistant({ applicationId }));
            },
            onWatcher: () => {
              if (applicationId) void run(() => watcher({ applicationId }));
            },
            onDownload: () => {
              if (!applicationId) return;
              void run(async () => {
                const result = await download({ applicationId });
                if (!result.ok) return result;
                if (result.bundleKind === "zip" && result.base64) {
                  const binary = atob(result.base64);
                  const bytes = new Uint8Array(binary.length);
                  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
                  downloadBlob(result.filename, result.mimeType, bytes);
                } else {
                  for (const file of result.files) {
                    downloadBlob(file.name, "text/plain", file.content);
                  }
                }
                return result;
              });
            },
            onExampleCorrection: () => {
              if (applicationId) void run(() => exampleCorrection({ applicationId }));
            },
            onRespondCorrection: (note) => {
              if (applicationId) void run(() => respond({ applicationId, note }));
            },
            onMarkNotice: (noticeId) => {
              void run(() => markRead({ noticeId: noticeId as Id<"studentNotices"> }));
            },
          }}
        />
      </div>
    </main>
  );
}
