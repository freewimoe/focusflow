# FocusFlow — Evolution Report

## Von LIFESTREAM zu FocusFlow: Was sich geändert hat und warum

---

### Vorwort

Dieses Dokument zeigt Schritt für Schritt, wie aus einer funktionierenden Single-File-App (LIFESTREAM) eine moderne, installierbare Progressive Web App (FocusFlow) wurde. Nicht weil LIFESTREAM schlecht war — sondern weil jedes Projekt eine nächste Stufe hat.

Wenn du das hier liest, nimm dir Zeit. Jeder einzelne Punkt ist eine Lektion, die du in jedem zukünftigen Projekt wieder brauchen wirst.

---

## 1. Architektur — Vom Monolith zum Modul

### Vorher: Eine Datei, 1.400 Zeilen

LIFESTREAM war eine einzige HTML-Datei. HTML, CSS und JavaScript — alles zusammen. Das funktioniert für einen Prototypen. Aber sobald du etwas ändern willst, scrollst du durch hunderte Zeilen und suchst die richtige Stelle.

```
personal-data-logger.html     ← 1.400 Zeilen, alles drin
```

**Das Problem:** Wenn du den Timer änderst, kannst du versehentlich das Dashboard kaputt machen. Es gibt keine Grenzen zwischen den Teilen. Alles kann alles anfassen.

### Nachher: Jede Datei hat genau eine Aufgabe

```
src/
├── main.tsx                   ← Einstiegspunkt (10 Zeilen)
├── App.tsx                    ← Navigation + Layout (70 Zeilen)
├── index.css                  ← Alle Styles, sauber sortiert
├── lib/
│   └── db.ts                  ← Datenbank-Logik + Typen (150 Zeilen)
└── components/
    ├── Dashboard.tsx           ← Dashboard-Seite
    ├── Timer.tsx               ← Session Tracker
    ├── ActivityLog.tsx         ← Verlaufsansicht
    └── Insights.tsx            ← Analysen + Empfehlungen
```

**Warum das besser ist:**
- Du kannst den Timer bearbeiten, ohne das Dashboard zu berühren
- Neue Features = neue Datei. Kein Risiko für bestehenden Code
- Mehrere Leute können gleichzeitig an verschiedenen Dateien arbeiten
- Du findest sofort, wo etwas ist — der Dateiname sagt es dir

**Faustregel:** Wenn eine Datei mehr als 300 Zeilen hat, hat sie wahrscheinlich zu viele Aufgaben.

---

## 2. TypeScript statt JavaScript — Fehler finden, bevor sie passieren

### Vorher: Reines JavaScript

```javascript
// LIFESTREAM
function addLogEntry(entry) {
  state.log.unshift(entry);
  // Was ist "entry"? Welche Felder hat es?
  // Niemand weiß es, bis es crasht.
}
```

In JavaScript kannst du jederzeit `entry.bla` schreiben und niemand beschwert sich — bis der User die App öffnet und einen Fehler bekommt.

### Nachher: TypeScript — der Compiler ist dein Freund

```typescript
// FocusFlow
export type SessionType = 'study' | 'work' | 'focus' | 'break' | 'distraction'

export interface Session {
  id?: number
  type: SessionType        // Nur diese 5 Werte erlaubt
  task: string
  duration: number         // in Sekunden
  goalDuration: number
  startedAt: Date
  endedAt: Date
  date: string             // 'YYYY-MM-DD'
}
```

**Was das bringt:**
- Schreibst du `type: 'studdy'` (Tippfehler) → roter Fehler, sofort, im Editor
- Vergisst du ein Pflichtfeld → roter Fehler
- Übergibst du einen String wo eine Zahl erwartet wird → roter Fehler
- Der Editor gibt dir Autocomplete für alle Felder

**TypeScript zwingt dich, vorher nachzudenken.** Das fühlt sich anfangs langsamer an. Aber du sparst dir hunderte Minuten Debugging. Profis tippen nicht schneller — sie debuggen weniger.

---

## 3. Datenspeicherung — localStorage vs. IndexedDB

### Vorher: localStorage

