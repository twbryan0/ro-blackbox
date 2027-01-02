// ============================================================================
// 4_online_net.js - RO 單機小黑窗 Online 連線模組 (Google綁定 + 雲端存檔 + 世界聊天 + 真人拍賣)
// ============================================================================
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyD2prU8zjQxlddGQmzHapS1GsF9KRi8btM",
    authDomain: "blackbox-online." + "firebaseapp.com",
    databaseURL: "https://" + "blackbox-online-default-rtdb.asia-southeast1.firebasedatabase.app",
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

  const app = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const db = firebase.database();

  const NET = {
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

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ==================== 1. 登入狀態與監聽器綁定 ====================
  let boundUid = null;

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
    if (document.getElementById("ro-account-modal")) {
      renderAccountModalBody();
    }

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
      const val = snap.val() || {};
      const arr = Object.keys(val).map(function (k) {
        return Object.assign({ id: k }, val[k]);
      }).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });

      const prevLastId = NET.chatMsgs.length ? NET.chatMsgs[NET.chatMsgs.length - 1].id : null;
      const newLastId = arr.length ? arr[arr.length - 1].id : null;
      NET.chatMsgs = arr;

      if (!NET.chatOpen && newLastId && newLastId !== prevLastId && prevLastId !== null) {
        NET.unseenChat++;
      }
      renderChatWindow();
    });

    db.ref("real_market").off();
    db.ref("real_market").limitToLast(120).on("value", function (snap) {
      NET.marketItems = snap.val() || {};
      if (document.getElementById("ro-real-market-modal")) {
        renderRealMarketBody();
      }
    });

    db.ref("player_earnings/" + NET.uid).on("value", function (snap) {
      NET.myEarnings = Number(snap.val() || 0);
      updateStatusBadge();
      if (document.getElementById("ro-real-market-modal")) {
        renderRealMarketBody();
      }
    });

    db.ref("cloud_saves/" + NET.uid + "/meta").on("value", function (snap) {
      NET.cloudMeta = snap.val() || null;
      if (document.getElementById("ro-account-modal")) {
        renderAccountModalBody();
      }
    });
  }

  // ==================== 2. 左側欄框內連線工具列 ====================
  function mountOnlineBarToLeftPanel(bar) {
    const leftCol = document.querySelector("#ro-page-char .left-panel") || (document.getElementById("ro-page-char") && document.getElementById("ro-page-char").children[0]);
    if (leftCol) {
      if (bar.parentElement !== leftCol) {
        bar.style.cssText = "margin-top:6px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;align-items:stretch;font-family:sans-serif;width:100%;box-sizing:border-box;";
        leftCol.appendChild(bar);
      }
      return true;
    }
    return false;
  }

  function injectOnlineBar() {
    let bar = document.getElementById("ro-online-floating-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ro-online-floating-bar";
      bar.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:9990;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;font-family:sans-serif;";

      bar.innerHTML = [
        '<button id="ro-btn-account" style="background:#3b0764;color:#e9d5ff;border:1px solid #c084fc;border-radius:5px;padding:5px 3px;font-size:11px;font-weight:bold;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🔑 雲端存檔</button>',
        '<button id="ro-btn-real-market" style="background:#1e3a8a;color:#facc15;border:1px solid #60a5fa;border-radius:5px;padding:5px 3px;font-size:11px;font-weight:bold;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🌐 拍賣行 <span id="ro-earn-dot" style="display:none;background:#ef4444;color:#fff;border-radius:99px;padding:0 4px;font-size:9px;">領</span></button>',
        '<button id="ro-btn-world-chat" style="background:#064e3b;color:#6ee7b7;border:1px solid #34d399;border-radius:5px;padding:5px 3px;font-size:11px;font-weight:bold;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">💬 世界頻道 <span id="ro-chat-badge" style="display:none;background:#ef4444;color:#fff;border-radius:99px;padding:0 4px;font-size:9px;">0</span></button>'
      ].join("");
      document.body.appendChild(bar);

      document.getElementById("ro-btn-account").onclick = openAccountModal;
      document.getElementById("ro-btn-world-chat").onclick = toggleChatWindow;
      document.getElementById("ro-btn-real-market").onclick = openRealMarketModal;
    }

    if (!mountOnlineBarToLeftPanel(bar)) {
      let retryCnt = 0;
      const mountTimer = setInterval(function () {
        retryCnt++;
        if (mountOnlineBarToLeftPanel(bar) || retryCnt > 30) {
          clearInterval(mountTimer);
        }
      }, 200);
    }
    updateStatusBadge();
  }

  function updateStatusBadge() {
    const accBtn = document.getElementById("ro-btn-account");
    if (accBtn) {
      const nickStr = getPlayerNick();
      accBtn.innerHTML = NET.isGoogle
        ? ('✅ 雲端(' + escHtml(nickStr) + ')')
        : '🔑 綁定雲端';
      accBtn.title = NET.isGoogle ? ('Google雲端已連線：' + nickStr) : '綁定 Google 帳號與跨裝置雲端存檔';
      accBtn.style.background = NET.isGoogle ? "#14532d" : "#3b0764";
      accBtn.style.borderColor = NET.isGoogle ? "#4ade80" : "#c084fc";
    }
    const dot = document.getElementById("ro-earn-dot");
    if (dot) dot.style.display = NET.myEarnings > 0 ? "inline-block" : "none";
    const badge = document.getElementById("ro-chat-badge");
    if (badge) {
      badge.style.display = NET.unseenChat > 0 ? "inline-block" : "none";
      badge.textContent = String(NET.unseenChat);
    }
  }

  // ==================== 3. Google 帳號綁定與雲端存檔視窗 ====================
  function openAccountModal() {
    let modal = document.getElementById("ro-account-modal");
    if (modal) {
      modal.remove();
      return;
    }
    modal = document.createElement("div");
    modal.id = "ro-account-modal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:9996;display:flex;align-items:center;justify-content:center;padding:12px;font-family:sans-serif;";
    modal.onclick = function (e) {
      if (e.target === modal) modal.remove();
    };

    const panel = document.createElement("div");
    panel.style.cssText = "background:#0f172a;border:1px solid #c084fc;border-radius:8px;width:520px;max-width:96vw;max-height:86vh;display:flex;flex-direction:column;color:#e2e8f0;overflow:hidden;";
    panel.innerHTML = [
      '<div style="background:#3b0764;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#f3e8ff;font-size:13px;">',
      '  <span>🔑 帳號綁定與跨裝置雲端存檔</span>',
      '  <button id="ro-acc-close" style="background:#dc2626;color:#fff;border:none;border-radius:4px;padding:2px 8px;cursor:pointer;font-weight:bold;">✖ 關閉</button>',
      '</div>',
      '<div id="ro-acc-body" style="padding:12px;overflow-y:auto;font-size:12px;line-height:1.6;"></div>'
    ].join("");
    modal.appendChild(panel);
    document.body.appendChild(modal);

    document.getElementById("ro-acc-close").onclick = function () { modal.remove(); };
    renderAccountModalBody();
  }

  function renderAccountModalBody() {
    const body = document.getElementById("ro-acc-body");
    if (!body) return;

    const isFileProto = (window.location.protocol === "file:");
    const metaStr = NET.cloudMeta && NET.cloudMeta.updatedAt
      ? (new Date(NET.cloudMeta.updatedAt).toLocaleString() + "｜角色1 Lv." + (NET.cloudMeta.c0Lv || 1) + "｜Zeny: " + fmtZ(NET.cloudMeta.zeny || 0))
      : "尚無雲端存檔紀錄";

    let html = '';
    html += '<div style="background:#1e293b;border:1px solid #334155;border-radius:6px;padding:10px;margin-bottom:10px;">';
    html += '  <div>連線狀態：' + (NET.connected ? '<strong style="color:#4ade80;">● 已連線至新加坡伺服器</strong>' : '<strong style="color:#f87171;">● 連線中...</strong>') + '</div>';
    html += '  <div>目前身分：' + (NET.isGoogle
      ? ('<strong style="color:#4ade80;">Google 正式帳號</strong> (' + escHtml(NET.email) + ')')
      : ('<strong style="color:#facc15;">本機訪客 (匿名 UID: ' + escHtml((NET.uid || "").slice(0, 8)) + '...)</strong>')) + '</div>';
    html += '  <div>雲端存檔：<strong>' + escHtml(metaStr) + '</strong></div>';
    html += '</div>';

    if (isFileProto) {
      html += '<div style="background:#451a03;border:1px solid #f59e0b;color:#fde68a;border-radius:6px;padding:8px 10px;margin-bottom:10px;font-size:11px;">';
      html += '  ⚠️ <strong>本機檔案模式提醒：</strong>你目前是直接雙擊開啟電腦裡的 HTML 檔 (<code>file://</code>)，瀏覽器安全機制在無網址時會禁止彈出 Google 登入視窗。只要免費上傳到 <strong>GitHub Pages</strong> 取得網址後，即可正常點擊下方按鈕綁定 Google 帳號！';
      html += '</div>';
    }

       if (!NET.isGoogle) {
      html += '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">';
      html += '  <button id="ro-btn-link-google" style="padding:8px;background:#7e22ce;border:1px solid #c084fc;color:#fff;border-radius:5px;font-weight:bold;cursor:pointer;">🔗 將目前進度升級綁定至 Google 帳號 (推薦)</button>';
      html += '  <button id="ro-btn-login-google" style="padding:8px;background:#1e3a8a;border:1px solid #60a5fa;color:#fff;border-radius:5px;font-weight:bold;cursor:pointer;">📲 我已在別台裝置綁定過，直接登入 Google 讀取進度</button>';
      html += '</div>';
    } else {
      html += '<div style="margin-bottom:10px;">';
      html += '  <button id="ro-btn-logout-google" style="padding:6px 10px;background:#991b1b;border:1px solid #ef4444;color:#fff;border-radius:5px;cursor:pointer;">登出 Google 帳號</button>';
      html += '</div>';
    }
    html += '<div style="display:flex;gap:8px;margin-bottom:10px;">';
    html += '  <button id="ro-btn-cloud-upload" style="flex:1;padding:8px;background:#047857;border:1px solid #34d399;color:#fff;border-radius:5px;font-weight:bold;cursor:pointer;">☁️ 上傳本機進度至雲端</button>';
    html += '  <button id="ro-btn-cloud-download" style="flex:1;padding:8px;background:#b45309;border:1px solid #f59e0b;color:#fff;border-radius:5px;font-weight:bold;cursor:pointer;">📥 從雲端下載覆蓋本機</button>';
    html += '</div>';

    const autoCfg = getAutoCloudCfg();
    const autoStatusTxt = !NET.isGoogle
      ? '🔒 需先綁定並登入 Google 帳號才可啟用定時自動上傳'
      : (autoCfg.enabled
        ? ('🟢 定時備份運行中' + (NET.lastAutoUploadTs ? ('（上次自動上傳：' + new Date(NET.lastAutoUploadTs).toLocaleTimeString() + '）') : '（等待首次排程觸發）'))
        : '⚪ 定時備份已關閉');
    html += '<div style="background:#1e293b;border:1px solid #38bdf8;border-radius:6px;padding:9px 10px;font-size:12px;">';
    html += '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">';
    html += '    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:bold;color:#7dd3fc;">';
    html += '      <input type="checkbox" id="ro-chk-auto-upload" ' + (autoCfg.enabled ? 'checked' : '') + (NET.isGoogle ? '' : ' disabled') + '>';
    html += '      <span>⏰ 定時自動上傳雲端</span>';
    html += '    </label>';
    html += '    <select id="ro-sel-auto-interval" style="background:#0f172a;color:#facc15;border:1px solid #475569;border-radius:4px;padding:3px 6px;font-size:11px;font-weight:bold;" ' + (NET.isGoogle ? '' : 'disabled') + '>';
    html += '      <option value="3" ' + (autoCfg.mins === 3 ? 'selected' : '') + '>每 3 分鐘</option>';
    html += '      <option value="5" ' + (autoCfg.mins === 5 ? 'selected' : '') + '>每 5 分鐘</option>';
    html += '      <option value="10" ' + (autoCfg.mins === 10 ? 'selected' : '') + '>每 10 分鐘</option>';
    html += '      <option value="30" ' + (autoCfg.mins === 30 ? 'selected' : '') + '>每 30 分鐘</option>';
    html += '    </select>';
    html += '  </div>';
    html += '  <div id="ro-auto-upload-status" style="font-size:11px;color:#94a3b8;margin-top:4px;">' + escHtml(autoStatusTxt) + '</div>';
    html += '  <div style="font-size:10px;color:#64748b;margin-top:2px;">🛡️ 防覆蓋保護：若本機為 Lv.1 初心者新手開局且雲端已有高等進度，定時器將自動跳過上傳以免誤洗白雲端紀錄。</div>';
    html += '</div>';
    body.innerHTML = html;


const linkBtn = document.getElementById("ro-btn-link-google");
if (linkBtn) {
linkBtn.onclick = function () {
const provider = new firebase.auth.GoogleAuthProvider();
auth.currentUser.linkWithPopup(provider).then(function (res) {
alert("✅ 成功綁定 Google 帳號：" + (res.user.email || "") + "！現在你的拍賣收益與雲端存檔已永久綁定此帳號。");
uploadCloudSave(true);
renderAccountModalBody();
}).catch(function (err) {
if (err && err.code === "auth/credential-already-in-use") {
alert("⚠️ 這個 Google 帳號之前已經綁定過遊戲進度了！請改按下方「📲 直接登入 Google 讀取進度」。");
} else {
alert("綁定失敗：" + (err.message || err));
}
});
};
}
const loginBtn = document.getElementById("ro-btn-login-google");
if (loginBtn) {
loginBtn.onclick = function () {
const provider = new firebase.auth.GoogleAuthProvider();
auth.signInWithPopup(provider).then(function (res) {
alert("✅ 已登入 Google 帳號：" + (res.user.email || "") + "！若要載入雲端進度，請點擊下方「📥 從雲端下載覆蓋本機」。");
renderAccountModalBody();
}).catch(function (err) {
alert("登入失敗：" + (err.message || err));
});
};
}
const logoutBtn = document.getElementById("ro-btn-logout-google");
if (logoutBtn) {
logoutBtn.onclick = function () {
if (!confirm("確定登出 Google 帳號並切回訪客模式嗎？")) return;
auth.signOut().then(function () {
renderAccountModalBody();
});
};
}
document.getElementById("ro-btn-cloud-upload").onclick = function () { uploadCloudSave(false); };
document.getElementById("ro-btn-cloud-download").onclick = downloadCloudSave;

const autoChk = document.getElementById("ro-chk-auto-upload");
const autoSel = document.getElementById("ro-sel-auto-interval");
if (autoChk) {
  autoChk.onchange = function () {
    const cfg = getAutoCloudCfg();
    cfg.enabled = !!autoChk.checked;
    saveAutoCloudCfg(cfg);
    restartAutoCloudTimer();
    renderAccountModalBody();
  };
}
if (autoSel) {
  autoSel.onchange = function () {
    const cfg = getAutoCloudCfg();
    cfg.mins = Math.max(1, parseInt(autoSel.value, 10) || 5);
    saveAutoCloudCfg(cfg);
    restartAutoCloudTimer();
    renderAccountModalBody();
  };
}
}

