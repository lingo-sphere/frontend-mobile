// Quản lý trạng thái theme sáng tối và đồng bộ với AsyncStorage cùng NativeWind
import { createContext, useContext, useEffect, useState, useMemo, ReactNode } from 'react'
import { Appearance } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { colorScheme } from 'nativewind'
import { lightColors, darkColors, ThemeColors, ThemeMode, setCurrentThemeMode } from '@/styles/theme'

const THEME_STORAGE_KEY = 'lingo_mobile_theme'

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
    async function loadSavedTheme() {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY)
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
  }, [initialScheme])

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme)
    setCurrentThemeMode(newTheme)
    colorScheme.set(newTheme)
    AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme).catch(() => {})
  }

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
  }

  const isDark = theme === 'dark'
  const colors = isDark ? darkColors : lightColors

  const value = useMemo(
    () => ({
      theme,
      isDark,
      toggleTheme,
      setTheme,
      colors,
    }),
    [theme, isDark, colors]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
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
