import { createContext, useContext } from 'react'
import type { Dictionary } from './en'

export type Language = 'en' | 'id'

export interface Preferences {
  lang: Language
  setLang: (lang: Language) => void
  dark: boolean
  toggleDark: () => void
  /** UI text in the current language */
  t: Dictionary
}

export const PreferencesContext = createContext<Preferences | null>(null)

export function usePreferences() {
  const prefs = useContext(PreferencesContext)
  if (!prefs) throw new Error('usePreferences must be used inside <PreferencesProvider>')
  return prefs
}

/** Shorthand for the current language's dictionary. */
export const useT = () => usePreferences().t
