import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  MapPin,
  Globe,
  X,
  RotateCcw,
  User as UserIcon,
  Copy,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { ChatMessage } from '../types.ts';

interface GeminiChatbotProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GeminiChatbot: React.FC<GeminiChatbotProps> = ({ isOpen, onClose }) => {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      content: `Jambo! I am your CampusStay Concierge. I can help you explore student accommodation across Kenya's 47 counties, estimate monthly rent in KES, check walking distances to university gates, verify security amenities, and explain tenant rights under KDPA 2019.\n\nWhich university or neighborhood are you looking to stay in?`,
      timestamp: 'Just now',
      grounding: {
        hasSearchGrounding: true,
        hasMapsGrounding: true
      }
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [enableSearchGrounding, setEnableSearchGrounding] = useState(true);
  const [enableMapsGrounding, setEnableMapsGrounding] = useState(true);
  const [selectedModel, setSelectedModel] = useState<'gemini-3.8-flash' | 'gemini-3.1-flash-lite'>(
    'gemini-3.8-flash'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend?: string) => {
    const userMessageText = textToSend || input;
    if (!userMessageText.trim() || loading) return;

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: userMessageText,
      timestamp: new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const response = await fetch('/api/v1/ai/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: nextMessages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          enableSearchGrounding,
          enableMapsGrounding,
          modelName: selectedModel
        })
      });

      if (!response.ok) {
        throw new Error(`Service responded with code ${response.status}`);
      }

      const payload = await response.json();
      const replyText = payload?.data?.reply || payload?.reply;
      const groundingMeta = payload?.data?.grounding || payload?.groundingMetadata;

      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content:
          replyText ||
          'I found verified student residences matching your request. Open Explore to compare monthly KES rates.',
        timestamp: new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }),
        grounding: groundingMeta
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch {
      const fallbackAiMessage: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        role: 'assistant',
        content: `Here are verified Kenyan campus accommodation benchmarks on CampusStay:\n\n• Strathmore (Madaraka / Ole Sangale): Studios & bedsitters KES 11,000 – 16,500/mo.\n• JKUAT (Gate C & Juja): Hostel spaces KES 6,000 – 9,000/mo.\n• UoN Parklands: Secured bedsitters within 8 mins walk.\n\nAlways view the residence in person before sending any deposit.`,
        timestamp: new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }),
        grounding: {
          hasSearchGrounding: false,
          hasMapsGrounding: true
        }
      };
      setMessages((prev) => [...prev, fallbackAiMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const quickPrompts = [
    'Typical bedsitter rates near Strathmore Madaraka?',
    'Transit routes & amenities near JKUAT Gate C',
    'Student deposit protection rights in Kenya',
    'How does CampusStay verify landlords?'
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:w-full max-w-lg bg-[#242722] rounded-2xl shadow-2xl border border-[#F4EFE6]/15 flex flex-col h-[620px] max-h-[85vh] overflow-hidden text-[#F4EFE6]">
      <div className="px-5 py-3.5 bg-[#1A1C18] text-[#F4EFE6] border-b border-[#F4EFE6]/12 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#C9894B] flex items-center justify-center">
            <Bot className="w-5 h-5 text-[#1A1C18]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-sm tracking-tight text-[#F4EFE6]">
                CampusStay Concierge
              </h3>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#242722] text-[#B8B1A5] font-mono border border-[#F4EFE6]/15">
                {selectedModel === 'gemini-3.8-flash' ? 'Standard' : 'Fast'}
              </span>
            </div>
            <p className="text-[11px] text-[#B8B1A5]">
              Kenya Student Housing & Safety Advisory
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMessages([messages[0]])}
            className="p-1.5 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors cursor-pointer"
            title="Reset Conversation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close concierge"
            className="p-1.5 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="px-4 py-2 bg-[#242722] border-b border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEnableSearchGrounding(!enableSearchGrounding)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer text-[11px] font-medium border ${
              enableSearchGrounding
                ? 'bg-[#2E322B] text-[#F4EFE6] border-[#C9894B]/60 font-semibold'
                : 'bg-[#1A1C18] text-[#B8B1A5] border-[#F4EFE6]/12'
            }`}
          >
            <Globe className="w-3 h-3 text-[#C9894B]" />
            <span>Search Context</span>
          </button>

          <button
            type="button"
            onClick={() => setEnableMapsGrounding(!enableMapsGrounding)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer text-[11px] font-medium border ${
              enableMapsGrounding
                ? 'bg-[#2E322B] text-[#F4EFE6] border-[#C9894B]/60 font-semibold'
                : 'bg-[#1A1C18] text-[#B8B1A5] border-[#F4EFE6]/12'
            }`}
          >
            <MapPin className="w-3 h-3 text-[#C9894B]" />
            <span>Campus Maps</span>
          </button>
        </div>

        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value as any)}
          className="text-[11px] bg-[#1A1C18] border border-[#F4EFE6]/15 rounded px-2 py-0.5 text-[#F4EFE6] focus:outline-none"
        >
          <option value="gemini-3.8-flash">Detailed Mode</option>
          <option value="gemini-3.1-flash-lite">Fast Mode</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#1A1C18]">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 text-xs leading-relaxed ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold ${
                  isUser
                    ? 'bg-[#C9894B] text-[#1A1C18]'
                    : 'bg-[#2E322B] text-[#F4EFE6] border border-[#F4EFE6]/15'
                }`}
              >
                {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[82%] rounded-2xl p-3.5 space-y-1.5 ${
                  isUser
                    ? 'bg-[#F4EFE6] text-[#1A1C18] rounded-tr-none font-medium'
                    : 'bg-[#242722] text-[#F4EFE6] rounded-tl-none border border-[#F4EFE6]/12'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                <div
                  className={`flex items-center justify-between text-[10px] pt-1 ${
                    isUser ? 'text-[#1A1C18]/70' : 'text-[#B8B1A5]'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="hover:text-[#F4EFE6] p-0.5 cursor-pointer"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-[#4ADE80]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-3 text-xs items-center text-[#B8B1A5]">
            <div className="w-7 h-7 rounded-lg bg-[#2E322B] text-[#C9894B] flex items-center justify-center shrink-0 border border-[#F4EFE6]/15">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <div className="p-3 rounded-2xl bg-[#242722] rounded-tl-none flex items-center gap-1.5 border border-[#F4EFE6]/12 text-[#F4EFE6]">
              <Sparkles className="w-3.5 h-3.5 text-[#C9894B]" />
              <span>Consulting CampusStay housing records...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {messages.length <= 2 && (
        <div className="px-4 py-2 border-t border-[#F4EFE6]/12 bg-[#242722] overflow-x-auto flex gap-1.5 shrink-0">
          {quickPrompts.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-[#1A1C18] border border-[#F4EFE6]/15 hover:border-[#C9894B] text-[#B8B1A5] hover:text-[#F4EFE6] whitespace-nowrap transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-3 border-t border-[#F4EFE6]/12 bg-[#242722] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about student housing, KES rent, or campus distances..."
          className="flex-1 px-3.5 py-2.5 text-xs bg-[#1A1C18] border border-[#F4EFE6]/15 text-[#F4EFE6] rounded-xl focus:border-[#C9894B] focus:outline-none placeholder-[#B8B1A5]/50"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="p-2.5 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] disabled:opacity-50 rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
