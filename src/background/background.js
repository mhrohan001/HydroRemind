// ============================================================
// background.js — Service Worker (single source of truth)
// Water Drink Reminder — Manifest V3
// ============================================================

const ALARM_NAME = "drinkReminder";
const SNOOZE_ALARM = "snoozeReminder";

const DEFAULT_SETTINGS = {
  enabled: true,
  intervalMinutes: 30,
  glassML: 250,
  dailyGoalGlasses: 8,
};

// ─── Install / Startup ───────────────────────────────────────
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") {
    await chrome.storage.sync.set(DEFAULT_SETTINGS);
    await chrome.storage.local.set({ log: [], lastResetDate: getTodayStr() });
  }
  await maybeResetLog();
  await scheduleAlarm();
});

chrome.runtime.onStartup.addListener(async () => {
  await maybeResetLog();
  const { enabled } = await chrome.storage.sync.get("enabled");
  if (enabled) await scheduleAlarm();
});

// ─── Alarm Handler ───────────────────────────────────────────
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME || alarm.name === SNOOZE_ALARM) {
    await maybeResetLog();
    const { enabled } = await chrome.storage.sync.get("enabled");
    if (!enabled) return;
    await fireNotification();
  }
});

// ─── Notification Click Handler ───────────────────────────────
chrome.notifications.onButtonClicked.addListener(async (notifId, btnIdx) => {
  if (notifId !== "drinkReminder") return;

  try {
    // Reset the regular timer cycle whenever user interacts with a notification
    await scheduleAlarm();

    if (btnIdx === 0) {
      // "I Drank Water"
      await logDrink();
      showToastNotification();
    } else if (btnIdx === 1) {
      // "Snooze 10 min"
      await chrome.alarms.create(SNOOZE_ALARM, { delayInMinutes: 10 });
      
      // Feedback for Snooze (so user knows it worked in Brave)
      chrome.notifications.create("snoozeFeedback", {
        type: "basic",
        iconUrl: chrome.runtime.getURL("src/assets/icons/icon128.png"),
        title: "Snoozed! ⏰",
        message: "We'll remind you again in 10 minutes.",
        priority: 0
      });
    }

    // Clear the reminder after actions complete
    chrome.notifications.clear("drinkReminder");

    // Tell the popup to refresh if it's currently open
    chrome.runtime.sendMessage({ type: "stateUpdated" }).catch(() => {});
  } catch (err) {
    console.error("Notification action failed:", err);
  }
});

chrome.notifications.onClicked.addListener((notifId) => {
  if (notifId === "drinkReminder") {
    chrome.action.openPopup().catch(() => {});
    chrome.notifications.clear("drinkReminder");
  }
});

// ─── Message Handler (from popup.js) ─────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    switch (msg.type) {
      case "getState": {
        const settings = await chrome.storage.sync.get([
          "enabled",
          "intervalMinutes",
          "glassML",
          "dailyGoalGlasses",
        ]);
        const { log } = await chrome.storage.local.get("log");
        const todayLog = (log || []).filter(isToday);
        const streak = await getStreak();
        sendResponse({ settings, todayLog, streak });
        break;
      }

      case "logDrink": {
        await logDrink();
        const { log } = await chrome.storage.local.get("log");
        const todayLog = (log || []).filter(isToday);
        const streak = await getStreak();
        sendResponse({ success: true, todayLog, streak });
        break;
      }

      case "removeDrink": {
        const { ts } = msg;
        const { log: currentLog = [] } = await chrome.storage.local.get("log");
        const filtered = currentLog.filter((e) => e.ts !== ts);
        await chrome.storage.local.set({ log: filtered });
        const todayLogAfter = filtered.filter(isToday);
        const streakAfter = await getStreak();
        sendResponse({ success: true, todayLog: todayLogAfter, streak: streakAfter });
        break;
      }

      case "updateSettings": {
        const { payload } = msg;
        await chrome.storage.sync.set(payload);
        // Re-schedule alarm if interval or enabled changed
        if ("intervalMinutes" in payload || "enabled" in payload) {
          await scheduleAlarm();
        }
        sendResponse({ success: true });
        break;
      }

      case "getNextAlarm": {
        const alarms = await chrome.alarms.getAll();
        const activeAlarms = alarms.filter(
          (a) => a.name === ALARM_NAME || a.name === SNOOZE_ALARM
        );
        if (activeAlarms.length === 0) {
          sendResponse({ scheduledTime: null });
        } else {
          activeAlarms.sort((a, b) => a.scheduledTime - b.scheduledTime);
          sendResponse({ scheduledTime: activeAlarms[0].scheduledTime });
        }
        break;
      }

      case "testNotification": {
        const { enabled } = await chrome.storage.sync.get("enabled");
        if (!enabled) {
          sendResponse({ success: false, reason: "disabled" });
          break;
        }
        await fireNotification();
        sendResponse({ success: true });
        break;
      }

      default:
        sendResponse({ error: "Unknown message type" });
    }
  })();
  return true; // keep channel open for async response
});

