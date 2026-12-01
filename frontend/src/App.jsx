import React, { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import MashDashboard from './pages/MashDashboard'
import AIAssistant from './components/AIAssistant'
import './index.css'

function App() {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('mash_user')
      return stored ? JSON.parse(stored) : null
    } catch { return null }
  })

  const handleLogin  = (u) => { localStorage.setItem('mash_user', JSON.stringify(u)); setUser(u) }
  const handleLogout = ()  => { localStorage.removeItem('mash_user'); setUser(null) }

  if (!user) return <LoginPage onLogin={handleLogin} />

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/*" element={
          <>
            <MashDashboard user={user} onLogout={handleLogout} />
            <AIAssistant user={user} />
          </>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App
