"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Clipboard,
  FileText,
  Paperclip,
  Plus,
  Stethoscope,
  Timer,
  X,
  ChevronDown,
} from "lucide-react";

import { useApp } from "./app-provider";
import { AssistantAnswer } from "./assistant-answer";
import { repository } from "@/lib/repository";
import { sourceLines } from "@/lib/sources";
import { exportChatAsPdf } from "./pdf-export";
import { SuggestedPrompts } from "./suggested-prompts";
import { Attachment, ChatSession, Message, EffortLevel } from "@/lib/types";
import { PubMedModal } from "./pubmed-modal";

const apiBase =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

function cleanUserContent(content: string) {
  const doubleNewline = content.indexOf("\n\n");

  const hasPreprompt =
    content.startsWith("The user is a") ||
    content.startsWith("Response effort:");

  if (hasPreprompt && doubleNewline !== -1) {
    return content.slice(doubleNewline + 2);
  }

  return content;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Upload a PDF file to the backend upload proxy */
async function uploadPdf(file: File): Promise<{ success: boolean; error?: string }> {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await fetch(`${apiBase}/api/v1/upload/medical`, {
      method: "POST",
      body: formData,
      credentials: "include",
    });

    if (!res.ok) {
      const detail = await res.text();
      return { success: false, error: `Upload failed (${res.status}): ${detail}` };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Upload failed",
    };
  }
}

/** Upload PMC article text to the backend upload proxy */
async function uploadPmc(
  pmcid: string,
  title: string,
  content: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${apiBase}/api/v1/upload/medical/pmc`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ pmcid, title, content }),
    });

    if (!res.ok) {
      const detail = await res.text();
      return { success: false, error: `Upload failed (${res.status}): ${detail}` };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Upload failed",
    };
  }
}

/** Generate a unique ID */
const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;


/** When the latest question was submitted, and once answered, how long it took. */
interface ResponseTiming {
  startedAt: number;
  elapsedMs?: number;
  messageId?: string;
}

/** "4.2s", or "1m 05s" from a minute up. */
function formatDuration(ms: number): string {
  const seconds = ms / 1000;

  if (seconds < 60) return `${seconds.toFixed(1)}s`;

  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}m ${String(whole % 60).padStart(2, "0")}s`;
}

const effortOptions: EffortLevel[] = [
  "low",
  "medium",
  "high",
];

const effortLabels: Record<EffortLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const EFFORT_STORAGE_KEY = "rounds.chat.effort";

function getChatEffort(id?: string): EffortLevel {
  if (!id || typeof window === "undefined") {
    return "medium";
  }

  const saved = localStorage.getItem(
    `${EFFORT_STORAGE_KEY}.${id}`
  );

  if (saved === "low" || saved === "medium" || saved === "high") {
    return saved;
  }

  return "medium";
}

function saveChatEffort(id: string, effort: EffortLevel) {
  localStorage.setItem(
    `${EFFORT_STORAGE_KEY}.${id}`,
    effort
  );
}

