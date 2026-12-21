import type { Step } from "./setup.ts";

export type StudentMessage = "welcome" | "reminder";

// Personal values, document names and school choices stay behind sign-in.
// All copy below is static and the account route resolves current progress.
const setup = {
  personal: [
    "Your personal information",
    "Add your legal name, contact details and addresses.",
  ],
  schools: [
    "Schools of interest",
    "Choose the schools you’re considering. Your list stays private.",
  ],
  pathways: ["Nursing pathways", "Select Generic ADN, LVN to RN, or both."],
  documents: [
    "Transcripts and test scores",
    "Upload a transcript from each school you attended and your TEAS report. You can add files later.",
  ],
  review: [
    "Review your profile",
    "Check your details and choose Finish setup. You can still edit your profile afterward.",
  ],
} as const;

const site = "https://continua.sh";
const destination = site + "/student";

export function renderStudentEmail(
  kind: StudentMessage,
  step: Step = "personal",
) {
  const welcome = kind === "welcome";
  const subject = welcome
    ? "Welcome to Continua"
    : "Continue setting up your Continua profile";
  const heading = welcome ? subject : "Pick up where you left off";
  const intro = welcome
    ? "Your student account is ready. Start with your personal information. You can add schools, pathways and files later."
    : "We saved your progress. When you’re ready, you can go straight back to your next step.";
  const cta = welcome ? "Set up my profile" : "Continue setup";
  const section = welcome ? "Your setup checklist" : "Your next step";
  const items = welcome
    ? [setup.personal, setup.schools, setup.pathways, setup.documents]
    : [setup[step]];
  const note = welcome
    ? "You can pause and come back anytime. Finishing setup doesn’t submit an application or share your files with a school."
    : "This is your only setup reminder. You can change your contact permission in your personal information.";
  const reason = welcome
    ? "You received this email because you created a Continua student account."
    : "You received this email because you agreed to be contacted about your student account.";
  const preview = welcome
    ? "Your checklist for schools, pathways and documents."
    : "Your progress is saved. Come back when you’re ready.";
  const text = [
    heading,
    intro,
    section,
    ...items.map(
      ([title, detail], i) =>
        (welcome ? i + 1 + ". " : "") + title + "\n" + detail,
    ),
    cta + "\n" + destination,
    note,
    reason,
  ].join("\n\n");
  const rows = items
    .map(
      ([title, detail], i) => `<tr>
    ${welcome ? `<td width="40" valign="top" style="padding:10px 0"><div style="width:26px;text-align:center;border-radius:50%;line-height:26px;font-size:13px;font-weight:700;color:#0765b9;background-color:#e7f4ff">${i + 1}</div></td>` : ""}
    <td valign="top" style="padding:10px 0;color:#182433;font-size:16px;line-height:23px"><strong>${title}</strong>
    <div style="margin-top:2px;color:#485869;font-size:15px;line-height:22px">${detail}</div></td>
  </tr>`,
    )
    .join("");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title>
<style>@media(max-width:520px){.page{padding:0!important}.content{padding:28px 22px 0!important}h1{font-size:28px!important;line-height:34px!important}}</style></head>
<body style="background:#f3f7fb;margin:0;padding:0;font-family:Arial,Helvetica,sans-serif;color:#142236">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${preview}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f3f7fb"><tr><td class="page" align="center" style="padding:28px 12px">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" style="max-width:600px;border:1px solid #dfe8f0;border-radius:18px;overflow:hidden">
<tr><td class="content" style="padding:36px 44px 0">
<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
<td><img src="${site}/email/continua.png" width="32" height="32" alt="" style="display:block"></td>
<td style="padding-left:7px;font-size:23px;font-weight:700;letter-spacing:-1px;color:#151e2c">Continua</td>
</tr></table>
<h1 style="margin:30px 0 10px;font-size:34px;line-height:40px;letter-spacing:-1.3px;color:#152131">${heading}</h1>
<p style="font-size:16px;line-height:25px;margin:0 0 22px;color:#405064">${intro}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #e1e9f2">
<tr><td colspan="${welcome ? 2 : 1}" style="padding:20px 0 4px;color:#0867af;font-size:12px;letter-spacing:1.2px;font-weight:700;text-transform:uppercase">${section}</td></tr>
${rows}</table>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:14px"><tr><td bgcolor="#0968bf" style="border-radius:9px;mso-padding-alt:14px 22px"><a href="${destination}" style="display:inline-block;padding:14px 22px;font-size:16px;line-height:20px;color:#ffffff;text-decoration:none;font-weight:600">${cta}</a></td></tr></table>
<p style="margin:18px 0 22px;font-size:14px;line-height:21px;color:#556579">${note}</p>
</td></tr><tr><td style="line-height:0"><img src="${site}/email/campus.jpg" alt="" width="600" style="border-radius:0 0 16px 16px;display:block;width:100%;max-width:600px;height:auto"></td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
<p style="max-width:460px;margin:18px 16px 24px;font-size:12px;line-height:18px;text-align:center;color:#59697c">${reason}</p>
</td></tr></table></body></html>`;
  return { subject, text, html };
}
