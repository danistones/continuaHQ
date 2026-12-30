import { pageMarks } from "../documentPackage/highlights.ts";
import { rgb as tt, PDFDocument as Xn } from "pdf-lib";
import Pi from "@pdf-lib/fontkit";
import { zipSync as cO } from "fflate";
import { g as dg, V as vg } from "./pdf.worker.min.js";
import YT from "@fontsource/geist/files/geist-latin-400-normal.woff?url";
import JT from "@fontsource/geist/files/geist-latin-600-normal.woff?url";
const La = tt(0.13, 0.13, 0.13),
  Na = tt(0.12, 0.39, 0.68),
  Gi = tt(0.34, 0.36, 0.39),
  hO = tt(0.89, 0.9, 0.91),
  dO = tt(0.49, 0.3, 0.03),
  If = (t) =>
    t
      .normalize("NFC")
      .replace(/[^\p{L}\p{N} -]+/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 68)
      .trim() || "Document";
function Hi(t, e, { size: r, font: n }) {
  const i = [];
  let a = "";
  for (const o of t.replace(/[\u0000-\u001f]/g, " ").split(/\s+/)) {
    const s = a ? a + " " + o : o;
    if (n.widthOfTextAtSize(s, r) <= e) {
      a = s;
      continue;
    }
    (a && i.push(a), (a = ""));
    for (const u of o)
      (n.widthOfTextAtSize(a + u, r) > e && (i.push(a), (a = "")), (a += u));
  }
  return (a && i.push(a), i);
}
async function gO(t, e, r) {
  const n = await Xn.create();
  n.registerFontkit(Pi);
  const [i, a] = await Promise.all(
      [YT, JT].map(async (D) => {
        const L = await fetch(D);
        if (!L.ok) throw Error("Font");
        return n.embedFont(await L.arrayBuffer(), { subset: true });
      }),
    ),
    o = [t.plan.college, t.plan.name, t.plan.cohort]
      .filter(Boolean)
      .join(" \xB7 "),
    s = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
    u = "Continua - " + If(o);
  (n.setTitle("Admissions review \xB7 " + o), n.setAuthor("Continua"));
  const f = {};
  let c,
    h = 0,
    d = 0;
  const v = (D, L, V, q = 10, G = i, z = La) =>
      c.drawText(D, { x: L, y: 792 - V, size: q, font: G, color: z }),
    p = (D) =>
      c.drawLine({
        start: { x: 36, y: 792 - D },
        end: { x: 576, y: 792 - D },
        thickness: 0.65,
        color: hO,
      }),
    y = (D, L, V, q = 10, G = La) =>
      v(D, L - a.widthOfTextAtSize(D, q), V, q, a, G);
  function w(D) {
    ((c = n.insertPage(d++, [612, 792])),
      v("Continua", 36, 37, 14, a),
      y("ADMISSIONS REVIEW    /    STUDENT COPY", 576, 36, 8.5, Na),
      p(50),
      v(D, 36, 83, 21, a),
      (h = 103));
    for (const L of Hi(o, 540, { size: 11, font: a }))
      (v(L, 36, h, 11, a), (h += 14));
    for (const L of Hi(
      [
        t.student,
        t.revision === 0
          ? "Published reference guide"
          : t.revision
            ? "Revision " + t.revision
            : "Revision unavailable",
        s,
      ]
        .filter(Boolean)
        .join("   \xB7   "),
      540,
      { size: 9, font: i },
    ))
      (v(L, 36, h, 9, i, Gi), (h += 13));
    h += 9;
  }
  let S = "",
    P = [];
  function C(D, L = []) {
    ((S = D),
      (P = L),
      h > 660 && w(D),
      c.drawRectangle({
        x: 36,
        y: 792 - h - 25,
        width: 540,
        height: 25,
        color: tt(0.94, 0.97, 1),
      }),
      v(D, 44, h + 16, 10, a, Na),
      L.forEach((V, q) => y(V, 431 + 68 * q, h + 16, 9, Na)),
      (h += 25));
  }
  function M(D) {
    for (const L of Hi(D, 534, { font: i, size: 9.5 }))
      (h > 724 && w("Scope of review"),
        v(L, 39, h + 12, 9.5, i, Gi),
        (h += 13));
    h += 9;
  }
  function R(D, L, V, q = false) {
    const G = V.length > 1 ? 323 : 398,
      z = [
        ...Hi(D, G, { font: a, size: 10 }).map((K) => ({ s: K, head: true })),
        ...Hi(L, G, { font: i, size: 9 }).map((K) => ({ s: K, head: false })),
      ];
    function _() {
      const K = S;
      (w(K), C("Continued", P), (S = K));
    }
    (h + Math.min(630, z.length * 13 + 14) > 742 && _(),
      (h += 6),
      V.forEach((K, Y) =>
        y(K, V.length === 1 ? 566 : 431 + 68 * Y, h + 10, 9.5, q ? dO : La),
      ));
    for (const { s: K, head: Y } of z)
      (h + 19 > 742 && (_(), (h += 6)),
        v(K, 44, h + 10, Y ? 10 : 9, Y ? a : i, Y ? La : Gi),
        (h += 13));
    ((h += 6), p(h));
  }
  if ((w("Document package"), t.score)) {
    const D = t.score;
    ([
      ["From files", D.documented + " / " + D.maximum],
      ["Projected", D.projected + " / " + D.maximum],
      ["Open tasks", String(t.tasks.length)],
    ].forEach(([L, V], q) => {
      const G = 36 + q * 182;
      (c.drawRectangle({
        x: G,
        y: 792 - h - 56,
        width: 176,
        height: 56,
        color: tt(0.97, 0.975, 0.98),
      }),
        v(L, G + 11, h + 17, 9, i, Gi),
        v(V, G + 11, h + 41, 17, a, q === 0 ? Na : La));
    }),
      (h += 66),
      M(
        "Planning estimates under the selected program rules. From files counts documented matches. Projected includes self-reported selections and the assumptions below. Review means credit is unresolved. Only the college can confirm eligibility, equivalency and final points.",
      ),
      C("Estimated points by criterion", ["Files", "Projected", "Max"]));
    for (const L of t.scores) {
      const V = [L.summary, L.explanation, ...new Set(L.basis)].filter(Boolean);
      R(
        L.title,
        [...new Set(V)].join(" \xB7 "),
        [
          L.documented === null ? "Review" : String(L.documented),
          L.projected === null ? "Review" : String(L.projected),
          String(L.maximum ?? "\u2014"),
        ],
        L.documented === null,
      );
    }
  } else
    M(
      t.criteriaKnown
        ? "No numeric estimate is available for this program. Confirm the applicable selection method with the college."
        : "Program requirements are unavailable. This inventory cannot establish application readiness.",
    );
  if (((h += 10), t.tasks.length)) {
    C("Before applying");
    for (const D of t.tasks)
      R(
        D.title,
        [D.action, ...(D.details ?? [])].join(" \xB7 "),
        ["Open"],
        true,
      );
    h += 12;
  }
  C("Requirement review");
  for (const D of t.items) {
    const L =
      D.source === void 0
        ? ""
        : t.files[D.source]?.id + (D.page ? " p. " + D.page : "");
    R(
      D.title,
      [L, D.detail].filter(Boolean).join(" \xB7 "),
      [D.status],
      D.status === "Missing" || D.status === "Needs attention",
    );
  }
  ((h += 12),
    h + 100 + 38 * t.files.length > 735 &&
      t.files.length < 13 &&
      w("Evidence and sources"),
    C("Evidence index"),
    t.files.length || M("No readable supporting files are included."));
  for (const D of t.files)
    R(
      D.title,
      D.folder +
        " \xB7 Uploaded " +
        new Date(D.row.file.uploadedAt).toISOString().slice(0, 10),
      [D.id],
    );
  ((h += 10),
    M(
      "Satisfied indicates a match to the stated requirement in this snapshot. Verify original documents, grades, applicable dates and any college-specific conditions before assigning points. This student copy does not establish authenticity or constitute a submitted application.",
    ),
    t.files.length &&
      M(
        "Source pages follow in evidence order. The ZIP contains the corresponding original files. Use the originals to inspect signatures, fine print or any discrepancy with a rendered page.",
      ));
  let I = 0;
  for (const D of t.files) {
    r("Adding " + D.id + " of " + t.files.length + "\u2026");
    const L = new Uint8Array(await e(D.row));
    ((I += L.byteLength),
      (f[u + "/" + If(D.folder) + "/" + D.id + " - " + If(D.title) + ".pdf"] =
        L));
    const V = dg({
      data: L.slice(),
      useWorkerFetch: false,
      useWasm: false,
      disableFontFace: true,
      verbosity: vg.ERRORS,
      maxImageSize: 24e6,
    });
    try {
      const q = await V.promise;
      if (!q.numPages || q.numPages > 40) throw Error("Source");
      for (let G = 1; G <= q.numPages; G++) {
        const z = await q.getPage(G),
          _ = z.getViewport({ scale: 1 }),
          K = z.getViewport({ scale: 1750 / Math.max(_.width, _.height) }),
          Y = document.createElement("canvas");
        ((Y.width = Math.ceil(K.width)),
          (Y.height = Math.ceil(K.height)),
          await z.render({ canvas: Y, viewport: K, background: "#ffffff" })
            .promise);
        const Z = await new Promise((xe, Te) =>
          Y.toBlob(
            (Oe) => (Oe ? xe(Oe) : Te(Error("Render"))),
            "image/jpeg",
            0.91,
          ),
        );
        if (((Y.width = Y.height = 0), (I += Z.size), I > 140 * 1024 * 1024))
          throw Error("size");
        const oe = await n.embedJpg(await Z.arrayBuffer());
        ((c = n.addPage([612, 792])), v(D.id, 24, 25, 10, a, Na));
        const le = Hi(D.title, 446, { font: a, size: 9 });
        (le.forEach((xe, Te) => v(xe, 54, 25 + 11 * Te, 9, a)),
          y(G + " / " + q.numPages, 588, 25, 9));
        const ye = 714 - Math.max(0, le.length - 1) * 11,
          ce = Math.min(564 / oe.width, ye / oe.height);
        c.drawImage(oe, {
          x: (612 - oe.width * ce) / 2,
          y: 40 + (ye - oe.height * ce) / 2,
          width: oe.width * ce,
          height: oe.height * ce,
        });
        const marks = await pageMarks(z, D.marks ?? []);
        z.cleanup();
        for (const { box } of marks)
          if (box) {
            const width = oe.width * ce,
              height = oe.height * ce;
            c.drawRectangle({
              x: (612 - width) / 2 + box.left * width,
              y: 40 + (ye - height) / 2 + (1 - box.top - box.height) * height,
              width: box.width * width,
              height: box.height * height,
              color: tt(1, 0.86, 0.18),
              opacity: 0.39,
              blendMode: "Multiply",
            });
          }
        if (marks.length) {
          const unclear = marks
            .filter((m) => !m.box)
            .map((m) => m.pick.course.code)
            .join(", ");
          const label = unclear
            ? "Selected science coursework   /   Verify row on this page: " +
              unclear
            : "Yellow highlight   /   Science coursework selected by the student";
          v(Hi(label, 552, { font: i, size: 8 })[0], 30, 746, 8, i, Gi);
        }
      }
    } finally {
      await V.destroy();
    }
  }
  const B = n.getPages();
  return (
    B.forEach((D, L) => {
      ((c = D),
        p(751),
        v(
          "Private student record    /    " +
            (L < d ? "For college review" : "Evidence copy") +
            "    /    Continua",
          36,
          770,
          8.5,
          i,
          Gi,
        ),
        y(L + 1 + " / " + B.length, 576, 770, 9, Gi));
    }),
    r("Finishing ZIP\u2026"),
    (f[u + "/00 - Admissions review.pdf"] = await n.save()),
    { name: u + ".zip", bytes: new Uint8Array(cO(f, { level: 0 })).buffer }
  );
}
export { gO as makePackage };
