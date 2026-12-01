import React, { useState, useEffect, useCallback } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function CriseSidebar({ active, setActive, user, onLogout }) {
  const items = [
    { key: 'command',  icon: '🎯', label: 'Centre de Commandement' },
    { key: 'incidents',icon: '🚨', label: 'Incidents Actifs' },
    { key: 'carte',    icon: '🗺️', label: 'Carte Tactique' },
    { key: 'predict',  icon: '🤖', label: 'Aide à la Décision IA' },
  ]
  return (
    <aside className="sidebar" style={{ borderRight: '1px solid rgba(239,68,68,0.2)' }}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon" style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>🎯</div>
        <div><h2 style={{ color: '#fca5a5' }}>Cellule Crise</h2><span>MASH-DT AI</span></div>
      </div>
      <nav className="sidebar-nav">
        {items.map(it => (
          <button key={it.key} className={`nav-item${active === it.key ? ' active' : ''}`}
            style={active === it.key ? { borderColor: 'rgba(239,68,68,0.4)', color: '#ef4444', background: 'rgba(239,68,68,0.1)' } : {}}
            onClick={() => setActive(it.key)}><span>{it.icon}</span> {it.label}</button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>🎯 {user.full_name || user.username}</div>
        <button className="btn btn-ghost btn-sm w-full" onClick={onLogout}>🚪 Déconnexion</button>
      </div>
    </aside>
  )
}

function CommandCenter() {
  const [stats, setStats] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [recs, setRecs] = useState(null)

  const load = useCallback(() => {
    fetch(`${API}/api/dashboard/stats`).then(r => r.json()).then(setStats)
    fetch(`${API}/api/alerts`).then(r => r.json()).then(d => setAlerts(d.filter(a => !a.is_read).slice(0, 5)))
    fetch(`${API}/api/ai/recommend`).then(r => r.json()).then(setRecs)
  }, [])
  useEffect(() => { load(); const iv = setInterval(load, 20000); return () => clearInterval(iv) }, [load])

  if (!stats) return <div style={{ textAlign: 'center', padding: '2rem' }}><span className="spinner" /></div>

  const occ_avg = stats.hospitals_saturation?.length
    ? Math.round(stats.hospitals_saturation.reduce((s, h) => s + (h.occupancy_pct || 0), 0) / stats.hospitals_saturation.length) : 0

  return (
    <div>
      {occ_avg >= 75 && (
        <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 10, padding: '0.75rem 1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '1.3rem' }}>🔴</span>
          <span style={{ color: '#fca5a5', fontWeight: 600 }}>ALERTE — Saturation hospitalière à {occ_avg}% — Activation Plan MASH recommandée</span>
          <span className="badge red pulse" style={{ marginLeft: 'auto' }}>URGENT</span>
        </div>
      )}
      <h1 className="section-title">🎯 Centre de Commandement</h1>
      <div className="stats-grid mb-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
        <div className="stat-card red"><div className="stat-icon">🚨</div><div className="stat-value">{stats.active_incidents}</div><div className="stat-label">Incidents Actifs</div></div>
        <div className="stat-card orange"><div className="stat-icon">🩺</div><div className="stat-value">{stats.total_victims}</div><div className="stat-label">Victimes Totales</div></div>
        <div className={`stat-card ${occ_avg >= 80 ? 'red' : occ_avg >= 60 ? 'orange' : 'green'}`}><div className="stat-icon">🏥</div><div className="stat-value">{occ_avg}%</div><div className="stat-label">Saturation Moy.</div></div>
        <div className="stat-card blue"><div className="stat-icon">🚑</div><div className="stat-value">{stats.vehicles?.dispatched || 0}</div><div className="stat-label">Véhicules Mission</div></div>
        <div className="stat-card purple"><div className="stat-icon">🔔</div><div className="stat-value">{stats.unread_alerts}</div><div className="stat-label">Alertes</div></div>
      </div>
      <div className="grid-2 mb-2">
        <div className="card">
          <div className="card-header"><span className="card-title">Bilan Victimes — Triage</span></div>
          {[
            { color: '#ef4444', label: '🔴 Urgence Absolue', val: stats.victims_by_triage?.red || 0 },
            { color: '#eab308', label: '🟡 Urgence Relative', val: stats.victims_by_triage?.yellow || 0 },
            { color: '#22c55e', label: '🟢 Blessé Léger', val: stats.victims_by_triage?.green || 0 },
            { color: '#6b7280', label: '⚫ Décédé', val: stats.victims_by_triage?.black || 0 },
          ].map(t => {
            const pct = Math.round((t.val / Math.max(1, stats.total_victims)) * 100)
            return (
              <div key={t.label} style={{ marginBottom: '0.75rem' }}>
                <div className="flex justify-between mb-1"><span className="text-sm">{t.label}</span><span className="font-bold text-sm" style={{ color: t.color }}>{t.val} ({pct}%)</span></div>
                <div className="progress-bar-container"><div className="progress-bar" style={{ width: `${pct}%`, background: t.color }} /></div>
              </div>
            )
          })}
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">🔔 Alertes Prioritaires</span></div>
          {alerts.length === 0 ? <div className="text-muted text-sm">Aucune alerte urgente</div>
            : alerts.map(a => (
              <div key={a.id} className={`alert-banner ${a.severity}`} style={{ marginBottom: '0.4rem' }}>
                <span>{a.severity === 'critical' ? '🔴' : '🟠'}</span>
                <div><div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{a.message}</div>{a.hospital_name && <div className="text-xs text-muted">🏥 {a.hospital_name}</div>}</div>
              </div>
            ))}
        </div>
      </div>
      {recs && recs.recommendations?.length > 0 && (
        <div className="card">
          <div className="card-header"><span className="card-title">🤖 Recommandations IA</span></div>
          {recs.recommendations.map((r, i) => (
            <div key={i} style={{ background: 'var(--bg-glass)', borderRadius: 8, padding: '0.65rem 1rem', marginBottom: '0.5rem', borderLeft: `3px solid ${r.type === 'critical' ? 'var(--accent-red)' : 'var(--accent-orange)'}` }}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{r.message}</div>
              <div className="text-xs text-muted">💡 {r.action}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function CriseIncidents({ user }) {
  const [incidents, setIncidents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', type: 'accident_route', severity: 'high', location: '', description: '', victims_count: 0 })

  const load = useCallback(() => { fetch(`${API}/api/incidents`).then(r => r.json()).then(setIncidents) }, [])
  useEffect(() => { load() }, [load])

  const handleCreate = async (e) => {
    e.preventDefault()
    const res = await fetch(`${API}/api/incidents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, declared_by: user.id }) })
    if (res.ok) { setShowForm(false); load() }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h1 className="section-title mb-1">🚨 Incidents Actifs</h1>
        <button className="btn btn-danger" onClick={() => setShowForm(!showForm)}>{showForm ? '✕ Annuler' : '🚨 Déclarer Incident'}</button>
      </div>
      {showForm && (
        <div className="card mb-2" style={{ borderColor: 'rgba(239,68,68,0.2)' }}>
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Titre *</label><input className="form-input" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Type</label>
                <select className="form-select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  <option value="accident_route">Accident de route</option><option value="seisme">Séisme</option><option value="attentat">Attentat</option><option value="incendie">Incendie</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Gravité</label>
                <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                  <option value="medium">Moyen</option><option value="high">Élevé</option><option value="critical">Critique</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Localisation *</label><input className="form-input" required value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Victimes estimées</label><input className="form-input" type="number" min="0" value={form.victims_count} onChange={e => setForm(f => ({ ...f, victims_count: +e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            </div>
            <button type="submit" className="btn btn-danger">🚨 Déclarer</button>
          </form>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {incidents.filter(i => i.status === 'active').map(inc => (
          <div key={inc.id} className="card" style={{ borderLeft: `3px solid ${inc.severity === 'critical' ? 'var(--accent-red)' : inc.severity === 'high' ? 'var(--accent-orange)' : 'var(--accent-yellow)'}` }}>
            <div className="flex justify-between items-center mb-1">
              <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>🚨 {inc.title}</span>
              <span className={`badge ${inc.severity === 'critical' ? 'red pulse' : 'orange'}`}>{inc.severity}</span>
            </div>
            <div className="flex gap-2 mb-1" style={{ flexWrap: 'wrap' }}>
              <span className="text-xs text-muted">📍 {inc.location}</span>
              <span className="text-xs text-muted">🩺 {inc.victims_count} victimes</span>
            </div>
          </div>
        ))}
        {incidents.filter(i => i.status === 'active').length === 0 &&
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Aucun incident actif</div>}
      </div>
    </div>
  )
}

function TacticalMap() {
  const [incidents, setIncidents] = useState([])
  const [hospitals, setHospitals] = useState([])
  useEffect(() => {
    fetch(`${API}/api/incidents?status=active`).then(r => r.json()).then(setIncidents)
    fetch(`${API}/api/hospitals`).then(r => r.json()).then(setHospitals)
  }, [])
  return (
    <div>
      <h1 className="section-title">🗺️ Carte Tactique</h1>
      <div className="map-placeholder" style={{ minHeight: 360, marginBottom: '1.5rem', position: 'relative' }}>
        <div className="map-incident-dot" style={{ top: '45%', left: '42%' }} />
        <div style={{ zIndex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🗺️</div>
          <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Carte Géospatiale Tunisie</div>
          <div className="text-xs text-muted">Incidents actifs et ressources hospitalières</div>
        </div>
        <div style={{ position: 'absolute', bottom: '1rem', left: '1rem', display: 'flex', gap: '1rem', zIndex: 2 }}>
          <span className="badge red">🔴 {incidents.length} Incident(s)</span>
          <span className="badge blue">🏥 {hospitals.length} Hôpitaux</span>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header"><span className="card-title">🚨 Incidents</span></div>
          {incidents.map(inc => (
            <div key={inc.id} style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem', background: 'var(--bg-glass)', borderRadius: 8, marginBottom: '0.5rem', borderLeft: '3px solid var(--accent-red)' }}>
              <span style={{ fontSize: '1.2rem' }}>🚨</span>
              <div><div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.85rem' }}>{inc.title}</div><div className="text-xs text-muted">📍 {inc.location} · {inc.victims_count} victimes</div></div>
            </div>
          ))}
          {incidents.length === 0 && <div className="text-muted text-sm">Aucun incident actif</div>}
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">🏥 Hôpitaux Proches</span></div>
          {hospitals.slice(0, 4).map(h => {
            const occ = h.occupancy_pct || 0
            const color = occ >= 85 ? 'red' : occ >= 65 ? 'yellow' : 'green'
            return (
              <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.75rem', background: 'var(--bg-glass)', borderRadius: 8, marginBottom: '0.4rem' }}>
                <div><div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.82rem' }}>{h.name}</div><div className="text-xs text-muted">📍 {h.city} · {h.available_beds} lits</div></div>
                <span className={`badge ${color}`}>{occ}%</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function AIDecision() {
  const [form, setForm] = useState({ victims_count: 50, incident_type: 'seisme', severity: 'critical' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const handlePredict = async (e) => {
    e.preventDefault(); setLoading(true)
    const res = await fetch(`${API}/api/ai/predict`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    setResult(await res.json()); setLoading(false)
  }
  return (
    <div>
      <h1 className="section-title">🤖 Aide à la Décision IA</h1>
      <div className="grid-2">
        <div className="card">
          <div className="card-header"><span className="card-title">Simuler un Scénario</span></div>
          <form onSubmit={handlePredict}>
            <div className="form-group"><label className="form-label">Nombre de victimes</label><input className="form-input" type="number" min="1" value={form.victims_count} onChange={e => setForm(f => ({ ...f, victims_count: +e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Type</label>
              <select className="form-select" value={form.incident_type} onChange={e => setForm(f => ({ ...f, incident_type: e.target.value }))}>
                <option value="accident_route">Accident de route</option><option value="seisme">Séisme</option><option value="attentat">Attentat</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">Gravité</label>
              <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                <option value="medium">Moyen</option><option value="high">Élevé</option><option value="critical">Critique</option>
              </select>
            </div>
            <button type="submit" className="btn w-full" style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff' }} disabled={loading}>
              {loading ? <><span className="spinner" /> Analyse IA...</> : '🤖 Analyser'}
            </button>
          </form>
        </div>
        {result && (
          <div className="card">
            <div className="card-header"><span className="card-title">Résultats</span><span className={`badge ${result.saturation_risk_pct >= 80 ? 'red pulse' : 'orange'}`}>Risque {result.saturation_risk_pct}%</span></div>
            <div className="grid-2 mb-2" style={{ gap: '0.5rem' }}>
              {[['🔴', result.triage_prediction?.red,'#ef4444'],['🟡',result.triage_prediction?.yellow,'#eab308'],['🟢',result.triage_prediction?.green,'#22c55e'],['⚫',result.triage_prediction?.black,'#6b7280']].map(([icon,v,c]) => (
                <div key={icon} style={{ background: 'var(--bg-glass)', borderRadius: 8, padding: '0.5rem', textAlign: 'center' }}>
                  <div>{icon}</div><div style={{ fontWeight: 800, fontSize: '1.3rem', color: c }}>{v}</div>
                </div>
              ))}
            </div>
            {result.recommendations?.map((r, i) => (
              <div key={i} style={{ background: 'var(--bg-glass)', borderLeft: `3px solid var(--accent-${i===0?'red':'orange'})`, borderRadius: 8, padding: '0.6rem 0.75rem', marginBottom: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{r}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function CriseDashboard({ user, onLogout }) {
  const [active, setActive] = useState('command')
  const PAGE_MAP = { command: <CommandCenter />, incidents: <CriseIncidents user={user} />, carte: <TacticalMap />, predict: <AIDecision /> }
  const TITLES = { command: 'Centre de Commandement', incidents: 'Incidents Actifs', carte: 'Carte Tactique', predict: 'Aide à la Décision IA' }
  return (
    <div className="app-layout">
      <CriseSidebar active={active} setActive={setActive} user={user} onLogout={onLogout} />
      <div className="main-content">
        <div className="top-bar" style={{ borderBottom: '1px solid rgba(239,68,68,0.2)' }}>
          <div>
            <div className="top-bar-title" style={{ color: '#fca5a5' }}>🎯 MASH-DT AI — {TITLES[active]}</div>
            <div className="top-bar-subtitle">Cellule de Crise Nationale</div>
          </div>
          <div className="flex items-center gap-1">
            <span className="badge red pulse">● PLAN MASH ACTIF</span>
            <span className="text-xs text-muted">{new Date().toLocaleString('fr-FR')}</span>
          </div>
        </div>
        <div className="page-content">{PAGE_MAP[active]}</div>
      </div>
    </div>
  )
}
