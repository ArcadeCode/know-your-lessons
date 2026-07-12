import React, { useState, useRef } from 'react'
import DeckManager from './components/DeckManager.jsx'
import SessionRunner from './components/SessionRunner.jsx'

const TABS = [
  { id: 'decks', label: 'Paquets' },
  { id: 'session', label: 'Session' }
]

export default function App() {
  const [activeTab, setActiveTab] = useState('decks')
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  function showToast(message) {
    setToast(message)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1 className="app-title">Know You Lessons</h1>
          <p className="app-subtitle">Rédige tes fiches, entraîne-toi à répondre comme à un DS.</p>
        </div>
      </header>

      <nav className="tabs" role="tablist" aria-label="Navigation principale">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            className="tab"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main>
        {activeTab === 'decks' && <DeckManager onToast={showToast} />}
        {activeTab === 'session' && <SessionRunner onToast={showToast} />}
      </main>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
