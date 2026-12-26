import { createRoot } from "react-dom/client";
import "../app.css";
import { InstitutionDemo } from "./InstitutionDemo";

document.title = "Continua · Nursing admissions demo";
createRoot(document.getElementById("root")!).render(<InstitutionDemo />);
