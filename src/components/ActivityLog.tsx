import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, formatDuration } from '../lib/db'

const FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'study', label: '📚 Study' },
  { value: 'work', label: '💼 Work' },
  { value: 'focus', label: '🎯 Focus' },
  { value: 'break', label: '☕ Break' },
  { value: 'distraction', label: '😵 Distr.' },
]

export default function ActivityLog() {
  const [filter, setFilter] = useState('all')

  const sessions = useLiveQuery(async () => {
    let query = db.sessions.orderBy('startedAt').reverse()
    const all = await query.toArray()
    if (filter !== 'all') {
      return all.filter(s => s.type === filter)
    }
    return all
  }, [filter])

  const deleteSession = async (id: number) => {
    await db.sessions.delete(id)
  }

  const clearAll = async () => {
    if (confirm('Delete ALL sessions? This cannot be undone.')) {
      await db.sessions.clear()
      await db.dailyStats.clear()
    }
  }

  const exportData = async () => {
    const data = {
      sessions: await db.sessions.toArray(),
      dailyStats: await db.dailyStats.toArray(),
      settings: await db.settings.get(1),
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `focusflow-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  // Group by date
  const grouped = new Map<string, typeof sessions>()
  sessions?.forEach(s => {
    const arr = grouped.get(s.date) ?? []
    arr.push(s)
    grouped.set(s.date, arr)
  })

  return (
    <div>
      <h1 className="section-title">Activity Log</h1>
      <p className="section-sub">All tracked sessions</p>

      {/* Filters */}
      <div className="presets" style={{ marginBottom: 16 }}>
        {FILTERS.map(f => (
          <button
            key={f.value}
            className={`preset-btn ${filter === f.value ? 'active' : ''}`}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {(!sessions || sessions.length === 0) ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <div className="empty-text">
            {filter !== 'all' ? 'No entries for this filter' : 'No sessions logged yet'}
          </div>
        </div>
      ) : (
        Array.from(grouped.entries()).map(([date, entries]) => (
          <div key={date}>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, margin: '16px 0 8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {date === new Date().toISOString().slice(0, 10) ? 'Today' : date}
            </div>
            {entries!.map(sess => (
              <div key={sess.id} className="log-entry">
                <div className="log-time">
                  {new Date(sess.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <span className={`session-tag tag-${sess.type}`}>
                  {sess.type}
                </span>
                <div className="log-desc">{sess.task}</div>
                <div className="log-dur">{formatDuration(sess.duration)}</div>
                <button
                  className="btn btn-danger"
                  style={{ padding: '4px 8px', fontSize: 10, minWidth: 'auto' }}
                  onClick={() => sess.id && deleteSession(sess.id)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        ))
      )}

      <hr className="divider" />

      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-ghost" onClick={exportData} style={{ flex: 1 }}>
          ⬇ Export JSON
        </button>
        <button className="btn btn-danger" onClick={clearAll}>
          🗑 Clear All
        </button>
      </div>
    </div>
  )
}
