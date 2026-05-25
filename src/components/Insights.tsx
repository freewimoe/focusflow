import { useState, useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, todayKey, calculateStreak, formatDuration } from '../lib/db'

interface Insight {
  emoji: string
  title: string
  text: string
  type: 'default' | 'success' | 'warning' | 'danger'
}

export default function Insights() {
  const [insights, setInsights] = useState<Insight[]>([])

  const settings = useLiveQuery(() => db.settings.get(1))
  const todayStats = useLiveQuery(() => db.dailyStats.get(todayKey()))
  const allStats = useLiveQuery(() => db.dailyStats.orderBy('date').reverse().limit(30).toArray())

  useEffect(() => {
    generateInsights()
  }, [todayStats, allStats, settings])

  async function generateInsights() {
    if (!settings || !todayStats) {
      setInsights([])
      return
    }

    const result: Insight[] = []
    const s = todayStats
    const study = s.totalStudy + s.totalFocus
    const dist = s.totalDistraction
    const brk = s.totalBreak
    const total = study + dist + brk

    if (total === 0) {
      setInsights([])
      return
    }

    const focusPct = Math.round((study / total) * 100)
    const streak = await calculateStreak()

    // --- Focus quality ---
    if (focusPct >= 70) {
      result.push({
        emoji: '🔥', title: 'Outstanding Focus',
        text: `${focusPct}% of your time was productive today. You're in deep work mode — protect this momentum.`,
        type: 'success',
      })
    } else if (focusPct >= 50) {
      result.push({
        emoji: '📈', title: 'Solid Focus Ratio',
        text: `${focusPct}% productive time. Good, but there's room to push above 70%. Try eliminating your biggest distraction source.`,
        type: 'default',
      })
    } else {
      result.push({
        emoji: '⚠️', title: 'Focus Needs Work',
        text: `Only ${focusPct}% productive time today. Consider scheduling dedicated focus blocks with no phone access.`,
        type: 'warning',
      })
    }

    // --- Distraction check ---
    const distMins = Math.round(dist / 60)
    const limitMins = settings.distractionLimit
    if (distMins > limitMins) {
      result.push({
        emoji: '🚨', title: 'Distraction Limit Exceeded',
        text: `${distMins}m of distraction — over your ${limitMins}m limit. That's ${distMins - limitMins} extra minutes lost. What was the trigger?`,
        type: 'danger',
      })
    } else if (dist > 0) {
      result.push({
        emoji: '✅', title: 'Distractions Under Control',
        text: `${distMins}m distraction, within your ${limitMins}m budget. Good discipline.`,
        type: 'success',
      })
    }

    // --- Study goal ---
    const studyMins = Math.round(study / 60)
    const goalMins = settings.dailyStudyGoal
    if (studyMins >= goalMins) {
      result.push({
        emoji: '🎓', title: 'Study Goal Reached!',
        text: `${studyMins}m studied — you hit your ${goalMins}m daily goal. Consider reviewing key concepts to solidify them.`,
        type: 'success',
      })
    } else {
      const remaining = goalMins - studyMins
      result.push({
        emoji: '📚', title: `${remaining}m To Goal`,
        text: `${studyMins}/${goalMins}m of your study goal. ${remaining <= 30 ? "Almost there — one more session!" : "Schedule focused blocks to close the gap."}`,
        type: remaining <= 30 ? 'default' : 'warning',
      })
    }

    // --- Break check ---
    if (brk === 0 && total > 3600) {
      result.push({
        emoji: '😮‍💨', title: 'No Breaks Taken',
        text: `${formatDuration(total)} of activity without a logged break. 5-10min breaks every hour improve focus quality and retention.`,
        type: 'warning',
      })
    }

    // --- Streak ---
    if (streak >= 7) {
      result.push({
        emoji: '🏆', title: `${streak}-Day Streak!`,
        text: `You've tracked your attention for ${streak} days straight. Consistency is the #1 predictor of academic success.`,
        type: 'success',
      })
    } else if (streak >= 3) {
      result.push({
        emoji: '🔥', title: `${streak}-Day Streak`,
        text: `Building momentum — ${streak} days and counting. Keep it going to hit 7!`,
        type: 'default',
      })
    }

    // --- Trend (compare with yesterday) ---
    if (allStats && allStats.length >= 2) {
      const yesterday = allStats.find(s => s.date !== todayKey())
      if (yesterday) {
        const yStudy = yesterday.totalStudy + yesterday.totalFocus
        if (study > yStudy * 1.2) {
          result.push({
            emoji: '📊', title: 'Trending Up',
            text: `${Math.round(((study - yStudy) / Math.max(yStudy, 1)) * 100)}% more productive time than yesterday. Keep this energy.`,
            type: 'success',
          })
        } else if (study < yStudy * 0.5 && yStudy > 600) {
          result.push({
            emoji: '📉', title: 'Lower Than Yesterday',
            text: `Your productive time dropped significantly compared to yesterday. Bad day or just getting started?`,
            type: 'warning',
          })
        }
      }
    }

    // --- Peak hour ---
    const todaySessions = await db.sessions.where('date').equals(todayKey()).toArray()
    const hourMap = new Map<number, number>()
    todaySessions.forEach(sess => {
      if (sess.type !== 'distraction' && sess.type !== 'break') {
        const h = new Date(sess.startedAt).getHours()
        hourMap.set(h, (hourMap.get(h) ?? 0) + sess.duration)
      }
    })
    if (hourMap.size > 0) {
      const peak = [...hourMap.entries()].sort((a, b) => b[1] - a[1])[0]
      result.push({
        emoji: '⏰', title: `Peak Hour: ${peak[0]}:00`,
        text: `Your most productive hour today. Schedule difficult tasks around this time for maximum output.`,
        type: 'default',
      })
    }

    // --- Longest session ---
    if (s.longestSession > 0) {
      result.push({
        emoji: '⏱', title: `Longest Session: ${formatDuration(s.longestSession)}`,
        text: s.longestSession >= 3600
          ? 'Deep work achieved. Sessions over 60m are where real learning happens.'
          : s.longestSession >= 1500
          ? 'Solid session length. Try pushing towards 45-60m for deeper focus states.'
          : 'Short sessions are fine for review. For new material, aim for 25+ minute blocks.',
        type: s.longestSession >= 1500 ? 'success' : 'default',
      })
    }

    setInsights(result)
  }

  return (
    <div>
      <h1 className="section-title">Insights</h1>
      <p className="section-sub">Patterns and recommendations</p>

      {insights.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔭</div>
          <div className="empty-text">Log some sessions to get personalized insights</div>
        </div>
      ) : (
        insights.map((ins, i) => (
          <div key={i} className={`insight-card ${ins.type}`}>
            <div className="insight-head">
              <span className="insight-emoji">{ins.emoji}</span>
              <span className="insight-title">{ins.title}</span>
            </div>
            <p className="insight-text">{ins.text}</p>
          </div>
        ))
      )}

      {/* Weekly Summary Bar */}
      {allStats && allStats.length > 0 && (
        <>
          <hr className="divider" />
          <div className="card">
            <div className="card-label">Session Types — Last 7 Days</div>
            <WeeklySummary stats={allStats.slice(0, 7)} />
          </div>
        </>
      )}
    </div>
  )
}

function WeeklySummary({ stats }: { stats: { totalStudy: number; totalFocus: number; totalBreak: number; totalDistraction: number }[] }) {
  const totals = stats.reduce(
    (acc, s) => ({
      study: acc.study + s.totalStudy,
      focus: acc.focus + s.totalFocus,
      break_: acc.break_ + s.totalBreak,
      dist: acc.dist + s.totalDistraction,
    }),
    { study: 0, focus: 0, break_: 0, dist: 0 },
  )

  const items = [
    { label: 'Study', value: totals.study, color: 'var(--accent)' },
    { label: 'Focus', value: totals.focus, color: 'var(--green)' },
    { label: 'Break', value: totals.break_, color: 'var(--muted)' },
    { label: 'Distr.', value: totals.dist, color: 'var(--red)' },
  ]
  const max = Math.max(...items.map(i => i.value), 1)

  return (
    <div>
      {items.map(item => (
        <div key={item.label} className="bar-row">
          <div className="bar-label">{item.label}</div>
          <div className="bar-wrap">
            {item.value > 0 && (
              <div className="bar-fill" style={{ width: `${(item.value / max) * 100}%`, background: item.color }}>
                {formatDuration(item.value)}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
