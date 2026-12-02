// Helpers for showing the sources the backend attaches to assistant answers.
// No runtime imports, so tests/sources.test.mjs can load this file directly with Node.
import type { Source } from "./types";

/** One article or uploaded file, with every citation in the answer that points to it. */
export interface SourceGroup {
  key: string;
  title: string;
  url: string | null;
  pmcid: string | null;
  inLibrary: boolean;
  authors: string[];
  /** Sorted by citation number. */
  citations: Source[];
}

/** A passage shown under a source, with the citation numbers that quote it. */
export interface Excerpt {
  citationIds: number[];
  text: string;
}

/**
 * Groups sources by article (PMC ID) or, failing that, by file name.
 * The RAG gives each passage its own document_id, so that can't be used to group.
 * Groups are ordered by their lowest citation number.
 */
export function groupSources(sources: Source[]): SourceGroup[] {
  const groups = new Map<string, SourceGroup>();

  for (const source of sources) {
    const key = source.pmcid ?? source.filename;
    let group = groups.get(key);

    if (!group) {
      group = {
        key,
        title: source.title,
        url: source.url,
        pmcid: source.pmcid,
        inLibrary: source.inLibrary,
        authors: source.authors,
        citations: [],
      };
      groups.set(key, group);
    }

    group.citations.push(source);
  }

  const result = [...groups.values()];

  for (const group of result) {
    group.citations.sort((a, b) => a.citationId - b.citationId);
  }

  return result.sort(
    (a, b) => a.citations[0].citationId - b.citations[0].citationId
  );
}

/** "p. 4", "pp. 4, 9", or null when no page is known. */
export function formatPages(citations: Source[]): string | null {
  const pages = [
    ...new Set(
      citations
        .map((citation) => citation.pageNumber)
        .filter((page): page is number => page != null)
    ),
  ].sort((a, b) => a - b);

  if (pages.length === 0) return null;

  return pages.length === 1 ? `p. ${pages[0]}` : `pp. ${pages.join(", ")}`;
}

/** Where a source came from, for the line under its title. */
export function describeSource(group: SourceGroup): string {
  const parts = [
    group.inLibrary
      ? "Reference library"
      : group.pmcid
        ? "PubMed Central"
        : "Uploaded document",
  ];

  // The title of an article that isn't on our list is already its PMC ID.
  if (group.pmcid && group.inLibrary) parts.push(group.pmcid);

  if (group.authors.length > 0) {
    parts.push(
      group.authors.length > 3
        ? `${group.authors.slice(0, 3).join(", ")} et al.`
        : group.authors.join(", ")
    );
  }

  const pages = formatPages(group.citations);
  if (pages) parts.push(pages);

  return parts.join(" · ");
}

/** Tidies text extracted from PDFs: rejoins words split across lines and collapses whitespace. */
export function cleanPassage(passage: string): string {
  return passage
    .replace(/(\w) ?-[ \t]*\r?\n\s*(\w)/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

/** The passages for a group, merging citations that quote the same text. */
export function groupExcerpts(group: SourceGroup): Excerpt[] {
  const excerpts = new Map<string, Excerpt>();

  for (const citation of group.citations) {
    const text = cleanPassage(citation.passage);
    if (!text) continue;

    const excerpt = excerpts.get(text);
    if (excerpt) {
      excerpt.citationIds.push(citation.citationId);
    } else {
      excerpts.set(text, { citationIds: [citation.citationId], text });
    }
  }

  return [...excerpts.values()];
}

export const CITATION_HREF_PREFIX = "#cite-";

// [1] or [1, 2], but not a Markdown link such as [1](url).
const CITATION_MARKER = /\[(\d+(?:\s*,\s*\d+)*)\](?!\()/g;

// Fenced and inline code, which is left untouched.
const CODE = /(```[\s\S]*?```|`[^`\n]*`)/;

/**
 * Turns citation markers into links ("[1, 2]" -> "[1](#cite-1)[2](#cite-2)") so the
 * Markdown renderer can show them as clickable chips. A marker is only converted when
 * every number in it is a known source, so text like "[2023]" is left alone.
 */
export function linkCitations(markdown: string, citationIds: Set<number>): string {
  if (citationIds.size === 0) return markdown;

  return markdown
    .split(CODE)
    .map((part, index) =>
      // split() with a capture group puts the code parts at odd indexes.
      index % 2 === 1
        ? part
        : part.replace(CITATION_MARKER, (marker, list: string) => {
            const numbers = list.split(",").map((n) => Number(n.trim()));

            if (!numbers.every((n) => citationIds.has(n))) return marker;

            return numbers
              .map((n) => `[${n}](${CITATION_HREF_PREFIX}${n})`)
              .join("");
          })
    )
    .join("");
}

/** The citation number in a link made by linkCitations, or null for any other link. */
export function citationFromHref(href: string | undefined): number | null {
  if (!href?.startsWith(CITATION_HREF_PREFIX)) return null;

  const n = Number(href.slice(CITATION_HREF_PREFIX.length));
  return Number.isInteger(n) ? n : null;
}

/** One plain-text line per source, for the Markdown and PDF exports. */
export function sourceLines(sources: Source[]): string[] {
  return groupSources(sources).map((group) => {
    const numbers = group.citations.map((c) => c.citationId).join(", ");
    const pages = formatPages(group.citations);

    return `[${numbers}] ${group.title}${pages ? `, ${pages}` : ""}${
      group.url ? ` - ${group.url}` : ""
    }`;
  });
}
