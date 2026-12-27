// ============================================================================
// 4_online_net.js - RO 單機小黑窗 Online 連線模組 (Google綁定 + 雲端存檔 + 世界聊天 + 真人拍賣)
// ============================================================================
(function () {
  var firebaseConfig = {
    apiKey: "AIzaSyD2prU8zjQxlddGQmzHapS1GsF9KRi8btM",
    authDomain: "blackbox-online." + "firebaseapp.com",
    databaseURL: "https://" + "blackbox-online-default-rtdb." + "asia-southeast1." + "firebasedatabase.app",
    projectId: "blackbox-online",
    storageBucket: "blackbox-online.firebasestorage.app",
    messagingSenderId: "656366248657",
    appId: "1:656366248657:web:ce75c4e2156aca97575bf0",
    measurementId: "G-WWMB56621C"
  };

  if (typeof firebase === "undefined") {
    console.warn("[RO Online] Firebase SDK 尚未載入，維持單機模式。");
    return;
  }

  var app = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
  var auth = firebase.auth();
  var db = firebase.database();

  var NET = {
    uid: null,
    user: null,
    isGoogle: false,
    email: "",
    connected: false,
    nick: localStorage.getItem("ro_online_nick") || "",
    chatMsgs: [],
    marketItems: {},
    myEarnings: 0,
    unseenChat: 0,
    chatOpen: false,
    cloudMeta: null
  };
  window.RO_NET = NET;

  function el(tag, css, txt) {
    var node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (txt != null) node.textContent = String(txt);
    return node;
  }

  function getPlayerNick() {
    if (NET.nick && NET.nick.trim()) return NET.nick.trim().slice(0, 14);
    if (typeof state !== "undefined" && Array.isArray(state.chars) && state.chars[0] && state.chars[0].name) {
      return state.chars[0].name.slice(0, 14);
    }
    return "冒險者_" + (NET.uid ? NET.uid.slice(0, 4) : "0000");
  }

  function fmtZ(n) {
    if (typeof fmtZeny === "function") return fmtZeny(n);
    return Number(n || 0).toLocaleString() + "z";
  }

  // ==================== 1. 登入狀態與監聽器綁定 ====================
  var boundUid = null;

  auth.onAuthStateChanged(function (user) {
    if (!user) {
      auth.signInAnonymously().catch(function (err) {
        console.error("[RO Online] 匿名登入失敗:", err);
      });
      return;
    }
    NET.user = user;
    NET.uid = user.uid;
    NET.connected = true;
    NET.isGoogle = !user.isAnonymous;
    NET.email = user.email || "";

    if (user.displayName && !localStorage.getItem("ro_online_nick")) {
      NET.nick = user.displayName.slice(0, 14);
      localStorage.setItem("ro_online_nick", NET.nick);
    }

    updateStatusBadge();
    if (document.getElementById("ro-account-modal")) renderAccountModalBody();

    if (boundUid !== user.uid) {
      if (boundUid) {
        db.ref("player_earnings/" + boundUid).off();
        db.ref("cloud_saves/" + boundUid + "/meta").off();
      }
      boundUid = user.uid;
      initRealtimeListeners();
    }
  });

  function initRealtimeListeners() {
    db.ref("world_chat").off();
    db.ref("world_chat").limitToLast(40).on("value", function (snap) {
      var val = snap.val() || {};
      var arr = Object.keys(val).map(function (k) {
        return Object.assign({ id: k }, val[k]);
      }).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });

      var prevLastId = NET.chatMsgs.length ? NET.chatMsgs[NET.chatMsgs.length - 1].id : null;
      var newLastId = arr.length ? arr[arr.length - 1].id : null;
      NET.chatMsgs = arr;

      if (!NET.chatOpen && newLastId && newLastId !== prevLastId && prevLastId !== null) {
        NET.unseenChat++;
      }
      renderChatWindow();
    });

    db.ref("real_market").off();
    db.ref("real_market").on("value", function (snap) {
      NET.marketItems = snap.val() || {};
      if (document.getElementById("ro-real-market-modal")) renderRealMarketBody();
    });

    db.ref("player_earnings/" + NET.uid).on("value", function (snap) {
      NET.myEarnings = Number(snap.val() || 0);
      updateStatusBadge();
      if (document.getElementById("ro-real-market-modal")) renderRealMarketBody();
    });

    db.ref("cloud_saves/" + NET.uid + "/meta").on("value", function (snap) {
      NET.cloudMeta = snap.val() || null;
      if (document.getElementById("ro-account-modal")) renderAccountModalBody();
    });
  }

  // ==================== 2. 右下角連線懸浮工具列 ====================
  function injectOnlineBar() {
    if (document.getElementById("ro-online-floating-bar")) return;
    var bar = el("div", "position:fixed;right:14px;bottom:14px;z-index:9990;display:flex;gap:6px;align-items:center;font-family:sans-serif;flex-wrap:wrap;justify-content:flex-end;");
    bar.id = "ro-online-floating-bar";

    var accBtn = el("button", "background:#3b0764;color:#e9d5ff;border:1px solid #c084fc;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:bold;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,0.5);", "🔑 綁定Google/雲端");
    accBtn.id = "ro-btn-account";
    accBtn.onclick = openAccountModal;

    var rmBtn = el("button", "background:#1e3a8a;color:#facc15;border:1px solid #60a5fa;border-radius:6px;padding:6px 11px;font-size:12px;font-weight:bold;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,0.5);");
    rmBtn.id = "ro-btn-real-market";
    rmBtn.appendChild(document.createTextNode("🌐 真人拍賣行 "));
    var earnDot = el("span", "display:none;background:#ef4444;color:#fff;border-radius:99px;padding:1px 5px;font-size:10px;margin-left:3px;", "領錢");
    earnDot.id = "ro-earn-dot";
    rmBtn.appendChild(earnDot);
    rmBtn.onclick = openRealMarketModal;

    var chatBtn = el("button", "background:#064e3b;color:#6ee7b7;border:1px solid #34d399;border-radius:6px;padding:6px 11px;font-size:12px;font-weight:bold;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,0.5);");
    chatBtn.id = "ro-btn-world-chat";
    chatBtn.appendChild(document.createTextNode("💬 世界頻道 "));
    var chatBadge = el("span", "display:none;background:#ef4444;color:#fff;border-radius:99px;padding:1px 5px;font-size:10px;margin-left:3px;", "0");
    chatBadge.id = "ro-chat-badge";
    chatBtn.appendChild(chatBadge);
    chatBtn.onclick = toggleChatWindow;

    bar.append(accBtn, rmBtn, chatBtn);
    document.body.appendChild(bar);
    updateStatusBadge();
  }

  function updateStatusBadge() {
    var accBtn = document.getElementById("ro-btn-account");
    if (accBtn) {
      accBtn.textContent = NET.isGoogle ? ("✅ Google雲端 (" + getPlayerNick() + ")") : "🔑 綁定Google/雲端";
      accBtn.style.background = NET.isGoogle ? "#14532d" : "#3b0764";
      accBtn.style.borderColor = NET.isGoogle ? "#4ade80" : "#c084fc";
    }
    var dot = document.getElementById("ro-earn-dot");
    if (dot) dot.style.display = NET.myEarnings > 0 ? "inline-block" : "none";
    var badge = document.getElementById("ro-chat-badge");
    if (badge) {
      badge.style.display = NET.unseenChat > 0 ? "inline-block" : "none";
      badge.textContent = String(NET.unseenChat);
    }
  }

  // ==================== 3. Google 帳號綁定與雲端存檔視窗 ====================
  function openAccountModal() {
    var modal = document.getElementById("ro-account-modal");
    if (modal) { modal.remove(); return; }
    modal = el("div", "position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:9996;display:flex;align-items:center;justify-content:center;padding:12px;font-family:sans-serif;");
    modal.id = "ro-account-modal";
    modal.onclick = function (e) { if (e.target === modal) modal.remove(); };

    var panel = el("div", "background:#0f172a;border:1px solid #c084fc;border-radius:8px;width:520px;max-width:96vw;max-height:86vh;display:flex;flex-direction:column;color:#e2e8f0;overflow:hidden;");
    var head = el("div", "background:#3b0764;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#f3e8ff;font-size:13px;");
    head.appendChild(el("span", "", "🔑 帳號綁定與跨裝置雲端存檔"));
    var closeBtn = el("button", "background:#dc2626;color:#fff;border:none;border-radius:4px;padding:2px 8px;cursor:pointer;font-weight:bold;", "✖ 關閉");
    closeBtn.onclick = function () { modal.remove(); };
    head.appendChild(closeBtn);

    var body = el("div", "padding:12px;overflow-y:auto;font-size:12px;line-height:1.6;");
    body.id = "ro-acc-body";

    panel.append(head, body);
    modal.appendChild(panel);
    document.body.appendChild(modal);
    renderAccountModalBody();
  }

  function renderAccountModalBody() {
    var body = document.getElementById("ro-acc-body");
    if (!body) return;
    body.innerHTML = "";

    var isFileProto = (window.location.protocol === "file:");
    var metaStr = NET.cloudMeta && NET.cloudMeta.updatedAt
      ? (new Date(NET.cloudMeta.updatedAt).toLocaleString() + "｜角色1 Lv." + (NET.cloudMeta.c0Lv || 1) + "｜Zeny: " + fmtZ(NET.cloudMeta.zeny || 0))
      : "尚無雲端存檔紀錄";

    var infoBox = el("div", "background:#1e293b;border:1px solid #334155;border-radius:6px;padding:10px;margin-bottom:10px;");
    infoBox.appendChild(el("div", "", "連線狀態：" + (NET.connected ? "● 已連線至新加坡伺服器" : "● 連線中...")));
    infoBox.appendChild(el("div", "", "目前身分：" + (NET.isGoogle ? ("Google 正式帳號 (" + NET.email + ")") : ("訪客模式 (UID: " + (NET.uid || "").slice(0, 8) + "...)"))));
    infoBox.appendChild(el("div", "", "雲端存檔：" + metaStr));
    body.appendChild(infoBox);

    if (isFileProto) {
      var warn = el("div", "background:#451a03;border:1px solid #f59e0b;color:#fde68a;border-radius:6px;padding:8px 10px;margin-bottom:10px;font-size:11px;",
        "⚠️ 目前為本機檔案模式 (file://)，瀏覽器不支援彈出 Google 登入視窗。請透過 GitHub Pages 網址開啟即可綁定 Google 帳號！");
      body.appendChild(warn);
    }

    if (!NET.isGoogle) {
      var authBox = el("div", "display:flex;flex-direction:column;gap:8px;margin-bottom:12px;");
      var linkBtn = el("button", "background:#2563eb;color:#fff;border:1px solid #60a5fa;border-radius:6px;padding:8px;font-weight:bold;cursor:pointer;font-size:13px;", "🔗 將目前進度升級綁定至 Google 帳號 (推薦)");
      linkBtn.onclick = function () {
        var provider = new firebase.auth.GoogleAuthProvider();
        auth.currentUser.linkWithPopup(provider).then(function (res) {
          alert("✅ 成功綁定 Google 帳號：" + (res.user.email || "") + "！");
          uploadCloudSave(true);
          renderAccountModalBody();
        }).catch(function (err) {
          if (err && err.code === "auth/credential-already-in-use") {
            alert("⚠️ 這個 Google 帳號之前已經綁定過進度了！請改按下方「📲 直接登入 Google 讀取進度」。");
          } else {
            alert("綁定失敗：" + (err.message || err));
          }
        });
      };

      var loginBtn = el("button", "background:#334155;color:#e2e8f0;border:1px solid #64748b;border-radius:6px;padding:7px;font-weight:bold;cursor:pointer;font-size:12px;", "📲 我已在別台裝置綁定過，直接登入 Google 讀取進度");
      loginBtn.onclick = function () {
        var provider = new firebase.auth.GoogleAuthProvider();
        auth.signInWithPopup(provider).then(function (res) {
          alert("✅ 已登入 Google 帳號：" + (res.user.email || "") + "！請點擊下方「📥 從雲端下載覆蓋本機」。");
          renderAccountModalBody();
        }).catch(function (err) {
          alert("登入失敗：" + (err.message || err));
        });
      };
      authBox.append(linkBtn, loginBtn);
      body.appendChild(authBox);
    } else {
      var outRow = el("div", "display:flex;justify-content:flex-end;margin-bottom:10px;");
      var outBtn = el("button", "background:#475569;color:#fff;border:none;border-radius:4px;padding:4px 10px;cursor:pointer;font-size:11px;", "登出 Google 帳號");
      outBtn.onclick = function () {
        if (!confirm("確定登出 Google 帳號並切回訪客模式嗎？")) return;
        auth.signOut().then(function () { renderAccountModalBody(); });
      };
      outRow.appendChild(outBtn);
      body.appendChild(outRow);
    }

    var saveRow = el("div", "border-top:1px solid #334155;padding-top:10px;display:flex;gap:8px;");
    var upBtn = el("button", "flex:1;background:#059669;color:#fff;border:1px solid #34d399;border-radius:6px;padding:8px;font-weight:bold;cursor:pointer;", "☁️ 上傳本機進度至雲端");
    upBtn.onclick = function () { uploadCloudSave(false); };
    var dnBtn = el("button", "flex:1;background:#d97706;color:#fff;border:1px solid #fbbf24;border-radius:6px;padding:8px;font-weight:bold;cursor:pointer;", "📥 從雲端下載覆蓋本機");
    dnBtn.onclick = downloadCloudSave;
    saveRow.append(upBtn, dnBtn);
    body.appendChild(saveRow);
  }

  function uploadCloudSave(silent) {
    if (!NET.connected || !NET.uid || typeof state === "undefined") {
      if (!silent) alert("尚未連線至伺服器！");
      return;
    }
    if (typeof saveAll === "function") saveAll();
    var rawJson = localStorage.getItem("ro_idle_v4") || JSON.stringify(state);
    var meta = {
      updatedAt: firebase.database.ServerValue.TIMESTAMP,
      nick: getPlayerNick(),
      zeny: state.zeny || 0,
      c0Lv: (state.chars && state.chars[0] && state.chars[0].baseLv) || 1
    };
    db.ref("cloud_saves/" + NET.uid).set({ meta: meta, raw: rawJson }).then(function () {
      if (!silent) alert("☁️ 雲端存檔上傳成功！換手機或新電腦登入同一帳號即可一鍵下載繼承。");
    }).catch(function (err) {
      if (!silent) alert("上傳失敗：" + (err.message || err));
    });
  }

  function downloadCloudSave() {
    if (!NET.connected || !NET.uid) { alert("尚未連線至伺服器！"); return; }
    db.ref("cloud_saves/" + NET.uid + "/raw").once("value").then(function (snap) {
      var raw = snap.val();
      if (!raw) { alert("此帳號在雲端還沒有任何存檔紀錄！"); return; }
      if (!confirm("⚠️ 確定要用雲端存檔覆蓋目前瀏覽器的本機進度嗎？（確認後將自動重新整理頁面）")) return;
      if (typeof stopAll === "function") stopAll();
      localStorage.setItem("ro_idle_v4", raw);
      location.reload();
    }).catch(function (err) {
      alert("下載失敗：" + (err.message || err));
    });
  }
  // ==================== 4. 全服世界頻道聊天室 UI ====================
  function toggleChatWindow() {
    var box = document.getElementById("ro-world-chat-box");
    if (box) {
      NET.chatOpen = !NET.chatOpen;
      box.style.display = NET.chatOpen ? "flex" : "none";
      if (NET.chatOpen) {
        NET.unseenChat = 0;
        updateStatusBadge();
        renderChatWindow();
      }
      return;
    }

    NET.chatOpen = true;
    NET.unseenChat = 0;
    updateStatusBadge();

    box = el("div", "position:fixed;right:14px;bottom:52px;width:340px;max-width:92vw;height:360px;background:#0f172a;border:1px solid #34d399;border-radius:8px;z-index:9991;display:flex;flex-direction:column;box-shadow:0 8px 24px rgba(0,0,0,0.75);font-size:12px;color:#e2e8f0;");
    box.id = "ro-world-chat-box";

    var head = el("div", "background:#064e3b;padding:6px 10px;border-radius:7px 7px 0 0;display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#6ee7b7;");
    head.appendChild(el("span", "", "🌐 全服世界頻道 (Online)"));
    var rightBtns = el("div", "display:flex;gap:6px;align-items:center;");
    var nickBtn = el("button", "background:#047857;color:#fff;border:1px solid #6ee7b7;border-radius:4px;padding:1px 6px;font-size:11px;cursor:pointer;", "改暱稱");
    nickBtn.onclick = function () {
      var n = prompt("請輸入全服顯示暱稱（最多14字）：", getPlayerNick());
      if (n && n.trim()) {
        NET.nick = n.trim().slice(0, 14);
        localStorage.setItem("ro_online_nick", NET.nick);
        updateStatusBadge();
        renderChatWindow();
      }
    };
    var closeBtn = el("button", "background:transparent;color:#fff;border:none;font-size:14px;cursor:pointer;", "✖");
    closeBtn.onclick = toggleChatWindow;
    rightBtns.append(nickBtn, closeBtn);
    head.appendChild(rightBtns);

    var list = el("div", "flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:5px;line-height:1.45;");
    list.id = "ro-chat-list";

    var foot = el("div", "padding:6px;border-top:1px solid #1e293b;display:flex;gap:4px;background:#1e293b;border-radius:0 0 7px 7px;");
    var inp = el("input", "flex:1;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:4px;padding:4px 6px;font-size:12px;");
    inp.type = "text";
    inp.maxLength = 100;
    inp.placeholder = "輸入全服聊天訊息...";

    var sendFn = function () {
      var txt = inp.value.trim();
      if (!txt) return;
      if (!NET.connected || !NET.uid) { alert("尚未連線至伺服器，請稍候再試！"); return; }
      inp.value = "";
      db.ref("world_chat").push({
        uid: NET.uid,
        nick: getPlayerNick(),
        text: txt.slice(0, 100),
        sys: false,
        ts: firebase.database.ServerValue.TIMESTAMP
      });
    };
    var sendBtn = el("button", "background:#10b981;color:#052e16;border:none;border-radius:4px;padding:4px 10px;font-weight:bold;cursor:pointer;", "發送");
    sendBtn.onclick = sendFn;
    inp.onkeydown = function (e) { if (e.key === "Enter") sendFn(); };

    foot.append(inp, sendBtn);
    box.append(head, list, foot);
    document.body.appendChild(box);
    renderChatWindow();
  }

  function renderChatWindow() {
    updateStatusBadge();
    var list = document.getElementById("ro-chat-list");
    if (!list) return;
    list.innerHTML = "";
    NET.chatMsgs.forEach(function (m) {
      var d = m.ts ? new Date(m.ts) : new Date();
      var tStr = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      if (m.sys) {
        list.appendChild(el("div", "background:#422006;border:1px solid #ca8a04;color:#fde047;padding:3px 6px;border-radius:4px;font-size:11px;", "📢 [" + tStr + "] " + (m.text || "")));
      } else {
        var row = el("div", "");
        row.appendChild(el("span", "color:#64748b;font-size:10px;", "[" + tStr + "] "));
        var isMe = m.uid === NET.uid;
        row.appendChild(el("strong", "color:" + (isMe ? "#38bdf8" : "#4ade80") + ";", (m.nick || "無名") + "："));
        row.appendChild(el("span", "", m.text || ""));
        list.appendChild(row);
      }
    });
    list.scrollTop = list.scrollHeight;
  }

  window.sendWorldBroadcast = function (msg) {
    if (!NET.connected || !NET.uid || !msg) return;
    db.ref("world_chat").push({
      uid: NET.uid,
      nick: getPlayerNick(),
      text: String(msg).slice(0, 140),
      sys: true,
      ts: firebase.database.ServerValue.TIMESTAMP
    });
  };
  // ==================== 5. 真人跨服拍賣行 ====================
  function openRealMarketModal() {
    var modal = document.getElementById("ro-real-market-modal");
    if (modal) { modal.remove(); return; }
    modal = el("div", "position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:9995;display:flex;align-items:center;justify-content:center;padding:12px;font-family:sans-serif;");
    modal.id = "ro-real-market-modal";
    modal.onclick = function (e) { if (e.target === modal) modal.remove(); };

    var panel = el("div", "background:#0f172a;border:1px solid #60a5fa;border-radius:8px;width:760px;max-width:96vw;max-height:86vh;display:flex;flex-direction:column;color:#e2e8f0;overflow:hidden;");
    var head = el("div", "background:#1e3a8a;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#facc15;font-size:13px;");
    head.appendChild(el("span", "", "🌐 全服真人玩家拍賣行（即時連線交易）"));
    var closeBtn = el("button", "background:#dc2626;color:#fff;border:none;border-radius:4px;padding:2px 8px;cursor:pointer;font-weight:bold;", "✖ 關閉");
    closeBtn.onclick = function () { modal.remove(); };
    head.appendChild(closeBtn);

    var body = el("div", "padding:10px;overflow-y:auto;flex:1;font-size:12px;");
    body.id = "ro-rm-body";

    panel.append(head, body);
    modal.appendChild(panel);
    document.body.appendChild(modal);
    renderRealMarketBody();
  }

  function renderRealMarketBody() {
    var body = document.getElementById("ro-rm-body");
    if (!body) return;
    body.innerHTML = "";

    var myZeny = (typeof state !== "undefined" && state.zeny) || 0;
    var keys = Object.keys(NET.marketItems || {}).sort(function (a, b) {
      return (NET.marketItems[b].ts || 0) - (NET.marketItems[a].ts || 0);
    });

    var topBar = el("div", "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;background:#1e293b;border:1px solid #334155;border-radius:6px;padding:8px;margin-bottom:8px;");
    var statTxt = el("div", "");
    statTxt.appendChild(document.createTextNode("持有 Zeny："));
    statTxt.appendChild(el("strong", "color:#facc15;", fmtZ(myZeny)));
    statTxt.appendChild(document.createTextNode(" ｜ 拍賣待領收益："));
    statTxt.appendChild(el("strong", "color:#4ade80;", fmtZ(NET.myEarnings)));

    var btnGroup = el("div", "display:flex;gap:6px;");
    if (NET.myEarnings > 0) {
      var claimBtn = el("button", "background:#16a34a;color:#fff;border:1px solid #4ade80;border-radius:4px;padding:4px 9px;font-weight:bold;cursor:pointer;", "💰 一鍵領取收益 (" + fmtZ(NET.myEarnings) + ")");
      claimBtn.onclick = claimMyEarnings;
      btnGroup.appendChild(claimBtn);
    }
    var sellPanel = el("div", "display:none;background:#172554;border:1px solid #3b82f6;border-radius:6px;padding:8px;margin-bottom:10px;");
    var openSellBtn = el("button", "background:#2563eb;color:#fff;border:1px solid #60a5fa;border-radius:4px;padding:4px 9px;font-weight:bold;cursor:pointer;", "➕ 上架倉庫裝備 / 卡片");
    openSellBtn.onclick = function () { toggleSellPanel(sellPanel); };
    btnGroup.appendChild(openSellBtn);

    topBar.append(statTxt, btnGroup);
    body.append(topBar, sellPanel);

    if (keys.length === 0) {
      body.appendChild(el("div", "text-align:center;color:#94a3b8;padding:24px;", "目前全服拍賣行尚無玩家上架商品，快成為第一位賣家吧！"));
      return;
    }

    var listWrap = el("div", "display:flex;flex-direction:column;gap:6px;");
    keys.forEach(function (id) {
      var it = NET.marketItems[id];
      if (!it) return;
      var isMine = it.sellerUid === NET.uid;
      var row = el("div", "display:flex;justify-content:space-between;align-items:center;gap:8px;background:#1e293b;border:1px solid #334155;border-radius:5px;padding:6px 8px;");

      var left = el("div", "");
      var titleLine = el("div", "");
      var badge = el("span", it.kind === "equip"
        ? "background:#7c2d12;color:#fdba74;padding:1px 5px;border-radius:3px;font-size:10px;margin-right:4px;"
        : "background:#4c1d95;color:#ddd6fe;padding:1px 5px;border-radius:3px;font-size:10px;margin-right:4px;",
        it.kind === "equip" ? "裝備" : "卡片/道具");
      var qtyTxt = (it.qty && it.qty > 1) ? (" ×" + it.qty) : "";
      titleLine.append(badge, el("strong", "color:#f8fafc;", (it.title || "") + qtyTxt));
      if (it.kind === "equip" && Array.isArray(it.cards) && it.cards.length) {
        titleLine.appendChild(el("span", "color:#c084fc;", " [" + it.cards.join(", ") + "]"));
      }
      var subLine = el("div", "font-size:11px;color:#94a3b8;margin-top:2px;", "賣家：" + (it.sellerNick || "冒險者") + (isMine ? " (我的上架)" : ""));
      left.append(titleLine, subLine);

      var right = el("div", "display:flex;align-items:center;gap:8px;");
      right.appendChild(el("strong", "color:#facc15;font-size:13px;", fmtZ(it.price)));
      if (isMine) {
        var cancelBtn = el("button", "background:#475569;color:#fff;border:1px solid #64748b;border-radius:4px;padding:3px 8px;cursor:pointer;font-size:11px;", "下架退回");
        cancelBtn.onclick = function () { cancelMarketItem(id); };
        right.appendChild(cancelBtn);
      } else {
        var buyBtn = el("button", "background:#059669;color:#fff;border:1px solid #34d399;border-radius:4px;padding:3px 10px;cursor:pointer;font-weight:bold;font-size:11px;", "購買");
        buyBtn.onclick = function () { buyMarketItem(id); };
        right.appendChild(buyBtn);
      }
      row.append(left, right);
      listWrap.appendChild(row);
    });
    body.appendChild(listWrap);
  }

  function toggleSellPanel(sp) {
    if (sp.style.display === "block") { sp.style.display = "none"; return; }
    sp.style.display = "block";
    sp.innerHTML = "";

    var eqs = (typeof state !== "undefined" && Array.isArray(state.invEq)) ? state.invEq : [];
    var inv = (typeof state !== "undefined" && state.inv) ? state.inv : {};
    var cards = (typeof state !== "undefined" && Array.isArray(state.invCards)) ? state.invCards : [];
    var invKeys = Object.keys(inv).filter(function (k) { return (inv[k] || 0) > 0; });

    var sel = el("select", "flex:1;min-width:200px;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:4px;padding:4px;");
    eqs.forEach(function (eq, idx) {
      if (!eq) return;
      var dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === eq.dbId; }) : null;
      var eName = eq.name || (dbObj ? dbObj.name : eq.dbId);
      var ref = eq.refine ? ("+" + eq.refine + " ") : "";
      var cStr = (Array.isArray(eq.cards) && eq.cards.length) ? (" [" + eq.cards.join(",") + "]") : "";
      var opt = document.createElement("option");
      opt.value = "eq:" + idx;
      opt.textContent = "[裝備] " + ref + eName + cStr;
      sel.appendChild(opt);
    });
    cards.forEach(function (cid, cIdx) {
      var cdObj = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid; }) : null;
      var cName = cdObj ? cdObj.name : String(cid).replace(/^card_?/, "");
      var opt = document.createElement("option");
      opt.value = "card:" + cIdx;
      opt.textContent = "[卡片] " + cName;
      sel.appendChild(opt);
    });
    invKeys.forEach(function (k) {
      var opt = document.createElement("option");
      opt.value = "inv:" + k;
      opt.textContent = "[道具] " + k + " (持有 " + inv[k] + ")";
      sel.appendChild(opt);
    });

    if (sel.options.length === 0) {
      sp.appendChild(el("div", "color:#fca5a5;", "你的共用倉庫目前沒有可上架的裝備、卡片或道具！"));
      return;
    }

    sp.appendChild(el("div", "font-weight:bold;color:#93c5fd;margin-bottom:6px;", "📦 選擇倉庫物品上架至全服拍賣行"));
    var formRow = el("div", "display:flex;flex-wrap:wrap;gap:6px;align-items:center;");
    var qtyInp = el("input", "width:65px;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:4px;padding:4px;text-align:center;");
    qtyInp.type = "number";
    qtyInp.min = "1";
    qtyInp.value = "1";

    var priceInp = el("input", "width:130px;background:#0f172a;color:#facc15;border:1px solid #475569;border-radius:4px;padding:4px;text-align:right;font-weight:bold;");
    priceInp.type = "number";
    priceInp.min = "100";
    priceInp.value = "100000";

    var confirmBtn = el("button", "background:#f59e0b;color:#000;border:none;border-radius:4px;padding:5px 12px;font-weight:bold;cursor:pointer;", "確認上架");
    confirmBtn.onclick = function () {
      var val = sel.value;
      var price = Math.floor(Number(priceInp.value) || 0);
      var qty = Math.max(1, Math.floor(Number(qtyInp.value) || 1));
      if (price < 100) { alert("最低上架價格為 100z！"); return; }
      if (!NET.connected || !NET.uid) { alert("尚未連線至伺服器！"); return; }

      if (val.startsWith("eq:")) {
        var idx = parseInt(val.slice(3), 10);
        var eq = state.invEq[idx];
        if (!eq) return;
        state.invEq.splice(idx, 1);
        var dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === eq.dbId; }) : null;
        var eName = eq.name || (dbObj ? dbObj.name : eq.dbId);
        var ref = eq.refine ? ("+" + eq.refine + " ") : "";
        var payload = {
          kind: "equip",
          title: ref + eName,
          eqData: JSON.parse(JSON.stringify(eq)),
          cards: Array.isArray(eq.cards) ? eq.cards.slice() : [],
          qty: 1,
          price: price,
          sellerUid: NET.uid,
          sellerNick: getPlayerNick(),
          ts: firebase.database.ServerValue.TIMESTAMP
        };
        db.ref("real_market").push(payload);
        window.sendWorldBroadcast("🏛️ 【" + getPlayerNick() + "】在真人拍賣行上架了《" + payload.title + "》，售價 " + fmtZ(price) + "！");
      } else if (val.startsWith("card:")) {
        var cIdx = parseInt(val.slice(5), 10);
        var cid = state.invCards[cIdx];
        if (!cid) return;
        state.invCards.splice(cIdx, 1);
        var cdObj = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid; }) : null;
        var cName = cdObj ? cdObj.name : String(cid).replace(/^card_?/, "");
        var payloadC = {
          kind: "card",
          title: cName,
          cardId: cid,
          qty: 1,
          price: price,
          sellerUid: NET.uid,
          sellerNick: getPlayerNick(),
          ts: firebase.database.ServerValue.TIMESTAMP
        };
        db.ref("real_market").push(payloadC);
        window.sendWorldBroadcast("🏛️ 【" + getPlayerNick() + "】在真人拍賣行上架了稀有卡片《" + cName + "》，售價 " + fmtZ(price) + "！");
      } else if (val.startsWith("inv:")) {
        var itemName = val.slice(4);
        var have = state.inv[itemName] || 0;
        if (have <= 0) return;
        if (qty > have) qty = have;
        state.inv[itemName] -= qty;
        if (state.inv[itemName] <= 0) delete state.inv[itemName];
        var payloadI = {
          kind: "item",
          title: itemName,
          itemName: itemName,
          qty: qty,
          price: price,
          sellerUid: NET.uid,
          sellerNick: getPlayerNick(),
          ts: firebase.database.ServerValue.TIMESTAMP
        };
        db.ref("real_market").push(payloadI);
        window.sendWorldBroadcast("🏛️ 【" + getPlayerNick() + "】在真人拍賣行上架了《" + itemName + " ×" + qty + "》，售價 " + fmtZ(price) + "！");
      }

      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      renderRealMarketBody();
    };

    formRow.append(sel, qtyInp, priceInp, confirmBtn);
    sp.appendChild(formRow);
  }

  function buyMarketItem(id) {
    var it = NET.marketItems[id];
    if (!it) return;
    if ((state.zeny || 0) < it.price) { alert("Zeny 不足，無法購買！"); return; }
    if (!confirm("確定花費 " + fmtZ(it.price) + " 購買【" + it.title + (it.qty > 1 ? " ×" + it.qty : "") + "】嗎？")) return;

    db.ref("real_market/" + id).transaction(function (current) {
      if (current === null) return;
      return null;
    }, function (error, committed, snapshot) {
      if (error || !committed) {
        alert("手慢了一步！該商品剛剛已被其他玩家買走或下架。");
        return;
      }
      var bought = snapshot.val();
      state.zeny -= bought.price;
      if (bought.kind === "equip" && bought.eqData) {
        var nUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
        bought.eqData.uid = nUid;
        state.invEq.push(bought.eqData);
      } else if (bought.kind === "card" && bought.cardId) {
        if (!Array.isArray(state.invCards)) state.invCards = [];
        state.invCards.push(bought.cardId);
      } else if (bought.kind === "item" && bought.itemName) {
        state.inv[bought.itemName] = (state.inv[bought.itemName] || 0) + (bought.qty || 1);
      }

      if (bought.sellerUid) {
        db.ref("player_earnings/" + bought.sellerUid).transaction(function (cur) {
          return (Number(cur) || 0) + bought.price;
        });
      }

      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      if (typeof addLog === "function" && typeof activeIdx !== "undefined") {
        addLog(activeIdx, "🌐 【真人拍賣】成功購得《" + bought.title + "》，花費 " + fmtZ(bought.price) + "（已存入共用倉庫）！", "log-sys");
      }
      renderRealMarketBody();
    });
  }

  function cancelMarketItem(id) {
    db.ref("real_market/" + id).transaction(function (current) {
      if (!current || current.sellerUid !== NET.uid) return;
      return null;
    }, function (error, committed, snapshot) {
      if (error || !committed) return;
      var item = snapshot.val();
      if (item.kind === "equip" && item.eqData) {
        var nUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
        item.eqData.uid = nUid;
        state.invEq.push(item.eqData);
      } else if (item.kind === "card" && item.cardId) {
        if (!Array.isArray(state.invCards)) state.invCards = [];
        state.invCards.push(item.cardId);
      } else if (item.kind === "item" && item.itemName) {
        state.inv[item.itemName] = (state.inv[item.itemName] || 0) + (item.qty || 1);
      }
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      renderRealMarketBody();
    });
  }

  function claimMyEarnings() {
    var earnedAmount = 0;
    db.ref("player_earnings/" + NET.uid).transaction(function (cur) {
      var amt = Number(cur) || 0;
      if (amt <= 0) return;
      earnedAmount = amt;
      return 0;
    }, function (error, committed) {
      if (error || !committed || earnedAmount <= 0) return;
      state.zeny = (state.zeny || 0) + earnedAmount;
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      if (typeof addLog === "function" && typeof activeIdx !== "undefined") {
        addLog(activeIdx, "💰 【真人拍賣】成功領取賣出收益 " + fmtZ(earnedAmount) + "！", "log-sys");
      }
      renderRealMarketBody();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectOnlineBar);
  } else {
    injectOnlineBar();
  }
})();