```javascript
// LIFESTREAM
function saveState() {
  localStorage.setItem('lifestream_data', JSON.stringify({
    log: state.log,
    appUsage: state.appUsage,
    settings: state.settings,
    streak: state.streak,
    heatmapData: state.heatmapData
  }));
}
```

**Die Probleme mit localStorage:**

| Problem | Was passiert |
|---------|-------------|
| Cache leeren | Alle Daten weg. Für immer. |
| Speicherlimit | ~5 MB. Nach ein paar Wochen Tracking voll. |
| Alles auf einmal | Bei jedem Speichern wird ALLES serialisiert und geschrieben |
| Keine Struktur | Alles ist ein einziger JSON-Blob |
| Kein Query | Du willst "alle Sessions von letzter Woche"? Du musst alles laden und filtern |

### Nachher: IndexedDB mit Dexie.js

```typescript
// FocusFlow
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
```

**Was IndexedDB besser macht:**

| Feature | localStorage | IndexedDB (Dexie) |
|---------|-------------|-------------------|
| Speicher | ~5 MB | Hunderte MB |
| Struktur | Ein JSON-Blob | Echte Tabellen mit Indices |
| Queries | Unmöglich | `db.sessions.where('date').equals('2026-05-25')` |
| Cache leeren | Daten weg | Daten bleiben (separater Storage) |
| Performance | Blockiert UI | Asynchron, blockiert nichts |
| Schema | Keines | Versioniert, migrierbar |

**Dexie.js** ist ein Wrapper um IndexedDB. Ohne Dexie müsstest du direkt mit der IndexedDB-API arbeiten — das ist extrem verbose und fehleranfällig. Dexie macht es so einfach wie ein ORM.

**Das Entscheidende:** Wenn ein User nach 3 Monaten seinen Browser-Cache leert, verliert er mit localStorage alles. Mit IndexedDB nicht.

---

## 4. Reactive State — Globales Objekt vs. React Hooks

### Vorher: Ein globales `state`-Objekt

```javascript
// LIFESTREAM
let state = {
  log: [],
  appUsage: [],
  settings: { studyGoal: 120, focusGoal: 90, ... },
  streak: 0,
  timerInterval: null,
  timerSeconds: 0,
  timerRunning: false,
  timerPaused: false,
  currentSession: null,
  heatmapData: new Array(24).fill(null).map(...)
};
```

Jede Funktion greift direkt auf `state` zu. Jede Funktion kann alles ändern. Und nach jeder Änderung musst du manuell `refreshAll()` aufrufen, damit die UI sich aktualisiert.

```javascript
function refreshAll() {
  renderDashboard();
  renderActivityLog();
  renderAppsPanel();
  renderHeatmap();
  renderWeeklyStreak();
  renderRecentSessions();
}
```

**Das Problem:** Du renderst ALLES neu, auch wenn sich nur eine Zahl geändert hat. Und wenn du vergisst, `refreshAll()` aufzurufen, ist die UI out-of-sync.

### Nachher: React + Dexie Live Queries

```typescript
// FocusFlow — Dashboard.tsx
const todayStats = useLiveQuery(
  () => db.dailyStats.get(todayKey()),
  [],
)
```

**Was hier passiert:**
1. `useLiveQuery` beobachtet die Datenbank
2. Ändert sich etwas in `dailyStats` → React rendert automatisch nur dieses Component
3. Du musst nie manuell "refresh" aufrufen
4. Nur die betroffenen Teile der UI aktualisieren sich — nicht alles

**Das ist der Kernunterschied zwischen imperativer und deklarativer Programmierung:**
- **Imperativ (LIFESTREAM):** "Wenn sich Daten ändern, ruf diese 6 Funktionen auf"
- **Deklarativ (FocusFlow):** "Dieses Component zeigt diese Daten an" → React kümmert sich um den Rest

---

## 5. Timer — Vom einfachen Counter zum Pomodoro-System

### Vorher: Interval-basierter Counter

```javascript
// LIFESTREAM
state.timerInterval = setInterval(() => {
  if (!state.timerRunning) return;  // ← Läuft weiter, prüft nur ein Flag
  state.timerSeconds++;
  updateTimerDisplay();
  updateGoalRing();
}, 1000);
```

