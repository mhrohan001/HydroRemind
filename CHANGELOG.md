# Changelog

All notable changes to **HydroRemind** are documented here.

This project follows [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`)
and [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) conventions.

---

## [Unreleased]
> Changes staged on `main` but not yet tagged as a formal release.

---

## [1.0.1] - 2026-08-05

### Fixed
- **Settings Fallbacks**: Replaced scattered `chrome.storage.sync.get()` calls with a
  centralized `getSettings()` helper that guarantees `DEFAULT_SETTINGS` values are
  always returned — prevents undefined settings from silently disabling alarms or
  throwing runtime exceptions.
- **Streak Calculation**: Completing today's daily goal now immediately increments
  the streak counter without requiring the user to wait until the next day reset.
- **Missed Day Backfill**: `maybeResetLog()` now fills intermediate skipped days with
  `false` in `streakData` when the browser hasn't been opened for multiple days,
  preventing stale streaks from persisting incorrectly.
- **Uninitialized `lastResetDate`**: Added a guard for first-run scenarios where
  `lastResetDate` is `undefined`, preventing a silent no-op reset on fresh installs
  without triggering a false log clear.
- **Notification Settings Link**: `checkNotificationPermission()` in `popup.js` now
  safely falls back to `chrome://settings` if the deep-link to
  `chrome://settings/content/notifications` is blocked by the browser. Also added a
  null-check guard on the link element itself.

### Added
- **Toolbar Badge Text**: The extension icon in the browser toolbar now displays
  live daily intake progress (e.g. `2/8`). Badge background is water-blue while
  in progress and switches to emerald-green when the daily goal is achieved.
  Badge clears automatically when reminders are toggled off.

### Changed
- `logDrink()` no longer fetches the unused `lastResetDate` field from local storage.
- All `chrome.storage.sync.get()` calls in `background.js` replaced with the
  centralized `getSettings()` helper for consistency.

---

## [1.0.0] - 2026-08-05

### Added
- **Smart Reminders**: Periodic `chrome.alarms`-based water reminders with
  configurable intervals (15 min, 30 min, 45 min, 60 min, 90 min, 2 hrs).
- **Interactive Notifications**: Notification action buttons — "I Drank Water 💧"
  and "Snooze 10 min ⏰" — handled directly from the OS notification tray.
- **Brave Browser Compatibility**: Fallback notification creation without buttons
  when Brave suppresses action button rendering. Absolute `chrome-extension://` icon
  URLs used throughout to prevent silent icon load failures.
- **Snooze Feedback**: A "Snoozed! ⏰" confirmation notification fires immediately
  on snooze so users know the action registered (especially important on Brave).
- **Progress Ring**: SVG circular progress ring in the popup showing current intake
  vs. daily goal with a smooth stroke-dashoffset transition.
- **Live Countdown Timer**: Real-time countdown to the next scheduled reminder,
  turning amber when under 5 minutes remaining.
- **Quick Log Button**: One-tap "I Drank Water" button in the popup with a ripple
  animation on click.
- **Drink Log with Delete**: Today's intake log rendered in reverse-chronological
  order with per-entry delete buttons and a slide-out removal animation.
- **Streak System**: Daily hydration streak tracked in `streakData` via
  `chrome.storage.local`, displayed as a 🔥 badge in the popup header.
- **Daily Auto-Reset**: Log automatically clears at midnight; yesterday's intake is
  archived into `streakData` before clearing.
- **Notification Permission Warning**: Banner shown in popup if browser notifications
  are blocked, with a direct link to browser notification settings.
- **Test Notification Button**: "Test Notification 🔔" button in the popup to
  manually fire a reminder for testing purposes.
- **Customizable Settings**:
  - Enable / disable all reminders via toggle.
  - Reminder interval selector.
  - Glass size selector (150 ml – 500 ml).
  - Daily goal number input (1–20 glasses), debounced at 600 ms.
- **Toast Notifications**: In-popup toast messages for user actions (drink logged,
  entry removed, test sent, reminders disabled).
- **Manifest V3 Architecture**: Service Worker background script with message-passing
  communication to the thin popup UI layer.
- **Inter Font**: Google Fonts Inter loaded for a clean, modern typographic baseline.

---

## Format Reference

Each release section uses the following change categories where applicable:

| Category | Description |
|---|---|
| `Added` | New features or capabilities |
| `Changed` | Changes to existing behavior |
| `Fixed` | Bug fixes |
| `Removed` | Deprecated or deleted functionality |
| `Security` | Vulnerability patches |

[Unreleased]: https://github.com/mhrohan001/HydroRemind/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/mhrohan001/HydroRemind/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/mhrohan001/HydroRemind/releases/tag/v1.0.0
