// Operator-only smoke test. This action has no public entry point, never reads
// student records, and cannot make a real signup send an email.
import { v } from "convex/values";
import { env, internalAction } from "./_generated/server.js";
import { messageKinds, renderStudentEmail } from "./emailTemplates.ts";

const development = "https://abundant-crocodile-963.convex.cloud";
const devIssuer = "https://known-platypus-9562.clerk.accounts.dev";

export const testSequence = internalAction({
  args: {
    logo: v.string(),
    campus: v.string(),
    // Omit the run ID to check settings without sending anything.
    sendRun: v.optional(v.string()),
  },
  handler: async (_, { logo, campus, sendRun }) => {
    if (
      env.CONVEX_CLOUD_URL !== development ||
      env.CLERK_JWT_ISSUER_DOMAIN !== devIssuer ||
      env.STUDENT_EMAIL_MODE !== "preview"
    )
      throw new Error(
        "Only available on Continua development in preview mode.",
      );
    if (
      !logo.startsWith("iVBORw0KGgo") ||
      !campus.startsWith("/9j/") ||
      logo.length + campus.length > 128000 ||
      ![logo, campus].every((image) => /^[A-Za-z0-9+/]+={0,2}$/.test(image))
    )
      throw new Error("Use the approved PNG and JPEG from public/email.");

    const key = env.RESEND_API_KEY?.trim();
    const to = env.STUDENT_EMAIL_TEST_TO?.trim();
    const hasKey = !!key?.startsWith("re_");
    const hasRecipient =
      !!to && /^[a-z\d._%+-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(to);
    if (sendRun === undefined)
      return { mode: "preview", hasKey, hasRecipient, sent: 0 };
    if (!/^[a-z0-9-]{1,48}$/.test(sendRun))
      throw new Error("Choose a short lowercase batch name.");
    if (!hasKey || !hasRecipient)
      throw new Error(
        "Set RESEND_API_KEY and STUDENT_EMAIL_TEST_TO on Convex development.",
      );
    const accepted: string[] = [];
    for (const kind of messageKinds) {
      const message = renderStudentEmail(kind, "documents");
      const local = (s: string) =>
        s.replaceAll(
          "https://continua.sh/student",
          "http://localhost:3000/student",
        );
      const html = local(message.html)
        .replace("https://continua.sh/email/continua.png", "cid:continua-mark")
        .replace("https://continua.sh/email/campus.jpg", "cid:continua-campus");
      // Keep previews distinct even in clients that ignore bracketed prefixes.
      const body = {
        from: "Continua Preview <preview@mail.continua.sh>",
        to: [to],
        subject: "Preview only — " + message.subject,
        html,
        text: local(message.text),
        attachments: [
          {
            filename: "continua.png",
            content: logo,
            content_id: "continua-mark",
          },
          {
            filename: "campus.jpg",
            content: campus,
            content_id: "continua-campus",
          },
        ],
      };
      // Repeat the same run ID after a partial failure, with one stable key
      // per template. Never print API credentials, addresses or response bodies.
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          redirect: "error",
          headers: {
            Authorization: "Bearer " + key,
            "Content-Type": "application/json",
            "Idempotency-Key": "continua-verified-samples/" + sendRun + "/" + kind,
          },
          body: JSON.stringify(body),
        });
        if (!response.ok)
          return { accepted, stoppedAt: kind, status: response.status };
      } catch {
        return { accepted, stoppedAt: kind, status: "unknown" };
      }
      accepted.push(kind);
    }
    return { accepted };
  },
});
