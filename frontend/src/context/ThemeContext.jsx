import { createContext, useContext, useEffect } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import {
  COLOR_THEMES,
  DEFAULT_THEME_ID,
  applyThemeToDocument,
  getThemeById,
} from '../constants/themes'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useLocalStorage('lax360_theme_id', DEFAULT_THEME_ID)

  useEffect(() => {
    applyThemeToDocument(themeId)
  }, [themeId])

  const setTheme = (id) => {
    const valid = getThemeById(id)
    setThemeId(valid.id)
    applyThemeToDocument(valid.id)
  }

  const resetTheme = () => {
    setThemeId(DEFAULT_THEME_ID)
    applyThemeToDocument(DEFAULT_THEME_ID)
  }

  const currentTheme = getThemeById(themeId)

  return (
    <ThemeContext.Provider
      value={{
        themeId: currentTheme.id,
        currentTheme,
        themes: COLOR_THEMES,
        defaultThemeId: DEFAULT_THEME_ID,
        setTheme,
        resetTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
