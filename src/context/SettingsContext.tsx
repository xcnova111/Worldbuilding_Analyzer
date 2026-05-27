import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import type { ApiSettings, AIProvider, AIProviderConfig } from '../types'
import {
  DEFAULT_CLAUDE_ENDPOINT,
  DEFAULT_CLAUDE_MODEL,
  DEFAULT_OPENAI_ENDPOINT,
  DEFAULT_OPENAI_MODEL,
  DEFAULT_DEEPSEEK_ENDPOINT,
  DEFAULT_DEEPSEEK_MODEL,
} from '../types'

const STORAGE_KEY = 'worldview-api-settings'

function defaultProviderConfig(provider: AIProvider): AIProviderConfig {
  switch (provider) {
    case 'claude':
      return {
        provider: 'claude',
        apiKey: '',
        endpoint: DEFAULT_CLAUDE_ENDPOINT,
        model: DEFAULT_CLAUDE_MODEL,
      }
    case 'openai':
      return {
        provider: 'openai',
        apiKey: '',
        endpoint: DEFAULT_OPENAI_ENDPOINT,
        model: DEFAULT_OPENAI_MODEL,
      }
    case 'deepseek':
      return {
        provider: 'deepseek',
        apiKey: '',
        endpoint: DEFAULT_DEEPSEEK_ENDPOINT,
        model: DEFAULT_DEEPSEEK_MODEL,
      }
    case 'custom':
      return { provider: 'custom', apiKey: '', endpoint: '', model: '' }
  }
}

function defaultSettings(): ApiSettings {
  return {
    activeProvider: 'deepseek',
    providers: {
      claude: defaultProviderConfig('claude'),
      openai: defaultProviderConfig('openai'),
      deepseek: defaultProviderConfig('deepseek'),
      custom: defaultProviderConfig('custom'),
    },
  }
}

function loadSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultSettings()
    const parsed = JSON.parse(raw)
    const defaults = defaultSettings()
    return {
      activeProvider: parsed.activeProvider || defaults.activeProvider,
      providers: {
        ...defaults.providers,
        ...(parsed.providers || {}),
      },
    }
  } catch {
    return defaultSettings()
  }
}

interface SettingsContextType {
  settings: ApiSettings
  setActiveProvider: (p: AIProvider) => void
  updateProviderConfig: (config: AIProviderConfig) => void
}

const SettingsContext = createContext<SettingsContextType | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ApiSettings>(loadSettings)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  }, [settings])

  const setActiveProvider = (p: AIProvider) =>
    setSettings((s) => ({ ...s, activeProvider: p }))

  const updateProviderConfig = (config: AIProviderConfig) =>
    setSettings((s) => ({
      ...s,
      providers: { ...s.providers, [config.provider]: config },
    }))

  return (
    <SettingsContext.Provider
      value={{ settings, setActiveProvider, updateProviderConfig }}
    >
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider')
  return ctx
}
