# FocusFlow

**Personal Attention Tracker for Students**

Track your study sessions, measure focus, build streaks — right from your phone.

FocusFlow is a Progressive Web App (PWA) that helps students understand where their time goes. No account needed, no cloud, no tracking. Everything stays on your device.

**Live:** [https://freewimoe.github.io/focusflow/](https://freewimoe.github.io/focusflow/)

---

## How It Works

FocusFlow is built around one idea: **awareness creates change.** You can't improve what you don't measure. The app gives you three ways to track your attention:

### 1. Timed Sessions (Pomodoro-Style)

The main way to use FocusFlow. Before you start working, you tell the app what you're doing.

1. Open the **Session** tab
2. Pick a category — Study, Deep Work, Focus, Break, or Distraction (honest mode)
3. Type what you're working on ("Linear Algebra Ch. 4", "Essay Draft", ...)
4. Pick a goal duration (15m, 25m, 45m, 60m, or 90m)
5. Hit **Start**

A circular progress ring fills up as you work. When you reach your goal, it turns green. When you stop the timer, the session is saved automatically — duration, category, timestamps, everything.

**Why categories matter:** The difference between "I studied for 3 hours" and "I studied 90 minutes, scrolled Instagram for 45 minutes, and took a 30 minute break" is the difference between feeling productive and actually being productive. FocusFlow makes that visible.

### 2. Quick Log (Retroactive)

Forgot to start the timer? No problem. The Quick Log at the bottom of the Session tab lets you add a session after the fact. Pick the type, describe what you did, enter the minutes — done.

### 3. Dashboard Review

The **Home** tab shows you the big picture:

- **Study Time** — total productive minutes today (Study + Focus combined)
- **Focus Ratio** — what percentage of your tracked time was productive
- **Distraction** — how much time you lost
- **Streak** — consecutive days you've tracked at least one session
- **Hourly Heatmap** — which hours of the day were active
- **7-Day Trend** — bar chart comparing the last week

The **Insights** tab goes deeper — it compares today with yesterday, finds your peak hour, checks if you hit your goals, and warns you if you skipped breaks.

---

## Installing on Your Phone

FocusFlow is a PWA — that means you can install it like a native app, directly from the browser.

**iPhone / iPad:**
1. Open [https://freewimoe.github.io/focusflow/](https://freewimoe.github.io/focusflow/) in Safari
2. Tap the Share button (square with arrow)
3. Scroll down, tap **Add to Home Screen**
4. Tap **Add**

**Android:**
1. Open the URL in Chrome
2. Tap the three-dot menu (top right)
3. Tap **Install app** or **Add to Home Screen**
4. Confirm

After installing, the app opens without browser bars — it looks and feels like a native app. It also works offline.

---

## The Four Pages

### Home (Dashboard)
Your daily overview. Stats cards, hourly heatmap, weekly streak indicators, 7-day trend chart, and a list of recent sessions. Everything updates in real-time as you log sessions.

### Session (Timer)
The core of the app. Category pills for quick selection, an SVG progress ring that fills as you work, Start/Pause/Stop controls, goal duration presets, and a Quick Log form for retroactive entries.

### Log (Activity History)
Complete history of all sessions, grouped by date. Filter by category (Study, Work, Focus, Break, Distraction). Delete individual entries. Export all data as JSON. Clear everything if you want a fresh start.

### Insights (Analysis)
Contextual recommendations based on your data. Focus quality assessment, distraction budget check, study goal progress, break reminders, streak status, trend comparison vs. yesterday, peak productivity hour, and longest session analysis.

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Framework** | React 19 + TypeScript | Component-based, type-safe, huge ecosystem |
| **Build Tool** | Vite 8 | Fast dev server, optimized production builds |
| **Database** | Dexie.js (IndexedDB) | Persistent storage that survives cache clears |
| **PWA** | vite-plugin-pwa + Workbox | Service Worker, manifest, offline support |
| **Deployment** | GitHub Pages + Actions | Push-to-deploy, zero cost |
| **Styling** | CSS Custom Properties | Themeable, no dependencies |

### Why These Choices?

**React + TypeScript** over vanilla JS: Modular components, type safety that catches bugs before they ship, reactive state that auto-updates the UI.

**IndexedDB** over localStorage: Survives cache clears, handles hundreds of MB, supports structured queries (`db.sessions.where('date').equals('2026-05-25')`), and doesn't block the main thread.

**Vite** over Create React App: 10x faster dev server, smaller production bundles, native TypeScript support, built-in PWA plugin.

**GitHub Pages** over a server: Zero cost, zero maintenance, automatic HTTPS, push-to-deploy via GitHub Actions.

---

## Project Structure

```
attention-tracker/
├── .github/workflows/
│   └── deploy.yml              # Auto-deploy on push to main
├── public/
│   ├── favicon.svg             # App icon (browser tab)
│   ├── icon-192.svg            # PWA icon (small)
│   └── icon-512.svg            # PWA icon (large + maskable)
├── src/
│   ├── main.tsx                # Entry point
│   ├── App.tsx                 # Layout + bottom navigation
│   ├── index.css               # All styles (CSS custom properties)
│   ├── lib/
│   │   └── db.ts               # Database schema, queries, helpers
│   └── components/
│       ├── Dashboard.tsx        # Home page — stats, heatmap, trends
│       ├── Timer.tsx            # Session tracker — timer, presets, quick log
│       ├── ActivityLog.tsx      # History — filter, delete, export
│       └── Insights.tsx         # Analysis — contextual recommendations
├── docs/
│   ├── EVOLUTION.md            # Detailed comparison: LIFESTREAM → FocusFlow
│   └── EVOLUTION.pdf           # Same, as PDF
├── index.html                  # Shell HTML with PWA meta tags
├── vite.config.ts              # Vite + PWA plugin config
├── tsconfig.json               # TypeScript config
└── package.json                # Dependencies
```

---

## Development

### Prerequisites

- [Node.js](https://nodejs.org/) 20 or newer
- npm (comes with Node.js)

### Setup

```bash
git clone https://github.com/freewimoe/focusflow.git
cd focusflow
npm install
npm run dev
```

The dev server starts at `http://localhost:5173/`. Changes auto-reload in the browser.

### LAN Access (Test on Phone)

```bash
npm run dev -- --host
```

This exposes the dev server on your local network. Open the displayed IP address on your phone (e.g. `http://192.168.178.66:5173/focusflow/`).

### Build for Production

```bash
npm run build
```

Output goes to `dist/`. The build includes the Service Worker, manifest, and all optimized assets.

---

## Data & Privacy

- All data is stored locally in your browser's IndexedDB
- Nothing is sent to any server — not even analytics
- The app works fully offline after the first load
- You can export all your data as JSON at any time (Log tab)
- You can delete everything with one button (Log tab)

---

## Background: LIFESTREAM

FocusFlow is a reference implementation that evolved from **LIFESTREAM**, a single-file HTML/CSS/JS prototype by a student (S7 class, European School Karlsruhe).

LIFESTREAM was a working proof of concept — dark theme, session timer, app usage tracking, insights, streaks. All in one 1,400-line HTML file using localStorage.

FocusFlow takes the same core ideas and rebuilds them with a modern stack: real persistence (IndexedDB), type safety (TypeScript), modular architecture (React components), installability (PWA), and automatic deployment (GitHub Actions).

The original LIFESTREAM prototype is included in this repository for reference:

**[`docs/lifestream-original.html`](docs/lifestream-original.html)** — open it in any browser to see the starting point.

A detailed comparison of every change (architecture, data layer, timer, streaks, insights, deployment) is available in:

**[`docs/EVOLUTION.pdf`](docs/EVOLUTION.pdf)** — 8 pages, 15 sections, code examples for every point.

---

## Roadmap

- [ ] Settings page (configurable daily goals, Pomodoro length, break length)
- [ ] Baserow sync (online backup + multi-device via REST API)
- [ ] Push notifications ("What are you doing right now?" check-ins)
- [ ] Gamification (XP system, levels, achievement badges)
- [ ] Weekly report (shareable summary image)
- [ ] LIFESTREAM data import (migrate from localStorage)

---

## License

MIT

---

*Built as a reference implementation for the S7 Computer Science course, European School Karlsruhe. May 2026.*
