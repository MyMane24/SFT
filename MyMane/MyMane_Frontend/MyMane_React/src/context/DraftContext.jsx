import { createContext, useContext, useState } from "react";

const DraftContext = createContext();

export const DraftProvider = ({ children }) => {
  
  // Helper to extract user ID from localStorage safely
  const getCurrentUserId = () => {
    try {
      const storedUser = localStorage.getItem("user") || localStorage.getItem("currentUser");
      if (!storedUser) return null;
      const parsed = JSON.parse(storedUser);
      return parsed.Id || parsed.id || parsed.user_Id || parsed.userId;
    } catch (e) {
      return null;
    }
  };

  const [draftId, setDraftId] = useState(() => {
    const storedId = localStorage.getItem("draftId");
    const storedOwner = localStorage.getItem("draftOwnerId"); // New key to track ownership
    const currentUser = getCurrentUserId();

    if (!storedId) return null;

    // --- CRITICAL FIX: Session Validation ---
    // If there is a logged-in user, but they don't own the stored draft, wipe it.
    if (currentUser && storedOwner && String(currentUser) !== String(storedOwner)) {
      localStorage.removeItem("draftId");
      localStorage.removeItem("draftOwnerId");
      return null;
    }
    
    return Number(storedId);
  });

  const saveDraftId = (id) => {
    if (id) {
      setDraftId(id);
      localStorage.setItem("draftId", id);
      
      // Bind this draft to the current user
      const currentUser = getCurrentUserId();
      if (currentUser) {
        localStorage.setItem("draftOwnerId", currentUser);
      }
    } else {
      clearDraft();
    }
  };

  const clearDraft = () => {
    setDraftId(null);
    localStorage.removeItem("draftId");
    localStorage.removeItem("draftOwnerId");
  };

  return (
    <DraftContext.Provider value={{ draftId, saveDraftId, clearDraft }}>
      {children}
    </DraftContext.Provider>
  );
};

export const useDraft = () => useContext(DraftContext);