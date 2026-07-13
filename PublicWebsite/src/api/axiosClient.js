import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api', 
  withCredentials: true, 
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If 401 Unauthorized and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Attempt to refresh token
        await axiosClient.post('/auth/refresh');
        
        // Retry the original request
        return axiosClient(originalRequest);
      } catch (refreshError) {
        // --- FIX START: Clear UI state on Session Death ---
        localStorage.removeItem('currentUser'); 
        // --- FIX END ---
        
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;