import { documentHolder, programHistory } from "./documentFacts.ts";
import { supplemental } from "../../convex/intake.ts";
import {
  parseLayout,
  scheduleHeader,
} from "../../program-review/transcript.mjs";
import { validateReading, type Reading } from "../../convex/readings.ts";

export const proofLabels = {
  veteran: "Honorable discharge",
  dependent: "Benefits form",
  hours: "Volunteer hours",
  foster: "Foster verification",
  language: "Language letter",
  financial: "Financial aid form",
  disability: "Supporting letter",
  repeat: "Prior application",
  school: "High school record",
  certificate: "Credential",
  license: "LVN license",
};
export const unreadable: Reading = {
  pages: 0,
  method: "unreadable",
  clues: [],
};

export function interpret(
  pages: string[],
  slot: string,
  ocr: boolean,
): Reading {
  const result: Reading = {
    method: ocr ? "ocr" : "text",
    pages: pages.length,
    clues: [],
  };
  const holder = documentHolder(pages);
  if (holder) result.holder = holder;
  if (slot === "school") {
    result.history = programHistory(pages);
  }
  if (slot !== "supplemental" || pages.some((p) => scheduleHeader.test(p))) {
    try {
      const a = parseLayout(pages.join("\f"), [], undefined, true);
      if (
        (a.kind === "schedule") === (slot === "supplemental") &&
        (a.kind === "teas") === (slot === "teas") &&
        (a.courses.length || a.awards?.length || a.exams?.length || a.total)
      )
        result.record = a;
    } catch {
      /* Unsupported headers or conflicting totals require follow-up. */
    }
  } else {
    for (const [index, content] of pages.entries()) {
      const page = index + 1;
      const text = content.replace(/\s+/g, " ");
      if (
        /\bcertificat(?:e|ion)\b/i.test(text) &&
        /\b(?:completed|completion|awarded|issued|passed)\b/i.test(text) &&
        !/\b(?:not completed|incomplete|in progress|pending|registration)\b/i.test(
          text,
        )
      ) {
        const provider = content
          .match(
            /^\s*(?:provider|issued by|institution):\s*([^\n]{2,100})$/im,
          )?.[1]
          ?.trim()
          .replace(/\s+/g, " ");
        const title = content
          .match(
            /^\s*(?:course(?: title)?|training|program title):\s*([^\n]{2,120})$/im,
          )?.[1]
          ?.trim()
          .replace(/\s+/g, " ");
        result.completion ??= {
          ...(title ? { title } : {}),
          page,
          ...(provider ? { provider } : {}),
        };
        for (const course of supplemental) {
          const pattern =
            course === "Introduction to nursing"
              ? "intro(?:duction)? to nursing"
              : course;
          if (
            new RegExp("\\b" + pattern + "\\b", "i").test(text) &&
            !result.certificates?.some((c) => c.course === course)
          )
            (result.certificates ??= []).push({ course, page });
        }
      }
      function found(kind: keyof typeof proofLabels, hours?: number) {
        if (!result.clues.some((c) => c.kind === kind))
          result.clues.push({
            kind,
            page,
            ...(hours === undefined ? {} : { hours }),
          });
      }
      if (
        /\bDD[\s-]*(?:form\s*)?214\b/i.test(text) &&
        /\bhonorable\b/i.test(text) &&
        !/\b(under|other than|not)\s+honorable/i.test(text)
      )
        found("veteran");
      if (/\b(?:DVA|Cal\s?Vet)\b/i.test(text)) found("dependent");
      if (/foster (?:care|youth)/i.test(text) && /verif|court/i.test(text))
        found("foster");
      if (/\bFAFSA\b|Free Application for Federal Student Aid/i.test(text))
        found("financial");
      if (/\bDSPS\b|disability verification/i.test(text)) found("disability");
      if (
        /\b(?:LVN|Licensed Vocational Nurse)\b/i.test(text) &&
        /licen[cs]e/i.test(text)
      )
        found("license");
      if (
        /certificate|certification/i.test(text) &&
        /certified nursing assistant|emergency medical technician|certified medical assistant/i.test(
          text,
        ) &&
        /issued|awarded|granted/i.test(text)
      )
        found("certificate");
      if (
        !/\b(?:sample|template|not awarded|not a diploma|no diploma|did not (?:pass|graduate)|not (?:yet )?graduated|request (?:for|form)|diploma request|transcript request|pending|practice test|application for|preparation course)\b/i.test(
          text,
        ) &&
        ((/\b(?:high school|secondary school) (?:(?:official|unofficial|academic) )?transcript\b/i.test(
          text,
        ) &&
          /\b(?:grade|cumulative|graduat\w*|credit\w*|GPA|course|diploma)\b/i.test(
            text,
          )) ||
          (/\b(?:high school|secondary school)\b/i.test(text) &&
            /\b(?:diploma|graduated|graduation)\b/i.test(text) &&
            /\b(?:certif\w*|awarded|presented|granted|graduated|completed|conferred|issued)\b/i.test(
              text,
            )) ||
          (/\b(?:GED|HiSET|high school equivalency|general educational development)\b/i.test(
            text,
          ) &&
            /\b(?:passed|diploma|certificate|awarded|conferred|issued)\b/i.test(
              text,
            )))
      )
        found("school");
      if (/fluen(?:cy|t)/i.test(text) && /health\s?care|clinical/i.test(text))
        found("language");
      if (
        /LBCC|Long Beach City College/i.test(text) &&
        /\bADN\b/i.test(text) &&
        /application (?:receipt|confirmation)/i.test(text)
      )
        found("repeat");
      if (
        /\bvolunteer(?:ed|ing)?\b/i.test(text) &&
        !/\bcommunity service\b/i.test(text)
      ) {
        const totals = [
          ...text.matchAll(
            /\b(?:completed|total(?: of)?|documented)\s*:?\s*(\d{1,4})\s+(?:volunteer\s+)?(?:hrs|hours)\b/gi,
          ),
        ];
        const tagged = text.match(
          /\b(?:total (?:volunteer |service )?hours|volunteer hours)\s*:\s*(\d{1,4})\b/i,
        );
        if (totals.length === 1) found("hours", Number(totals[0][1]));
        else if (!totals.length && tagged) found("hours", Number(tagged[1]));
      }
    }
  }
  try {
    validateReading(result, slot);
    return result;
  } catch {
    return unreadable;
  }
}
