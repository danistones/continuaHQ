// Clerk uses HTML for delivery and Revolvapp markup for its dashboard editor.
// Both representations use the same copy and escaped Clerk variables.
const mark = "https://continua.sh/email/continua.png";
const campus = "https://continua.sh/email/campus.jpg";
const subject = "{{otp_code}} is your Continua verification code";
const preview = "Use this one-time code to verify your email in Continua.";
const brand = `<img src="${mark}" width="32" height="32" alt="" style="border:0;vertical-align:middle"><span style="padding-left:7px;vertical-align:middle;letter-spacing:-1px">Continua</span>`;
const title = "Verify your email";
const instruction = "Enter this one-time code in Continua.";
const code = `<span dir="ltr" style="white-space:nowrap;letter-spacing:6px;padding-left:6px;font-variant-numeric:tabular-nums;user-select:all">{{otp_code}}</span>`;
const safety = "<strong>Keep this code private.</strong> We’ll never ask you to send it to us.";
const ignore = "<strong>Didn’t request a code?</strong> You can safely ignore this email.";
const details = `{{#if requested_at}}Requested {{requested_at}}<br>{{/if}}{{#if requested_from}}From {{requested_from}}{{/if}}`;
const css = `@media only screen and (max-width:520px) {
  .page { padding:0 !important }
  .content { padding:26px 21px 0 !important }
  .heading { font-size:28px !important; line-height:34px !important }
  .digits { font-size:34px !important; line-height:44px !important }
}`;

const body = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Verify your email for Continua</title>
<style>${css}</style>
</head>
<body style="background:#f3f7fb;margin:0;padding:0;font-family:Arial,Helvetica,sans-serif;color:#142236">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${preview}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f3f7fb">
<tr><td class="page" align="center" style="padding:28px 12px">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" style="max-width:600px;table-layout:fixed;border:1px solid #dfe8f0;border-radius:18px;overflow:hidden">
<tr><td class="content" align="left" style="padding:36px 44px 0;font-family:Arial,Helvetica,sans-serif">
<div style="font-size:23px;line-height:32px;font-weight:700;color:#151e2c">${brand}</div>
<h1 class="heading" style="margin:28px 0 8px;font-size:34px;line-height:40px;letter-spacing:-1.3px;color:#152131">${title}</h1>
<p style="font-size:16px;line-height:24px;margin:0 0 20px;color:#405064">${instruction}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
<tr><td class="digits" align="center" bgcolor="#edf6ff" style="padding:20px 0;font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:42px;line-height:52px;border:1px solid #cce5fc;border-radius:12px;color:#075eab">${code}</td></tr>
</table>
<p style="margin:14px 0 24px;color:#405064;font-size:14px;line-height:21px">${safety}</p>
<p style="border-top:1px solid #e1e9f2;margin:0;padding-top:18px;color:#405064;font-size:14px;line-height:21px">${ignore}</p>
<p style="margin:6px 0 22px;font-size:13px;line-height:20px;color:#56697d;word-wrap:break-word;overflow-wrap:anywhere">${details}</p>
</td></tr>
<tr><td style="line-height:0"><img src="${campus}" alt="" width="600" style="border-radius:0 0 16px 16px;display:block;width:100%;max-width:600px;height:auto"></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
<div style="margin:18px 16px 24px;font-size:12px;line-height:18px;text-align:center;color:#59697c">{{> copyright}}</div>
</td></tr></table>
</body></html>`;

const markup = `<re-html>
<re-head><re-title>Verify your email for Continua</re-title><re-style>${css}</re-style></re-head>
<re-body background-color="#f3f7fb" padding="28px 12px">
  <re-preheader>${preview}</re-preheader>
  <re-main background-color="#ffffff" border-radius="18px" border="1px solid #dfe8f0">
    <re-block class="content" padding="36px 44px 0px">
      <re-text font-size="23px" line-height="32px" color="#151e2c"><b>${brand}</b></re-text>
      <re-heading class="heading" level="h1" margin="28px 0px 8px" font-size="34px" line-height="40px" color="#152131">${title}</re-heading>
      <re-text font-size="16px" line-height="24px" color="#405064">${instruction}</re-text>
      <re-text class="digits" align="center" margin="20px 0px 14px" padding="20px 0px" background-color="#edf6ff" font-size="42px" line-height="52px" color="#075eab"><b>${code}</b></re-text>
      <re-text font-size="14px" line-height="21px" color="#405064">${safety}</re-text>
      <re-divider margin="24px 0px 18px" height="1px" background-color="#e1e9f2"></re-divider>
      <re-text font-size="14px" line-height="21px" color="#405064">${ignore}</re-text>
      <re-text margin="6px 0px 22px" font-size="13px" line-height="20px" color="#56697d">${details}</re-text>
    </re-block>
    <re-block padding="0px"><re-image src="${campus}" width="600px" alt=""></re-image></re-block>
  </re-main>
  <re-footer><re-text align="center" font-size="13px" color="#56697d">&copy; {{current_year}} {{app.name}}</re-text></re-footer>
</re-body>
</re-html>`;

export const verificationEmail = { subject, body, markup };
