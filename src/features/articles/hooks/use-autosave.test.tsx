import { act, cleanup, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAutosave } from "./use-autosave";

vi.mock("@/lib/api/articles", () => ({
  updateArticle: (...args: unknown[]) => mockUpdateArticle(...args),
}));

const mockUpdateArticle = vi.hoisted(() => vi.fn());

function Host({
  articleId = "a1",
  isDirty = true,
}: {
  articleId?: string;
  isDirty?: boolean;
}) {
  const [version, setVersion] = useState(0);
  const status = useAutosave(
    articleId,
    () => ({
      translations: [{ locale: "EN", title: `v${version}`, content: "c" }],
    }),
    isDirty,
  );
  return (
    <>
      <button onClick={() => setVersion((v) => v + 1)}>edit</button>
      <span data-testid="status">{status}</span>
    </>
  );
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  mockUpdateArticle.mockResolvedValue({ id: "a1", status: "DRAFT" });
});

describe("useAutosave", () => {
  it("never fires while the form is clean", () => {
    render(<Host isDirty={false} />);
    act(() => vi.advanceTimersByTime(60_000));

    expect(mockUpdateArticle).not.toHaveBeenCalled();
  });

  it("fires exactly once ~25s after the LAST edit, with the latest payload", async () => {
    let resolveFire!: (value: unknown) => void;
    mockUpdateArticle.mockImplementation(
      () => new Promise((res) => (resolveFire = res)),
    );

    render(<Host />);

    act(() => vi.advanceTimersByTime(24_000));
    expect(mockUpdateArticle).not.toHaveBeenCalled();

    // a late edit re-arms the timer from the last keystroke
    act(() => void screen.getByText("edit").click());
    act(() => vi.advanceTimersByTime(24_000));
    expect(mockUpdateArticle).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    // async timer advance flushes React between callbacks -> "saving" lands
    expect(screen.getByTestId("status").textContent).toBe("saving");

    await act(async () => {
      resolveFire({ id: "a1", status: "DRAFT" });
    });
    expect(screen.getByTestId("status").textContent).toBe("saved");

    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    expect(mockUpdateArticle).toHaveBeenCalledWith("a1", {
      translations: [{ locale: "EN", title: "v1", content: "c" }],
    });
  });

  it("debounces a burst of edits into a single late fire", async () => {
    render(<Host />);
    const editBtn = screen.getByText("edit");

    act(() => vi.advanceTimersByTime(5_000));
    act(() => void editBtn.click()); // v1
    act(() => vi.advanceTimersByTime(5_000));
    act(() => void editBtn.click()); // v2
    act(() => vi.advanceTimersByTime(10_000));

    expect(mockUpdateArticle).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(20_000));
    await act(async () => {});

    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    expect(mockUpdateArticle).toHaveBeenCalledWith("a1", {
      translations: [{ locale: "EN", title: "v2", content: "c" }],
    });
  });

  it("cancels the pending fire when the form becomes clean again", () => {
    const { rerender } = render(<Host />);
    rerender(<Host isDirty={false} />);
    act(() => vi.advanceTimersByTime(60_000));

    expect(mockUpdateArticle).not.toHaveBeenCalled();
  });

  it("cancels the pending fire on unmount", () => {
    const { unmount } = render(<Host />);
    unmount();
    act(() => vi.advanceTimersByTime(60_000));

    expect(mockUpdateArticle).not.toHaveBeenCalled();
  });

  it("does not re-arm after a successful save (echo render regression)", async () => {
    render(<Host />);
    act(() => vi.advanceTimersByTime(25_000));
    await act(async () => {});

    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);

    // the save's own setState re-rendered the host with a fresh getPayload;
    // without the signature anchor the effect would re-arm and fire again
    act(() => vi.advanceTimersByTime(60_000));
    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("status").textContent).toBe("saved");
  });

  it("returns to idle on failure — silent, no crash", async () => {
    mockUpdateArticle.mockRejectedValue(new Error("boom"));

    render(<Host />);
    act(() => vi.advanceTimersByTime(25_000));
    await act(async () => {});

    expect(screen.getByTestId("status").textContent).toBe("idle");
  });
});