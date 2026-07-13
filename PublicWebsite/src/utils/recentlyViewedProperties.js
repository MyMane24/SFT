const RECENTLY_VIEWED_PROPERTIES_KEY = "mymane_recently_viewed_properties";
const MAX_RECENT_PROPERTIES = 10;

const readItems = () => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_PROPERTIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeItems = (items) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(RECENTLY_VIEWED_PROPERTIES_KEY, JSON.stringify(items));
};

export const addRecentlyViewedProperty = (propertyId, summary) => {
  const id = Number(propertyId);
  if (!id) return;

  const next = [
    { id, viewedAt: Date.now(), ...summary },
    ...readItems().filter((item) => Number(item?.id) !== id),
  ].slice(0, MAX_RECENT_PROPERTIES);

  writeItems(next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("mymane:recently-viewed-updated"));
  }
};

export const getRecentlyViewedPropertyIds = () =>
  readItems()
    .map((item) => Number(item?.id))
    .filter(Boolean);

export const getRecentlyViewedProperties = () =>
  readItems().filter((item) => item?.id && item?.title);
