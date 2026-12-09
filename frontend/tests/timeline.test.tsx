import { beforeEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Timeline from "../src/app/(app)/timeline/page";
import type { ChatSession } from "../lib/types";

const state = vi.hoisted(() => ({ sessions: [] as ChatSession[], loading: false }));
vi.mock("@/components/app-provider", () => ({ useApp: () => state }));

beforeEach(() => { state.sessions = []; state.loading = false; });

it("shows the empty activity state", () => {
  render(<Timeline />);
  expect(screen.getByText("No activity yet")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Start a chat" }).getAttribute("href")).toBe("/");
});

it("shows loading rather than the empty state", () => {
  state.loading = true;
  render(<Timeline />);
  expect(screen.getByText("Loading activity…")).toBeTruthy();
  expect(screen.queryByText("No activity yet")).toBeNull();
});

it("sorts messages newest first across conversations and links to their chats", () => {
  state.sessions = [
    { id: "old", title: "Older", createdAt: "2026-01-01", updatedAt: "2026-01-01",
      messages: [{ id: "m1", role: "user", content: "Old question", createdAt: "2026-01-01T12:00:00Z" }] },
    { id: "new", title: "Newer", createdAt: "2026-01-02", updatedAt: "2026-01-02",
      messages: [{ id: "m2", role: "assistant", content: "New answer", createdAt: "2026-01-02T12:00:00Z" }] },
  ];
  render(<Timeline />);
  const links = screen.getAllByRole("link");
  expect(links.map(link => link.getAttribute("href"))).toEqual(["/chat/new", "/chat/old"]);
  expect(screen.getByText("Newer")).toBeTruthy();
  expect(screen.getByText("Older")).toBeTruthy();
  expect(screen.getByText("Rounds:")).toBeTruthy();
  expect(screen.getByText("You:")).toBeTruthy();
});

it("truncates a long message preview to 240 characters", () => {
  state.sessions = [{ id: "chat", title: "Conversation", createdAt: "2026-01-01", updatedAt: "2026-01-01",
    messages: [{ id: "m", role: "user", content: "a".repeat(250), createdAt: "2026-01-01T12:00:00Z" }] }];
  render(<Timeline />);
  expect(screen.getByText("a".repeat(240) + "…", { exact: false })).toBeTruthy();
});
