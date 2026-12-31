import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";

import "./style.css";
import "./editorial.css";
import "./theme.css";
import "./showcase.css";
import "./space.css";
import "./scenes.css";
import "./upgrades.css";
import "./brand.css";
import "./cosmic.css";
import "./mobile-first.css";
import { installWaterRipple } from "./waterRipple";

installWaterRipple();
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
