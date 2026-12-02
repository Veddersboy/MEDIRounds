"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { BookOpen, ExternalLink, FileText } from "lucide-react";

import type { Source } from "@/lib/types";
import {
  citationFromHref,
  describeSource,
  groupExcerpts,
  groupSources,
  linkCitations,
} from "@/lib/sources";

const HIGHLIGHT_MS = 1600;

/** An assistant answer, with clickable [n] markers and the sources they point to. */
export function AssistantAnswer({
  content,
  sources,
}: {
  content: string;
  sources?: Source[];
}) {
  const groups = useMemo(() => groupSources(sources ?? []), [sources]);

  const groupByCitation = useMemo(
    () =>
      new Map(
        groups.flatMap((group) =>
          group.citations.map((citation) => [citation.citationId, group] as const)
        )
      ),
    [groups]
  );

  const markdown = useMemo(
    () => linkCitations(content, new Set(groupByCitation.keys())),
    [content, groupByCitation]
  );

  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set());
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const cards = useRef(new Map<string, HTMLLIElement>());
  const highlightTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(highlightTimer.current), []);

  const toggle = useCallback((key: string) => {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  // Open, scroll to and briefly highlight the source a marker points to.
  const showSource = useCallback(
    (citationId: number) => {
      const group = groupByCitation.get(citationId);
      if (!group) return;

      setOpenKeys((prev) => new Set(prev).add(group.key));
      setHighlighted(group.key);

      cards.current
        .get(group.key)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });

      window.clearTimeout(highlightTimer.current);
      highlightTimer.current = window.setTimeout(
        () => setHighlighted(null),
        HIGHLIGHT_MS
      );
    },
    [groupByCitation]
  );

  const components = useMemo<Components>(
    () => ({
      a({ href, children, title }) {
        const citationId = citationFromHref(href);
        const group =
          citationId === null ? undefined : groupByCitation.get(citationId);

        if (citationId !== null && group) {
          return (
            <sup className="cite-ref">
              <button
                type="button"
                title={group.title}
                aria-label={`Source ${citationId}: ${group.title}`}
                onClick={() => showSource(citationId)}
              >
                {citationId}
              </button>
            </sup>
          );
        }

        return (
          <a href={href} title={title}>
            {children}
          </a>
        );
      },
    }),
    [groupByCitation, showSource]
  );

  return (
    <>
      <div className="message-content">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
          {markdown}
        </ReactMarkdown>
      </div>

      {groups.length > 0 && (
        <section className="sources" aria-label="Sources">
          <h3 className="sources-heading">
            <BookOpen size={13} aria-hidden="true" />
            Sources
          </h3>

          <ol className="sources-list">
            {groups.map((group) => {
              const excerpts = groupExcerpts(group);
              const isOpen = openKeys.has(group.key);
              const showIds = group.citations.length > 1;

              return (
                <li
                  key={group.key}
                  ref={(el) => {
                    if (el) {
                      cards.current.set(group.key, el);
                    } else {
                      cards.current.delete(group.key);
                    }
                  }}
                  className={`source-card${
                    highlighted === group.key ? " source-card--active" : ""
                  }`}
                >
                  <div className="source-numbers" aria-label="Citation numbers">
                    {group.citations.map((citation) => (
                      <span key={citation.citationId}>{citation.citationId}</span>
                    ))}
                  </div>

                  <div className="source-body">
                    {group.url ? (
                      <a
                        className="source-title"
                        href={group.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{group.title}</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="source-title">
                        <FileText size={12} aria-hidden="true" />
                        <span>{group.title}</span>
                      </span>
                    )}

                    <div className="source-meta">{describeSource(group)}</div>

                    {excerpts.length > 0 && (
                      <button
                        type="button"
                        className="source-toggle"
                        aria-expanded={isOpen}
                        onClick={() => toggle(group.key)}
                      >
                        {isOpen
                          ? excerpts.length > 1
                            ? "Hide excerpts"
                            : "Hide excerpt"
                          : excerpts.length > 1
                            ? `Show ${excerpts.length} excerpts`
                            : "Show excerpt"}
                      </button>
                    )}

                    {isOpen &&
                      excerpts.map((excerpt) => (
                        <blockquote
                          key={excerpt.citationIds.join("-")}
                          className="source-excerpt"
                        >
                          {showIds && (
                            <span className="source-excerpt-ids">
                              [{excerpt.citationIds.join(", ")}]
                            </span>
                          )}
                          {excerpt.text}
                        </blockquote>
                      ))}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </>
  );
}
