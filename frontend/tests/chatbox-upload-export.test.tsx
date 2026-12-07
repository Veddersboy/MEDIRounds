import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChatView } from "../components/chat-view";
import type { ChatSession } from "../lib/types";

const mocks = vi.hoisted(() => ({
  createSession: vi.fn(), getSession: vi.fn(), sendMessage: vi.fn(),
  refresh: vi.fn(), replace: vi.fn(), exportPdf: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("next/image", () => ({ default: ({ alt }: { alt: string }) => <img alt={alt} /> }));
vi.mock("@/lib/repository", () => ({ repository: mocks }));
vi.mock("../components/app-provider", () => ({
  useApp: () => ({ settings: { enterToSend: true, showDisclaimer: true }, refresh: mocks.refresh }),
}));
vi.mock("../components/suggested-prompts", () => ({ SuggestedPrompts: () => null }));
vi.mock("../components/pubmed-modal", () => ({ PubMedModal: () => null }));
vi.mock("../components/pdf-export", () => ({ exportChatAsPdf: mocks.exportPdf }));

function session(messages: ChatSession["messages"] = []): ChatSession {
  return { id: "chat-1", title: "Diabetes research", createdAt: "2026-01-01", updatedAt: "2026-01-01", messages };
}

const question = { id: "m1", role: "user" as const, content: "What is HbA1c?", createdAt: "2026-01-01" };
const answer = { id: "m2", role: "assistant" as const, content: "A research answer.", createdAt: "2026-01-01" };

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  mocks.createSession.mockResolvedValue(session());
  mocks.getSession.mockResolvedValue(session([question, answer]));
  mocks.sendMessage.mockResolvedValue(answer);
  mocks.refresh.mockResolvedValue(undefined);
});

function typeMessage(value: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "Message Rounds" }), { target: { value } });
}
function submitMessage() {
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
}

it("does not allow submission of an empty or whitespace-only message", () => {
  render(<ChatView />);
  const send = screen.getByRole("button", { name: "Send message" }) as HTMLButtonElement;
  expect(send.disabled).toBe(true);
  typeMessage("   ");
  expect(send.disabled).toBe(true);
  expect(mocks.sendMessage).not.toHaveBeenCalled();
});

it("creates a new conversation and submits the trimmed question", async () => {
  render(<ChatView />);
  typeMessage("  What is HbA1c?  ");
  submitMessage();
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  expect(mocks.createSession).toHaveBeenCalledOnce();
  expect(mocks.replace).toHaveBeenCalledWith("/chat/chat-1");
  expect(mocks.sendMessage).toHaveBeenCalledWith("chat-1", "What is HbA1c?", "medium");
  expect(await screen.findByText("A research answer.")).toBeTruthy();
});

it("uses the existing conversation for a follow-up", async () => {
  render(<ChatView id="chat-1" />);
  await screen.findByText("A research answer.");
  typeMessage("What are the targets?");
  submitMessage();
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  expect(mocks.sendMessage).toHaveBeenCalledWith("chat-1", "What are the targets?", "medium");
  expect(mocks.createSession).not.toHaveBeenCalled();
});

it("restores the draft and displays an error when sending fails", async () => {
  mocks.sendMessage.mockRejectedValue(new Error("API unavailable"));
  render(<ChatView />);
  typeMessage("What is HbA1c?");
  submitMessage();
  expect((await screen.findByRole("alert")).textContent).toContain("API unavailable");
  await waitFor(() => expect((screen.getByRole("textbox", { name: "Message Rounds" }) as HTMLTextAreaElement).value).toBe("What is HbA1c?"));
});

function selectFile(container: HTMLElement, file: File) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

it("rejects non-PDF file selections", () => {
  const { container } = render(<ChatView />);
  selectFile(container, new File(["text"], "notes.txt", { type: "text/plain" }));
  expect(screen.getByRole("alert").textContent).toContain("is not a PDF file");
  expect((screen.getByRole("button", { name: "Send message" }) as HTMLButtonElement).disabled).toBe(true);
});

it("rejects files over 50 MB", () => {
  const { container } = render(<ChatView />);
  const file = new File(["x"], "large.pdf", { type: "application/pdf" });
  Object.defineProperty(file, "size", { value: 50 * 1024 * 1024 + 1 });
  selectFile(container, file);
  expect(screen.getByRole("alert").textContent).toContain("exceeds the 50 MB limit");
});

