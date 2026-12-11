/** Synthetic laboratory data. Not production records. */
export const PROGRAMS = [
  { value: "nursing", label: "Nursing" },
  { value: "business", label: "Business administration" },
  { value: "education", label: "Education" },
  { value: "engineering", label: "Engineering" },
];

export const APPLICATIONS = [
  { id: "APP-2041", customer: "Maya Chen", date: "Nov 06, 2026", amount: 3.82, status: "Paid" as const, program: "Nursing" },
  { id: "APP-2040", customer: "Jordan Hale", date: "Nov 05, 2026", amount: 3.41, status: "Pending" as const, program: "Business" },
  { id: "APP-2039", customer: "Priya Shah", date: "Nov 05, 2026", amount: 3.91, status: "Paid" as const, program: "Education" },
  { id: "APP-2038", customer: "Luis Ortega", date: "Nov 04, 2026", amount: 2.74, status: "Failed" as const, program: "Engineering" },
];

export const STAFF = ["Maya Chen", "Jordan Hale", "Priya Shah", "Luis Ortega", "Amira Cole"];

export const NAV_GROUPS = [
  {
    group: "Continua",
    items: [
      { label: "Overview", icon: "home" as const },
      { label: "Applications", icon: "invoice" as const, badge: 4 },
      { label: "Students", icon: "user" as const },
      { label: "Messages", icon: "chat" as const, badge: 2 },
    ],
  },
];
