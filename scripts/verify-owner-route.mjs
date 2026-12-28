// Verify browser preflight and a signed-out request, without using an admin
// code, consuming a failed attempt, reading a record, or opening a session.
export async function verifyOwnerRoute(target, send = fetch, route = "owner") {
  const origin = new Map([
    ["kindred-shark-107", "https://continua.sh"],
    ["abundant-crocodile-963", "http://localhost:3000"],
  ]).get(target);
  if (!origin) throw new Error("Unknown Continua deployment.");
  const url = "https://" + target + ".convex.site/" + route;
  const run = (method, headers, body) =>
    send(url, {
      method,
      redirect: "error",
      headers: { Origin: origin, ...headers },
      body,
      signal: AbortSignal.timeout(15000),
    });
  const pre = await run("OPTIONS", {
    "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers": "content-type",
  });
  if (
    !pre.ok ||
    pre.headers.get("access-control-allow-origin") !== origin ||
    !/\bPOST\b/i.test(pre.headers.get("access-control-allow-methods") ?? "") ||
    !/\bcontent-type\b/i.test(
      pre.headers.get("access-control-allow-headers") ?? "",
    )
  )
    throw Error(
      "Admin preflight failed on " + target + " (HTTP " + pre.status + ").",
    );
  const response = await run(
    "POST",
    { "Content-Type": "application/json" },
    JSON.stringify({ op: "directory" }),
  );
  if (
    response.status !== 401 ||
    response.headers.get("access-control-allow-origin") !== origin
  )
    throw Error(
      "Admin endpoint readiness failed on " +
        target +
        " (HTTP " +
        response.status +
        ").",
    );
}
