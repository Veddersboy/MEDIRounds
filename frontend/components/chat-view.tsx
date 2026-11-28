"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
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
  X,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { useApp } from "./app-provider";
import { repository } from "@/lib/repository";
import { exportChatAsPdf } from "./pdf-export";
import { Attachment, ChatSession, Message } from "@/lib/types";
import { PubMedModal } from "./pubmed-modal";

const apiBase =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

function cleanUserContent(content: string) {
  // If the prompt ends with a double newline before user content:
  const doubleNewline = content.indexOf("\n\n");
  if (content.startsWith("The user is a") && doubleNewline !== -1) {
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

  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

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

  // Scroll to latest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session?.messages.length, sending]);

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

  // Send a message (with optional attachments)
  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      const currentAttachments = [...attachments];

      if (!content && currentAttachments.length === 0) return;
      if (sending) return;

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
        await repository.sendMessage(target!, messageContent);

        // Reload conversation after response
        const current = await repository.getSession(target!);

        setSession(current);
        await refresh();
      } catch (e) {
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
    [id, refresh, router, sending, attachments]
  );

  // Export conversation as Markdown
  function exportChat() {
    if (!session) return;

    const body = session.messages
      .map(
        (m) =>
          `## ${m.role === "user" ? "User" : "Rounds"}\n\n${
            m.role === "user" ? cleanUserContent(m.content) : m.content
          }`
      )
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

            <div className="prompts">
              {[
                "Compare major classes of type 2 diabetes medications",
                "What should be considered when interpreting HbA1c?",
                "Summarize approaches to managing diabetes with CKD",
              ].map((p) => (
                <button
                  key={p}
                  onClick={() => void send(p)}
                >
                  {p}
                  <Plus size={15} />
                </button>
              ))}
            </div>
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

                <div className="message-content">
                  {m.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {m.content}
                    </ReactMarkdown>
                  ) : (
                    cleanUserContent(m.content)
                  )}
                </div>

                {/* Citations */}
                {m.citations?.length ? (
                  <div className="citations">
                    {m.citations.map((c, i) => (
                      <a
                        href={c.url || "#"}
                        target="_blank"
                        rel="noreferrer"
                        key={`${c.title}-${i}`}
                      >
                        {c.title}
                      </a>
                    ))}
                  </div>
                ) : null}

                {/* Copy assistant answer */}
                {m.role === "assistant" && (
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
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <textarea
            ref={textarea}
            rows={1}
            aria-label="Message Rounds"
            placeholder={
              attachments.length > 0
                ? "Add a message about your document(s)..."
                : "Ask a diabetes research question..."
            }
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);

              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(
                e.target.scrollHeight,
                160
              )}px`;
            }}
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
              onClick={() => setUploadOpen((v) => !v)}
              aria-label="Upload options"
              aria-expanded={uploadOpen}
              disabled={sending}
            >
              <Plus size={18} />
            </button>
          </div>

          <button
            type="submit"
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
