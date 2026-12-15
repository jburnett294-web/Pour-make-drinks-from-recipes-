import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./standalone.css";
import { SpeedPour } from "./SpeedPour";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SpeedPour />
  </StrictMode>,
);
