(function () {
  // Apne Render backend ka sahi URL yahan confirm karein
  const API_URL = "https://onrender.com";
  const STORAGE_KEY = "aos_pc_chat_history";
  const SESSION_KEY = "aos_pc_session_id";

  // Step 3: Unique Session ID (page refresh par bhi same rahega)
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = "web_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8);
    localStorage.setItem(SESSION_KEY, sessionId);
  }

  // Widget UI (Toggle Button + Chat Window)
  const wrapper = document.createElement("div");
  wrapper.innerHTML = `
    <button id="aos-toggle-btn" style="position:fixed; bottom:20px; right:20px; background:#2563eb; color:#fff; border:none; border-radius:50px; padding:12px 20px; font-size:15px; font-weight:bold; cursor:pointer; box-shadow:0 4px 14px rgba(0,0,0,0.3); z-index:9998; font-family:sans-serif;">
      💬 Aos_AI Support
    </button>

    <div id="aos-chat-box" style="display:none; position:fixed; bottom:80px; right:20px; width:350px; max-width:90vw; height:460px; background:#111827; color:#f9fafb; border-radius:14px; box-shadow:0 10px 28px rgba(0,0,0,0.45); flex-direction:column; font-family:sans-serif; z-index:9999; overflow:hidden; border:1px solid #374151;">
      <div style="background:#1f2937; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #374151;">
        <div>
          <div style="font-weight:bold; font-size:15px;">Hermes — Aos_AI</div>
          <div style="font-size:11px; color:#10b981;">● Online (24/7 RAG Support)</div>
        </div>
        <div>
          <button id="aos-clear-btn" title="Clear History" style="background:none; border:1px solid #4b5563; color:#d1d5db; border-radius:4px; padding:2px 6px; cursor:pointer; font-size:11px; margin-right:6px;">Clear</button>
          <button id="aos-close-btn" title="Close" style="background:none; border:none; color:#9ca3af; cursor:pointer; font-size:18px; font-weight:bold;">×</button>
        </div>
      </div>

      <div id="aos-messages" style="flex:1; padding:12px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; font-size:14px; line-height:1.4;"></div>

      <div style="display:flex; border-top:1px solid #374151; padding:10px; background:#1f2937;">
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
  const messagesDiv = document.getElementById("aos-messages");
  const inputEl = document.getElementById("aos-input");
  const sendBtn = document.getElementById("aos-send-btn");

  // Purani chat history load karein
  let chatHistory = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (chatHistory.length === 0) {
    chatHistory.push({
      sender: "bot",
      text: "Salam! Main Hermes hoon (Aos_AI Support). Aap mujh se Aos_Ai ya AqeelOS ke bare mein kuch bhi pooch sakte hain.",
    });
  }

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

  async function sendMessage() {
    const text = inputEl.value.trim();
    if (!text) return;

    saveAndRender("user", text);
    inputEl.value = "";
    inputEl.disabled = true;
    sendBtn.disabled = true;

    // Typing indicator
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
        body: JSON.stringify({ message: text, session_id: sessionId }),
      });

      const data = await response.json();
      typingEl.remove();

      if (response.ok && data.reply) {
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

  // Events
  toggleBtn.addEventListener("click", () => {
    const isHidden = chatBox.style.display === "none";
    chatBox.style.display = isHidden ? "flex" : "none";
    if (isHidden) inputEl.focus();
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

  renderMessages();
})();
