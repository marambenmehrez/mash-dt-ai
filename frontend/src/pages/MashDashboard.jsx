/**
 * MASH-DT AI — Dashboard principal
 * Deux objectifs :
 *   1. DESCRIPTIF  → Indicateurs de saturation hospitalière
 *   2. PRÉDICTIF   → Estimation du nombre de victimes attendues
 */
import React, { useState, useEffect } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// ─── Utilitaires ─────────────────────────────────────────────────────────────
function Badge({ value, thresholds, labels, colors }) {
  // thresholds: [low, mid] — colors: ['green','yellow','red']
  const idx = value >= thresholds[1] ? 2 : value >= thresholds[0] ? 1 : 0
  const palette = {
    green:  { bg: 'rgba(34,197,94,0.15)',  border: '#22c55e', text: '#22c55e' },
    yellow: { bg: 'rgba(234,179,8,0.15)',  border: '#eab308', text: '#eab308' },
    orange: { bg: 'rgba(249,115,22,0.15)', border: '#f97316', text: '#f97316' },
    red:    { bg: 'rgba(239,68,68,0.15)',  border: '#ef4444', text: '#ef4444' },
    blue:   { bg: 'rgba(59,130,246,0.15)', border: '#3b82f6', text: '#3b82f6' },
  }
  const c = palette[colors[idx]] || palette.green
  return (
    <span style={{
      background: c.bg, border: `1px solid ${c.border}`, color: c.text,
      borderRadius: 6, padding: '2px 10px', fontSize: '0.78rem', fontWeight: 700
    }}>
      {labels[idx]}
    </span>
  )
}

function KPI({ label, value, unit, icon, color }) {
  const palette = {
    blue:   '#3b82f6', green: '#22c55e', red: '#ef4444',
    orange: '#f97316', purple: '#a855f7', cyan: '#06b6d4',
  }
  const c = palette[color] || palette.blue
  return (
    <div style={{
      background: 'var(--bg-card,#1e2433)', border: '1px solid var(--border,#2a3347)',
      borderTop: `3px solid ${c}`, borderRadius: 12, padding: '1.25rem',
      display: 'flex', flexDirection: 'column', gap: '0.4rem'
    }}>
      <div style={{ fontSize: '1.4rem' }}>{icon}</div>
      <div style={{ fontSize: '1.8rem', fontWeight: 800, color: c, lineHeight: 1 }}>
        {value ?? '—'}{unit && <span style={{ fontSize: '0.9rem', marginLeft: 3 }}>{unit}</span>}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted,#8b9ab4)' }}>{label}</div>
    </div>
  )
}

function ProgressBar({ value, max = 100, color }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  const c = pct >= 85 ? '#ef4444' : pct >= 65 ? '#eab308' : '#22c55e'
  return (
    <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: 4, height: 8, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color || c, borderRadius: 4, transition: 'width 0.5s' }} />
    </div>
  )
}

function Card({ title, icon, children, style }) {
  return (
    <div style={{
      background: 'var(--bg-card,#1e2433)', border: '1px solid var(--border,#2a3347)',
      borderRadius: 12, padding: '1.25rem', ...style
    }}>
      {title && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          {icon && <span style={{ fontSize: '1.1rem' }}>{icon}</span>}
          <span style={{ fontWeight: 700, color: 'var(--text-primary,#e2e8f0)', fontSize: '0.95rem' }}>{title}</span>
        </div>
      )}
      {children}
    </div>
  )
}

