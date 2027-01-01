import test from "node:test";
import assert from "node:assert/strict";
import { attendanceWorkbook } from "../src/sessions/workbook.ts";
const start = Date.parse("2026-12-28T21:00:00Z");
const session = {
  schoolCode: "long-beach-city-college",
  school: "Long Beach City College",
  name: "Nursing & Health <Test>",
  program: "Nursing",
  date: "2026-12-28",
  mode: "In person",
  place: "Room 1",
  startsAt: start,
  endsAt: start + 7200000,
};
const person = {
  firstName: "=1+2",
  lastName: "O’Neil",
  email: "student+test@example.test",
  phone: "+12345678888",
  source: "QR",
  at: start + 5400000,
  cohort: "Fall 2027",
  pathway: "ADN",
  snapshot: true,
  code: "DO_NOT_EXPORT",
  studentId: "NOT_PUBLIC",
};
const cases = [
  [],
  [person, { ...person, firstName: "Zoë", source: "Manual", snapshot: false }],
];
for (const people of cases)
  test(
    "Session Excel roster has " +
      people.length +
      " rows and only text cells for supplied values",
    async () => {
      const file = await attendanceWorkbook({ session, people });
      assert.equal(
        file.type,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      const bytes = await file.arrayBuffer();
      assert.equal(new DataView(bytes).getUint32(0, true), 0x04034b50);
      const text = await file.text();
      assert.ok(
        text.includes('autoFilter ref="A5:I' + (people.length + 5) + '"'),
      );
      assert.equal(text.match(/<row r=/g).length, people.length + 5);
      assert.match(text, /Nursing &amp; Health &lt;Test&gt;/);
      assert.match(text, /ySplit="5"/);
      assert.doesNotMatch(text, /<f>|DO_NOT_EXPORT|NOT_PUBLIC|externalLink/);
      if (people.length) {
        assert.match(
          text,
          /<c r="A6"[^>]+t="inlineStr"><is><t[^>]*>=1\+2<\/t>/,
        );
        assert.match(text, /Current profile/);
        assert.match(text, /Zoë/);
        assert.match(text, /\+12345678888/);
      }
    },
  );
