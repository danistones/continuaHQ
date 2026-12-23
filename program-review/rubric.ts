import type { Add, Value } from "./model.ts";
type Factor = Value<"factor">;
type Band = Factor["bands"][number];
function readRanges(s: string, points: RegExp): Band[] {
  return [...s.matchAll(points)].map((m) => {
    const [a, b] = [Number(m[1]), Number(m[2] ?? m[1])].sort((x, y) => x - y);
    const plus = m[0].includes("+"),
      above = m[0].startsWith(">");
    return {
      label: above
        ? "Over " + a
        : plus
          ? a + "+"
          : a === b
            ? String(a)
            : a + "–" + b,
      low: a,
      ...(above ? { excludeLow: true } : {}),
      ...(above || plus ? {} : { high: b }),
      points: Number(m[3]),
    };
  });
}
export function addRubric(add: Add, source: string, gaps: string[]) {
  const cap = source.match(/Total Points (\d+)/);
  if (cap)
    add(
      "selection",
      "Multi-criteria points",
      {
        kind: "selection",
        method: "points",
        maxPoints: Number(cap[1]),
        stages: [
          {
            method: "screen",
            description: "Complete admission requirements first.",
          },
          {
            method: "points",
            description:
              "LBCC evaluates the supporting evidence against its worksheet.",
          },
        ],
        summary:
          "A qualifying application can earn points for academics, experience and supporting documents. Meeting the minimums does not guarantee a seat.",
      },
      [
        ["adn", "Step 3 and selection FAQ", /multi-criteria selection/i],
        ["points", "Total", /Total Points 100/],
      ],
    );
  else gaps.push("Selection method and total");
  function factor(
    key: string,
    title: string,
    section: RegExp,
    max: number,
    calculation: Factor["calculation"],
    bands: Band[],
    proof: string,
    guidance: string,
    optional = true,
    unit?: Factor["unit"],
    issue?: string,
  ) {
    if (!bands.length) {
      gaps.push(title);
      return;
    }
    add(
      "points-" + key,
      title,
      {
        kind: "factor",
        ...(key === "overall"
          ? { gpaScope: "programRelevant" as const }
          : key === "science"
            ? { gpaScope: "lifeScience" as const }
            : {}),
        ...(key === "degree" ? { awardScope: "healthcare" as const } : {}),
        max,
        calculation,
        bands,
        proof,
        guidance,
        optional,
        ...(unit ? { unit } : {}),
        ...(unit === "GPA"
          ? { upperLimit: 4 }
          : unit === "percent"
            ? { upperLimit: 100 }
            : {}),
      },
      [["points", title, section]],
      issue,
    );
  }
  const numeric = /(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?)|\+)?\s*%?\s*=\s*(\d+)/g;
  const between = (a: string, b: string) =>
    source.split(a)[1]?.split(b)[0] ?? "";
  const items = (labels: string[], points: number) =>
    labels.map((label) => ({ label, points }));
  factor(
    "overall",
    "Overall GPA",
    /Overall Relevant College Coursework 15 Points/,
    15,
    "range",
    readRanges(between("Relevant College Coursework", "Unofficial"), numeric),
    "Transcripts from every college.",
    "Enter the GPA for relevant coursework. The 2.50 admission minimum uses all colleges. LBCC has not specified the exact ranking course list or a band below 2.75.",
    false,
    "GPA",
    "How is a qualifying GPA below 2.75 scored, and which courses count for ranking?",
  );
  factor(
    "science",
    "Science GPA",
    /Science Courses .*25 Points max/,
    25,
    "range",
    readRanges(between("Science Courses (", "Unofficial"), numeric),
    "Transcripts showing all three sciences.",
    "The 2.75 boundary appears twice. The worksheet also leaves a gap above 3.00 and prints a conflicting disqualification sign.",
    false,
    "GPA",
    "Confirm the 2.75 boundary, the 3.01–3.29 gap and the disqualification rule.",
  );
  factor(
    "degree",
    "Health degree or certification",
    /Previous Academic Degree in a health care field.*Healthcare certification.*5 Points max/i,
    5,
    "chooseOne",
    items(
      [
        "Health-related MS",
        "Health-related BS",
        "Health-related AS",
        "Healthcare certification",
      ],
      5,
    ),
    "A posted health care degree from a regionally accredited U.S. institution or documentation of a health care certification.",
    "Count one eligible credential, even if you have several.",
  );
  factor(
    "courses",
    "Supplemental courses",
    /Additional Relevant Courses 10 Points/,
    10,
    "add",
    items(
      [
        "Introduction to nursing",
        "READ 84",
        "Pharmacology",
        "Developmental psychology",
        "Medical math",
        "Pathophysiology",
        "Medical terminology",
        "Medical Spanish",
      ],
      2,
    ),
    "Unofficial transcripts with the completed courses.",
    "Two points each, up to five courses. Confirm any differently titled class before counting it.",
  );
  factor(
    "teas",
    "ATI TEAS 7",
    /First Passing Score Counts\) 30 Points/i,
    30,
    "range",
    readRanges(between("Passing Score Counts)", "TEAS Report"), numeric),
    "ATI TEAS score report.",
    "Use your first passing score. The school lists 62% as the minimum. Do not round a score into a band.",
    false,
    "percent",
  );
  factor(
    "hours",
    "Volunteer hours",
    /underserved area\. 5 Points/,
    5,
    "range",
    readRanges(
      between("underserved area. 5 Points", "Letter from volunteer"),
      />?(\d+)(?:-(\d+))? hrs = (\d+)/g,
    ),
    "Site letterhead documenting hours.",
    "Work must qualify as service in an underserved area. General community service is excluded.",
    true,
    "hours",
    "Which band includes exactly 100, 200 or 400 hours?",
  );
  factor(
    "life",
    "Life experience",
    /Life Experiences 1 point each - 2 Points/,
    2,
    "add",
    items(
      ["Low income", "Foster care", "First-generation student", "Disability"],
      1,
    ),
    "Financial aid documentation, foster verification or disability documentation, as applicable.",
    "One point per applicable circumstance. The planning tool keeps these choices in memory only.",
  );
  factor(
    "veteran",
    "Veteran or eligible dependent",
    /eligible dependent 2 Points/,
    2,
    "chooseOne",
    items(
      [
        "Honorable discharge",
        "Eligible spouse or dependent",
        "Cal Vet approval",
      ],
      2,
    ),
    "Applicable service, benefits or dependent documentation.",
    "Check qualifying conditions with the program.",
  );
  factor(
    "language",
    "Additional language",
    /Language Proficiency 1 Point/,
    1,
    "chooseOne",
    items(["Healthcare fluency in a listed language"], 1),
    "Teacher or employer letter with contact details on letterhead.",
    "Examples include ASL, Spanish, Tagalog, Arabic, Chinese, Farsi and Russian. Check the worksheet for additional language groups.",
  );
  factor(
    "repeat",
    "Prior application",
    /within the last two years\. 2 points/i,
    2,
    "chooseOne",
    items(["Prior LBCC ADN application within two years"], 2),
    "Prior application receipt.",
    "The worksheet specifies the past two years. Keep a dated copy of your receipt.",
  );
  factor(
    "location",
    "Underserved community",
    /Long Beach community 3 points/i,
    3,
    "chooseOne",
    items(["Qualifying Los Angeles or Long Beach area"], 3),
    "Current residential ZIP code on the application.",
    "Confirm that your ZIP code qualifies. This preview does not collect addresses.",
  );
}