// ─── Objectif 1 : SATURATION ─────────────────────────────────────────────────
function SaturationSection() {
  const [data, setData]       = useState(null)
  const [dashboard, setDash]  = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/saturation`).then(r => r.json()),
      fetch(`${API}/api/saturation/dashboard`).then(r => r.json()),
      fetch(`${API}/api/saturation/history?limit=20`).then(r => r.json()),
    ])
      .then(([sat, dash, hist]) => {
        setData(sat)
        setDash(dash)
        setHistory(hist)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '3rem', color: '#8b9ab4' }}>
      ⏳ Chargement des indicateurs de saturation…
    </div>
  )
  if (error) return (
    <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', borderRadius: 10, padding: '1rem', color: '#ef4444' }}>
      ❌ Erreur : {error}
    </div>
  )

  const occ = data?.Bed_Occupancy_Rate ? Math.round(data.Bed_Occupancy_Rate * 100) : Math.round(data?.Bed_Occupancy_Rate_pct || 0)
  const occDisplay = data?.Bed_Occupancy_Rate <= 1
    ? Math.round(data.Bed_Occupancy_Rate * 100)
    : Math.round(data?.Bed_Occupancy_Rate || 0)

  const kpis = dashboard?.kpis || {}
  const avgOcc = kpis.avg_occupancy_rate <= 1
    ? Math.round((kpis.avg_occupancy_rate || 0) * 100)
    : Math.round(kpis.avg_occupancy_rate || 0)

  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ width: 36, height: 36, borderRadius: 9, background: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🏥</div>
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#e2e8f0', margin: 0 }}>Objectif 1 — Indicateurs de Saturation</h2>
          <p style={{ fontSize: '0.78rem', color: '#8b9ab4', margin: 0 }}>Capacité totale vs occupation · Hôpital de Sousse · {data?.Hospital_Name}</p>
        </div>
      </div>

      {/* KPIs principaux */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.9rem', marginBottom: '1.25rem' }}>
        <KPI label="Lits Totaux"       value={data?.Total_Beds}       icon="🛏️"  color="blue"   />
        <KPI label="Lits Occupés"      value={data?.Occupied_Beds}    icon="🔴"  color="red"    />
        <KPI label="Lits Disponibles"  value={data?.Available_Beds}   icon="🟢"  color="green"  />
        <KPI label="Médecins Dispo"    value={data?.Doctors_Available} icon="👨‍⚕️" color="cyan"  />
        <KPI label="Patients Urgences" value={data?.ER_Waiting_Patients} icon="🚨" color="orange" />
        <KPI label="Score Pression"    value={data?.Resource_Pressure_Score?.toFixed(3)} icon="📊" color="purple" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        {/* Taux d'occupation principal */}
        <Card icon="📈" title="Taux d'Occupation Actuel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '3rem', fontWeight: 900, color: occDisplay >= 85 ? '#ef4444' : occDisplay >= 65 ? '#eab308' : '#22c55e' }}>
              {occDisplay}%
            </span>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.8rem', color: '#8b9ab4' }}>Niveau</div>
              <div style={{ fontWeight: 700, color: '#e2e8f0' }}>{data?.Bed_Saturation_Level}</div>
              <div style={{ fontSize: '0.78rem', marginTop: 4 }}>
                <Badge
                  value={occDisplay}
                  thresholds={[65, 85]}
                  labels={['Normal', 'Tension', 'Critique']}
                  colors={['green', 'yellow', 'red']}
                />
              </div>
            </div>
          </div>
          <ProgressBar value={occDisplay} max={100} />
          <div style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: '#8b9ab4', display: 'flex', gap: '1rem' }}>
            <span>📅 {data?.Record_Date}</span>
            <span>🕐 {data?.Hour}h00</span>
            <span>🌡️ {data?.Temperature_C}°C</span>
          </div>
        </Card>

        {/* Blocs opératoires & ventilateurs */}
        <Card icon="🔬" title="Ressources Critiques">
          {[
            { label: '🔪 Blocs Opératoires', occ: data?.Operating_Rooms_Occupied, total: data?.Operating_Rooms_Total },
            { label: '🫁 Ventilateurs',      occ: data?.Ventilators_Occupied,     total: data?.Ventilators_Total },
            { label: '🚑 Ambulances',        occ: null,                           total: data?.Ambulances_Available, suffix: ' dispo' },
          ].map(item => {
            const pct = item.total > 0 ? Math.round((item.occ / item.total) * 100) : null
            return (
              <div key={item.label} style={{ marginBottom: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                  <span style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>{item.label}</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#e2e8f0' }}>
                    {item.occ != null ? `${item.occ}/${item.total}` : `${item.total}${item.suffix || ''}`}
                    {pct != null && <span style={{ color: '#8b9ab4', marginLeft: 4 }}>({pct}%)</span>}
                  </span>
                </div>
                {pct != null && <ProgressBar value={pct} />}
              </div>
            )
          })}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
            <div style={{ fontSize: '0.78rem', color: '#8b9ab4' }}>Personnel</div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.3rem' }}>
              <span style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>👨‍⚕️ {data?.Doctors_Available} médecins</span>
              <span style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>👩‍⚕️ {data?.Nurses_Available} infirmiers</span>
            </div>
            <div style={{ marginTop: '0.3rem' }}>
              <Badge
                value={data?.Staff_Shortage === 'Yes' ? 1 : 0}
                thresholds={[0.5, 1]}
                labels={['Personnel OK', 'Pénurie', 'Pénurie']}
                colors={['green', 'red', 'red']}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Distribution niveaux saturation */}
      <Card icon="📊" title="Distribution des Niveaux de Saturation (données historiques)">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.75rem' }}>
          {(dashboard?.distribution || []).map(d => {
            const colors = { Low: '#22c55e', Moderate: '#eab308', High: '#f97316', Critical: '#ef4444' }
            const c = colors[d.Bed_Saturation_Level] || '#8b9ab4'
            const total = (dashboard?.distribution || []).reduce((s, x) => s + x.count, 0)
            const pct = Math.round((d.count / total) * 100)
            return (
              <div key={d.Bed_Saturation_Level} style={{ textAlign: 'center', background: `${c}10`, border: `1px solid ${c}40`, borderRadius: 10, padding: '0.75rem' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: c }}>{pct}%</div>
                <div style={{ fontSize: '0.75rem', color: '#8b9ab4', marginTop: 2 }}>{d.Bed_Saturation_Level}</div>
                <div style={{ fontSize: '0.7rem', color: '#8b9ab4' }}>{d.count} enreg.</div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Heures de pointe */}
      {dashboard?.peak_hours?.length > 0 && (
        <Card icon="⏰" title="Top 5 — Heures de Pointe" style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {dashboard.peak_hours.map((h, i) => (
              <div key={h.Hour} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ width: 20, fontWeight: 800, color: '#8b9ab4', fontSize: '0.82rem' }}>#{i+1}</span>
                <span style={{ width: 50, fontWeight: 700, color: '#e2e8f0', fontSize: '0.88rem' }}>{h.Hour}h00</span>
                <div style={{ flex: 1 }}>
                  <ProgressBar value={h.avg_rate <= 1 ? Math.round(h.avg_rate * 100) : h.avg_rate} />
                </div>
                <span style={{ fontSize: '0.82rem', color: '#8b9ab4', width: 45, textAlign: 'right' }}>
                  {h.avg_rate <= 1 ? Math.round(h.avg_rate * 100) : Math.round(h.avg_rate)}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Évolution historique récente */}
      {history.length > 0 && (
        <Card icon="📉" title="Évolution Récente — Taux d'Occupation" style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 80 }}>
            {history.slice(-20).map((h, i) => {
              const val = h.Bed_Occupancy_Rate <= 1
                ? Math.round(h.Bed_Occupancy_Rate * 100)
                : Math.round(h.Bed_Occupancy_Rate)
              const c = val >= 85 ? '#ef4444' : val >= 65 ? '#eab308' : '#22c55e'
              return (
                <div
                  key={i}
                  title={`${h.Record_Date} ${h.Hour}h → ${val}%`}
                  style={{
                    flex: 1, background: c, borderRadius: '3px 3px 0 0',
                    height: `${val}%`, minHeight: 2, opacity: 0.8,
                    transition: 'height 0.3s', cursor: 'default'
                  }}
                />
              )
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#8b9ab4', marginTop: '0.3rem' }}>
            <span>{history[0]?.Record_Date}</span>
            <span>→</span>
            <span>{history[history.length - 1]?.Record_Date}</span>
          </div>
        </Card>
      )}
    </section>
  )
}

// ─── Objectif 2 : PRÉDICTION VICTIMES ────────────────────────────────────────
function PredictionSection() {
  const [features, setFeatures] = useState(null)
  const [form, setForm] = useState({
    Year: new Date().getFullYear(),
    Month: new Date().getMonth() + 1,
    Day: new Date().getDate(),
    Season: 'Summer',
    Disaster_Group: 'Natural',
    Disaster_Subgroup: 'Meteorological',
    Disaster_Type: 'Flood',
    Disaster_Subtype: 'Flash flood',
    Event_Type_Code: 3,
    Temperature_C: 32,
    Humidity_Pct: 70,
    Rainfall_mm: 80,
    Wind_Speed_kmh: 30,
    Disaster_Severity_Score: 0.60,
  })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState(null)
  const [stats, setStats]   = useState(null)

  useEffect(() => {
    fetch(`${API}/api/predict/features`).then(r => r.json()).then(setFeatures)
    fetch(`${API}/api/disasters/stats`).then(r => r.json()).then(setStats)
  }, [])

  const predict = async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const r = await fetch(`${API}/api/predict/victims`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, Event_Type_Code: +form.Event_Type_Code }),
      })
      const data = await r.json()
      if (!r.ok) { setError(data.error || 'Erreur'); return }
      setResult(data)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const cats = features?.model_victims?.categorical_values || {}

  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ width: 36, height: 36, borderRadius: 9, background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🤖</div>
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#e2e8f0', margin: 0 }}>Objectif 2 — Prédiction des Victimes Attendues</h2>
          <p style={{ fontSize: '0.78rem', color: '#8b9ab4', margin: 0 }}>Type d'événement · Données historiques similaires · Météo</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* Formulaire */}
        <Card icon="📋" title="Paramètres de l'Événement">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>

            {/* Temporel */}
            {[
              { key: 'Year', label: 'Année', type: 'number', min: 1900, max: 2100 },
              { key: 'Month', label: 'Mois', type: 'number', min: 1, max: 12 },
              { key: 'Day', label: 'Jour', type: 'number', min: 1, max: 31 },
            ].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: '0.75rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>{f.label}</label>
                <input
                  type={f.type} min={f.min} max={f.max}
                  value={form[f.key]}
                  onChange={e => setForm(p => ({ ...p, [f.key]: +e.target.value }))}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}
                />
              </div>
            ))}

            {/* Saison */}
            <div>
              <label style={{ fontSize: '0.75rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>Saison</label>
              <select
                value={form.Season}
                onChange={e => setForm(p => ({ ...p, Season: e.target.value }))}
                style={{ width: '100%', background: '#1e2433', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}
              >
                {(cats.Season || ['Spring','Summer','Autumn','Winter']).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Type catastrophe */}
            <div style={{ gridColumn: '1/-1' }}>
              <label style={{ fontSize: '0.75rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>Type de Catastrophe</label>
              <select
                value={form.Disaster_Type}
                onChange={e => setForm(p => ({ ...p, Disaster_Type: e.target.value }))}
                style={{ width: '100%', background: '#1e2433', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}
              >
                {(cats.Disaster_Type || ['Flood','Storm','Earthquake','Wildfire']).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            {/* Groupe / Sous-groupe */}
            <div>
              <label style={{ fontSize: '0.75rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>Groupe</label>
              <select value={form.Disaster_Group} onChange={e => setForm(p => ({ ...p, Disaster_Group: e.target.value }))}
                style={{ width: '100%', background: '#1e2433', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}>
                {(cats.Disaster_Group || ['Natural','Technological','Complex']).map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>Sous-groupe</label>
              <select value={form.Disaster_Subgroup} onChange={e => setForm(p => ({ ...p, Disaster_Subgroup: e.target.value }))}
                style={{ width: '100%', background: '#1e2433', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}>
                {(cats.Disaster_Subgroup || ['Meteorological','Hydrological','Geophysical']).map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            {/* Code type événement */}
            <div>
              <label style={{ fontSize: '0.75rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>Code Type Événement</label>
              <select value={form.Event_Type_Code} onChange={e => setForm(p => ({ ...p, Event_Type_Code: +e.target.value }))}
                style={{ width: '100%', background: '#1e2433', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}>
                <option value={1}>1 — Météorologique</option>
                <option value={3}>3 — Hydrologique</option>
                <option value={4}>4 — Géophysique</option>
                <option value={6}>6 — Technologique</option>
                <option value={8}>8 — Biologique</option>
              </select>
            </div>

            {/* Score sévérité */}
            <div>
              <label style={{ fontSize: '0.75rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>Score Sévérité (0–1)</label>
              <input type="number" min="0" max="1" step="0.01"
                value={form.Disaster_Severity_Score}
                onChange={e => setForm(p => ({ ...p, Disaster_Severity_Score: +e.target.value }))}
                style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          {/* Météo */}
          <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ fontSize: '0.78rem', color: '#8b9ab4', marginBottom: '0.5rem', fontWeight: 600 }}>🌤️ Conditions Météo</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              {[
                { key: 'Temperature_C',  label: '🌡️ Température (°C)', step: 0.5 },
                { key: 'Humidity_Pct',   label: '💧 Humidité (%)',      step: 1   },
                { key: 'Rainfall_mm',    label: '🌧️ Pluie (mm)',        step: 1   },
                { key: 'Wind_Speed_kmh', label: '💨 Vent (km/h)',        step: 1   },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ fontSize: '0.73rem', color: '#8b9ab4', display: 'block', marginBottom: 3 }}>{f.label}</label>
                  <input type="number" step={f.step}
                    value={form[f.key]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: +e.target.value }))}
                    style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '0.4rem 0.6rem', color: '#e2e8f0', fontSize: '0.85rem' }}
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={predict}
            disabled={loading}
            style={{
              marginTop: '1rem', width: '100%', padding: '0.7rem',
              background: loading ? 'rgba(59,130,246,0.3)' : 'rgba(59,130,246,0.8)',
              border: 'none', borderRadius: 9, color: '#fff',
              fontSize: '0.9rem', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? '⏳ Calcul en cours…' : '🔮 Prédire les Victimes Attendues'}
          </button>

          {error && (
            <div style={{ marginTop: '0.75rem', background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', borderRadius: 8, padding: '0.65rem', color: '#ef4444', fontSize: '0.82rem' }}>
              ❌ {error}
            </div>
          )}
        </Card>

        {/* Résultat */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {result ? (
            <Card icon="🎯" title="Résultat de la Prédiction">
              {/* Valeur principale */}
              <div style={{ textAlign: 'center', padding: '1.25rem 0', borderBottom: '1px solid rgba(255,255,255,0.07)', marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.82rem', color: '#8b9ab4', marginBottom: '0.4rem' }}>Victimes Attendues (estimation)</div>
                <div style={{ fontSize: '4rem', fontWeight: 900, color: '#ef4444', lineHeight: 1 }}>
                  {result.victims_expected_predicted}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#8b9ab4', marginTop: '0.4rem' }}>
                  Intervalle : [{result.confidence_interval.min} — {result.confidence_interval.max}]
                </div>
              </div>

              {/* Paramètres utilisés */}
              <div style={{ fontSize: '0.8rem', color: '#8b9ab4', marginBottom: '0.5rem', fontWeight: 600 }}>Paramètres utilisés</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                {[
                  ['Type', result.inputs_used?.Disaster_Type],
                  ['Saison', result.inputs_used?.Season],
                  ['Sévérité', result.inputs_used?.Disaster_Severity_Score],
                  ['Température', `${result.inputs_used?.Temperature_C}°C`],
                  ['Pluie', `${result.inputs_used?.Rainfall_mm}mm`],
                  ['Vent', `${result.inputs_used?.Wind_Speed_kmh}km/h`],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.04)', borderRadius: 6, padding: '0.3rem 0.5rem' }}>
                    <span style={{ color: '#8b9ab4', fontSize: '0.75rem' }}>{k}</span>
                    <span style={{ color: '#e2e8f0', fontSize: '0.75rem', fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: '0.72rem', color: '#8b9ab4', marginTop: '0.75rem' }}>
                ⏱️ Généré le {new Date(result.generated_at).toLocaleString('fr-FR')}
              </div>
            </Card>
          ) : (
            <Card icon="💡" title="Comment ça fonctionne">
              <div style={{ fontSize: '0.85rem', color: '#8b9ab4', lineHeight: 1.7 }}>
                <p>Le modèle <strong style={{ color: '#e2e8f0' }}>RandomForest</strong> a été entraîné sur <strong style={{ color: '#e2e8f0' }}>2000 événements historiques</strong> de catastrophes en Tunisie (1900–2026).</p>
                <p style={{ marginTop: '0.75rem' }}>Il prend en compte :</p>
                <ul style={{ paddingLeft: '1.2rem', marginTop: '0.4rem' }}>
                  <li>🗂️ Type, groupe, sous-type d'événement</li>
                  <li>📅 Année, mois, jour, saison</li>
                  <li>🌡️ Température, humidité, pluie, vent</li>
                  <li>⚡ Score de sévérité historique</li>
                </ul>
                <p style={{ marginTop: '0.75rem' }}>Remplissez le formulaire et cliquez <strong style={{ color: '#3b82f6' }}>Prédire</strong>.</p>
              </div>
            </Card>
          )}

          {/* Événements similaires */}
          {result?.context_similar_events?.length > 0 && (
            <Card icon="📚" title="Événements Historiques Similaires">
              {result.context_similar_events.map((e, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', color: '#e2e8f0', fontWeight: 600 }}>{e.Disaster_Type} — {e.Country} {e.Year}</div>
                    <div style={{ fontSize: '0.73rem', color: '#8b9ab4' }}>Sévérité {e.Disaster_Severity_Score?.toFixed(3)} · {e.Season}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#ef4444' }}>{e.Victims_Expected}</div>
                    <div style={{ fontSize: '0.7rem', color: '#8b9ab4' }}>victimes</div>
                  </div>
                </div>
              ))}
            </Card>
          )}

          {/* Stats historiques par type */}
          {stats && (
            <Card icon="📊" title="Moyennes Historiques par Type de Catastrophe">
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                {(stats.by_type || []).map(t => (
                  <div key={t.Disaster_Type} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <span style={{ fontSize: '0.78rem', color: '#e2e8f0', flex: 1 }}>{t.Disaster_Type}</span>
                    <span style={{ fontSize: '0.78rem', color: '#8b9ab4', width: 35, textAlign: 'right' }}>{t.nb_events}</span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ef4444', width: 55, textAlign: 'right' }}>{t.avg_victims} vic.</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </section>
  )
}

// ─── PAGE PRINCIPALE ─────────────────────────────────────────────────────────
export default function MashDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('saturation')

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary,#0f1521)', color: 'var(--text-primary,#e2e8f0)' }}>
      {/* Header */}
      <div style={{
        background: 'var(--bg-secondary,#1a2235)', borderBottom: '1px solid rgba(255,255,255,0.08)',
        padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        position: 'sticky', top: 0, zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🚨</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#e2e8f0' }}>MASH-DT AI</div>
            <div style={{ fontSize: '0.7rem', color: '#8b9ab4' }}>Jumeau Numérique · Gestion des Catastrophes</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {[
            { key: 'saturation', icon: '🏥', label: 'Saturation' },
            { key: 'prediction', icon: '🤖', label: 'Prédiction' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '0.45rem 1rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem',
                background: activeTab === tab.key ? 'rgba(59,130,246,0.2)' : 'transparent',
                color: activeTab === tab.key ? '#3b82f6' : '#8b9ab4',
                borderBottom: activeTab === tab.key ? '2px solid #3b82f6' : '2px solid transparent',
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.8rem', color: '#8b9ab4' }}>👤 {user?.full_name || user?.username}</span>
          <button
            onClick={onLogout}
            style={{ padding: '0.35rem 0.85rem', borderRadius: 7, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: '#8b9ab4', cursor: 'pointer', fontSize: '0.82rem' }}
          >
            Déconnexion
          </button>
        </div>
      </div>

      {/* Contenu */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '1.75rem 1.5rem' }}>
        {activeTab === 'saturation' && <SaturationSection />}
        {activeTab === 'prediction' && <PredictionSection />}
      </div>
    </div>
  )
}
