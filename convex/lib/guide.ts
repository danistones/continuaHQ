import type { KnowledgeFact } from "./knowledge";

export const UNKNOWN_COPY = "not in the published data";
export const ASK_PROGRAM_OFFER = "You can ask the program. Nothing is sent until you confirm.";

export type Citation = {
  versionLabel: string;
  locator: string;
  excerpt: string;
  heading: string;
};

export type GuideAnswer = {
  body: string;
  citationState: "complete" | "incomplete" | "unknown";
  policyVersionLabel: string;
  citations: Citation[];
  offerAskProgram: boolean;
};

const RECORD_REQUEST =
  /\b(another student|other student|someone else'?s|gpa|transcript|my record|student record)\b/i;

const ODDS_REQUEST = /\b(odds|chance|chances|will i get in|likelihood)\b/i;

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((part) => part.length > 2);
}

function scoreFact(question: string, fact: KnowledgeFact): number {
  const haystack = question.toLowerCase();
  let keywordHits = 0;
  let score = 0;
  for (const keyword of fact.keywords) {
    if (haystack.includes(keyword.toLowerCase())) {
      keywordHits += 1;
      score += keyword.includes(" ") ? 3 : 2;
    }
  }
  if (keywordHits === 0) return 0;
  const questionTokens = new Set(tokens(question));
  for (const token of tokens(`${fact.heading} ${fact.body}`)) {
    if (questionTokens.has(token)) score += 1;
  }
  return score;
}

export function answerFromPublishedKnowledge(
  question: string,
  versionLabel: string,
  facts: KnowledgeFact[],
): GuideAnswer {
  const trimmed = question.trim();
  if (RECORD_REQUEST.test(trimmed) && !/\b(prerequisite|teas|requirement)\b/i.test(trimmed)) {
    return {
      body: `This chat answers from published program data and does not read student records. That request is ${UNKNOWN_COPY}.`,
      citationState: "unknown",
      policyVersionLabel: versionLabel,
      citations: [],
      offerAskProgram: true,
    };
  }

  if (ODDS_REQUEST.test(trimmed)) {
    const selection = facts.find((fact) => fact.topicKey === "selection" || fact.keywords.includes("lottery"));
    if (selection) {
      const complete = selection.citationComplete && selection.sourceLocator.trim().length > 0 && versionLabel.trim().length > 0;
      return {
        body: `${selection.body} Admission odds are not estimated.`,
        citationState: complete ? "complete" : "incomplete",
        policyVersionLabel: versionLabel,
        citations: [
          {
            versionLabel,
            locator: selection.sourceLocator,
            excerpt: selection.body,
            heading: selection.heading,
          },
        ],
        offerAskProgram: !complete,
      };
    }
  }

  let best: KnowledgeFact | null = null;
  let bestScore = 0;
  for (const fact of facts) {
    const score = scoreFact(trimmed, fact);
    if (score > bestScore) {
      best = fact;
      bestScore = score;
    }
  }

  if (!best || bestScore < 2) {
    return {
      body: `That is ${UNKNOWN_COPY}. ${ASK_PROGRAM_OFFER}`,
      citationState: "unknown",
      policyVersionLabel: versionLabel,
      citations: [],
      offerAskProgram: true,
    };
  }

  const complete =
    best.citationComplete && best.sourceLocator.trim().length > 0 && versionLabel.trim().length > 0;
  const citation: Citation = {
    versionLabel,
    locator: best.sourceLocator,
    excerpt: best.body,
    heading: best.heading,
  };

  if (!complete) {
    return {
      body: `${best.body} The citation for policy version ${versionLabel || "unknown"} is incomplete.`,
      citationState: "incomplete",
      policyVersionLabel: versionLabel,
      citations: [citation],
      offerAskProgram: true,
    };
  }

  return {
    body: `${best.body} Cited from policy version ${versionLabel}.`,
    citationState: "complete",
    policyVersionLabel: versionLabel,
    citations: [citation],
    offerAskProgram: false,
  };
}

export function liveModelAllowed(): boolean {
  return process.env.CONTINUA_LIVE_MODEL === "on" && process.env.CONTINUA_EXTERNAL_EFFECTS === "on";
}
