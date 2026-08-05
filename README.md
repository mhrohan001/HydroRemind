# HydroRemind 💧

Stay hydrated, stay sharp. A modern, non-intrusive water drink reminder for your browser.

![Version](https://img.shields.io/badge/version-1.0.1-blue)
![Platform](https://img.shields.io/badge/platform-Chrome%20|%20Brave%20|%20Edge-lightgrey)
![Manifest](https://img.shields.io/badge/Manifest-V3-orange)
![License](https://img.shields.io/badge/license-MIT-green)

HydroRemind is a browser extension designed to help you maintain optimal hydration levels throughout your workday. It features a sleek dark UI, smart notification scheduling, daily progress tracking, and habit streak monitoring — all without leaving your browser.

---

## ✨ Features

- **🔔 Smart Reminders**: Periodic notifications to drink water with customizable intervals (15 min to 2 hrs).
- **💧 Quick Log**: One-tap button in the popup to instantly log a glass of water.
- **🗑️ Editable Log**: Remove incorrectly logged entries directly from today's drink log.
- **📊 Progress Ring**: Visual circular progress ring showing your current intake vs. daily goal.
- **⏱️ Live Countdown**: Real-time countdown to your next scheduled reminder, turning amber under 5 minutes.
- **🔢 Toolbar Badge**: The extension icon displays live intake progress (e.g. `3/8`) — check your status without opening the popup.
- **🔥 Streak System**: Build and maintain your hydration habit with a daily streak counter.
- **🎯 Customizable Goals**: Adjust reminder intervals, glass sizes (150–500 ml), and daily glass targets.
- **🔕 Snooze**: Delay a reminder by 10 minutes directly from the notification tray.
- **🧪 Test Notification**: Fire a test reminder any time to verify your notification settings.
- **🦁 Brave Optimized**: Fallback notification handling included for reliable reminders on Brave browser.

---

## 🚀 Installation

### Load Unpacked (Developer Mode)

1. Clone this repository:
   ```bash
   git clone https://github.com/mhrohan001/HydroRemind.git
   ```
2. Open your browser and navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the root directory of this project.
5. The HydroRemind icon will appear in your browser toolbar. Pin it for easy access.

> Works on **Chrome**, **Brave**, and **Microsoft Edge** (any Chromium-based browser supporting Manifest V3).

---

## 📸 Preview

*Screenshots coming soon.*

---

## 🛠️ Technical Details

- **Core**: Vanilla JavaScript, CSS3, HTML5 — zero dependencies.
- **Architecture**: Manifest V3 Service Worker (Background) + Chrome runtime message passing (UI).
- **Storage**: `chrome.storage.sync` for settings, `chrome.storage.local` for logs and streaks.
- **APIs Used**:
  - `chrome.alarms` — scheduling periodic reminders and snooze timers
  - `chrome.notifications` — OS-level notification display with action buttons
  - `chrome.storage` — persistent settings, intake logs, and streak data
  - `chrome.action` — dynamic toolbar badge text and color

---

## 📁 Project Structure

```
HydroRemind/
├── manifest.json              # Extension manifest (permissions, entry points)
├── CHANGELOG.md               # Version history and release notes
├── DEVELOPMENT.md             # Architecture standards, message protocol, AI guidelines
├── WORKFLOW.md                # Step-by-step development and release workflow
└── src/
    ├── assets/icons/          # Extension icons (16px, 48px, 128px)
    ├── background/
    │   └── background.js      # Service Worker — single source of truth for all state
    └── ui/popup/
        ├── popup.html         # Popup layout and DOM structure
        ├── popup.css          # Styles, design tokens, animations
        └── popup.js           # Thin UI layer — renders state, sends messages to background
```

---

## 🤝 Contributing

Contributions are welcome! Please read [`DEVELOPMENT.md`](DEVELOPMENT.md) before writing any code — it defines the architecture, message protocol, and coding standards for this project. Then read [`WORKFLOW.md`](WORKFLOW.md) for the branch naming and commit conventions.

**Quick rules:**
- Always branch off `main` — never commit directly to it.
- Follow the Background Source of Truth architecture.
- Test on both Chrome and Brave before opening a Pull Request.

---

## 📋 Changelog

See [CHANGELOG.md](CHANGELOG.md) for a full history of releases and changes.

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
