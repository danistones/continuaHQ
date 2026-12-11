"use client";
// Upload evidence (abotix, Charts) from Ingot UI (ingotui.com).
// Adapted for transcript upload states, local file selection, and Axon colors.
import { useRef, useState, type SVGProps } from "react";
import { Progress } from "../hue/Progress";
import { EmptyState } from "../empty-state";
import { Badge } from "../badge";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const CloudUpload = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 18a4.6 4.4 0 0 1 0 -9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1\" /><path d=\"M9 15l3 -3l3 3\" /><path d=\"M12 12l0 9\" /></g>");

export type UploadState = "empty" | "uploading" | "processing" | "skeleton" | "completed" | "failed" | "review";

const COPY: Record<UploadState, string> = {
  empty: "No transcript selected",
  uploading: "Uploading transcript",
  processing: "Reading transcript pages",
  skeleton: "Preparing the transcript view",
  completed: "Transcript received",
  failed: "Transcript could not be read",
  review: "Transcript needs staff review",
};

export function UploadEvidence({ state = "empty", fileName = "harbor-college-transcript.pdf" }: { state?: UploadState; fileName?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState(state === "empty" ? "" : fileName);
  const [phase, setPhase] = useState<UploadState>(state);

  function pick(name: string) {
    setChosen(name);
    setPhase("uploading");
    window.setTimeout(() => setPhase("processing"), 500);
    window.setTimeout(() => setPhase("completed"), 1200);
  }

  return (
    <div style={{ width: "100%", maxWidth: "580px", borderRadius: "16px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8, 0px 20px 44px -12px rgba(13, 13, 18, 0.12)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", padding: "20px 20px 16px", gap: "12px", alignItems: "flex-start" }}>
        <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "rgba(15, 118, 110, 0.12)", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <CloudUpload size={18} style={{ color: "#0f766e" }} />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "16px", fontWeight: 600, color: "#15171c" }}>Upload transcript</p>
          <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#5c6570" }}>PDF or image · synthetic demonstration</p>
        </div>
        <Badge tone={phase === "failed" ? "negative" : phase === "review" ? "warning" : phase === "completed" ? "positive" : "neutral"}>{COPY[phase]}</Badge>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "4px 20px 20px", gap: "16px" }}>
        <button
          type="button"
          onClick={() => input.current?.click()}
          style={{ borderRadius: "12px", background: "rgba(15, 118, 110, 0.04)", outline: "1px dashed #8fbfb8", outlineOffset: "-1px", display: "flex", flexDirection: "column", padding: "23px 21px", gap: "8px", alignItems: "center", border: "none", cursor: "pointer" }}
        >
          <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#15171c" }}>
            Drop files here or <span style={{ color: "#0f766e" }}>browse</span>
          </p>
          <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "12px", color: "#5c6570" }}>PDF, PNG, or JPG</p>
        </button>
        <input
          ref={input}
          type="file"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) pick(file.name);
          }}
        />
        {phase === "empty" && !chosen ? (
          <EmptyState icon="folder" title="No transcript yet" description="Choose a file to see selection and processing states." />
        ) : null}
        {phase === "skeleton" ? (
          <div aria-busy="true" aria-label="Preparing the transcript view">
            <Progress value={18} label="Preparing the transcript view" />
          </div>
        ) : null}
        {phase === "uploading" ? <Progress value={42} label={`Uploading ${chosen || fileName}`} /> : null}
        {phase === "processing" ? <Progress value={71} label={`Reading ${chosen || fileName}`} /> : null}
        {chosen && phase !== "empty" ? (
          <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#15171c" }}>{chosen}</p>
        ) : null}
        {phase === "failed" ? <p role="alert" style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#c4282e" }}>The file could not be read. Choose the transcript again.</p> : null}
        {phase === "review" ? <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#384152" }}>Course titles are unclear. A staff member should review this file.</p> : null}
        {phase === "completed" ? <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#0a7854" }}>The transcript is ready for review.</p> : null}
      </div>
    </div>
  );
}
