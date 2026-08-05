# Project Development Guide - HydroRemind 💧

This document defines the architectural standards, established patterns, message
protocols, and guidelines for both AI agents and human contributors working on this
project. **Read this before writing any code.**

---

## 🎯 Project Goal

To provide a premium, low-friction hydration tracking experience directly in the browser.

- **Minimalist**: Non-intrusive reminders that respect the user's focus.
- **Accurate**: Reliable state persistence using Manifest V3 patterns.
- **Aesthetic**: Modern UI with high-quality micro-interactions.

---

## 🏗️ Architecture & Standards

### Background Source of Truth (BSoT)

All shared state — logs, settings, alarms, streaks — **MUST** live exclusively in the
background service worker (`background.js`). The popup is a read-only display layer.

**State Flow:**
```
Action in Popup
  → sendMsg({ type: "..." }) to Background
    → Background updates chrome.storage
      → Background calls updateBadge() + refreshBadge()
        → Background sends { type: "stateUpdated" } to Popup
          → Popup calls loadState() and re-renders
```

**Rules:**
- `popup.js` must **never** call `chrome.storage` directly.
- `popup.js` communicates exclusively through the `sendMsg()` helper.
- All storage reads/writes belong in `background.js`.

---

### Settings — Centralized Helper (Mandatory)

Always use `getSettings()` to read user settings. **Never** call
`chrome.storage.sync.get()` directly in `background.js` — it bypasses default
fallbacks and can return `undefined`.

```js
// ✅ Correct
const { enabled, intervalMinutes, glassML, dailyGoalGlasses } = await getSettings();

// ❌ Wrong — bypasses defaults, can return undefined
const { enabled } = await chrome.storage.sync.get("enabled");
```

`getSettings()` merges stored values with `DEFAULT_SETTINGS`, guaranteeing every
field always has a valid value.

---

### Message Protocol

All communication between popup and background goes through `chrome.runtime.sendMessage`.
Here is the complete list of supported message types:

| `msg.type`          | Direction       | Payload                  | Response                              |
|---------------------|-----------------|--------------------------|---------------------------------------|
| `getState`          | Popup → BG      | —                        | `{ settings, todayLog, streak }`      |
| `logDrink`          | Popup → BG      | —                        | `{ success, todayLog, streak }`       |
| `removeDrink`       | Popup → BG      | `{ ts: Number }`         | `{ success, todayLog, streak }`       |
| `updateSettings`    | Popup → BG      | `{ payload: Object }`    | `{ success }`                         |
| `getNextAlarm`      | Popup → BG      | —                        | `{ scheduledTime: Number \| null }`   |
| `testNotification`  | Popup → BG      | —                        | `{ success, reason? }`                |
| `stateUpdated`      | BG → Popup      | —                        | *(no response, triggers re-render)*   |

When adding a new feature that requires new data, add a new message type to this
table and implement both the sender (popup.js) and the handler (background.js switch).

---

### Toolbar Badge

The extension icon badge is updated via `updateBadge(count, goal)` and `refreshBadge()`
in `background.js`. These must be called after every state-mutating operation:

- After `logDrink()`
- After `removeDrink`
- After `updateSettings`
- After `maybeResetLog()`
- On install and startup

Badge shows `count/goal` (e.g. `3/8`) in water-blue, switching to emerald-green when
the daily goal is met. Badge clears when reminders are disabled.

---

### Browser Compatibility

- Use **absolute URLs** for all asset paths via `chrome.runtime.getURL(path)`.
  This is mandatory for notification icons to work reliably in Brave.
- Always include a **fallback notification** without action buttons — Brave and some
  OS notification integrations suppress button rendering silently.
- Notification deep links (e.g. `chrome://settings/content/notifications`) must have
  a `.catch()` fallback to `chrome://settings` in case the browser blocks them.

---

### CSS Design System

- All colors, spacing, and type sizes are defined as CSS custom properties (variables)
  in `popup.css`. **Never** hardcode values like `color: #3b82f6` inline.
- Animations should be between `150ms` and `300ms` — faster feels broken, slower feels sluggish.
- The UI footer version is populated at runtime from `chrome.runtime.getManifest().version`
  and **never** hardcoded in HTML.

