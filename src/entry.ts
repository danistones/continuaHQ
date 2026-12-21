import { authOrigin, portal, localStudent, liveStudent } from "./authTarget";

const privateRoute = /^\/(student|staff|sign-in|sign-up)(\/|$)/.test(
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
if (portal && !/^\/(sign-in|sign-up)(\/|$)/.test(location.pathname)) {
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
