"use client";

import { useEffect, useRef, useState } from "react";
import { AuthButton, AuthField } from "@/components/auth/fields";
import { SessionStatus } from "./session-status";
import type { SessionViewState } from "./session-state";

export function CheckInForm({
  state,
  message,
  defaultCode,
  onSubmit,
}: {
  state: SessionViewState;
  message?: string;
  defaultCode?: string;
  onSubmit?: (input: { code: string; claimToken: string }) => Promise<void> | void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanNote, setScanNote] = useState("Enter the check-in code from the QR display if the camera is unavailable.");
  const [code, setCode] = useState(defaultCode ?? "");

  useEffect(() => {
    const detectorHost = globalThis as typeof globalThis & {
      BarcodeDetector?: new (options: { formats: string[] }) => {
        detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
      };
    };
    if (!detectorHost.BarcodeDetector || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | undefined;
    let timer = 0;
    let cancelled = false;
    const Detector = detectorHost.BarcodeDetector;
    void navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((next) => {
        if (cancelled) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = next;
        if (videoRef.current) {
          videoRef.current.srcObject = next;
          void videoRef.current.play();
        }
        const detector = new Detector({ formats: ["qr_code"] });
        timer = window.setInterval(() => {
          if (!videoRef.current) return;
          void detector.detect(videoRef.current).then((codes) => {
            const value = codes[0]?.rawValue;
            if (value) {
              setCode(value);
              setScanNote("QR code read. Review the code, then mark attendance.");
            }
          });
        }, 700);
      })
      .catch(() => {
        setScanNote("Camera scan is unavailable. Enter the check-in code from the QR display.");
      });
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (state === "loading" || state === "permission-denied") {
    return <SessionStatus state={state} message={message} />;
  }

  return (
    <div className="session-motion grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        {state !== "ready" ? <SessionStatus state={state} message={message} /> : null}
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            void onSubmit?.({
              code: String(data.get("code") ?? ""),
              claimToken: String(data.get("claimToken") ?? ""),
            });
          }}
        >
          <AuthField
            id="check-in-code"
            name="code"
            label="Check-in code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoComplete="one-time-code"
            required
          />
          <AuthField
            id="check-in-claim"
            name="claimToken"
            label="Claim token, if you registered as a guest"
            autoComplete="one-time-code"
          />
          <AuthButton>Mark attendance</AuthButton>
        </form>
        <p className="text-sm leading-6 text-fu-body">{scanNote}</p>
      </div>
      <div className="rounded-fu-lg border border-fu-line bg-fu-page p-3">
        <video ref={videoRef} className="aspect-video w-full rounded-fu-md bg-fu-surface" muted playsInline aria-label="Camera preview for QR check-in" />
      </div>
    </div>
  );
}