**Probleme:**
- Das Interval läuft immer, auch wenn pausiert — verschwendet CPU
- Keine Preset-Auswahl (immer manuell Minuten eingeben)
- Timer-Display ist reiner Text
- Goal-Progress als CSS `conic-gradient` (ruckelt, schwer zu animieren)

### Nachher: Sauberer Timer mit SVG Progress Ring

```typescript
// FocusFlow — Timer.tsx
const startTimer = () => {
  if (paused) {
    setRunning(true)
    setPaused(false)
    intervalRef.current = window.setInterval(tick, 1000)
    return
  }
  setElapsed(0)
  setRunning(true)
  startTimeRef.current = new Date()
  intervalRef.current = window.setInterval(tick, 1000)
}
```

**Verbesserungen im Detail:**

| Aspekt | LIFESTREAM | FocusFlow |
|--------|-----------|-----------|
| Display | Text `00:00:00` | SVG-Ring mit animiertem Progress |
| Presets | Manuell (Zahl eingeben) | One-Tap: 15m, 25m, 45m, 60m, 90m |
| Kategorien | Dropdown-Menü | Pill-Buttons (schneller) |
| Goal erreicht | Text "Goal reached!" | Ring wird grün + Text ändert sich |
| Pause/Resume | Interval läuft weiter | Interval wird gestoppt und neu gestartet |
| Minimum-Dauer | 10 Sekunden | 30 Sekunden (realistischer) |
| Speichern | Manuell `addLogEntry()` | Automatisch in IndexedDB mit Timestamps |

**Der SVG Progress Ring:**

```typescript
const radius = 70
const circumference = 2 * Math.PI * radius
const strokeOffset = circumference - (circumference * pct / 100)
```

Das ist Mathematik, kein CSS-Hack. `stroke-dasharray` und `stroke-dashoffset` auf einem SVG-Kreis — die sauberste Art, einen kreisförmigen Fortschritt zu zeigen. Funktioniert auf jedem Gerät, jeder Auflösung, ohne Rendering-Probleme.

---

## 6. Streak-Berechnung — Fake vs. Echt

### Vorher: Immer mindestens 1

```javascript
// LIFESTREAM
function updateStreak() {
  state.streak = Math.max(state.streak, 1);
  // Das war's. Kein Datum, keine Logik.
  // Einmal eine Session → Streak 1 für immer.
}
```

Das ist kein Streak. Das ist eine Konstante.

### Nachher: Echte Datum-basierte Berechnung

```typescript
// FocusFlow — db.ts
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
      break   // ← Lücke gefunden → Streak bricht ab
    }
  }
  return streak
}
```

**Die Logik:**
1. Nimm heute als Startpunkt
2. Geh Tag für Tag zurück
3. Gibt es für jeden Tag einen Eintrag in `dailyStats`?
4. Ja → Streak +1, weiter zurück
5. Nein → Stop, Streak ist fertig

**Warum das wichtig ist:** Ein Streak, den man nicht verlieren kann, motiviert niemanden. Der Wert eines Streaks liegt genau darin, dass er brechen kann.

---

## 7. Insights — if/else-Regeln vs. kontextuelles System

### Vorher: 5 hardcodierte Checks

```javascript
// LIFESTREAM
if (focusPct >= 70) insights.push({ emoji: '🔥', title: 'Exceptional Focus Today', ... });
else if (focusPct >= 50) insights.push({ emoji: '📈', title: 'Good Focus Ratio', ... });
else insights.push({ emoji: '⚠️', title: 'Focus Needs Attention', ... });
```

Immer dieselben Insights. Kein Vergleich mit gestern. Kein Trend.

### Nachher: 8+ kontextuelle Insights mit Trend-Analyse

FocusFlow generiert Insights basierend auf:

| Insight | Was es analysiert | Warum es hilft |
|---------|------------------|----------------|
| Focus Quality | % produktive Zeit heute | Grundlegende Selbsteinschätzung |
| Distraction Check | Minuten vs. persönliches Limit | Warnung bei Überschreitung |
| Study Goal Progress | Minuten vs. Tagesziel | Motivation zum Weiterarbeiten |
| Break Reminder | Keine Pause bei >60min | Gesundheit + kognitive Performance |
| Streak Status | Tage in Folge | Konsistenz-Motivation |
| Trend vs. Yesterday | Heute vs. gestern (±%) | Richtung erkennen |
| Peak Hour | Produktivste Stunde | Zeitmanagement optimieren |
| Longest Session | Längste ununterbrochene Session | Deep Work erkennen |

