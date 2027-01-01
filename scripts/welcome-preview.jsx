// Standalone Vite entry, excluded from the website build. It never imports
// the authentication client, opens a database connection or submits a form.
import React from "react";
import { createRoot } from "react-dom/client";
import { BrandMark } from "../src/BrandMark";
import { a as Button, I as Icon } from "../src/onboarding/flow/ui.js";
import { createArrival } from "../src/onboarding/documentPackage/arrival.jsx";
import { arrivalState } from "../src/onboarding/documentPackage/arrival.mjs";
import "../src/app.css";
import "../src/onboarding/documentPackage/arrival.css";

const sample = {
  name: "Alex",
  files: 3,
  programs: [{ college: "Long Beach City College", name: "Generic ADN" }],
  tasks: 1,
  nextTask: { target: "teas", action: "Upload your ATI TEAS score report." },
};
const StudentShell = createArrival({
  React,
  Icon,
  Button,
  Brand: BrandMark,
  arrivalFacts: () => sample,
});

function Preview() {
  const [take, setTake] = React.useState(0);
  const [step, setStep] = React.useState("intro");
  function replay() {
    setStep("intro");
    setTake(take + 1);
  }
  const route = {
    arrival: arrivalState(
      step === "intro" ? { key: "preview", done: true } : null,
      "preview",
      "home",
    ),
    dismiss: () => setStep("portal"),
    replay,
  };
  return (
    <StudentShell
      key={take}
      route={route}
      portal
      data-system="auton"
      className="min-h-dvh grid grid-rows-[auto_1fr] bg-fu-page"
    >
      <header className="setup-header flex items-center h-[61px] border-b border-fu-line bg-fu-surface px-[clamp(14px,4vw,60px)]">
        <div className="continua-wordmark">
          <BrandMark size={26} />
          Continua
        </div>
      </header>
      <div
        className="student-portal place-self-center max-w-md w-full grid gap-5 p-5"
        tabIndex={-1}
      >
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome, {sample.name}
        </h1>
        <div className="panel bg-fu-surface border p-5">
          <p className="text-sm text-fu-muted">Student portal preview</p>
          <h2 className="text-lg font-medium mt-2">
            {sample.programs[0].college}
          </h2>
          <p>{sample.programs[0].name}</p>
          <p className="text-sm mt-4 border-t border-fu-line pt-4">
            {sample.nextTask.action}
          </p>
        </div>
        <Button leading={<Icon name="reload" size={17} />} onClick={replay}>
          Replay welcome
        </Button>
        <p className="text-sm text-fu-muted text-center">
          This preview uses sample data.
        </p>
      </div>
    </StudentShell>
  );
}

createRoot(document.getElementById("root")).render(<Preview />);
