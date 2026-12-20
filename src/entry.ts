// Keep the public site independent of every development provider.
if (/^\/demo\/?$/.test(location.pathname)) {
  history.replaceState(null, "", "/" + location.search + (location.hash || "#/staff/queue"));
}
void import("./main");
