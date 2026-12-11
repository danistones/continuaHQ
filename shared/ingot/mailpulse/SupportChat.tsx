"use client";
// Support chat (mailpulse, Cards and panels) from Ingot UI (ingotui.com).
// Adapted so messages can be sent and a simulated reply arrives. Colors use Axon teal.
import { useState, type SVGProps } from "react";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const X = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 6l-12 12\" /><path d=\"M6 6l12 12\" /></g>");
const SendBulk = icon("<path d=\"M21 3L14.5 21A0.55 0.55 0 0 1 13.5 21L10 14 3 10.5A0.55 0.55 0 0 1 3 9.5L21 3\" fill=\"currentColor\" fill-opacity=\"0.4\"/><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 14L21 3\"/></g>");

export type ChatMessage = { id: string; from: "student" | "staff"; text: string };

export function SupportChat({
  title = "Program advising",
  initial = [
    { id: "1", from: "staff", text: "Hi Maya. Ask about application requirements or advising hours." },
    { id: "2", from: "student", text: "Does the nursing program require a science transcript?" },
  ],
  open: openProp = true,
}: {
  title?: string;
  initial?: ChatMessage[];
  open?: boolean;
}) {
  const [open, setOpen] = useState(openProp);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(initial);
  const [typing, setTyping] = useState(false);

  function send() {
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [...current, { id: String(Date.now()), from: "student", text }]);
    setDraft("");
    setTyping(true);
    window.setTimeout(() => {
      setMessages((current) => [...current, { id: String(Date.now() + 1), from: "staff", text: "Thanks. A counselor will review this with the program requirements on file." }]);
      setTyping(false);
    }, 600);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} style={{ fontFamily: "'Geist'", fontSize: "14px", color: "#0f766e", background: "#ffffff", border: "1px solid #e8e8e8", borderRadius: "10px", padding: "8px 12px", cursor: "pointer" }}>
        Open conversation
      </button>
    );
  }

  return (
    <div style={{ width: "360px", height: "528px", borderRadius: "14px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8, 0px 22px 44px -11px rgba(13, 13, 18, 0.16)", overflow: "hidden", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
      <div style={{ display: "flex", padding: "13px 15px", gap: "11px", alignItems: "center", boxShadow: "inset 0 -1px 0 0 #eeeeee" }}>
        <div style={{ width: "28px", height: "28px", borderRadius: "14px", background: "rgba(15, 118, 110, 0.14)", display: "flex", justifyContent: "center", alignItems: "center", fontFamily: "'Geist'", fontSize: "10px", fontWeight: 500, color: "#0f766e" }}>CA</div>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "15px", fontWeight: 500, color: "#15171c" }}>{title}</p>
          <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "11px", color: "#5c6570" }}>Simulated replies only</p>
        </div>
        <button type="button" aria-label="Close conversation" onClick={() => setOpen(false)} style={{ width: "26px", height: "26px", borderRadius: "6px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8", border: "none", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <X size={13} style={{ color: "#6c6c6c" }} />
        </button>
      </div>
      <div style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column", padding: "15px", gap: "9px" }}>
        {messages.length === 0 ? <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "13px", color: "#5c6570" }}>No messages yet. Send a question to start.</p> : null}
        {messages.map((message) => (
          <div key={message.id} style={{ display: "flex", justifyContent: message.from === "student" ? "flex-end" : "flex-start" }}>
            <p style={{ margin: 0, maxWidth: "260px", borderRadius: message.from === "student" ? "11px 4px 11px 11px" : "4px 11px 11px 11px", background: message.from === "student" ? "#03363d" : "#f5f5f5", color: message.from === "student" ? "#ffffff" : "#15171c", padding: "8px 11px", fontFamily: "'Geist'", fontSize: "13px", lineHeight: 1.45 }}>
              {message.text}
            </p>
          </div>
        ))}
        {typing ? <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "12px", color: "#5c6570" }}>Counselor is typing…</p> : null}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        style={{ display: "flex", padding: "12px", gap: "9px", alignItems: "center", boxShadow: "inset 0 1px 0 0 #eeeeee" }}
      >
        <input
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a reply…"
          style={{ flex: 1, height: "37px", borderRadius: "9px", border: "none", boxShadow: "inset 0 0 0 1px #e8e8e8", padding: "0 12px", fontFamily: "'Geist'", fontSize: "13px", color: "#15171c" }}
        />
        <button type="submit" aria-label="Send message" style={{ width: "32px", height: "32px", borderRadius: "16px", background: "rgba(15, 118, 110, 0.12)", border: "none", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <SendBulk size={15} style={{ color: "#0f766e" }} />
        </button>
      </form>
    </div>
  );
}
