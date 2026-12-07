import { expect, it } from "vitest";
import { groupSources, formatPages, cleanPassage, groupExcerpts, linkCitations, citationFromHref, sourceLines } from "../lib/sources";
import type { Source } from "../lib/types";

const source: Source = { citationId: 1, documentId: "passage-1", filename: "study.pdf", pmcid: "PMC123", title: "Study", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC123/", inLibrary: true, authors: [], pageNumber: 4, passage: "Evidence" };

it("groups passages by article rather than document ID and sorts citations", () => {
  const groups = groupSources([{ ...source, citationId: 3, documentId: "other" }, source]);
  expect(groups).toHaveLength(1);
  expect(groups[0].citations.map(s => s.citationId)).toEqual([1, 3]);
});

it("sorts and deduplicates page numbers", () => {
  expect(formatPages([source, { ...source, pageNumber: 2 }, source])).toBe("pp. 2, 4");
  expect(formatPages([{ ...source, pageNumber: null }])).toBeNull();
});

it("cleans PDF passages and merges matching excerpts", () => {
  expect(cleanPassage("  dia-\nbetes  care ")).toBe("diabetes care");
  const group = groupSources([source, { ...source, citationId: 2, passage: " Evidence  " }])[0];
  expect(groupExcerpts(group)).toEqual([{ citationIds: [1, 2], text: "Evidence" }]);
});

it("links known citations but leaves unknown markers, code and existing links unchanged", () => {
  expect(linkCitations("[1, 2] [2023] `[1]` [1](https://example.com)", new Set([1, 2])))
    .toBe("[1](#cite-1)[2](#cite-2) [2023] `[1]` [1](https://example.com)");
  expect(citationFromHref("#cite-2")).toBe(2);
  expect(citationFromHref("https://example.com")).toBeNull();
});

it("exports uploaded sources without a URL", () => {
  expect(sourceLines([{ ...source, pmcid: null, url: null, title: "study.pdf" }])).toEqual(["[1] study.pdf, p. 4"]);
});
