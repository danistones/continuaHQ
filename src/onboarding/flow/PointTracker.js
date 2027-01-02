import {useReviewedProgram} from "../../record/ProgramFeedback";
import { GridPending } from "../../auth/SessionPending";
import { j as i } from "./BrandMark.js";
import { a as l } from "./paginated_query_client.js";
import { a as h } from "./intake.js";
import { d as f } from "./local.js";
import { u as y } from "./useGuide.js";
import { a as j, P as x } from "./PointsWorkspace.js";
import { e as P } from "./use_queries.js";

/* empty css            */

function it({
  profile: r,
  initialPlan: o,
  initialCriterion: e,
  home: s,
  documents: m,
}) {
  return i.jsx(j, {
    initialPlan: o,
    plans: h(r.draft, r.programRules),
    home: s,
    children: (t) =>
      t.guideSlug
        ? i.jsx(v, {
            profile: r,
            documents: m,
            program: t.id,
            initialCriterion: t.id === o ? e : void 0,
            slug: t.guideSlug,
            digest: t.digest,
            cohort: t.cohort,
          })
        : i.jsx("p", {
            className: "pt-empty",
            children:
              t.method === "lottery"
                ? "This program uses a lottery. There are no points to track."
                : t.method === "gpa"
                  ? "This pathway uses GPA groups. It has no point total."
                  : "A verified scoring guide isn’t available for this pathway yet.",
          }),
  });
}
function v({
  profile: r,
  program: o,
  initialCriterion: e,
  slug: s,
  digest: m,
  cohort: t,
  documents: u,
}) {
  const reviewed=useReviewedProgram(o,t);
  const { guide: a, error: n } = y(o, s, m, t),
    c = P(l.transcripts.preview);
  if (!a && !n) return i.jsx(GridPending, { label: "Loading the scoring guide" });
  if (!a)
    return i.jsx("p", {
      role: "status",
      className: "pt-empty",
      children: "Scoring guide unavailable. Try again later.",
    });
  const { files: p, choices: g } = f(r, o);
  return i.jsx(x, {
    guide: a, reviewed, digest:m,
    initialCriterion: e,
    files: p,
    choices: g,
    documents: u,
    loadFile: (d) => c({ target: p[d].target, uploadedAt: p[d].uploadedAt }),
  });
}
export { it as default };
