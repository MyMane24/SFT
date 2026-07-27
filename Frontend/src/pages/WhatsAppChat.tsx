import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Send, Search, MessageCircle } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";

/* ─── Types ─── */
interface Chat {
  phone: string;
  name: string | null;
  role: string | null;
  isVerified: boolean;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  userId: number | null;
}

interface Message {
  id: number | string;
  phone: string;
  message: string;
  direction: "IN" | "OUT";
  type: string;
  timestamp: string;
}

/* ─── Helpers ─── */
function toUtcDate(timestamp: string | null): Date | null {
  if (!timestamp) return null;
  const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(timestamp);
  const normalized = hasTz ? timestamp : `${timestamp}Z`;
  const dt = new Date(normalized);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatIstTime(timestamp: string | null): string {
  const dt = toUtcDate(timestamp);
  if (!dt) return "";
  return dt.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function formatPhone(phone: string) {
  return phone?.startsWith("91") ? phone.slice(2) : phone;
}

function getAvatarColor(name: string) {
  const colors = ["#00a884", "#008069", "#0095f6", "#7f66ff", "#d62f2f", "#e59500"];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

/* ─── ChatList (Left Sidebar) ─── */
function ChatList({
  chats,
  activePhone,
  loading,
  onSelect,
}: {
  chats: Chat[];
  activePhone: string | null;
  loading: boolean;
  onSelect: (chat: Chat) => void;
}) {
  const [filter, setFilter] = useState("");

  const filtered = chats.filter((c) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    const name = (c.name ?? formatPhone(c.phone)).toLowerCase();
    return name.includes(q) || c.phone.includes(q);
  });

  return (
    <div className="w-[360px] flex-shrink-0 bg-white border-r border-gray-200 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center gap-3 sticky top-0 z-10">
        <h3 className="text-lg font-bold text-gray-900">WhatsApp Chats</h3>
        <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">{chats.length}</span>
      </div>

      {/* Search */}
      <div className="px-3 py-2 border-b border-gray-100">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search chats..."
            className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {loading && <p className="text-center text-gray-400 text-sm py-8">Loading conversations...</p>}
        {!loading && filtered.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-8">No conversations yet</p>
        )}
        {filtered.map((c) => (
          <div
            key={c.phone}
            onClick={() => onSelect(c)}
            className={`flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-gray-50 transition-colors ${
              activePhone === c.phone ? "bg-gray-100" : "hover:bg-gray-50"
            }`}
          >
            {/* Avatar */}
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white font-medium text-lg flex-shrink-0"
              style={{ background: getAvatarColor(c.name ?? c.phone) }}
            >
              {(c.name ?? formatPhone(c.phone)).charAt(0).toUpperCase()}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-baseline">
                <span className="font-medium text-sm text-gray-900 truncate">
                  {c.name ?? formatPhone(c.phone)}
                </span>
                <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                  {formatIstTime(c.lastMessageTime)}
                </span>
              </div>
              <div className="flex justify-between items-center mt-0.5">
                <span className="text-xs text-gray-500 truncate max-w-[85%]">{c.lastMessage}</span>
                {c.unreadCount > 0 && (
                  <span className="bg-green-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                    {c.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── MessageBubble ─── */
function MessageBubble({ message }: { message: Message }) {
  const isOut = message.direction === "OUT";
  return (
    <div className={`max-w-[65%] mb-2 ${isOut ? "self-end" : "self-start"}`}>
      <div
        className={`px-3 py-1.5 rounded-lg text-sm leading-relaxed shadow-sm ${
          isOut
            ? "bg-[#d9fdd3] rounded-tr-none"
            : "bg-white rounded-tl-none"
        }`}
      >
        {message.message}
      </div>
      <div className={`text-[10px] text-gray-400 mt-0.5 ${isOut ? "text-right" : "text-left"}`}>
        {formatIstTime(message.timestamp)}
      </div>
    </div>
  );
}

/* ─── ChatWindow (Right Panel) ─── */
function ChatWindow({
  chat,
  messages,
  onSend,
}: {
  chat: Chat;
  messages: Message[];
  onSend: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await onSend(text.trim());
      setText("");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const displayName = chat.name ?? formatPhone(chat.phone);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-50 border-b border-gray-200 flex-shrink-0">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
          style={{ background: getAvatarColor(displayName) }}
        >
          {displayName.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="font-semibold text-sm text-gray-900 flex items-center gap-1">
            {displayName}
            {chat.isVerified && <span className="text-green-500 text-xs">✔</span>}
          </div>
          {chat.role && (
            <span className="text-[10px] font-bold uppercase bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded">
              {chat.role}
            </span>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto px-[6%] py-4 flex flex-col"
        style={{
          backgroundImage:
            'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")',
          backgroundRepeat: "repeat",
          backgroundSize: "400px",
          backgroundColor: "#efeae2",
        }}
      >
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border-t border-gray-200">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message"
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
        <button
          onClick={handleSend}
          disabled={!text.trim() || sending}
          className="p-2 rounded-full bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}

/* ─── Main Page ─── */
export default function WhatsAppChat() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [activePhone, setActivePhone] = useState<string | null>(null);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  /* Load conversation list */
  const loadChats = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    try {
      setLoadingChats(true);
      const data = await apiService.getWhatsAppConversations(token, { signal });
      if (signal?.aborted) return;
      setChats(Array.isArray(data) ? data : []);
    } catch {
      setChats([]);
    } finally {
      setLoadingChats(false);
    }
  }, [token]);

  /* Load messages for a phone */
  const loadMessages = useCallback(
    async (phone: string, signal?: AbortSignal) => {
      if (!token || !phone) return;
      try {
        const data = await apiService.getWhatsAppChat(token, phone, { signal });
        if (signal?.aborted) return;
        setMessages(Array.isArray(data) ? data : []);

        // Update last message + clear unread
        const last = Array.isArray(data) && data.length > 0 ? data[data.length - 1] : null;
        setChats((prev) =>
          prev.map((c) =>
            c.phone === phone
              ? {
                  ...c,
                  lastMessage: last?.message ?? c.lastMessage,
                  lastMessageTime: last?.timestamp ?? c.lastMessageTime,
                  unreadCount: 0,
                }
              : c
          )
        );
      } catch {
        setMessages([]);
      }
    },
    [token]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadChats(controller.signal);
    return () => controller.abort();
  }, [loadChats]);

  useEffect(() => {
    if (!activePhone) {
      setMessages([]);
      setSelectedChat(null);
      return;
    }
    setMessages([]);
    const controller = new AbortController();
    loadMessages(activePhone, controller.signal);
    return () => controller.abort();
  }, [activePhone, loadMessages]);

  useEffect(() => {
    if (!activePhone) return;
    const updated = chats.find((c) => c.phone === activePhone);
    if (updated) setSelectedChat(updated);
  }, [activePhone, chats]);

  const handleSelectChat = (chat: Chat) => {
    setActivePhone(chat.phone);
    setSelectedChat(chat);
    setChats((prev) => prev.map((c) => (c.phone === chat.phone ? { ...c, unreadCount: 0 } : c)));
  };

  const handleBack = () => {
    setActivePhone(null);
    setSelectedChat(null);
  };

  const handleSend = async (text: string) => {
    if (!token || !activePhone) return;
    await apiService.sendWhatsAppMessage(token, activePhone, text);
    await loadMessages(activePhone);
  };

  const activeChat = selectedChat ?? (activePhone ? { phone: activePhone, name: null, role: null, isVerified: false, lastMessage: "", lastMessageTime: "", unreadCount: 0, userId: null } : null);

  return (
    <div className="flex flex-col h-[70vh] bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Chat List */}
        <ChatList chats={chats} activePhone={activePhone} loading={loadingChats} onSelect={handleSelectChat} />

        {/* Right: Chat Window */}
        <div className="flex-1 flex flex-col bg-[#efeae2] min-w-0">
          {activeChat ? (
            <ChatWindow chat={activeChat} messages={messages} onSend={handleSend} />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 text-gray-400">
              <MessageCircle size={48} className="mb-3 opacity-40" />
              <p className="text-sm">Select a chat to start messaging</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
