// ============================================================
// popup.js — Thin UI Layer
// Water Drink Reminder — all state via message passing
// ============================================================

const CIRCUMFERENCE = 2 * Math.PI * 50; // r=50 → 314.16

// ── DOM refs ─────────────────────────────────────────────────
const btnDrink       = document.getElementById("btnDrink");
const btnTestNotif   = document.getElementById("btnTestNotif");
const ringFill       = document.getElementById("ringFill");
const ringCount      = document.getElementById("ringCount");
const ringGoal       = document.getElementById("ringGoal");
const progressMsg    = document.getElementById("progressMsg");
const streakCount    = document.getElementById("streakCount");
const logList        = document.getElementById("logList");
const toggleEnabled  = document.getElementById("toggleEnabled");
const intervalSelect = document.getElementById("intervalSelect");
const glassSizeSelect= document.getElementById("glassSizeSelect");
const dailyGoalInput = document.getElementById("dailyGoalInput");
const notifWarn      = document.getElementById("notifWarn");
const toast          = document.getElementById("toast");
const countdownWrap  = document.getElementById("countdownWrap");
const countdownDot   = document.getElementById("countdownDot");
const countdownTimer = document.getElementById("countdownTimer");

// ── Init ─────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
  checkNotificationPermission();
  // Populate version from manifest — single source of truth
  const { version } = chrome.runtime.getManifest();
  document.getElementById("appVersion").textContent = `HydroRemind v${version}`;
  await loadState();
  attachListeners();
});

// ── Background Sync ──────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "stateUpdated") {
    loadState();
  }
});

async function loadState() {
  const resp = await sendMsg({ type: "getState" });
  if (!resp) return;
  const { settings, todayLog, streak } = resp;
  renderSettings(settings);
  renderRing(todayLog.length, settings.dailyGoalGlasses);
  renderLog(todayLog, settings.glassML);
  renderStreak(streak);
  await startCountdown(settings.enabled);
}

// ── Render helpers ────────────────────────────────────────────

function renderRing(count, goal) {
  const g = goal || 8;
  const pct = Math.min(count / g, 1);
  const offset = CIRCUMFERENCE * (1 - pct);
  
  ringFill.style.strokeDashoffset = offset;
  ringCount.textContent = count;
  ringGoal.textContent = g;
  
  // Celebration state
  if (count >= g) {
    ringFill.classList.add("success");
    progressMsg.classList.add("success");
  } else {
    ringFill.classList.remove("success");
    progressMsg.classList.remove("success");
  }
  
  progressMsg.textContent = getProgressMsg(count, g);
}

function getProgressMsg(count, goal) {
  if (count === 0)       return "Let's start hydrating! 🌊";
  if (count < goal / 2)  return "Great start, keep going! 💪";
  if (count < goal)      return "Almost there, you've got this! 🌟";
  return                        "Goal smashed! You're a hydration hero! 🎉";
}

function renderLog(logEntries, glassML) {
  if (!logEntries || logEntries.length === 0) {
    logList.innerHTML = '<p class="log-empty">No drinks logged yet.</p>';
    return;
  }
  
  logList.innerHTML = [...logEntries]
    .reverse()
    .map((e, index) => {
      const time = new Date(e.ts).toLocaleTimeString([], {
        hour: "2-digit", minute: "2-digit",
      });
      // Staggered entry animation delay
      const delay = Math.min(index * 0.05, 0.4);
      
      return `
        <div class="log-item" data-ts="${e.ts}" style="animation-delay: ${delay}s">
          <span class="log-time">${time}</span>
          <span class="log-ml">${e.ml || glassML} ml 💧</span>
          <button class="btn-delete" data-ts="${e.ts}" title="Remove this entry" aria-label="Remove drink logged at ${time}">×</button>
        </div>`;
    })
    .join("");
}

function renderSettings(s) {
  toggleEnabled.checked = s.enabled ?? true;
  setSelectValue(intervalSelect, String(s.intervalMinutes || 30));
  setSelectValue(glassSizeSelect, String(s.glassML || 250));
  dailyGoalInput.value = s.dailyGoalGlasses || 8;
}

function renderStreak(streak) {
  streakCount.textContent = streak || 0;
}

function setSelectValue(select, val) {
  const opt = [...select.options].find((o) => o.value === val);
  if (opt) select.value = val;
}

// ── Countdown ─────────────────────────────────────────────────

let _countdownInterval = null;

