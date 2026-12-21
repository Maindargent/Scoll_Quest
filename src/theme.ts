export const colors = {
  bg: "#000000",
  surface: "#121212",
  surfaceAlt: "#1c1c1e",
  border: "#262626",
  text: "#f5f5f5",
  muted: "#8e8e8e",
  faint: "#5a5a5a",
  accent: "#3897f0",
  danger: "#ed4956",
  like: "#ff3040",
  success: "#2ecc71",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
};

export const typography = {
  title: { fontSize: 22, fontWeight: "700" as const, color: colors.text },
  heading: { fontSize: 16, fontWeight: "700" as const, color: colors.text },
  body: { fontSize: 14, color: colors.text },
  small: { fontSize: 12, color: colors.muted },
  tiny: { fontSize: 11, color: colors.faint },
};
