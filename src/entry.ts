import { authOrigin, localStudent, liveStudent } from "./authTarget";

const privateRoute = /^\/(student|sign-in|sign-up)(\/|$)/.test(
  location.pathname,
);
if (
  (localStudent && /^\/local\/?$/.test(location.pathname)) ||
  ((localStudent || liveStudent) && privateRoute)
) {
  if (liveStudent && location.origin !== authOrigin) {
    location.replace(
      authOrigin + location.pathname + location.search + location.hash,
    );
  } else {
    void import("./local");
  }
} else {
  if (/^\/demo\/?$/.test(location.pathname)) {
    history.replaceState(
      null,
      "",
      "/" + location.search + (location.hash || "#/staff/queue"),
    );
  }
  void import("./main");
}
