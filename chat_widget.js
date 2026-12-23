(function () {
  const BASE_URL = "https://aos-steam.onrender.com";
  const API_URL = BASE_URL + "/api/chat";
  const REG_URL = BASE_URL + "/api/register-user";
  const STORAGE_KEY = "aos_pc_chat_history";
  const SESSION_KEY = "aos_pc_session_id";
  const USER_KEY = "aos_pc_registered_user";

  const urlParams = new URLSearchParams(window.location.search);
  const urlSource = (urlParams.get("source") || "").toUpperCase();
  const urlHwid = (urlParams.get("hwid") || "").trim();

  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = "web_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8);
    localStorage.setItem(SESSION_KEY, sessionId);
  }

  let savedUser = null;
  try {
    savedUser = JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch (e) {
    savedUser = null;
  }

  let activeSource = urlSource || (savedUser && savedUser.source) || "WEBSITE";
  let activeHwid = urlHwid || (savedUser && savedUser.hwid) || "";

  const wrapper = document.createElement("div");
  wrapper.innerHTML = `
    <button id="aos-toggle-btn" style="position:fixed; bottom:20px; right:20px; background:#2563eb; color:#fff; border:none; border-radius:50px; padding:12px 20px; font-size:15px; font-weight:bold; cursor:pointer; box-shadow:0 4px 14px rgba(0,0,0,0.3); z-index:9998; font-family:sans-serif;">
      💬 Aos_AI Support
    </button>

    <div id="aos-chat-box" style="display:none; position:fixed; bottom:80px; right:20px; width:350px; max-width:90vw; height:480px; background:#111827; color:#f9fafb; border-radius:14px; box-shadow:0 10px 28px rgba(0,0,0,0.45); flex-direction:column; font-family:sans-serif; z-index:9999; overflow:hidden; border:1px solid #374151;">
      <div style="background:#1f2937; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #374151;">
        <div>
          <div style="font-weight:bold; font-size:15px; display:flex; align-items:center; gap:6px;">
            Hermes — Aos_AI
            <span id="aos-user-badge" style="font-size:10px; background:#2563eb; color:#fff; padding:2px 6px; border-radius:6px;">[${activeSource}]</span>
          </div>
          <div style="font-size:11px; color:#10b981;">● Online (24/7 RAG & CRM Support)</div>
        </div>
        <div>
          <button id="aos-clear-btn" title="Clear History" style="background:none; border:1px solid #4b5563; color:#d1d5db; border-radius:4px; padding:2px 6px; cursor:pointer; font-size:11px; margin-right:6px;">Clear</button>
          <button id="aos-close-btn" title="Close" style="background:none; border:none; color:#9ca3af; cursor:pointer; font-size:18px; font-weight:bold;">×</button>
        </div>
      </div>

      <!-- Registration Gate -->
      <div id="aos-reg-panel" style="flex:1; padding:20px; display:flex; flex-direction:column; justify-content:center; gap:10px; background:#111827;">
        <div style="font-size:16px; font-weight:bold; color:#38bdf8;">🔐 Register to Start Chat</div>
        <div style="font-size:12px; color:#9ca3af; line-height:1.4;">
          Support chat aur license/access verification ke liye apna naam aur personal email register karein:
        </div>
        <input id="aos-reg-name" type="text" placeholder="Your Full Name" value="${(savedUser && savedUser.name) || ""}" style="padding:10px 12px; border-radius:8px; border:1px solid #4b5563; background:#1f2937; color:#fff; font-size:13px; outline:none;" />
        <input id="aos-reg-email" type="email" placeholder="Personal Email (e.g. name@gmail.com)" value="${(savedUser && savedUser.email) || ""}" style="padding:10px 12px; border-radius:8px; border:1px solid #4b5563; background:#1f2937; color:#fff; font-size:13px; outline:none;" />
        <input id="aos-reg-hwid" type="text" placeholder="Digital ID (Optional: AQL-...)" value="${activeHwid}" style="padding:10px 12px; border-radius:8px; border:1px solid #4b5563; background:#1f2937; color:#facc15; font-size:13px; outline:none;" />
        <div id="aos-reg-error" style="font-size:12px; color:#f87171; min-height:16px;"></div>
        <button id="aos-reg-submit" style="padding:11px; background:#2563eb; color:#fff; border:none; border-radius:8px; font-weight:bold; font-size:14px; cursor:pointer;">
          Register & Start Chat →
        </button>
      </div>

      <!-- Chat Area -->
      <div id="aos-messages" style="display:none; flex:1; padding:12px; overflow-y:auto; flex-direction:column; gap:10px; font-size:14px; line-height:1.4;"></div>

      <div id="aos-input-bar" style="display:none; border-top:1px solid #374151; padding:10px; background:#1f2937;">
        <input id="aos-input" type="text" placeholder="Ask about Aos_Ai or AqeelOS..." style="flex:1; padding:9px 12px; border-radius:8px; border:1px solid #4b5563; outline:none; background:#111827; color:#fff; font-size:14px;" />
        <button id="aos-send-btn" style="margin-left:8px; padding:9px 16px; background:#2563eb; color:#fff; border:none; border-radius:8px; cursor:pointer; font-weight:bold; font-size:14px;">Send</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrapper);

  const toggleBtn = document.getElementById("aos-toggle-btn");
  const chatBox = document.getElementById("aos-chat-box");
  const closeBtn = document.getElementById("aos-close-btn");
  const clearBtn = document.getElementById("aos-clear-btn");
  const regPanel = document.getElementById("aos-reg-panel");
  const regSubmit = document.getElementById("aos-reg-submit");
  const regError = document.getElementById("aos-reg-error");
  const badgeEl = document.getElementById("aos-user-badge");
  const messagesDiv = document.getElementById("aos-messages");
  const inputBar = document.getElementById("aos-input-bar");
  const inputEl = document.getElementById("aos-input");
  const sendBtn = document.getElementById("aos-send-btn");

  let chatHistory = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

  function renderMessages() {
    messagesDiv.innerHTML = "";
    chatHistory.forEach((msg) => {
      const bubble = document.createElement("div");
      bubble.style.padding = "9px 12px";
      bubble.style.borderRadius = "10px";
      bubble.style.maxWidth = "82%";
      bubble.style.wordWrap = "break-word";
      bubble.style.whiteSpace = "pre-wrap";

      if (msg.sender === "user") {
        bubble.style.background = "#2563eb";
        bubble.style.color = "#fff";
        bubble.style.alignSelf = "flex-end";
      } else {
        bubble.style.background = "#374151";
        bubble.style.color = "#f3f4f6";
        bubble.style.alignSelf = "flex-start";
      }
      bubble.textContent = msg.text;
      messagesDiv.appendChild(bubble);
    });
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  function saveAndRender(sender, text) {
    chatHistory.push({ sender, text });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chatHistory));
    renderMessages();
  }

  function unlockChat() {
    regPanel.style.display = "none";
    messagesDiv.style.display = "flex";
    inputBar.style.display = "flex";
    if (badgeEl && savedUser) {
      badgeEl.textContent = `[${activeSource}]`;
    }
    if (chatHistory.length === 0) {
      let greet = `Salam ${savedUser.name}! Main Hermes hoon (Aos_AI Support).`;
      if (activeHwid) {
        greet += `\nAapki Digital ID (${activeHwid}) register ho gayi hai. License key ya setup ke bare mein poochein!`;
      } else {
        greet += " Aap mujh se Aos_Ai ya AqeelOS ke bare mein kuch bhi pooch sakte hain.";
      }
      saveAndRender("bot", greet);
    } else {
      renderMessages();
    }
  }

  regSubmit.addEventListener("click", async () => {
    const nameVal = document.getElementById("aos-reg-name").value.trim();
    const emailVal = document.getElementById("aos-reg-email").value.trim().toLowerCase();
    const hwidVal = document.getElementById("aos-reg-hwid").value.trim();

    if (!nameVal || !emailVal || !emailVal.includes("@")) {
      regError.textContent = "Please apna sahi naam aur personal email likhein.";
      return;
    }

    regError.textContent = "Registering...";
    regSubmit.disabled = true;

    try {
      const resp = await fetch(REG_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameVal,
          email: emailVal,
          source: activeSource,
          hwid: hwidVal,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.ok) {
        savedUser = { name: nameVal, email: emailVal, source: activeSource, hwid: hwidVal };
        activeHwid = hwidVal;
        localStorage.setItem(USER_KEY, JSON.stringify(savedUser));
        regError.textContent = "";
        unlockChat();
      } else {
        regError.textContent = data.error || "Registration failed. Dobara try karein.";
      }
    } catch (e) {
      regError.textContent = "Render server wake up ho raha hai, 15 second baad dobara click karein.";
    } finally {
      regSubmit.disabled = false;
    }
  });

  async function sendMessage() {
    if (!savedUser || !savedUser.email) return;
    const text = inputEl.value.trim();
    if (!text) return;

    saveAndRender("user", text);
    inputEl.value = "";
    inputEl.disabled = true;
    sendBtn.disabled = true;

    const typingEl = document.createElement("div");
    typingEl.textContent = "Hermes soch raha hai...";
    typingEl.style.fontSize = "12px";
    typingEl.style.color = "#9ca3af";
    typingEl.style.alignSelf = "flex-start";
    messagesDiv.appendChild(typingEl);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          session_id: sessionId,
          email: savedUser.email,
          source: activeSource,
          hwid: activeHwid || savedUser.hwid || "",
        }),
      });

      const data = await response.json();
      typingEl.remove();

      if (response.ok && data.reply) {
        if (data.badges && badgeEl) {
          badgeEl.textContent = data.badges.join(" ");
        }
        saveAndRender("bot", data.reply);
      } else {
        saveAndRender("bot", "Error: " + (data.detail || data.error || "Server response masla"));
      }
    } catch (err) {
      typingEl.remove();
      saveAndRender("bot", "Connection error: Render server sleep mode mein ho sakta hai, 30 second baad dobara try karein.");
    } finally {
      inputEl.disabled = false;
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  toggleBtn.addEventListener("click", () => {
    const isHidden = chatBox.style.display === "none";
    chatBox.style.display = isHidden ? "flex" : "none";
    if (isHidden && savedUser && savedUser.email) inputEl.focus();
  });

  closeBtn.addEventListener("click", () => {
    chatBox.style.display = "none";
  });

  clearBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    chatHistory = [
      { sender: "bot", text: "Chat history clear ho gayi hai. Naya sawal poochein!" },
    ];
    renderMessages();
  });

  sendBtn.addEventListener("click", sendMessage);
  inputEl.addEventListener("keypress", (e) => {
    if (e.key === "Enter") sendMessage();
  });

  if (savedUser && savedUser.email) {
    if (urlHwid && savedUser.hwid !== urlHwid) {
      savedUser.hwid = urlHwid;
      savedUser.source = activeSource;
      localStorage.setItem(USER_KEY, JSON.stringify(savedUser));
    }
    unlockChat();
  }

  if (urlSource === "USB_APP" || urlHwid) {
    chatBox.style.display = "flex";
  }
})();
