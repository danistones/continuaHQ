# Student email

## Review in development

Clerk owns email verification. Convex creates two internal jobs when a verified registration first gets a student profile. Normal signup and recovery share the same insertion. Repeated sign-ins, role assignments, profile edits and existing students do not start a new sequence. Profiles linked to users created more than a day ago are excluded from recovery mail.

| Message | When it runs | Content |
| --- | --- | --- |
| Welcome | Once, after account verification and profile creation | Account confirmation, setup checklist and a link to the student area. |
| Setup reminder | At most once after 48 hours without a saved change | The one step still open at the saved checkpoint, with a link to resume. |

The welcome is an account confirmation. Only the reminder requires the student's recorded contact permission. Every setup save, school-attendance addition and document change defers the pending reminder. The reminder stops on completion or ineligibility. If a student makes progress during a delivery retry, the pending retry stops. A profile can be complete without every school or document.

Both messages link to [the student area](https://continua.sh/student). Convex resolves the current checkpoint after sign-in. Templates have HTML and plain text versions and use no names, school choices, file names, account IDs or tracking pixels. They live in [emailTemplates.ts](../convex/emailTemplates.ts).

## Delivery controls

| Convex server setting | Behavior |
| --- | --- |
| STUDENT_EMAIL_MODE missing or off | New profiles create no mail jobs. A worker that finds delivery disabled skips the pending job. |
| STUDENT_EMAIL_MODE set to preview | Record eligibility and step in studentEmails. Make zero email provider calls. A preview job can never turn into a live send. |
| STUDENT_EMAIL_MODE set to live | Requires the Continua production deployment, matching Clerk issuer and backend key, RESEND_API_KEY and STUDENT_EMAIL_FROM on the continua.sh domain or a sending subdomain. Any missing requirement disables enrollment. |

Development uses preview mode. Keep production delivery off until copy, sender, and timing are approved. Publish the two static images in public/email with the frontend before enabling live mail. Confirm that the sending domain is verified in Resend, the From mailbox is monitored and the two image URLs work. Configure sender and provider credentials on the Convex server only. Keep keys out of the frontend and repository.

The worker checks active student ownership and the current verified Clerk primary address before sending. It retries transient failures up to three total attempts with a stable Resend idempotency key. The studentEmails table stores the student reference, channel, message type, due time, attempt count, optional step and state. No provider response body is logged. Accepted means the provider accepted the request. Delivery and bounce tracking require later webhook work.

## Testing

Run `npm test` to exercise the queue with a fake clock and mocked Clerk and Resend endpoints. In development use a fictional Clerk test address. Confirm exactly one welcome preview and one pending reminder for that student. Reload and sign in again to check for duplicates. There should be zero delivery attempts. Check the reminder with and without consent and after completion.
