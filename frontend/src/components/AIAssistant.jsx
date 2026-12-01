import React, { useState, useRef, useEffect } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function AIAssistant({ user }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: '👋 Bonjour ! Je suis l\'**Assistant IA MASH-DT**.\n\nJe peux vous informer sur la situation actuelle : incidents, hôpitaux, victimes, véhicules, alertes ou vous donner des recommandations.\n\nPosez votre question !' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesRef = useRef(null)

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }, [messages])

  const send = async () => {
    const msg = input.trim()
    if (!msg) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, user_id: user?.id })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', text: data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: '❌ Erreur de connexion au serveur.' }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }

  return (
    <>
      <button className="ai-chat-btn" onClick={() => setOpen(o => !o)} title="Assistant IA MASH-DT">
        {open ? '✕' : '🤖'}
      </button>

      {open && (
        <div className="ai-chat-panel">
          <div className="ai-chat-header">
            <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #3b82f6, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>🤖</div>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.875rem' }}>Assistant IA MASH-DT</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--accent-green)' }}>● En ligne</div>
            </div>
          </div>

          <div className="ai-chat-messages" ref={messagesRef}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="chat-msg assistant">
                <span className="spinner" style={{ width: 14, height: 14 }} />  Analyse en cours...
              </div>
            )}
          </div>

          <div className="ai-chat-input">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ex: Situation actuelle ? Hôpitaux ?"
              disabled={loading}
            />
            <button onClick={send} disabled={loading || !input.trim()}>➤</button>
          </div>
        </div>
      )}
    </>
  )
}
