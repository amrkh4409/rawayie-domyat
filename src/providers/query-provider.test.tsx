import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

const mockReplace = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
}));

import { QueryProvider } from "@/providers/query-provider";
import { ApiError, SessionExpiredError } from "@/lib/api/errors";

// Fail on first attempt; retry is set to 1 so the error surfaces via the cache.
function Boom({ kind }: { kind: "expired" | "api" }) {
  const { data } = useQuery({
    queryKey: ["boom", kind],
    queryFn: () => {
      throw kind === "expired"
        ? new SessionExpiredError()
        : new ApiError({ statusCode: 500, message: "boom" });
    },
    retry: false,
  });
  return <div>{data ?? "error"}</div>;
}

function withProvider(ui: ReactNode) {
  return render(<QueryProvider>{ui}</QueryProvider>);
}

afterEach(() => {
  cleanup();
  mockReplace.mockClear();
  vi.restoreAllMocks();
});

describe("QueryProvider session-expiry wiring", () => {
  it("redirects to /login when a SessionExpiredError surfaces", async () => {
    withProvider(<Boom kind="expired" />);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/login"));
  });

  it("does NOT redirect for a plain ApiError", async () => {
    withProvider(<Boom kind="api" />);

    await waitFor(() => expect(screen.getByText("error")).toBeTruthy());
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
