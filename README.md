# HydroRemind 💧

Stay hydrated, stay sharp. A modern, non-intrusive water drink reminder for your browser.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Platform](https://img.shields.io/badge/platform-Chrome%20|%20Brave%20|%20Edge-lightgrey)
![Manifest](https://img.shields.io/badge/Manifest-V3-orange)

HydroRemind is a browser extension designed to help you maintain optimal hydration levels throughout your workday. It features a sleek UI, smart notification scheduling, and daily progress tracking.

## ✨ Features

- **Smart Reminders**: Periodic notifications to drink water, with customizable intervals.
- **Progress Tracking**: Visual circular progress ring showing your daily intake vs. goal.
- **Live Countdown**: See exactly when your next reminder will fire.
- **Daily Log**: Track the time and volume of every glass of water logged.
- **Streak System**: Build and maintain your hydration habit with daily streaks.
- **Customizable**: Adjust glass sizes and daily goals to fit your needs.
- **Brave Optimized**: Specific fallbacks included for reliable notifications on Brave browser.

## 🚀 Installation

### For Developers (Load Unpacked)
1. Clone this repository.
2. Open your browser and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the root directory of this project.

## 🛠️ Technical Details

- **Core**: JavaScript, CSS3, HTML5
- **Architecture**: Manifest V3 Service Worker (Background) + Message Passing (UI)
- **APIs Used**: `chrome.alarms`, `chrome.notifications`, `chrome.storage`

## 📸 Preview

*(Add screenshots here)*

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