let _autoCloudTimer = null;
function getAutoCloudCfg() {
  try {
    const raw = localStorage.getItem("ro_auto_cloud_cfg");
    if (raw) {
      const parsed = JSON.parse(raw);
      return { enabled: !!parsed.enabled, mins: Math.max(1, parseInt(parsed.mins, 10) || 5) };
    }
  } catch (e) {}
  return { enabled: false, mins: 5 };
}
function saveAutoCloudCfg(cfg) {
  try { localStorage.setItem("ro_auto_cloud_cfg", JSON.stringify(cfg)); } catch (e) {}
}
function runScheduledCloudUpload() {
  const cfg = getAutoCloudCfg();
  if (!cfg.enabled || !NET.connected || !NET.isGoogle || !NET.uid || typeof state === "undefined") return;
  const c0 = Array.isArray(state.chars) ? state.chars[0] : null;
  const localLv = (c0 && c0.baseLv) || 1;
  const localJob = (c0 && c0.job) || "novice";
  const cloudLv = (NET.cloudMeta && NET.cloudMeta.c0Lv) || 0;
  if (localLv <= 1 && localJob === "novice" && cloudLv > 1) {
    const stEl = document.getElementById("ro-auto-upload-status");
    if (stEl) stEl.textContent = "🛡️ 防覆蓋保護：偵測到本機為 Lv.1 新開局，已自動跳過上傳（請先下載雲端進度）";
    return;
  }
  uploadCloudSave(true, true);
}
function restartAutoCloudTimer() {
  if (_autoCloudTimer) { clearInterval(_autoCloudTimer); _autoCloudTimer = null; }
  const cfg = getAutoCloudCfg();
  if (!cfg.enabled) return;
  _autoCloudTimer = setInterval(runScheduledCloudUpload, cfg.mins * 60 * 1000);
}
restartAutoCloudTimer();

