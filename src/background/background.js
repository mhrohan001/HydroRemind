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

// ─── Settings Helper ─────────────────────────────────────────
async function getSettings() {
  const data = await chrome.storage.sync.get([
    "enabled",
    "intervalMinutes",
    "glassML",
    "dailyGoalGlasses",
  ]);
  return {
    enabled: data.enabled ?? DEFAULT_SETTINGS.enabled,
    intervalMinutes: data.intervalMinutes ?? DEFAULT_SETTINGS.intervalMinutes,
    glassML: data.glassML ?? DEFAULT_SETTINGS.glassML,
    dailyGoalGlasses: data.dailyGoalGlasses ?? DEFAULT_SETTINGS.dailyGoalGlasses,
  };
}

// ─── Badge Helper ────────────────────────────────────────────
async function updateBadge(todayCount, goal) {
  try {
    const { enabled } = await getSettings();
    if (!enabled) {
      await chrome.action.setBadgeText({ text: "" });
      return;
    }
    const g = goal || 8;
    const text = `${todayCount}/${g}`;
    await chrome.action.setBadgeText({ text });
    if (todayCount >= g) {
      await chrome.action.setBadgeBackgroundColor({ color: "#10B981" }); // Emerald green
    } else {
      await chrome.action.setBadgeBackgroundColor({ color: "#0EA5E9" }); // Water blue
    }
  } catch (err) {
    console.error("updateBadge error:", err);
  }
}

async function refreshBadge() {
  const { dailyGoalGlasses } = await getSettings();
  const { log = [] } = await chrome.storage.local.get("log");
  const todayCount = log.filter(isToday).length;
  await updateBadge(todayCount, dailyGoalGlasses);
}

// ─── Install / Startup ───────────────────────────────────────
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") {
    await chrome.storage.sync.set(DEFAULT_SETTINGS);
    await chrome.storage.local.set({ log: [], lastResetDate: getTodayStr() });
  }
  await maybeResetLog();
  await scheduleAlarm();
  await refreshBadge();
});

chrome.runtime.onStartup.addListener(async () => {
  await maybeResetLog();
  const { enabled } = await getSettings();
  if (enabled) await scheduleAlarm();
  await refreshBadge();
});

// ─── Alarm Handler ───────────────────────────────────────────
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME || alarm.name === SNOOZE_ALARM) {
    await maybeResetLog();
    const { enabled } = await getSettings();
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
        priority: 0,
      });
    }

    // Clear the reminder after actions complete
    chrome.notifications.clear("drinkReminder");

    // Refresh badge & tell popup to refresh if open
    await refreshBadge();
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
        const settings = await getSettings();
        const { log } = await chrome.storage.local.get("log");
        const todayLog = (log || []).filter(isToday);
        const streak = await getStreak();
        await updateBadge(todayLog.length, settings.dailyGoalGlasses);
        sendResponse({ settings, todayLog, streak });
        break;
      }

      case "logDrink": {
        await logDrink();
        const settings = await getSettings();
        const { log } = await chrome.storage.local.get("log");
        const todayLog = (log || []).filter(isToday);
        const streak = await getStreak();
        await updateBadge(todayLog.length, settings.dailyGoalGlasses);
        sendResponse({ success: true, todayLog, streak });
        break;
      }

      case "removeDrink": {
        const { ts } = msg;
        const { log: currentLog = [] } = await chrome.storage.local.get("log");
        const filtered = currentLog.filter((e) => e.ts !== ts);
        await chrome.storage.local.set({ log: filtered });
        const settings = await getSettings();
        const todayLogAfter = filtered.filter(isToday);
        const streakAfter = await getStreak();
        await updateBadge(todayLogAfter.length, settings.dailyGoalGlasses);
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
        await refreshBadge();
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
        const { enabled } = await getSettings();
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
  const { enabled, intervalMinutes } = await getSettings();
  if (!enabled) return;
  chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: intervalMinutes,
    periodInMinutes: intervalMinutes,
  });
}

async function logDrink() {
  const { log = [] } = await chrome.storage.local.get("log");
  const { glassML } = await getSettings();
  const entry = { ts: Date.now(), ml: glassML };
  const updated = [...log, entry];
  await chrome.storage.local.set({ log: updated });
}

async function fireNotification() {
  const { log = [] } = await chrome.storage.local.get("log");
  const { dailyGoalGlasses } = await getSettings();
  const todayCount = log.filter(isToday).length;
  const goal = dailyGoalGlasses || 8;

  // Use absolute chrome-extension:// URL — required by Brave
  const iconUrl = chrome.runtime.getURL("src/assets/icons/icon128.png");
  const message =
    todayCount < goal
      ? `You've had ${todayCount} of ${goal} glasses today. Keep it up!`
      : `Amazing! You've hit your ${goal}-glass goal today! 🎉`;

  await chrome.notifications.clear("drinkReminder");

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

function getPrevDayStr(dateStr) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function getNextDayStr(dateStr) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

async function maybeResetLog() {
  const { lastResetDate, log = [] } = await chrome.storage.local.get([
    "lastResetDate",
    "log",
  ]);
  const today = getTodayStr();

  if (lastResetDate && lastResetDate !== today) {
    const { streakData = {} } = await chrome.storage.local.get("streakData");
    const { dailyGoalGlasses } = await getSettings();
    const goal = dailyGoalGlasses || 8;

    // Archive lastResetDate count
    const lastCount = log.filter(
      (e) => new Date(e.ts).toISOString().slice(0, 10) === lastResetDate
    ).length;
    streakData[lastResetDate] = lastCount >= goal;

    // Fill in intermediate missed days if any
    let current = getNextDayStr(lastResetDate);
    while (current < today) {
      streakData[current] = false;
      current = getNextDayStr(current);
    }

    await chrome.storage.local.set({
      log: [],
      lastResetDate: today,
      streakData,
    });
  } else if (!lastResetDate) {
    await chrome.storage.local.set({ lastResetDate: today });
  }
  await refreshBadge();
}

async function getStreak() {
  const { streakData = {}, log = [] } = await chrome.storage.local.get([
    "streakData",
    "log",
  ]);
  const { dailyGoalGlasses } = await getSettings();
  const todayCount = log.filter(isToday).length;
  const goal = dailyGoalGlasses || 8;
  const todayAchieved = todayCount >= goal;

  let streak = 0;
  let day = getTodayStr();

  if (todayAchieved) {
    streak++;
    day = getPrevDayStr(day);
  } else {
    day = getPrevDayStr(day);
  }

  while (streakData[day] === true) {
    streak++;
    day = getPrevDayStr(day);
  }
  return streak;
}
