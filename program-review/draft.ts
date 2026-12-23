// LBCC's source adapter. Additional schools supply their own extraction rules.
// The stored values, review workflow, renderer and scoring code stay generic.
import {
  builder,
  useSources,
  type Add,
  type Ref,
  type Path,
  type Value,
  type Capture,
  type Baseline,
  type RecordSet,
} from "./model.ts";
import { addRubric } from "./rubric.ts";
const track = (code: string, name: string): Path => ({
  code,
  name,
  credential: "Associate in Science",
  zone: "America/Los_Angeles",
  entries: [],
  gaps: [],
  digest: "",
});
const months =
  "January February March April May June July August September October November December".split(
    " ",
  );
const pad = (n: number) => String(n).padStart(2, "0");
function ymd(month: string, d: string, y: string) {
  return y + "-" + pad(months.indexOf(month) + 1) + "-" + pad(Number(d));
}
function clock(hour: string, min: string, ampm: string) {
  return pad((Number(hour) % 12) + (ampm === "pm" ? 12 : 0)) + ":" + min;
}
function dates(add: Add, read: (s: string) => string, p: Path) {
  const sessions = [
    ...read("sessions").matchAll(
      /([A-Z][a-z]+) (\d+), (\d{4})\s*-\s*(\d+):(\d\d)(am|pm)\s*-\s*(\d+):(\d\d)(am|pm)\s*-\s*(?:Room )?(.+?) Sign up/g,
    ),
  ];
  if (!sessions.length) p.gaps.push("Session dates");
  for (const [, m, d, y, h, i, a, h2, i2, a2, room] of sessions) {
    const date = ymd(m, d, y);
    add(
      "session-" + date,
      "Information session · " + date,
      {
        kind: "session",
        date,
        starts: clock(h, i, a),
        ends: clock(h2, i2, a2),
        location: "Liberal Arts Campus · " + room.replace(", (", " ("),
        mode: "inPerson",
      },
      [["sessions", "Schedule · " + date, new RegExp(m + " " + d + ", " + y)]],
    );
  }
  add(
    "attendance",
    "In-person information session",
    {
      kind: "condition",
      category: "attendance",
      applicability: "required",
      due: "application",
      guidance:
        "Attend before applying. Sign in with your signature and email. Attendance is valid for that calendar year, January through December.",
    },
    [
      [
        "sessions",
        "Attendance",
        /Attendance is required.*1 calendar year January to December/i,
      ],
    ],
  );
}
const option = (
  code: string,
  title: string,
  relation: Value<"course">["options"][number]["relation"] = "listed",
) => ({ code, title, relation });
function prerequisites(
  add: Add,
  read: (s: string) => string,
  p: Path,
  bridge: boolean,
) {
  const src = bridge ? "bridge" : "adn",
    s = read(src);
  const equivalent =
    "Ask LBCC to review the course. For a science equivalency request, prepare an unofficial transcript and the catalog description from the term you took it.";
  const ge =
    "Check the sending college, catalog year and GE area with a counselor. A similar course number alone cannot establish equivalency.";
  const course = (
    key: string,
    title: string,
    options: Value<"course">["options"],
    advice: string,
    pattern: RegExp,
    extra: Partial<Omit<Value<"course">, "kind">> = {},
    issue?: string,
    refs: Ref[] = [],
  ) =>
    add(
      key,
      title,
      {
        kind: "course",
        grade: "C",
        due: bridge ? "admission" : "application",
        rule: "all",
        group: "prerequisite",
        options,
        transfer: ge,
        lab: "none",
        restrictions: [],
        advice,
        ...extra,
      },
      [
        [src, "Step 2 · " + title, pattern],
        ...(!bridge
          ? [
              [
                "adn",
                "Prerequisite timing FAQ",
                /prerequisites must be completed before applying/i,
              ] as Ref,
            ]
          : []),
        ...refs,
      ],
      issue,
    );
  const science = s.match(
    /SCIENCES The following courses.*?grade of ([A-F]).*?program: (.*?) Life Science courses.*?within \w+ \((\d+)\) years/,
  );
  const classes = [
    ...(science?.[2] ?? "").matchAll(/([A-Z]+ \d+), (.*?)(?= [A-Z]+ \d+,|$)/g),
  ];
  if (classes.length !== 3) p.gaps.push("Science prerequisites");
  else
    for (const [, code, title] of classes) {
      const advice: Record<string, string> = {
        "ANATOMY 1":
          "Keep the catalog description and lab details for the term when you took anatomy.",
        "PHYSIOLOGY 1":
          "Keep the term and lab details. If physiology was part of a sequence, bring the descriptions for each course.",
        "BIOLOGY 2":
          "If your transcript uses a different microbiology title, bring the catalog description and lab details for review.",
      };
      course(
        "science-" + code.split(" ")[0].toLowerCase(),
        title,
        [option(code, title)],
        advice[code] ?? "Check the lab format and term with your counselor.",
        new RegExp(code + ", " + title),
        {
          grade: science![1],
          ...(bridge ? {} : { years: Number(science![3]) }),
          lab: "inPerson",
          transfer: equivalent,
          restrictions: [
            ...(bridge
              ? [
                  "The checklist says seven years. The FAQ gives five years, with seven for working LVNs and possible exceptions.",
                ]
              : []),
          ],
        },
        bridge
          ? "Confirm the science window and any employment exception for the bridge."
          : undefined,
        [
          [src, "Laboratory policy", /online science lab/i],
          ["equivalence", "Page 1 · Instructions", /catalog description/i],
        ],
      );
    }
  if (!bridge) {
    course(
      "english",
      "English composition",
      [option("ENGL C1000", "English Composition", "example")],
      "A college-level course meeting LBCC GE Area 1A or the C1000 composition requirement can qualify.",
      /area 1A or C1000 English Composition/i,
      { rule: "area", group: "proficiency", area: "LBCC GE 1A" },
    );
    course(
      "math",
      "College-level math",
      [
        option("MATH 45", "College-level math", "example"),
        option("STAT 1", "Statistics", "recommended"),
        option("STAT C1000", "Statistics", "recommended"),
      ],
      "The requirement is quantitative reasoning in GE Area 2. You do not need all three courses. If you took a different math class, check its GE designation before enrolling again.",
      /area 2 Mathematical.*?math 45.*?STAT 1 or STAT C1000 is recommended/i,
      { group: "proficiency", area: "LBCC GE 2", rule: "area" },
    );
  } else {
    course(
      "english",
      "College English",
      [option("ENGLISH 1", "English")],
      "A passing LBCC course or an approved outside equivalent at this level.",
      /ENGLISH 1 Completed at LBCC/i,
      { grade: "Pass" },
    );
    for (const name of ["Psychology", "Sociology"])
      course(
        name.toLowerCase(),
        name,
        [option(name.toUpperCase() + " 1", name)],
        "The bridge lists both social sciences before admission.",
        new RegExp(name + " 1", "i"),
      );
    course(
      "communication",
      "Communication",
      [
        option("COMM 10", "Public speaking"),
        option("COMM 20", "Interpersonal communication"),
        option("COMM 30", "Group communication"),
      ],
      "Complete one for graduation. LBCC recommends completion before admission.",
      /Communications 30/i,
      { rule: "any", group: "graduation", due: "graduation" },
    );
  }
}
function conditions(
  add: Add,
  read: (s: string) => string,
  p: Path,
  bridge: boolean,
) {
  const src = bridge ? "bridge" : "adn";
  for (const scope of ["cumulative", "life science"]) {
    const pattern = new RegExp(
        "minimum " + scope + " GPA required is (\\d+\\.\\d+)",
        "i",
      ),
      m = read(src).match(pattern);
    if (m)
      add(
        "gpa-" + scope.split(" ")[0],
        scope === "cumulative" ? "Cumulative GPA" : "Science GPA",
        {
          applicability: "required",
          kind: "condition",
          category: "gpa",
          scope,
          ...(scope === "life science"
            ? { gpaScope: "lifeScience" as const }
            : /based on all grades from all colleges attended/i.test(read(src))
              ? { gpaScope: "allCollege" as const }
              : {}),
          minimum: Number(m[1]),
          due: "application",
          guidance:
            scope === "cumulative"
              ? "Include all colleges attended."
              : "Combine anatomy, physiology and microbiology.",
        },
        [
          [src, "Minimum GPA FAQ", pattern],
          ...(scope === "cumulative" &&
          /based on all grades from all colleges attended/i.test(read(src))
            ? [
                [
                  src,
                  "Overall GPA · all colleges",
                  /based on all grades from all colleges attended/i,
                ] as Ref,
              ]
            : []),
        ],
      );
    else p.gaps.push(scope + " GPA");
  }
  if (bridge) {
    add(
      "license",
      "Active LVN license",
      {
        kind: "condition",
        category: "license",
        due: "application",
        guidance: "Include a copy of your current license.",
      },
      [["bridge", "Eligibility", /copy of your license/i]],
    );
    add(
      "teas",
      "TEAS exemption",
      {
        kind: "condition",
        category: "exam",
        due: "application",
        guidance: "LBCC says the bridge does not require TEAS.",
      },
      [["bridge", "TEAS FAQ", /TEAS is not required/i]],
    );
    add(
      "school",
      "High school or GED",
      {
        kind: "condition",
        category: "document",
        due: "application",
        guidance:
          "Submit proof for all bridge applicants. Check international evaluation instructions if applicable.",
      },
      [
        [
          "bridge",
          "Additional requirements",
          /high school transcript, diploma or GED/i,
        ],
      ],
    );
    add(
      "files",
      "Transcripts",
      {
        kind: "condition",
        category: "document",
        due: "application",
        guidance:
          "Include unofficial transcripts from every college. Arrange official records for outside equivalency review.",
      },
      [
        [
          "bridge",
          "Cumulative GPA",
          /unofficial transcripts from all colleges/i,
        ],
      ],
    );
    add(
      "ge",
      "Graduation proficiencies",
      {
        kind: "condition",
        category: "other",
        due: "graduation",
        guidance:
          "Review reading, mathematics and information competency with a counselor. The bridge lists assessment, coursework and degree-based options.",
      },
      [["bridge", "Graduation", /information competency/i]],
    );
  } else {
    const exam = read(src).match(
      /ATI TEAS exam and score at least (\d+) percent/,
    );
    if (exam)
      add(
        "teas",
        "ATI TEAS 7",
        {
          applicability: "required",
          kind: "condition",
          category: "exam",
          minimum: Number(exam[1]),
          due: "application",
          guidance:
            "Take the test before applying. The worksheet scores the first passing result.",
        },
        [
          ["adn", "Exam FAQ", /ATI TEAS exam/],
          ["points", "TEAS", /First Passing Score Counts/i],
        ],
      );
    else p.gaps.push("Exam minimum");
    add(
      "id",
      "Student ID",
      {
        applicability: "required",
        kind: "condition",
        category: "other",
        due: "application",
        guidance:
          "Apply to LBCC for an ID and check that you can access the Viking Portal.",
      },
      [["portal", "Before applying", /Student ID number is required/i]],
    );
    add(
      "files",
      "Transcript PDFs",
      {
        applicability: "required",
        kind: "condition",
        category: "document",
        due: "application",
        guidance:
          "Attach unofficial records from every college, including LBCC, even if official copies were sent.",
      },
      [
        [
          "portal",
          "Required uploads",
          /Unofficial transcripts from all colleges/i,
        ],
      ],
    );
    add(
      "sealed",
      "Outside official transcripts",
      {
        applicability: "conditional",
        kind: "condition",
        category: "document",
        due: "application",
        guidance:
          "If you attended another college, confirm where and when LBCC needs your sealed official transcripts.",
      },
      [
        ["adn", "Step 2 · GPA", /official, sealed transcript/i],
        ["portal", "Transcript uploads", /official copies have been sent/i],
      ],
      "Where should official records go, and by what date?",
    );
    add(
      "school",
      "High school or GED",
      {
        applicability: "conditional",
        kind: "condition",
        category: "document",
        due: "application",
        guidance:
          "Include proof of completion if you do not have an associate degree or higher.",
      },
      [["portal", "Supporting documents", /without an Associate Degree/i]],
    );
    add(
      "support",
      "Supporting documents",
      {
        kind: "condition",
        category: "document",
        applicability: "conditional",
        due: "application",
        guidance:
          "Prepare PDFs for the evidence you plan to use, such as a TEAS report, equivalency form, GE certification, military record, work or volunteer hours, or language proficiency.",
      },
      [
        [
          "portal",
          "Supporting documents",
          /If applicable, attach your Life Science Equivalency Form.*proficiency of languages/i,
        ],
      ],
    );
    add(
      "contact-check",
      "Check your application email",
      {
        kind: "condition",
        category: "other",
        applicability: "recommended",
        due: "application",
        guidance:
          "Check your contact details. Look for the continuation link after completing the first section in the college portal.",
      },
      [
        [
          "portal",
          "Apply to the LBCC ADN Program",
          /link will be sent to your email after you have completed the first section/i,
        ],
      ],
    );
    add(
      "clearance",
      "Clinical clearance",
      {
        applicability: "required",
        kind: "condition",
        category: "other",
        due: "afterOffer",
        guidance:
          "Plan for a background check, drug screen, immunizations and Basic Life Support certification.",
      },
      [["adn", "Entrance exam FAQ", /Basic Life Support certification/i]],
    );
  }
}
function details(
  add: Add,
  read: (s: string) => string,
  p: Path,
  bridge: boolean,
) {
  const src = bridge ? "bridge" : "adn";
  const detail = (
    key: string,
    title: string,
    category: Value<"detail">["category"],
    text: string,
    source: string,
    pattern: RegExp,
  ) =>
    add(key, title, { kind: "detail", category, text }, [
      [source, title, pattern],
    ]);
  if (!bridge) {
    const period = read("adn").match(
      /(Fall 2027) Cohort open on (February) (\d+)-(\d+), (2027)/i,
    );
    if (
      period &&
      read("rn").includes(
        "February " + period[3] + "-" + period[4] + ", " + period[5],
      )
    ) {
      p.cohort = period[1];
      add(
        "dates",
        "Application window",
        {
          kind: "window",
          opensOn: ymd(period[2], period[3], period[5]),
          closesOn: ymd(period[2], period[4], period[5]),
        },
        [
          ["adn", "Application dates", /Fall 2027 Cohort/],
          ["rn", "Program overview", /Fall 2027 Cohort/],
        ],
      );
    } else p.gaps.push("Matching cohort and application dates");
    addRubric(add, read("points"), p.gaps);
    detail(
      "worksheet",
      "Selection worksheet",
      "resource",
      "Check point ranges and the evidence needed.",
      "points",
      /Total Points 100/,
    );
    detail(
      "schedule",
      "Information sessions",
      "resource",
      "See dates, directions and registration.",
      "sessions",
      /Information Session Dates/i,
    );
    detail(
      "department",
      "Nursing department",
      "resource",
      "Explore the college’s nursing programs.",
      "rn",
      /Registered Nursing/i,
    );
    detail(
      "outcomes",
      "California BRN",
      "resource",
      "Compare official NCLEX results by year.",
      "brn",
      /Long Beach City College - ADN/,
    );
    add(
      "cost",
      "Estimated program cost",
      {
        kind: "cost",
        min: 5200,
        max: 5500,
        currency: "USD",
        note: "Includes $1,656 for enrollment. Books, uniforms, health checks and licensing account for additional costs.",
      },
      [["adn", "Estimated total cost", /5,200 to 5,500.*?1,656/]],
    );
    detail(
      "duration",
      "Program length",
      "overview",
      "Four semesters of full-time nursing coursework after prerequisites. LBCC describes spring and fall cohorts.",
      "adn",
      /four semesters/i,
    );
    detail(
      "cep",
      "Concurrent BSN",
      "partner",
      "Choose CSULB or CSUDH at application if pursuing concurrent enrollment. University prerequisites apply separately.",
      "adn",
      /CSULB and CSUDH/,
    );
    detail(
      "transfer",
      "ADN to BSN",
      "partner",
      "LBCC also lists transfer partnerships, including CSU Long Beach, Los Angeles, Fullerton and Dominguez Hills, Vanguard, Grand Canyon, University of Phoenix and Ohio State. Check the current partner agreement.",
      "adn",
      /Ohio State University/i,
    );
    const n = read("brn").match(
      /Long Beach City College - ADN (?:\d+ [\d.]+% ){4}(\d+) ([\d.]+)%/,
    );
    if (n)
      add(
        "nclex",
        "NCLEX-RN pass rate",
        {
          kind: "outcome",
          period: "2025–26",
          sample: Number(n[1]),
          percent: Number(n[2]),
        },
        [["brn", "Long Beach City College · ADN", /2025\/2026/]],
      );
    else p.gaps.push("Program-level NCLEX outcome");
  } else {
    p.gaps.push("Next LVN to RN cohort and application dates");
    add(
      "selection",
      "GPA groups",
      {
        kind: "selection",
        method: "gpaPools",
        summary:
          "The bridge FAQ describes grouping applicants by GPA. The generic ADN points worksheet is not applied here.",
        stages: [
          { method: "gpaPools", description: "GPA 3.50–4.00", seatShare: 50 },
          { method: "gpaPools", description: "GPA 3.00–3.50", seatShare: 25 },
          { method: "gpaPools", description: "GPA 2.50–3.00", seatShare: 25 },
        ],
      },
      [["bridge", "Selection FAQ", /50%.*?25%.*?25%/]],
      "Confirm the next cycle, how both GPAs are used and which groups include the boundary values.",
    );
    detail(
      "transfer",
      "BSN progression",
      "partner",
      "Ask about collaborative transfer options after the associate degree. Confirm requirements with the receiving campus.",
      "bridge",
      /collaborative partnerships/i,
    );
  }
  detail(
    "sessions-contact",
    "Session questions",
    "contact",
    "Dr. Jamie Lopez · J2lopez@lbcc.edu",
    "sessions",
    /J2lopez@lbcc.edu/i,
  );
  detail(
    "equivalence-contact",
    "Science equivalency",
    "contact",
    "Marc Smith · m4smith@lbcc.edu",
    "equivalence",
    /m4smith@lbcc.edu/i,
  );
  if (!bridge)
    detail(
      "counselor",
      "Nursing counselor",
      "contact",
      "Ask the Counseling Department for a nursing counselor at (562) 938-4560.",
      "adn",
      /938-4560/,
    );
  if (!bridge)
    detail(
      "portal",
      "Application portal",
      "resource",
      "Use the official portal during a posted window.",
      "portal",
      /Viking Portal/i,
    );
  detail(
    "guide",
    "Program instructions",
    "resource",
    "Review the current application steps and FAQs.",
    src,
    /application/i,
  );
  detail(
    "equivalence-form",
    "Science equivalency form",
    "resource",
    "Request a review of science coursework taken elsewhere.",
    "equivalence",
    /Equivalency Form/i,
  );
}
export function extract(rows: Capture[], baseline: Baseline): RecordSet {
  const { sources, read } = useSources(rows, baseline);
  const paths = [track("adn", "Generic ADN"), track("lvn-rn", "LVN to RN")];
  for (const p of paths) {
    const add = builder(p, read),
      bridge = p.code === "lvn-rn";
    prerequisites(add, read, p, bridge);
    conditions(add, read, p, bridge);
    details(add, read, p, bridge);
    dates(add, read, p);
  }
  return {
    sources,
    program: {
      school: "Long Beach City College",
      schoolCode: "long-beach-city-college",
      program: "Registered Nursing",
      programCode: "rn",
      location: "Long Beach, California",
      paths,
    },
  };
}
