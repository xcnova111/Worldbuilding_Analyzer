import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react'
import type { Worldview, AppData } from '../types'

const STORAGE_KEY = 'worldview-manager-data'

type WorldviewAction =
  | { type: 'ADD_WORLDVIEW'; worldview: Worldview }
  | { type: 'UPDATE_WORLDVIEW'; worldview: Worldview }
  | { type: 'DELETE_WORLDVIEW'; id: string }
  | { type: 'IMPORT_WORLDVIEW'; worldview: Worldview }
  | { type: 'SET_ALL'; worldviews: Worldview[] }

function loadFromStorage(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { worldviews: [] }
    const data = JSON.parse(raw)
    return { worldviews: data.worldviews ?? [] }
  } catch {
    return { worldviews: [] }
  }
}

function saveToStorage(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function reducer(state: AppData, action: WorldviewAction): AppData {
  switch (action.type) {
    case 'ADD_WORLDVIEW':
      return { worldviews: [...state.worldviews, action.worldview] }
    case 'UPDATE_WORLDVIEW':
      return {
        worldviews: state.worldviews.map((w) =>
          w.id === action.worldview.id ? action.worldview : w
        ),
      }
    case 'DELETE_WORLDVIEW':
      return { worldviews: state.worldviews.filter((w) => w.id !== action.id) }
    case 'IMPORT_WORLDVIEW':
      return { worldviews: [...state.worldviews, action.worldview] }
    case 'SET_ALL':
      return { worldviews: action.worldviews }
    default:
      return state
  }
}

interface WorldviewContextType {
  worldviews: Worldview[]
  addWorldview: (w: Worldview) => void
  updateWorldview: (w: Worldview) => void
  deleteWorldview: (id: string) => void
  importWorldview: (w: Worldview) => void
}

const WorldviewContext = createContext<WorldviewContextType | null>(null)

export function WorldviewProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null, loadFromStorage)

  useEffect(() => {
    saveToStorage(state)
  }, [state])

  const ctx: WorldviewContextType = {
    worldviews: state.worldviews,
    addWorldview: (w) => dispatch({ type: 'ADD_WORLDVIEW', worldview: w }),
    updateWorldview: (w) => dispatch({ type: 'UPDATE_WORLDVIEW', worldview: w }),
    deleteWorldview: (id) => dispatch({ type: 'DELETE_WORLDVIEW', id }),
    importWorldview: (w) => dispatch({ type: 'IMPORT_WORLDVIEW', worldview: w }),
  }

  return (
    <WorldviewContext.Provider value={ctx}>{children}</WorldviewContext.Provider>
  )
}

export function useWorldviews() {
  const ctx = useContext(WorldviewContext)
  if (!ctx) throw new Error('useWorldviews must be used within WorldviewProvider')
  return ctx
}
