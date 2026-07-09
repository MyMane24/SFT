export const color = {
  bg: "#F7F9FC",
  navy: "#102A56",
  blue: "#1E5FBF",
  orange: "#FF6B0B",
  white: "#FFFFFF",
  muted: "#687994",
  slate: "#94A3B8",
  border: "#E4E9F1",
  borderLight: "#EDF1F7",
  success: "#16A34A",
  error: "#C62828",
  text: "#1A1A2E",
  hotBg: "#FFF0E6",
  hotText: "#CC4E00",
  warmBg: "#F0F4FF",
  warmText: "#1E5FBF",
  confirmedBg: "#E8F5E9",
  confirmedText: "#2E7D32",
  pendingBg: "#FFF8E1",
  pendingText: "#F57F17",
  progressBg: "#E3F2FD",
  progressText: "#1565C0",
  completedBg: "#E8F5E9",
  completedText: "#2E7D32",
  cancelledBg: "#FEEBEE",
  cancelledText: "#C62828",
  successBg: "#F0F9F0",
  successBorder: "#C8E6C9",
  iconWrap: "#F0F4FF",
  navyShadow: "#102A56",
  orangeShadow: "#FF6B0B",
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 14,
  xl: 18,
  xxl: 20,
  pad: 16,
};

export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 14,
  xxl: 16,
};

export const font = {
  xs: 10,
  sm: 11,
  md: 12,
  lg: 13,
  xl: 14,
  xxl: 15,
  title: 17,
  heading: 22,
  large: 28,
};

export const weight = {
  normal: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
  extrabold: "800" as const,
};

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardMd: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  orange: {
    shadowColor: color.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  navy: {
    shadowColor: color.navy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  btn: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
};

export function getVisitStatusStyle(status: string) {
  switch (status) {
    case "Confirmed": return { bg: color.confirmedBg, text: color.confirmedText };
    case "Pending Confirmation": return { bg: color.pendingBg, text: color.pendingText };
    case "In Progress": return { bg: color.progressBg, text: color.progressText };
    case "Completed": return { bg: color.completedBg, text: color.completedText };
    case "Cancelled": return { bg: color.cancelledBg, text: color.cancelledText };
    default: return { bg: "#F3F4F6", text: color.muted };
  }
}

export function getPriorityStyle(p: string) {
  if (p === "HOT") return { bg: color.hotBg, text: color.hotText };
  return { bg: color.warmBg, text: color.warmText };
}
