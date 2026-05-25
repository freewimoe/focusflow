import { useState, useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, todayKey, formatDuration, calculateStreak, type DailyStat } from '../lib/db'

export default function Dashboard() {
  const [streak, setStreak] = useState(0)

  const todayStats = useLiveQuery(
    () => db.dailyStats.get(todayKey()),
    [],
  )

  const todaySessions = useLiveQuery(
    () => db.sessions.where('date').equals(todayKey()).toArray(),
    [],
  )

  // Last 7 days stats for weekly view
  const weekStats = useLiveQuery(async () => {
    const dates: string[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      dates.push(d.toISOString().slice(0, 10))
    }
    const stats = await db.dailyStats.where('date').anyOf(dates).toArray()
    const map = new Map<string, DailyStat>()
    stats.forEach(s => map.set(s.date, s))
    return dates.map(d => ({ date: d, stat: map.get(d) }))
  }, [])

  useEffect(() => {
    calculateStreak().then(setStreak)
  }, [todayStats])

  const s = todayStats
  const totalProductive = (s?.totalStudy ?? 0) + (s?.totalFocus ?? 0)
  const totalAll = totalProductive + (s?.totalDistraction ?? 0) + (s?.totalBreak ?? 0)
  const focusPct = totalAll > 0 ? Math.round((totalProductive / totalAll) * 100) : 0
  const distPct = totalAll > 0 ? Math.round(((s?.totalDistraction ?? 0) / totalAll) * 100) : 0

  const dayNames = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
  const todayDow = new Date().getDay()
  const todayAdj = todayDow === 0 ? 6 : todayDow - 1

  // Build heatmap from today's sessions
  const heatmap = new Array(24).fill(0)
  todaySessions?.forEach(sess => {
    const hour = new Date(sess.startedAt).getHours()
    const mins = Math.round(sess.duration / 60)
    heatmap[hour] += mins
  })
  const maxHeat = Math.max(...heatmap, 1)

  return (
    <div>
      <h1 className="section-title">Today</h1>
      <p className="section-sub">Your daily attention overview</p>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Study Time</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>
            {formatDuration((s?.totalStudy ?? 0) + (s?.totalFocus ?? 0))}
          </div>
          <div className="stat-sub">{s?.sessionCount ?? 0} sessions</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Focus Ratio</div>
          <div className="stat-value" style={{ color: focusPct >= 60 ? 'var(--green)' : 'var(--yellow)' }}>
            {focusPct}%
          </div>
          <div className="stat-sub">of tracked time</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Distraction</div>
          <div className="stat-value" style={{ color: 'var(--red)' }}>
            {formatDuration(s?.totalDistraction ?? 0)}
          </div>
          <div className="stat-sub">{distPct}% of day</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Streak</div>
          <div className="stat-value" style={{ color: 'var(--yellow)' }}>
            {streak}d
          </div>
          <div className="stat-sub">consecutive</div>
        </div>
      </div>

      {/* Weekly Streak */}
      <div className="card">
        <div className="card-label">This Week</div>
        <div className="streak-row">
          {dayNames.map((name, i) => {
            const cls = i === todayAdj ? 'streak-today'
              : i < todayAdj ? 'streak-active'
              : 'streak-inactive'
            return <div key={name} className={`streak-day ${cls}`}>{name}</div>
          })}
        </div>
      </div>

      {/* Hourly Heatmap */}
      <div className="card">
        <div className="card-label">Hourly Activity</div>
        <div className="heatmap">
          {heatmap.map((val, h) => (
            <div
              key={h}
              className="heat-cell"
              title={`${String(h).padStart(2, '0')}:00 — ${val}m`}
              style={{
                background: val > 0
                  ? `rgba(124, 106, 247, ${Math.min(0.9, 0.15 + (val / maxHeat) * 0.75)})`
                  : undefined,
              }}
            />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginTop: 6 }}>
          <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
        </div>
      </div>

      {/* Weekly Bar Chart */}
      <div className="card">
        <div className="card-label">7-Day Trend</div>
        {weekStats?.map(({ date, stat }) => {
          const prod = (stat?.totalStudy ?? 0) + (stat?.totalFocus ?? 0)
          const dist = stat?.totalDistraction ?? 0
          const total = prod + dist + (stat?.totalBreak ?? 0)
          const maxBar = Math.max(...(weekStats?.map(w => {
            const ws = w.stat
            return (ws?.totalStudy ?? 0) + (ws?.totalFocus ?? 0) + (ws?.totalDistraction ?? 0) + (ws?.totalBreak ?? 0)
          }) ?? [1]), 1)
          const dayLabel = date.slice(5) // MM-DD
          return (
            <div key={date} className="bar-row">
              <div className="bar-label">{dayLabel}</div>
              <div className="bar-wrap">
                {total > 0 && (
                  <div
                    className="bar-fill"
                    style={{
                      width: `${(total / maxBar) * 100}%`,
                      background: prod > dist
                        ? 'var(--accent)'
                        : 'var(--red)',
                    }}
                  >
                    {formatDuration(total)}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Recent Sessions */}
      <div className="card">
        <div className="card-label">Recent Sessions</div>
        {(!todaySessions || todaySessions.length === 0) ? (
          <div className="empty-state">
            <div className="empty-text">No sessions yet today. Start tracking!</div>
          </div>
        ) : (
          todaySessions.slice(0, 5).map(sess => (
            <div key={sess.id} className="log-entry">
              <div className="log-time">
                {new Date(sess.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <span className={`session-tag tag-${sess.type}`}>
                {sess.type}
              </span>
              <div className="log-desc">{sess.task}</div>
              <div className="log-dur">{formatDuration(sess.duration)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