**Der Unterschied:** LIFESTREAM sagt dir "Du hast 60% Focus". FocusFlow sagt dir "Du hast 15% mehr als gestern, deine produktivste Stunde ist 14:00, und du bist 20 Minuten von deinem Tagesziel entfernt."

---

## 8. Tages-Handling — Die unsichtbare Zeitbombe

### Vorher: Kein Konzept von "heute"

```javascript
// LIFESTREAM
state.heatmapData = new Array(24).fill(null).map(
  () => ({ study: 0, focus: 0, distraction: 0, break: 0 })
);
```

Diese Heatmap wird nie zurückgesetzt. Session von Montag und Session von Freitag landen im selben Array. Nach einer Woche ist die Heatmap ein Durchschnitt von allem — und zeigt nichts Nützliches mehr.

Außerdem: `state.log` wächst endlos. Keine Gruppierung nach Tag. Kein "gestern vs. heute".

### Nachher: Jeder Tag hat seinen eigenen Datensatz

```typescript
// FocusFlow — db.ts
export interface DailyStat {
  date: string            // 'YYYY-MM-DD' — der Primary Key
  totalStudy: number
  totalFocus: number
  totalBreak: number
  totalDistraction: number
  sessionCount: number
  longestSession: number
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10)  // '2026-05-25'
}
```

**Jede Session bekommt ein `date`-Feld.** Damit kann die App:
- Heute von gestern unterscheiden
- Die Heatmap nur für heute zeigen
- Einen 7-Tage-Trend berechnen
- Streaks berechnen
- Sessions nach Tag gruppieren im Log

**Das ist ein fundamentales Konzept:** Zeitreihen-Daten brauchen immer einen Zeitschlüssel.

---

## 9. Mobile-First — Responsive vs. PWA

### Vorher: Desktop-first mit Responsive Fallback

```css
/* LIFESTREAM */
@media (max-width: 900px) {
  .grid-4 { grid-template-columns: repeat(2,1fr); }
  .grid-3 { grid-template-columns: 1fr 1fr; }
  header { padding: 16px 20px; }
}
```

Das Design wurde für Desktop gebaut und dann per Media Query für Mobile angepasst. Tab-Navigation oben (Desktop-Pattern). Keine Touch-Optimierung.

### Nachher: Mobile-first mit PWA-Features

```css
/* FocusFlow */
.page-content {
  padding: 16px 16px calc(80px + var(--safe-bottom));
  max-width: 600px;
  width: 100%;
  margin: 0 auto;
}
```

**Was "Mobile-first" konkret bedeutet:**

| Aspekt | Desktop-first (LIFESTREAM) | Mobile-first (FocusFlow) |
|--------|---------------------------|--------------------------|
| Navigation | Tab-Bar oben | Bottom Nav (Daumen-Zone) |
| Touch-Targets | Kleine Buttons | Min. 44px Tap-Areas |
| Layout | 4-Spalten-Grid | 2-Spalten, scrollbar |
| Safe Areas | Nicht berücksichtigt | `env(safe-area-inset-bottom)` für Notch |
| Installierbar | Nein | PWA Manifest + Service Worker |
| Offline | Nein | Workbox precaching |
| Viewport | Standard | `maximum-scale=1.0, user-scalable=no` |
| App-Gefühl | Website | `display: standalone` (keine Browser-UI) |

**Der entscheidende Satz:** Deine User sind Studenten. Die sitzen nicht am Desktop. Die sind in der Bahn, in der Bibliothek, zwischen Vorlesungen. Mobile ist nicht "auch" — Mobile ist "zuerst".

---

## 10. PWA — Was das überhaupt ist

PWA steht für Progressive Web App. Es ist eine Website, die sich wie eine native App verhält.

### Was FocusFlow als PWA kann:

1. **Installierbar** — "Zum Homescreen hinzufügen" auf iOS/Android
2. **Offline-fähig** — Service Worker cached alle Assets
3. **App-Icon** — Eigenes Icon auf dem Homescreen
4. **Standalone** — Keine Browser-Leiste sichtbar
5. **Automatische Updates** — Bei neuem Deploy aktualisiert sich die App selbst

