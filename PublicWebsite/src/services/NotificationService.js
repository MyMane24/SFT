const API_BASE = "/api/Notifications";

export const NotificationService = {
  // Fetch all notifications (db + drafts) for a user
  getAll: async (userId) => {
    try {
      const response = await fetch(`${API_BASE}/${userId}`);
      if (!response.ok) throw new Error("Failed to fetch notifications");
      return await response.json();
    } catch (error) {
      console.error(error);
      return [];
    }
  },

  // Mark a single notification as read
  markAsRead: async (id) => {
    try {
      await fetch(`${API_BASE}/${id}/read`, {
        method: 'PUT'
      });
    } catch (error) {
      console.error("Error marking as read", error);
    }
  },

  // ---DELETE METHOD ---
  delete: async (id) => {
    try {
      await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.error("Error deleting notification", error);
    }
  }
};