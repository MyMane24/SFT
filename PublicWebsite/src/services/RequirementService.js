import axiosClient from "../api/axiosClient";

export const postRequirement = async (data) => {
  try {
    const response = await axiosClient.post("/PropertyRequirements", data);
    return response.data;
  } catch (error) {
    console.error("Error posting requirement:", error);
    throw error;
  }
};

// --- NEW FUNCTIONS ---
export const getAllRequirements = async () => {
  try {
    const response = await axiosClient.get("/PropertyRequirements");
    return response.data;
  } catch (error) {
    console.error("Error fetching requirements:", error);
    throw error;
  }
};

export const toggleRequirementStatus = async (id) => {
  try {
    const response = await axiosClient.put(`/PropertyRequirements/${id}/status`);
    return response.data;
  } catch (error) {
    console.error("Error updating status:", error);
    throw error;
  }
};

export const deleteRequirement = async (id) => {
  try {
    const response = await axiosClient.delete(`/PropertyRequirements/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error deleting requirement:", error);
    throw error;
  }
};

export const linkRequirementToUser = async (requirementId) => {
  try {
    const response = await axiosClient.put(`/PropertyRequirements/${requirementId}/link-user`);
    return response.data;
  } catch (error) {
    console.error("Error linking requirement to user:", error);
    throw error;
  }
};