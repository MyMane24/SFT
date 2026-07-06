const API = "/api/whatsapp";

export const getConversations = async () => {
  const res = await fetch(`${API}/conversations`);
  
  if (!res.ok) {
    throw new Error(`Failed to fetch conversations: ${res.status} ${res.statusText}`);
  }
  
  const text = await res.text();
  if (!text) {
    throw new Error("Empty response from server");
  }
  
  return JSON.parse(text);
};

export const getChat = async (phone) => {
  if (!phone) {
    throw new Error("Phone number is required");
  }
  
  const res = await fetch(`${API}/chat/${phone}`);
  
  if (!res.ok) {
    throw new Error(`Failed to fetch chat: ${res.status} ${res.statusText}`);
  }
  
  const text = await res.text();
  if (!text) {
    throw new Error("Empty response from server");
  }
  
  return JSON.parse(text);
};

export const sendMessage = async (phone, message) => {
  if (!phone || !message) {
    throw new Error("Phone number and message are required");
  }
  
  const payload = {
    phone_Number: phone,
    message: message
  };

  console.log("Sending message with payload:", payload);
  
  const res = await fetch(`${API}/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error("Send error response:", errorText);
    throw new Error(`Failed to send message: ${res.status} ${res.statusText}`);
  }
  
  const text = await res.text();
  if (!text) {
    throw new Error("Empty response from server");
  }

  console.log("Send response:", text);
  return JSON.parse(text);
};
