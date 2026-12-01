import React, { useState, useEffect, useCallback } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// ── Layout principal sans sidebar ────────────────────────────────────────────
function PageLayout({ title, subtitle, breadcrumb, onLogout, children }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <div style={{
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border)',
        padding: '1.25rem 2rem',
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'
      }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {title}
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>{subtitle}</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--accent-blue)', fontWeight: 500 }}>{breadcrumb}</p>
        </div>
        <button className="btn btn-ghost" onClick={onLogout} style={{ marginTop: '0.25rem' }}>
          Déconnexion
        </button>
      </div>
      <div style={{ padding: '1.75rem 2rem' }}>{children}</div>
    </div>
  )
}

// ── Carte de navigation (panneau droit) ──────────────────────────────────────
function NavCard({ icon, title, description, onClick, highlight }) {
  return (
    <div onClick={onClick} style={{
      background: 'var(--bg-card)',
      border: `1px solid ${highlight ? 'rgba(239,68,68,0.3)' : 'var(--border)'}`,
      borderLeft: highlight ? '3px solid var(--accent-red)' : '1px solid var(--border)',
      borderRadius: '10px',
      padding: '1rem 1.25rem',
      display: 'flex', alignItems: 'center', gap: '1rem',
      cursor: 'pointer', transition: 'all 0.2s',
      marginBottom: '0.6rem',
    }}
    onMouseOver={e => e.currentTarget.style.background = 'var(--bg-glass-hover)'}
    onMouseOut={e => e.currentTarget.style.background = 'var(--bg-card)'}
    >
      <div style={{
        width: 38, height: 38, borderRadius: 9,
        background: highlight ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '1.1rem', flexShrink: 0
      }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{title}</div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{description}</div>
      </div>
      <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>↗</span>
    </div>
  )
}

// ── Carte KPI ─────────────────────────────────────────────────────────────────
function KPICard({ label, value, sub, icon, iconColor }) {
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: '12px', padding: '1.25rem',
      display: 'flex', flexDirection: 'column', gap: '0.5rem'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>{label}</div>
        <div style={{
          width: 34, height: 34, borderRadius: 8,
          background: `${iconColor}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem'
        }}>{icon}</div>
      </div>
      <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub}</div>
    </div>
  )
}

export default function SamuDashboard({ user, onLogout }) {
  const [page, setPage] = useState('home')
  const [stats, setStats] = useState(null)
  const [vehicles, setVehicles] = useState([])
  const [incidents, setIncidents] = useState([])
  const [victims, setVictims] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [alerts, setAlerts] = useState([])
  const [dispatchIncidentId, setDispatchIncidentId] = useState('')
  const [showVictimForm, setShowVictimForm] = useState(false)
  const [victimForm, setVictimForm] = useState({ incident_id: '', triage_level: 'yellow', age: '', gender: 'M', notes: '' })

  const load = useCallback(() => {
    fetch(`${API}/api/dashboard/stats`).then(r => r.json()).then(setStats)
    fetch(`${API}/api/vehicles`).then(r => r.json()).then(setVehicles)
    fetch(`${API}/api/incidents`).then(r => r.json()).then(setIncidents)
    fetch(`${API}/api/victims`).then(r => r.json()).then(setVictims)
    fetch(`${API}/api/hospitals`).then(r => r.json()).then(setHospitals)
    fetch(`${API}/api/alerts`).then(r => r.json()).then(setAlerts)
  }, [])

  useEffect(() => { load(); const iv = setInterval(load, 20000); return () => clearInterval(iv) }, [load])

  // KPIs calculés
  const moyensDisponibles = vehicles.filter(v => v.status === 'available').length
  const interventionsEnCours = vehicles.filter(v => v.status === 'dispatched').length
  const tempsIntervention = 14  // valeur type / peut être calculée
  const pointsTerrain = incidents.filter(i => i.status === 'active').length + (stats?.unread_alerts || 0)
  const activeIncidents = incidents.filter(i => i.status === 'active')
  const unreadAlerts = alerts.filter(a => !a.is_read).length

  const dispatch = async (vehicleId) => {
    if (!dispatchIncidentId) return
    await fetch(`${API}/api/vehicles/${vehicleId}/dispatch`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ incident_id: dispatchIncidentId })
    })
    load()
  }

  const handleReturn = async (vehicleId) => {
    await fetch(`${API}/api/vehicles/${vehicleId}/return`, { method: 'POST' })
    load()
  }

  const handleVictimCreate = async (e) => {
    e.preventDefault()
    const res = await fetch(`${API}/api/victims`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(victimForm)
    })
    if (res.ok) { setShowVictimForm(false); load() }
  }

  const markRead = async (id) => {
    await fetch(`${API}/api/alerts/${id}/read`, { method: 'PUT' })
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, is_read: true } : a))
  }

  // ─── HOME ────────────────────────────────────────────────────────────────
  if (page === 'home') {
    return (
      <PageLayout
        title="Bienvenue, SAMU / SMUR / protection civile"
        subtitle="Renseigne les données terrain et les moyens de transport."
        breadcrumb="Votre espace : Jumeau numérique (moyens), alertes"
        onLogout={onLogout}
      >
        {/* KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.75rem' }}>
          <KPICard label="Moyens disponibles" value={moyensDisponibles} sub="Ambulances et véhicules" icon="📡" iconColor="#22c55e" />
          <KPICard label="Interventions en cours" value={interventionsEnCours} sub="Trajets et missions actives" icon="🚨" iconColor="#ef4444" />
          <KPICard label="Temps d'intervention" value={`${tempsIntervention} min`} sub="Moyenne estimée" icon="⏱️" iconColor="#06b6d4" />
          <KPICard label="Points terrain" value={pointsTerrain} sub="Zones et besoins signalés" icon="📍" iconColor="#a855f7" />
        </div>

        {/* Corps */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: '1.5rem' }}>
          {/* Panneau gauche */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Ce que vous devez voir / faire</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SAMU / SMUR / protection civile</span>
            </div>
            {[
              'Renseigner les données terrain.',
              'Suivre les moyens de transport et les interventions.',
              'Réagir aux alertes opérationnelles.',
            ].map((task, i) => (
              <div key={i} style={{
                background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.12)',
                borderRadius: '8px', padding: '0.75rem 1rem', marginBottom: '0.5rem',
                fontSize: '0.875rem', color: 'var(--text-secondary)',
              }}>{task}</div>
            ))}
          </div>

          {/* Panneau droit — Navigation */}
          <div>
            <NavCard icon="📡" title="Données terrain" description="Renseigner les informations de mission." onClick={() => setPage('terrain')} />
            <NavCard icon="🚑" title="Moyens de transport" description="Suivre les ambulances et véhicules." onClick={() => setPage('moyens')} />
            <NavCard icon="🔔" title={`Alertes opérationnelles${unreadAlerts > 0 ? ` (${unreadAlerts})` : ''}`} description="Recevoir et diffuser les alertes en temps réel." onClick={() => setPage('alertes')} highlight />
            <NavCard icon="🗺️" title="Coordination" description="Aider à la répartition des moyens." onClick={() => setPage('coordination')} />
          </div>
        </div>
      </PageLayout>
    )
  }

  // ─── DONNÉES TERRAIN ──────────────────────────────────────────────────────
  if (page === 'terrain') {
    const TRIAGE_COLORS = { red: '#ef4444', yellow: '#eab308', green: '#22c55e', black: '#6b7280' }
    const TRIAGE_LABELS = { red: '🔴 Urgence absolue', yellow: '🟡 Urgence relative', green: '🟢 Blessé léger', black: '⚫ Décédé' }

    return (
      <PageLayout title="Données Terrain" subtitle="Renseignez les informations de mission et les victimes." breadcrumb="Votre espace : Jumeau numérique (moyens), alertes" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>

        <div className="flex justify-between items-center mb-2">
          <h2 className="section-title mb-1">🩺 Victimes Terrain</h2>
          <button className="btn btn-primary" onClick={() => setShowVictimForm(!showVictimForm)}>
            {showVictimForm ? '✕ Annuler' : '+ Enregistrer Victime'}
          </button>
        </div>

        {showVictimForm && (
          <div className="card mb-2">
            <div className="card-header"><span className="card-title">Nouvelle Victime</span></div>
            <form onSubmit={handleVictimCreate}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Incident</label>
                  <select className="form-select" value={victimForm.incident_id} onChange={e => setVictimForm(f => ({ ...f, incident_id: e.target.value }))}>
                    <option value="">-- Choisir --</option>
                    {activeIncidents.map(i => <option key={i.id} value={i.id}>{i.title}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Triage</label>
                  <select className="form-select" value={victimForm.triage_level} onChange={e => setVictimForm(f => ({ ...f, triage_level: e.target.value }))}>
                    {Object.entries(TRIAGE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Âge estimé</label>
                  <input className="form-input" type="number" value={victimForm.age} onChange={e => setVictimForm(f => ({ ...f, age: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Sexe</label>
                  <select className="form-select" value={victimForm.gender} onChange={e => setVictimForm(f => ({ ...f, gender: e.target.value }))}>
                    <option value="M">Masculin</option><option value="F">Féminin</option>
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Notes terrain</label>
                  <textarea className="form-textarea" value={victimForm.notes} onChange={e => setVictimForm(f => ({ ...f, notes: e.target.value }))} placeholder="Observations médicales..." />
                </div>
              </div>
              <button type="submit" className="btn btn-primary">+ Enregistrer</button>
            </form>
          </div>
        )}

        <div className="card overflow-auto">
          <table className="data-table">
            <thead><tr><th>#</th><th>Triage</th><th>Âge</th><th>Sexe</th><th>Statut</th><th>Notes</th><th>Enregistré</th></tr></thead>
            <tbody>
              {victims.slice(0, 20).map(v => (
                <tr key={v.id}>
                  <td>#{v.id}</td>
                  <td><span className="badge" style={{ background: `${TRIAGE_COLORS[v.triage_level]}22`, color: TRIAGE_COLORS[v.triage_level] }}>{TRIAGE_LABELS[v.triage_level]?.split(' ').slice(0, 2).join(' ')}</span></td>
                  <td>{v.age ?? '-'}</td>
                  <td>{v.gender === 'M' ? '♂' : '♀'}</td>
                  <td><span className={`badge ${v.status === 'transported' ? 'blue' : v.status === 'treated' ? 'green' : 'yellow'}`}>{v.status}</span></td>
                  <td className="text-xs">{v.notes ? v.notes.substring(0, 30) + (v.notes.length > 30 ? '...' : '') : '-'}</td>
                  <td className="text-xs">{v.registered_at ? new Date(v.registered_at).toLocaleString('fr-FR') : '-'}</td>
                </tr>
              ))}
              {victims.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Aucune victime</td></tr>}
            </tbody>
          </table>
        </div>
      </PageLayout>
    )
  }

  // ─── MOYENS DE TRANSPORT ──────────────────────────────────────────────────
  if (page === 'moyens') {
    const STATUS_COLOR = { available: 'green', dispatched: 'orange', standby: 'yellow', unavailable: 'gray' }
    const STATUS_LABEL = { available: '✅ Disponible', dispatched: '🔄 En Mission', standby: '⏳ Standby', unavailable: '🚫 Indisponible' }
    const types = [...new Set(vehicles.map(v => v.type))]

    return (
      <PageLayout title="Moyens de Transport" subtitle="Suivez et gérez les ambulances et véhicules d'urgence." breadcrumb="Votre espace : Jumeau numérique (moyens), alertes" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>

        <div className="stats-grid mb-2">
          <div className="stat-card green"><div className="stat-icon">✅</div><div className="stat-value">{vehicles.filter(v => v.status === 'available').length}</div><div className="stat-label">Disponibles</div></div>
          <div className="stat-card orange"><div className="stat-icon">🔄</div><div className="stat-value">{vehicles.filter(v => v.status === 'dispatched').length}</div><div className="stat-label">En Mission</div></div>
          <div className="stat-card yellow"><div className="stat-icon">⏳</div><div className="stat-value">{vehicles.filter(v => v.status === 'standby').length}</div><div className="stat-label">Standby</div></div>
          <div className="stat-card blue"><div className="stat-icon">🚑</div><div className="stat-value">{vehicles.length}</div><div className="stat-label">Total</div></div>
        </div>

        <div className="form-group mb-2" style={{ maxWidth: 320 }}>
          <label className="form-label">Incident cible pour dépêcher un véhicule</label>
          <select className="form-select" value={dispatchIncidentId} onChange={e => setDispatchIncidentId(e.target.value)}>
            <option value="">-- Choisir un incident --</option>
            {activeIncidents.map(i => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
        </div>

        {types.map(type => (
          <div key={type} className="mb-2">
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
              {type === 'SMUR' ? '🚑' : '🏥'} {type}
            </h3>
            <div className="grid-auto">
              {vehicles.filter(v => v.type === type).map(v => (
                <div key={v.id} className="vehicle-card">
                  <div className={`vehicle-status-dot ${v.status}`} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{v.code}</div>
                    <div className="text-xs text-muted">{v.unit} · {v.crew_count} pers.</div>
                    {v.incident_title && <div className="text-xs" style={{ color: 'var(--accent-orange)' }}>🚨 {v.incident_title}</div>}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-end' }}>
                    <span className={`badge ${STATUS_COLOR[v.status]}`}>{STATUS_LABEL[v.status]}</span>
                    {v.status === 'available' && dispatchIncidentId && (
                      <button className="btn btn-primary btn-sm" onClick={() => dispatch(v.id)}>📤 Dépêcher</button>
                    )}
                    {v.status === 'dispatched' && (
                      <button className="btn btn-ghost btn-sm" onClick={() => handleReturn(v.id)}>↩ Retour</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </PageLayout>
    )
  }

  // ─── ALERTES OPÉRATIONNELLES ──────────────────────────────────────────────
  if (page === 'alertes') {
    return (
      <PageLayout title="Alertes Opérationnelles" subtitle="Recevez et diffusez les alertes en temps réel." breadcrumb="Votre espace : Jumeau numérique (moyens), alertes" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>

        <div className="stats-grid mb-2">
          <div className="stat-card red"><div className="stat-icon">🔴</div><div className="stat-value">{alerts.filter(a => !a.is_read && a.severity === 'critical').length}</div><div className="stat-label">Critiques</div></div>
          <div className="stat-card orange"><div className="stat-icon">🟠</div><div className="stat-value">{alerts.filter(a => !a.is_read && a.severity === 'warning').length}</div><div className="stat-label">Avertissements</div></div>
          <div className="stat-card blue"><div className="stat-icon">ℹ️</div><div className="stat-value">{alerts.filter(a => !a.is_read && a.severity === 'info').length}</div><div className="stat-label">Informations</div></div>
          <div className="stat-card green"><div className="stat-icon">✅</div><div className="stat-value">{alerts.filter(a => a.is_read).length}</div><div className="stat-label">Confirmées</div></div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">🔔 Toutes les Alertes</span>
            {unreadAlerts > 0 && <span className="badge red pulse">{unreadAlerts} non lues</span>}
          </div>
          {alerts.length === 0
            ? <div className="text-muted text-sm">Aucune alerte</div>
            : alerts.map(a => (
              <div key={a.id} className={`alert-banner ${a.is_read ? '' : a.severity}`}
                style={{ opacity: a.is_read ? 0.5 : 1, marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '1.2rem' }}>{a.severity === 'critical' ? '🔴' : a.severity === 'warning' ? '🟠' : 'ℹ️'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.2rem' }}>{a.message}</div>
                  {a.hospital_name && <div className="text-xs text-muted">🏥 {a.hospital_name}</div>}
                  {a.incident_title && <div className="text-xs text-muted">🚨 {a.incident_title}</div>}
                  {a.created_at && <div className="text-xs text-muted">{new Date(a.created_at).toLocaleString('fr-FR')}</div>}
                </div>
                {!a.is_read && (
                  <button className="btn btn-ghost btn-sm" onClick={() => markRead(a.id)}>✓ Diffuser</button>
                )}
              </div>
            ))}
        </div>
      </PageLayout>
    )
  }

  // ─── COORDINATION ──────────────────────────────────────────────────────────
  if (page === 'coordination') {
    const sorted = [...hospitals].sort((a, b) => (b.available_beds || 0) - (a.available_beds || 0))
    return (
      <PageLayout title="Coordination" subtitle="Aidez à la répartition des moyens et des patients." breadcrumb="Votre espace : Jumeau numérique (moyens), alertes" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>

        <div className="grid-2">
          {/* Incidents actifs */}
          <div className="card">
            <div className="card-header"><span className="card-title">🚨 Incidents Actifs</span></div>
            {activeIncidents.length === 0
              ? <div className="text-muted text-sm">Aucun incident actif</div>
              : activeIncidents.map(inc => (
                <div key={inc.id} style={{ background: 'var(--bg-glass)', borderLeft: '3px solid var(--accent-red)', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '0.5rem' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.875rem' }}>🚨 {inc.title}</div>
                  <div className="text-xs text-muted mt-1">📍 {inc.location} · 🩺 {inc.victims_count} victimes</div>
                </div>
              ))}
          </div>

          {/* Disponibilités hôpitaux */}
          <div className="card">
            <div className="card-header"><span className="card-title">🏥 Disponibilités Hôpitaux</span></div>
            {sorted.slice(0, 5).map((h, rank) => {
              const occ = h.occupancy_pct || 0
              const color = occ >= 85 ? 'red' : occ >= 65 ? 'yellow' : 'green'
              return (
                <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontWeight: 800, color: 'var(--text-muted)', width: 20, textAlign: 'center', fontSize: '0.9rem' }}>{rank + 1}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.82rem' }}>{h.name}</div>
                    <div className="text-xs text-muted">📍 {h.city}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, color: occ >= 85 ? 'var(--accent-red)' : 'var(--accent-green)', fontSize: '1rem' }}>{h.available_beds}</div>
                    <div className="text-xs text-muted">lits</div>
                  </div>
                  <span className={`badge ${color}`}>{occ}%</span>
                </div>
              )
            })}
          </div>
        </div>
      </PageLayout>
    )
  }

  return null
}
