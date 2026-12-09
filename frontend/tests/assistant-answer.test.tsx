import { expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AssistantAnswer } from "../components/assistant-answer";
import type { Source } from "../lib/types";

const source: Source = { citationId: 1, documentId: "passage-1", filename: "study.pdf", pmcid: null, title: "study.pdf", url: null, inLibrary: false, authors: [], pageNumber: 2, passage: "Clinical evidence" };

it("opens the matching uploaded source when its citation is selected", () => {
  render(<AssistantAnswer content="Answer [1]" sources={[source]} />);
  expect(screen.getByText("study.pdf")).toBeTruthy();
  expect(screen.getByText("Uploaded document · p. 2")).toBeTruthy();
  expect(screen.queryByText("Clinical evidence")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Source 1: study.pdf" }));
  expect(screen.getByText("Clinical evidence")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Hide excerpt" }));
  expect(screen.queryByText("Clinical evidence")).toBeNull();
});

it("renders answers with no sources without inventing citation links", () => {
  render(<AssistantAnswer content="Answer [2023]" />);
  expect(screen.getByText("Answer [2023]")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Source/ })).toBeNull();
});
