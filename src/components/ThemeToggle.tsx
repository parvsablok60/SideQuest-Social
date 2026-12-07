import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

type Theme = 'light' | 'dark'
const storageKey = 'sidequest-theme'
const darkPreference = '(prefers-color-scheme: dark)'

function savedTheme(): Theme | undefined {
  try {
    const value = localStorage.getItem(storageKey)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // Theme switching also works when browser storage is unavailable.
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  const [manual, setManual] = useState(() => Boolean(savedTheme()))

  useEffect(() => {
    if (manual) return
    const preference = window.matchMedia(darkPreference)
    const sync = () => setTheme(preference.matches ? 'dark' : 'light')
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [manual])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#171021' : '#fff8f0')
  }, [theme])

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setManual(true)
    setTheme(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // The current choice stays active for this visit.
    }
  }

  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  return <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={toggle}>
    {theme === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
  </button>
}