function uploadCloudSave(silent, isAuto) {
if (!NET.connected || !NET.uid || typeof state === "undefined") {
if (!silent) alert("尚未連線至伺服器！");
return;
}
if (typeof saveAll === "function") saveAll(true);
const rawJson = localStorage.getItem("ro_idle_v4") || JSON.stringify(state);

const meta = {
updatedAt: firebase.database.ServerValue.TIMESTAMP,
nick: getPlayerNick(),
zeny: state.zeny || 0,
c0Lv: (state.chars && state.chars[0] && state.chars[0].baseLv) || 1
};
db.ref("cloud_saves/" + NET.uid).set({
meta: meta,
raw: rawJson
}).then(function () {
if (isAuto) {
  NET.lastAutoUploadTs = Date.now();
  if (typeof addLog === "function" && typeof activeIdx !== "undefined") {
    addLog(activeIdx, "☁️ [定時雲端備份] 已自動將最新進度同步至雲端！", "log-sys");
  }
  if (document.getElementById("ro-account-modal")) renderAccountModalBody();
} else if (!silent) {
  alert("☁️ 雲端存檔上傳成功！換手機或新電腦登入同一帳號即可一鍵下載繼承。");
}
}).catch(function (err) {
if (!silent) alert("上傳失敗：" + (err.message || err));
});

}
function downloadCloudSave() {
if (!NET.connected || !NET.uid) {
alert("尚未連線至伺服器！");
return;
}
if (!confirm("⚠️ 確定要用雲端存檔覆蓋目前瀏覽器的本機進度嗎？（確認後將自動下載並重新整理頁面）")) return;
const dlBtn = document.getElementById("ro-btn-cloud-download");
if (dlBtn) { dlBtn.disabled = true; dlBtn.textContent = "⏳ 下載雲端存檔中..."; }

db.ref("cloud_saves/" + NET.uid).once("value").then(function (snap) {
const node = snap.val();
let raw = node && node.raw ? node.raw : null;
if (raw && typeof raw !== "string") {
raw = JSON.stringify(raw);
}
if (!raw) {
if (dlBtn) { dlBtn.disabled = false; dlBtn.textContent = "📥 從雲端下載覆蓋本機"; }
alert("此帳號在雲端還沒有完整的存檔資料（僅有摘要或尚未完成上傳），請先在原裝置手動按一次「☁️ 上傳本機進度至雲端」！");
return;
}
const parsed = JSON.parse(raw);
if (!parsed || !Array.isArray(parsed.chars)) {
throw new Error("雲端存檔格式異常，無法解析角色資料");
}
window._roSkipBeforeUnload = true;
if (typeof stopAll === "function") stopAll();
localStorage.setItem("ro_idle_v4", raw);
alert("✅ 雲端存檔下載成功（角色1 Lv." + ((parsed.chars[0] && parsed.chars[0].baseLv) || 1) + "），即將重新整理載入進度！");
window.location.href = window.location.href.split("#")[0];
}).catch(function (err) {
if (dlBtn) { dlBtn.disabled = false; dlBtn.textContent = "📥 從雲端下載覆蓋本機"; }
alert("下載失敗：" + (err && err.message ? err.message : err));
});
}
// ==================== 4. 全服世界頻道聊天室 UI ====================
function toggleChatWindow() {
let box = document.getElementById("ro-world-chat-box");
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
box = document.createElement("div");
box.id = "ro-world-chat-box";
box.style.cssText = "position:fixed;left:14px;bottom:48px;width:340px;max-width:92vw;height:360px;background:#0f172a;border:1px solid #34d399;border-radius:8px;z-index:9991;display:flex;flex-direction:column;box-shadow:0 8px 24px rgba(0,0,0,0.75);font-size:12px;color:#e2e8f0;";
box.innerHTML = [
  '<div style="background:#064e3b;padding:6px 10px;display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#6ee7b7;border-radius:7px 7px 0 0;">',

  '  <span>🌐 全服世界頻道 (Online)</span>',
  '  <div style="display:flex;gap:4px;">',
  '    <button id="ro-chat-setnick" style="background:#047857;border:1px solid #34d399;color:#fff;border-radius:4px;padding:2px 6px;font-size:11px;cursor:pointer;">改暱稱</button>',
  '    <button id="ro-chat-close" style="background:#dc2626;border:none;color:#fff;border-radius:4px;padding:2px 6px;font-size:11px;cursor:pointer;">✖</button>',
  '  </div>',
  '</div>',
  '<div id="ro-chat-list" style="flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:4px;line-height:1.45;"></div>',
  '<div style="padding:6px;border-top:1px solid #1e293b;display:flex;gap:4px;">',
  '  <input id="ro-chat-input" type="text" placeholder="輸入訊息按 Enter 發送..." style="flex:1;background:#1e293b;border:1px solid #475569;color:#fff;border-radius:4px;padding:4px 6px;font-size:12px;">',
  '  <button id="ro-chat-send" style="background:#059669;border:none;color:#fff;border-radius:4px;padding:4px 10px;font-weight:bold;cursor:pointer;">發送</button>',
  '</div>'
].join("");

document.body.appendChild(box);
document.getElementById("ro-chat-close").onclick = toggleChatWindow;
document.getElementById("ro-chat-setnick").onclick = function () {
const n = prompt("請輸入全服顯示暱稱（最多14字）：", getPlayerNick());
if (n && n.trim()) {
NET.nick = n.trim().slice(0, 14);
localStorage.setItem("ro_online_nick", NET.nick);
updateStatusBadge();
renderChatWindow();
}
};
const inp = document.getElementById("ro-chat-input");
const sendFn = function () {
const txt = inp.value.trim();
if (!txt) return;
if (!NET.connected || !NET.uid) {
alert("尚未連線至伺服器，請稍候再試！");
return;
}
inp.value = "";
db.ref("world_chat").push({
uid: NET.uid,
nick: getPlayerNick(),
text: txt.slice(0, 100),
sys: false,
ts: firebase.database.ServerValue.TIMESTAMP
});
};
document.getElementById("ro-chat-send").onclick = sendFn;
inp.onkeydown = function (e) {
if (e.key === "Enter") sendFn();
};
renderChatWindow();
}
function renderChatWindow() {
  updateStatusBadge();
  const list = document.getElementById("ro-chat-list");
  if (!list) return;
  list.innerHTML = NET.chatMsgs.map(function (m) {
    const d = m.ts ? new Date(m.ts) : new Date();
    const tStr = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    if (m.sys) {
      return '<div style="color:#facc15;background:rgba(250,204,21,0.1);padding:3px 6px;border-radius:4px;border-left:2px solid #facc15;">📢 [' + tStr + '] ' + escHtml(m.text) + '</div>';
    }
    const isMe = m.uid === NET.uid;
    const nameColor = isMe ? "#38bdf8" : "#4ade80";
    return '<div style="word-break:break-word;"><span style="color:#64748b;font-size:11px;">[' + tStr + ']</span> <strong style="color:' + nameColor + ';">' + escHtml(m.nick || "無名") + '</strong>：<span>' + escHtml(m.text) + '</span></div>';
  }).join("");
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
let modal = document.getElementById("ro-real-market-modal");
if (modal) {
modal.remove();
return;
}
modal = document.createElement("div");
modal.id = "ro-real-market-modal";
modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:9995;display:flex;align-items:center;justify-content:center;padding:12px;font-family:sans-serif;";
modal.onclick = function (e) {
if (e.target === modal) modal.remove();
};
const panel = document.createElement("div");
panel.style.cssText = "background:#0f172a;border:1px solid #60a5fa;border-radius:8px;width:760px;max-width:96vw;max-height:86vh;display:flex;flex-direction:column;color:#e2e8f0;overflow:hidden;";
panel.innerHTML = [
  '<div style="background:#1e3a8a;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#facc15;font-size:13px;">',
  '  <span>🌐 全服真人玩家拍賣行（即時連線交易）</span>',
  '  <button id="ro-rm-close" style="background:#dc2626;color:#fff;border:none;border-radius:4px;padding:2px 8px;cursor:pointer;font-weight:bold;">✖ 關閉</button>',
  '</div>',
  '<div id="ro-rm-body" style="padding:12px;overflow-y:auto;font-size:12px;line-height:1.6;"></div>'
].join("");

modal.appendChild(panel);
document.body.appendChild(modal);
document.getElementById("ro-rm-close").onclick = function () { modal.remove(); };
renderRealMarketBody();
}
function renderRealMarketBody() {
const body = document.getElementById("ro-rm-body");
if (!body) return;
const myZeny = (typeof state !== "undefined" && state.zeny) || 0;
const keys = Object.keys(NET.marketItems || {}).sort(function (a, b) {
return (NET.marketItems[b].ts || 0) - (NET.marketItems[a].ts || 0);
});
let html = '';
html += '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:#1e293b;border:1px solid #334155;border-radius:6px;padding:8px 10px;margin-bottom:10px;">';
html += '  <div>持有 Zeny：<strong style="color:#facc15;">' + fmtZ(myZeny) + '</strong> ｜ 拍賣待領收益：<strong style="color:#4ade80;">' + fmtZ(NET.myEarnings) + '</strong></div>';
html += '  <div style="display:flex;gap:6px;flex-wrap:wrap;">';
if (NET.myEarnings > 0) {
  html += '    <button id="ro-rm-claim" style="background:#15803d;border:1px solid #4ade80;color:#fff;border-radius:4px;padding:4px 10px;font-weight:bold;cursor:pointer;">💰 一鍵領取收益 (' + fmtZ(NET.myEarnings) + ')</button>';
}
html += '    <button id="ro-rm-list-open" style="background:#2563eb;border:1px solid #60a5fa;color:#fff;border-radius:4px;padding:4px 10px;font-weight:bold;cursor:pointer;">➕ 上架倉庫裝備 / 卡片</button>';
html += '  </div>';
html += '</div>';
html += '<div id="ro-rm-sell-panel" style="display:none;background:#1e1b4b;border:1px solid #818cf8;border-radius:6px;padding:10px;margin-bottom:10px;"></div>';
if (keys.length === 0) {
  html += '<div style="text-align:center;color:#94a3b8;padding:24px;">目前全服拍賣行尚無玩家上架商品，快成為第一位賣家吧！</div>';
} else {
  html += '<div style="display:flex;flex-direction:column;gap:6px;">';
  keys.forEach(function (id) {
    const it = NET.marketItems[id];
    if (!it) return;
    const isMine = it.sellerUid === NET.uid;
    const badge = it.kind === "equip"
      ? '<span style="background:#7e22ce;color:#f3e8ff;padding:1px 5px;border-radius:3px;font-size:11px;">裝備</span>'
      : '<span style="background:#b45309;color:#fef3c7;padding:1px 5px;border-radius:3px;font-size:11px;">卡片/道具</span>';
    const cardsTxt = (it.kind === "equip" && Array.isArray(it.cards) && it.cards.length)
      ? ' <span style="color:#facc15;">[' + escHtml(it.cards.join(", ")) + ']</span>'
      : '';
    const qtyTxt = (it.qty && it.qty > 1) ? (' ×' + it.qty) : '';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#1e293b;border:1px solid #334155;border-radius:6px;padding:8px 10px;">';
    html += '  <div>';
    html += '    <div style="font-weight:bold;color:#f8fafc;">' + badge + ' ' + escHtml(it.title) + qtyTxt + cardsTxt + '</div>';
    html += '    <div style="font-size:11px;color:#94a3b8;">賣家：' + escHtml(it.sellerNick || "冒險者") + (isMine ? ' <span style="color:#38bdf8;">(我的上架)</span>' : '') + '</div>';
    html += '  </div>';
    html += '  <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">';
    html += '    <strong style="color:#facc15;">' + fmtZ(it.price) + '</strong>';
    if (isMine) {
      html += '    <button data-cancel-id="' + escHtml(id) + '" style="background:#991b1b;border:1px solid #ef4444;color:#fff;border-radius:4px;padding:4px 10px;cursor:pointer;">下架退回</button>';
    } else {
      html += '    <button data-buy-id="' + escHtml(id) + '" style="background:#047857;border:1px solid #34d399;color:#fff;border-radius:4px;padding:4px 10px;font-weight:bold;cursor:pointer;">購買</button>';
    }
    html += '  </div>';
    html += '</div>';
  });
  html += '</div>';
}
body.innerHTML = html;
const claimBtn = document.getElementById("ro-rm-claim");
if (claimBtn) claimBtn.onclick = claimMyEarnings;
const openSellBtn = document.getElementById("ro-rm-list-open");
if (openSellBtn) openSellBtn.onclick = toggleSellPanel;
body.querySelectorAll("[data-buy-id]").forEach(function (btn) {
  btn.onclick = function () { buyMarketItem(btn.getAttribute("data-buy-id")); };
});
body.querySelectorAll("[data-cancel-id]").forEach(function (btn) {
  btn.onclick = function () { cancelMarketItem(btn.getAttribute("data-cancel-id")); };
});
}
function toggleSellPanel() {
  const sp = document.getElementById("ro-rm-sell-panel");
  if (!sp) return;
  if (sp.style.display === "block") {
    sp.style.display = "none";
    return;
  }
  sp.style.display = "block";
   const eqs = (typeof state !== "undefined" && Array.isArray(state.invEq)) ? state.invEq : [];
  const cardsArr = (typeof state !== "undefined" && Array.isArray(state.invCards)) ? state.invCards : [];
  const inv = (typeof state !== "undefined" && state.inv) ? state.inv : {};
  const invKeys = Object.keys(inv).filter(function (k) { return (inv[k] || 0) > 0; });
  const cardCounts = {};
  cardsArr.forEach(function (cid) {
    const cleanC = String(cid || "").replace(/^card_?/, "");
    const cObj = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid || x.name === cleanC; }) : null;
    const cName = cObj ? cObj.name : cleanC;
    if (cName) cardCounts[cName] = (cardCounts[cName] || 0) + 1;
  });
  let opts = '';
  eqs.forEach(function (eq, idx) {
    if (!eq) return;
    const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === eq.dbId; }) : null;
    const eqLabel = eq.name || (db ? db.name : String(eq.dbId || "").replace(/^(ex_|norm_|shop_)/, ""));
    const ref = eq.refine ? ("+" + eq.refine + " ") : "";
    const cStr = (Array.isArray(eq.cards) && eq.cards.length) ? (" [" + eq.cards.join(",") + "]") : "";
    opts += '<option value="eq:' + idx + '">[裝備] ' + escHtml(ref + eqLabel + cStr) + '</option>';
  });
  Object.keys(cardCounts).forEach(function (cName) {
    opts += '<option value="card:' + escHtml(cName) + '">[卡片] ' + escHtml(cName) + ' (持有 ' + cardCounts[cName] + '張)</option>';
  });
  invKeys.forEach(function (k) {
    opts += '<option value="inv:' + escHtml(k) + '">[道具] ' + escHtml(k) + ' (持有 ' + inv[k] + ')</option>';
  });

  if (!opts) {
    sp.innerHTML = '<div style="color:#fca5a5;">你的共用倉庫目前沒有可上架的裝備或道具！</div>';
    return;
  }
  sp.innerHTML = [
    '<div style="font-weight:bold;color:#c7d2fe;margin-bottom:6px;">📦 選擇倉庫物品上架至全服拍賣行</div>',
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">',
    '  <select id="ro-rm-sell-item" style="flex:2;min-width:180px;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:4px;padding:4px 6px;">' + opts + '</select>',
    '  <input id="ro-rm-sell-qty" type="number" min="1" value="1" placeholder="數量" style="width:65px;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:4px;padding:4px 6px;">',
    '  <input id="ro-rm-sell-price" type="number" min="100" step="100" placeholder="總售價 (Zeny)" style="width:120px;background:#0f172a;color:#facc15;border:1px solid #475569;border-radius:4px;padding:4px 6px;">',
    '  <button id="ro-rm-sell-confirm" style="background:#059669;border:1px solid #34d399;color:#fff;border-radius:4px;padding:4px 12px;font-weight:bold;cursor:pointer;">確認上架</button>',
    '</div>'
  ].join("");
