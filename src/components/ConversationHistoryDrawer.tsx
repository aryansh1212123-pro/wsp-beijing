import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  History,
  MessageSquare,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { MODE_METADATA } from '../i18n/translations.ts';
import type {
  AppLanguage,
  ArchivedConversation,
  ChatMessage,
  EcoModeId,
} from '../types/eco.ts';

export interface HistorySelectionPayload {
  message: ChatMessage;
  archivedSessionId?: string;
}

interface ConversationHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeMode: EcoModeId;
  language: AppLanguage;
  currentMessages: ChatMessage[];
  archivedSessions: ArchivedConversation[];
  reducedMotion?: boolean;
  onSelectMessage: (payload: HistorySelectionPayload) => void;
  onRestoreSession: (archivedId: string) => void;
  onDeleteArchivedSession: (archivedId: string) => void;
}

function summarizeMessageSnippet(text: string, maxLen = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 3)}...` : clean;
}

export function ConversationHistoryDrawer({
  isOpen,
  onClose,
  activeMode,
  language,
  currentMessages,
  archivedSessions,
  reducedMotion = false,
  onSelectMessage,
  onRestoreSession,
  onDeleteArchivedSession,
}: ConversationHistoryDrawerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const meta = MODE_METADATA[activeMode];

  // Exclude untouched welcome banner from history list so real Q&A stands out
  const realCurrentMessages = useMemo(
    () => currentMessages.filter((m) => !m.id.startsWith('welcome-')),
    [currentMessages],
  );

  // Clear search query cleanly when closing or switching modes
  useEffect(() => {
    setSearchTerm('');
  }, [activeMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 120);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  const query = searchTerm.trim().toLowerCase();

  const filteredCurrent = useMemo(() => {
    const ordered = [...realCurrentMessages].reverse();
    if (!query) return ordered;
    return ordered.filter((m) => m.content.toLowerCase().includes(query));
  }, [realCurrentMessages, query]);

  const filteredArchived = useMemo(() => {
    return archivedSessions
      .map((session) => {
        const usable = session.messages.filter((m) => !m.id.startsWith('welcome-'));
        const ordered = [...usable].reverse();
        const matched = query
          ? ordered.filter(
              (m) =>
                m.content.toLowerCase().includes(query) ||
                session.title.toLowerCase().includes(query),
            )
          : ordered;
        return {
          ...session,
          matchedMessages: matched,
        };
      })
      .filter((s) => s.matchedMessages.length > 0);
  }, [archivedSessions, query]);

  const totalMessageCount =
    realCurrentMessages.length +
    archivedSessions.reduce(
      (sum, s) => sum + s.messages.filter((m) => !m.id.startsWith('welcome-')).length,
      0,
    );

  return (
    <div
      className={`fixed inset-0 z-50 ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      {/* Translucent Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/55 backdrop-blur-[2px] ${
          reducedMotion ? '' : 'transition-opacity duration-300'
        } ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Right Slide-Out Drawer Panel */}
      <aside
        id="conversation-history-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="conversation-history-title"
        className={`absolute inset-y-0 right-0 w-full max-w-md flex flex-col theme-surface bg-[var(--surface-elevated)] text-[var(--text-primary)] border-l border-[#D4AF6A]/45 shadow-2xl ${
          reducedMotion ? '' : 'transition-transform duration-300 ease-out'
        } ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-[#064E3B] text-[#F5F0E5] border-b border-[#D4AF6A]/35 flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#D4AF6A] shrink-0" />
              <h2
                id="conversation-history-title"
                className="font-display text-2xl font-semibold leading-none tracking-tight"
              >
                Conversation History
              </h2>
            </div>
            <p className="text-xs text-[#DCEFE5]/85 flex items-center gap-1.5 flex-wrap">
              <span aria-hidden="true">{meta.iconEmoji}</span>
              <span className="font-medium">{meta.title[language]}</span>
              <span className="opacity-65">·</span>
              <span className="font-mono-tabular text-[11px] text-[#D4AF6A]">
                {totalMessageCount} saved {totalMessageCount === 1 ? 'message' : 'messages'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Conversation History drawer"
            className="p-2 rounded-lg bg-[#071B18]/65 border border-white/15 hover:border-[#D4AF6A] text-[#F5F0E5] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Guidance Bar */}
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#D4AF6A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${meta.title[language]} messages...`}
              aria-label="Filter conversation history"
              className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear history filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 opacity-65 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="text-[11px] opacity-75 leading-snug">
            Click any previous message to re-populate the chat area, highlight that insight, and load follow-up suggestions.
          </p>
        </div>

        {/* Scrollable History List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {totalMessageCount === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center space-y-2.5 my-6">
              <MessageSquare className="w-7 h-7 text-[#D4AF6A] mx-auto opacity-85" />
              <p className="font-display text-xl font-semibold">No messages yet in {meta.title[language]}</p>
              <p className="text-xs opacity-75 leading-relaxed">
                Ask a question or click any suggested prompt in the chat workspace. Your questions and AI insights will appear here automatically.
              </p>
            </div>
          ) : filteredCurrent.length === 0 && filteredArchived.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] p-6 text-center space-y-2 my-6">
              <p className="text-sm font-semibold">No matching messages</p>
              <p className="text-xs opacity-75">
                No messages in {meta.title[language]} matched “{searchTerm}”.
              </p>
            </div>
          ) : (
            <>
              {/* Active Conversation Section */}
              {filteredCurrent.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular uppercase tracking-wider text-[#D4AF6A]">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3" />
                      <span>Current Session ({filteredCurrent.length})</span>
                    </span>
                    <span className="opacity-75">Newest first</span>
                  </div>

                  <ul className="space-y-2" aria-label="Current session messages">
                    {filteredCurrent.map((msg) => {
                      const isUser = msg.role === 'user';
                      return (
                        <li key={msg.id}>
                          <button
                            type="button"
                            onClick={() => onSelectMessage({ message: msg })}
                            className="w-full text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 hover:border-[#D4AF6A] hover:bg-[#D4AF6A]/10 p-3.5 transition-colors cursor-pointer group space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                                  isUser
                                    ? 'bg-[#064E3B] text-[#F5F0E5]'
                                    : 'bg-[#D4AF6A]/20 text-[#D4AF6A]'
                                }`}
                              >
                                {isUser ? (
                                  <User className="w-2.5 h-2.5" />
                                ) : (
                                  <Sparkles className="w-2.5 h-2.5" />
                                )}
                                <span>{isUser ? 'Your Prompt' : meta.aiTitle[language]}</span>
                              </span>
                              <span className="opacity-65 flex items-center gap-1">
                                <span>{msg.timestamp}</span>
                                <ArrowUpRight className="w-3 h-3 text-[#D4AF6A] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </span>
                            </div>

                            <p className="text-xs leading-relaxed opacity-90 break-words">
                              {summarizeMessageSnippet(msg.content)}
                            </p>

                            <p className="text-[10px] text-[#D4AF6A] font-medium">
                              {isUser
                                ? 'Revisit in chat & pre-fill prompt'
                                : 'Revisit insight & show follow-up suggestions'}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Saved Earlier Sessions (Auto-Archived on Clear Chat) */}
              {filteredArchived.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular uppercase tracking-wider text-[#D4AF6A]">
                    <span className="inline-flex items-center gap-1.5">
                      <Archive className="w-3 h-3" />
                      <span>Saved Conversations ({filteredArchived.length})</span>
                    </span>
                  </div>

                  {filteredArchived.map((session) => (
                    <div
                      key={session.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/55 overflow-hidden"
                    >
                      <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 bg-[var(--surface-elevated)]">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{session.title}</p>
                          <p className="text-[10px] opacity-65 font-mono-tabular">
                            Saved {session.savedAt} · {session.matchedMessages.length} msgs
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRestoreSession(session.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] text-[10px] font-semibold cursor-pointer"
                          >
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteArchivedSession(session.id)}
                            aria-label={`Delete saved conversation ${session.title}`}
                            className="p-1 rounded-lg opacity-65 hover:opacity-100 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <ul className="divide-y divide-[var(--border-subtle)]">
                        {session.matchedMessages.map((msg) => {
                          const isUser = msg.role === 'user';
                          return (
                            <li key={msg.id}>
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectMessage({
                                    message: msg,
                                    archivedSessionId: session.id,
                                  })
                                }
                                className="w-full text-left px-3.5 py-2.5 hover:bg-[#D4AF6A]/10 transition-colors cursor-pointer space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                                  <span className="font-semibold text-[#D4AF6A]">
                                    {isUser ? 'You' : meta.aiTitle[language]}
                                  </span>
                                  <span className="opacity-65">{msg.timestamp}</span>
                                </div>
                                <p className="text-xs opacity-85 leading-snug break-words">
                                  {summarizeMessageSnippet(msg.content, 110)}
                                </p>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
