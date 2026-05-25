import Dexie, { type EntityTable } from 'dexie'

// --- Types ---

export type SessionType = 'study' | 'work' | 'focus' | 'break' | 'distraction'

export interface Session {
  id?: number
  type: SessionType
  task: string
  duration: number        // in seconds
  goalDuration: number    // in seconds
  startedAt: Date
  endedAt: Date
  date: string            // 'YYYY-MM-DD' for easy grouping
}

export interface DailyStat {
  date: string            // 'YYYY-MM-DD' primary key
  totalStudy: number      // seconds
  totalFocus: number
  totalBreak: number
  totalDistraction: number
  sessionCount: number
  longestSession: number  // seconds
}

export interface UserSettings {
  id: number              // always 1 (singleton)
  name: string
  dailyStudyGoal: number  // minutes
  dailyFocusGoal: number
  distractionLimit: number
  pomodoroLength: number  // minutes
  breakLength: number
}

// --- Database ---

class FocusFlowDB extends Dexie {
  sessions!: EntityTable<Session, 'id'>
  dailyStats!: EntityTable<DailyStat, 'date'>
  settings!: EntityTable<UserSettings, 'id'>

  constructor() {
    super('focusflow')
    this.version(1).stores({
      sessions: '++id, type, date, startedAt',
      dailyStats: 'date',
      settings: 'id',
    })
  }
}

export const db = new FocusFlowDB()

// Seed default settings if none exist
db.on('ready', async () => {
  const count = await db.settings.count()
  if (count === 0) {
    await db.settings.add({
      id: 1,
      name: '',
      dailyStudyGoal: 120,
      dailyFocusGoal: 90,
      distractionLimit: 60,
      pomodoroLength: 25,
      breakLength: 5,
    })
  }
})

// --- Helpers ---

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

export async function getTodaySessions(): Promise<Session[]> {
  return db.sessions.where('date').equals(todayKey()).toArray()
}

export async function getSessionsForRange(startDate: string, endDate: string): Promise<Session[]> {
  return db.sessions.where('date').between(startDate, endDate, true, true).toArray()
}

export async function addSession(session: Omit<Session, 'id'>): Promise<number> {
  const id = await db.sessions.add(session as Session)

  // Update daily stats
  const date = session.date
  const existing = await db.dailyStats.get(date)
  const dur = session.duration

  const isStudy = session.type === 'study' || session.type === 'work'
  const isFocus = session.type === 'focus'
  const isBreak = session.type === 'break'
  const isDist = session.type === 'distraction'

  if (existing) {
    await db.dailyStats.update(date, {
      totalStudy: existing.totalStudy + (isStudy ? dur : 0),
      totalFocus: existing.totalFocus + (isFocus ? dur : 0),
      totalBreak: existing.totalBreak + (isBreak ? dur : 0),
      totalDistraction: existing.totalDistraction + (isDist ? dur : 0),
      sessionCount: existing.sessionCount + 1,
      longestSession: Math.max(existing.longestSession, dur),
    })
  } else {
    await db.dailyStats.add({
      date,
      totalStudy: isStudy ? dur : 0,
      totalFocus: isFocus ? dur : 0,
      totalBreak: isBreak ? dur : 0,
      totalDistraction: isDist ? dur : 0,
      sessionCount: 1,
      longestSession: dur,
    })
  }

  return id as number
}

export async function calculateStreak(): Promise<number> {
  const stats = await db.dailyStats.orderBy('date').reverse().toArray()
  if (stats.length === 0) return 0

  let streak = 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = 0; i < stats.length; i++) {
    const expected = new Date(today)
    expected.setDate(expected.getDate() - i)
    const expectedKey = expected.toISOString().slice(0, 10)

    if (stats.find(s => s.date === expectedKey)) {
      streak++
    } else {
      break
    }
  }
  return streak
}

export async function getSettings(): Promise<UserSettings> {
  const s = await db.settings.get(1)
  return s!
}

export async function updateSettings(updates: Partial<UserSettings>): Promise<void> {
  await db.settings.update(1, updates)
}

export function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60)
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
