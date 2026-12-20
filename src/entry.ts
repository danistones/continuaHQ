// Auth is isolated from both the public build and the demo's hash routes.
if (
  import.meta.env.DEV &&
  ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
  /^\/(?:local\/?|student\/?|sign-(?:in|up)(?:\/.*)?)$/.test(location.pathname)
) {
  void import("./local");
} else {
  if (/^\/demo\/?$/.test(location.pathname)) {
    history.replaceState(null, "", "/" + location.search + (location.hash || "#/staff/queue"));
  }
  void import("./main");
}