it("uploads a selected PDF before sending the document context", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetchMock);
  const { container } = render(<ChatView />);
  selectFile(container, new File(["%PDF-1.4"], "study.pdf", { type: "application/pdf" }));
  typeMessage("Summarize this");
  submitMessage();
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/v1/upload/medical"), expect.objectContaining({
    method: "POST", credentials: "include", body: expect.any(FormData),
  }));
  const form = fetchMock.mock.calls[0][1].body as FormData;
  expect((form.get("file") as File).name).toBe("study.pdf");
  expect(mocks.sendMessage).toHaveBeenCalledWith("chat-1", "[Uploaded PDF: study.pdf]\n\nSummarize this", "medium");
  expect(fetchMock.mock.invocationCallOrder[0]).toBeLessThan(mocks.sendMessage.mock.invocationCallOrder[0]);
});

it("keeps the attachment available for retry when upload fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503, text: async () => "offline" }));
  const { container } = render(<ChatView />);
  selectFile(container, new File(["%PDF"], "study.pdf", { type: "application/pdf" }));
  submitMessage();
  expect((await screen.findByRole("alert")).textContent).toContain("Failed to upload: study.pdf");
  expect(mocks.sendMessage).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Remove study.pdf" })).toBeTruthy();
});

it("exports a Markdown file with the title, user question and assistant answer", async () => {
  const createObjectURL = vi.fn().mockReturnValue("blob:test");
  const revokeObjectURL = vi.fn();
  const oldURL = globalThis.URL;
  class MockURL extends oldURL {}
  Object.assign(MockURL, { createObjectURL, revokeObjectURL });
  vi.stubGlobal("URL", MockURL);
  let downloaded = "";
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    downloaded = this.download;
  });
  mocks.getSession.mockResolvedValue(session([
    { ...question, content: "The user is a medical student.\n\nWhat is HbA1c?" },
    answer,
  ]));
  render(<ChatView id="chat-1" />);
  await screen.findByText("A research answer.");
  fireEvent.click(screen.getByRole("button", { name: /Markdown/i }));
  const blob = createObjectURL.mock.calls[0][0] as Blob;
  const contents = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(blob);
  });
  expect(blob.type).toBe("text/markdown");
  expect(contents).toBe("# Diabetes research\n\n## User\n\nWhat is HbA1c?\n\n---\n\n## Rounds\n\nA research answer.");
  expect(downloaded).toBe("rounds-chat-1.md");
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:test");
});

it("calls PDF export and reports export failures", async () => {
  mocks.exportPdf.mockRejectedValue(new Error("PDF failed"));
  render(<ChatView id="chat-1" />);
  await screen.findByText("A research answer.");
  fireEvent.click(screen.getByRole("button", { name: /PDF/i }));
  expect((await screen.findByRole("alert")).textContent).toContain("PDF failed");
  expect(mocks.exportPdf).toHaveBeenCalledWith(session([question, answer]));
});


it.each(["Low", "High"] as const)("submits the selected %s effort", async (level) => {
  render(<ChatView />);
  fireEvent.click(screen.getByRole("button", { name: "Response effort" }));
  fireEvent.click(screen.getByRole("button", { name: level }));
  typeMessage("Question");
  submitMessage();
  await waitFor(() => expect(mocks.sendMessage).toHaveBeenCalledWith("chat-1", "Question", level.toLowerCase()));
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
});

it("restores the saved effort for an existing chat", async () => {
  localStorage.setItem("rounds.chat.effort.chat-1", "high");
  render(<ChatView id="chat-1" />);
  await screen.findByText("A research answer.");
  expect(screen.getByRole("button", { name: "Response effort" }).textContent).toContain("High");
});

it("removes a selected PDF before sending", () => {
  const { container } = render(<ChatView />);
  selectFile(container, new File(["%PDF"], "study.pdf", { type: "application/pdf" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove study.pdf" }));
  expect(screen.queryByRole("button", { name: "Remove study.pdf" })).toBeNull();
  expect(mocks.sendMessage).not.toHaveBeenCalled();
});
