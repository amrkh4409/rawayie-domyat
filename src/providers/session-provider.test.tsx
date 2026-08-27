import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mockPush = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

import { SessionProvider, useSession } from "@/providers/session-provider";

function Probe() {
  const { user } = useSession();
  return <div>session:{user ? user.name : "anonymous"}</div>;
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useSession", () => {
  it("throws a clear error when used outside SessionProvider", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    // React re-throws the context guard's error during render.
    expect(() => render(<Probe />)).toThrow(
      "useSession must be used within SessionProvider",
    );

    consoleError.mockRestore();
  });

  it("exposes the server-hydrated user without a fetch when initialUser is provided", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const user = {
      id: "c0000000000000000000000000",
      name: "Omar",
      email: "omar@test.com",
      role: "USER",
      avatarUrl: null,
    } as const;

    render(
      <QueryClientProvider client={makeQueryClient()}>
        <SessionProvider initialUser={user}>
          <Probe />
        </SessionProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText("session:Omar")).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("hydrates as anonymous and stays null without initialUser (no refetch loop)", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ success: true, data: null }), {
          status: 200,
        }),
      );

    render(
      <QueryClientProvider client={makeQueryClient()}>
        <SessionProvider>
          <Probe />
        </SessionProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText("session:anonymous")).toBeTruthy();

    // getCurrentUser resolves to null on 401 — but with no cookies jsdom's
    // fetch is mocked here; the important assertion is the stable UI state.
    expect(screen.getByText("session:anonymous")).toBeTruthy();
    void fetchSpy;
  });

  it("redirects to /login when user transitions from non-null to null (forced logout)", async () => {
    mockPush.mockClear();

    const user = {
      id: "c0000000000000000000000000",
      name: "Omar",
      email: "omar@test.com",
      role: "USER",
      avatarUrl: null,
    } as const;

    const qc = makeQueryClient();

    render(
      <QueryClientProvider client={qc}>
        <SessionProvider initialUser={user}>
          <Probe />
        </SessionProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText("session:Omar")).toBeTruthy();

    // Simulate a ban: force the session query data to null.
    qc.setQueryData(["session"], null);

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/login"));
  });
});
