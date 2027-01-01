import { GridPending } from "../auth/SessionPending";
import { useMemo } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { selectedPlans, type Plan } from "../../convex/intake";
import { usePlanGuide, type Guide } from "../../program-review/useGuide";
import { Icon, Badge } from "../ui";
import { SourceInfo } from "./DocumentReading";
import { confirmedRecords } from "./confirmed";
import { compareSaved } from "./estimate";
import { reviewItems } from "./reviewItems";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
type Props = {
  profile: Profile;
  checks: Profile["checks"];
  track?: (program: string, criterion: string) => void;
};
type GroupProps = Props & { plan: Plan; multiple: boolean };
const points = (n: number) => n + (n === 1 ? " pt" : " pts");

export default function CollegeReview(props: Props) {
  const plans = selectedPlans(props.profile.draft, props.profile.programRules);
  const hasGrades = props.profile.documents.some(({ file }) =>
    file?.reading?.record?.courses.some((c) => c.grade),
  );
  return plans
    .filter(
      (p) =>
        (p.guideSlug && hasGrades) ||
        props.checks.some((c) => c.program === p.id),
    )
    .map((plan) =>
      plan.guideSlug ? (
        <ScoredReview
          {...props}
          plan={plan}
          slug={plan.guideSlug}
          multiple={plans.length > 1}
          key={plan.id}
        />
      ) : (
        <Groups
          {...props}
          plan={plan}
          multiple={plans.length > 1}
          key={plan.id}
        />
      ),
    );
}

function ScoredReview({ slug, ...props }: GroupProps & { slug: string }) {
  const { plan } = props;
  const { guide, error } = usePlanGuide(
    plan.id,
    slug,
    plan.digest,
    plan.cohort,
  );
  if (!guide && !error) return <GridPending label="Checking program points" />;
  return <Groups {...props} guide={guide} />;
}

function Groups({
  profile,
  checks,
  plan,
  multiple,
  guide,
  track,
}: GroupProps & { guide?: Guide }) {
  const result = useMemo(() => {
    if (!guide) return;
    const { files, choices } = confirmedRecords(profile, plan.id);
    try {
      return compareSaved(
        guide.program.paths[0],
        files,
        choices,
        guide.catalog,
        undefined,
        plan.id,
      );
    } catch {
      return null;
    }
  }, [guide, profile, plan.id]);
  const groups = reviewItems(profile, plan, checks, result);
  const count = groups.reduce((n, g) => n + g.rows.length, 0);
  if (!count) return null;
  const college = guide?.catalog.guidance?.shortName ?? plan.college;
  return (
    <details className="evidence-set" data-group="college">
      <summary>
        <Icon name="BuildingBankBulk" size={18} />
        {multiple
          ? college + " · " + plan.name + " review"
          : "College review when you apply"}
        <span>{count}</span>
        <Icon name="chevron-right" size={16} />
      </summary>
      <p>
        {result?.possible
          ? "Included points count toward your estimate. Possible points need college approval."
          : "The college confirms eligibility when you apply."}
      </p>
      <section className="college-review">
        {!multiple && (
          <h4>
            {college} · {plan.name}
          </h4>
        )}
        {plan.guideSlug && !result?.possible && (
          <p>Points unavailable. You can still review your files.</p>
        )}
        {groups.map((group) => {
          const canTrack = group.available && track;
          return (
            <section className="review-criterion" key={group.key}>
              <div className="review-criterion-head">
                {canTrack ? (
                  <button
                    type="button"
                    onClick={() => track(plan.id, group.key)}
                    aria-label={
                      "Track points for " + group.title + " · " + plan.name
                    }
                  >
                    {group.title} <Icon name="chevron-right" size={14} />
                  </button>
                ) : (
                  <strong>{group.title}</strong>
                )}
                <div>
                  {group.scored && (
                    <Badge tone={group.included ? "positive" : "neutral"}>
                      {points(group.included)} included
                    </Badge>
                  )}
                  {!!group.possible && (
                    <Badge tone="warning">
                      {points(group.possible)} possible
                    </Badge>
                  )}
                  {!!group.ceiling && (
                    <Badge tone="neutral">Up to {points(group.ceiling)}</Badge>
                  )}
                  {group.atLimit && <Badge>Limit reached</Badge>}
                </div>
              </div>
              <ul>
                {group.rows.map(({ check, references, note }) => {
                  const info = references.map(
                    (r) => r.name + (r.page ? " · p. " + r.page : ""),
                  );
                  const source = references[0];
                  return (
                    <li key={check.key}>
                      <span>
                        {check.title.split(" · ")[0]}
                        {note && <small>{note}</small>}
                        {group.hours && <small>{group.hours}</small>}
                      </span>
                      {source ? (
                        <span className="review-source">
                          <Icon name="FileTypePdfBulk" size={15} />
                          <span>
                            {source.label}
                            {references.length > 1
                              ? " +" + (references.length - 1)
                              : source.page && " · p. " + source.page}
                          </span>
                          <SourceInfo
                            label={check.title + " source"}
                            text={
                              <>
                                {check.detail && <div>{check.detail}</div>}
                                {info.map((line, i) => (
                                  <div key={i}>{line}</div>
                                ))}
                              </>
                            }
                          />
                        </span>
                      ) : (
                        <span className="review-source">
                          {check.key === "location"
                            ? "Home ZIP code"
                            : "College confirmation"}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </section>
    </details>
  );
}
