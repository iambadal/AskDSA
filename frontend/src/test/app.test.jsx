import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";

describe("application shell", () => {
  it("renders the home route inside the query provider", () => {
    vi.stubGlobal("fetch", vi.fn(async (url) => ({
      ok: true,
      json: async () => String(url).includes("/auth/session") ? { user: null } : [],
    })));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    window.history.pushState({}, "", "/");
    render(<QueryClientProvider client={queryClient}><App /></QueryClientProvider>);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});

afterEach(() => vi.unstubAllGlobals());