### Die technischen Bausteine:

```
manifest.webmanifest     ← Name, Icons, Farben, Display-Modus
sw.js                    ← Service Worker (von Workbox generiert)
registerSW.js            ← Registriert den Service Worker
```

Diese drei Dateien werden von `vite-plugin-pwa` automatisch generiert. Du musst sie nicht selbst schreiben.

### Deployment-Pipeline:

```
Du pushst Code → GitHub Actions baut die App → GitHub Pages hostet sie
                                                        ↓
                              User öffnet URL → installiert auf Homescreen
```

Kein App Store. Kein Review-Prozess. Kein Apple Developer Account (99$/Jahr). Push → Live.

---

## 11. Build-System — Kein Build vs. Vite

### Vorher: Kein Build

Du öffnest `personal-data-logger.html` im Browser. Fertig. Das ist der Vorteil einer Single-File-App — null Tooling.

Aber: Google Fonts werden bei jedem Seitenaufruf vom CDN geladen. Kein Minifying. Kein Tree-Shaking. Kein Code-Splitting.

### Nachher: Vite Build Pipeline

```bash
npm run build

# Ergebnis:
dist/
├── index.html              0.92 kB
├── manifest.webmanifest    0.55 kB
├── registerSW.js           0.15 kB
├── sw.js                   (Service Worker)
├── assets/
│   ├── index-xxx.css       7.77 kB  (gzip: 2.28 kB)
│   └── index-xxx.js      309.43 kB  (gzip: 97.91 kB)
└── favicon.svg
```

**Was Vite beim Build tut:**

| Schritt | Was passiert | Warum |
|---------|-------------|-------|
| TypeScript → JavaScript | `.tsx` wird zu `.js` kompiliert | Browser versteht kein TypeScript |
| Bundling | Alle Imports werden zu einer Datei | Weniger HTTP-Requests |
| Tree-Shaking | Ungenutzter Code wird entfernt | Kleinere Datei |
| Minifying | Variablennamen werden gekürzt | Noch kleinere Datei |
| CSS Processing | CSS wird optimiert und gebündelt | Ein Request statt viele |
| Asset Hashing | `index-Bq0YoAJx.js` | Cache-Busting: neuer Hash = neuer Code |
| PWA Generation | Service Worker + Manifest | Offline-Fähigkeit |

**Das Resultat:** 97.91 kB gzip für die gesamte App. Das lädt in unter 1 Sekunde, auch auf 3G.

---

## 12. Code-Qualität im Detail — 15 konkrete Verbesserungen

| # | LIFESTREAM | FocusFlow | Warum besser |
|---|-----------|-----------|-------------|
| 1 | Inline onclick="..." | React Event Handler | Trennung von HTML und Logik |
| 2 | `document.getElementById()` | React State + JSX | Kein manuelles DOM-Manipulation |
| 3 | String-Concatenation für HTML | JSX Templates | Syntax-Highlighting, Typsicherheit |
| 4 | Globaler mutable State | Component-lokaler State | Keine unerwarteten Seiteneffekte |
| 5 | `setInterval` läuft immer | `useRef` + Cleanup | Kein Memory Leak |
| 6 | `try {} catch(e) {}` (leer) | Dexie Error Handling | Fehler werden nicht verschluckt |
| 7 | `confirm()` für Dialoge | React-basierte Bestätigung | Bessere UX, nicht blockierend |
| 8 | Hardcodierte Farben | CSS Custom Properties | Theme-Änderung an einer Stelle |
| 9 | Google Fonts extern | System Fonts | Schnellerer Load, kein externes CDN |
| 10 | Minuten als Einheit | Sekunden als Einheit | Präzisere Berechnung, Display formatiert |
| 11 | `event.target` in onclick | Explizite Props | Kein implizites Event-Objekt |
| 12 | `innerHTML = ...` | React Virtual DOM | Kein XSS-Risiko, bessere Performance |
| 13 | Alles in einem Namespace | ES Modules mit Import/Export | Keine Namenskollisionen |
| 14 | Keine Typen | TypeScript Interfaces | Dokumentation + Fehlererkennung |
| 15 | `alert()` für Feedback | Custom Notification Component | Nicht-blockierend, besser gestylt |

