async function getFocusDomains() {
  const { focusDomains = [] } =
    await chrome.storage.local.get("focusDomains");
  return focusDomains;
}

async function setFocusDomains(focusDomains) {
  await chrome.storage.local.set({ focusDomains });
}

function renderList(domains) {
  const ul = document.getElementById("list");
  ul.innerHTML = "";
  domains.forEach((d, i) => {
    const li = document.createElement("li");
    li.textContent = d;
    li.onclick = async () => {
      const next = domains.filter((_, idx) => idx !== i);
      await setFocusDomains(next);
      renderList(next);
    };
    ul.appendChild(li);
  });
}

document.getElementById("addBtn").addEventListener("click", async () => {
  const input = document.getElementById("domainInput");
  const domain = input.value.trim();
  if (!domain) return;

  const domains = await getFocusDomains();
  if (!domains.includes(domain)) {
    domains.push(domain);
    await setFocusDomains(domains);
  }
  input.value = "";
  renderList(await getFocusDomains());
});



document.getElementById("addCurrentBtn").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const domain = getDomain(tab?.url || "");

  if (!domain) return; // happens on chrome:// pages

  const domains = await getFocusDomains();
  if (!domains.includes(domain)) {
    domains.push(domain);
    await setFocusDomains(domains);
  }

  renderList(await getFocusDomains());
});


function getDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

async function getSnoozeUntil() {
  const { snoozeUntil = 0 } = await chrome.storage.local.get("snoozeUntil");
  return snoozeUntil;
}

function formatSnoozeStatus(snoozeUntil) {
  if (!snoozeUntil || Date.now() >= snoozeUntil) return "Not snoozed";
  const minsLeft = Math.ceil((snoozeUntil - Date.now()) / 60000);
  return `Snoozed (${minsLeft} min left)`;
}

document.getElementById("snoozeBtn").addEventListener("click", async () => {
  const input = document.getElementById("snoozeInput");
  const minutes = Number(input.value || 7);
  await chrome.runtime.sendMessage({ type: "SNOOZE", minutes });
  const until = await getSnoozeUntil();
  document.getElementById("snoozeStatus").textContent = formatSnoozeStatus(until);
});

document.getElementById("clearSnoozeBtn").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "CLEAR_SNOOZE" });
  document.getElementById("snoozeStatus").textContent = "Not snoozed";
});


async function getReminderState() {
  const { enabled = true, disabledUntil = 0 } =
    await chrome.storage.local.get(["enabled", "disabledUntil"]);
  return { enabled, disabledUntil };
}

function formatUntil(ts) {
  if (!ts || Date.now() >= ts) return "";
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatReminderStatus(enabled, disabledUntil) {
  if (!enabled) return "Reminders are OFF";
  if (disabledUntil && Date.now() < disabledUntil) return `Disabled until ${formatUntil(disabledUntil)}`;
  return "Reminders are ON";
}


(async () => {
  // ---- Focus list initial render
  renderList(await getFocusDomains());

  // ---- Snooze status initial render
  const until = await getSnoozeUntil();
  document.getElementById("snoozeStatus").textContent = formatSnoozeStatus(until);

  // ---- Reminders toggle + disable buttons initial render + wiring
  const { enabled, disabledUntil } = await getReminderState();

  const toggle = document.getElementById("enabledToggle");
  const status = document.getElementById("reminderStatus");

  toggle.checked = enabled;
  status.textContent = formatReminderStatus(enabled, disabledUntil);

  toggle.addEventListener("change", async () => {
    await chrome.runtime.sendMessage({ type: "SET_ENABLED", enabled: toggle.checked });
    const next = await getReminderState();
    status.textContent = formatReminderStatus(next.enabled, next.disabledUntil);
  });

  document.getElementById("disable1hBtn").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "DISABLE_FOR", minutes: 60 });
    const next = await getReminderState();
    status.textContent = formatReminderStatus(next.enabled, next.disabledUntil);
  });

  document.getElementById("disableTodayBtn").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "DISABLE_FOR", minutes: 8 * 60 });
    const next = await getReminderState();
    status.textContent = formatReminderStatus(next.enabled, next.disabledUntil);
  });

  document.getElementById("clearDisabledBtn").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "CLEAR_DISABLED" });
    const next = await getReminderState();
    status.textContent = formatReminderStatus(next.enabled, next.disabledUntil);
  });
})();
