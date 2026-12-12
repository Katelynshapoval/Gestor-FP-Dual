import React from "react";
import ReactDOM from "react-dom/client";

// Roboto from our own server (not Google's): no visitor data goes to a third
// party. Only the weights the app uses; latin-ext downloads only if a page
// shows a character outside Spanish/English.
import "@fontsource/roboto/latin-400.css";
import "@fontsource/roboto/latin-500.css";
import "@fontsource/roboto/latin-600.css";
import "@fontsource/roboto/latin-700.css";
import "@fontsource/roboto/latin-ext-400.css";
import "@fontsource/roboto/latin-ext-500.css";
import "@fontsource/roboto/latin-ext-600.css";
import "@fontsource/roboto/latin-ext-700.css";
import App from "./App";
import ErrorRaiz from "./components/estados/ErrorRaiz.jsx";
import { arrancar } from "./paginas.js";

// The page being opened and its data start downloading now, together.
arrancar();

// The first page appears without its entrance animation (a fade would delay
// the first paint); PageLayout removes this on the first change of page.
document.documentElement.dataset.primeraCarga = "";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <ErrorRaiz>
      <App />
    </ErrorRaiz>
  </React.StrictMode>,
);
