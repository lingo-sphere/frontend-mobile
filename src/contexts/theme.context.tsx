// Quản lý trạng thái theme sáng tối, tiêm biến CSS NativeWind động và đồng bộ AsyncStorage toàn ứng dụng di động
import { createContext, useContext, useEffect, useState, useMemo, useCallback, ReactNode } from 'react'
import { Appearance, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { colorScheme, vars } from 'nativewind'
import { lightColors, darkColors, ThemeColors, ThemeMode, setCurrentThemeMode } from '@/styles/theme'

const THEME_STORAGE_KEY = 'lingo_mobile_theme'

const lightThemeVars = vars({
  '--color-background': '248 250 252',
  '--color-surface': '255 255 255',
  '--color-surface-subtle': '241 245 249',
  '--color-surface-hover': '226 232 240',
  '--color-surface-elevated': '255 255 255',
  '--color-card': '255 255 255',
  '--color-card-foreground': '15 23 42',
  '--color-border': '226 232 240',
  '--color-border-light': '241 245 249',
  '--color-border-subtle': '241 245 249',
  '--color-text-primary': '15 23 42',
  '--color-text-secondary': '71 85 105',
  '--color-text-tertiary': '100 116 139',
  '--color-text-muted': '100 116 139',
  '--color-text-disabled': '148 163 184',
  '--color-primary': '43 53 206',
  '--color-primary-hover': '30 37 184',
  '--color-primary-active': '25 32 158',
  '--color-primary-soft': '238 242 255',
  '--color-primary-light': '240 244 255',
  '--color-primary-foreground': '255 255 255',
  '--color-secondary': '241 245 249',
  '--color-secondary-foreground': '15 23 42',
  '--color-secondary-light': '248 250 252',
  '--color-muted': '241 245 249',
  '--color-muted-foreground': '100 116 139',
  '--color-accent': '226 232 240',
  '--color-accent-foreground': '15 23 42',
  '--color-info': '2 132 199',
  '--color-info-soft': '240 249 255',
  '--color-success': '16 185 129',
  '--color-success-soft': '236 253 245',
  '--color-success-light': '236 253 245',
  '--color-warning': '217 119 6',
  '--color-warning-soft': '255 251 235',
  '--color-warning-light': '255 251 235',
  '--color-error': '225 29 72',
  '--color-error-soft': '255 241 242',
  '--color-error-light': '255 241 242',
  '--color-destructive': '225 29 72',
  '--color-destructive-foreground': '255 255 255',
  '--color-ai': '147 51 234',
  '--color-ai-soft': '250 245 255',
  '--color-streak': '234 88 12',
  '--color-streak-soft': '255 247 237',
})

const darkThemeVars = vars({
  '--color-background': '2 6 23',
  '--color-surface': '11 19 41',
  '--color-surface-subtle': '19 31 55',
  '--color-surface-hover': '30 41 59',
  '--color-surface-elevated': '22 36 63',
  '--color-card': '11 19 41',
  '--color-card-foreground': '248 250 252',
  '--color-border': '30 41 59',
  '--color-border-light': '21 34 56',
  '--color-border-subtle': '21 34 56',
  '--color-text-primary': '248 250 252',
  '--color-text-secondary': '203 213 225',
  '--color-text-tertiary': '148 163 184',
  '--color-text-muted': '148 163 184',
  '--color-text-disabled': '100 116 139',
  '--color-primary': '79 70 229',
  '--color-primary-hover': '99 102 241',
  '--color-primary-active': '67 56 202',
  '--color-primary-soft': '27 33 78',
  '--color-primary-light': '27 33 78',
  '--color-primary-foreground': '255 255 255',
  '--color-secondary': '19 31 55',
  '--color-secondary-foreground': '248 250 252',
  '--color-secondary-light': '11 19 41',
  '--color-muted': '19 31 55',
  '--color-muted-foreground': '148 163 184',
  '--color-accent': '30 41 59',
  '--color-accent-foreground': '248 250 252',
  '--color-info': '56 189 248',
  '--color-info-soft': '12 42 68',
  '--color-success': '16 185 129',
  '--color-success-soft': '10 46 42',
  '--color-success-light': '10 46 42',
  '--color-warning': '245 158 11',
  '--color-warning-soft': '54 37 14',
  '--color-warning-light': '54 37 14',
  '--color-error': '244 63 94',
  '--color-error-soft': '58 21 37',
  '--color-error-light': '58 21 37',
  '--color-destructive': '244 63 94',
  '--color-destructive-foreground': '255 255 255',
  '--color-ai': '168 85 247',
  '--color-ai-soft': '42 25 69',
  '--color-streak': '249 115 22',
  '--color-streak-soft': '58 31 19',
})

interface ThemeContextType {
  theme: ThemeMode
  isDark: boolean
  toggleTheme: () => void
  setTheme: (theme: ThemeMode) => void
  colors: ThemeColors
}

const ThemeContext = createContext<ThemeContextType | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const initialScheme: ThemeMode = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'
  const [theme, setThemeState] = useState<ThemeMode>(initialScheme)

  useEffect(() => {
    let isMounted = true
    async function loadSavedTheme() {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY)
        if (!isMounted) return
        if (saved === 'dark' || saved === 'light') {
          setThemeState(saved)
          setCurrentThemeMode(saved)
          colorScheme.set(saved)
        } else {
          setCurrentThemeMode(initialScheme)
          colorScheme.set(initialScheme)
        }
      } catch {
        setCurrentThemeMode(initialScheme)
        colorScheme.set(initialScheme)
      }
    }
    loadSavedTheme()

    const subscription = Appearance.addChangeListener(({ colorScheme: newScheme }) => {
      AsyncStorage.getItem(THEME_STORAGE_KEY)
        .then((saved) => {
          if (!saved && newScheme && isMounted) {
            const scheme: ThemeMode = newScheme === 'dark' ? 'dark' : 'light'
            setThemeState(scheme)
            setCurrentThemeMode(scheme)
            colorScheme.set(scheme)
          }
        })
        .catch(() => {})
    })

    return () => {
      isMounted = false
      subscription.remove()
    }
  }, [initialScheme])

  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme)
    setCurrentThemeMode(newTheme)
    colorScheme.set(newTheme)
    AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme).catch(() => {})
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const nextTheme: ThemeMode = current === 'dark' ? 'light' : 'dark'
      setCurrentThemeMode(nextTheme)
      colorScheme.set(nextTheme)
      AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme).catch(() => {})
      return nextTheme
    })
  }, [])

  const isDark = theme === 'dark'
  const colors = isDark ? darkColors : lightColors
  const activeThemeVars = isDark ? darkThemeVars : lightThemeVars

  const value = useMemo(
    () => ({
      theme,
      isDark,
      toggleTheme,
      setTheme,
      colors,
    }),
    [theme, isDark, colors, toggleTheme, setTheme],
  )

  return (
    <ThemeContext.Provider value={value}>
      <View
        className={isDark ? 'dark flex-1' : 'flex-1'}
        style={[{ flex: 1, backgroundColor: colors.background }, activeThemeVars]}
      >
        {children}
      </View>
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext)
  if (!context) {
    const isDark = Appearance.getColorScheme() === 'dark'
    return {
      theme: isDark ? 'dark' : 'light',
      isDark,
      toggleTheme: () => {},
      setTheme: () => {},
      colors: isDark ? darkColors : lightColors,
    }
  }
  return context
}
