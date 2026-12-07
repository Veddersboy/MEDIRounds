import { beforeEach, expect, it, vi } from "vitest";
import { apiRepository } from "../lib/repository";

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

it("sends JSON messages to the correct conversation with session cookies", async () => {
  const reply = { id: "reply", role: "assistant", content: "Answer", createdAt: "2026-01-01" };
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => reply });
  expect(await apiRepository.sendMessage("chat/1", "Question")).toEqual(reply);
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/v1\/chats\/chat%2F1\/messages$/),
    expect.objectContaining({
      method: "POST", body: JSON.stringify({ content: "Question", effort: "medium" }),
      credentials: "include", cache: "no-store",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
    })
  );
});

it("reports API error status and detail", async () => {
  fetchMock.mockResolvedValue({ ok: false, status: 503, text: async () => "Unavailable" });
  await expect(apiRepository.listSessions()).rejects.toThrow("API 503: Unavailable");
});

it("passes network errors back to the caller", async () => {
  fetchMock.mockRejectedValue(new Error("Network offline"));
  await expect(apiRepository.getSession("chat-1")).rejects.toThrow("Network offline");
});


it.each(["low", "high"] as const)("sends selected %s effort", async (effort) => {
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ content: "Answer" }) });
  await apiRepository.sendMessage("chat-1", "Question", effort);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ content: "Question", effort });
});
