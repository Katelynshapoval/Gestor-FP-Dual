import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import { arrancar } from "./paginas.js";

// The page being opened and its data start downloading now, together.
arrancar();


const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
