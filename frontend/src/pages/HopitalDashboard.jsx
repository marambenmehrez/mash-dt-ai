import React, { useState, useEffect, useCallback } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// ── Layout principal sans sidebar ────────────────────────────────────────────
function PageLayout({ title, subtitle, breadcrumb, onLogout, children }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Top bar */}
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
      border: `1px solid ${highlight ? 'rgba(234,179,8,0.35)' : 'var(--border)'}`,
      borderLeft: highlight ? '3px solid var(--accent-yellow)' : '1px solid var(--border)',
      borderRadius: '10px',
      padding: '1rem 1.25rem',
      display: 'flex', alignItems: 'center', gap: '1rem',
      cursor: 'pointer',
      transition: 'all 0.2s',
      marginBottom: '0.6rem',
    }}
    onMouseOver={e => e.currentTarget.style.background = 'var(--bg-glass-hover)'}
    onMouseOut={e => e.currentTarget.style.background = 'var(--bg-card)'}
    >
      <div style={{
        width: 38, height: 38, borderRadius: 9,
        background: highlight ? 'rgba(234,179,8,0.1)' : 'rgba(59,130,246,0.1)',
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
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '1.25rem',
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

// ── PAGE PRINCIPALE ─────────────────────────────────────────────────────────
export default function HopitalDashboard({ user, onLogout }) {
  const [page, setPage] = useState('home')
  const [hospital, setHospital] = useState(null)
  const [hospitals, setHospitals] = useState([])
  const [victims, setVictims] = useState([])
  const [alerts, setAlerts] = useState([])
  const [form, setForm] = useState({})
  const [saved, setSaved] = useState(false)

  const load = useCallback(() => {
    fetch(`${API}/api/hospitals`).then(r => r.json()).then(d => {
      setHospitals(d)
      if (d.length > 0) { setHospital(d[0]); setForm(d[0]) }
    })
    fetch(`${API}/api/victims`).then(r => r.json()).then(setVictims)
    fetch(`${API}/api/alerts`).then(r => r.json()).then(setAlerts)
  }, [])

  useEffect(() => { load() }, [load])

  const handleSave = async () => {
    if (!hospital) return
    const payload = {
      available_beds: +form.available_beds,
      icu_available: +form.icu_available,
      operating_rooms_avail: +form.operating_rooms_avail,
      doctors_available: +form.doctors_available,
      nurses_available: +form.nurses_available,
      ventilators_available: +form.ventilators_available,
      blood_stock_units: +form.blood_stock_units,
    }
    await fetch(`${API}/api/hospitals/${hospital.id}/resources`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    load()
  }

  // KPIs dynamiques depuis les données
  const litsDisponibles = hospital?.available_beds ?? 0
  const icuDisponibles = hospital?.icu_available ?? 0
  const totalLitsDisponibles = litsDisponibles + icuDisponibles

  const equipPct = hospital
    ? Math.round(((hospital.ventilators_available || 0) + (hospital.operating_rooms_avail || 0)) /
        Math.max(1, (hospital.ventilators_total || 1) + (hospital.operating_rooms_total || 1)) * 100)
    : 87
  const ressourcesAMobiliser = (hospital?.doctors_available ?? 0) > 5 ? 4
    : (hospital?.doctors_available ?? 0)
  const capaciteEstimee = hospital?.occupancy_pct ?? 92
  const unreadAlerts = alerts.filter(a => !a.is_read).length

  // ─── HOME ────────────────────────────────────────────────────────────────
  if (page === 'home') {
    return (
      <PageLayout
        title="Bienvenue, Hôpital"
        subtitle="Met à jour ses données de capacité en temps réel."
        breadcrumb="Votre espace : Jumeau numérique (son établissement), ressources"
        onLogout={onLogout}
      >
        {/* KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.75rem' }}>
          <KPICard label="Lits disponibles" value={totalLitsDisponibles} sub="Réanimation + soins intensifs" icon="🏨" iconColor="#3b82f6" />
          <KPICard label="Équipement prêt" value={`${equipPct}%`} sub="Moyens de soins disponibles" icon="🛡️" iconColor="#22c55e" />
          <KPICard label="Ressources à mobiliser" value={ressourcesAMobiliser} sub="Personnel et matériels" icon="👥" iconColor="#f97316" />
          <KPICard label="Capacité estimée" value={`${capaciteEstimee}%`} sub="Usage courant du site" icon="📊" iconColor="#a855f7" />
        </div>

        {/* Corps principal */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: '1.5rem' }}>
          {/* Panneau gauche — Ce que vous devez voir / faire */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Ce que vous devez voir / faire</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Hôpital</span>
            </div>
            {[
              'Mettre à jour les données de capacité de votre établissement.',
              'Déclarer l\'état des ressources internes.',
              'Répondre rapidement aux alertes opérationnelles.',
            ].map((task, i) => (
              <div key={i} style={{
                background: 'rgba(59,130,246,0.06)',
                border: '1px solid rgba(59,130,246,0.12)',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                marginBottom: '0.5rem',
                fontSize: '0.875rem',
                color: 'var(--text-secondary)',
              }}>{task}</div>
            ))}
          </div>

          {/* Panneau droit — Navigation */}
          <div>
            <NavCard icon="🏨" title="État de l'établissement" description="Actualiser les capacités et les lits." onClick={() => setPage('etat')} />
            <NavCard icon="👥" title="Ressources internes" description="Déclarer les besoins urgents." onClick={() => setPage('ressources')} highlight />
            <NavCard icon="📡" title="Jumeau numérique" description="Suivre l'état de votre établissement." onClick={() => setPage('jumeau')} highlight />
            <NavCard icon="🔔" title={`Alertes internes${unreadAlerts > 0 ? ` (${unreadAlerts})` : ''}`} description="Recevoir et confirmer les alertes opérationnelles." onClick={() => setPage('alertes')} highlight />
          </div>
        </div>
      </PageLayout>
    )
  }

  // ─── ÉTAT DE L'ÉTABLISSEMENT ─────────────────────────────────────────────
  if (page === 'etat') {
    const occ = hospital?.occupancy_pct || 0
    const occColor = occ >= 85 ? 'var(--accent-red)' : occ >= 65 ? 'var(--accent-orange)' : 'var(--accent-green)'

    return (
      <PageLayout title="État de l'Établissement" subtitle="Vue complète de votre hôpital." breadcrumb="Votre espace : Jumeau numérique (son établissement), ressources" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>
        <div style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select className="form-select" style={{ width: 'auto' }}
            value={hospital?.id || ''}
            onChange={e => { const h = hospitals.find(h => h.id === +e.target.value); setHospital(h); setForm(h) }}>
            {hospitals.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </div>
        {hospital && (
          <div className="card mb-2" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(6,182,212,0.04))', borderColor: 'rgba(59,130,246,0.2)' }}>
            <div className="flex justify-between items-center">
              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>{hospital.name}</h2>
                <div className="text-sm text-muted mt-1">📍 {hospital.city} · Niveau : <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>{hospital.level}</span></div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '2.5rem', fontWeight: 900, color: occColor }}>{occ}%</div>
                <div className="text-xs text-muted">Occupation globale</div>
              </div>
            </div>
            <div className="progress-bar-container mt-1">
              <div className={`progress-bar ${occ >= 85 ? 'red' : occ >= 65 ? 'yellow' : 'green'}`} style={{ width: `${Math.min(100, occ)}%` }} />
            </div>
          </div>
        )}
        <div className="grid-auto">
          {[
            { label: '🛏️ Lits disponibles',    v: hospital?.available_beds,       total: hospital?.total_beds },
            { label: '💉 Réanimation (REA)',    v: hospital?.icu_available,         total: hospital?.icu_total },
            { label: '🔪 Blocs opératoires',   v: hospital?.operating_rooms_avail, total: hospital?.operating_rooms_total },
            { label: '👨‍⚕️ Médecins',          v: hospital?.doctors_available,     total: null },
            { label: '👩‍⚕️ Infirmiers',        v: hospital?.nurses_available,      total: null },
            { label: '🫁 Respirateurs',         v: hospital?.ventilators_available, total: hospital?.ventilators_total },
            { label: '🩸 Stock Sang (unités)', v: hospital?.blood_stock_units,     total: null },
          ].map(item => (
            <div key={item.label} className="stat-card" style={{ borderTop: `3px solid ${(item.v||0) <= 2 ? 'var(--accent-red)' : 'var(--accent-blue)'}` }}>
              {(item.v||0) <= 2 && <span className="badge red pulse" style={{ marginBottom: '0.5rem', display: 'inline-flex' }}>⚠️ Critique</span>}
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: (item.v||0) <= 2 ? 'var(--accent-red)' : 'var(--accent-blue)' }}>
                {item.v ?? '-'}{item.total ? `/${item.total}` : ''}
              </div>
              <div className="stat-label">{item.label}</div>
            </div>
          ))}
        </div>
      </PageLayout>
    )
  }

  // ─── RESSOURCES INTERNES ─────────────────────────────────────────────────
  if (page === 'ressources') {
    const FIELDS = [
      { key: 'available_beds', label: '🛏️ Lits Disponibles' },
      { key: 'icu_available', label: '💉 Places Réanimation' },
      { key: 'operating_rooms_avail', label: '🔪 Blocs Opératoires' },
      { key: 'doctors_available', label: '👨‍⚕️ Médecins Disponibles' },
      { key: 'nurses_available', label: '👩‍⚕️ Infirmiers Disponibles' },
      { key: 'ventilators_available', label: '🫁 Respirateurs Disponibles' },
      { key: 'blood_stock_units', label: '🩸 Stock Sang (unités)' },
    ]
    return (
      <PageLayout title="Ressources Internes" subtitle="Déclarez les besoins urgents et mettez à jour les ressources." breadcrumb="Votre espace : Jumeau numérique (son établissement), ressources" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>
        {saved && <div className="alert-banner info mb-2">✅ Ressources mises à jour avec succès !</div>}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <select className="form-select" style={{ width: 'auto' }}
            value={hospital?.id || ''}
            onChange={e => { const h = hospitals.find(h => h.id === +e.target.value); setHospital(h); setForm(h) }}>
            {hospitals.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">📊 Mettre à jour les ressources — {hospital?.name}</span></div>
          <div className="grid-2">
            {FIELDS.map(f => (
              <div key={f.key} className="form-group">
                <label className="form-label">{f.label}</label>
                <input className="form-input" type="number" min="0"
                  value={form[f.key] ?? 0}
                  onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} />
              </div>
            ))}
          </div>
          <button className="btn btn-primary" onClick={handleSave}>💾 Enregistrer les Modifications</button>
        </div>
      </PageLayout>
    )
  }

  // ─── JUMEAU NUMÉRIQUE ─────────────────────────────────────────────────────
  if (page === 'jumeau') {
    return (
      <PageLayout title="Jumeau Numérique" subtitle="Suivez l'état en temps réel de votre établissement dans le réseau." breadcrumb="Votre espace : Jumeau numérique (son établissement), ressources" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>
        <div className="card overflow-auto">
          <div className="card-header"><span className="card-title">📈 Comparaison du Réseau Hospitalier</span></div>
          <table className="data-table">
            <thead><tr><th>Hôpital</th><th>Ville</th><th>Lits Dispo.</th><th>Occupation</th><th>REA</th><th>Blocs</th><th>Statut</th></tr></thead>
            <tbody>
              {hospitals.map(h => {
                const occ = h.occupancy_pct || 0
                const color = occ >= 85 ? 'red' : occ >= 65 ? 'yellow' : 'green'
                return (
                  <tr key={h.id}>
                    <td style={{ color: 'var(--text-primary)', fontWeight: h.id === hospital?.id ? 700 : 400 }}>
                      {h.id === hospital?.id ? '⭐ ' : ''}{h.name}
                    </td>
                    <td>{h.city}</td>
                    <td style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>{h.available_beds}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar-container" style={{ flex: 1, minWidth: 60 }}>
                          <div className={`progress-bar ${color}`} style={{ width: `${Math.min(100, occ)}%` }} />
                        </div>
                        <span className="text-xs font-bold">{occ}%</span>
                      </div>
                    </td>
                    <td style={{ color: (h.icu_available || 0) <= 2 ? 'var(--accent-red)' : 'var(--text-secondary)' }}>{h.icu_available}</td>
                    <td>{h.operating_rooms_avail}</td>
                    <td><span className={`badge ${color}`}>{occ >= 85 ? '🔴 Saturé' : occ >= 65 ? '🟡 Tension' : '🟢 OK'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </PageLayout>
    )
  }

  // ─── ALERTES INTERNES ────────────────────────────────────────────────────
  if (page === 'alertes') {
    const TRIAGE_COLORS = { red: '#ef4444', yellow: '#eab308', green: '#22c55e', black: '#6b7280' }
    const TRIAGE_LABELS = { red: '🔴 Critique', yellow: '🟡 Urgent', green: '🟢 Léger', black: '⚫ Décédé' }
    const counts = victims.reduce((a, v) => { a[v.triage_level] = (a[v.triage_level] || 0) + 1; return a }, {})

    const markRead = async (id) => {
      await fetch(`${API}/api/alerts/${id}/read`, { method: 'PUT' })
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, is_read: true } : a))
    }

    return (
      <PageLayout title="Alertes Internes" subtitle="Recevez et confirmez les alertes opérationnelles." breadcrumb="Votre espace : Jumeau numérique (son établissement), ressources" onLogout={onLogout}>
        <button className="btn btn-ghost mb-2" onClick={() => setPage('home')}>← Retour</button>

        <div className="stats-grid mb-2">
          {['red', 'yellow', 'green', 'black'].map(t => (
            <div key={t} className="stat-card" style={{ borderTop: `3px solid ${TRIAGE_COLORS[t]}` }}>
              <div className="stat-value" style={{ color: TRIAGE_COLORS[t] }}>{counts[t] || 0}</div>
              <div className="stat-label">{TRIAGE_LABELS[t]}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">🔔 Alertes Actives</span>
            <span className="badge red">{alerts.filter(a => !a.is_read).length} non lues</span>
          </div>
          {alerts.length === 0
            ? <div className="text-muted text-sm">Aucune alerte</div>
            : alerts.map(a => (
              <div key={a.id} className={`alert-banner ${a.is_read ? '' : a.severity}`}
                style={{ opacity: a.is_read ? 0.5 : 1, marginBottom: '0.5rem' }}>
                <span>{a.severity === 'critical' ? '🔴' : a.severity === 'warning' ? '🟠' : 'ℹ️'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{a.message}</div>
                  {a.hospital_name && <div className="text-xs text-muted">🏥 {a.hospital_name}</div>}
                  {a.created_at && <div className="text-xs text-muted">{new Date(a.created_at).toLocaleString('fr-FR')}</div>}
                </div>
                {!a.is_read && (
                  <button className="btn btn-ghost btn-sm" onClick={() => markRead(a.id)}>✓ Confirmer</button>
                )}
              </div>
            ))}
        </div>
      </PageLayout>
    )
  }

  return null
}
