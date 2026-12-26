import { createRoot } from "react-dom/client";
import { liveStudent } from "../src/authTarget";
import { comparisonURL } from "../src/guideRoutes";
import { BridgeGuide } from "./BridgeGuide";
import { LiveGuide } from "./LiveGuide";

const slug = location.pathname.split("/").filter(Boolean).slice(1, 3).join("/");
createRoot(document.getElementById("root")!).render(
  slug === "lbcc/lvn-rn" ? (
    <BridgeGuide />
  ) : (
    <LiveGuide
      slug={slug}
      onCompare={() => location.assign(comparisonURL(liveStudent))}
    />
  ),
);
