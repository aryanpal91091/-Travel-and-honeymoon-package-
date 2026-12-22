import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { ChatMessage } from '../types';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_QUESTIONS = [
  'Suggest a 5-day trip under ₹15,000.',
  'Which is better, Manali or Kashmir?',
  'Show me the cheapest Goa packages.',
  'What is the best time to visit Kerala?',
  'How can I cancel my booking?',
];

function getOrCreateSessionId(): string {
  const existing = localStorage.getItem('ww_ai_session');
  if (existing) return existing;
  const created = `ww-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem('ww_ai_session', created);
  return created;
}

function renderFormattedLine(line: string, onNavigate: () => void) {
  // Parse markdown links [label](/path) and **bold** safely without dangerouslySetInnerHTML
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\[[^\]]+\]\(\/[^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('[')) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        parts.push(
          <Link
            key={`${match.index}-${m[2]}`}
            to={m[2]}
            onClick={onNavigate}
            className="font-semibold text-[#123B5D] underline decoration-[#20B8A9] underline-offset-2 hover:text-[#20B8A9]"
          >
            {m[1]}
          </Link>
        );
      }
    } else if (token.startsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-[#172B4D]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs text-[#123B5D]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

export default function AIAssistantWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [sessionId] = useState(getOrCreateSessionId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    api
      .get(`/ai/history/${sessionId}`)
      .then(({ data }) => {
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      })
      .catch(() => {
        // Silent initial history load
      });
  }, [sessionId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError(null);
    setInput('');
    const optimisticUser: ChatMessage = { role: 'user', content: trimmed };
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const { data } = await api.post('/ai/chat', {
        message: trimmed,
        sessionId,
      });
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      } else if (data.reply) {
        setMessages((prev) => [...prev, data.reply]);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Assistant is temporarily busy. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{ prompt?: string }>;
      setOpen(true);
      if (custom.detail?.prompt) {
        sendMessage(custom.detail.prompt);
      }
    };
    window.addEventListener('open-wanderwise-ai', handler);
    return () => window.removeEventListener('open-wanderwise-ai', handler);
  });

  const handleClear = async () => {
    try {
      await api.delete(`/ai/history/${sessionId}`);
      setMessages([]);
      setError(null);
    } catch {
      setMessages([]);
    }
  };

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-50 pointer-events-none lg:inset-x-auto lg:bottom-5 lg:right-5">
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="pointer-events-auto fixed inset-0 bg-[#0C2942]/45 backdrop-blur-[2px] lg:hidden"
            />
            <motion.section
              initial={{ opacity: 0, y: 32, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.98 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              aria-label="WanderWise AI Assistant"
              className="pointer-events-auto relative flex h-[85vh] w-full flex-col overflow-hidden rounded-t-[28px] border border-slate-200 bg-white shadow-2xl lg:mb-3 lg:h-[560px] lg:max-h-[80vh] lg:w-[410px] lg:rounded-[28px]"
            >
              {/* Mobile drag handle */}
              <div className="flex justify-center bg-[#123B5D] pt-2 lg:hidden">
                <span className="h-1 w-10 rounded-full bg-white/30" />
              </div>
            {/* Header */}
            <div className="flex items-center justify-between bg-[#123B5D] px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#20B8A9] text-white shadow-sm">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold leading-tight">
                    WanderWise AI Assistant
                  </h2>
                  <p className="flex items-center gap-1 text-[11px] text-teal-200">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Grounded in live packages & policies
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Clear conversation"
                    className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Assistant"
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-[#F8FAFC] p-4">
              {messages.length === 0 && (
                <div className="space-y-4">
                  <div className="flex gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#123B5D] text-white">
                      <Sparkles className="h-4 w-4 text-[#20B8A9]" />
                    </span>
                    <div className="rounded-2xl rounded-tl-none border border-slate-100 bg-white p-3.5 text-sm text-[#172B4D] shadow-sm">
                      <p className="font-semibold text-[#123B5D]">
                        Hi{user ? ` ${user.name.split(' ')[0]}` : ''}! Ready to plan your next trip?
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Ask me about package prices, itineraries, hotels, active coupons, seasonal
                        recommendations, or your booking policies.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Suggested questions
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_QUESTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendMessage(q)}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-[#123B5D] transition hover:border-[#20B8A9] hover:bg-[#E6F7F5]"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {messages.map((msg, idx) => (
                <div
                  key={msg._id || idx}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                      msg.role === 'user' ? 'bg-[#FF9F43]' : 'bg-[#123B5D]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <UserIcon className="h-3.5 w-3.5" />
                    ) : (
                      <Bot className="h-3.5 w-3.5 text-[#20B8A9]" />
                    )}
                  </span>

                  <div
                    className={`max-w-[82%] space-y-2 rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                      msg.role === 'user'
                        ? 'rounded-tr-none bg-[#123B5D] text-white'
                        : 'rounded-tl-none border border-slate-100 bg-white text-[#172B4D]'
                    }`}
                  >
                    <div className="space-y-1.5 leading-relaxed">
                      {msg.content.split('\n').map((line, lIdx) => (
                        <p key={lIdx} className="text-[13px]">
                          {msg.role === 'assistant'
                            ? renderFormattedLine(line, () => setOpen(false))
                            : line}
                        </p>
                      ))}
                    </div>

                    {msg.role === 'assistant' && msg.links && msg.links.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.links.map((l, linkIdx) => (
                          <Link
                            key={`${l.url}-${linkIdx}`}
                            to={l.url}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#E6F7F5] px-2.5 py-1 text-[11px] font-semibold text-[#123B5D] transition hover:bg-[#20B8A9] hover:text-white"
                          >
                            {l.label}
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#123B5D] text-white">
                    <Bot className="h-3.5 w-3.5 text-[#20B8A9]" />
                  </span>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-none border border-slate-100 bg-white px-4 py-3 shadow-sm">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#20B8A9] [animation-delay:-0.2s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#20B8A9] [animation-delay:-0.1s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#20B8A9]" />
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about trips, budgets, hotels..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-[#172B4D] placeholder-slate-400 focus:border-[#20B8A9] focus:bg-white focus:outline-none"
                disabled={sending}
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#20B8A9] text-white transition hover:bg-[#17988B] active:scale-95 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            </motion.section>
          </>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle WanderWise AI Assistant"
        className="pointer-events-auto hidden items-center gap-2.5 rounded-full bg-[#123B5D] px-5 py-3.5 text-sm font-semibold text-white shadow-xl transition hover:scale-105 hover:bg-[#0C2942] lg:flex"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-[#20B8A9]">
          <MessageCircle className="h-3.5 w-3.5 text-white" />
        </span>
        <span>WanderWise AI</span>
      </button>
    </div>
  );
}