document.getElementById("ro-rm-sell-confirm").onclick = function () {
const val = document.getElementById("ro-rm-sell-item").value;
const price = Math.floor(Number(document.getElementById("ro-rm-sell-price").value) || 0);
let qty = Math.max(1, Math.floor(Number(document.getElementById("ro-rm-sell-qty").value) || 1));
if (price < 100) {
alert("最低上架價格為 100z！");
return;
}
if (!NET.connected || !NET.uid) {
alert("尚未連線至伺服器！");
return;
}
if (val.startsWith("eq:")) {
const idx = parseInt(val.slice(3), 10);
const eq = state.invEq[idx];
if (!eq) return;
state.invEq.splice(idx, 1);
const dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === eq.dbId; }) : null;
const cleanEqName = eq.name || (dbObj ? dbObj.name : String(eq.dbId || "").replace(/^(ex_|norm_|shop_)/, ""));
const ref = eq.refine ? ("+" + eq.refine + " ") : "";
const safeEqData = JSON.parse(JSON.stringify(eq));
safeEqData.uid = Date.now() + Math.floor(Math.random() * 100000);
safeEqData._unequipped = true;
const payload = {
kind: "equip",
title: ref + cleanEqName,
eqData: safeEqData,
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
const cName = val.slice(5);
const matchedIdxs = [];
(state.invCards || []).forEach(function (cid, i) {
  const cleanC = String(cid || "").replace(/^card_?/, "");
  const cObj = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid || x.name === cleanC; }) : null;
  if ((cObj ? cObj.name : cleanC) === cName) matchedIdxs.push(i);
});
if (matchedIdxs.length <= 0) return;
if (qty > matchedIdxs.length) qty = matchedIdxs.length;
const sampleCid = state.invCards[matchedIdxs[0]];
matchedIdxs.slice(0, qty).sort(function (a, b) { return b - a; }).forEach(function (rmIdx) {
  state.invCards.splice(rmIdx, 1);
});
const payload = {
  kind: "card",
  title: cName,
  cardId: sampleCid,
  qty: qty,
  price: price,
  sellerUid: NET.uid,
  sellerNick: getPlayerNick(),
  ts: firebase.database.ServerValue.TIMESTAMP
};
db.ref("real_market").push(payload);
window.sendWorldBroadcast("🏛️ 【" + getPlayerNick() + "】在真人拍賣行上架了《" + cName + (qty > 1 ? (" ×" + qty) : "") + "》，售價 " + fmtZ(price) + "！");
} else if (val.startsWith("inv:")) {

const itemName = val.slice(4);
const have = state.inv[itemName] || 0;
if (have <= 0) return;
if (qty > have) qty = have;
state.inv[itemName] -= qty;
if (state.inv[itemName] <= 0) delete state.inv[itemName];
const payload = {
kind: "item",
title: itemName,
itemName: itemName,
qty: qty,
price: price,
sellerUid: NET.uid,
sellerNick: getPlayerNick(),
ts: firebase.database.ServerValue.TIMESTAMP
};
db.ref("real_market").push(payload);
window.sendWorldBroadcast("🏛️ 【" + getPlayerNick() + "】在真人拍賣行上架了《" + itemName + " ×" + qty + "》，售價 " + fmtZ(price) + "！");
}
if (typeof saveAll === "function") saveAll();
renderRealMarketBody();
};
}
function buyMarketItem(id) {
const it = NET.marketItems[id];
if (!it) return;
if ((state.zeny || 0) < it.price) {
alert("Zeny 不足，無法購買！");
return;
}
if (!confirm("確定花費 " + fmtZ(it.price) + " 購買【" + it.title + (it.qty > 1 ? " ×" + it.qty : "") + "】嗎？")) return;
db.ref("real_market/" + id).transaction(function (current) {
if (current === null) return;
return null;
}, function (error, committed, snapshot) {
if (error || !committed) {
alert("手慢了一步！該商品剛剛已被其他玩家買走或下架。");
return;
}
const bought = snapshot.val();
state.zeny -= bought.price;
if (bought.kind === "equip" && bought.eqData) {
window._roEqUidSeq = (window._roEqUidSeq || 0) + 1;
bought.eqData.uid = Date.now() * 1000 + (window._roEqUidSeq % 1000);
bought.eqData._unequipped = true;
state.invEq.push(bought.eqData);
} else if (bought.kind === "card") {
if (!Array.isArray(state.invCards)) state.invCards = [];
const pushCid = bought.cardId || ("card_" + String(bought.title || "").replace(/^card_?/, ""));
for (let c = 0; c < (bought.qty || 1); c++) state.invCards.push(pushCid);
} else if (bought.kind === "item" && bought.itemName) {
state.inv[bought.itemName] = (state.inv[bought.itemName] || 0) + (bought.qty || 1);
}

if (bought.sellerUid) {
db.ref("player_earnings/" + bought.sellerUid).transaction(function (cur) {
return (Number(cur) || 0) + bought.price;
});
}
if (typeof saveAll === "function") saveAll();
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
const item = snapshot.val();
if (item.kind === "equip" && item.eqData) {
window._roEqUidSeq = (window._roEqUidSeq || 0) + 1;
item.eqData.uid = Date.now() * 1000 + (window._roEqUidSeq % 1000);
item.eqData._unequipped = true;
state.invEq.push(item.eqData);
} else if (item.kind === "card") {
if (!Array.isArray(state.invCards)) state.invCards = [];
const backCid = item.cardId || ("card_" + String(item.title || "").replace(/^card_?/, ""));
for (let c = 0; c < (item.qty || 1); c++) state.invCards.push(backCid);
} else if (item.kind === "item" && item.itemName) {
state.inv[item.itemName] = (state.inv[item.itemName] || 0) + (item.qty || 1);
}

if (typeof saveAll === "function") saveAll();
renderRealMarketBody();
});
}
function claimMyEarnings() {
let earnedAmount = 0;
db.ref("player_earnings/" + NET.uid).transaction(function (cur) {
const amt = Number(cur) || 0;
if (amt <= 0) return;
earnedAmount = amt;
return 0;
}, function (error, committed) {
if (error || !committed || earnedAmount <= 0) return;
state.zeny = (state.zeny || 0) + earnedAmount;
if (typeof saveAll === "function") saveAll();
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