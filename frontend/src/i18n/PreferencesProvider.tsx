import { App as AntApp, ConfigProvider, theme } from 'antd'
import enUS from 'antd/locale/en_US'
import idID from 'antd/locale/id_ID'
import dayjs from 'dayjs'
import 'dayjs/locale/id'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { setMessageTranslator } from '../api/client'
import { setDurationFormat } from '../components/format'
import { en } from './en'
import { id } from './id'
import { PreferencesContext, type Language, type Preferences } from './preferences'

const LANG_KEY = 'hris.lang'
const THEME_KEY = 'hris.theme'
const DICTIONARIES = { en, id }

const initialLang = (): Language => {
  const saved = localStorage.getItem(LANG_KEY)
  if (saved === 'en' || saved === 'id') return saved
  return navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en'
}

const initialDark = () => {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved) return saved === 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Language and light/dark theme for the whole app, remembered in localStorage. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState(initialLang)
  const [dark, setDark] = useState(initialDark)
  const t = DICTIONARIES[lang]

  // dayjs and the duration format are global: switch them before children render.
  dayjs.locale(lang)
  setDurationFormat(t.duration)

  useEffect(() => {
    document.documentElement.lang = lang
    setMessageTranslator(t.translateApi, t.common.unexpectedError)
  }, [lang, t])

  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }, [dark])

  const value = useMemo<Preferences>(
    () => ({
      lang,
      t,
      dark,
      setLang: (next) => {
        localStorage.setItem(LANG_KEY, next)
        setLangState(next)
      },
      toggleDark: () =>
        setDark((d) => {
          localStorage.setItem(THEME_KEY, d ? 'light' : 'dark')
          return !d
        }),
    }),
    [lang, t, dark],
  )

  return (
    <PreferencesContext.Provider value={value}>
      <ConfigProvider
        locale={lang === 'id' ? idID : enUS}
        theme={{
          algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
          token: { colorPrimary: '#1d4ed8', borderRadius: 8, fontFamily: 'Inter, system-ui, sans-serif' },
        }}
      >
        <AntApp>{children}</AntApp>
      </ConfigProvider>
    </PreferencesContext.Provider>
  )
}
