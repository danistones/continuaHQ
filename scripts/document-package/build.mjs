// Build only the localhost app. The unpublished Auton workspace was pruned.
// Link editable components to the last known-good development launcher, never
// to the older production client. Reject a different client rather than guess.
import {
  cpSync,
  readFileSync as read,
  writeFileSync as write,
  existsSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import { integrateReview } from "./review.mjs";
import { format } from "prettier";
import { build, transform } from "esbuild";
const [input, output] = process.argv.slice(2);
if (
  !input ||
  !output ||
  resolve(input) === resolve(output) ||
  existsSync(output)
)
  throw Error("Provide the extracted preview and a fresh output directory.");
const base = resolve(input),
  dest = resolve(output);
const files = {
  client: [
    "local-BbJd3yj7.js",
    "925fdf175a2461dffecf4771f57b51564f4290e952087c6d6ab49dad53d3c124",
  ],
  viewer: [
    "PdfReader-C4g0OwQl.js",
    "c49db65f244b4eb17d816bc4cd23d232a414fcfde9988e876a7c86a0c16f112b",
  ],
  report: [
    "reportZip-D5XXPZ_l.js",
    "a7a4f22393b7f641139dd981cf47192ecaf22d4f40412164917fc3d521880a2c",
  ],
  css: [
    "local-B83n7w5u.css",
    "f2b204252137b28ee39169cd298acdce8f9e8726bc754f0ce5dca5d791a379a6",
  ],
};
const src = resolve("src/onboarding/documentPackage");
const asset = (name, folder = dest) => join(folder, "site/assets", name);
for (const [name, hash] of Object.values(files)) {
  if (
    createHash("sha256")
      .update(read(asset(name, base)))
      .digest("hex") !== hash
  )
    throw Error("Expected the 29 December development preview: " + name);
}
cpSync(base, dest, { recursive: true });
await build({
  stdin: {
    contents:
      'export * from "./components.jsx";export * from "./review.jsx";export * from "./package.mjs";export * from "./highlights.ts"',
    resolveDir: src,
  },
  bundle: true,
  loader: { ".webp": "dataurl" },
  format: "esm",
  target: "es2023",
  outfile: asset("science-package.js"),
});
const formatted = (key) =>
  format(read(asset(files[key][0]), "utf8"), { parser: "babel" });
const save = async (key, code) =>
  write(
    asset(files[key][0]),
    (
      await transform(code, {
        format: "esm",
        target: "es2023",
        minifyWhitespace: true,
      })
    ).code,
  );
function replaceOnce(s, needle, replacement) {
  const start = s.indexOf(needle);
  if (start < 0 || s.indexOf(needle, start + needle.length) >= 0)
    throw Error("Unexpected integration point " + needle.slice(0, 60));
  return s.slice(0, start) + replacement + s.slice(start + needle.length);
}
function section(s, from, to, value) {
  const start = s.indexOf(from),
    end = s.indexOf(to, start + from.length);
  if (start < 0 || end < 0) throw Error("Missing block " + from);
  return s.slice(0, start) + value + s.slice(end);
}
let app = await formatted("client");
app = section(
  app,
  "  const T = _ && _o(_, w),",
  "function Gc(",
  [
    '  return packageModel({plan:e,files:C,items:b,tasks:m,student:[o.firstName,o.lastName].join(" "),revision:i?.revision,',
    "   criteriaKnown:!!i?.requirements.length, requirements:p,picks:t.picks,rows:l,guide:r,answer:a,checks:d,assessment:_,",
    "   options:M,volunteer:f,estimates:_ && _o(_,w),resolve:Bt,band:scoreBand,tally:scoreTally});",
    "}",
    "",
  ].join("\n"),
);
// Preserve the full admission-only checklist in the report.
app = replaceOnce(
  app,
  "title: v.title,\n        status: K,",
  "title: v.title, courseKey:S,\n        status: K,",
);
app = replaceOnce(
  app,
  "title: v.title,\n        status: D\n",
  "title: v.title, overviewOnly:true,\n        status: D\n",
);
app = replaceOnce(app, "[e, s, a, l],", "[e, s, a, l, t, r],");
app = section(
  app,
  "function $r({ bundle: e })",
  "function Yc(",
  [
    "const {Meter:Hc,PackageRows:Gr}=components({React:u,Icon:G,Tooltip:$s,Badge:fe});",
    "",
  ].join("\n"),
);
app = section(
  app,
  "      n.jsx(Vr, { state: e }),",
  '          n.jsx(B, {\n            variant: "accent",',
  [
    '      n.jsxs("div",{className:"evidence-bar",children:[',
    "         n.jsx(Vr,{state:e}),",
    "",
  ].join("\n"),
);
app = section(
  app,
  '      n.jsxs("details", {\n        className: "score-breakdown",',
  "      n.jsx(Gr, { bundle: d, go: s, view: t }),",
  "",
);
app = section(
  app,
  "  function le(P) {\n    const J = c.filter",
  "  return n.jsxs(Kn.Provider,",
  "  function le(P) {return n.jsx(Yc,{state:D, go:P, unsaved:N,view:y.show});}\n",
);
app = replaceOnce(
  app,
  'K = t ? (ee ? "TEAS report " : F + " · File ") + t : (y ?? F),',
  'K = t ? (ee ? "TEAS report " : shortTitle(F) + " · File ") + t : shortTitle(y ?? F),',
);
app = replaceOnce(
  app,
  '? d === "review"',
  '? d === "review" || (U.kind === "supplemental" && (/Certificate of completion$/i.test(F) || T.reading?.certificates?.length || T.reading?.completion))',
);
app = replaceOnce(
  app,
  "n.jsx(Yc,{state:D, go:P, unsaved:N,view:y.show})",
  "n.jsx(Yc,{state:D, go:P, unsaved:N,view:(row,page,search)=>m({id:Re(row.target),page,search,program:D.bundle?.plan.id})})",
);
app = replaceOnce(
  app,
  "const { row: o, page: a, search: l } = e;",
  "const {row:o,page:a=e.marks?.[0]?.course.page,search:l=e.page==null?e.marks?.[0]?.course.code:undefined}=e;",
);
app = replaceOnce(
  app,
  'view: y.show,\n                })\n              : P.key === "teas"',
  'view: y.show, partial:D.bundle?.score?.partial,\n                })\n              : P.key === "teas"',
);
app = replaceOnce(
  app,
  "function Dc({ plan: e, rows: s, update: t, view: r })",
  "function Dc({ plan: e, rows: s, update: t, view: r, partial })",
);
app = replaceOnce(
  app,
  "      e.science.map((x, w) => {",
  '      partial && n.jsx("p",{className:"group-note",children:"* The projection assumes A grades in your remaining sciences. Your score can change as grades post."}),e.science.map((x, w) => {',
);
app = replaceOnce(
  app,
  "item: { row: g, page: d?.page, search: d?.search },",
  "item: {row:g,page:d?.page,search:d?.search, marks:marksFor(g,d?.program?p.science.filter(req=>req.program===d.program):p.science,p.picks,c,Bt)},",
);
app = replaceOnce(
  app,
  'fact: { page: a, search: l, label: c, detail: "", usage: "review" },',
  'fact: { page: a, search: l, label: c, detail: "", usage: "review", marks:e.marks },',
);
app = replaceOnce(
  app,
  "        d.tasks,\n        d.files.map",
  "        d.tasks,\n        d.files.map(file=>file.marks),\n        d.files.map",
);
app = replaceOnce(
  app,
  'icon: "FileUpload",\n    className: "onboarding-card document-tasks",',
  'icon: "FileBulk",\n    className: "onboarding-card document-tasks",',
);
app = replaceOnce(
  app,
  'description: "Choose a task to open the item that needs your attention.",',
  'description: "Complete these tasks before you apply.",',
);
app =
  'import {components,packageModel,marksFor,shortTitle} from "./science-package.js";import {s as scoreBand,t as scoreTally} from "./model-C17YUCTW.js";\n' +
  app;
await save("client", integrateReview(app, replaceOnce, section));
let reader = await formatted("viewer");
reader = replaceOnce(
  reader,
  "section: l.section,",
  "section: l.section, marks:l.marks, focus:t+1===l.page?l.search:undefined,",
);
reader = replaceOnce(
  reader,
  "search: t + 1 === l.page ? l.search : void 0,",
  "search: t + 1 === l.page && !l.marks?.some(m=>m.course.page===l.page && m.course.code===l.search) ? l.search : void 0,",
);
reader = replaceOnce(reader, "region: i,\n})", "region: i,marks,focus,\n})");
reader = replaceOnce(
  reader,
  'typeof S == "number" &&',
  'marks?.length>0 && r.jsx(CourseLayer,{pdf:y,index:w,active:f,marks,focus}),typeof S == "number" &&',
);
await save(
  "viewer",
  'import {components} from "./science-package.js";\n' +
    reader +
    "\nconst {CourseLayer}=components({React:n});",
);
let report = await formatted("report");
report = replaceOnce(report, "          z.cleanup(),", "");
report = replaceOnce(
  report,
  "          height: oe.height * ce,\n        });",
  [
    "          height: oe.height * ce,",
    "        });",
    "        const marks = await pageMarks(z,D.marks??[]); z.cleanup();",
    "        for(const {box} of marks) if(box){",
    "          const width=oe.width*ce,height=oe.height*ce;",
    '          c.drawRectangle({x:(612-width)/2+box.left*width,y:40+(ye-height)/2+(1-box.top-box.height)*height,width:box.width*width,height:box.height*height,color:tt(1,.86,.18),opacity:.39,blendMode:"Multiply"});',
    "        }",
    "        if(marks.length){",
    '          const unclear=marks.filter(m=>!m.box).map(m=>m.pick.course.code).join(", ");',
    '          const label=unclear?"Selected science coursework   /   Verify row on this page: "+unclear:"Yellow highlight   /   Science coursework selected by the student";',
    "          v(Hi(label,552,{font:i,size:8})[0],30,746,8,i,Gi);",
    "        }",
  ].join("\n"),
);
report = replaceOnce(
  report,
  "With selections includes provisional calculations and self-reported choices.",
  "Projected includes self-reported selections and the assumptions below.",
);
report = replaceOnce(
  report,
  '["With selections", D.projected',
  '["Projected", D.projected',
);
await save(
  "report",
  'import {pageMarks} from "./science-package.js";\n' + report,
);
write(
  asset(files.css[0]),
  read(asset(files.css[0], base), "utf8") +
    "\n" +
    read(join(src, "package.css"), "utf8") +
    "\n" +
    read(join(src, "review.css"), "utf8") +
    "\n" +
    read(join(src, "../../brand-mark.css"), "utf8") +
    "\n" +
    read(join(src, "arrival.css"), "utf8"),
);
// The server serves site/ only. Preserve the unpublished client changes outside
// that root so a future cleanup cannot strand work in a minified client.
const changes = join(dest, "Development source");
for (const path of [
  "scripts/document-package",
  "src/onboarding/documentPackage",
  "tests/documentPackage.test.mjs",
  "tests/onboardingReview.test.mjs",
  "tests/portalArrival.test.mjs",
]) {
  cpSync(resolve(path), join(changes, path), { recursive: true });
}
// The science preview forced a Documents revisit even for students on Review.
// Let the normal signed-in router resume the saved development checkpoint.
const server = join(dest, "serve.mjs");
write(
  server,
  replaceOnce(read(server, "utf8"), "/sign-in?view=documents", "/sign-in"),
);
const instructions = join(dest, "README.txt");
const notes = section(
  read(instructions, "utf8").replace("/sign-in?view=documents", "/sign-in"),
  "Sign in with your development email.",
  "The website runs on localhost.",
  "Sign in with your development email to resume your saved step. On the last\nDocuments screen, select Continue to reach Review. Completed accounts open\nthe student profile. This launcher does not reset an existing account.\n\n",
);
write(
  instructions,
  notes
    .slice(0, notes.indexOf("Select the points circle"))
    .replace(
      "In Document package, choose Show to return to a requirement.\n",
      "",
    ) +
    read("scripts/document-package/launcher.txt", "utf8") +
    "\n\n" +
    notes.slice(notes.indexOf("Select several colleges")),
);
console.log("Built localhost client", dest);
