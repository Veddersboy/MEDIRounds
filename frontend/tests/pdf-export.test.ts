import { beforeEach, expect, it, vi } from "vitest";
import { exportChatAsPdf } from "../components/pdf-export";
import type { ChatSession } from "../lib/types";

const mock = vi.hoisted(() => {
  const doc = {
    internal: { pageSize: { getWidth: () => 612, getHeight: () => 792 } },
    setFont: vi.fn(), setFontSize: vi.fn(), setTextColor: vi.fn(),
    splitTextToSize: vi.fn((text: string) => [text]),
    text: vi.fn((..._args: unknown[]) => {}), addPage: vi.fn(), setDrawColor: vi.fn(), line: vi.fn(),
    getNumberOfPages: vi.fn(() => 1), setPage: vi.fn(), save: vi.fn(),
  };
  return { doc };
});
vi.mock("jspdf", () => ({ jsPDF: class { constructor() { return mock.doc; } } }));


const session: ChatSession = {
  id: "123",
  title: "Diabetes research",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",

  messages: [
    {
      id: "m1",
      role: "user",
      content: "What is HbA1c?",
      createdAt: "2026-01-01",
    },
    {
      id: "m2",
      role: "assistant",
      content: "**HbA1c** ≥ 6.5%",
      createdAt: "2026-01-01",

      sources: [
        {
          citationId: 1,
          documentId: "doc-1",
          filename: "clinical-study.pdf",
          pmcid: null,
          title: "Clinical study",
          url: "https://example.test/study",
          inLibrary: false,
          authors: [],
          pageNumber: null,
          passage: "Sample research evidence.",
        },
      ],
    },
  ],
};


beforeEach(() => {
  vi.clearAllMocks();
  mock.doc.splitTextToSize.mockImplementation((text: string) => [text]);
  mock.doc.getNumberOfPages.mockImplementation(() => 1);
});

it("writes title, messages, cleaned Markdown, sources, disclaimer and filename", async () => {
  await exportChatAsPdf(session);
  const written = mock.doc.text.mock.calls.map(call => call[0]);
  expect(written).toContain("Diabetes research");
  expect(written).toContain("What is HbA1c?");
  expect(written).toContain("HbA1c >= 6.5%");
  expect(written).toContain("Sources");
  expect(written).toContain("[1] Clinical study - https://example.test/study");
  expect(written).toContain("Research support only - confirm findings against clinical guidelines and professional judgment.");
  expect(written).toContain("Page 1 of 1");
  expect(mock.doc.save).toHaveBeenCalledWith("rounds-123.pdf");
});

it("adds pages when long content exceeds page height", async () => {
  mock.doc.splitTextToSize.mockImplementation((text: string) =>
    text === "Long answer" ? Array(150).fill("line") : [text]
  );
  mock.doc.getNumberOfPages.mockImplementation(() => 1 + mock.doc.addPage.mock.calls.length);
  await exportChatAsPdf({ ...session, messages: [{ ...session.messages[1], content: "Long answer" }] });
  expect(mock.doc.addPage.mock.calls.length).toBeGreaterThan(0);
  expect(mock.doc.setPage.mock.calls.length).toBe(1 + mock.doc.addPage.mock.calls.length);
  expect(mock.doc.save).toHaveBeenCalledOnce();
});

it("propagates PDF generation errors to the caller", async () => {
  mock.doc.save.mockImplementationOnce(() => { throw new Error("Save failed"); });
  await expect(exportChatAsPdf(session)).rejects.toThrow("Save failed");
});
