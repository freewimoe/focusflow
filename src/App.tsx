import { useState, useEffect } from 'react'
import Dashboard from './components/Dashboard'
import Timer from './components/Timer'
import ActivityLog from './components/ActivityLog'
import Insights from './components/Insights'

type Page = 'dashboard' | 'timer' | 'log' | 'insights'

function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [clock, setClock] = useState('')

  useEffect(() => {
    const update = () => setClock(new Date().toLocaleTimeString('en-GB'))
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <>
      {/* Header */}
      <header className="app-header">
        <div className="logo">
          <div className="logo-dot" />
          Focus<span>Flow</span>
        </div>
        <div className="live-clock">{clock}</div>
      </header>

      {/* Page Content */}
      <main className="page-content">
        {page === 'dashboard' && <Dashboard />}
        {page === 'timer' && <Timer />}
        {page === 'log' && <ActivityLog />}
        {page === 'insights' && <Insights />}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <NavBtn active={page === 'dashboard'} onClick={() => setPage('dashboard')} label="Home">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
        </NavBtn>
        <NavBtn active={page === 'timer'} onClick={() => setPage('timer')} label="Session">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </NavBtn>
        <NavBtn active={page === 'log'} onClick={() => setPage('log')} label="Log">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
        </NavBtn>
        <NavBtn active={page === 'insights'} onClick={() => setPage('insights')} label="Insights">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
        </NavBtn>
      </nav>
    </>
  )
}

function NavBtn({ active, onClick, label, children }: {
  active: boolean
  onClick: () => void
  label: string
  children: React.ReactNode
}) {
  return (
    <button className={`nav-btn ${active ? 'active' : ''}`} onClick={onClick}>
      {children}
      {label}
    </button>
  )
}

export default App
