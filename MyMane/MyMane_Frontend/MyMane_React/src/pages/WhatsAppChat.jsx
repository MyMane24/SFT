import { useCallback, useEffect, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { toast } from "react-toastify";
import ChatList from "../components/ChatList";
import ChatWindow from "../components/ChatWindow";
import { getChat, getConversations } from "../services/whatsappApi";
import "../styles/whatsappChat.css";

const SIGNALR_HUB_URL = import.meta.env.VITE_SIGNALR_HUB_URL || "/hubs/whatsapp";

const WhatsAppChat = () => {
  const [chats, setChats] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [activePhone, setActivePhone] = useState(null);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const activePhoneRef = useRef(null);

  useEffect(() => {
    activePhoneRef.current = activePhone;
  }, [activePhone]);

  const loadChats = useCallback(async () => {
    try {
      setLoadingChats(true);
      const data = await getConversations();
      setChats(data || []);
    } catch (err) {
      console.error("Error loading conversations:", err);
      toast.error(err.message || "Failed to load conversations");
      setChats([]);
    } finally {
      setLoadingChats(false);
    }
  }, []);

  const loadMessages = useCallback(async (phoneToLoad) => {
    if (!phoneToLoad) return;
    try {
      const data = await getChat(phoneToLoad);
      setMessages(data || []);

      const last = data && data.length > 0 ? data[data.length - 1] : null;
      if (last) {
        setChats(prev =>
          prev.map(chat =>
            chat.phone === phoneToLoad
              ? {
                  ...chat,
                  lastMessage: last.message ?? chat.lastMessage,
                  lastMessageTime: last.timestamp ?? chat.lastMessageTime,
                  unreadCount: 0
                }
              : chat
          )
        );
      } else {
        setChats(prev =>
          prev.map(chat =>
            chat.phone === phoneToLoad
              ? { ...chat, unreadCount: 0 }
              : chat
          )
        );
      }
    } catch (err) {
      console.error("Error loading messages:", err);
      setChats(prev =>
        prev.map(chat =>
          chat.phone === phoneToLoad
            ? { ...chat, unreadCount: 0 }
            : chat
        )
      );
    }
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  useEffect(() => {
    if (!activePhone) {
      setMessages([]);
      setSelectedChat(null);
      return;
    }
    setMessages([]);
    loadMessages(activePhone);
  }, [activePhone, loadMessages]);

  useEffect(() => {
    if (!activePhone) return;
    const updated = chats.find(c => c.phone === activePhone);
    if (updated) setSelectedChat(updated);
  }, [activePhone, chats]);

  useEffect(() => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(SIGNALR_HUB_URL, {
        withCredentials: true
      })
      .withAutomaticReconnect()
      .build();

    const handleNewMessage = (payload) => {
      const incomingPhone = payload?.phone;
      if (!incomingPhone) return;

      const incomingTimestamp = payload.timestamp ?? new Date().toISOString();
      const incomingText = payload.message ?? "";
      const incomingType = payload.type ?? "text";
      const isActive = activePhoneRef.current === incomingPhone;

      setChats(prev => {
        const existing = prev.find(c => c.phone === incomingPhone);
        const updated = {
          phone: incomingPhone,
          name: existing?.name ?? payload.userName ?? null,
          role: existing?.role ?? payload.role,
          isVerified: typeof existing?.isVerified === "boolean"
            ? existing.isVerified
            : !!payload.isVerified,
          lastMessage: incomingText,
          lastMessageTime: incomingTimestamp,
          unreadCount: isActive ? 0 : (existing?.unreadCount || 0) + 1,
          userId: existing?.userId ?? payload.userId
        };

        if (existing) {
          return [updated, ...prev.filter(c => c.phone !== incomingPhone)];
        }

        return [updated, ...prev];
      });

      if (isActive) {
        const incomingMessage = {
          id: payload.id ?? `temp-${incomingTimestamp}`,
          phone: incomingPhone,
          message: incomingText,
          direction: "IN",
          type: incomingType,
          timestamp: incomingTimestamp
        };

        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (
            last &&
            last.message === incomingMessage.message &&
            String(last.timestamp) === String(incomingMessage.timestamp)
          ) {
            return prev;
          }
          return [...prev, incomingMessage];
        });

        loadMessages(incomingPhone);
      }
    };

    connection.on("NewMessage", handleNewMessage);

    connection.start()
      .then(() => console.log("SignalR connected (WhatsApp chat)"))
      .catch(err => {
        if (err?.name !== "AbortError") {
          console.error("SignalR error:", err);
        }
      });

    return () => {
      connection.off("NewMessage", handleNewMessage);
      connection.stop();
    };
  }, [loadMessages]);

  const handleSelectChat = (chat) => {
    if (!chat) return;
    setActivePhone(chat.phone);
    setSelectedChat(chat);
    setChats(prev =>
      prev.map(item =>
        item.phone === chat.phone
          ? { ...item, unreadCount: 0 }
          : item
      )
    );
  };

  const handleBackToChats = () => {
    setActivePhone(null);
    setSelectedChat(null);
  };

  const activeChat = selectedChat ?? (activePhone ? { phone: activePhone } : null);
  const isChatOpen = !!activeChat;

  return (
    // 'chat-open' class is the switch for the CSS Mobile Toggle logic
    <div className={`wa-container ${isChatOpen ? "chat-open" : ""}`}>
      
      {/* Left Sidebar */}
      <ChatList
        chats={chats}
        activePhone={activePhone}
        loading={loadingChats}
        onSelect={handleSelectChat}
      />

      {/* Right Chat Area */}
      <div className="wa-right-panel">
        {isChatOpen ? (
          <div style={{ position: 'relative', height: '100%', width: '100%' }}>
            
            {/* Mobile Back Button 
                Positioned absolutely via CSS to sit in the header 'Safe Zone'
            */}
            <button 
               className="wa-back-btn" 
               onClick={handleBackToChats}
               aria-label="Back to chats"
            >
               {/* Classic Back Arrow */}
               &#8592;
            </button>
            
            <ChatWindow
              chat={activeChat}
              messages={messages}
              onRefresh={() => loadMessages(activePhone)}
            />
            
          </div>
        ) : (
          <div className="wa-empty">
            <p>Select a chat to start messaging</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WhatsAppChat;
