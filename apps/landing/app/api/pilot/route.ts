import { PREVIEW_MESSAGE, validatePilot } from "@/lib/pilot";

export const PILOT_PREVIEW = {
  accepted: false,
  preview: true,
  message: PREVIEW_MESSAGE,
} as const;

const hits = new Map<string, { count: number; reset: number }>();

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  return ip.slice(0, 80);
}

function tooMany(request: Request) {
  const now = Date.now();
  const key = clientKey(request);
  const row = hits.get(key);
  if (!row || now > row.reset) {
    if (hits.size > 500) hits.clear();
    hits.set(key, { count: 1, reset: now + 60_000 });
    return false;
  }
  row.count += 1;
  return row.count > 8;
}

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return Response.json(
      { accepted: false, error: "This inquiry was blocked." },
      { status: 403 },
    );
  }

  if (tooMany(request)) {
    return Response.json(
      { accepted: false, error: "Too many checks. Wait a minute and try again. Nothing was sent." },
      { status: 429 },
    );
  }

  const length = Number(request.headers.get("content-length") || 0);
  if (length > 8_000) {
    return Response.json(
      { accepted: false, errors: { form: "That inquiry is too long." } },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 8_000) {
      return Response.json(
        { accepted: false, errors: { form: "That inquiry is too long." } },
        { status: 413 },
      );
    }
    body = JSON.parse(raw);
  } catch {
    return Response.json(
      { accepted: false, errors: { form: "Submit the inquiry as a form." } },
      { status: 400 },
    );
  }

  const result = validatePilot(body);
  if (!result.ok) {
    return Response.json({ accepted: false, errors: result.errors }, { status: 400 });
  }

  return Response.json(PILOT_PREVIEW);
}
