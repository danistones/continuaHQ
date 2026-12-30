import { ConvexClient as Q } from "convex/browser";
import { api as C } from "../../../convex/_generated/api";
import * as m from "react";
function V(n) {
  const e = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
    .formatRange(new Date(n.opens), new Date(n.closes))
    .replace(/\s*–\s*/g, "–");
  return (n.name ? n.name + " · " : "") + "Applications " + e;
}
let g, x;
const y = () => (x ??= new Q(import.meta.env.VITE_CONVEX_URL));
async function P(n, e, t) {
  const r = y();
  if (!e) throw Error("Unavailable guide");
  const i = e.catalogVersion,
    s =
      g?.version === i
        ? g.rows
        : await r.query(C.guides.catalog, {
            slug: n,
            version: i,
            ...(t ? { cohort: t } : {}),
          });
  if (!s) throw Error("Catalog changed");
  g = { version: i, rows: s };
  const a = {
    index: Object.fromEntries(
      s.map(({ college: l, subjects: u }) => [
        l,
        Object.fromEntries(u.map((c) => [c.descriptor, c.approvals])),
      ]),
    ),
    guidance: e.guidance,
    school: e.program.school,
    pathName: e.program.paths[0].name,
  };
  return { program: e.program, sources: e.sources, catalog: a };
}
function L(n, e) {
  const [t, r] = m.useState({ slug: n, cohort: e });
  return (
    m.useEffect(() => {
      if (!n) return;
      let i = 0;
      const s = () => {
          (i++, r({ slug: n, cohort: e, error: !0 }));
        },
        o = y().onUpdate(
          C.guides.get,
          { slug: n, ...(e ? { cohort: e } : {}) },
          (a) => {
            const l = ++i;
            P(n, a, e).then(
              (u) => {
                l === i && r({ slug: n, cohort: e, guide: u });
              },
              () => {
                l === i && s();
              },
            );
          },
          s,
        );
      return () => {
        (i++, o());
      };
    }, [n, e]),
    t.slug === n && t.cohort === e ? t : { slug: n, cohort: e }
  );
}
function W(n, e, t, r) {
  const { guide: i, error: s } = L(e, r);
  if (!i) return { error: s };
  const o = i.program.paths[0];
  return i.program.schoolCode + ":" + o.code !== n ||
    !i.catalog.guidance?.scoring
    ? { error: !0 }
    : o.digest !== t || (r && o.cohort !== r)
      ? { error: !0 }
      : { guide: i };
}
export { V as a, L as b, y as p, W as u };
