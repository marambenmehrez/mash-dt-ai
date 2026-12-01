import React, { useState, useEffect, useCallback } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const SEVERITY_COLOR = { low: 'green', medium: 'yellow', high: 'orange', critical: 'red' }
const SEVERITY_LABEL = { low: 'Faible', medium: 'Moyen', high: 'Élevé', critical: 'Critique' }

function Sidebar({ active, setActive, user, onLogout }) {
  const items = [
    { key: 'overview',   icon: '📊', label: 'Vue Globale' },
    { key: 'incidents',  icon: '🚨', label: 'Incidents' },
    { key: 'hospitals',  icon: '🏥', label: 'Hôpitaux' },
    { key: 'victims',    icon: '🩺', label: 'Victimes' },
    { key: 'vehicles',   icon: '🚑', label: 'Véhicules' },
    { key: 'alerts',     icon: '🔔', label: 'Alertes' },
    { key: 'ai',         icon: '🤖', label: 'Prédictions IA' },
  ]
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🚨</div>
        <div>
          <h2>MASH-DT AI</h2>
          <span>Administrateur</span>
        </div>
      </div>
      <nav className="sidebar-nav">
        {items.map(it => (
          <button key={it.key} className={`nav-item${active === it.key ? ' active' : ''}`}
            onClick={() => setActive(it.key)}>
            <span>{it.icon}</span> {it.label}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          👤 {user.full_name || user.username}
        </div>
        <button className="btn btn-ghost btn-sm w-full" onClick={onLogout}>🚪 Déconnexion</button>
      </div>
    </aside>
  )
}

function Overview() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Charger des données fictives pour la démo
    const mockStats = {
      active_incidents: 12,
      total_victims: 247,
      ambulances_deployed: 18,
      hospitals_at_capacity: 3,
      system_status: 'operational',
      response_time_avg: 8.5,
      incident_types: [
        { label: 'Accidents routiers', val: 42, color: 'orange' },
        { label: 'Blessures', val: 38, color: 'red' },
        { label: 'Intoxications', val: 15, color: 'yellow' },
        { label: 'Autres', val: 5, color: 'blue' }
      ],
      hospitals_saturation: [
        { name: 'CHU Rabat', occupancy_pct: 92 },
        { name: 'Hôpital Ibn Sina', occupancy_pct: 78 },
        { name: 'Clinique Atlas', occupancy_pct: 65 },
        { name: 'Hôpital Cheikh Zaid', occupancy_pct: 88 },
        { name: 'Hôpital Al Farabi', occupancy_pct: 55 }
      ]
    };
    setStats(mockStats);
    setLoading(false);
  }, [])

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}><span className="spinner" /></div>
  if (!stats) return null

  const totalVehicles = (stats.vehicles?.available || 0) + (stats.vehicles?.dispatched || 0) + (stats.vehicles?.standby || 0)

  return (
    <div>
      <h1 className="section-title">📊 Vue Globale — Système MASH</h1>
      <div className="stats-grid">
        <div className="stat-card red">
          <div className="stat-icon">🚨</div>
          <div className="stat-value">{stats.active_incidents}</div>
          <div className="stat-label">Incidents Actifs</div>
          <div className="stat-sub">En cours de gestion</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-icon">🩺</div>
          <div className="stat-value">{stats.total_victims}</div>
          <div className="stat-label">Victimes Totales</div>
          <div className="stat-sub">🔴 {stats.victims_by_triage?.red || 0} rouges · 🟡 {stats.victims_by_triage?.yellow || 0} jaunes</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon">🚑</div>
          <div className="stat-value">{stats.vehicles?.available || 0}</div>
          <div className="stat-label">Véhicules Disponibles</div>
          <div className="stat-sub">{stats.vehicles?.dispatched || 0} en mission · {totalVehicles} total</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon">🔔</div>
          <div className="stat-value">{stats.unread_alerts}</div>
          <div className="stat-label">Alertes Non Lues</div>
          <div className="stat-sub">Nécessitent une attention</div>
        </div>
      </div>

      <div className="grid-2 mb-2">
        <div className="card">
          <div className="card-header"><span className="card-title">Distribution Triage</span></div>
          {[
            { color: 'red',    label: 'Urgences Absolues (Rouge)', val: stats.victims_by_triage?.red || 0 },
            { color: 'yellow', label: 'Urgences Relatives (Jaune)', val: stats.victims_by_triage?.yellow || 0 },
            { color: 'green',  label: 'Blessés Légers (Vert)', val: stats.victims_by_triage?.green || 0 },
            { color: 'gray',   label: 'Décédés (Noir)', val: stats.victims_by_triage?.black || 0 },
          ].map(t => {
            const total = stats.total_victims || 1
            const pct = Math.round((t.val / total) * 100)
            return (
              <div key={t.color} style={{ marginBottom: '0.75rem' }}>
                <div className="flex justify-between mb-1">
                  <span className="text-sm">{t.label}</span>
                  <span className="text-sm font-bold">{t.val} ({pct}%)</span>
                </div>
                <div className="progress-bar-container">
                  <div className={`progress-bar ${t.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">Saturation Hôpitaux (Top 5)</span></div>
          <table className="data-table">
            <thead><tr><th>Hôpital</th><th>Occupation</th><th>Statut</th></tr></thead>
            <tbody>
              {(stats.hospitals_saturation || []).slice(0, 5).map((h, i) => {
                const occ = h.occupancy_pct || 0
                const color = occ >= 85 ? 'red' : occ >= 65 ? 'yellow' : 'green'
                return (
                  <tr key={i}>
                    <td style={{ color: 'var(--text-primary)', fontSize: '0.8rem' }}>{h.name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar-container" style={{ flex: 1 }}>
                          <div className={`progress-bar ${color}`} style={{ width: `${Math.min(100, occ)}%` }} />
                        </div>
                        <span className="text-xs font-bold">{occ}%</span>
                      </div>
                    </td>
                    <td><span className={`badge ${color}`}>{occ >= 85 ? 'Critique' : occ >= 65 ? 'Tension' : 'Normal'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Incidents({ user }) {
  const [incidents, setIncidents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', type: 'accident_route', severity: 'medium', location: '', description: '', victims_count: 0 })

  const load = useCallback(() => {
    fetch(`${API}/api/incidents`).then(r => r.json()).then(setIncidents)
  }, [])
  useEffect(() => { load() }, [load])

  const handleCreate = async (e) => {
    e.preventDefault()
    const res = await fetch(`${API}/api/incidents`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, declared_by: user.id })
    })
    if (res.ok) { setShowForm(false); setForm({ title: '', type: 'accident_route', severity: 'medium', location: '', description: '', victims_count: 0 }); load() }
  }

  const handleResolve = async (id) => {
    await fetch(`${API}/api/incidents/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'resolved' }) })
    load()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h1 className="section-title mb-1">🚨 Gestion des Incidents</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Annuler' : '+ Déclarer un Incident'}
        </button>
      </div>

      {showForm && (
        <div className="card mb-2">
          <div className="card-header"><span className="card-title">Nouveau Incident</span></div>
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Titre *</label><input className="form-input" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Type</label>
                <select className="form-select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  <option value="accident_route">Accident de route</option><option value="seisme">Séisme</option>
                  <option value="attentat">Attentat</option><option value="incendie">Incendie</option>
                  <option value="inondation">Inondation</option><option value="explosion">Explosion</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Gravité</label>
                <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                  <option value="low">Faible</option><option value="medium">Moyen</option><option value="high">Élevé</option><option value="critical">Critique</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Localisation *</label><input className="form-input" required value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Victimes estimées</label><input className="form-input" type="number" min="0" value={form.victims_count} onChange={e => setForm(f => ({ ...f, victims_count: +e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            </div>
            <button type="submit" className="btn btn-primary">🚨 Déclarer</button>
          </form>
        </div>
      )}

      <div className="card overflow-auto">
        <table className="data-table">
          <thead><tr><th>Incident</th><th>Type</th><th>Gravité</th><th>Victimes</th><th>Localisation</th><th>Déclaré le</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody>
            {incidents.map(inc => (
              <tr key={inc.id}>
                <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{inc.title}</td>
                <td>{inc.type?.replace('_', ' ')}</td>
                <td><span className={`badge ${SEVERITY_COLOR[inc.severity] || 'gray'}`}>{SEVERITY_LABEL[inc.severity] || inc.severity}</span></td>
                <td style={{ color: 'var(--accent-red)', fontWeight: 700 }}>{inc.victims_count}</td>
                <td>{inc.location}</td>
                <td className="text-xs">{inc.declared_at ? new Date(inc.declared_at).toLocaleString('fr-FR') : '-'}</td>
                <td><span className={`badge ${inc.status === 'active' ? 'red pulse' : 'green'}`}>{inc.status === 'active' ? '⚡ Actif' : '✅ Résolu'}</span></td>
                <td>{inc.status === 'active' && <button className="btn btn-ghost btn-sm" onClick={() => handleResolve(inc.id)}>✅ Résoudre</button>}</td>
              </tr>
            ))}
            {incidents.length === 0 && <tr><td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Aucun incident</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Hospitals() {
  const [hospitals, setHospitals] = useState([])
  useEffect(() => { fetch(`${API}/api/hospitals`).then(r => r.json()).then(setHospitals) }, [])
  return (
    <div>
      <h1 className="section-title">🏥 État des Hôpitaux</h1>
      <div className="grid-auto">
        {hospitals.map(h => {
          const occ = h.occupancy_pct || 0
          const color = occ >= 85 ? 'red' : occ >= 65 ? 'yellow' : 'green'
          return (
            <div key={h.id} className={`hospital-card ${occ >= 85 ? 'critical' : occ >= 65 ? 'warning' : ''}`}>
              <div className="flex justify-between items-center mb-1">
                <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{h.name}</span>
                <span className={`badge ${color}`}>{occ >= 85 ? '🔴 Saturé' : occ >= 65 ? '🟡 Tension' : '🟢 Normal'}</span>
              </div>
              <div className="text-xs text-muted mb-1">📍 {h.city} · Niveau : {h.level}</div>
              <div style={{ marginBottom: '0.75rem' }}>
                <div className="flex justify-between mb-1"><span className="text-xs">Occupation Lits</span><span className="text-xs font-bold">{occ}%</span></div>
                <div className="progress-bar-container"><div className={`progress-bar ${color}`} style={{ width: `${Math.min(100, occ)}%` }} /></div>
              </div>
              <div className="grid-2" style={{ gap: '0.5rem' }}>
                {[
                  { label: '🛏️ Lits', val: h.available_beds, total: h.total_beds },
                  { label: '💉 REA', val: h.icu_available, total: h.icu_total },
                  { label: '🔪 Blocs', val: h.operating_rooms_avail, total: null },
                  { label: '👨‍⚕️ Médecins', val: h.doctors_available, total: null },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--bg-glass)', borderRadius: 8, padding: '0.5rem', textAlign: 'center' }}>
                    <div className="text-xs text-muted">{item.label}</div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.val ?? '-'}{item.total ? `/${item.total}` : ''}</div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Alerts() {
  const [alerts, setAlerts] = useState([])
  useEffect(() => { fetch(`${API}/api/alerts`).then(r => r.json()).then(setAlerts) }, [])
  const markRead = async (id) => {
    await fetch(`${API}/api/alerts/${id}/read`, { method: 'PUT' })
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, is_read: true } : a))
  }
  return (
    <div>
      <h1 className="section-title">🔔 Centre d'Alertes</h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {alerts.map(a => (
          <div key={a.id} className={`alert-banner ${a.is_read ? '' : a.severity}`} style={{ opacity: a.is_read ? 0.5 : 1 }}>
            <span style={{ fontSize: '1.2rem' }}>{a.severity === 'critical' ? '🔴' : a.severity === 'warning' ? '🟠' : 'ℹ️'}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, marginBottom: '0.2rem' }}>{a.message}</div>
              <div className="text-xs text-muted">{a.hospital_name && `🏥 ${a.hospital_name} · `}{a.created_at ? new Date(a.created_at).toLocaleString('fr-FR') : ''}</div>
            </div>
            {!a.is_read && <button className="btn btn-ghost btn-sm" onClick={() => markRead(a.id)}>✓ Lu</button>}
          </div>
        ))}
        {alerts.length === 0 && <div className="text-muted" style={{ textAlign: 'center', padding: '2rem' }}>Aucune alerte</div>}
      </div>
    </div>
  )
}

function Victims() {
  const [victims, setVictims] = useState([])
  const [incidents, setIncidents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ incident_id: '', triage_level: 'yellow', age: '', gender: 'M', status: 'waiting', notes: '' })
  const TC = { red: '#ef4444', yellow: '#eab308', green: '#22c55e', black: '#6b7280' }
  const TL = { red: '🔴 Rouge', yellow: '🟡 Jaune', green: '🟢 Vert', black: '⚫ Noir' }

  const load = useCallback(() => {
    fetch(`${API}/api/victims`).then(r => r.json()).then(setVictims)
    fetch(`${API}/api/incidents?status=active`).then(r => r.json()).then(setIncidents)
  }, [])
  useEffect(() => { load() }, [load])

  const counts = victims.reduce((acc, v) => { acc[v.triage_level] = (acc[v.triage_level] || 0) + 1; return acc }, {})

  const handleCreate = async (e) => {
    e.preventDefault()
    const res = await fetch(`${API}/api/victims`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    if (res.ok) { setShowForm(false); load() }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h1 className="section-title mb-1">🩺 Gestion des Victimes</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>{showForm ? '✕ Annuler' : '+ Ajouter Victime'}</button>
      </div>
      <div className="stats-grid mb-2">
        {[['red','🔴 Critique'],['yellow','🟡 Urgent'],['green','🟢 Léger'],['black','⚫ Décédé']].map(([t,l]) => (
          <div key={t} className="stat-card" style={{ borderTop: `3px solid ${TC[t]}` }}>
            <div className="stat-value" style={{ color: TC[t] }}>{counts[t] || 0}</div>
            <div className="stat-label">{l}</div>
          </div>
        ))}
      </div>
      {showForm && (
        <div className="card mb-2">
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Incident</label>
                <select className="form-select" value={form.incident_id} onChange={e => setForm(f => ({ ...f, incident_id: e.target.value }))}>
                  <option value="">-- Choisir --</option>
                  {incidents.map(i => <option key={i.id} value={i.id}>{i.title}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Triage</label>
                <select className="form-select" value={form.triage_level} onChange={e => setForm(f => ({ ...f, triage_level: e.target.value }))}>
                  <option value="red">🔴 Rouge — Urgence absolue</option><option value="yellow">🟡 Jaune — Urgence relative</option>
                  <option value="green">🟢 Vert — Blessé léger</option><option value="black">⚫ Noir — Décédé</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Âge</label><input className="form-input" type="number" value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Sexe</label>
                <select className="form-select" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
                  <option value="M">Masculin</option><option value="F">Féminin</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary">+ Enregistrer</button>
          </form>
        </div>
      )}
      <div className="card overflow-auto">
        <table className="data-table">
          <thead><tr><th>#</th><th>Triage</th><th>Âge</th><th>Sexe</th><th>Statut</th><th>Hôpital</th><th>Enregistré le</th></tr></thead>
          <tbody>
            {victims.map(v => (
              <tr key={v.id}>
                <td>{v.id}</td>
                <td><span className="badge" style={{ background: `${TC[v.triage_level]}22`, color: TC[v.triage_level] }}>{TL[v.triage_level]}</span></td>
                <td>{v.age ?? '-'}</td><td>{v.gender === 'M' ? '♂' : '♀'}</td>
                <td><span className={`badge ${v.status === 'transported' ? 'blue' : v.status === 'treated' ? 'green' : 'yellow'}`}>{v.status}</span></td>
                <td className="text-xs">{v.hospital_name || '-'}</td>
                <td className="text-xs">{v.registered_at ? new Date(v.registered_at).toLocaleString('fr-FR') : '-'}</td>
              </tr>
            ))}
            {victims.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Aucune victime</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Vehicles() {
  const [vehicles, setVehicles] = useState([])
  useEffect(() => { fetch(`${API}/api/vehicles`).then(r => r.json()).then(setVehicles) }, [])
  const handleReturn = async (id) => {
    await fetch(`${API}/api/vehicles/${id}/return`, { method: 'POST' })
    fetch(`${API}/api/vehicles`).then(r => r.json()).then(setVehicles)
  }
  const SC = { available: 'green', dispatched: 'orange', standby: 'yellow', unavailable: 'gray' }
  const SL = { available: '✅ Disponible', dispatched: '🔄 En Mission', standby: '⏳ Standby', unavailable: '🚫 Indisponible' }
  return (
    <div>
      <h1 className="section-title">🚑 Véhicules d'Urgence</h1>
      <div className="grid-auto">
        {vehicles.map(v => (
          <div key={v.id} className="vehicle-card">
            <div className={`vehicle-status-dot ${v.status}`} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{v.code}</div>
              <div className="text-xs text-muted">{v.type} · {v.unit}</div>
              {v.incident_title && <div className="text-xs" style={{ color: 'var(--accent-orange)', marginTop: 2 }}>🚨 {v.incident_title}</div>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem' }}>
              <span className={`badge ${SC[v.status]}`}>{SL[v.status]}</span>
              {v.status === 'dispatched' && <button className="btn btn-ghost btn-sm" onClick={() => handleReturn(v.id)}>↩ Retour</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AIPredictions() {
  const [form, setForm] = useState({ victims_count: 30, incident_type: 'accident_route', severity: 'high' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handlePredict = async (e) => {
    e.preventDefault(); setLoading(true)
    const res = await fetch(`${API}/api/ai/predict`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    setResult(await res.json()); setLoading(false)
  }

  return (
    <div>
      <h1 className="section-title">🤖 Prédictions IA — Saturation Hospitalière</h1>
      <div className="grid-2">
        <div className="card">
          <div className="card-header"><span className="card-title">Paramètres de Simulation</span></div>
          <form onSubmit={handlePredict}>
            <div className="form-group"><label className="form-label">Nombre de victimes estimées</label><input className="form-input" type="number" min="1" value={form.victims_count} onChange={e => setForm(f => ({ ...f, victims_count: +e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Type d'incident</label>
              <select className="form-select" value={form.incident_type} onChange={e => setForm(f => ({ ...f, incident_type: e.target.value }))}>
                <option value="accident_route">Accident de route</option><option value="seisme">Séisme</option>
                <option value="attentat">Attentat</option><option value="incendie">Incendie</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">Gravité</label>
              <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                <option value="low">Faible</option><option value="medium">Moyen</option><option value="high">Élevé</option><option value="critical">Critique</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
              {loading ? <><span className="spinner" /> Analyse...</> : '🤖 Lancer la Prédiction'}
            </button>
          </form>
        </div>
        {result && (
          <div className="card">
            <div className="card-header"><span className="card-title">Résultats</span><span className="badge blue">Confiance: {result.confidence_pct}%</span></div>
            <div style={{ marginBottom: '1rem' }}>
              <div className="text-xs text-muted mb-1">Risque de Saturation</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: result.saturation_risk_pct >= 80 ? 'var(--accent-red)' : result.saturation_risk_pct >= 50 ? 'var(--accent-orange)' : 'var(--accent-green)' }}>{result.saturation_risk_pct}%</div>
              <div className="progress-bar-container mt-1">
                <div className={`progress-bar ${result.saturation_risk_pct >= 80 ? 'red' : result.saturation_risk_pct >= 50 ? 'orange' : 'green'}`} style={{ width: `${result.saturation_risk_pct}%` }} />
              </div>
            </div>
            <div className="grid-2 mb-2" style={{ gap: '0.5rem' }}>
              {[['🔴 Critique', result.triage_prediction?.red],['🟡 Urgent', result.triage_prediction?.yellow],['🟢 Léger', result.triage_prediction?.green],['⚫ Décédé', result.triage_prediction?.black]].map(([l,v]) => (
                <div key={l} style={{ background: 'var(--bg-glass)', borderRadius: 8, padding: '0.5rem', textAlign: 'center' }}>
                  <div className="text-xs text-muted">{l}</div>
                  <div style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--text-primary)' }}>{v}</div>
                </div>
              ))}
            </div>
            {result.recommendations?.map((rec, i) => (
              <div key={i} style={{ background: 'var(--bg-glass)', borderRadius: 8, padding: '0.5rem 0.75rem', marginBottom: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{rec}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdminDashboard({ user, onLogout }) {
  const [active, setActive] = useState('overview')
  const PAGE_MAP = {
    overview: <Overview />, incidents: <Incidents user={user} />, hospitals: <Hospitals />,
    victims: <Victims />, vehicles: <Vehicles />, alerts: <Alerts />, ai: <AIPredictions />,
  }
  const PAGE_TITLES = { overview:'Vue Globale', incidents:'Incidents', hospitals:'Hôpitaux', victims:'Victimes', vehicles:'Véhicules', alerts:'Alertes', ai:'Prédictions IA' }

  return (
    <div className="app-layout">
      <Sidebar active={active} setActive={setActive} user={user} onLogout={onLogout} />
      <div className="main-content">
        <div className="top-bar">
          <div>
            <div className="top-bar-title">🚨 MASH-DT AI — {PAGE_TITLES[active]}</div>
            <div className="top-bar-subtitle">Administrateur Système · Accès complet</div>
          </div>
          <div className="flex items-center gap-1">
            <span className="badge green pulse">● Système Actif</span>
            <span className="text-xs text-muted">{new Date().toLocaleString('fr-FR')}</span>
          </div>
        </div>
        <div className="page-content">{PAGE_MAP[active]}</div>
      </div>
    </div>
  )
}
