// Bảng màu sắc giao diện sáng tối, kích thước và chuẩn thiết kế đồng bộ cho ứng dụng di động LingoSphere

export const lightColors = {
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceSubtle: '#f1f5f9',
  surfaceHover: '#e2e8f0',
  surfaceElevated: '#ffffff',
  card: '#ffffff',
  cardForeground: '#0f172a',
  white: '#ffffff',
  border: '#e2e8f0',
  borderLight: '#f1f5f9',
  borderSubtle: '#f1f5f9',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textTertiary: '#64748b',
  textMuted: '#64748b',
  textDisabled: '#94a3b8',
  primary: '#059669',
  primaryHover: '#047857',
  primaryActive: '#065f46',
  primarySoft: '#ecfdf5',
  primaryLight: '#ecfdf5',
  primaryForeground: '#ffffff',
  secondary: '#f1f5f9',
  secondaryLight: '#f8fafc',
  secondaryForeground: '#0f172a',
  muted: '#f1f5f9',
  mutedForeground: '#64748b',
  accent: '#e2e8f0',
  accentForeground: '#0f172a',
  info: '#0284c7',
  infoSoft: '#f0f9ff',
  success: '#10b981',
  successSoft: '#ecfdf5',
  successLight: '#ecfdf5',
  warning: '#d97706',
  warningSoft: '#fffbeb',
  warningLight: '#fffbeb',
  error: '#e11d48',
  errorSoft: '#fff1f2',
  errorLight: '#fff1f2',
  destructive: '#e11d48',
  destructiveForeground: '#ffffff',
  ai: '#9333ea',
  aiSoft: '#faf5ff',
  streak: '#ea580c',
  streakSoft: '#fff7ed',
  heatmap: {
    0: '#f1f5f9',
    1: '#d1fae5',
    2: '#a7f3d0',
    3: '#34d399',
    4: '#059669',
    selected: '#6ee7b7',
  },
  focusRing: '#059669',
  overlay: 'rgba(15, 23, 42, 0.4)',
}

export const darkColors = {
  background: '#020617',
  surface: '#0b1329',
  surfaceSubtle: '#131f37',
  surfaceHover: '#1e293b',
  surfaceElevated: '#16243f',
  card: '#0b1329',
  cardForeground: '#f8fafc',
  white: '#ffffff',
  border: '#1e293b',
  borderLight: '#152238',
  borderSubtle: '#152238',
  textPrimary: '#f8fafc',
  textSecondary: '#cbd5e1',
  textTertiary: '#94a3b8',
  textMuted: '#94a3b8',
  textDisabled: '#64748b',
  primary: '#10b981',
  primaryHover: '#34d399',
  primaryActive: '#059669',
  primarySoft: 'rgba(16, 185, 129, 0.12)',
  primaryLight: 'rgba(16, 185, 129, 0.12)',
  primaryForeground: '#020617',
  secondary: '#131f37',
  secondaryLight: '#0b1329',
  secondaryForeground: '#f8fafc',
  muted: '#131f37',
  mutedForeground: '#94a3b8',
  accent: '#1e293b',
  accentForeground: '#34d399',
  info: '#38bdf8',
  infoSoft: 'rgba(56, 189, 248, 0.15)',
  success: '#10b981',
  successSoft: 'rgba(16, 185, 129, 0.15)',
  successLight: 'rgba(16, 185, 129, 0.15)',
  warning: '#f59e0b',
  warningSoft: 'rgba(245, 158, 11, 0.15)',
  warningLight: 'rgba(245, 158, 11, 0.15)',
  error: '#f43f5e',
  errorSoft: 'rgba(244, 63, 94, 0.15)',
  errorLight: 'rgba(244, 63, 94, 0.15)',
  destructive: '#f43f5e',
  destructiveForeground: '#ffffff',
  ai: '#a855f7',
  aiSoft: 'rgba(168, 85, 247, 0.15)',
  streak: '#f97316',
  streakSoft: 'rgba(249, 115, 22, 0.15)',
  heatmap: {
    0: '#131f37',
    1: 'rgba(16, 185, 129, 0.2)',
    2: 'rgba(16, 185, 129, 0.4)',
    3: 'rgba(16, 185, 129, 0.7)',
    4: '#10b981',
    selected: '#34d399',
  },
  focusRing: '#10b981',
  overlay: 'rgba(2, 6, 23, 0.85)',
}

export type ThemeColors = typeof lightColors
export type ThemeMode = 'light' | 'dark'

let currentThemeMode: ThemeMode = 'light'

export const setCurrentThemeMode = (mode: ThemeMode) => {
  currentThemeMode = mode
}

export const getCurrentThemeMode = (): ThemeMode => currentThemeMode

export const getThemeColors = (mode: ThemeMode = currentThemeMode): ThemeColors =>
  mode === 'dark' ? darkColors : lightColors

const colorsProxy = new Proxy({} as ThemeColors, {
  get(_target, prop: string | symbol) {
    const active = currentThemeMode === 'dark' ? darkColors : lightColors
    return (active as Record<string | symbol, unknown>)[prop]
  },
})

export const theme = {
  colors: colorsProxy,
  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  typography: {
    title: {
      fontSize: 24,
      fontWeight: '700' as const,
      color: '#0f172a',
    },
    subtitle: {
      fontSize: 16,
      fontWeight: '600' as const,
      color: '#475569',
    },
    body: {
      fontSize: 14,
      color: '#0f172a',
    },
    caption: {
      fontSize: 12,
      color: '#64748b',
    },
  },
} as const

export const getTheme = (mode: ThemeMode = currentThemeMode) => {
  const colors = getThemeColors(mode)
  return {
    colors,
    radius: theme.radius,
    spacing: theme.spacing,
    typography: {
      title: {
        fontSize: 24,
        fontWeight: '700' as const,
        color: colors.textPrimary,
      },
      subtitle: {
        fontSize: 16,
        fontWeight: '600' as const,
        color: colors.textSecondary,
      },
      body: {
        fontSize: 14,
        color: colors.textPrimary,
      },
      caption: {
        fontSize: 12,
        color: colors.textTertiary,
      },
    },
  }
}