---

## 🚦 Branching & Versioning

### Branch Naming

| Branch type   | Naming pattern              | Example                        |
|---------------|-----------------------------|--------------------------------|
| New feature   | `feature/short-description` | `feature/weekly-chart`         |
| Bug fix       | `fix/short-description`     | `fix/alarm-double-fire`        |
| UI polish     | `ui/short-description`      | `ui/progress-ring-animation`   |
| Maintenance   | `chore/short-description`   | `chore/update-gitignore`       |

- **`main`** is the gold branch — always production-ready.
- Never commit directly to `main`. Always branch, then merge with `--no-ff`.
- Delete branches after merging.

### Commit Message Convention

```
<type>(<scope>): <short summary>
```

| Type        | When to use                                          |
|-------------|------------------------------------------------------|
| `feat`      | New user-facing feature                              |
| `fix`       | Bug fix                                              |
| `ui`        | Visual/style change only — no logic changes          |
| `refactor`  | Code restructure — no behavior change                |
| `docs`      | Documentation only                                   |
| `chore`     | Version bumps, config, maintenance                   |
| `test`      | Adding or updating tests                             |

**Examples:**
```
feat(background): add weekly intake storage and getWeeklyData message
fix(alarm): prevent double-fire when snooze and main alarm overlap
ui(popup): smooth progress ring transition on popup open
chore: bump version to 1.1.0
docs: update message protocol table in DEVELOPMENT.md
```

### Semantic Versioning

| Change                              | Bump              | Example              |
|-------------------------------------|-------------------|----------------------|
| Bug fix, patch, chore               | PATCH `x.x.+1`    | `1.0.1` → `1.0.2`   |
| New feature, backward-compatible    | MINOR `x.+1.0`    | `1.0.2` → `1.1.0`   |
| Breaking redesign or full overhaul  | MAJOR `+1.0.0`    | `1.1.0` → `2.0.0`   |

**On every release:**
1. Bump `"version"` in `manifest.json`.
2. Add a new dated section to `CHANGELOG.md`.
3. Commit: `chore: bump version to x.x.x`
4. Tag MINOR and MAJOR releases: `git tag -a v1.1.0 -m "Release v1.1.0 - ..."`

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork** the repository and clone your fork locally.
2. **Read this file** (`DEVELOPMENT.md`) fully before writing any code.
3. **Read `WORKFLOW.md`** to understand the branch and commit conventions.
4. Create a branch using the naming patterns above.
5. Follow the **BSoT architecture** — all state changes go through `background.js`.
6. Follow the **CSS design system** — use existing variables, no inline styles.
7. Test your changes on both Chrome and Brave before submitting.
8. Open a Pull Request against `main` with a clear description of what changed and why.

**Please do not:**
- Commit directly to `main`.
- Add new dependencies (this is a zero-dependency vanilla JS extension).
- Introduce `localStorage` or direct DOM storage — use `chrome.storage` only.
- Hardcode version numbers anywhere except `manifest.json`.

---

## 🤖 AI Agent Guidelines

When an AI agent (e.g. Antigravity) is assigned a task on this repo, it **must**:

1. **Read `background.js` first.** Understand existing state, message types, and
   storage keys before designing anything new.
2. **Use `getSettings()` for all settings access.** Never call `chrome.storage.sync.get()`
   directly for individual settings keys.
3. **Use `sendMsg()` in popup.js.** Never call `chrome.storage` from the popup layer.
4. **Extend the message table.** When adding a new message type, document it in the
   Message Protocol table above.
5. **Call `updateBadge()` and `refreshBadge()`** after every state mutation in
   `background.js`.
6. **Use existing CSS variables.** Never introduce hardcoded values into `popup.css`.
7. **Follow commit conventions.** Every commit must use a valid type prefix.
8. **Update this doc** if the architecture changes — keep the Message Protocol table
   and the centralized helper patterns current.
9. **Branch first, never touch `main` directly.**
10. **Always plan before coding** on complex features — propose the data model and
    message types before writing any implementation.