export function ChatView({ id }: { id?: string }) {
  const router = useRouter();
  const { settings, refresh } = useApp();

  const [session, setSession] = useState<ChatSession | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [atBottom, setAtBottom] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pubmedModalOpen, setPubmedModalOpen] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [effort, setEffort] = useState<EffortLevel>("medium");
  const [effortOpen, setEffortOpen] = useState(false);
  const [multiline, setMultiline] = useState(false);
  const [timing, setTiming] = useState<ResponseTiming | null>(null);
  const [now, setNow] = useState(0);

  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  const effortRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);


  // Load an existing conversation
  useEffect(() => {
    let active = true;

    if (!id) {
      setSession(null);
      setLoading(false);
      setError("");
      return;
    }

    setLoading(true);

    repository
      .getSession(id)
      .then((s) => {
        if (active) {
          setSession(s);
          setError(s ? "" : "Conversation not found");
        }
      })
      .catch((e) => {
        if (active) {
          setError(
            e instanceof Error ? e.message : "Failed to load chat"
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  // Tick the response timer while waiting for an answer
  useEffect(() => {
    if (!sending) return;

    const timer = window.setInterval(() => setNow(performance.now()), 100);

    return () => window.clearInterval(timer);
  }, [sending]);

  // Scroll to latest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session?.messages.length, sending]);

  useEffect(() => {
    setEffort(getChatEffort(id));
    setEffortOpen(false);
  }, [id]);

  // Close effort dropdown on outside click or Escape
  useEffect(() => {
    if (!effortOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (!effortRef.current?.contains(event.target as Node)) {
        setEffortOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setEffortOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [effortOpen]);

  // Handle PDF file selection
  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;

      const newAttachments: Attachment[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.type !== "application/pdf") {
          setError(`"${file.name}" is not a PDF file`);
          continue;
        }
        if (file.size > 50 * 1024 * 1024) {
          setError(`"${file.name}" exceeds the 50 MB limit`);
          continue;
        }
        newAttachments.push({
          id: uid(),
          name: file.name,
          type: "pdf",
          size: file.size,
          file,
          status: "pending",
        });
      }

      setAttachments((prev) => [...prev, ...newAttachments]);

      // Reset input so the same file can be selected again
      e.target.value = "";
    },
    []
  );

  // Remove an attachment
  const removeAttachment = useCallback((attachId: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== attachId));
  }, []);

  // Handle PMC article added from modal
  const handlePmcArticle = useCallback(
    (pmcid: string, title: string, content: string) => {
      setAttachments((prev) => [
        ...prev,
        {
          id: uid(),
          name: `${pmcid} — ${title || "Article"}`,
          type: "pmc",
          pmcid,
          pmcContent: content,
          status: "pending",
        },
      ]);
      setPubmedModalOpen(false);
      textarea.current?.focus();
    },
    []
  );

  const resizeComposer = useCallback(() => {
    const input = textarea.current;
    const composer = composerRef.current;
    const measure = measureRef.current;

    if (!input || !composer || !measure) return;

    measure.textContent = input.value || input.placeholder;

    const styles = window.getComputedStyle(input);

    measure.style.font = styles.font;
    measure.style.letterSpacing = styles.letterSpacing;

    const composerStyles = window.getComputedStyle(composer);

    const padding =
      parseFloat(composerStyles.paddingLeft) +
      parseFloat(composerStyles.paddingRight);

    const gap = parseFloat(composerStyles.columnGap) || 0;

    const uploadWidth =
      composer.querySelector(".upload-wrap")?.getBoundingClientRect().width ?? 34;

    const effortWidth =
      effortRef.current?.getBoundingClientRect().width ?? 76;

    const submitWidth =
      composer.querySelector(".composer-submit")?.getBoundingClientRect().width ?? 34;

    const availableWidth =
      composer.clientWidth -
      padding -
      uploadWidth -
      effortWidth -
      submitWidth -
      gap * 3;

    const shouldExpand =
      input.value.includes("\n") ||
      (input.value.length > 0 &&
        measure.scrollWidth > availableWidth);

    setMultiline(shouldExpand);

    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
  }, []);

  useLayoutEffect(() => {
    resizeComposer();
  }, [draft, multiline, effort, resizeComposer]);

  useEffect(() => {
    const composer = composerRef.current;

    if (!composer) return;

    const observer = new ResizeObserver(resizeComposer);

    observer.observe(composer);

    return () => observer.disconnect();
  }, [resizeComposer]);

  // Send a message (with optional attachments)
  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      const currentAttachments = [...attachments];

      if (!content && currentAttachments.length === 0) return;
      if (sending) return;

      // Time the whole cycle, from submitting to showing the answer
      const startedAt = performance.now();
      setTiming({ startedAt });
      setNow(startedAt);

      setSending(true);
      setError("");
      setDraft("");

      // Mark attachments as uploading
      setAttachments((prev) =>
        prev.map((a) => ({ ...a, status: "uploading" as const }))
      );

      let target = id;

      try {
        if (!target) {
          const created = await repository.createSession();
          target = created.id;

          saveChatEffort(target, effort);

          router.replace(`/chat/${target}`);
        }

        // Upload all attachments first
        const uploadedAttachments: Attachment[] = [];
        for (const att of currentAttachments) {
          let result: { success: boolean; error?: string };

          if (att.type === "pdf" && att.file) {
            result = await uploadPdf(att.file);
          } else if (att.type === "pmc" && att.pmcid && att.pmcContent) {
            result = await uploadPmc(att.pmcid, att.name, att.pmcContent);
          } else {
            result = { success: false, error: "Invalid attachment" };
          }

          uploadedAttachments.push({
            ...att,
            status: result.success ? "uploaded" : "error",
            error: result.error,
            // Clear heavy data after upload
            file: undefined,
            pmcContent: undefined,
          });
        }

        // Check for upload errors
        const failed = uploadedAttachments.filter((a) => a.status === "error");
        if (failed.length > 0) {
          const names = failed.map((a) => a.name).join(", ");
          setError(`Failed to upload: ${names}. ${failed[0].error || ""}`);
          // Restore original attachments for retry
          setAttachments(currentAttachments);
          setSending(false);
          return;
        }

        // Build the message content with attachment context
        let messageContent = content;
        if (uploadedAttachments.length > 0) {
          const attachmentList = uploadedAttachments
            .map((a) =>
              a.type === "pdf"
                ? `[Uploaded PDF: ${a.name}]`
                : `[Uploaded PMC Article: ${a.pmcid}]`
            )
            .join("\n");

          if (content) {
            messageContent = `${attachmentList}\n\n${content}`;
          } else {
            messageContent = `${attachmentList}\n\nPlease analyze the uploaded document(s).`;
          }
        }

        const timestamp = new Date().toISOString();

        // Optimistically display the user message
        setSession((prev) => ({
          id: target!,
          title: prev?.title ?? (content || "Document upload").slice(0, 52),
          createdAt: prev?.createdAt ?? timestamp,
          updatedAt: timestamp,
          messages: [
            ...(prev?.messages ?? []),
            {
              id: `pending-${timestamp}`,
              role: "user",
              content: messageContent,
              createdAt: timestamp,
              attachments: uploadedAttachments,
            },
          ],
        }));

        // Clear attachments
        setAttachments([]);

        // Send to repository (mock or FastAPI adapter)
        await repository.sendMessage(target!, messageContent, effort);

        // Reload conversation after response
        const current = await repository.getSession(target!);

        setSession(current);

        // The answer is on screen now; keep its time until the next question
        const answer = current?.messages.at(-1);
        setTiming(
          answer?.role === "assistant"
            ? {
                startedAt,
                elapsedMs: performance.now() - startedAt,
                messageId: answer.id,
              }
            : null
        );

        await refresh();
      } catch (e) {
        setTiming(null);
        setError(
          e instanceof Error ? e.message : "Message failed to send"
        );

        setDraft(content);
        setAttachments(currentAttachments);

        if (target) {
          const current = await repository
            .getSession(target)
            .catch(() => null);

          setSession(current);
        }
      } finally {
        setSending(false);
        textarea.current?.focus();
      }
    },
    [id, refresh, router, sending, attachments, effort]
  );

  // Export conversation as Markdown
  function exportChat() {
    if (!session) return;

    const body = session.messages
      .map((m) => {
        const text = m.role === "user" ? cleanUserContent(m.content) : m.content;
        const sources = m.sources?.length
          ? `\n\n**Sources**\n\n${sourceLines(m.sources)
              .map((line) => `- ${line}`)
              .join("\n")}`
          : "";

        return `## ${m.role === "user" ? "User" : "Rounds"}\n\n${text}${sources}`;
      })
      .join("\n\n---\n\n");

    const blob = new Blob(
      [`# ${session.title}\n\n${body}`],
      { type: "text/markdown" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `rounds-${session.id}.md`;
    link.click();

    URL.revokeObjectURL(url);
  }

  // Export conversation as PDF
  async function exportPdf() {
    if (!session) return;

    try {
      await exportChatAsPdf(session);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to export PDF");
    }
  }

  // Copy assistant response
  async function copy(m: Message) {
    await navigator.clipboard.writeText(m.content);

    setCopied(m.id);

    setTimeout(() => {
      setCopied("");
    }, 1400);
  }

  const messages = session?.messages ?? [];

  return (
    <div className="chat-page">
      {/* Header */}
      <header className="page-header">
        <div>
          <h1>{session?.title ?? "New conversation"}</h1>
          <p>Type 2 diabetes research assistant</p>
        </div>

        {session && messages.length > 0 && (
          <div className="header-actions">
            <button
              className="outline-btn"
              onClick={exportChat}
              disabled={sending}
            >
              <BookOpen size={15} />
              Markdown
              <ArrowDown size={14} />
            </button>

            <button
              className="outline-btn"
              onClick={() => void exportPdf()}
              disabled={sending}
            >
              <FileText size={15} />
              PDF
              <ArrowDown size={14} />
            </button>
          </div>
        )}
      </header>

      {/* Conversation area */}
      <div
        className="chat-scroll"
        ref={scrollRef}
        onScroll={(e) => {
          const t = e.currentTarget;

          setAtBottom(
            t.scrollHeight - t.scrollTop - t.clientHeight < 100
          );
        }}
      >
        {loading ? (
          <div className="page-center muted">
            Loading conversation…
          </div>
        ) : messages.length === 0 ? (
          // Empty conversation
          <div className="welcome">
            <div className="welcome-mark">
              <Image
                className="welcome-logo-light"
                src="/medirounds-logo-light.svg"
                alt="MediRounds logo"
                width={120}
                height={120}
                priority
              />

              <Image
                className="welcome-logo-dark"
                src="/medirounds-logo-dark.svg"
                alt="MediRounds logo"
                width={120}
                height={120}
                priority
              />
            </div>

            <h2>What can MediRounds help you research?</h2>

            <p>
              Explore evidence-based questions about type 2 diabetes,
              clinical guidelines, and treatment considerations.
            </p>

            <SuggestedPrompts onSelect={(p) => void send(p)} />
          </div>
        ) : (
          // Existing messages
          <div className="messages">
            {messages.map((m) => (
              <article
                className={`message ${m.role}`}
                key={m.id}
              >
                {m.role === "assistant" && (
                  <div className="speaker">
                    <span className="assistant-dot">
                      <Stethoscope size={13} />
                    </span>
                    Rounds
                  </div>
                )}

                {/* Attachment chips on user messages */}
                {m.role === "user" && m.attachments && m.attachments.length > 0 && (
                  <div className="message-attachments">
                    {m.attachments.map((att) => (
                      <div
                        key={att.id}
                        className={`attachment-chip attachment-chip--${att.status}`}
                      >
                        {att.type === "pdf" ? (
                          <FileText size={14} />
                        ) : (
                          <Paperclip size={14} />
                        )}
                        <span className="attachment-chip-name">{att.name}</span>
                        {att.size && (
                          <span className="attachment-chip-size">
                            {formatFileSize(att.size)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Assistant answers carry their sources */}
                {m.role === "assistant" ? (
                  <AssistantAnswer content={m.content} sources={m.sources} />
                ) : (
                  <div className="message-content">
                    {cleanUserContent(m.content)}
                  </div>
                )}

                {/* Copy assistant answer, and how long the latest one took */}
                {m.role === "assistant" && (
                  <div className="message-actions">
                    <button
                      className="copy-button"
                      onClick={() => void copy(m)}
                      title="Copy answer"
                    >
                      {copied === m.id ? (
                        <Check size={14} />
                      ) : (
                        <Clipboard size={14} />
                      )}

                      {copied === m.id ? "Copied" : "Copy"}
                    </button>

                    {timing?.messageId === m.id &&
                      timing.elapsedMs !== undefined && (
                        <span
                          className="response-time"
                          title="From sending the question to showing this answer"
                        >
                          <Timer size={12} aria-hidden="true" />
                          Answered in {formatDuration(timing.elapsedMs)}
                        </span>
                      )}
                  </div>
                )}
              </article>
            ))}

            {/* Response loading indicator */}
            {sending && (
              <div className="responding">
                <span className="assistant-dot">
                  <Stethoscope size={13} />
                </span>

                <span className="dots">
                  Searching research<span>...</span>
                </span>

                {timing && (
                  <span className="response-timer" aria-hidden="true">
                    {formatDuration(Math.max(0, now - timing.startedAt))}
                  </span>
                )}
              </div>
            )}

            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Scroll to bottom */}
      {!atBottom && (
        <button
          className="scroll-down"
          onClick={() =>
            endRef.current?.scrollIntoView({
              behavior: "smooth",
            })
          }
        >
          <ArrowDown size={16} />
        </button>
      )}

      {/* Message composer */}
      <div className="composer-wrap">
        {error && (
          <div
            className="composer-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Attachment preview chips */}
        {attachments.length > 0 && (
          <div className="composer-attachments">
            {attachments.map((att) => (
              <div
                key={att.id}
                className={`attachment-chip attachment-chip--${att.status}`}
              >
                {att.type === "pdf" ? (
                  <FileText size={14} />
                ) : (
                  <Paperclip size={14} />
                )}
                <span className="attachment-chip-name">{att.name}</span>
                {att.size && (
                  <span className="attachment-chip-size">
                    {formatFileSize(att.size)}
                  </span>
                )}
                {att.status !== "uploading" && (
                  <button
                    type="button"
                    className="attachment-chip-remove"
                    onClick={() => removeAttachment(att.id)}
                    aria-label={`Remove ${att.name}`}
                  >
                    <X size={12} />
                  </button>
                )}
                {att.status === "uploading" && (
                  <span className="attachment-chip-spinner" />
                )}
              </div>
            ))}
          </div>
        )}

        <form
          ref={composerRef}
          className={`composer${multiline ? " composer--multiline" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <div
            ref={measureRef}
            className="composer-measure"
            aria-hidden="true"
          />
          <textarea
            ref={textarea}
            className="composer-input"
            rows={1}
            aria-label="Message Rounds"
            placeholder={
              attachments.length > 0
                ? "Add a message about your document(s)..."
                : "Ask a diabetes research question..."
            }
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                settings.enterToSend
              ) {
                e.preventDefault();
                void send(draft);
              }
            }}
            disabled={sending}
          />

          {/* Hidden file input for PDF upload */}
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            onChange={handleFileSelect}
            style={{ display: "none" }}
          />

          <div className="upload-wrap">
            {uploadOpen && (
              <div className="upload-popover">
                <button
                  type="button"
                  onClick={() => {
                    setUploadOpen(false);
                    fileInput.current?.click();
                  }}
                >
                  <FileText size={14} />
                  Upload PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUploadOpen(false);
                    setPubmedModalOpen(true);
                  }}
                >
                  <Paperclip size={14} />
                  Import from PMC
                </button>
              </div>
            )}
            <button
              type="button"
              className="upload-button"
              onClick={() => {
                setEffortOpen(false);
                setUploadOpen((prev) => !prev);
              }}
              aria-label="Upload options"
              aria-expanded={uploadOpen}
              disabled={sending}
            >
              <Plus size={18} />
            </button>
          </div>

          <div className="effort-wrap" ref={effortRef}>
            <button
              type="button"
              className="effort-trigger"
              aria-label="Response effort"
              aria-expanded={effortOpen}
              aria-controls="effort-options"
              disabled={sending}
              onClick={() => {
                setUploadOpen(false);
                setEffortOpen((prev) => !prev);
              }}
            >
              <span>{effortLabels[effort]}</span>
              <ChevronDown size={12} />
            </button>

            {effortOpen && (
              <div
                id="effort-options"
                className="effort-popover"
                role="group"
                aria-label="Effort levels"
              >
                {effortOptions.map((level) => (
                  <button
                    key={level}
                    type="button"
                    className="effort-option"
                    aria-pressed={effort === level}
                    onClick={() => {
                      setEffort(level);

                      if (id) {
                        saveChatEffort(id, level);
                      }

                      setEffortOpen(false);
                      textarea.current?.focus();
                    }}
                  >
                    <span>{effortLabels[level]}</span>
                    {effort === level && <Check size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="composer-submit"
            disabled={(!draft.trim() && attachments.length === 0) || sending}
            aria-label="Send message"
          >
            <ArrowUp size={18} />
          </button>
        </form>

        {settings.showDisclaimer && (
          <p className="disclaimer">
            Research support only — confirm findings against
            clinical guidelines and professional judgment.
          </p>
        )}
      </div>

      <PubMedModal
        isOpen={pubmedModalOpen}
        onClose={() => setPubmedModalOpen(false)}
        onAddToChat={handlePmcArticle}
      />
    </div>
  );
}
