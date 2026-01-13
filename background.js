function getDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function isRestrictedUrl(url) {
  return (
    !url ||
    url.startsWith("chrome://") ||
    url.startsWith("edge://") ||
    url.startsWith("about:") ||
    url.startsWith("chrome-extension://") ||
    url.startsWith("https://chrome.google.com/webstore")
  );
}

async function getSettings() {
  const {
    focusDomains = [],
    snoozeUntil = 0,
    enabled = true,
    disabledUntil = 0,
  } = await chrome.storage.local.get([
    "focusDomains",
    "snoozeUntil",
    "enabled",
    "disabledUntil",
  ]);

  return { focusDomains, snoozeUntil, enabled, disabledUntil };
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete") return;
  if (isRestrictedUrl(tab.url)) return;

  const domain = getDomain(tab.url);
  if (!domain) return;

  const { focusDomains, snoozeUntil, enabled, disabledUntil } = await getSettings();

  const isSnoozed = Date.now() < (snoozeUntil || 0);
  const isDisabled = !enabled || Date.now() < (disabledUntil || 0);
  const isFocus = focusDomains.includes(domain);

  // If focus OR snoozed OR disabled → do NOT show overlay
  const blockReminder = isFocus || isSnoozed || isDisabled;

  chrome.tabs.sendMessage(tabId, {
    type: "CHECK_FOCUS",
    focus: blockReminder,
    domain,
    isSnoozed,
    snoozeUntil,
    enabled,
    disabledUntil,
  }).catch(() => {});
});


chrome.runtime.onMessage.addListener(async (msg, sender) => {
  if (msg.type === "CLOSE_ME" && sender.tab?.id) {
    chrome.tabs.remove(sender.tab.id);
    return;
  }

  if (msg.type === "SNOOZE" && typeof msg.minutes === "number") {
    const mins = Math.max(1, Math.min(240, msg.minutes));
    const snoozeUntil = Date.now() + mins * 60 * 1000;
    await chrome.storage.local.set({ snoozeUntil });
    return;
  }

  if (msg.type === "CLEAR_SNOOZE") {
    await chrome.storage.local.set({ snoozeUntil: 0 });
    return;
  }

  // NEW: enable/disable toggle
  if (msg.type === "SET_ENABLED" && typeof msg.enabled === "boolean") {
    await chrome.storage.local.set({ enabled: msg.enabled });
    return;
  }

  // NEW: disable for N minutes
  if (msg.type === "DISABLE_FOR" && typeof msg.minutes === "number") {
    const mins = Math.max(1, Math.min(24 * 60, msg.minutes)); // clamp 1..1440
    const disabledUntil = Date.now() + mins * 60 * 1000;
    await chrome.storage.local.set({ disabledUntil });
    return;
  }

  // NEW: clear disabledUntil
  if (msg.type === "CLEAR_DISABLED") {
    await chrome.storage.local.set({ disabledUntil: 0 });
    return;
  }
});

