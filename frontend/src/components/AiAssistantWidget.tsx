import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bot, X, Send, Trash2, Sparkles, MessageCircle } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { SupportedLanguage } from '../types';

type AssistantRole =
  | 'rural_gig_guide'
  | 'contract_project_guide'
  | 'artisan_assistant'
  | 'student_career_assistant';

interface ChatMsg {
  id: number;
  sender: 'user' | 'assistant';
  content: string;
  isDemoMode?: boolean;
}

const SUGGESTED_QUESTIONS: Record<SupportedLanguage, string[]> = {
  en: [
    'How does Voice-to-Bid work?',
    'How do project milestones & payments work?',
    'How can I earn credibility badges?',
  ],
  bn: [
    'ভয়েস-টু-বিড কীভাবে ব্যবহার করব?',
    'মাইলস্টোন পেমেন্ট কীভাবে কাজ করে?',
    'কিভাবে ব্যাজ ও ভেরিফিকেশন পাব?',
  ],
  hi: [
    'Voice-to-Bid कैसे काम करता है?',
    'माइलस्टोन और भुगतान कैसे होता है?',
    'मैं अपने कौशल का बैज कैसे प्राप्त करूँ?',
  ],
};

export function AiAssistantWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [assistantRole, setAssistantRole] = useState<AssistantRole>('rural_gig_guide');
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && user) {
      api
        .get('/ai/chat/history')
        .then((res) => {
          setSessionId(res.data.data.activeSessionId);
          setMessages(res.data.data.messages || []);
        })
        .catch(() => {});
    }
  }, [open, user]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;
    setError(null);
    setInput('');

    const tempMsg: ChatMsg = { id: Date.now(), sender: 'user', content };
    setMessages((prev) => [...prev, tempMsg]);
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        sessionId: sessionId ?? undefined,
        message: content,
        language,
        assistantRole,
      });
      setSessionId(res.data.data.sessionId);
      setMessages((prev) => [...prev, res.data.data.message]);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not reach BharatSkill AI Assistant.'));
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    if (sessionId) {
      await api.delete(`/ai/chat/history/${sessionId}`).catch(() => {});
    }
    setSessionId(null);
    setMessages([]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#17211C] px-4 py-3 text-xs font-bold text-white shadow-xl transition-transform hover:scale-105 cursor-pointer"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EA580C]">
            <Bot className="h-3.5 w-3.5 text-white" />
          </span>
          BharatSkill AI Assistant
        </button>
      ) : (
        <div className="flex h-[520px] w-[350px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#E7D7B9] bg-[#FFFDF7] shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#17211C] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#D4A72C]" />
              <div>
                <p className="text-xs font-extrabold">BharatSkill AI Assistant</p>
                <p className="text-[10px] text-white/75">English · বাংলা · हिन्दी</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {user && messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearHistory}
                  title="Clear chat"
                  className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close AI Assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Role & Language Selectors */}
          <div className="grid grid-cols-2 gap-2 border-b border-[#EFE7D6] bg-[#F9F5EB] p-2.5">
            <select
              value={assistantRole}
              onChange={(e) => setAssistantRole(e.target.value as AssistantRole)}
              className="rounded-lg border border-[#E7D7B9] bg-white px-2 py-1 text-[11px] font-semibold"
              aria-label="Assistant Role"
            >
              <option value="rural_gig_guide">Rural Gig Guide</option>
              <option value="contract_project_guide">Contract & Project Guide</option>
              <option value="artisan_assistant">Artisan Assistant</option>
              <option value="student_career_assistant">Student Career Assistant</option>
            </select>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="rounded-lg border border-[#E7D7B9] bg-white px-2 py-1 text-[11px] font-semibold"
              aria-label="Assistant Language"
            >
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {!user ? (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <MessageCircle className="mb-2 h-8 w-8 text-[#EA580C]" />
                <p className="text-xs font-bold text-[#17211C]">
                  Sign in to chat with BharatSkill AI Assistant
                </p>
                <p className="mt-1 text-[11px] text-[#4A5A52]">
                  Your regional-language conversations are securely saved to your account.
                </p>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="mt-3 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-bold text-white"
                >
                  Sign In
                </Link>
              </div>
            ) : (
              <>
                {messages.length === 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#4A5A52]">Suggested questions:</p>
                    {SUGGESTED_QUESTIONS[language].map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="block w-full rounded-xl border border-[#EFE7D6] bg-white px-3 py-2 text-left text-xs font-medium text-[#17211C] hover:border-[#EA580C] cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        m.sender === 'user'
                          ? 'bg-[#EA580C] text-white'
                          : 'border border-[#EFE7D6] bg-white text-[#17211C]'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-[#EFE7D6] bg-white px-3 py-2 text-xs text-[#4A5A52]">
                      Typing...
                    </div>
                  </div>
                )}

                {error && <p className="text-[11px] text-red-700">{error}</p>}
              </>
            )}
          </div>

          {/* Input */}
          {user && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-[#EFE7D6] bg-white p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask in EN, বাংলা, or हिन्दी..."
                className="flex-1 rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="rounded-xl bg-[#047857] p-2 text-white hover:bg-[#065F46] disabled:opacity-50 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
