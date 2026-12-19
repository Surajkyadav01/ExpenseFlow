import {
  AlertCircle,
  Bot,
  Check,
  Loader2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { supabase } from '../lib/supabase';
import {
  ParsedChatTransaction,
  parseChatTransactionIntent,
} from '../utils/finbotParser';
import { formatCurrency } from '../utils/formatters';
import { MAX_CHAT_MESSAGE_LENGTH } from '../utils/security';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  draftTx?: ParsedChatTransaction;
  draftStatus?: 'pending' | 'saving' | 'saved' | 'discarded';
}

const QUICK_PROMPTS = [
  'Is mahine kitna kharcha hua?',
  'Sabse zyada kharch kahan hua?',
  'Top income source kya hai?',
  'Add 250 for lunch via UPI',
] as const;

const WELCOME_MESSAGE: ChatMessage = {
  id: 'finbot_welcome',
  role: 'assistant',
  content:
    'Hi! I am FinBot. Ask me about your spending & income, or type something like "Add 250 for lunch via UPI" to log a transaction.',
};

export function FinBotWidget() {
  const { session } = useAuth();
  const { addTransaction, profile } = useFinance();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, errorMessage, isOpen]);

  if (!session) return null;

  const handleConfirmDraft = async (msgId: string) => {
    const target = messages.find((m) => m.id === msgId);
    if (!target?.draftTx || target.draftStatus !== 'pending') return;

    const draft = target.draftTx;
    setErrorMessage(null);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, draftStatus: 'saving' } : m))
    );

    const saved = await addTransaction({
      title: draft.title,
      amount: draft.amount,
      type: draft.type,
      category: draft.category,
      paymentMethod: draft.paymentMethod,
      date: draft.date,
      notes: 'Added via FinBot',
    });

    if (saved) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, draftStatus: 'saved' } : m))
      );
    } else {
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, draftStatus: 'pending' } : m))
      );
      setErrorMessage('Could not save transaction. Please try again.');
    }
  };

  const handleDiscardDraft = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.draftStatus === 'pending'
          ? { ...m, draftStatus: 'discarded' }
          : m
      )
    );
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;
    if (trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
      setErrorMessage(`Please keep messages under ${MAX_CHAT_MESSAGE_LENGTH} characters.`);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setErrorMessage(null);

    const parsedDraft = parseChatTransactionIntent(trimmed);
    if (parsedDraft) {
      const botDraftMsg: ChatMessage = {
        id: `b_${Date.now()}`,
        role: 'assistant',
        content: `I parsed this ${parsedDraft.type} entry. Confirm to save it:`,
        draftTx: parsedDraft,
        draftStatus: 'pending',
      };
      setMessages((prev) => [...prev, botDraftMsg]);
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke<{
        reply?: string;
        error?: string;
      }>('finbot', {
        body: { message: trimmed },
      });

      if (error || data?.error) {
        let detail = data?.error || error?.message || 'Unable to reach FinBot right now.';
        const maybeContext = (error as { context?: Response } | null)?.context;
        if (!data?.error && maybeContext && typeof maybeContext.json === 'function') {
          try {
            const errJson = await maybeContext.json();
            if (errJson?.error) {
              detail = String(errJson.error);
            }
          } catch {
            // fallback to existing detail
          }
        }
        setErrorMessage(detail);
        return;
      }

      if (!data?.reply) {
        setErrorMessage('FinBot returned an empty response. Please try again.');
        return;
      }

      const botMsg: ChatMessage = {
        id: `b_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unexpected error while contacting FinBot.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setErrorMessage(null);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open FinBot AI chat assistant"
          className="no-print-on-report fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 h-12 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white shadow-lg shadow-emerald-600/25 inline-flex items-center gap-2 text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090B0A]"
        >
          <Bot size={19} strokeWidth={2.2} />
          <span>FinBot</span>
        </button>
      )}

      {/* Compact Chat Drawer */}
      {isOpen && (
        <section
          aria-label="FinBot AI Assistant"
          className="no-print-on-report fixed bottom-20 right-4 left-4 sm:left-auto sm:w-[380px] lg:bottom-6 lg:right-6 z-50 rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] shadow-2xl flex flex-col overflow-hidden max-h-[min(540px,calc(100vh-7rem))]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-neutral-200 dark:border-[#232A26] bg-neutral-50/70 dark:bg-[#1B211E]/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-[#22C55E] flex items-center justify-center shrink-0">
                <Bot size={18} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-neutral-900 dark:text-[#F8FAFC] truncate">
                  FinBot
                </h2>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  Finance assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset chat"
                title="Reset chat"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-[#232A26] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close FinBot"
                title="Close"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-[#232A26] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-br-md'
                        : 'bg-neutral-100 dark:bg-[#1B211E] text-neutral-900 dark:text-[#F8FAFC] rounded-bl-md'
                    }`}
                  >
                    <p>{msg.content}</p>

                    {msg.draftTx && (
                      <div className="mt-2.5 rounded-xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-neutral-900 dark:text-[#F8FAFC] truncate">
                              {msg.draftTx.title}
                            </p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {msg.draftTx.category} • {msg.draftTx.paymentMethod}
                            </p>
                          </div>
                          <span
                            className={`font-bold tabular-nums shrink-0 ${
                              msg.draftTx.type === 'income'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {msg.draftTx.type === 'income' ? '+' : '-'}
                            {formatCurrency(msg.draftTx.amount, profile.currency)}
                          </span>
                        </div>

                        {msg.draftStatus === 'pending' && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleConfirmDraft(msg.id)}
                              className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                            >
                              <Check size={14} />
                              <span>Save Transaction</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDiscardDraft(msg.id)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-[#232A26] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1B211E] text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                            >
                              Discard
                            </button>
                          </div>
                        )}

                        {msg.draftStatus === 'saving' && (
                          <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400 pt-1">
                            <Loader2 size={13} className="animate-spin text-emerald-500" />
                            <span>Saving transaction...</span>
                          </div>
                        )}

                        {msg.draftStatus === 'saved' && (
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-[#22C55E] pt-1">
                            <Check size={13} />
                            <span>Saved to your ledger</span>
                          </div>
                        )}

                        {msg.draftStatus === 'discarded' && (
                          <p className="text-[11px] text-neutral-400 pt-1">
                            Discarded
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md px-3.5 py-2.5 bg-neutral-100 dark:bg-[#1B211E] text-neutral-600 dark:text-neutral-300 text-xs inline-flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin text-emerald-500" />
                  <span>FinBot is thinking...</span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-red-500/10 border border-red-500/25 px-3 py-2.5 text-xs text-red-600 dark:text-red-400 flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span className="break-words">{errorMessage}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick-Prompt Chips */}
          <div className="px-3.5 pt-2 pb-1.5 border-t border-neutral-100 dark:border-[#232A26] flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isLoading}
                onClick={() => sendMessage(prompt)}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-[#1B211E] hover:bg-emerald-500/12 hover:text-emerald-700 dark:hover:text-[#22C55E] border border-neutral-200 dark:border-[#232A26] text-[11px] font-medium text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-left"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 pt-1.5 flex items-center gap-2"
          >
            <input
              type="text"
              maxLength={MAX_CHAT_MESSAGE_LENGTH}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask FinBot or type "Add 250 lunch UPI"...'
              aria-label="Message FinBot"
              disabled={isLoading}
              className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm text-neutral-900 dark:text-[#F8FAFC] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
