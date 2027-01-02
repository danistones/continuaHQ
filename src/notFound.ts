import html from "../404.html?raw";
import "./notFound.css";

// Some URLs reach the app shell before the host or route can be checked.
// Reuse the static error document here, too. Never mount a second error UI.
const page = new DOMParser().parseFromString(html, "text/html");
document.title = page.title;
for (const meta of page.querySelectorAll<HTMLMetaElement>(
  'meta[name="robots"], meta[name="referrer"], meta[name="theme-color"]',
)) {
  document.head.querySelector(`meta[name="${meta.name}"]`)?.remove();
  document.head.append(meta);
}
document.getElementById("root")!.replaceChildren(page.querySelector("main")!);
