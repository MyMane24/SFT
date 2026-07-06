import { useNavigate } from "react-router-dom"; // Import for navigation
import "../styles/whatsappChat.css";
import { formatIstTime } from "../utils/time";

const ChatList = ({ chats = [], activePhone, loading = false, error = null, onSelect }) => {
  const navigate = useNavigate(); // Hook for navigation

  const formatPhone = (phone) =>
    phone && phone.startsWith("91") ? phone.slice(2) : phone;

  const getAvatarColor = (name) => {
    const colors = ['#00a884', '#008069', '#0095f6', '#7f66ff', '#d62f2f', '#e59500'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div className="wa-chat-list">
      {/* Updated Header with Back Button */}
      <div className="wa-list-header">
        <button 
          className="wa-nav-back-btn" 
          onClick={() => navigate(-1)} 
          title="Go Back"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" className="">
            <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"></path>
          </svg>
        </button>
        <h3 className="wa-list-title">WhatsApp Chats</h3>
      </div>

      {loading && <p className="wa-chat-info">Loading conversations...</p>}
      {error && <p className="wa-chat-error">Error: {error}</p>}
      {!loading && chats.length === 0 && !error && (
        <p className="wa-chat-info">No conversations yet</p>
      )}

      {chats.map((c) => (
        <div
          key={c.phone}
          className={`wa-chat-item ${activePhone === c.phone ? "active" : ""}`}
          onClick={() => {
            onSelect && onSelect(c);
          }}
        >
          <div className="wa-chat-avatar" style={{ background: getAvatarColor(c.name ?? c.phone) }}>
            {(c.name ?? formatPhone(c.phone)).charAt(0).toUpperCase()}
          </div>

          <div className="wa-chat-content">
            <div className="wa-chat-top">
              <div className="wa-chat-name">
                {c.name ?? formatPhone(c.phone)}
                          {c.isVerified && <span className="wa-verified">✔</span>}
                {c.role && (
                  <span className={`wa-role ${c.role.toLowerCase()}`}>
                    {c.role.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="wa-chat-time">
                {formatIstTime(c.lastMessageTime)}
              </div>
            </div>

            <div className="wa-chat-bottom">
              <div className="wa-chat-preview">
                {c.lastMessage}
              </div>
              {c.unreadCount > 0 && (
                <span className="wa-unread-badge">
                  {c.unreadCount}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ChatList;
