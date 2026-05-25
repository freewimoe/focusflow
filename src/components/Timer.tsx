import { useState, useEffect, useRef, useCallback } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, addSession, todayKey, formatTimer, type SessionType } from '../lib/db'

const TYPE_OPTIONS: { value: SessionType; label: string; emoji: string }[] = [
  { value: 'study', label: 'Study', emoji: '📚' },
  { value: 'work', label: 'Deep Work', emoji: '💼' },
  { value: 'focus', label: 'Focus', emoji: '🎯' },
  { value: 'break', label: 'Break', emoji: '☕' },
  { value: 'distraction', label: 'Distraction', emoji: '😵' },
]

const PRESETS = [
  { label: '15m', seconds: 15 * 60 },
  { label: '25m', seconds: 25 * 60 },
  { label: '45m', seconds: 45 * 60 },
  { label: '60m', seconds: 60 * 60 },
  { label: '90m', seconds: 90 * 60 },
]

export default function Timer() {
  const settings = useLiveQuery(() => db.settings.get(1))

  const [type, setType] = useState<SessionType>('study')
  const [task, setTask] = useState('')
  const [goalSeconds, setGoalSeconds] = useState(25 * 60)
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const startTimeRef = useRef<Date | null>(null)
  const intervalRef = useRef<number | null>(null)

  // Sync preset from settings
  useEffect(() => {
    if (settings?.pomodoroLength) {
      setGoalSeconds(settings.pomodoroLength * 60)
    }
  }, [settings?.pomodoroLength])

  const tick = useCallback(() => {
    setElapsed(prev => prev + 1)
  }, [])

  const startTimer = () => {
    if (paused) {
      setRunning(true)
      setPaused(false)
      intervalRef.current = window.setInterval(tick, 1000)
      return
    }
    setElapsed(0)
    setRunning(true)
    setPaused(false)
    startTimeRef.current = new Date()
    intervalRef.current = window.setInterval(tick, 1000)
  }

  const pauseTimer = () => {
    setRunning(false)
    setPaused(true)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }

  const stopTimer = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setRunning(false)
    setPaused(false)

    if (elapsed >= 30 && startTimeRef.current) {
      const now = new Date()
      await addSession({
        type,
        task: task || 'Untitled',
        duration: elapsed,
        goalDuration: goalSeconds,
        startedAt: startTimeRef.current,
        endedAt: now,
        date: todayKey(),
      })
    }

    setElapsed(0)
    startTimeRef.current = null
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  const pct = goalSeconds > 0 ? Math.min(100, Math.round((elapsed / goalSeconds) * 100)) : 0
  const remaining = Math.max(0, goalSeconds - elapsed)
  const overGoal = elapsed > goalSeconds

  // SVG ring params
  const radius = 70
  const circumference = 2 * Math.PI * radius
  const strokeOffset = circumference - (circumference * pct / 100)

  return (
    <div>
      <h1 className="section-title">Session</h1>
      <p className="section-sub">Start a focused session</p>

      {/* Type Presets */}
      <div className="presets">
        {TYPE_OPTIONS.map(opt => (
          <button
            key={opt.value}
            className={`preset-btn ${type === opt.value ? 'active' : ''}`}
            onClick={() => setType(opt.value)}
          >
            {opt.emoji} {opt.label}
          </button>
        ))}
      </div>

      {/* Timer Card */}
      <div className="card">
        {/* Progress Ring + Timer */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
          <svg width="200" height="200" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r={radius} fill="none" stroke="var(--bg2)" strokeWidth="10" />
            <circle
              cx="100" cy="100" r={radius} fill="none"
              stroke={overGoal ? 'var(--green)' : 'var(--accent)'}
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              strokeLinecap="round"
              transform="rotate(-90 100 100)"
              style={{ transition: 'stroke-dashoffset 0.3s ease' }}
            />
            <text
              x="100" y="92" textAnchor="middle"
              fill="var(--text)" fontSize="32" fontWeight="800"
              fontFamily="-apple-system, system-ui, sans-serif"
            >
              {formatTimer(elapsed)}
            </text>
            <text
              x="100" y="118" textAnchor="middle"
              fill="var(--muted)" fontSize="12"
            >
              {running
                ? overGoal ? 'GOAL REACHED!' : `${Math.floor(remaining / 60)}m left`
                : paused ? 'PAUSED' : 'READY'
              }
            </text>
          </svg>
        </div>

        {/* Controls */}
        <div className="timer-controls">
          {!running && !paused && (
            <button className="btn btn-primary btn-lg" onClick={startTimer}>
              ▶ Start
            </button>
          )}
          {running && (
            <button className="btn btn-ghost" onClick={pauseTimer}>
              ⏸ Pause
            </button>
          )}
          {paused && (
            <button className="btn btn-primary" onClick={startTimer}>
              ▶ Resume
            </button>
          )}
          {(running || paused) && (
            <button className="btn btn-danger" onClick={stopTimer}>
              ■ Stop & Save
            </button>
          )}
        </div>
      </div>

      {/* Config */}
      <div className="card">
        <div className="card-label">Session Setup</div>

        <div className="form-group">
          <label className="form-label">What are you working on?</label>
          <input
            className="form-input"
            type="text"
            placeholder="e.g. Linear Algebra Ch.4, Essay Draft..."
            value={task}
            onChange={e => setTask(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Goal Duration</label>
          <div className="presets">
            {PRESETS.map(p => (
              <button
                key={p.label}
                className={`preset-btn ${goalSeconds === p.seconds ? 'active' : ''}`}
                onClick={() => setGoalSeconds(p.seconds)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Manual Log */}
      <QuickLog />
    </div>
  )
}

function QuickLog() {
  const [type, setType] = useState<SessionType>('study')
  const [desc, setDesc] = useState('')
  const [mins, setMins] = useState('')

  const submit = async () => {
    const m = parseInt(mins)
    if (!m || m < 1) return
    const now = new Date()
    const start = new Date(now.getTime() - m * 60 * 1000)
    await addSession({
      type,
      task: desc || 'Manual entry',
      duration: m * 60,
      goalDuration: m * 60,
      startedAt: start,
      endedAt: now,
      date: todayKey(),
    })
    setDesc('')
    setMins('')
  }

  return (
    <div className="card">
      <div className="card-label">Quick Log (retroactive)</div>
      <div className="form-group">
        <select className="form-select" value={type} onChange={e => setType(e.target.value as SessionType)}>
          <option value="study">📚 Study</option>
          <option value="work">💼 Work</option>
          <option value="focus">🎯 Focus</option>
          <option value="break">☕ Break</option>
          <option value="distraction">😵 Distraction</option>
        </select>
      </div>
      <div className="form-group">
        <input className="form-input" placeholder="What did you do?" value={desc} onChange={e => setDesc(e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <input
          className="form-input"
          type="number"
          placeholder="Minutes"
          min="1"
          value={mins}
          onChange={e => setMins(e.target.value)}
          style={{ flex: 1 }}
        />
        <button className="btn btn-primary" onClick={submit}>+ Log</button>
      </div>
    </div>
  )
}
