import { isPage } from "./pagePaths";
import { authOrigin, portal, localStudent, liveStudent } from "./authTarget";

const privateRoute = /^\/(student|staff|admin|sign-in|sign-up)(\/|$)/.test(
  location.pathname,
);
// Start the current illustration before the route's JS and CSS arrive.
const artwork = {
  "sign-in": "/clinical-path.webp",
  "sign-up": "/study-terrace.webp",
  "": "/quad.webp",
}[location.pathname.split("/")[1]];
if (!portal && artwork && !location.hash.startsWith("#/")) {
  const preload = document.createElement("link");
  preload.rel = "preload";
  preload.as = "image";
  preload.href = artwork;
  document.head.append(preload);
}
if (!isPage(location.pathname, portal === "student", localStudent)) {
  void import("./notFound");
} else if (/^\/(info-session|check-in)\/?$/.test(location.pathname)) {
  if (liveStudent && location.origin !== authOrigin)
    location.replace(authOrigin + location.pathname + location.hash);
  else if (!liveStudent && !localStudent) void import("./notFound");
  else if (location.pathname.startsWith("/info-session"))
    void import("./sessions/display");
  else void import("./local");
} else if (/^\/admin\/?$/.test(location.pathname)) {
  if (
    location.origin === "https://continua.sh" ||
    (import.meta.env.DEV && localStudent)
  )
    void import("./staff/OwnerPortal");
  else if (liveStudent) location.replace(authOrigin + "/admin");
  else void import("./notFound");
} else if (/^\/principles\/?$/.test(location.pathname)) {
  void import("./principlesPage");
} else if (portal && !/^\/(sign-in|sign-up)(\/|$)/.test(location.pathname)) {
  void import("./local");
} else if (
  (localStudent && /^\/local\/?$/.test(location.pathname)) ||
  ((localStudent || liveStudent) && privateRoute)
) {
  if (liveStudent && location.origin !== authOrigin) {
    location.replace(authOrigin + location.pathname + location.hash);
  } else {
    void import("./local");
  }
} else if (
  /^\/demo\/?$/.test(location.pathname) &&
  !/^#\/(student|staff|school)(\/|$)/.test(location.hash)
) {
  void import("./demo/entry");
} else {
  if (/^\/demo\/?$/.test(location.pathname)) {
    history.replaceState(null, "", "/" + location.search + location.hash);
  }
  void import("./main");
}
