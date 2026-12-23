import React from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import "./style.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
});

createRoot(document.getElementById("root")).render(
  React.createElement(React.StrictMode, null,
    React.createElement(QueryClientProvider, { client: queryClient }, React.createElement(App))),
);
