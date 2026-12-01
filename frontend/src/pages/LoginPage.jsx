import React, { useState } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const QUICK_ROLES = [
  { label: 'Admin', username: 'admin', password: 'admin123', color: '#a855f7' },
  { label: 'Cellule Crise', username: 'crise', password: 'crise123', color: '#ef4444' },
  { label: 'Hôpital', username: 'hopital', password: 'hopital123', color: '#3b82f6' },
  { label: 'SAMU', username: 'samu', password: 'samu123', color: '#22c55e' },
]

export default function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Identifiants incorrects'); return }
      onLogin(data.user)
    } catch {
      setError('Impossible de contacter le serveur. Vérifiez que le backend est démarré.')
    } finally {
      setLoading(false)
    }
  }

  const fillRole = (r) => setForm({ username: r.username, password: r.password })

  return (
    <div className="login-page">
      <div className="login-bg-effect" />
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">🚨</div>
          <h1 className="login-title">MASH-DT AI</h1>
          <p className="login-subtitle">Jumeau Numérique Intelligent — Gestion des Catastrophes</p>
        </div>

        {error && <div className="login-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Identifiant</label>
            <input
              className="form-input"
              type="text"
              placeholder="ex: admin"
              value={form.username}
              onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Mot de passe</label>
            <input
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required
            />
          </div>
          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? <><span className="spinner" /> Connexion...</> : '🔐 Se connecter'}
          </button>
        </form>

        <div style={{ margin: '1.5rem 0 0.75rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
          <p className="text-xs text-muted" style={{ textAlign: 'center', marginBottom: '0.75rem' }}>
            Accès rapide (démonstration)
          </p>
          <div className="login-roles">
            {QUICK_ROLES.map(r => (
              <button key={r.username} className="role-chip" onClick={() => fillRole(r)}>
                <div className="role-name" style={{ color: r.color }}>
                  {r.label}
                </div>
                <div className="role-pw">{r.username} / {r.password}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
