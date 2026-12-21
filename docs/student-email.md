# Student email

## Account verification

Clerk delivers the same verification email for signup and sign-in. The [template](../emails/verification-code.mjs) exports the subject, delivery HTML and dashboard markup. The code remains one selectable text value, independent of image loading. The three onboarding emails and their delivery controls are separate.

Run `npm run email:preview` for an offline gallery with a sample code. For a release, preview the subject and body with Clerk, then apply the template only to `email/verification_code` in development. Compare the stored template with the source and check the rendered code and request details. Repeat with the tested version in production. Keep Clerk delivery enabled. A Git or Vercel deployment alone does not change the Clerk template.

## Review in development

Clerk owns email verification. Convex creates three internal jobs when a verified registration first gets a student profile. Normal signup and recovery share the same insertion. Repeated sign-ins, role assignments, profile edits and existing students do not start a new sequence. Profiles linked to users created more than a day ago are excluded from recovery mail.

| Message | When it runs | Content |
| --- | --- | --- |
| Welcome | Once, after account verification and profile creation | Confirm the account and explain how a private shortlist, saved progress and document organization help before applying. |
| Setup checklist | Once, five minutes after profile creation if setup is unfinished | Five steps, each with a concrete benefit. Return to the latest saved step after sign-in. |
| Setup reminder | At most once after 48 hours without a saved change | The one step still open at the saved checkpoint, with a link to resume. |

The welcome and checklist are one-time account messages. The five-minute interval starts at the creation of the verified student profile, including on signup recovery. A delayed welcome retry holds the checklist until the welcome attempt reaches a terminal state. Saving a change does not move the checklist. Finishing cancels both follow-ups, including a reserved send still waiting for the final eligibility check. Only the reminder requires the student's recorded contact permission. Every setup save, school-attendance addition and document change defers the pending reminder. The reminder stops on completion or ineligibility. If a student makes progress during a delivery retry, the pending retry stops. A profile can be complete without every school or document.

All three messages link to [the student area](https://continua.sh/student). Convex resolves the current checkpoint after sign-in. Templates have HTML and plain text versions and use no names, school choices, file names, account IDs or tracking pixels. They live in [emailTemplates.ts](../convex/emailTemplates.ts).

## Delivery controls

| Convex server setting | Behavior |
| --- | --- |
| STUDENT_EMAIL_MODE missing or off | New profiles create no mail jobs. A worker that finds delivery disabled skips the pending job. |
| STUDENT_EMAIL_MODE set to preview | Record eligibility and step in studentEmails. Signup jobs make zero provider calls. A preview job can never turn into a live send. |
| STUDENT_EMAIL_MODE set to live | Requires the Continua production deployment, matching Clerk issuer and backend key, RESEND_API_KEY and STUDENT_EMAIL_FROM on the continua.sh domain or a sending subdomain. Any missing requirement disables enrollment. |

Development uses preview mode. Keep production delivery off until the new copy, sender and timing are approved. The onboarding sender is `onboarding@mail.continua.sh`. Reserve `notify.continua.sh` for future alerts. These are separate from web app hostnames. Each sending domain needs its own Resend verification. Keep the root mailbox routing and Clerk records intact. Publish the two static images in public/email with the frontend before enabling live mail. Confirm that the sending domain is verified in Resend and the two image URLs work. These addresses are configured for sending only. Until there is a monitored mailbox, do not ask students to reply or set their personal address as Reply-To. Configure sender and provider credentials on the Convex server only. Keep keys out of the frontend and repository.

The worker checks active student ownership and the current verified Clerk primary address before sending. It retries transient failures up to three total attempts with a stable Resend idempotency key. The studentEmails table stores the student reference, channel, message type, due time, attempt count, optional step and state. No provider response body is logged. Accepted means the provider accepted the request. Delivery and bounce tracking require later webhook work.

## Testing

Run `npm run email:preview` to generate an offline review at `.email-preview/Continua-Student-Emails.html`. Switch between desktop, phone and plain text. For the reminder, select any of the five saved steps. All buttons in this review stay offline. Do not include this review file in a public deployment.

Run `npm test` to exercise the queue with a fake clock and mocked Clerk and Resend endpoints. In development use a fictional Clerk test address. Confirm exactly one welcome preview, a pending checklist and a pending reminder for that student. At five minutes, verify a checklist preview for unfinished setup, even when permission is still unchecked. Reload and sign in again to check for duplicates. There should be zero delivery attempts. Check the reminder with and without consent and after completion.

### Send three samples to the operator

This separate internal action runs only on the Continua development deployment with the development Clerk issuer. It never looks up a student or changes an email job.

1. Set `STUDENT_EMAIL_MODE=preview`, `RESEND_API_KEY` (sending access) and `STUDENT_EMAIL_TEST_TO` (the single address registered with Resend) in Convex development. Keep these settings out of the browser.
2. From this branch, sign in to the Convex CLI with development access. Run `npm run email:test` without a deploy key. It checks configuration without sending. Both `hasKey` and `hasRecipient` should be true.
3. For an approved inbox test, run `npm run email:test -- --send <batch-name>` with a unique lowercase name. Expect a welcome, a checklist and a sample documents reminder immediately from `onboarding@mail.continua.sh`. Both have a [TEST] subject prefix and inline images. Run `npm run dev` on the same computer to open their [local student link](http://localhost:3000/student).
4. Check the inbox and Resend delivery events. An accepted request alone does not establish inbox delivery. If interrupted, retry with identical content and the same batch name within [Resend's 24-hour idempotency window](https://resend.com/docs/dashboard/emails/idempotency-keys). Check the provider log before considering any new batch.
