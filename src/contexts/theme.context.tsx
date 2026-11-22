// Quản lý trạng thái theme sáng tối và đồng bộ với AsyncStorage cùng NativeWind
import { createContext, useContext, useEffect, useState, useMemo, useCallback, ReactNode } from 'react'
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

  const value = useMemo(
    () => ({
      theme,
      isDark,
      toggleTheme,
      setTheme,
      colors,
    }),
    [theme, isDark, colors, toggleTheme, setTheme]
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
