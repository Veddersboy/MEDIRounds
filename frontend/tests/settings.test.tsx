import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SettingsPage from "../src/app/(app)/settings/page";

const state = vi.hoisted(() => ({
  user: { name: "Test user" },
  settings: { theme: "system", specialty: "Diabetes", experience: "resident", showDisclaimer: true, enterToSend: true },
  setSettings: vi.fn(),
}));
vi.mock("@/components/app-provider", () => ({ useApp: () => state }));
beforeEach(() => { state.setSettings.mockReset(); state.setSettings.mockResolvedValue(undefined); });

it("shows saved experience and account name", () => {
  render(<SettingsPage />);
  expect((screen.getByLabelText("Experience level") as HTMLSelectElement).value).toBe("resident");
  expect((screen.getByLabelText("Display name") as HTMLInputElement).value).toBe("Test user");
});

it.each(["student", ""])("saves experience %s", async (experience) => {
  render(<SettingsPage />);
  fireEvent.change(screen.getByLabelText("Experience level"), { target: { value: experience } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Preferences saved")).toBeTruthy();
  expect(state.setSettings).toHaveBeenCalledWith({ ...state.settings, experience });
});

it("displays save failures", async () => {
  state.setSettings.mockRejectedValue(new Error("Unable to save"));
  render(<SettingsPage />);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Unable to save")).toBeTruthy();
});

it("disables saving while the request is pending", async () => {
  let finish!: () => void;
  state.setSettings.mockReturnValue(new Promise<void>(resolve => { finish = resolve; }));
  render(<SettingsPage />);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect((screen.getByRole("button", { name: "Saving…" }) as HTMLButtonElement).disabled).toBe(true);
  finish();
  await waitFor(() => expect((screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement).disabled).toBe(false));
});