// ─── Core Helpers ─────────────────────────────────────────────

async function scheduleAlarm() {
  await chrome.alarms.clear(ALARM_NAME);
  const { enabled, intervalMinutes } = await chrome.storage.sync.get([
    "enabled",
    "intervalMinutes",
  ]);
  if (!enabled) return;
  chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: intervalMinutes,
    periodInMinutes: intervalMinutes,
  });
}

async function logDrink() {
  const { log = [], lastResetDate } = await chrome.storage.local.get([
    "log",
    "lastResetDate",
  ]);
  const { glassML } = await chrome.storage.sync.get("glassML");
  const entry = { ts: Date.now(), ml: glassML || 250 };
  const updated = [...log, entry];
  await chrome.storage.local.set({ log: updated });
}

async function fireNotification() {
  const { log = [] } = await chrome.storage.local.get("log");
  const { glassML, dailyGoalGlasses } = await chrome.storage.sync.get([
    "glassML",
    "dailyGoalGlasses",
  ]);
  const todayCount = log.filter(isToday).length;
  const goal = dailyGoalGlasses || 8;

  // Use absolute chrome-extension:// URL — required by Brave (relative paths fail silently)
  const iconUrl = chrome.runtime.getURL("src/assets/icons/icon128.png");
  const message =
    todayCount < goal
      ? `You've had ${todayCount} of ${goal} glasses today. Keep it up!`
      : `Amazing! You've hit your ${goal}-glass goal today! 🎉`;

  // Always clear existing notification first — Chrome/Brave silently fail if same ID exists
  await chrome.notifications.clear("drinkReminder");

  // Wrap in a Promise so `await fireNotification()` actually waits for creation
  await new Promise((resolve) => {
    chrome.notifications.create(
      "drinkReminder",
      {
        type: "basic",
        iconUrl,
        title: "Time to Hydrate! 💧",
        message,
        buttons: [
          { title: "I Drank Water 💧" },
          { title: "Snooze 10 min ⏰" },
        ],
        requireInteraction: false,
        priority: 0,
      },
      (notifId) => {
        if (chrome.runtime.lastError || !notifId) {
          // Brave fallback: retry without buttons
          chrome.notifications.create(
            "drinkReminder",
            {
              type: "basic",
              iconUrl,
              title: "Time to Hydrate! 💧",
              message,
              requireInteraction: false,
              priority: 0,
            },
            resolve
          );
        } else {
          resolve(notifId);
        }
      }
    );
  });
}

function showToastNotification() {
  chrome.notifications.create("drinkLogged", {
    type: "basic",
    iconUrl: chrome.runtime.getURL("src/assets/icons/icon128.png"),
    title: "Drink Logged! 💧",
    message: "Great job staying hydrated!",
    requireInteraction: false,
    priority: 0,
  });
}

// ─── Date / Streak Helpers ────────────────────────────────────

function getTodayStr() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function isToday(entry) {
  return new Date(entry.ts).toISOString().slice(0, 10) === getTodayStr();
}

async function maybeResetLog() {
  const { lastResetDate, log = [] } = await chrome.storage.local.get([
    "lastResetDate",
    "log",
  ]);
  const today = getTodayStr();
  if (lastResetDate !== today) {
    // Archive yesterday's count for streak before clearing
    const yesterday = getPrevDayStr(today);
    const { streakData = {} } = await chrome.storage.local.get("streakData");
    const { dailyGoalGlasses } = await chrome.storage.sync.get("dailyGoalGlasses");
    const goal = dailyGoalGlasses || 8;
    const yesterdayCount = log.filter(
      (e) => new Date(e.ts).toISOString().slice(0, 10) === lastResetDate
    ).length;
    streakData[lastResetDate] = yesterdayCount >= goal;
    await chrome.storage.local.set({
      log: [],
      lastResetDate: today,
      streakData,
    });
  }
}

function getPrevDayStr(dateStr) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function getStreak() {
  const { streakData = {} } = await chrome.storage.local.get("streakData");
  let streak = 0;
  let day = getPrevDayStr(getTodayStr());
  while (streakData[day] === true) {
    streak++;
    day = getPrevDayStr(day);
  }
  return streak;
}
