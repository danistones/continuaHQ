import { applicationFixture } from "./portalFixture.mjs";
import { api } from "../convex/_generated/api.js";
import { generic } from "../convex/intake.ts";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

async function paper(title, lines) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const b = await pdf.embedFont(StandardFonts.HelveticaBold);
  const f = await pdf.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.08, 0.13, 0.2),
    blue = rgb(0.07, 0.34, 0.71),
    muted = rgb(0.31, 0.37, 0.46);
  const draw = (text, x, y, size, font = f, color = ink) =>
    page.drawText(text, { x, y, size, font, color });
  const line = (y) =>
    page.drawLine({
      start: { x: 44, y },
      end: { x: 568, y },
      color: rgb(0.82, 0.85, 0.9),
      thickness: 0.75,
    });
  draw("CONTINUA   /   SAMPLE RECORD", 44, 738, 10, b, blue);
  draw("01   /   01", 515, 738, 10, b, muted);
  draw(title, 44, 685, 23, b);
  draw("Alex Example    /    Academic record", 44, 659, 13, f, muted);
  line(632);
  if (lines.length) {
    ["Course", "Title", "Units", "Grade"].forEach((v, i) =>
      draw(v, [44, 184, 454, 520][i], 606, 11, b, muted),
    );
    lines.forEach((l, i) => {
      line(594 - 38 * i);
      [l.code, l.title, String(l.units), l.grade].forEach((val, j) =>
        draw(val, [44, 184, 463, 532][j], 570 - i * 38, 12, j === 1 ? f : b),
      );
    });
  }
  if (title === "Harbor College")
    draw(
      "Degree conferred    /    Associate of Science, Allied Health    /    February 2025",
      44,
      492,
      12,
      b,
    );
  line(88);
  draw(
    "Synthetic training record     /     No student data",
    44,
    63,
    10,
    f,
    muted,
  );
  return pdf.save();
}
export async function evidenceFixture(t) {
  const f = await applicationFixture(t),
    { db, first, programId, clients, id, fileId } = f;
  const staff = clients[1];
  const { programRules } = await f.profile();
  const r = programRules.find((p) => p.id === generic);
  const release = JSON.stringify([r.cohort ?? "", r.revision, r.digest ?? ""]);
  const stamp = Date.parse("2026-12-28T18:30:00Z");
  const picks = ["science-anatomy", "science-physiology"].map((key, i) => ({
    program: generic,
    key,
    release,
    source: { collegeId: "123456", uploadedAt: stamp, index: i },
  }));
  await db.run(async (ctx) => {
    const { file, school } = await ctx.db.get(fileId);
    const store = async (name, courses = []) => {
      const bytes = await paper(name, courses);
      const storageId = await ctx.storage.store(
        new Blob([bytes], { type: "application/pdf" }),
      );
      return { storageId, size: bytes.length };
    };
    const courses = file.reading.record.courses;
    const names = [
      "Human Anatomy",
      "Human Physiology",
      "Microbiology",
      "English Composition",
      "Statistics",
    ];
    for (const [i, c] of courses.entries()) {
      c.title = names[i];
      c.grade = ["A", "B", "C", "A", "B"][i];
    }
    file.reading.record.total.points = 64;
    file.reading.record.awards = [];
    file.reading.pages = 1;
    file.uploadedAt = stamp;
    await ctx.db.patch(fileId, {
      file: { ...file, ...(await store(school, courses)) },
    });
    for (const [i, name] of ["Harbor College", "Valley College"].entries()) {
      const other = [
        {
          ...courses[0],
          campus: name,
          code: i ? "HIST 4" : "HLTH 3",
          title: i ? "History of Art" : "Health Professions",
          grade: "A",
        },
      ];
      await ctx.db.insert("transcripts", {
        studentId: id,
        school: name,
        collegeId: "99000" + i,
        awardExpected: !i,
        file: {
          ...file,
          ...(await store(name, other)),
          uploadedAt: stamp + (i + 1) * 86400000,
          name: name + ".pdf",
          reading: {
            ...file.reading,
            issuer: name,
            record: {
              kind: "college",
              courses: other,
              total: { units: 4, points: 16, page: 1 },
              awards: i
                ? []
                : [
                    {
                      title: "Allied Health",
                      field: "healthcare",
                      level: "AS",
                      date: "2025-02",
                      page: 1,
                    },
                  ],
            },
          },
        },
      });
    }
    for (const table of ["teasTranscripts", "supplementalDocuments"]) {
      for (const x of await ctx.db.query(table).collect()) {
        await ctx.db.patch(x._id, {
          file: {
            ...x.file,
            uploadedAt: stamp + 3 * 86400000,
            ...(await store(
              table === "teasTranscripts"
                ? "ATI TEAS 7    /    95%"
                : "Supporting document",
            )),
          },
        });
      }
    }
    await ctx.db.patch(id, {
      contactConsentAt: stamp,
      preferredFirstName: "Alex",
      sciencePicks: picks,
      responses: [{ program: generic, choices: ["degree"] }],
    });
    for (const m of await ctx.db.query("programMemberships").collect())
      if (m.programId === programId && m.role === "program_director")
        await ctx.db.patch(m._id, { displayName: "Maya Chen" });
  });
  await f.backfill();
  await first.mutation(api.records.setShared, { programId, enabled: true });
  await first.mutation(api.records.acknowledgeAccess, {
    programId,
    recordNotice: 2,
  });
  const row = (await f.pool(staff)).find((r) => r.name === "Alex Example");
  const target = { programId, row: row.id };
  return {
    ...f,
    staff,
    target,
    picks,
    review: (client = staff) =>
      client.query(api.applicantReview.profile, target),
    student: () => first.query(api.applicantReview.mine, {}),
    pdf: (key, purpose = "preview") =>
      staff.action(api.applicantReview.preview, { ...target, key, purpose }),
    event: (d, event, client = staff) =>
      client.mutation(api.applicantReview.reviewDocument, {
        ...target,
        revision: d.revision,
        version: d.version,
        event,
      }),
    determine: (d, input, client = staff) =>
      client.mutation(api.applicantReview.determineCourse, {
        ...target,
        revision: d.revision,
        version: d.version,
        input,
      }),
    select: (d, s) =>
      staff.mutation(api.applicantReview.save, {
        ...target,
        revision: d.revision,
        version: d.version,
        ...s,
      }),
  };
}
