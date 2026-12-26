import { createRoot } from "react-dom/client";
import "./app.css";
import { Principles } from "./Principles";
document.title = "Our principles | Continua";
createRoot(document.getElementById("root")!).render(<Principles />);
