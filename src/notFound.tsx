import { createRoot } from "react-dom/client";
import { AccessFrame } from "./auth/AccessFrame";
import { FormIntro, FormSurface } from "./patterns/Form";
import { Button } from "./ui";
import "./app.css";
import { hostPortal, primary } from "./portalRoutes";

function NotFound() {
  const portal = hostPortal(location.origin);
  return (
    <AccessFrame intent="sign-in">
      <div className="access-form text-center">
        <FormSurface>
          <div
            className="text-6xl font-semibold tracking-tight text-fu-accent-text"
            aria-label="Error 404"
          >
            404
          </div>
          <FormIntro title="Page not found">
            This link may be outdated. Check the address or head back to
            Continua.
          </FormIntro>
          <div className="grid gap-3">
            <Button size="lg" onClick={() => location.assign("/")}>
              {portal ? "Open " + portal + " portal" : "Go to homepage"}
            </Button>
            <a
              className="text-sm font-medium text-fu-accent-text"
              href={portal ? primary : "/sign-in"}
            >
              {portal ? "Visit Continua" : "Sign in"}
            </a>
          </div>
        </FormSurface>
      </div>
    </AccessFrame>
  );
}
document.title = "Page not found | Continua";
createRoot(document.getElementById("root")!).render(<NotFound />);
