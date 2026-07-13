import { formatIstTime } from "../utils/time";

const MessageBubble = ({ message }) => {
  const isOut = message.direction === "OUT";

  return (
    <div className={`message ${isOut ? "out" : "in"}`}>
      <div className="message-text">
        {message.message}
      </div>

      <div className="message-time">
        {formatIstTime(message.timestamp)}
      </div>
    </div>
  );
};

export default MessageBubble;
