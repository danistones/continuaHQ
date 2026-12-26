// Internal preparation prompts. The college determines its own review and approval.
export const assessments = [
  {
    title: "Technical assessment",
    short: "Technical",
    href: "https://www.lbcc.edu/post/request-information-and-communication-technology-ict",
    items: [
      [
        "identity-lifecycle",
        "Staff sign-in and recovery",
        "Trace an invitation through Clerk and Convex on a development host. Record the environment, account recovery, session expiry, wrong-account handling and behavior during outages. Confirm campus SSO and MFA expectations.",
      ],
      [
        "systems",
        "System and data flow diagram",
        "Identify hosting, sign-in, subprocessors, data boundaries and which steps require a campus integration.",
      ],
      [
        "support",
        "Support and recovery plan",
        "Name the operator, escalation route and hours. Demonstrate an export, a recovery test and a pilot rollback.",
      ],
      [
        "compatibility",
        "Campus environment test",
        "Document browsers, devices, network requirements and what happens if sign-in or document processing fails.",
      ],
    ],
  },
  {
    title: "Accessibility assessment",
    short: "Accessibility",
    href: "https://www.lbcc.edu/post/accessibility-assessment-information-and-communication-technology-ict",
    items: [
      [
        "accessible-sign-in",
        "Accessible authentication",
        "Complete the invite, acceptance, return sign-in and revocation flows by keyboard and screen reader. Check email link names, code paste, focus recovery, errors, 400% zoom and mobile reflow. Attach test evidence.",
      ],
      [
        "acr",
        "Accessibility conformance report",
        "Reference the dated ACR or completed VPAT for this release, scope, evaluator and known limitations.",
      ],
      [
        "keyboard",
        "Keyboard and assistive technology test",
        "Test pool filters, point rules, status alerts and dialogs with keyboard, screen reader, zoom and narrow layouts. Record versions and results.",
      ],
      [
        "remediation",
        "Barrier and remediation log",
        "Document affected tasks, workarounds, accountable owners, target dates and retest results.",
      ],
    ],
  },
  {
    title: "Vendor security risk",
    short: "Vendor security",
    href: "https://www.lbcc.edu/iits-standard-vendor-risk-management",
    items: [
      [
        "account-lifecycle",
        "Owner and staff access controls",
        "Document owner enrollment and recovery. Exercise expired and revoked links, duplicate claims, role changes, deactivated programs, active-session removal and provider failures. Retain an audit sample without email or ticket values.",
      ],
      [
        "hecvat",
        "HECVAT and vendor review",
        "Confirm the campus data classification and required HECVAT version. Track vendor evidence for identity, hosting, data handling, incident response and deletion with the college reviewer.",
      ],
      [
        "inventory",
        "Data inventory and retention",
        "Map fields, destinations and deletion responsibilities, including extraction vendors. Record a failed-deletion test.",
      ],
      [
        "authorization",
        "Permission and audit tests",
        "Document cross-program denials, revoked access, invitation acceptance, offboarding and audit visibility.",
      ],
      [
        "incident",
        "Vendor and incident response packet",
        "Locate the vendor questionnaire, contracts, subprocessor list, response contacts, notification procedures and exercise results.",
      ],
    ],
  },
] as const;
export const states = {
  open: "Open",
  blocked: "Blocked",
  prepared: "Prepared",
  reviewed: "Reviewed",
};
export const roles = {
  program_administrator: "Program administrator",
  program_director: "Program director",
  program_co_director: "Program co-director",
  program_coordinator: "Program coordinator",
  counselor: "Counselor",
};
