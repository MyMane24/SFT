const CACHE_KEY = 'mymane_home_data';
const CACHE_TTL = 10 * 60 * 1000;

export const homePageCache = {
  get() {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const { data, timestamp } = JSON.parse(raw);
      if (Date.now() - timestamp > CACHE_TTL) {
        sessionStorage.removeItem(CACHE_KEY);
        return null;
      }
      return data;
    } catch {
      return null;
    }
  },

  set(data) {
    try {
      const existing = this.get();
      const merged = existing ? { ...existing, ...data } : data;
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({
        data: merged,
        timestamp: Date.now(),
      }));
    } catch { }
  },

  getKey(key) {
    const data = this.get();
    return data ? data[key] : undefined;
  },

  clear() {
    sessionStorage.removeItem(CACHE_KEY);
  }
};
