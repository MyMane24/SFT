export const saveDraft = async (payload) => {
  const res = await fetch("/api/drafts/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text(); // Read stream once
    let errorInfo;
    try {
      errorInfo = JSON.parse(text); // Try parsing JSON
    } catch (e) {
      errorInfo = { message: text }; // Fallback to plain text
    }
    throw { ...errorInfo, status: res.status };
  }

  return res.json();
};

export const getDraft = async (draftId) => {
  const res = await fetch(`/api/drafts/${draftId}`);
  if (!res.ok) {
    const text = await res.text();
    let errorInfo;
    try {
      errorInfo = JSON.parse(text);
    } catch (e) {
      errorInfo = { message: text };
    }
    throw { ...errorInfo, status: res.status };
  }
  return res.json();
};

export const publishDraft = async (draftId) => {
  const res = await fetch(`/api/drafts/publish/${draftId}`, {
    method: "POST",
  });
  
  if (!res.ok) {
    const text = await res.text();
    let errorInfo;
    try {
      errorInfo = JSON.parse(text);
    } catch (e) {
      errorInfo = { message: text };
    }
    throw { ...errorInfo, status: res.status };
  }
  
  return res.json();
};