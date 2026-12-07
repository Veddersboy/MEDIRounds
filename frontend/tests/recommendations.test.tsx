import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { SuggestedPrompts } from "../components/suggested-prompts";
import { defaultSuggestions } from "../lib/types";

const mocks = vi.hoisted(() => ({ getSuggestions: vi.fn() }));
vi.mock("@/lib/repository", () => ({ repository: mocks }));
beforeEach(() => {mocks.getSuggestions.mockReset();
});

it("displays returned research recommendations and sends the selected one", async () => {
  mocks.getSuggestions.mockResolvedValue(["What is HbA1c?", "Compare therapies"]);
  const onSelect = vi.fn();
  render(<SuggestedPrompts onSelect={onSelect} />);
  fireEvent.click(await screen.findByRole("button", { name: "What is HbA1c?" }));
  expect(onSelect).toHaveBeenCalledWith("What is HbA1c?");
  expect(screen.getByRole("button", { name: "Compare therapies" })).toBeTruthy();
});

it("shows default recommendations when the response is empty", async () => {
  mocks.getSuggestions.mockResolvedValue([]);
  render(<SuggestedPrompts onSelect={vi.fn()} />);
  expect(await screen.findByRole("button", { name: defaultSuggestions[0] })).toBeTruthy();
});

it("shows default recommendations when the request fails", async () => {
  mocks.getSuggestions.mockRejectedValue(
    new Error("offline")
  );

  render(<SuggestedPrompts onSelect={vi.fn()} />);

  for (const suggestion of defaultSuggestions) {
    expect(
      await screen.findByRole("button", {
        name: suggestion,
      })
    ).toBeTruthy();
  }

  expect(mocks.getSuggestions).toHaveBeenCalledTimes(1);
});

it("retains fallback recommendations when the API responds after the timeout", async () => {
  vi.useFakeTimers();
  try {
    let resolve!: (value: string[]) => void;
    mocks.getSuggestions.mockReturnValue(new Promise<string[]>(r => { resolve = r; }));
    render(<SuggestedPrompts onSelect={vi.fn()} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
    expect(screen.getByRole("button", { name: defaultSuggestions[0] })).toBeTruthy();
    await act(async () => { resolve(["Late result"]); });
    expect(screen.queryByRole("button", { name: "Late result" })).toBeNull();
    expect(screen.getByRole("button", { name: defaultSuggestions[0] })).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});
