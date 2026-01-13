

let overlay;



function removeOverlay() {
  if (overlay) overlay.remove();
  overlay = null;
}

function showOverlay(domain) {
  removeOverlay();

  // host element
  overlay = document.createElement("div");
  overlay.style.position = "fixed";
  overlay.style.bottom = "18px";
  overlay.style.right = "18px";
  overlay.style.zIndex = "2147483647";
  overlay.style.colorScheme = "light";
  document.documentElement.appendChild(overlay);

  const shadow = overlay.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .card {
        font-family: Arial, sans-serif;
        font-size: 14px;
        color: #111;
        background: #fff;
        border: 1px solid #ddd;
        border-radius: 14px;
        padding: 12px;
        box-shadow: 0 8px 20px rgba(0,0,0,0.18);
        width: 300px;
      }
      .msg { font-size: 13px; margin-bottom: 10px; line-height: 1.35; }
      .row { display: flex; gap: 8px; }
      button {
        flex: 1;
        padding: 8px 10px;
        border-radius: 10px;
        cursor: pointer;
        border: 1px solid #ccc;
        background: #fff;
        color: #111;
      }
      #ft-continue {
        background: #111;
        color: #fff;
        border: none;
      }

      .focus-domain{
  font-weight: 800;
  padding: 0 6px;
  border-radius: 8px;
  background: rgba(255, 200, 0, 0.25);
  outline: 2px solid rgba(255, 170, 0, 0.55);
  display: inline-block;
  animation: pop 900ms ease-in-out infinite;
}

@keyframes pop {
  0%   { transform: translateY(0) scale(1);   filter: drop-shadow(0 0 0 rgba(255,170,0,0)); }
  40%  { transform: translateY(-2px) scale(1.06); filter: drop-shadow(0 6px 10px rgba(255,170,0,0.55)); }
  100% { transform: translateY(0) scale(1);   filter: drop-shadow(0 0 0 rgba(255,170,0,0)); }
}
    </style>

    <div class="card">
      <div class="msg">
        This site <span class="focus-domain">${domain}</span> isn’t in your Focus list. Continue?
     </div>

      <div class="row">
        <button id="ft-continue">Continue</button>
        <button id="ft-snooze">Snooze 7m</button>
        <button id="ft-close">Close tab</button>
        <div style="flex: 1">
        </div>
      </div>
    </div>
  `;
  shadow.querySelector("#ft-continue").addEventListener("click", removeOverlay);

  shadow.querySelector("#ft-snooze").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "SNOOZE", minutes: 7 });
    removeOverlay();
  });

  shadow.querySelector("#ft-close").addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "CLOSE_ME" });
  });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "CHECK_FOCUS") {
    if (msg.focus) {
      removeOverlay();
      return;
    }
    setTimeout(() => {
      showOverlay(msg.domain);
    }, 3000);
  }
});
