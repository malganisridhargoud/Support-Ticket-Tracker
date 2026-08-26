import React from "react";
import ReactDOM from "react-dom/client";
import { Provider as UrqlProvider } from "urql";
import { client } from "./graphql/client";
import { AuthProvider } from "./context/AuthContext";
import { App } from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <UrqlProvider value={client}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </UrqlProvider>
  </React.StrictMode>
);
