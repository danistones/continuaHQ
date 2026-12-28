import { steps, type Step } from "./setup.ts";

export const messageKinds = ["welcome", "checklist", "reminder"] as const;
export type StudentMessage = (typeof messageKinds)[number];

// Keep personal values, file names and specific choices behind sign-in.
const setup = {
  "personal-information": {
    title: "Add your personal information",
    task: "Enter your legal name, contact details and addresses.",
    benefit: "You can update them in one place without starting over.",
    cta: "Add my details",
  },
  colleges: {
    title: "Choose colleges",
    task: "Save any nursing schools you’re considering.",
    benefit:
      "You can revisit your shortlist anytime. Selected colleges see your name and progress.",
    cta: "Choose my schools",
  },
  pathways: {
    title: "Choose a nursing pathway",
    task: "Choose available pathways at each college, such as Generic ADN or LVN to RN.",
    benefit:
      "You’ll see the routes you’re considering alongside your saved schools.",
    cta: "Choose my pathways",
  },
  documents: {
    title: "Gather transcripts and test scores",
    task: "Add transcripts, then check whether your pathways need a TEAS report or other documents.",
    benefit: "You’ll see which transcripts are still missing.",
    cta: "Organize my documents",
  },
  review: {
    title: "Review your profile",
    task: "Confirm each section and select Complete.",
    benefit:
      "Next time you sign in, you’ll go straight to your editable profile.",
    cta: "Review my profile",
  },
} as const;

const site = "https://continua.sh";
const destination = site + "/student";
const privacy =
  "Finishing setup gives staff in your selected programs read-only access to your record, including estimated points and sensitive document details. It doesn’t submit an application. Admissions staff can also view your contact information, mailing address and original PDFs for that program, including future uploads.";

export function renderStudentEmail(
  kind: StudentMessage,
  step: Step = "personal-information",
) {
  const current = setup[step];
  const numbered = kind === "checklist";
  const {
    subject,
    heading,
    preview,
    intro,
    section,
    items,
    cta,
    note,
    reason,
  } = {
    welcome: {
      subject: "Welcome to Continua — your account is ready",
      heading: "Welcome to Continua",
      preview:
        "A home for your nursing school plans, even before you’re ready to apply.",
      intro:
        "Your student account is ready. Still taking prerequisites or waiting for a transcript? You can start organizing your nursing school plans today.",
      section: "Before you apply",
      items: [
        {
          title: "Keep your options open",
          detail:
            "Save the schools and nursing pathways you’re considering. Colleges you select can see your name and progress.",
        },
        {
          title: "See what you’ve collected",
          detail:
            "Keep your TEAS report with your transcripts. If you attended three colleges, you can see at a glance which transcript is missing.",
        },
        {
          title: "Start small",
          detail:
            "Add your contact details today. Continua saves your progress so you can pick up at the same step when you have a few more minutes.",
        },
      ],
      cta: "Start my profile",
      note: privacy,
      reason:
        "You received this welcome because you created a Continua student account.",
    },
    checklist: {
      subject: "Your Continua profile checklist",
      heading: "Your setup checklist",
      preview:
        "Five steps to organize your nursing school plans and required documents.",
      intro:
        "Use this list to build your student profile. Already started? Open Continua to return to your saved step.",
      section: "What you’ll get at each step",
      items: steps.map((key) => ({
        title: setup[key].title,
        detail: setup[key].task + " " + setup[key].benefit,
      })),
      cta: "Continue setup",
      note:
        "If you need more time, your progress is saved. Come back later to finish. " +
        privacy,
      reason:
        "This is the one-time setup checklist for your new Continua student account.",
    },
    reminder: {
      subject: "Pick up where you left off in Continua",
      heading: "Pick up where you left off",
      preview: "Your profile is saved. Here’s what you can do next.",
      intro:
        "We saved your place. When you’re ready, you can go straight back to this step.",
      section: "Your next step",
      items: [
        { title: current.title, detail: current.task },
        { title: "What you’ll get", detail: current.benefit },
      ],
      cta: current.cta,
      note: "This is your only setup reminder. You can change your contact permission in your personal information.",
      reason:
        "You received this email because you agreed to be contacted about your student account.",
    },
  }[kind];
  const text = [
    heading,
    intro,
    section,
    ...items.map(
      ({ title, detail }, i) =>
        (numbered ? i + 1 + ". " : "") + title + "\n" + detail,
    ),
    cta + "\n" + destination,
    note,
    reason,
  ].join("\n\n");
  const rows = items
    .map(
      ({ title, detail }, i) => `<tr>
    ${numbered ? `<td width="40" valign="top" style="padding:10px 0"><div style="width:26px;text-align:center;border-radius:50%;line-height:26px;font-size:13px;font-weight:700;color:#0765b9;background-color:#e7f4ff">${i + 1}</div></td>` : ""}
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
<tr><td colspan="${numbered ? 2 : 1}" style="padding:20px 0 4px;color:#0867af;font-size:12px;letter-spacing:1.2px;font-weight:700;text-transform:uppercase">${section}</td></tr>
${rows}</table>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:14px"><tr><td bgcolor="#0968bf" style="border-radius:9px;mso-padding-alt:14px 22px"><a href="${destination}" style="display:inline-block;padding:14px 22px;font-size:16px;line-height:20px;color:#ffffff;text-decoration:none;font-weight:600">${cta}</a></td></tr></table>
<p style="margin:18px 0 22px;font-size:14px;line-height:21px;color:#556579">${note}</p>
</td></tr><tr><td style="line-height:0"><img src="${site}/email/campus.jpg" alt="" width="600" style="border-radius:0 0 16px 16px;display:block;width:100%;max-width:600px;height:auto"></td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
<p style="max-width:460px;margin:18px 16px 24px;font-size:12px;line-height:18px;text-align:center;color:#59697c">${reason}</p>
</td></tr></table></body></html>`;
  return { subject, text, html };
}
