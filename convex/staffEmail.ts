import { roles } from "./staffChecks.ts";
import { lifetime, type StaffRole } from "./staffIdentity.ts";

type Invitation = {
  firstName: string;
  development?: boolean;
  school: string;
  department: string;
  pathways: string[];
  role: StaffRole;
};
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// The preview never receives a ticket. Only the Convex action passes an acceptance URL.
export function staffEmail(a: Invitation, link?: string) {
  const role = roles[a.role],
    paths = a.pathways.join(" · ");
  const subject = (
    (a.development ? "[Development] " : "") +
    "Join " +
    a.school +
    " on Continua"
  ).replace(/[\r\n]+/g, " ");
  const expiry = "This invitation expires in " + lifetime / 86400000 + " days.";
  const lead =
    "You’ve been invited to join the " +
    a.department +
    " team at " +
    a.school +
    ".";
  const next =
    "Accept with the email address that received this invitation. You’ll be able to review applicants, program rules and cohorts.";
  const testing = a.development
    ? "Development test · Open this invitation on the computer running Continua at localhost:3000. Sign out of any other Continua account first."
    : "";
  const safety =
    "If you weren’t expecting this invitation, you can ignore this email.";
  const text = [
    "Continua",
    testing,
    "Hi " + a.firstName + ",",
    lead,
    "Program · " + a.department,
    "Pathways · " + paths,
    "Role · " + role,
    next,
    "Accept invitation" + (link ? "\n" + link : ""),
    expiry,
    safety,
  ]
    .filter(Boolean)
    .join("\n\n");
  const row = (label: string, value: string) =>
    `<tr><th scope="row" align="left" style="padding:9px 12px 9px 0;font-size:13px;font-weight:400;color:#51617a">${label}</th><td style="font-size:14px;color:#142b46;font-weight:600;overflow-wrap:anywhere;padding:9px 0">${escape(value)}</td></tr>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#f3f6fa;color:#172942;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${escape(role)} · ${escape(a.department)} · ${expiry}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#fff;border:1px solid #dee6ef;border-radius:16px"><tr><td style="padding:30px 7%;line-height:1.55;font-size:15px">
<div style="font-size:22px;letter-spacing:-1px;font-weight:700;color:#115abc">Continua</div>
${testing ? '<p style="padding:12px;background:#fff6df;color:#79510b;font-size:13px;border-radius:8px">' + testing + "</p>" : ""}
<h1 style="margin:24px 0 16px;font-size:26px;letter-spacing:-.6px;line-height:1.23">Join your admissions team</h1>
<p style="margin:0 0 10px">Hi ${escape(a.firstName)},</p>
<p style="margin:0 0 18px">${escape(lead)}</p>
<div style="background:#f4f7fb;border-radius:10px;padding:8px 16px"><table cellspacing="0" cellpadding="0" width="100%">${row("Program", a.department)}${row("Pathways", paths)}${row("Role", role)}</table></div>
<p style="margin:20px 0">${next}</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#1256ba" style="border-radius:9px"><a ${link ? 'href="' + escape(link) + '"' : 'aria-disabled="true"'} style="color:#fff;text-decoration:none;display:inline-block;padding:13px 22px;font-weight:600">Accept invitation &rarr;</a></td></tr></table>
<p style="font-size:13px;color:#475b73;margin:12px 0 22px">${expiry}</p>
<div style="border-top:1px solid #e2e8f0;padding-top:18px;color:#52657c;font-size:13px">${safety}</div>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}