---

## 13. Deployment — Lokal vs. Global

### Vorher: Eine Datei auf deinem Rechner

Um LIFESTREAM zu teilen, musst du die HTML-Datei per USB-Stick, E-Mail oder Cloud-Drive weitergeben. Jede Version ist ein separates File. Keine Updates — jeder hat seine eigene Kopie.

### Nachher: GitHub → GitHub Pages → automatisch live

```
git push origin main
```

Das ist alles. 60 Sekunden später ist die neue Version live unter:

**https://freewimoe.github.io/focusflow/**

Der GitHub Actions Workflow (`deploy.yml`) macht automatisch:
1. Code auschecken
2. Node.js installieren
3. `npm ci` (Dependencies installieren)
4. `npm run build` (TypeScript kompilieren, bundeln, PWA generieren)
5. Build-Ergebnis auf GitHub Pages deployen

**Jeder mit der URL hat immer die neueste Version.** Kein manuelles Update. Kein "Hast du die neue Datei?"

---

## 14. Was gleich geblieben ist (und warum)

Nicht alles wurde geändert. Manche Entscheidungen von LIFESTREAM waren gut:

| Was | Warum beibehalten |
|-----|-------------------|
| Dark Theme | Augenschonend, modern, passt zum Kontext |
| Farbpalette (Purple/Green/Red) | Funktioniert gut für Kategorien |
| Session-Typen (Study/Work/Focus/Break/Distraction) | Deckt die relevanten Kategorien ab |
| Heatmap-Konzept | Gute Visualisierung für Tagesaktivität |
| Streak-Konzept | Starker Motivator |
| 100% lokal, keine Cloud | Privatsphäre ist wichtig für Studenten |
| Manuelles Tracking | Ehrlich: automatisches App-Tracking ist auf Mobile nicht möglich ohne native App |

**Wichtige Lektion:** Nicht alles muss geändert werden. Gute Ideen erkennen und beibehalten ist genauso wichtig wie Probleme finden und lösen.

---

## 15. Nächste Schritte — Phase 2

| Feature | Beschreibung | Schwierigkeit |
|---------|-------------|---------------|
| Baserow Sync | Online-Backup + Multi-Device über REST API | Mittel |
| Settings Page | Goals konfigurierbar (Tagesziel, Limits) | Einfach |
| Notifications | "What are you doing right now?" Push-Reminders | Mittel |
| Gamification | XP-System, Level, Badges, Achievements | Aufwändig |
| Data Import | LIFESTREAM-Export importieren | Einfach |
| Weekly Report | Wöchentliche Zusammenfassung als Share-Image | Mittel |
| Social Features | Leaderboard mit Freunden (optional) | Aufwändig |

---

## Zusammenfassung

### Die wichtigsten Lektionen aus dieser Evolution:

1. **Modularität schlägt Monolithen.** Kleine Dateien mit klarer Aufgabe sind immer besser als eine große Datei.

2. **Typsicherheit ist kein Overhead.** TypeScript fängt Fehler ab, bevor sie den User erreichen.

3. **Persistenz muss robust sein.** localStorage ist ein Prototyp-Tool. Für echte Apps: IndexedDB.

4. **Mobile-first ist eine Denkweise.** Du designst für den kleinsten Screen zuerst, nicht als Nachgedanke.

5. **Automatisierung spart Zeit.** Ein Push-to-Deploy-Workflow zahlt sich ab dem zweiten Deployment aus.

6. **Gute Ideen erkennen.** LIFESTREAM hatte viele gute Konzepte. Die Kunst ist, sie in eine bessere Architektur zu überführen.

7. **Streaks müssen echt sein.** Gamification funktioniert nur, wenn die Mechanik ehrlich ist.

8. **Code ist Kommunikation.** Gut strukturierter Code erklärt sich selbst. Schlecht strukturierter Code braucht Kommentare — und wird trotzdem missverstanden.

---

*FocusFlow v1.0 — Mai 2026*
*Gebaut als Referenzimplementation für den S7-Informatikkurs, European School Karlsruhe*