async function startCountdown(enabled) {
  if (_countdownInterval) clearInterval(_countdownInterval);

  if (!enabled) {
    setCountdownOff();
    return;
  }

  const { scheduledTime } = await sendMsg({ type: "getNextAlarm" });
  if (!scheduledTime) {
    setCountdownOff();
    return;
  }

  function tick() {
    const remaining = Math.max(0, scheduledTime - Date.now());
    const totalSec  = Math.floor(remaining / 1000);
    const hrs  = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    const display = hrs > 0
      ? `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    const warn = totalSec <= 300; // amber under 5 min

    countdownTimer.textContent = display;
    countdownTimer.className   = "countdown-timer" + (warn ? " warn" : "");
    countdownDot.className     = "countdown-dot"   + (warn ? " warn" : "");
    btnTestNotif.classList.remove("off");

    // Alarm has fired — stop ticking
    if (remaining === 0) clearInterval(_countdownInterval);
  }

  tick(); // immediate first paint
  _countdownInterval = setInterval(tick, 1000);
}

function setCountdownOff() {
  countdownTimer.textContent = "Off";
  countdownTimer.className   = "countdown-timer off";
  countdownDot.className     = "countdown-dot off";
  btnTestNotif.classList.add("off");
}

// ── Notification permission ────────────────────────────────────
function checkNotificationPermission() {
  if (typeof Notification !== "undefined" && Notification.permission === "denied") {
    notifWarn.classList.remove("hidden");
    const link = document.getElementById("notifWarnLink");
    if (link) {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: "chrome://settings/content/notifications" }).catch(() => {
          chrome.tabs.create({ url: "chrome://settings" }).catch(() => {});
        });
      });
    }
  }
}

// ── Listeners ─────────────────────────────────────────────────

function attachListeners() {
  // Delete button delegation on log list
  logList.addEventListener("click", async (e) => {
    const btn = e.target.closest(".btn-delete");
    if (!btn) return;
    const ts = Number(btn.dataset.ts);
    if (!ts) return;

    // Animate item out before removing
    const item = btn.closest(".log-item");
    if (item) {
      item.style.transition = "opacity 0.18s ease, transform 0.18s ease";
      item.style.opacity = "0";
      item.style.transform = "translateX(6px)";
      await new Promise((r) => setTimeout(r, 180));
    }

    const resp = await sendMsg({ type: "removeDrink", ts });
    if (!resp?.success) return;

    const { settings } = await sendMsg({ type: "getState" });
    renderRing(resp.todayLog.length, settings.dailyGoalGlasses);
    renderLog(resp.todayLog, settings.glassML);
    renderStreak(resp.streak);
    showToast("Entry removed ✕");
  });

  // Drink button
  btnDrink.addEventListener("click", async () => {
    btnDrink.classList.add("ripple");
    setTimeout(() => btnDrink.classList.remove("ripple"), 400);

    const resp = await sendMsg({ type: "logDrink" });
    if (!resp?.success) return;

    const { settings } = await sendMsg({ type: "getState" });
    renderRing(resp.todayLog.length, settings.dailyGoalGlasses);
    renderLog(resp.todayLog, settings.glassML);
    renderStreak(resp.streak);
    showToast("Drink logged! 💧");
  });

  // Test notification button
  btnTestNotif.addEventListener("click", async () => {
    // If the button looks disabled (has the off class), don't even send the message
    if (btnTestNotif.classList.contains("off")) {
       showToast("Reminders are disabled");
       return;
    }
    const resp = await sendMsg({ type: "testNotification" });
    if (resp?.success) {
      showToast("Test notification sent! 🔔");
    } else if (resp?.reason === "disabled") {
      showToast("Reminders are disabled");
    }
  });

  // Toggle reminders
  toggleEnabled.addEventListener("change", async () => {
    await saveSetting({ enabled: toggleEnabled.checked });
    await startCountdown(toggleEnabled.checked);
  });

  // Interval select
  intervalSelect.addEventListener("change", async () => {
    await saveSetting({ intervalMinutes: Number(intervalSelect.value) });
    // Re-query alarm after background reschedules
    setTimeout(() => startCountdown(toggleEnabled.checked), 300);
  });

  // Glass size select
  glassSizeSelect.addEventListener("change", () => {
    saveSetting({ glassML: Number(glassSizeSelect.value) });
  });

  // Daily goal input (debounced)
  let goalTimer;
  dailyGoalInput.addEventListener("input", () => {
    clearTimeout(goalTimer);
    goalTimer = setTimeout(async () => {
      const val = Math.max(1, Math.min(20, Number(dailyGoalInput.value) || 8));
      dailyGoalInput.value = val;
      await saveSetting({ dailyGoalGlasses: val });
      // Re-render ring with new goal
      const resp = await sendMsg({ type: "getState" });
      if (resp) renderRing(resp.todayLog.length, val);
    }, 600);
  });
}

async function saveSetting(payload) {
  await sendMsg({ type: "updateSettings", payload });
}

// ── Toast ──────────────────────────────────────────────────────
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

// ── Message helper ─────────────────────────────────────────────
function sendMsg(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (resp) => {
      if (chrome.runtime.lastError) {
        console.warn("sendMsg error:", chrome.runtime.lastError.message);
        resolve(null);
      } else {
        resolve(resp);
      }
    });
  });
}
