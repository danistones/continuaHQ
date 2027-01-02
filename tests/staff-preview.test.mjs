import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { build } from "esbuild";
import {
  seed,
  sampleRows,
  programs,
  demoCommands,
} from "../src/staff/fixture.ts";
import { initial, filterPool } from "../src/staff/model.ts";
import { ruleError, simulate } from "../convex/poolModel.ts";
test("filter combinations are exact and missing points always sort last", () => {
  const rows = filterPool(
    sampleRows,
    {
      ...initial,
      program: "adn",
      cohort: "term:Spring 2027",
      stage: "5",
      status: "Submitted",
      query: " brooks ",
    },
    "projected",
    true,
  );
  assert.deepEqual(
    rows.map((r) => r.name),
    ["Amelia Brooks"],
  );
  assert.ok(
    filterPool(sampleRows, { ...initial, cohort: "none" }, null, false).every(
      (r) => r.stage <= 2,
    ),
  );
  for (const desc of [true, false])
    assert.equal(
      filterPool(sampleRows, initial, "documented", desc).at(-1).score,
      null,
    );
  assert.equal(new Set(sampleRows.map((r) => r.stage)).size, 5);
});
test("draft simulator caps options and leaves published evidence unchanged", async () => {
  const data = seed(0),
    row = data.rules.criteria[3];
  assert.equal(simulate({ ...row, maximum: 3 }, [0, 1, 2]), 3);
  assert.equal(simulate(row, [0, 0]), 2);
  assert.equal(data.rules.published.length, 11);
  assert.equal(
    data.rules.published.reduce((v, r) => v + r.maximum, 0),
    100,
  );
  assert.equal(simulate({ ...row, mode: "chooseOne" }, [0, 1]), 2);
  assert.ok(ruleError([{ ...row, maximum: -1 }]));
  assert.ok(ruleError([{ ...row, maximum: NaN }]));
  let edited;
  await demoCommands(data, (d) => (edited = d)).saveRules({
    revision: 0,
    criteria: [{ ...row, maximum: 5 }],
  });
  assert.equal(edited.rules.revision, 1);
  assert.equal(edited.rules.published[3].maximum, 10);
  assert.equal(edited.rules.criteria[0].maximum, 5);
});
test("all staff roles get the same Spendix applicant table and program controls", async () => {
  const output = await build({
    stdin: {
      contents: `
 import {ReceiptCodes} from "./src/record/RecordIdentity";
 export const identity=(receipts,showProgram)=>render(<ReceiptCodes receipts={receipts} showProgram={showProgram}/>);
 import {TesterBanner} from "./src/patterns/TesterBanner";
 export const banner=tester=>render(<TesterBanner tester={tester}/>);
 import {InvitationDetails} from "./src/staff/StaffDirectory";
 export const invitation=(programs,row)=>render(<InvitationDetails program={programs[0]} pathways={programs.map(p=>p.name)} name={row.name} email={row.email} role={row.role}/>);
 import {AssignmentDetails} from "./src/staff/ProgramAccess";
 export const assignment=(programs,row)=>render(<AssignmentDetails programs={programs} row={row} edit={()=>{}}/>);
 import {Receipt, AccountSummary, DeletionImpact} from "./src/staff/Accounts";
 export const account=data=>render(<AccountSummary hit={{...data,ref:"DEMO0001",matched:"Email",status:"active"}} account={data} review={()=>{}}/>);
 export const receipt=row=>render(<Receipt row={row}/>);
 export const impact=count=>render(<DeletionImpact documents={count}/>);
 import {Workspace,OwnerLoading} from "./src/staff/Workspace";
 import {Details} from "./src/staff/Overview";
 import {summarize} from "./convex/metricSummary";
 export const loading=()=>render(<OwnerLoading tab="Overview" tools={<button>Lock dashboard</button>}/>);
 export const metrics=(runs)=>render(<Details report={{days:7, students:{total:12,completed:9,joined:4,finished:2,steps:[{step:"documents",count:3}]},usage:summarize(runs,{unit:"page",usd:0.01},true)}}/>);
 import {Principles} from "./src/Principles";
 import {Rules} from "./src/staff/Rules";
 import {Cohorts} from "./src/staff/Cohorts";
 import {CriterionFields} from "./src/staff/Criteria";
 export const cohorts=data=>render(<Cohorts data={data} preview/>);
 export const policy=row=>render(<CriterionFields row={row}/>);
 export const rules=data=>render(<Rules data={data}/>);
 import {renderToStaticMarkup as render} from "react-dom/server";
 export const screen=(data,rows,programs)=>render(<Workspace data={data} school="Sample" rows={rows} programs={programs} preview/>);
 export const admin=(data,rows,startTab="Staff")=>render(<Workspace startTab={startTab} data={{...data,me:"owner"}} directory={{programs:[{id:"adn",name:"Generic ADN",school:"Example College",institutionId:"school",department:"Nursing"}],canSend:true,rows}} school="Sample" rows={[]} programs={[]} />);
 export const principles=()=>render(<Principles preview/>);
 `,
      resolveDir: process.cwd(),
      loader: "tsx",
    },
    jsx: "automatic",
    write: false,
    bundle: true,
    platform: "node",
    packages: "external",
    format: "cjs",
    loader: { ".css": "empty" },
  });
  const mod = { exports: {} };
  const require = createRequire(import.meta.url);
  new Function("module", "exports", "require", output.outputFiles[0].text)(
    mod,
    mod.exports,
    require,
  );
  const { screen, principles, identity, banner } = mod.exports;
  const closed = {
    receipt: "sample01",
    created: 1000,
    state: "closed",
    clerkGone: true,
    provider: "review",
    retained: true,
    deliveredMail: true,
  };
  const receipt = mod.exports.receipt;
  const reviewed = receipt(closed);
  assert.match(reviewed, /Account deleted/);
  assert.match(reviewed, /Reducto hasn’t confirmed/);
  assert.match(reviewed, /Institutional records retained/);
  assert.match(reviewed, /Previously sent email/);
  assert.doesNotMatch(reviewed, /deployment operator|Deletion paused/);
  assert.doesNotMatch(receipt({ ...closed, provider: "clear" }), /Reducto/);
  assert.match(
    receipt({ ...closed, provider: "pending" }),
    /cleanup is in progress/,
  );
  for (const change of [
    { state: "pending" },
    { state: "review", issue: "hold" },
    { clerkGone: false },
  ])
    assert.doesNotMatch(receipt({ ...closed, ...change }), /Account deleted/);
  assert.match(
    receipt({ ...closed, state: "review", issue: "hold" }),
    /preservation hold/,
  );
  assert.equal(banner(false), "");
  assert.match(banner(true), /role="status">Tester account</);
  const account = {
    email: "long.account.name@college.example",
    role: "student",
    environment: "Production",
    created: Date.now(),
    profile: true,
    documents: 12,
    drafts: 3,
    submitted: 2,
    packets: 1,
    assignments: 0,
  };
  const summary = mod.exports.account(account);
  for (const [label, value] of [
    ["Documents", 12],
    ["Draft applications", 3],
    ["Submitted applications", 2],
    ["Signed packets", 1],
    ["Staff assignments", 0],
  ])
    assert.ok(summary.includes(`<dt>${label}</dt><dd>${value}</dd>`));
  assert.match(summary, /Account #DEMO0001/);
  assert.match(summary, /Review deletion/);
  assert.match(summary, /Grant Tester status/);
  const tester = { ...account, tester: true, submitted: 0, packets: 0 };
  assert.match(mod.exports.account(tester), /Reset test account/);
  assert.match(mod.exports.account(tester), /Remove Tester status/);
  assert.doesNotMatch(
    mod.exports.account({ ...tester, role: "staff" }),
    /Reset test account/,
  );
  assert.doesNotMatch(
    mod.exports.account({ ...tester, submitted: 1 }),
    /Reset test account/,
  );
  assert.doesNotMatch(summary, /Delete account/);
  const held = mod.exports.account({
    ...account,
    blocked: "Preservation hold",
  });
  assert.match(held, /Preservation hold/);
  assert.doesNotMatch(held, /Review deletion/);
  assert.match(mod.exports.impact(12), /Reducto/);
  assert.doesNotMatch(mod.exports.impact(0), /Reducto/);
  assert.match(mod.exports.impact(0), /Signed applications/);
  const latest = {
    code: "DEMO-LATE-0003",
    date: "2027-01-14",
    program: "Example Nursing",
  };
  const earlier = [
    { ...latest, code: "DEMO-ALSO-0002" },
    { ...latest, code: "DEMO-PAST-0001", date: "2027-01-13" },
  ];
  for (const studentView of [true, false]) {
    assert.equal(identity(undefined, studentView), "");
    assert.equal(identity([], studentView), "");
    const single = identity([latest], studentView);
    assert.match(single, /Session code/);
    assert.match(single, /DEMO-LATE-0003/);
    assert.match(single, /Jan 14, 2027/);
    assert.equal(single.includes(latest.program), studentView);
    assert.equal(identity([latest, ...earlier], studentView), single);
  }
  const loading = mod.exports.loading();
  assert.match(loading, /sw-shell" data-system="auton"/);
  assert.match(loading, /aria-busy="true"/);
  assert.doesNotMatch(loading, /Loading dashboard…/);
  const emptyMetrics = mod.exports.metrics([]);
  assert.match(emptyMetrics, /No reads recorded/);
  assert.doesNotMatch(emptyMetrics, /NaN|Infinity|stroke-dasharray=/);
  assert.doesNotMatch(emptyMetrics, /Needs attention/);
  const problems = mod.exports.metrics([
    {
      process: "teas",
      student: "synthetic",
      failed: true,
      cleanupFailed: true,
    },
  ]);
  for (const text of [
    "Needs attention",
    "Review failures",
    "Check cleanup",
    "Initial cleanup issues",
    "1 of 1 attempt",
  ])
    assert.ok(problems.includes(text), text);
  assert.doesNotMatch(problems, /Review step|Missing deletion receipts/);
  const partial = mod.exports.metrics([
    {
      process: "school",
      student: "synthetic",
      failed: true,
      cleanupFailed: false,
    },
    {
      process: "school",
      student: "synthetic",
      pages: 2,
      failed: false,
      cleanupFailed: false,
    },
  ]);
  assert.match(partial, /Partial spend estimate/);
  assert.match(partial, /1 of 2 reads priced/);
  assert.match(
    partial,
    /\$0.02 per student with reads, based on priced attempts/,
  );
  const analytics = mod.exports.metrics([
    {
      student: "synthetic",
      process: "school",
      pages: 3,
      duration: 500,
      failed: false,
      cleanupFailed: false,
    },
  ]);
  for (const value of [
    "75%",
    "$0.03",
    "$0.01 per page",
    "By student",
    "College transcripts",
    "Agent costs",
    "100%",
    "Successful reads",
    "Success rate",
  ])
    assert.ok(analytics.includes(value), value);
  const d = seed(0);
  const absent = { ...sampleRows[0], attendedOn: null };
  const noSession = screen(d, [absent], programs);
  const limited = {
    ...absent,
    recordAccess: "limited",
    score: null,
    reason: "Private",
  };
  const signed = { ...absent, recordAccess: "signed", packetId: "sample" };
  for (const [access, result] of [
    ["limited", limited],
    ["shared", absent],
    ["signed", signed],
  ]) {
    assert.deepEqual(
      filterPool(
        [limited, absent, signed],
        { ...initial, access },
        null,
        false,
      ),
      [result],
    );
  }
  assert.match(noSession, /<td data-label="Info session"><\/td>/);
  assert.deepEqual(
    filterPool([absent], { ...initial, attendance: "absent" }, null, false),
    [absent],
  );
  for (const m of d.members) {
    const html = screen({ ...d, me: m.id }, sampleRows, programs);
    assert.match(html, /sw-shell" data-system="auton" data-portal="staff"/);
    assert.match(html, /aria-label="Staff section"/);
    const nav = html.match(/<aside[^>]*class="sw-side".*?<\/aside>/s)[0];
    assert.doesNotMatch(nav, /Our principles|Activity|Session outcomes/);
    assert.match(nav, /aria-label="Sidebar width"/);
    assert.match(html, /aria-label="Record access"/);
    assert.doesNotMatch(html, /Admin section/);
    for (const phrase of [
      "Applicant pool",
      "Program rules",
      "Cohorts",
      "From files",
      "Projected",
      "Amelia Brooks",
      'data-slot="request-table"',
      "#/applicants/sample-1",
    ])
      assert.ok(html.includes(phrase), phrase);
    assert.doesNotMatch(
      html,
      /Assessments|Assign counselor|My caseload|People &amp; access|sw-school|Agent costs|Overview/,
    );
  }
  const { initialEntries } = await import("../src/staff/previewDirectory.ts");
  const entries = initialEntries([d, seed(1)]);
  const example = entries[0];
  const paths = example.pathwayIds.map((id, i) => ({
    id,
    institutionId: "one",
    school: "Example College",
    department: "Nursing",
    name: i ? "LVN to RN" : "Generic ADN",
  }));
  const invitation = mod.exports.invitation(paths, {
    ...example,
    role: "program_administrator",
  });
  for (const term of [
    example.name,
    example.email,
    "College",
    "Example College",
    "Program",
    "Nursing",
    "Pathways",
    "Generic ADN, LVN to RN",
    "Role",
    "Program administrator",
  ])
    assert.ok(invitation.includes(term), term);
  assert.doesNotMatch(invitation, /pc-box|Join your admissions team|oa-email/);
  const singlePath = mod.exports.invitation(paths.slice(0, 1), example);
  assert.match(singlePath, /<dt>Pathway<\/dt>/);
  assert.doesNotMatch(singlePath, /LVN to RN/);
  const sameName = mod.exports.invitation(
    [{ ...paths[0], name: "Nursing" }],
    example,
  );
  assert.equal(sameName.split("Nursing").length - 1, 1);
  assert.doesNotMatch(sameName, /<dt>Pathway/);
  const details = mod.exports.assignment(paths, example);
  for (const term of [
    "Example College",
    "Nursing",
    "Generic ADN · LVN to RN",
    "Role",
    "Active",
    "Last updated",
    "Change role",
    "Pause access",
  ])
    assert.ok(details.includes(term), term);
  assert.doesNotMatch(details, /pc-box|same permissions|Access change/);
  const paused = mod.exports.assignment(paths, { ...example, state: "paused" });
  assert.match(paused, /Restore access/);
  assert.doesNotMatch(paused, /Pause access/);
  const owner = mod.exports.admin(d, entries);
  assert.match(owner, /sw-shell" data-system="auton"/);
  assert.match(owner, /aria-label="Admin section"/);
  const nav = owner.match(/<aside[^>]*class="sw-side".*?<\/aside>/s)[0];
  assert.doesNotMatch(nav, /Our principles|Activity|Continua admin|Platform admin/);
  assert.match(nav, /aria-label="Collapse sidebar"/);
  assert.equal(owner.match(/<h1\b/g)?.length, 1);
  for (const label of [
    "Staff member",
    "Program co-director",
    "Invite staff",
    "Manage",
    "Filter access",
    "Filter roles",
    "Filter programs",
    "Program rules",
  ])
    assert.ok(owner.includes(label), label);
  assert.doesNotMatch(
    owner,
    /Assessments|Amelia Brooks|Applicant pool|View as staff|Preview email|Reset preview/,
  );
  const retired = mod.exports.admin(
    d,
    initialEntries([d, seed(1)]),
    "Assessments",
  );
  assert.match(retired, /<h1[^>]*>Overview/);
  assert.doesNotMatch(retired, /Assessments/);
  const rubric = mod.exports.rules(d);
  assert.match(rubric, /Science GPA/);
  assert.doesNotMatch(rubric, /Test this criterion/);
  assert.match(rubric, /Coursework counted/);
  assert.match(rubric, /Excluded course codes/);
  assert.match(rubric, /Requirements/);
  assert.match(rubric, /Grading scale/);
  assert.match(rubric, /100 possible points/);
  assert.match(rubric, /Save draft/);
  for (const member of d.members.filter((m) => m.role !== "program_director")) {
    assert.doesNotMatch(
      mod.exports.rules({ ...d, me: member.id }),
      /Save draft|Discard changes|Publish rules/,
    );
  }
  assert.doesNotMatch(mod.exports.cohorts(d), /Create cohort|Edit cohort/);
  assert.match(mod.exports.rules({ ...d, me: "owner" }), /Save draft/);
  const intakes = mod.exports.cohorts({ ...d, me: "owner" });
  assert.match(intakes, /Create cohort/);
  assert.match(intakes, /Fall 2027/);
  assert.match(intakes, /48/);
  assert.match(intakes, /Scheduled session/);
  assert.match(intakes, /seats held/);
  assert.doesNotMatch(
    intakes,
    /Mandatory session|Saved rules|Overlapping score ranges|ZIP list awaiting approval/,
  );
  const active = mod.exports.rules({
    ...d,
    me: "owner",
    activeRules: d.cohorts[0].snapshot,
    activeRevision: 0,
  });
  assert.match(active, /View active rules/);
  assert.doesNotMatch(active, /Later edits stay private/);
  for (const [i, label] of [
    [1, "Required courses"],
    [2, "Eligible fields"],
    [3, "Qualifying courses"],
    [4, "Attempt used"],
    [8, "Accepted letter writers"],
    [10, "Eligible ZIP codes"],
  ]) {
    const fields = mod.exports.policy(d.rules.criteria[i]);
    assert.ok(fields.includes(label), label);
    assert.doesNotMatch(fields, /Test this criterion/);
  }
  const page = principles();
  assert.match(page, /60–80% reduction/);
  assert.doesNotMatch(page, /15 minutes/);
});

test("offline admin account lookup includes tester accounts but cannot change records", async () => {
  const { previewAccounts } = await import("../src/staff/previewAccounts.ts");
  const lookup = previewAccounts([]);
  const all = await lookup("searchAccounts", {});
  const testers = await lookup("searchAccounts", { testersOnly: true });
  assert.ok(all.rows.length > testers.rows.length);
  assert.ok(testers.rows.length > 0 && testers.rows.every((row) => row.tester));
  const lookupByName = await lookup("searchAccounts", {
    text: testers.rows[0].name,
  });
  assert.equal(lookupByName.rows.length, 1);
  assert.equal(lookupByName.environment, "Preview");
  for (const action of ["resetTestAccount", "setTester", "confirmDeletion"])
    await assert.rejects(
      lookup(action, { userId: testers.rows[0].userId }),
      /disabled/,
    );
});
