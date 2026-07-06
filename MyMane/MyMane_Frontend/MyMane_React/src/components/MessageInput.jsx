import { useState } from "react";
import { toast } from "react-toastify";
import { sendMessage } from "../services/whatsappApi";

const MessageInput = ({ phone, onSent, disabled = false, onTyping }) => {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const send = async () => {
    if (!text.trim() || disabled || loading) return;

    try {
      setLoading(true);

      // 🔹 Send message via API
      await sendMessage(phone, text);

      setText("");
      onSent && onSent();
    } catch (err) {
      console.error(err);
      toast.error("Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  // ⌨️ Enter to send, Shift+Enter for new line
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className={`wa-input ${disabled ? "disabled" : ""}`}>
      <textarea
        placeholder={disabled ? "User is inactive" : "Type a message"}
        value={text}
        disabled={disabled}
        rows={1}
        onChange={(e) => {
          setText(e.target.value);
          onTyping && onTyping();   // ✍️ typing indicator
        }}
        onKeyDown={handleKeyDown}
      />

      <button onClick={send} disabled={disabled || loading}>
        ✈️
      </button>

    </div>
  );
};

export default MessageInput;
