import { useEffect, useState } from "react";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";

const formatPhone = (phone) =>
  phone && phone.startsWith("91") ? phone.slice(2) : phone;

const ChatWindow = ({ chat, messages = [], onRefresh }) => {
  const [isTyping, setIsTyping] = useState(false);

  if (!chat) {
    return <div className="wa-empty">Select a chat</div>;
  }

  const phone = chat.phone;
  const displayName = chat.name ? chat.name : formatPhone(chat.phone);

  /* =========================
     AUTO SCROLL TO BOTTOM
  ========================= */
  useEffect(() => {
    const el = document.querySelector(".wa-messages");
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  /* =========================
     TYPING INDICATOR (UI ONLY)
  ========================= */
  useEffect(() => {
    if (!isTyping) return;
    const timer = setTimeout(() => setIsTyping(false), 1200);
    return () => clearTimeout(timer);
  }, [isTyping]);

  return (
    <div className="wa-chat-window">
      {/* =========================
         HEADER
      ========================= */}
      <div className="wa-chat-header">
        <div className="wa-avatar">
          {displayName.charAt(0).toUpperCase()}
        </div>

        <div className="wa-chat-header-info">
          <div className="wa-chat-title">
            {displayName}
            {chat.isVerified && (
                          <span className="wa-verified">✔</span>
            )}
          </div>

          {chat.role && (
            <div className={`wa-role ${chat.role}`}>
              {chat.role.toUpperCase()}
            </div>
          )}
        </div>
      </div>

      {/* =========================
         MESSAGES
      ========================= */}
      <div className="wa-messages">
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}

        {isTyping && (
                  <div className="wa-typing">typing…</div>
        )}
      </div>

      {/* =========================
         INPUT
      ========================= */}
      <MessageInput
        phone={phone}
        onSent={onRefresh}
        onTyping={() => setIsTyping(true)}
        disabled={chat.status === "Inactive"}
      />
    </div>
  );
};

export default ChatWindow;
