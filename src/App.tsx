import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { WorldviewProvider } from './context/WorldviewContext'
import { SettingsProvider } from './context/SettingsContext'
import { ToastProvider } from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import SettingsPage from './pages/SettingsPage'
import WorldviewListPage from './pages/WorldviewListPage'
import WorldviewCreatePage from './pages/WorldviewCreatePage'
import WorldviewDetailPage from './pages/WorldviewDetailPage'
import DeconstructPage from './pages/DeconstructPage'
import SimulationPage from './pages/SimulationPage'

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <SettingsProvider>
          <WorldviewProvider>
            <ToastProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/worldviews" element={<WorldviewListPage />} />
                  <Route path="/worldviews/new" element={<WorldviewCreatePage />} />
                  <Route path="/worldviews/:id" element={<WorldviewDetailPage />} />
                  <Route path="/worldviews/:id/deconstruct" element={<DeconstructPage />} />
                  <Route path="/worldviews/:id/simulate" element={<SimulationPage />} />
                </Route>
              </Routes>
            </ToastProvider>
          </WorldviewProvider>
        </SettingsProvider>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
