export const toUtcDate = (timestamp) => {
  if (!timestamp) return null;
  if (timestamp instanceof Date) return timestamp;
  if (typeof timestamp === "string") {
    const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(timestamp);
    const normalized = hasTz ? timestamp : `${timestamp}Z`;
    const dt = new Date(normalized);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(timestamp);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

export const formatIstTime = (timestamp) => {
  const dt = toUtcDate(timestamp);
  if (!dt) return "";
  return dt.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata"
  });
};
