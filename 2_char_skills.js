/**
 * 2_char_skills.js - 階梯素質預配點、原版經驗升級、暴擊命中迴避與 VIT 補品加成、全六大職業一至四轉及轉生技能樹
 */
(function () {
  'use strict';

  // ==================== 一、原版階梯式素質預配點系統 (stat_patch) ====================
  let pendingStats = {}, pendingCost = 0, lastCharName = "";

  window.getMaxStatCap = function (c) {
    try {
      const ch = c || ((typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0] : null);
      const tier = (ch && typeof JOBS !== "undefined" && JOBS[ch.job]) ? JOBS[ch.job].tier : 0;
      if (tier >= 4) return 130;
      if (tier === 3) return 120;
    } catch (e) {}
    return 99;
  };

  window.getStatCost = function (val, capOverride) {
    const cap = typeof capOverride === "number" ? capOverride : window.getMaxStatCap();
    if (val >= cap) return 9999;
    if (val < 100) return Math.floor((val - 1) / 10) + 2;
    return 16 + Math.floor((val - 100) / 5) * 4;
  };


  function getStatSection() {
    const headers = document.querySelectorAll("h3");
    for (let i = 0; i < headers.length; i++) {
      const el = headers[i];
      if (el.id !== "ro-custom-stat-title" && (el.textContent || "").includes("素質配點")) {
        return { header: el, list: el.nextElementSibling };
      }
    }
    return null;
  }

  function readBaseData(sec) {
    const ptsMatch = (sec.header.textContent || "").match(/\d+/);
    const totalPts = ptsMatch ? parseInt(ptsMatch[0], 10) : 0;
    const baseStats = {}, origBtns = {};
    sec.list.querySelectorAll("div").forEach(function (row) {
      const m = (row.textContent || "").match(/(STR|AGI|VIT|INT|DEX|LUK)\s*:\s*(\d+)/);
      if (m) {
        baseStats[m[1]] = parseInt(m[2], 10);
        const btn = row.querySelector("button");
        if (btn) origBtns[m[1]] = btn;
      }
    });
    return { totalPts: totalPts, baseStats: baseStats, origBtns: origBtns };
  }

  function syncStatOverlay() {
    const sec = getStatSection();
    if (!sec || !sec.list) return;

    const nameInput = document.querySelector("input[type='text']");
    const curName = nameInput ? nameInput.value : "";
    if (curName !== lastCharName) {
      lastCharName = curName;
      pendingStats = {};
      pendingCost = 0;
    }

    sec.header.style.display = "none";
    sec.list.style.display = "none";

    let box = document.getElementById("ro-custom-stat-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "ro-custom-stat-box";
      box.style.marginBottom = "15px";
      sec.header.parentNode.insertBefore(box, sec.header);
    }

    const data = readBaseData(sec);
    const totalPts = data.totalPts;
    const baseStats = data.baseStats;
    if (Object.keys(baseStats).length < 6) return;

    const remPts = totalPts - pendingCost;
    const costTag = pendingCost > 0 ? (' <span style="color:#ff79c6">-' + pendingCost + '</span>') : "";
    let html = '<h3 id="ro-custom-stat-title" style="margin:0 0 10px 0; color:#4fc3f7; border-bottom:1px solid #333; padding-bottom:5px; font-size:16px;">' +
      '素質配點 (剩餘: <span style="color:#f1c40f">' + remPts + '</span>' + costTag + ')</h3>';

    const maxCap = window.getMaxStatCap();
    const keys = ["STR", "AGI", "VIT", "INT", "DEX", "LUK"];
    for (let i = 0; i < keys.length; i++) {
      const s = keys[i];
      const base = baseStats[s] || 1;
      const add = pendingStats[s] || 0;
      const cur = base + add;
      const costStr = cur >= maxCap ? "MAX" : ("需" + window.getStatCost(cur, maxCap) + "點");
      const canAdd = cur < maxCap && remPts >= window.getStatCost(cur, maxCap);
      const addTag = add > 0 ? (' <b style="color:#2ecc71">+' + add + '</b>') : "";
      html += '<div class="stat-row" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; font-size:14px;">' +
        '<span>' + s + ': <b>' + base + '</b>' + addTag + ' <small style="color:#aaa;">(' + costStr + ')</small></span>' +
        '<button onclick="window._stageStat(\'' + s + '\')" ' + (!canAdd ? "disabled" : "") + '>+1</button>' +
        '</div>';
    }

    if (pendingCost > 0) {
      html += '<div style="display:flex; gap:6px; margin-top:8px;">' +
        '<button onclick="window._confirmStats()" style="flex:1; background:#27ae60; border-color:#2ecc71; font-weight:bold;">✔ 確認</button>' +
        '<button onclick="window._cancelStats()" style="flex:1; background:#c0392b; border-color:#e74c3c;">✖ 取消</button>' +
        '</div>';
    }
    box.innerHTML = html;
  }

  window._stageStat = function (s) {
    const sec = getStatSection();
    if (!sec) return;
    const maxCap = window.getMaxStatCap();
    const data = readBaseData(sec);
    const add = pendingStats[s] || 0;
    const cur = (data.baseStats[s] || 1) + add;
    if (cur >= maxCap) return;
    const cost = window.getStatCost(cur, maxCap);
    if ((data.totalPts - pendingCost) >= cost) {
      pendingStats[s] = add + 1;
      pendingCost += cost;
      syncStatOverlay();
    }
  };
  window._unstageStat = function (s) {
    const sec = getStatSection();
    if (!sec) return;
    const maxCap = window.getMaxStatCap();
    const data = readBaseData(sec);
    const add = pendingStats[s] || 0;
    if (add <= 0) return;
    const prevVal = (data.baseStats[s] || 1) + add - 1;
    const refund = window.getStatCost(prevVal, maxCap);
    pendingStats[s] = add - 1;
    if (pendingStats[s] <= 0) delete pendingStats[s];
    pendingCost = Math.max(0, pendingCost - refund);
    syncStatOverlay();
  };

  window._stageMaxStat = function (s) {
    const sec = getStatSection();
    if (!sec) return;
    const maxCap = window.getMaxStatCap();
    const data = readBaseData(sec);
    let add = pendingStats[s] || 0;
    let cur = (data.baseStats[s] || 1) + add;
    while (cur < maxCap) {
      const cost = window.getStatCost(cur, maxCap);
      if ((data.totalPts - pendingCost) < cost) break;
      add++;
      pendingCost += cost;
      cur++;
    }
    if (add > 0) pendingStats[s] = add;
    syncStatOverlay();
  };
  window._confirmStats = function () {
    const sec = getStatSection();
    if (!sec) return;
    const data = readBaseData(sec);
    const origBtns = data.origBtns;
    const totalAdded = Object.values(pendingStats).reduce(function (a, b) { return a + b; }, 0);
    const extraDiff = pendingCost - totalAdded;

    try {
      const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
      const c = state.chars[idx];
      if (c && c.stats) {
        for (const s in pendingStats) {
          c.stats[s] = (c.stats[s] || 1) + pendingStats[s];
        }
        c.statPts = Math.max(0, (c.statPts || 0) - pendingCost);
        if (typeof saveAll === "function") saveAll();
        if (typeof renderUI === "function") renderUI();
      }
    } catch (e) {}

    pendingStats = {};
    pendingCost = 0;
    syncStatOverlay();
  };

  window._cancelStats = function () {
    pendingStats = {};
    pendingCost = 0;
    syncStatOverlay();
  };

  // ==================== 階梯式順序目標自動配點引擎 ====================
  window.STAT_BUILD_PRESETS = {
    priest_main_heal: {

      name: "✝️ 主坦補祭司流 (雙輔A·高血高補)",
      steps: [
        { stat: "INT", target: 45 }, { stat: "VIT", target: 35 }, { stat: "DEX", target: 20 },
        { stat: "INT", target: 60 }, { stat: "VIT", target: 45 }, { stat: "DEX", target: 25 },
        { stat: "INT", target: 95 }, { stat: "VIT", target: 75 }, { stat: "DEX", target: 35 },
        { stat: "INT", target: 99 }, { stat: "VIT", target: 85 }, { stat: "DEX", target: 45 },
        { stat: "INT", target: 120 }, { stat: "VIT", target: 110 }, { stat: "DEX", target: 70 }, { stat: "LUK", target: 30 },
        { stat: "INT", target: 130 }, { stat: "VIT", target: 125 }, { stat: "DEX", target: 90 }, { stat: "LUK", target: 50 }
      ]
    },
    priest_fast_sup: {
      name: "⚡ 速詠輔祭司流 (雙輔B·極速盾控天怒)",
      steps: [
        { stat: "INT", target: 40 }, { stat: "DEX", target: 35 }, { stat: "VIT", target: 25 },
        { stat: "INT", target: 50 }, { stat: "DEX", target: 45 }, { stat: "VIT", target: 35 },
        { stat: "INT", target: 85 }, { stat: "DEX", target: 75 }, { stat: "VIT", target: 55 },
        { stat: "INT", target: 95 }, { stat: "DEX", target: 85 }, { stat: "VIT", target: 65 },
        { stat: "INT", target: 115 }, { stat: "DEX", target: 115 }, { stat: "VIT", target: 90 }, { stat: "AGI", target: 40 },
        { stat: "INT", target: 130 }, { stat: "DEX", target: 125 }, { stat: "VIT", target: 105 }, { stat: "AGI", target: 60 }
      ]
    },
    priest_battle_farm: {
      name: "🔨 打寶團戰牧流 (二道聖光＋全隊光環)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "AGI", target: 40 }, { stat: "STR", target: 35 }, { stat: "INT", target: 20 },
        { stat: "DEX", target: 30 }, { stat: "AGI", target: 50 }, { stat: "STR", target: 45 }, { stat: "INT", target: 25 },
        { stat: "AGI", target: 75 }, { stat: "STR", target: 70 }, { stat: "INT", target: 45 }, { stat: "DEX", target: 40 }, { stat: "VIT", target: 30 },
        { stat: "AGI", target: 80 }, { stat: "STR", target: 80 }, { stat: "INT", target: 55 }, { stat: "DEX", target: 50 }, { stat: "VIT", target: 40 },
        { stat: "STR", target: 105 }, { stat: "AGI", target: 100 }, { stat: "INT", target: 85 }, { stat: "DEX", target: 70 }, { stat: "VIT", target: 65 },
        { stat: "STR", target: 125 }, { stat: "AGI", target: 115 }, { stat: "INT", target: 110 }, { stat: "DEX", target: 85 }, { stat: "VIT", target: 85 }
      ]
    },
    sura_combo_burst: {
      name: "👊 修羅連招爆發流 (普攻連招＋虎砲羅剎)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "AGI", target: 40 }, { stat: "STR", target: 35 }, { stat: "VIT", target: 15 },
        { stat: "DEX", target: 30 }, { stat: "AGI", target: 50 }, { stat: "STR", target: 45 }, { stat: "VIT", target: 20 },
        { stat: "AGI", target: 75 }, { stat: "STR", target: 75 }, { stat: "DEX", target: 45 }, { stat: "VIT", target: 35 }, { stat: "INT", target: 30 },
        { stat: "STR", target: 90 }, { stat: "AGI", target: 85 }, { stat: "DEX", target: 55 }, { stat: "VIT", target: 45 }, { stat: "INT", target: 40 },
        { stat: "STR", target: 115 }, { stat: "AGI", target: 105 }, { stat: "VIT", target: 80 }, { stat: "INT", target: 65 }, { stat: "DEX", target: 70 },
        { stat: "STR", target: 130 }, { stat: "AGI", target: 115 }, { stat: "VIT", target: 100 }, { stat: "INT", target: 85 }, { stat: "DEX", target: 85 }
      ]
    },
    bard_support: {
      name: "🎵 純唱輔助詩人流 (六階段主INT/VIT)",
      steps: [
        { stat: "DEX", target: 45 }, { stat: "INT", target: 35 }, { stat: "VIT", target: 25 },
        { stat: "DEX", target: 50 }, { stat: "INT", target: 45 }, { stat: "VIT", target: 35 },
        { stat: "INT", target: 85 }, { stat: "VIT", target: 65 }, { stat: "DEX", target: 60 },
        { stat: "INT", target: 99 }, { stat: "VIT", target: 80 }, { stat: "DEX", target: 65 },
        { stat: "INT", target: 120 }, { stat: "VIT", target: 105 }, { stat: "DEX", target: 85 }, { stat: "AGI", target: 50 },
        { stat: "INT", target: 130 }, { stat: "VIT", target: 120 }, { stat: "DEX", target: 100 }, { stat: "AGI", target: 75 }
      ]
    },
    dancer_support: {
      name: "💃 純舞服務舞孃流 (六階段主INT/DEX)",
      steps: [
        { stat: "DEX", target: 50 }, { stat: "INT", target: 35 }, { stat: "VIT", target: 20 },
        { stat: "DEX", target: 55 }, { stat: "INT", target: 45 }, { stat: "VIT", target: 30 },
        { stat: "INT", target: 85 }, { stat: "DEX", target: 75 }, { stat: "VIT", target: 45 },
        { stat: "INT", target: 99 }, { stat: "DEX", target: 85 }, { stat: "VIT", target: 55 },
        { stat: "INT", target: 120 }, { stat: "DEX", target: 110 }, { stat: "VIT", target: 75 }, { stat: "AGI", target: 55 },
        { stat: "INT", target: 130 }, { stat: "DEX", target: 120 }, { stat: "VIT", target: 95 }, { stat: "AGI", target: 80 }
      ]
    },
    rogue_farm_loot: {
      name: "🗡️ 打寶尋寶流氓流 (先AGI/DEX後STR/INT)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "AGI", target: 45 }, { stat: "STR", target: 30 },
        { stat: "DEX", target: 35 }, { stat: "AGI", target: 55 }, { stat: "STR", target: 40 },
        { stat: "AGI", target: 85 }, { stat: "STR", target: 70 }, { stat: "DEX", target: 50 }, { stat: "VIT", target: 25 },
        { stat: "AGI", target: 90 }, { stat: "STR", target: 85 }, { stat: "DEX", target: 60 }, { stat: "VIT", target: 35 },
        { stat: "AGI", target: 110 }, { stat: "STR", target: 105 }, { stat: "INT", target: 70 }, { stat: "DEX", target: 75 }, { stat: "VIT", target: 55 },
        { stat: "STR", target: 125 }, { stat: "AGI", target: 120 }, { stat: "INT", target: 95 }, { stat: "DEX", target: 90 }, { stat: "VIT", target: 75 }
      ]
    },
    smith_farm_axe: {
      name: "⚒️ 戰斧打寶鐵匠流 (主STR/AGI後VIT/DEX)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "STR", target: 40 }, { stat: "AGI", target: 35 },
        { stat: "DEX", target: 30 }, { stat: "STR", target: 50 }, { stat: "AGI", target: 45 },
        { stat: "STR", target: 80 }, { stat: "AGI", target: 75 }, { stat: "DEX", target: 45 }, { stat: "VIT", target: 35 },
        { stat: "STR", target: 95 }, { stat: "AGI", target: 85 }, { stat: "DEX", target: 55 }, { stat: "VIT", target: 45 },
        { stat: "STR", target: 115 }, { stat: "AGI", target: 100 }, { stat: "VIT", target: 80 }, { stat: "DEX", target: 70 }, { stat: "LUK", target: 40 },
        { stat: "STR", target: 130 }, { stat: "AGI", target: 115 }, { stat: "VIT", target: 100 }, { stat: "DEX", target: 85 }, { stat: "LUK", target: 60 }
      ]
    },
    alchemist_farm_pot: {
      name: "🧪 藥水打寶煉金流 (主INT/STR後DEX/VIT)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "INT", target: 40 }, { stat: "STR", target: 35 },
        { stat: "DEX", target: 35 }, { stat: "INT", target: 50 }, { stat: "STR", target: 45 },
        { stat: "INT", target: 85 }, { stat: "STR", target: 75 }, { stat: "DEX", target: 50 }, { stat: "VIT", target: 30 },
        { stat: "INT", target: 95 }, { stat: "STR", target: 85 }, { stat: "DEX", target: 60 }, { stat: "VIT", target: 45 },
        { stat: "INT", target: 120 }, { stat: "STR", target: 105 }, { stat: "DEX", target: 80 }, { stat: "VIT", target: 70 },
        { stat: "INT", target: 130 }, { stat: "STR", target: 125 }, { stat: "DEX", target: 95 }, { stat: "VIT", target: 90 }
      ]
    },
    sin_crit_katar: {
      name: "🗡️ 暴擊拳刃流 (主AGI/STR/LUK後DEX/VIT)",
      steps: [
        { stat: "DEX", target: 20 }, { stat: "AGI", target: 45 }, { stat: "STR", target: 30 }, { stat: "LUK", target: 20 },
        { stat: "DEX", target: 25 }, { stat: "AGI", target: 55 }, { stat: "STR", target: 40 }, { stat: "LUK", target: 30 },
        { stat: "AGI", target: 85 }, { stat: "STR", target: 75 }, { stat: "LUK", target: 55 }, { stat: "DEX", target: 40 }, { stat: "VIT", target: 25 },
        { stat: "AGI", target: 95 }, { stat: "STR", target: 85 }, { stat: "LUK", target: 65 }, { stat: "DEX", target: 50 }, { stat: "VIT", target: 35 },
        { stat: "AGI", target: 110 }, { stat: "STR", target: 105 }, { stat: "LUK", target: 80 }, { stat: "VIT", target: 65 }, { stat: "DEX", target: 65 },
        { stat: "AGI", target: 120 }, { stat: "STR", target: 120 }, { stat: "LUK", target: 90 }, { stat: "VIT", target: 85 }, { stat: "DEX", target: 80 }
      ]
    },
    sin_dual_dagger: {
      name: "⚔️ 雙刀連斬流 (主STR/AGI/DEX後VIT)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "AGI", target: 40 }, { stat: "STR", target: 35 },
        { stat: "DEX", target: 35 }, { stat: "AGI", target: 50 }, { stat: "STR", target: 45 },
        { stat: "STR", target: 80 }, { stat: "AGI", target: 80 }, { stat: "DEX", target: 55 }, { stat: "VIT", target: 30 },
        { stat: "STR", target: 95 }, { stat: "AGI", target: 90 }, { stat: "DEX", target: 65 }, { stat: "VIT", target: 40 },
        { stat: "STR", target: 115 }, { stat: "AGI", target: 110 }, { stat: "DEX", target: 80 }, { stat: "VIT", target: 70 },
        { stat: "STR", target: 130 }, { stat: "AGI", target: 120 }, { stat: "DEX", target: 95 }, { stat: "VIT", target: 90 }
      ]
    },
    hunter_adl_falcon: {
      name: "🦅 鷹暴狼擊流 (主AGI/DEX/LUK後VIT/INT)",
      steps: [
        { stat: "DEX", target: 35 }, { stat: "AGI", target: 40 }, { stat: "LUK", target: 20 },
        { stat: "DEX", target: 45 }, { stat: "AGI", target: 50 }, { stat: "LUK", target: 25 },
        { stat: "AGI", target: 80 }, { stat: "DEX", target: 80 }, { stat: "LUK", target: 55 }, { stat: "VIT", target: 25 },
        { stat: "AGI", target: 90 }, { stat: "DEX", target: 90 }, { stat: "LUK", target: 65 }, { stat: "VIT", target: 35 },
        { stat: "AGI", target: 110 }, { stat: "DEX", target: 110 }, { stat: "LUK", target: 85 }, { stat: "VIT", target: 65 }, { stat: "INT", target: 40 },
        { stat: "AGI", target: 120 }, { stat: "DEX", target: 120 }, { stat: "LUK", target: 100 }, { stat: "VIT", target: 85 }, { stat: "INT", target: 60 }
      ]
    },
    hunter_trap_int: {
      name: "🎯 陷阱清怪流 (主DEX/INT後VIT/AGI)",
      steps: [
        { stat: "DEX", target: 40 }, { stat: "INT", target: 35 }, { stat: "VIT", target: 20 },
        { stat: "DEX", target: 50 }, { stat: "INT", target: 45 }, { stat: "VIT", target: 30 },
        { stat: "DEX", target: 85 }, { stat: "INT", target: 80 }, { stat: "VIT", target: 45 }, { stat: "AGI", target: 35 },
        { stat: "DEX", target: 95 }, { stat: "INT", target: 90 }, { stat: "VIT", target: 55 }, { stat: "AGI", target: 45 },
        { stat: "DEX", target: 115 }, { stat: "INT", target: 115 }, { stat: "VIT", target: 80 }, { stat: "AGI", target: 65 },
        { stat: "DEX", target: 125 }, { stat: "INT", target: 125 }, { stat: "VIT", target: 100 }, { stat: "AGI", target: 80 }
      ]
    },
    rk_dragon_breath: {
      name: "🐉 龍息體魔流 (三轉起主VIT/INT血魔核爆)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "STR", target: 35 }, { stat: "AGI", target: 30 }, { stat: "VIT", target: 20 },
        { stat: "DEX", target: 35 }, { stat: "STR", target: 45 }, { stat: "AGI", target: 35 }, { stat: "VIT", target: 30 },
        { stat: "VIT", target: 75 }, { stat: "STR", target: 65 }, { stat: "DEX", target: 55 }, { stat: "INT", target: 45 },
        { stat: "VIT", target: 90 }, { stat: "INT", target: 65 }, { stat: "DEX", target: 65 }, { stat: "STR", target: 65 },
        { stat: "VIT", target: 120 }, { stat: "INT", target: 110 }, { stat: "DEX", target: 85 }, { stat: "STR", target: 75 },
        { stat: "VIT", target: 130 }, { stat: "INT", target: 130 }, { stat: "DEX", target: 100 }, { stat: "STR", target: 85 }
      ]
    },
    rk_agi_crit: {
      name: "⚔️ 速暴魔力劍流 (主AGI/STR/LUK後DEX/VIT)",
      steps: [
        { stat: "DEX", target: 20 }, { stat: "AGI", target: 40 }, { stat: "STR", target: 35 }, { stat: "LUK", target: 15 },
        { stat: "DEX", target: 25 }, { stat: "AGI", target: 50 }, { stat: "STR", target: 45 }, { stat: "LUK", target: 25 },
        { stat: "AGI", target: 85 }, { stat: "STR", target: 75 }, { stat: "LUK", target: 50 }, { stat: "DEX", target: 40 }, { stat: "VIT", target: 25 },
        { stat: "AGI", target: 95 }, { stat: "STR", target: 85 }, { stat: "LUK", target: 60 }, { stat: "DEX", target: 50 }, { stat: "VIT", target: 35 },
        { stat: "AGI", target: 115 }, { stat: "STR", target: 110 }, { stat: "LUK", target: 80 }, { stat: "VIT", target: 65 }, { stat: "DEX", target: 65 },
        { stat: "AGI", target: 125 }, { stat: "STR", target: 125 }, { stat: "LUK", target: 95 }, { stat: "VIT", target: 85 }, { stat: "DEX", target: 80 }
      ]
    },
    rg_shield_tank: {
      name: "🛡️ 盾反犧牲流 (主VIT/DEX副INT重裝守護)",
      steps: [
        { stat: "VIT", target: 40 }, { stat: "DEX", target: 30 }, { stat: "INT", target: 20 },
        { stat: "VIT", target: 50 }, { stat: "DEX", target: 35 }, { stat: "INT", target: 25 },
        { stat: "VIT", target: 90 }, { stat: "DEX", target: 65 }, { stat: "INT", target: 50 }, { stat: "STR", target: 35 },
        { stat: "VIT", target: 99 }, { stat: "DEX", target: 75 }, { stat: "INT", target: 60 }, { stat: "STR", target: 45 },
        { stat: "VIT", target: 120 }, { stat: "DEX", target: 95 }, { stat: "INT", target: 85 }, { stat: "STR", target: 70 },
        { stat: "VIT", target: 130 }, { stat: "DEX", target: 115 }, { stat: "INT", target: 105 }, { stat: "STR", target: 90 }
      ]
    },
    rg_holy_spear: {
      name: "🔱 聖矛審判流 (主STR/AGI/INT後DEX/VIT)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "STR", target: 35 }, { stat: "AGI", target: 30 }, { stat: "INT", target: 20 },
        { stat: "DEX", target: 30 }, { stat: "STR", target: 45 }, { stat: "AGI", target: 40 }, { stat: "INT", target: 25 },
        { stat: "STR", target: 75 }, { stat: "AGI", target: 70 }, { stat: "INT", target: 55 }, { stat: "DEX", target: 45 }, { stat: "VIT", target: 30 },
        { stat: "STR", target: 85 }, { stat: "AGI", target: 80 }, { stat: "INT", target: 65 }, { stat: "DEX", target: 55 }, { stat: "VIT", target: 40 },
        { stat: "STR", target: 110 }, { stat: "AGI", target: 100 }, { stat: "INT", target: 95 }, { stat: "DEX", target: 75 }, { stat: "VIT", target: 65 },
        { stat: "STR", target: 125 }, { stat: "AGI", target: 115 }, { stat: "INT", target: 115 }, { stat: "DEX", target: 90 }, { stat: "VIT", target: 85 }
      ]
    },
    wz_elem_nuke: {
      name: "☄️ 四象禁咒流 (主INT/DEX後VIT全場核爆)",
      steps: [
        { stat: "INT", target: 45 }, { stat: "DEX", target: 35 }, { stat: "VIT", target: 15 },
        { stat: "INT", target: 55 }, { stat: "DEX", target: 45 }, { stat: "VIT", target: 25 },
        { stat: "INT", target: 95 }, { stat: "DEX", target: 80 }, { stat: "VIT", target: 40 },
        { stat: "INT", target: 99 }, { stat: "DEX", target: 90 }, { stat: "VIT", target: 55 },
        { stat: "INT", target: 120 }, { stat: "DEX", target: 115 }, { stat: "VIT", target: 80 },
        { stat: "INT", target: 130 }, { stat: "DEX", target: 130 }, { stat: "VIT", target: 100 }
      ]
    },
    wz_ghost_prison: {
      name: "👻 白色念力流 (主INT/VIT/DEX念屬雙倍)",
      steps: [
        { stat: "INT", target: 40 }, { stat: "VIT", target: 30 }, { stat: "DEX", target: 25 },
        { stat: "INT", target: 50 }, { stat: "VIT", target: 40 }, { stat: "DEX", target: 35 },
        { stat: "INT", target: 90 }, { stat: "VIT", target: 65 }, { stat: "DEX", target: 65 },
        { stat: "INT", target: 99 }, { stat: "VIT", target: 75 }, { stat: "DEX", target: 75 },
        { stat: "INT", target: 120 }, { stat: "VIT", target: 100 }, { stat: "DEX", target: 95 },
        { stat: "INT", target: 130 }, { stat: "VIT", target: 115 }, { stat: "DEX", target: 115 }
      ]
    },
    sg_spirit_wave: {
      name: "✨ 自然波法流 (主INT/DEX後VIT精靈齊射)",
      steps: [
        { stat: "INT", target: 45 }, { stat: "DEX", target: 35 }, { stat: "VIT", target: 15 },
        { stat: "INT", target: 55 }, { stat: "DEX", target: 45 }, { stat: "VIT", target: 25 },
        { stat: "INT", target: 95 }, { stat: "DEX", target: 75 }, { stat: "VIT", target: 45 },
        { stat: "INT", target: 99 }, { stat: "DEX", target: 85 }, { stat: "VIT", target: 60 },
        { stat: "INT", target: 120 }, { stat: "DEX", target: 110 }, { stat: "VIT", target: 85 },
        { stat: "INT", target: 130 }, { stat: "DEX", target: 125 }, { stat: "VIT", target: 105 }
      ]
    },
    sg_spell_fist: {
      name: "👊 魔拳暗詠流 (主AGI/INT後DEX/VIT連打)",
      steps: [
        { stat: "AGI", target: 40 }, { stat: "INT", target: 35 }, { stat: "DEX", target: 20 },
        { stat: "AGI", target: 50 }, { stat: "INT", target: 45 }, { stat: "DEX", target: 25 },
        { stat: "AGI", target: 85 }, { stat: "INT", target: 80 }, { stat: "DEX", target: 45 }, { stat: "VIT", target: 25 },
        { stat: "AGI", target: 95 }, { stat: "INT", target: 90 }, { stat: "DEX", target: 55 }, { stat: "VIT", target: 35 },
        { stat: "INT", target: 115 }, { stat: "AGI", target: 110 }, { stat: "DEX", target: 75 }, { stat: "VIT", target: 65 },
        { stat: "INT", target: 130 }, { stat: "AGI", target: 120 }, { stat: "DEX", target: 90 }, { stat: "VIT", target: 85 }
      ]
    },
    tk_star_emperor: {
      name: "🥋 跆拳拳聖天帝流 (高速體術＋日月星爆發)",
      steps: [
        { stat: "DEX", target: 25 }, { stat: "AGI", target: 40 }, { stat: "STR", target: 35 }, { stat: "LUK", target: 15 },
        { stat: "DEX", target: 35 }, { stat: "AGI", target: 50 }, { stat: "STR", target: 45 }, { stat: "LUK", target: 25 },
        { stat: "STR", target: 80 }, { stat: "AGI", target: 80 }, { stat: "DEX", target: 55 }, { stat: "LUK", target: 45 }, { stat: "VIT", target: 30 },
        { stat: "STR", target: 90 }, { stat: "AGI", target: 90 }, { stat: "DEX", target: 65 }, { stat: "LUK", target: 55 }, { stat: "VIT", target: 40 },
        { stat: "STR", target: 115 }, { stat: "AGI", target: 110 }, { stat: "DEX", target: 80 }, { stat: "VIT", target: 70 }, { stat: "LUK", target: 70 },
        { stat: "STR", target: 130 }, { stat: "AGI", target: 120 }, { stat: "DEX", target: 95 }, { stat: "VIT", target: 90 }, { stat: "LUK", target: 85 }
      ]
    }
  };

  window.ensureCharAutoStatCfg = function (c) {





    if (!c) return null;
    if (!c.autoStatCfg || !Array.isArray(c.autoStatCfg.steps)) {
      c.autoStatCfg = {
        enabled: false,
        preset: "priest_main_heal",
        steps: [
          { stat: "AGI", target: 20 },
          { stat: "DEX", target: 20 },
          { stat: "VIT", target: 10 },
          { stat: "AGI", target: 30 }
        ]
      };
    }
    return c.autoStatCfg;
  };

  window.runAutoAllocateStats = function (idx, silent) {
    try {
      if (typeof state === "undefined" || !Array.isArray(state.chars)) return 0;
      const c = state.chars[idx];
      if (!c || (c.statPts || 0) <= 0) return 0;
      const cfg = window.ensureCharAutoStatCfg(c);
      if (!cfg || !cfg.enabled || !Array.isArray(cfg.steps) || cfg.steps.length === 0) return 0;
      if (!c.stats) c.stats = { STR: 1, AGI: 1, VIT: 1, INT: 1, DEX: 1, LUK: 1 };

      let totalSpent = 0;
      let guard = 0;
      const maxStatCap = typeof window.getMaxStatCap === "function" ? window.getMaxStatCap(c) : 99;

      while ((c.statPts || 0) > 0 && guard < 1500) {
        guard++;
        let activeStep = null;
        for (let i = 0; i < cfg.steps.length; i++) {
          const stp = cfg.steps[i];
          if (!stp || !stp.stat) continue;
          const cap = Math.min(maxStatCap, Math.max(1, parseInt(stp.target, 10) || 1));
          const cur = c.stats[stp.stat] || 1;
          if (cur < cap && cur < maxStatCap) {
            activeStep = { stat: stp.stat, target: cap };
            break;
          }
        }

        if (!activeStep) break;

        const curVal = c.stats[activeStep.stat] || 1;
        const cost = window.getStatCost(curVal, maxStatCap);
        if ((c.statPts || 0) < cost) break;

        c.stats[activeStep.stat] = curVal + 1;
        c.statPts -= cost;
        totalSpent += cost;
      }

      if (totalSpent > 0) {
        if (idx === (typeof activeIdx !== "undefined" ? activeIdx : 0)) {
          pendingStats = {};
          pendingCost = 0;
          const win = document.getElementById("ro-classic-mid-win");
          if (win) win.dataset.lastSig = "";
        }
        if (!silent && typeof addLog === "function") {
          const nextUnfinished = cfg.steps.find(function (s) {
            return s && (c.stats[s.stat] || 1) < Math.min(maxStatCap, parseInt(s.target, 10) || 1);
          });
          const nextTxt = nextUnfinished
            ? ("目前進度 ➔ " + nextUnfinished.stat + " (" + (c.stats[nextUnfinished.stat] || 1) + "/" + nextUnfinished.target + ")")
            : "✅ 所有階段目標皆已達成！";
          addLog(idx, "⚙️ 【階段自動配點】消耗 " + totalSpent + " 點素質點（剩餘 " + c.statPts + " 點）｜" + nextTxt, "log-sys");
        }
      }
      return totalSpent;
    } catch (e) {
      return 0;
    }
  };

  setInterval(function () {
    const pChar = document.getElementById("ro-page-char");
    if (pChar && pChar.style.display === "none") return;
    syncStatOverlay();
  }, 500);

  // ==================== 二、原版經驗升級、暴擊無視防禦、命中迴避與 VIT 補品 (combat_patch) ====================
  function getGainStatPtsByLv(newLv) {
    if (newLv <= 99) return Math.floor((newLv - 1) / 5) + 3;
    if (newLv <= 150) return Math.floor((newLv - 100) / 10) + 23;
    return Math.floor((newLv - 151) / 7) + 28;
  }

  if (typeof giveExp === "function") {
    giveExp = function (idx, bExp, jExp) {
      const c = state.chars[idx];
      c.baseExp += bExp;
      c.jobExp += jExp;
      const tier = (typeof JOBS !== "undefined" && JOBS[c.job]) ? JOBS[c.job].tier : 0;
      const maxB = tier >= 4 ? 250 : (tier === 3 ? 200 : 99);
      const rebExpMult = c.isRebirth ? 2.0 : 1.0;

      const calcReqBaseExp = function (lv) {
        const earlyBaseMult = lv <= 30 ? 5 : 20;
        return Math.floor((lv * 350 + Math.pow(lv, 2) * 18) * earlyBaseMult * rebExpMult);
      };
      while (c.baseExp >= calcReqBaseExp(c.baseLv) && c.baseLv < maxB) {
        c.baseExp -= calcReqBaseExp(c.baseLv);
        c.baseLv++;
        const gain = getGainStatPtsByLv(c.baseLv);
        c.statPts += gain;
        if (typeof addLog === "function") {
          addLog(idx, "🎉 Base 升級至 Lv." + c.baseLv + "！(原版公式獲得素質點 +" + gain + ")", "log-sys");
        }
        if (typeof window.runAutoAllocateStats === "function") {
          window.runAutoAllocateStats(idx, false);
        }
        const st = getStats(c);
        c.hp = st.maxHp;
        c.sp = st.maxSp;
      }

      const isAdvT2 = c.isRebirth && tier === 2;
      const maxJ = c.job === "novice" ? 10 : (tier >= 4 ? 50 : ((tier === 3 || isAdvT2) ? 70 : 50));
      const calcReqJobExp = function (jlv) {
        const earlyJobMult = (jlv <= 30 && tier <= 1) ? 5 : 20;
        return Math.floor((jlv * 260 + Math.pow(jlv, 2) * 14) * earlyJobMult * rebExpMult);
      };

      while (c.jobExp >= calcReqJobExp(c.jobLv) && c.jobLv < maxJ) {
        c.jobExp -= calcReqJobExp(c.jobLv);
        c.jobLv++;
        c.skillPts += 1;
        if (typeof addLog === "function") {
          addLog(idx, "✨ Job 升級至 Lv." + c.jobLv + "！(技能點 +1)", "log-sys");
        }
        if (typeof window.runAutoAllocateSkills === "function") {
          window.runAutoAllocateSkills(idx, false);
        }
      }

    };
  }
  function updateExtraStatPanel() {
    let st = null;
    try {
      const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
      if (typeof state !== "undefined" && state.chars && typeof getStats === "function") {
        st = getStats(state.chars[idx]);
      }
    } catch (e) {}

    if (!st) return;

    let defRow = null;
    const divs = document.querySelectorAll("div");
    for (let i = 0; i < divs.length; i++) {
      const d = divs[i];
      if ((d.textContent || "").includes("DEF:") && d.querySelectorAll("div").length === 0) {
        defRow = d;
        break;
      }
    }
    if (!defRow || !defRow.parentNode) return;

    let extraBox = document.getElementById("ro-extra-derived-box");
    if (!extraBox) {
      extraBox = document.createElement("div");
      extraBox.id = "ro-extra-derived-box";
      extraBox.style.cssText = "margin-top:6px; padding-top:6px; border-top:1px dashed #444; font-size:12px; color:#b0bec5; line-height:1.6;";
      defRow.parentNode.insertBefore(extraBox, defRow.nextSibling);
    }

    extraBox.innerHTML = '<div style="display:flex; justify-content:space-between;"><span>MDEF(魔防): <b style="color:#fff">' + st.mdef + '</b></span><span>Hit(命中): <b style="color:#4fc3f7">' + st.hit + '</b></span></div>' +
      '<div style="display:flex; justify-content:space-between;"><span>Flee(迴避): <b style="color:#2ecc71">' + st.flee + '</b> <small>(完迴' + st.luckyDodge + '%)</small></span><span>Crit(暴擊): <b style="color:#ff79c6">' + st.crit + '%</b></span></div>';
  }

    const _AOE_SKILL_LIST = [
    "迴旋踢", "紅焰腳", "太陽爆炸", "朔月腳", "滿月腳", "流星殞落", "拳皇降臨", "創星之書", "天地一月", "天地萬星", "天命落星", "天晨一陽", "天晨一月", "天陽", "天月", "天星", "天氣神陽", "天氣神月", "天星地行",
    "邪靈爆炸", "艾斯哈", "艾斯核", "死靈淨化", "白虎符", "朱雀符", "玄武符", "四方神符", "四方五行陣",
    "怒爆", "怪物互擊", "騎乘攻擊", "聖十字審判", "支配烙印", "創世之光", "大地毀滅", "半月斬", "致命爆裂", "風壓飛刃", "水龍之息", "天龍氣息", "橫劈斬", "聖十字雨", "交錯審判", "末日審判", "霸權震域",
    "心靈爆破", "火球術", "火焰之壁", "火之獵殺", "火柱攻擊", "雷爆術", "崩裂術", "霜凍之術", "暴風雪", "怒雷強擊", "隕石術", "念力連擊", "重力原野", "碧血隕石", "寒冰濃霧", "凍僵術", "毀滅彗星", "連鎖電擊", "大地扭曲", "屬性漩渦", "靈魂爆炸", "魔力凍結", "超自然波", "鑽石星塵", "大地墳場", "聖槍刺擊", "雲殺", "極限真空", "烈焰燎原", "雷霆大地", "鑽石風暴", "大地驅動", "劇毒沼澤", "元素爆裂", "焰火之徑", "豔紅魔矢", "萬紫千紅", "冰晶之雨", "水晶波爆", "龍捲風暴", "毀滅颶風", "地層震動", "震裂術", "神秘幻象", "星際突襲",
    "箭雨", "箭雨風暴", "大暴雨", "冷笑話", "驚聲尖叫", "支配者之舞", "重金屬音樂", "毀滅之聲", "殘響", "殘響(樂師)", "榴霰彈", "雷管", "燃燒陷阱", "冰封陷阱", "定時爆炸陷阱", "地雷陷阱", "銳利射擊", "獵鷹迴旋", "深淵致盲陷阱", "堅固地刺陷阱", "疾風爆裂陷阱", "烈焰焚燒陷阱", "疾風暴風雨", "玫瑰綻放", "金屬狂怒",
    "潛擊", "致命威脅", "虛擊炸彈", "烈火戰車", "人體彩繪", "靈巧刺擊", "深淵方陣", "深淵之焰", "連鎖反應射擊", "終結深淵打擊", "無影之牙", "毒性感染", "黑暗瞬間", "惡靈威脅", "迴旋刀刃", "迴旋十字斬", "毒霧", "野蠻衝擊", "神力撞擊", "影刃旋舞", "舞動血刃",
    "十字驅魔攻擊", "審判", "聖靈鎮魂", "制裁謳歌", "神聖花雨", "驅魔風暴", "虎砲", "羅剎破凰擊", "天羅地網", "地雷震", "爆氣散彈", "旋風腿", "雷光彈", "獅子吼", "聖油洗禮", "爆破衝擊", "焰魔散彈", "第一擊:烙印", "第二擊:信念", "第三擊:懲治", "第二擊:審判", "第三擊:淨化", "第二擊:火焰滅絕", "第三擊:火焰彈", "神聖裁決", "聖靈風暴",
    "手推車攻擊", "大地之擊", "戰斧颶風", "加農砲", "岩漿噴發", "火焰噴射器", "液體冷卻彈", "自我毀滅", "烈火戰車(機甲)", "火煙瓶投擲", "強酸攻擊", "氣泡蟲召喚", "手推車加農砲", "手推車龍捲風", "瘋狂野草", "爆炸孢子", "惡魔火焰", "戰斧踏滅", "衝擊撼動", "閃光衝擊波", "混亂荊棘", "爆裂火藥", "粉塵大爆炸", "神秘粉末", "強酸禁地(地/火/風/水)"
  ];
  let _cachedMagicNames = null;
  function _isMagicSkillMessage(msg) {
    if (msg.includes("魔法")) return true;
    if (!_cachedMagicNames && typeof SKILLS !== "undefined") {
      _cachedMagicNames = [];
      for (const k in SKILLS) {
        if (SKILLS[k] && SKILLS[k].type === "magic" && SKILLS[k].name) _cachedMagicNames.push(SKILLS[k].name);
      }
    }
    return !!(_cachedMagicNames && _cachedMagicNames.some(function (n) { return msg.includes("《" + n + "》") || msg.includes("【" + n + "】"); }));
  }

  if (typeof addLog === "function" && !addLog._combatCritPatched) {
    const origAddLogCombat = addLog;
    addLog = function (idx, msg, cls) {
      try {
        if (typeof msg !== "string") return origAddLogCombat(idx, msg, cls);
        const _isEnc = msg.includes("遭遇");
        const _isDeal = (msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成");
        const _isTake = (msg.includes("受到【") || msg.includes("受到") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成");
        const _isKill = msg.includes("擊倒");
        const _isDrink = msg.includes("飲用【紅色藥水】");
        const _isCastOnly = !_isDeal && msg.includes("施放");
        if (!_isEnc && !_isDeal && !_isTake && !_isKill && !_isDrink && !_isCastOnly) {
          return origAddLogCombat(idx, msg, cls);
        }
        const c = state.chars[idx];
        if (c && typeof getStats === "function" && typeof mobs !== "undefined" && mobs[idx]) {
          const st = getStats(c);
          const mob = mobs[idx];
          if (!mob.size && window.RO_SIZE_SYS) mob.size = window.RO_SIZE_SYS.resolveMobSize(mob.name);
          const mSizeTag = mob.size || "中";
          if (_isEnc && msg.includes("【" + mob.name + "】") && !msg.includes("體型)")) {
            msg = msg.replace("【" + mob.name + "】", "【" + mob.name + " (" + mSizeTag + "體型)】");
          }
          // === 正版 RO 武器體型修正與體型特攻卡片計算（僅物理攻擊／物理技能生效，魔法不受懲罰） ===
          if (_isDeal && window.RO_SIZE_SYS) {
            const isMagicLog = _isMagicSkillMessage(msg);
            if (!isMagicLog) {
              const rHandEq = (c.equip && (c.equip.r_hand || c.equip.rHand)) || null;
              const tmpCharForSize = Object.assign({}, c, {
                equip: { rHand: rHandEq },
                _buffs: c.activeBuffs || {}
              });
              const szRes = window.RO_SIZE_SYS.getWeaponSizeMod(tmpCharForSize, mob);
              const mDmgSz = msg.match(/造成 (\d+)/);
              if (mDmgSz && szRes && Math.abs(szRes.totalMult - 1.0) > 0.001) {
                const origPhysDmg = parseInt(mDmgSz[1], 10);
                const adjPhysDmg = Math.max(1, Math.floor(origPhysDmg * szRes.totalMult));
                const diffDmg = adjPhysDmg - origPhysDmg;
                mob.curHp -= diffDmg;
                msg = msg.replace("造成 " + origPhysDmg, "造成 " + adjPhysDmg + " [體型" + mSizeTag + ":" + Math.round(szRes.totalMult * 100) + "%]");
              }
            }
          }
          const AOE_SKILL_NAMES = _AOE_SKILL_LIST;


          const isMvpMob = (mob.name || "").includes("MVP");

                    // 計算同隊同地圖掛機人數（用於動態擴增怪群與 MVP 護衛數量）
          const myPartyId = c.partyId === undefined ? 1 : c.partyId;
          const sameSquadMapCount = (myPartyId > 0 && typeof state !== "undefined" && Array.isArray(state.chars))
            ? Math.max(1, state.chars.filter(function (m, mi) {
                return m && (typeof running !== "undefined" && running[mi]) && (m.partyId === undefined ? 1 : m.partyId) === myPartyId && m.map === c.map;
              }).length)
            : 1;

          // 1. 動態怪物強度縮放（單人基礎 3 倍血/1.2 倍攻；開啟集中打依參戰人數縮放，8 人約 11 倍血/1.5 倍攻）
          if (!mob._packInit) {
            mob._packInit = true;
            mob._packMobs = [];
            mob._mvpSummonWaves = 0;

            const squadFocusMates = (myPartyId > 0 && typeof state !== "undefined" && Array.isArray(state.chars))
              ? state.chars.filter(function (m, mi) {
                  if (!m || m.hp <= 0 || m._deadUntil) return false;
                  const mMode = (m.botCfg && m.botCfg.combatMode) || m.combatMode || "solo";
                  const mActive = (typeof running !== "undefined" && running[mi]) || (mMode === "support");
                  return mActive && (m.partyId === undefined ? 1 : m.partyId) === myPartyId && m.map === c.map;
                })
              : [c];
            const hasFocusFighter = squadFocusMates.some(function (m) {
              const md = (m.botCfg && m.botCfg.combatMode) || m.combatMode || "solo";
              return md === "focus";
            });
            const scaleMembers = (hasFocusFighter && squadFocusMates.length > 1) ? squadFocusMates.length : 1;
            const hpScale = Math.min(24.0, 3.0 + (scaleMembers - 1) * 1.15);
            const atkScale = Math.min(2.0, 1.2 + (scaleMembers - 1) * 0.043);
            const focusDropMult = (scaleMembers > 1) ? (1 + Math.max(0, 0.40 - (scaleMembers - 1) * 0.045)) : 1.0;
            const focusExpMult = (scaleMembers > 1) ? Math.min(1.5, 1 + Math.max(0, (hpScale / 3.0) - 1) * 0.08) : 1.0;
            const baseRawHp = mob.maxHp || mob.hp || mob.curHp || 100;
            const scaledHp = Math.max(10, Math.floor(baseRawHp * hpScale));
            mob.hp = scaledHp;
            mob.maxHp = scaledHp;
            mob.curHp = scaledHp;
            mob.atk = Math.max(1, Math.floor((mob.atk || 10) * atkScale));
            if (focusExpMult > 1.0) {
              mob.exp = Math.max(1, Math.floor((mob.exp || 10) * focusExpMult));
              mob.jexp = Math.max(1, Math.floor((mob.jexp || 10) * focusExpMult));
            }
            mob._focusScaleMembers = scaleMembers;
            mob._focusDropMult = focusDropMult;
            mob._focusExpMult = focusExpMult;

            if (scaleMembers > 1) {
              const bonusPctTxt = Math.round((focusDropMult - 1) * 100);
              const expBonusPctTxt = Math.round((focusExpMult - 1) * 100);
              origAddLogCombat(idx, "🔥 【集火動態強化】(" + scaleMembers + "人參戰) 【" + mob.name + "】體力提升至 " + hpScale.toFixed(1) + " 倍 (" + scaledHp.toLocaleString() + " HP)、攻擊 " + atkScale.toFixed(2) + " 倍｜經驗補償 +" + expBonusPctTxt + "%" + (bonusPctTxt > 0 ? ("｜掉寶紅利 +" + bonusPctTxt + "%") : "") + "！", "log-sys");
            }


            if (!isMvpMob) {
              const rPack = Math.random() * 100;
              let extraCnt = 0;
              if (rPack < 20) extraCnt = 0;                                     // 20%: 基礎單隻
              else if (rPack < 60) extraCnt = 1 + Math.floor(Math.random() * 4);  // 40%: 基礎小怪群 (2~5隻)
              else if (rPack < 85) extraCnt = 5 + Math.floor(Math.random() * 5);  // 25%: 基礎中型暴走 (6~10隻)
              else if (rPack < 95) extraCnt = 10 + Math.floor(Math.random() * 6); // 10%: 基礎大型怪群 (11~16隻)
              else extraCnt = 16 + Math.floor(Math.random() * 9);                 //  5%: 基礎史詩暴走 (17~25隻)

              // 同隊同地圖每多 1 名隊友，額外多引來 0~3 隻魔物（總上限封頂 88 隻）
              if (sameSquadMapCount > 1) {
                for (let tm = 1; tm < sameSquadMapCount; tm++) {
                  extraCnt += Math.floor(Math.random() * 4);
                }
              }
              if (extraCnt > 87) extraCnt = 87;

              if (extraCnt > 0) {
                for (let p = 0; p < extraCnt; p++) {
                  mob._packMobs.push({
                    name: mob.name + "#" + (p + 2),
                    rawName: mob.name,
                    curHp: scaledHp,
                    maxHp: scaledHp,
                    atk: mob.atk,
                    exp: mob.exp || 10,
                    jexp: mob.jexp || 10,
                    zeny: mob.zeny || 10,
                    drop: mob.drop || "",
                    eq: mob.eq || "",
                    card: mob.card || "",
                    _focusDropMult: focusDropMult,
                    _focusExpMult: focusExpMult
                  });

                }
                const totalPack = extraCnt + 1;
                const warnTag = totalPack >= 30 ? "🚨 【百怪魔物攻城！】" : (totalPack >= 12 ? "🔥 【大型怪群圍攻！】" : "⚠️ 【遭遇怪群】");
                origAddLogCombat(idx, warnTag + "【" + mob.name + "】帶著 " + extraCnt + " 隻同伴同時襲來（共 " + totalPack + " 隻）！", "log-dmg");
              }
            }
          }

          // 2. MVP Boss 戰鬥中召喚護衛小弟（最多 10 波，35% 觸發機率，每波 3 + floor(同隊人數/2) 隻，總上限封頂 88 隻）
          if (isMvpMob && mob.curHp > 0 && (mob._mvpSummonWaves || 0) < 10 && msg.includes("造成")) {
            const aliveSlaves = (mob._packMobs || []).filter(function (pm) { return pm.curHp > 0; }).length;
            if (aliveSlaves <= 1 && Math.random() < 0.35) {
              mob._mvpSummonWaves = (mob._mvpSummonWaves || 0) + 1;
              const curMapObj = (typeof MAPS !== "undefined" && c.map && MAPS[c.map]) ? MAPS[c.map] : null;
              const slavePool = (curMapObj && Array.isArray(curMapObj.mobs))
                ? curMapObj.mobs.filter(function (m) { return m && m.name && !m.name.includes("MVP"); })
                : [];
              const maxCanSummon = Math.max(0, 87 - aliveSlaves);
              const summonCnt = Math.min(maxCanSummon, 3 + Math.floor(sameSquadMapCount / 2));
              const summonedNames = [];
              for (let s = 0; s < summonCnt; s++) {

                const tpl = slavePool.length > 0
                  ? slavePool[Math.floor(Math.random() * slavePool.length)]
                  : { name: "皇家禁衛小弟", hp: Math.floor((mob.maxHp || 1000) * 0.18), atk: Math.floor((mob.atk || 50) * 0.55), exp: Math.floor((mob.exp || 100) * 0.2), jexp: Math.floor((mob.jexp || 100) * 0.2), zeny: Math.floor((mob.zeny || 50) * 0.2), drop: "" };
                mob._packMobs.push({
                  name: tpl.name + "(護衛)",
                  rawName: tpl.name,
                  curHp: tpl.hp || 200,
                  maxHp: tpl.hp || 200,
                  atk: tpl.atk || 25,
                  exp: tpl.exp || 30,
                  jexp: tpl.jexp || 25,
                  zeny: tpl.zeny || 25,
                  drop: tpl.drop || "",
                  eq: tpl.eq || "",
                  card: tpl.card || ""
                });
                if (!summonedNames.includes(tpl.name)) summonedNames.push(tpl.name);
              }
              origAddLogCombat(idx, "👑 【" + mob.name + "】發動《召喚護衛》(第" + mob._mvpSummonWaves + "/10波)！召來了【" + summonedNames.join("、") + "】共 " + summonCnt + " 隻護衛小弟！", "log-dmg");
            }
          }

          // 3. 範圍技能橫掃所有存活伴隨怪物／MVP護衛（完整掉落檢定 + 單行濃縮戰報防洗頻）
          if (msg.includes("造成") && Array.isArray(mob._packMobs) && mob._packMobs.length > 0) {
            const isAoe = AOE_SKILL_NAMES.some(function (skN) { return msg.includes("《" + skN + "》") || msg.includes("【" + skN + "】"); });
            const mDmg = msg.match(/造成 (\d+)/);
            if (isAoe && mDmg) {
              const aoeDmg = parseInt(mDmg[1], 10);
              let killedPack = 0;
              let bonusExp = 0, bonusJexp = 0, bonusZeny = 0;
              const lootSummary = {};
              const recordLoot = function (itemName) { lootSummary[itemName] = (lootSummary[itemName] || 0) + 1; };
              const curMapData = (typeof MAPS !== "undefined" && c.map && MAPS[c.map]) ? MAPS[c.map] : null;
              const oreBonusPct = ((c.skills && c.skills.find_ore) ? 3 : 0) + ((c.skills && c.skills.iron_tempering) || 0) * 1.0 + ((c.skills && c.skills.steel_tempering) || 0) * 1.5 + ((c.skills && c.skills.refine_ore_mastery) || 0) * 2.0 + ((c.skills && c.skills.craft_device_m4) || 0) * 2.0 + ((c.skills && c.skills.alchemy_mastery) || 0) * 1.0 + ((c.skills && c.skills.special_pharmacy) || 0) * 0.8 + ((c.skills && c.skills.bionic_pharmacy) || 0) * 1.0;
              const cardBonusPct = ((c.skills && c.skills.enchanted_stone) || 0) * 0.5 + ((c.skills && c.skills.alchemy_mastery) || 0) * 1.0 + ((c.skills && c.skills.special_pharmacy) || 0) * 0.8 + ((c.skills && c.skills.bionic_pharmacy) || 0) * 1.0 + ((c.skills && c.skills.compulsion_discount) || 0) * 2.0;

              mob._packMobs.forEach(function (pm) {
                if (pm.curHp > 0) {
                  pm.curHp -= aoeDmg;
                  if (pm.curHp <= 0) {
                    killedPack++;
                    bonusExp += pm.exp || 0;
                    bonusJexp += pm.jexp || 0;
                    bonusZeny += typeof window.calcMobZenyDrop === "function" ? window.calcMobZenyDrop(pm.zeny) : Math.floor((pm.zeny || 0) * 3.5);


                    // 伴隨小怪完整掉寶判定（卡片 / 裝備 / 神之金屬與鋁 / 雜物折現，嚴禁誤賣礦石與裝備）
                    const dName = pm.drop || "";
                    if (dName) {
                      const rDrop = Math.random() * 100;
                      const eqFound = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.name === dName; }) : null;
                      if (dName.includes("卡片")) {
                        const packCardChance = typeof window.calcCardDropPct === "function"
                          ? window.calcCardDropPct(c.map, dName, false) * 0.5
                          : 0.03;
                        if (rDrop < (packCardChance + cardBonusPct * 0.02) && Array.isArray(state.invCards)) {
                          state.invCards.push("card_" + dName);
                          recordLoot(dName);
                        }
                      } else if (dName === "神之金屬" || dName === "神之金屬原石") {
                        if (rDrop < 0.8) {
                          state.ori = (state.ori || 0) + 1;
                          recordLoot("神之金屬");
                        }
                      } else if (dName === "鋁" || dName === "鋁原石") {
                        if (rDrop < 0.8) {
                          state.elu = (state.elu || 0) + 1;
                          recordLoot("鋁");
                        }
                      } else if (eqFound) {
                        if (rDrop < 0.8 && Array.isArray(state.invEq)) {
                          const nUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
                          state.invEq.push({ uid: nUid, dbId: eqFound.id, refine: 0, cards: [] });
                          recordLoot(dName);
                        }
                      } else if (rDrop < 30) {
                        bonusZeny += 20 + Math.floor(Math.random() * 35);
                      }
                    }

                    if (pm.eq && Math.random() < 0.008 && Array.isArray(state.invEq) && typeof EQ_DB !== "undefined") {
                      const eqNamePick = Array.isArray(pm.eq) ? pm.eq[Math.floor(Math.random() * pm.eq.length)] : pm.eq;
                      const eqObj = EQ_DB.find(function (x) { return x.name === eqNamePick || x.id === eqNamePick; });
                      if (eqObj) {
                        const nUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
                        state.invEq.push({ uid: nUid, dbId: eqObj.id, refine: 0, cards: [] });
                        recordLoot(eqObj.name);
                      }
                    }
                    const pmCardRate = typeof window.calcCardDropPct === "function"
                      ? (window.calcCardDropPct(c.map, pm.card, false) * 0.5) / 100
                      : 0.0003;
                    if (pm.card && Math.random() < pmCardRate && Array.isArray(state.invCards) && typeof CARD_DB !== "undefined") {
                      const cdObj = CARD_DB.find(function (x) { return x.name === pm.card || x.id === pm.card; });
                      if (cdObj) {
                        state.invCards.push(cdObj.id);
                        recordLoot(cdObj.name);
                      }
                    }
                    if (curMapData && curMapData.ore && Math.random() < 0.01) {

                      state[curMapData.ore] = (state[curMapData.ore] || 0) + 1;
                      recordLoot(curMapData.ore === "ori" ? "神之金屬" : "鋁");
                    }
                    if (oreBonusPct > 0 && Math.random() * 100 < oreBonusPct) {
                      if (Math.random() < 0.5) { state.ori = (state.ori || 0) + 1; recordLoot("神之金屬"); }
                      else { state.elu = (state.elu || 0) + 1; recordLoot("鋁"); }
                    }
                  }
                }
              });

              const aliveAfter = mob._packMobs.filter(function (pm) { return pm.curHp > 0; }).length;
              if (killedPack > 0) {
                state.zeny = (state.zeny || 0) + bonusZeny;
                if (typeof giveExp === "function") giveExp(idx, bonusExp, bonusJexp);
                const lootKeys = Object.keys(lootSummary);
                const lootTxt = lootKeys.length > 0 ? ("｜戰利品：【" + lootKeys.map(function (lk) { return lk + "×" + lootSummary[lk]; }).join("、") + "】") : "";
                origAddLogCombat(idx, "🌪️ 【範圍清怪】橫掃造成 " + aoeDmg + " 傷，擊倒 " + killedPack + " 隻（剩 " + aliveAfter + " 隻）！獲得 Base+" + bonusExp + "、Job+" + bonusJexp +                                 "、Zeny+" + bonusZeny + lootTxt, "log-skill");
                } else {
                origAddLogCombat(idx, "🌪️ 【範圍清怪】橫掃怪群造成 " + aoeDmg + " 點傷害！（剩餘 " + aliveAfter + " 隻）", "log-skill");
                }
                }
                }
                // 4. 正版 RO 無上限怪群圍毆合擊 + 圍毆硬直（受擊僵直）觸發
                if ((msg.includes("受到") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && Array.isArray(mob._packMobs)) {
                const alivePack = mob._packMobs.filter(function (pm) { return pm.curHp > 0; });
                const totalSurround = 1 + alivePack.length;
                if (alivePack.length > 0 && !(mob._stunUntil && mob._stunUntil > Date.now())) {
                const mHit = msg.match(/(\d+)/);
                const singleHit = mHit ? parseInt(mHit[1], 10) : Math.max(5, Math.floor((mob.atk || 10) * 0.5));
                const extraHitTotal = Math.max(1, Math.floor(singleHit * 0.50 * alivePack.length));
                c.hp = c.hp - extraHitTotal;
                origAddLogCombat(idx, "🐺 【怪群圍毆】場上 " + alivePack.length + " 隻同伴/護衛發動無上限合擊，額外受到 " + extraHitTotal + " 點傷害！", "log-dmg");
                }
                // 正版 RO 圍毆硬直：被 5 隻以上包圍且未開《霸體》或《集中攻擊》時，35% 機率陷入受擊硬直 3 秒
                const hasEndure = c.activeBuffs && ((c.activeBuffs.endure || 0) > Date.now() || (c.activeBuffs.concentration || 0) > Date.now());
                if (totalSurround >= 5 && !hasEndure && Math.random() < 0.35) {
                if (!c._mobLockStunUntil || c._mobLockStunUntil <= Date.now()) {
                origAddLogCombat(idx, "😫 【圍毆硬直】被 " + totalSurround + " 隻魔物圍攻陷入受擊硬直（3秒無法行動）！", "log-dmg");
                }
                c._mobLockStunUntil = Date.now() + 3000;
                }
                }

          if (msg.includes("攻擊【") && msg.includes("造成")) {
            if (c.skills && c.skills.steal_zeny > 0 && !mob._stolenByPlayer) {
              const hasStealRule = Array.isArray(c.skillRules) && c.skillRules.some(function (r) { return r && r.enabled && r.skKey === "steal_zeny"; });
              if (hasStealRule) {
                                const sLv = c.skills.steal_zeny || 1;
                const spNeed = Math.max(5, Math.floor(10 * (0.4 + sLv * 0.08)));
                if ((c.sp || 0) >= spNeed) {
                  c.sp -= spNeed;
                  const cDex = (c.stats && c.stats.DEX) || 10;
                  const stealRate = Math.min(85, 25 + sLv * 5 + Math.floor(cDex * 0.25));
                  if (Math.random() * 100 < stealRate) {
                    mob._stolenByPlayer = true;
                    const stealZeny = Math.max(15, Math.floor((mob.zeny || 25) * (0.6 + sLv * 0.15)));
                    state.zeny = (state.zeny || 0) + stealZeny;
                    let itemBonus = "";
                    if (mob.drop && Math.random() * 100 < (5 + sLv)) {
                      if (mob.drop.includes("卡片") && Array.isArray(state.invCards)) {
                        state.invCards.push("card" + mob.drop);
                        itemBonus = " 並摸走了稀有【" + mob.drop + "】！";
                      } else if (typeof EQ_DB !== "undefined" && Array.isArray(state.invEq)) {
                        const foundEq = EQ_DB.find(function (e) { return e.name === mob.drop; });
                        if (foundEq) {
                          const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
                          state.invEq.push({ uid: newUid, dbId: foundEq.id, refine: 0, cards: [] });
                          itemBonus = " 並摸走了裝備【" + mob.drop + "】！";
                        }
                      }
                    }
                    origAddLogCombat(idx, "🤏 施放 Lv." + sLv + "《偷竊》成功！從【" + mob.name + "】偷得 +" + stealZeny + " Zeny" + itemBonus, "log-skill");
                  } else {
                    origAddLogCombat(idx, "🤏 施放 Lv." + sLv + "《偷竊》對【" + mob.name + "】失手了...", "log-dmg");
                  }
                }
              }
            }
            const hitRate = Math.min(100, Math.max(25, 80 + (st.hit - (mob.lv || c.baseLv) * 1.5)));
            if (Math.random() * 100 > hitRate) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp += parseInt(mDmg[1], 10);
              return origAddLogCombat(idx, "攻擊【" + mob.name + "】但被閃避了 (Miss)！", "log-dmg");
            }
            // === 武道家《六合拳》＆ 流氓抄襲《六合拳》超豪華多段連招自動銜接 ===
            const hasPlagTri = (c.plagiarizedSkill === "raging_trifecta" || (c.skills && (c.skills.preserve || 0) > 0 && c.plagiarizedSkill2 === "raging_trifecta")) && c.skills && c.skills.plagiarism > 0;
            const hasMonkTri = c.skills && c.skills.chain_combo > 0;
            if (hasPlagTri || hasMonkTri) {
              const triLv = hasMonkTri ? c.skills.chain_combo : (c.skills.plagiarism || 1);
              const triChance = hasMonkTri ? (18 + triLv * 2.5) : Math.max(18, 35 - triLv);
              if (Math.random() * 100 < triChance) {
                const mDmg = msg.match(/造成 (\d+)/);
                const baseD = mDmg ? parseInt(mDmg[1], 10) : Math.max(20, st.atk);
                let comboDmg = Math.floor(baseD * (0.4 + triLv * 0.25));
                let comboChainTxt = (hasMonkTri ? "👊 《六合拳》" : "👊 抄襲連擊《六合拳》");

                // 二段銜接：連環全身掌（真武道家習得 raging_thrust 或 流氓雙抄記憶了 raging_quadruple）
                const hasPlagQuad = hasPlagTri && (c.skills.preserve || 0) > 0 && (c.plagiarizedSkill === "raging_quadruple" || c.plagiarizedSkill2 === "raging_quadruple");
                const hasMonkQuad = hasMonkTri && c.skills.raging_thrust > 0;
                if ((hasMonkQuad || hasPlagQuad) && Math.random() < 0.65) {
                  const qLv = hasMonkQuad ? c.skills.raging_thrust : triLv;
                  comboDmg += Math.floor(baseD * (0.6 + qLv * 0.30));
                  comboChainTxt += " ➔ 《連環全身掌》";

                  // 三段銜接：猛龍誇強（真武道家習得 raging_quadruple）
                  if (hasMonkTri && c.skills.raging_quadruple > 0 && Math.random() < 0.65) {
                    const m4Lv = c.skills.raging_quadruple;
                    comboDmg += Math.floor(baseD * (0.8 + m4Lv * 0.35));
                    comboChainTxt += " ➔ 《猛龍誇強》";

                    // 四段銜接：武術宗師《伏虎拳》
                    if (c.skills.tiger_knuckle_fist > 0 && Math.random() < 0.60) {
                      const tkLv = c.skills.tiger_knuckle_fist;
                      comboDmg += Math.floor(baseD * (1.0 + tkLv * 0.40));
                      comboChainTxt += " ➔ 《伏虎拳》";

                      // 五段終極銜接：武術宗師《氣絕崩擊》
                      if (c.skills.chain_crush_combo > 0 && Math.random() < 0.55) {
                        const ccLv = c.skills.chain_crush_combo;
                        comboDmg += Math.floor(baseD * (1.2 + ccLv * 0.45));
                        comboChainTxt += " ➔ 💥《氣絕崩擊》";
                      }
                    }
                  }

                  // 四段彩蛋終結：若魅影追蹤者《繁殖》記憶了三轉修羅《虎砲》或《天羅地網》，順勢轟出終結大招橫掃全場！
                  if (hasPlagQuad && c.skills.reproduce > 0 && (c.reproducedSkill === "tiger_cannon" || c.reproducedSkill === "sky_net_blow") && Math.random() < 0.60) {
                    const repSkName = c.reproducedSkill === "tiger_cannon" ? "虎砲" : "天羅地網";
                    const repFinDmg = Math.floor(st.atk * (2.2 + c.skills.reproduce * 0.25));
                    comboDmg += repFinDmg;
                    if (Array.isArray(mob._packMobs)) {
                      mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= repFinDmg; });
                    }
                    comboChainTxt += " ➔ 💥繁殖奧義《" + repSkName + "》(全場橫掃)";
                  }
                }

                mob.curHp -= comboDmg;
                origAddLogCombat(idx, comboChainTxt + " 爆發連段！追加 " + comboDmg + " 點物理連擊傷害！", "log-skill");
              }
            }

              if (c.skills && c.skills.falconry_mastery > 0 && c.skills.blitz_beat > 0) {
              const cLukF = (c.stats && c.stats.LUK) || 1;
              const cAgiF = (c.stats && c.stats.AGI) || 1;
              const cIntF = (c.stats && c.stats.INT) || 1;
              const falconChance = Math.min(60, 8 + cLukF * 0.45);
              if (Math.random() * 100 < falconChance) {
                const bbLv = c.skills.blitz_beat || 1;
                const scLv = c.skills.steel_crow || 0;
                const falconDmg = Math.floor((cAgiF * 1.5 + cIntF * 2.5 + scLv * 35) * (1 + bbLv * 0.45));
                mob.curHp -= falconDmg;
                origAddLogCombat(idx, "🦅 老鷹出擊！自動發動 Lv." + bbLv + "《閃電衝擊》追加 " + falconDmg + " 點無視防禦傷害！", "log-skill");
              }
            }

            // RG3-A. 馴狼術：普攻依 LUK + 敏銳嗅覺 機率自動觸發戰狼《狼突擊》無視防禦追擊
            if (c.skills && c.skills.warg_mastery > 0) {
              const knLv = c.skills.keen_nose || 0;
              const wargChance = Math.min(65, 10 + ((c.stats && c.stats.LUK) || 1) * 0.45 + knLv * 2.5);
              if (Math.random() * 100 < wargChance) {
                const wsLv = c.skills.warg_strike || 1;
                const twLv = c.skills.tooth_of_warg || 0;
                const cAgiW = (c.stats && c.stats.AGI) || 1;
                const cDexW = (c.stats && c.stats.DEX) || 1;
                const wargDmg = Math.floor((cAgiW * 2.0 + cDexW * 2.5 + twLv * 65) * (1 + wsLv * 0.35));
                mob.curHp -= wargDmg;
                origAddLogCombat(idx, "🐺 戰狼出擊！自動發動《狼突擊》撕咬追加 " + wargDmg + " 點無視防禦傷害！", "log-skill");
              }
            }
            // RG3-B. 微風恐懼（原版主動 Buff）：開啟 Buff 期間弓箭普攻機率觸發疾風多段連射
            if (c.activeBuffs && (c.activeBuffs.fear_breeze || 0) > Date.now() && c.skills && c.skills.fear_breeze > 0) {
              const wObjFb = (c.equip && c.equip.r_hand && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; }) : null;
              if (wObjFb && /弓|弩/.test(wObjFb.name || "")) {
                const fbLv = c.skills.fear_breeze || 1;
                const fbChance = 10 + fbLv * 4; // Lv.1 14% ~ Lv.5 30%
                if (Math.random() * 100 < fbChance) {
                  const multiHits = 2 + Math.floor(Math.random() * (fbLv >= 4 ? 3 : 2));
                  const fbDmg = Math.max(1, Math.floor(st.atk * (0.45 * multiHits)));
                  mob.curHp -= fbDmg;
                  origAddLogCombat(idx, "🍃 《微風恐懼》疾風連射（" + multiHits + "連矢）！額外追加 " + fbDmg + " 點物理傷害！", "log-skill");
                }
              }
            }
          }
          // === 跆拳少年 ➔ 拳聖 ➔ 拳皇 ➔ 天帝 實戰體術與天機系統 ===
          // TK1. 普攻自動觸發四種準備姿勢（太拳任務翻倍機率）並直接接續對應踢技！
          if (msg.includes("攻擊【") && msg.includes("造成") && c.skills) {
            const prepMult = (c.skills.tk_mission || 0) > 0 ? 2.0 : 1.0;
            const kickAmp = 1 + ((c.skills.tk_kick_prep || 0) > 0 ? 0.10 : 0);
            const mDmgTk = msg.match(/造成 (\d+)/);
            const baseTkAtk = mDmgTk ? parseInt(mDmgTk[1], 10) : Math.max(20, st.atk);
            if ((c.skills.tk_counter_prep || 0) > 0 && (c.skills.tk_counter_kick || 0) > 0 && Math.random() * 100 < (20 * prepMult)) {
              const ckLv = c.skills.tk_counter_kick;
              const ckDmg = Math.max(1, Math.floor(baseTkAtk * (1.8 + ckLv * 0.25) * kickAmp));
              mob.curHp -= ckDmg;
              origAddLogCombat(idx, "🥋 《還擊準備 ➔ 還擊踢 Lv." + ckLv + "》必中必暴追加 " + ckDmg + " 點無視迴避踢擊傷害！", "log-skill");
            } else if ((c.skills.tk_tornado_prep || 0) > 0 && (c.skills.tk_tornado_kick || 0) > 0 && Math.random() * 100 < (15 * prepMult)) {
              const tkLv = c.skills.tk_tornado_kick;
              const tkDmg = Math.max(1, Math.floor(baseTkAtk * (1.6 + tkLv * 0.20) * kickAmp));
              mob.curHp -= tkDmg;
              if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= tkDmg; });
              origAddLogCombat(idx, "🌪️ 《迴旋準備 ➔ 迴旋踢 Lv." + tkLv + "》橫掃全場追加 " + tkDmg + " 點範圍踢擊傷害！", "log-skill");
            } else if ((c.skills.tk_heel_prep || 0) > 0 && (c.skills.tk_heel_drop || 0) > 0 && Math.random() * 100 < (15 * prepMult)) {
              const hdLv = c.skills.tk_heel_drop;
              const hdDmg = Math.max(1, Math.floor(baseTkAtk * (1.6 + hdLv * 0.20) * kickAmp));
              mob.curHp -= hdDmg;
              if (Math.random() < 0.20) mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "💥 《砸踢準備 ➔ 砸踢 Lv." + hdLv + "》重劈追加 " + hdDmg + " 點物理傷害！", "log-skill");
            } else if ((c.skills.tk_kick_prep || 0) > 0 && (c.skills.tk_roundhouse || 0) > 0 && Math.random() * 100 < (15 * prepMult)) {
              const rhLv = c.skills.tk_roundhouse;
              const rhDmg = Math.max(1, Math.floor(baseTkAtk * (1.8 + rhLv * 0.25) * kickAmp));
              mob.curHp -= rhDmg;
              origAddLogCombat(idx, "⚡ 《踢準備 ➔ 轉身踢 Lv." + rhLv + "》必中連踢追加 " + rhDmg + " 點物理傷害！", "log-skill");
            }
            // 三轉《流星殞落》開啟期間，普攻 15% 機率召喚流星轟炸
            if (c.activeBuffs && (c.activeBuffs.se_falling_star || 0) > Date.now() && (c.skills.se_falling_star || 0) > 0 && Math.random() < 0.15) {
              const fsLv = c.skills.se_falling_star;
              const brightStar = (c.activeBuffs.se_star_brightness || 0) > Date.now() ? (1 + ((c.skills.se_star_brightness || 1) * 0.05)) : 1.0;
              const starDmg = Math.max(1, Math.floor(st.atk * (1.1 + fsLv * 0.44) * brightStar));
              mob.curHp -= starDmg;
              if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= Math.floor(starDmg * 0.5); });
              origAddLogCombat(idx, "🌠 《流星殞落》星辰墜擊！追加 " + starDmg + " 點流星範圍物理傷害！", "log-skill");
            }
          }
          // TK2. 落法：受擊 20% 機率完全閃避並觸發爆發狀態；融合扣血與安全防暴斃保護
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.skills) {
            if ((c.skills.tk_dodge || 0) > 0 && Math.random() < 0.20) {
              const mHitTk = msg.match(/(\d+)/);
              if (mHitTk) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHitTk[1], 10));
              if (!c.activeBuffs) c.activeBuffs = {};
              c.activeBuffs.tk_spurt = Date.now() + 60000;
              return origAddLogCombat(idx, "🤸 《落法》極限翻滾完全迴避了【" + mob.name + "】的攻擊（傷害 0）並進入爆發狀態！", "log-skill");
            }
          }
          // TK3. 二轉三憤怒（依小/中/大體型增傷，上限折算 8%/16%/25%）、四轉天機修鍊（+2%/級）與 AP 累積
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.skills) {
            const mDmgTk2 = msg.match(/造成 (\d+)/);
            if (mDmgTk2) {
              const baseD2 = parseInt(mDmgTk2[1], 10);
              let tkBonusPct = 0;
              const angerLv = mSizeTag === "小" ? (c.skills.sg_sun_anger || 0) : (mSizeTag === "大" ? (c.skills.sg_star_anger || 0) : (c.skills.sg_moon_anger || 0));
              if (angerLv > 0) {
                const capPct = angerLv === 1 ? 0.08 : (angerLv === 2 ? 0.16 : 0.25);
                const rawFormula = ((c.baseLv || 1) + ((c.stats && c.stats.DEX) || 1) + ((c.stats && c.stats.LUK) || 1) + (mSizeTag === "大" ? ((c.stats && c.stats.STR) || 1) : 0)) / (angerLv === 1 ? 900 : (angerLv === 2 ? 600 : 300));
                tkBonusPct += Math.min(capPct, rawFormula);
              }
              if (msg.includes("飛腳踢") && (c.skills.tk_dodge || 0) > 0) {
                tkBonusPct += Math.min(0.80, Math.floor((c.baseLv || 1) / 10) * 0.08);
              }
              if (msg.includes("太陽爆炸") && c.activeBuffs && (c.activeBuffs.se_sun_brightness || 0) > Date.now()) {
                tkBonusPct += ((c.skills.se_sun_brightness || 1) * 0.05);
              }
              if (msg.includes("滿月腳") && c.activeBuffs && (c.activeBuffs.se_moon_brightness || 0) > Date.now()) {
                tkBonusPct += ((c.skills.se_moon_brightness || 1) * 0.05);
              }
              if (msg.includes("施放") && (c.skills.sky_celestial_mastery || 0) > 0 && /天地|天晨|天陽|天月|天星|天命|天氣/.test(msg)) {
                tkBonusPct += (c.skills.sky_celestial_mastery * 0.02);
              }
              if (c.activeBuffs && (c.activeBuffs.sg_fusion || 0) > Date.now()) {
                tkBonusPct += 0.25;
                const fCost = Math.max(1, Math.floor((st.maxHp || 100) * 0.02));
                if (c.hp > (st.maxHp || 100) * 0.30 + fCost) {
                  c.hp -= fCost;
                } else {
                  delete c.activeBuffs.sg_fusion;
                  origAddLogCombat(idx, "⚠️ 【安全保護】HP 低於 30%，自動解除《太陽和月亮和星星的融合》狀態！", "log-sys");
                }
              }
              if (tkBonusPct > 0) {
                const extraTk = Math.floor(baseD2 * tkBonusPct);
                mob.curHp -= extraTk;
                const isAoeTk = AOE_SKILL_NAMES.some(function (skN) { return msg.includes("《" + skN + "》"); });
                if (isAoeTk && Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= extraTk; });
              }
              if (msg.includes("施放") && /天地一陽|天地一月|天晨一陽|天晨一月|天陽|天月|天星|天命落星|天氣神陽|天氣神月|天星地行/.test(msg)) {
                c._skyAp = Math.min(150, (c._skyAp || 0) + 3);
              }
              if (msg.includes("施放") && msg.includes("天羅萬象")) {
                if ((c._skyAp || 0) >= 70) {
                  c._skyAp -= 70;
                  origAddLogCombat(idx, "🌌 《天羅萬象》消耗 70 AP（剩餘 " + c._skyAp + " AP）釋放三段星體毀滅連擊！", "log-skill");
                }
              }
              if (msg.includes("施放") && msg.includes("天氣地神")) {
                c._skyAp = 0;
                origAddLogCombat(idx, "☀️🌙⭐ 《天氣地神》進入【天機合一】狀態！解鎖天氣神陽／天氣神月／天星地行終極神技！", "log-skill");
              }
            }
          }
          // === 悟靈士 ➔ 獵靈士 ➔ 契靈士 實戰靈魂能量、連攜與符咒系統 ===
          if (c.skills && ((c.skills.sr_soul_collect || 0) > 0 || ["soul_linker", "soul_reaper", "soul_ascetic"].includes(c.job))) {
            const maxSoulCap = (c.skills.sr_soul_energy_study || 0) > 0 ? (5 + c.skills.sr_soul_energy_study * 3) : 5;
            if (typeof c._soulEnergy !== "number") c._soulEnergy = Math.min(maxSoulCap, (c.skills.sr_soul_collect || 0) > 0 ? (1 + c.skills.sr_soul_collect) : 0);
            if (_isDeal && (c.skills.sr_soul_collect || 0) > 0 && c._soulEnergy < maxSoulCap) {
              const collectRate = 0.25 + c.skills.sr_soul_collect * 0.12 + ((c.activeBuffs && (c.activeBuffs.sr_soul_reap || 0) > Date.now()) ? (0.15 + (c.skills.sr_soul_reap || 1) * 0.06) : 0);
              if (Math.random() < collectRate) c._soulEnergy = Math.min(maxSoulCap, c._soulEnergy + 1);
            }
            if (msg.includes("施放") && msg.includes("靈魂聚集")) {
              c._soulEnergy = maxSoulCap;
              origAddLogCombat(idx, "🔮 《靈魂聚集》游魂匯聚！靈魂能量瞬間補滿至 【" + c._soulEnergy + " / " + maxSoulCap + "】！", "log-skill");
            }
            if (msg.includes("施放") && msg.includes("天地神靈") && (c._soulEnergy || 0) >= 10) {
              const hasTotem = c.activeBuffs && (c.activeBuffs.sa_totem_tutelary || 0) > Date.now();
              c._soulEnergy = Math.max(0, c._soulEnergy - 10 + (hasTotem ? 5 : 0));
              if (typeof state !== "undefined" && Array.isArray(state.chars)) {
                state.chars.forEach(function (m) {
                  if (m && m.hp > 0 && (m.partyId || 1) === (c.partyId || 1) && m.map === c.map && typeof getStats === "function") {
                    const mSt = getStats(m);
                    m.sp = mSt.maxSp;
                    if (hasTotem) m.hp = Math.min(mSt.maxHp, m.hp + Math.floor(mSt.maxHp * 0.30));
                  }
                });
              }
              origAddLogCombat(idx, "✨ 《天地神靈》神靈降臨！同地圖全隊 SP 完全恢復" + (hasTotem ? "（城隍廟共鳴返還 5 能量並恢復 30% HP）" : "") + "！", "log-skill");
            }
            if (msg.includes("施放") && (msg.includes("艾斯克") || msg.includes("艾斯提") || msg.includes("艾斯敦") || msg.includes("艾斯哈") || msg.includes("艾斯核"))) {
              c._esmaLinkReady = Date.now() + 8000;
              if (msg.includes("艾斯帕")) c._eswhooLinkReady = Date.now() + 8000;
            }
            if (msg.includes("施放") && msg.includes("艾斯麻") && msg.includes("造成")) {
              const mDmgEs = msg.match(/造成 (\d+)/);
              if (mDmgEs) {
                const baseEs = parseInt(mDmgEs[1], 10);
                const lvBonus = Math.min(0.80, (c.baseLv || 1) * 0.004);
                const linkBonus = (c._esmaLinkReady && c._esmaLinkReady > Date.now()) ? 0.40 : 0;
                if (linkBonus > 0) c._esmaLinkReady = 0;
                const extraEs = Math.floor(baseEs * (lvBonus + linkBonus));
                if (extraEs > 0) {
                  mob.curHp -= extraEs;
                  origAddLogCombat(idx, "💥 《艾斯麻》" + (linkBonus > 0 ? "連攜爆發＋" : "") + "等級共鳴追加 " + extraEs + " 點屬性魔法傷害！", "log-skill");
                }
              }
            }
            if (msg.includes("施放") && msg.includes("竊魂平安符") && msg.includes("造成")) {
              const scLv = Math.max(1, (c.skills.sa_soul_steal_charm || 1));
              const spGain = Math.floor((st.maxSp || 50) * (0.04 + scLv * 0.022));
              c.sp = Math.min(st.maxSp, (c.sp || 0) + spGain);
              origAddLogCombat(idx, "🧿 《竊魂平安符》吸取靈魂魔力恢復 +" + spGain + " SP！", "log-heal");
            }
            if (msg.includes("施放") && (msg.includes("青龍符") || msg.includes("白虎符") || msg.includes("朱雀符") || msg.includes("玄武符"))) {
              c._soulEnergy = Math.min(maxSoulCap, (c._soulEnergy || 0) + 1);
              if (msg.includes("青龍符")) c._saBeastStage = 1;
              else if (msg.includes("白虎符")) c._saBeastStage = 2;
              else if (msg.includes("朱雀符")) c._saBeastStage = 3;
              else if (msg.includes("玄武符")) c._saBeastStage = 4;
            }
            if (msg.includes("施放") && msg.includes("四方五行陣") && msg.includes("造成")) {
              c._soulEnergy = Math.max(0, (c._soulEnergy || 0) - 5);
              c._saBeastStage = 5;
              origAddLogCombat(idx, "☯️ 《四方五行陣》五行覺醒！進入【四方五行的保佑】（解鎖四方神符 7 連擊）！", "log-skill");
            }
            if (msg.includes("施放") && msg.includes("四方神符") && msg.includes("造成")) {
              const mDmgFd = msg.match(/造成 (\d+)/);
              if (mDmgFd) {
                const singleHitFd = parseInt(mDmgFd[1], 10);
                const stage = (c.activeBuffs && (c.activeBuffs.sa_five_elem_array || 0) > Date.now()) ? 5 : (c._saBeastStage || 0);
                const hitCount = stage === 5 ? 7 : (stage === 4 ? 5 : (stage === 3 ? 4 : (stage === 2 ? 3 : (stage === 1 ? 2 : 1))));
                if (hitCount > 1) {
                  const extraHitsDmg = singleHitFd * (hitCount - 1);
                  mob.curHp -= extraHitsDmg;
                  if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= extraHitsDmg; });
                  origAddLogCombat(idx, "🐉🐯🐦🐢 《四方神符》神獸共鳴發動【" + hitCount + " 連擊】！額外追加 " + extraHitsDmg + " 點全場屬性傷害！", "log-skill");
                }
              }
            }
          }

          // === 弓箭手與獵人二轉實戰機制：主動閃電衝擊 / 全陷阱控制與公式 / 擊退打斷 / 陷阱移除回魔 / 留言箱誘餌 ===

          // HT-A. 主動施放《閃電衝擊》：與被動鷹擊連動，追加鋼製喙與 AGI/INT 無視防禦鷹傷
          if (msg.includes("施放") && msg.includes("閃電衝擊") && msg.includes("造成")) {
            const bbLvA = (c.skills && c.skills.blitz_beat) || 1;
            const scLvA = (c.skills && c.skills.steel_crow) || 0;
            const cAgiH = (c.stats && c.stats.AGI) || 1;
            const cIntH = (c.stats && c.stats.INT) || 1;
            const activeHawkAdd = Math.floor((cAgiH * 1.2 + cIntH * 2.0 + scLvA * 35) * (1 + bbLvA * 0.30));
            if (activeHawkAdd > 0) {
              mob.curHp -= activeHawkAdd;
              origAddLogCombat(idx, "🦅 《閃電衝擊》鋼喙俯衝連擊！追加 " + activeHawkAdd + " 點無視防禦傷害！", "log-skill");
            }
          }
          // HT-B. 擊退打斷系列（衝鋒箭 / 幻箭 / 滑動陷阱）：震飛敵人使怪物硬直 1.5 秒跳過本輪反擊
          if (msg.includes("施放") && (msg.includes("衝鋒箭") || msg.includes("幻箭") || msg.includes("滑動陷阱")) && msg.includes("造成")) {
            const kbSkName = msg.includes("滑動陷阱") ? "滑動陷阱" : (msg.includes("幻箭") ? "幻箭" : "衝鋒箭");
            const kbChance = kbSkName === "滑動陷阱" ? (35 + ((c.skills && c.skills.skid_trap) || 1) * 6) : 50;
            if (Math.random() * 100 < kbChance) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
              origAddLogCombat(idx, "💨 《" + kbSkName + "》將【" + mob.name + "】向後擊退，打斷了牠的攻勢！", "log-skill");
            }
          }
          // HT-C. 定位陷阱（定身 3 秒）/ 強光陷阱（黑暗致盲 8 秒）/ 睡魔陷阱（沉睡定身 3 秒）/ 冰霜陷阱（凍結 3 秒）
          if (msg.includes("施放") && msg.includes("定位陷阱")) {
            const asLv = (c.skills && c.skills.ankle_snare) || 1;
            if (Math.random() * 100 < (35 + asLv * 6)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🪤 《定位陷阱》緊緊夾住腳踝！【" + mob.name + "】陷入定身狀態 (3秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("強光陷阱") && msg.includes("造成")) {
            const flLv = (c.skills && c.skills.flasher) || 1;
            if (Math.random() * 100 < (35 + flLv * 6)) {
              mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
              origAddLogCombat(idx, "✨ 《強光陷阱》刺眼閃光！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("睡魔陷阱") && msg.includes("造成")) {
            const smLv = (c.skills && c.skills.sandman) || 1;
            if (Math.random() * 100 < (35 + smLv * 6)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "💤 《睡魔陷阱》催眠粉塵！【" + mob.name + "】陷入沉睡狀態 (3秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("冰霜陷阱") && msg.includes("造成")) {
            const ftLv = (c.skills && c.skills.freezing_trap) || 1;
            if (Math.random() * 100 < (40 + ftLv * 5)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "❄️ 《冰霜陷阱》寒氣爆發！【" + mob.name + "】陷入凍結狀態 (3秒)！", "log-skill");
            }
          }
          // HT-D. 爆散陷阱 / 定時爆炸陷阱 / 地雷陷阱：吃 DEX+INT 無視防禦陷阱公式＋遊俠陷阱研究增傷
          if (msg.includes("施放") && (msg.includes("爆散陷阱") || msg.includes("定時爆炸陷阱") || msg.includes("地雷陷阱")) && msg.includes("造成")) {
            const cDexT = (c.stats && c.stats.DEX) || 1;
            const cIntT = (c.stats && c.stats.INT) || 1;
            const trMult = 1 + ((c.skills && c.skills.trap_research) || 0) * 0.06;
            const isAoeTrap = msg.includes("定時爆炸陷阱") || msg.includes("地雷陷阱");
            const trapName = msg.includes("地雷陷阱") ? "地雷陷阱" : (msg.includes("定時爆炸陷阱") ? "定時爆炸陷阱" : "爆散陷阱");
            const trapBonus = Math.floor((cDexT * 2.2 + cIntT * 3.5) * trMult);
            if (trapBonus > 0) {
              mob.curHp -= trapBonus;
              if (isAoeTrap && Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= trapBonus; });
              }
              origAddLogCombat(idx, "💣 《" + trapName + "》元素引爆！追加 " + trapBonus + " 點無視防禦陷阱傷害！", "log-skill");
            }
          }
          // HT-E. 陷阱移除：引爆殘餘陷阱能量並回收 10 + Lv×5 點 SP
          if (msg.includes("施放") && msg.includes("陷阱移除") && msg.includes("造成")) {
            const spLvH = (c.skills && c.skills.spring_trap) || 1;
            const spBack = 10 + spLvH * 5;
            c.sp = Math.min(st.maxSp, (c.sp || 0) + spBack);
            origAddLogCombat(idx, "♻️ 《陷阱移除》回收陷阱魔力！恢復 +" + spBack + " SP！", "log-skill");
          }
                   // HT-F. 留言箱（戰術誘餌）：開啟期間 50% 機率吸引怪物攻擊假人盒子免傷
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.talkie_box || 0) > Date.now() && Math.random() < 0.50) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
            return origAddLogCombat(idx, "📢 《留言箱》誘餌發聲吸引注意力！【" + mob.name + "】撲向假人盒子攻擊落空！", "log-skill");
          }
          // === 神射手（進階二轉）實戰機制：獵鷹突擊 / 銳利射擊 ===
          // SN-A. 獵鷹突擊：吃 AGI + INT + 鋼製喙 的無視防禦單體必殺鷹擊
          if (msg.includes("施放") && msg.includes("獵鷹突擊") && msg.includes("造成")) {
            const faLv = (c.skills && c.skills.falcon_assault) || 1;
            const scLvSn = (c.skills && c.skills.steel_crow) || 0;
            const cAgiSn = (c.stats && c.stats.AGI) || 1;
            const cIntSn = (c.stats && c.stats.INT) || 1;
            const faTrueDmg = Math.floor((cAgiSn * 2.5 + cIntSn * 4.0 + scLvSn * 50) * (1 + faLv * 0.40));
            if (faTrueDmg > 0) {
              mob.curHp -= faTrueDmg;
              origAddLogCombat(idx, "🦅 《獵鷹突擊》疾風猛撲！追加 " + faTrueDmg + " 點無視防禦必中鷹傷！", "log-skill");
            }
          }
          // SN-B. 銳利射擊（二轉轉生技）：直線貫穿全場怪群，並附帶 +25% 暴擊率與 40% 暴傷追擊
          if (msg.includes("施放") && msg.includes("銳利射擊") && !msg.includes("(三轉)") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg && Math.random() * 100 < (st.crit + 25)) {
              const ssCritAdd = Math.floor(parseInt(mDmg[1], 10) * 0.40);
              mob.curHp -= ssCritAdd;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= ssCritAdd; });
              }
              origAddLogCombat(idx, "🏹 《銳利射擊》弱點貫穿暴擊！全場額外追加 " + ssCritAdd + " 點無視防禦暴擊傷害！", "log-skill");
            }
          }
          // === 遊俠（三轉）實戰機制：狼突擊 / 狼牙 / 瞄準標靶 / 箭雨風暴 / 三轉四大陷阱 ===
          // RG3-C. 主動《狼突擊》：吃 尖銳外衣 + AGI/DEX 的無視防禦戰狼猛撲
          if (msg.includes("施放") && msg.includes("狼突擊") && msg.includes("造成")) {
            const wsLvA = (c.skills && c.skills.warg_strike) || 1;
            const twLvA = (c.skills && c.skills.tooth_of_warg) || 0;
            const cAgiWa = (c.stats && c.stats.AGI) || 1;
            const cDexWa = (c.stats && c.stats.DEX) || 1;
            const wargActiveBonus = Math.floor((cAgiWa * 2.0 + cDexWa * 2.5 + twLvA * 65) * (1 + wsLvA * 0.30));
            if (wargActiveBonus > 0) {
              mob.curHp -= wargActiveBonus;
              origAddLogCombat(idx, "🐺 《狼突擊》利齒撲殺！追加 " + wargActiveBonus + " 點無視防禦戰狼傷害！", "log-skill");
            }
          }
          // RG3-D. 狼牙：吃尖銳外衣追傷 ＋ 75% 機率定身 3 秒 ＋ 出血 10 秒
          if (msg.includes("施放") && msg.includes("狼牙") && msg.includes("造成")) {
            const twLvB = (c.skills && c.skills.tooth_of_warg) || 0;
            if (twLvB > 0) {
              const biteExtra = twLvB * 55;
              mob.curHp -= biteExtra;
              origAddLogCombat(idx, "🐺 《狼牙》尖銳利齒撕裂！追加 " + biteExtra + " 點無視防禦傷害！", "log-skill");
            }
            if (Math.random() * 100 < 75) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 10000);
              mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.30));
              origAddLogCombat(idx, "🩸 《狼牙》緊咬不放！【" + mob.name + "】陷入定身 (3秒) 並持續出血 (10秒)！", "log-skill");
            }
          }
          // RG3-E. 瞄準標靶（正名自銳利射擊三轉）：對定身或暈眩目標額外造成 +30% 弱點狙殺爆發
          if (msg.includes("施放") && msg.includes("瞄準標靶") && msg.includes("造成")) {
            if (mob._stunUntil && mob._stunUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const aimedBonus = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= aimedBonus;
                origAddLogCombat(idx, "🎯 《瞄準標靶》鎖定定身弱點連射！額外追加 " + aimedBonus + " 點狙殺爆發傷害！", "log-skill");
              }
            }
          }
          // RG3-F. 榴霰彈 / 燃燒陷阱 / 冰封陷阱：吃 DEX/INT + 陷阱研究 無視防禦全場橫掃，並附帶灼燒 DOT 或凍結控制
          if (msg.includes("施放") && (msg.includes("榴霰彈") || msg.includes("燃燒陷阱") || msg.includes("冰封陷阱")) && msg.includes("造成")) {
            const cDexR3 = (c.stats && c.stats.DEX) || 1;
            const cIntR3 = (c.stats && c.stats.INT) || 1;
            const trMult3 = 1 + ((c.skills && c.skills.trap_research) || 0) * 0.06;
            const r3TrapName = msg.includes("冰封陷阱") ? "冰封陷阱" : (msg.includes("燃燒陷阱") ? "燃燒陷阱" : "榴霰彈");
            const r3TrapBonus = Math.floor((cDexR3 * 3.0 + cIntR3 * 4.5) * trMult3);
            if (r3TrapBonus > 0) {
              mob.curHp -= r3TrapBonus;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= r3TrapBonus; });
              }
              origAddLogCombat(idx, "💥 《" + r3TrapName + "》高能爆破！全場額外追加 " + r3TrapBonus + " 點無視防禦陷阱傷害！", "log-skill");
            }
            if (r3TrapName === "燃燒陷阱") {
              mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 10000);
              mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((cIntR3 * 4 + st.atk * 0.25) * trMult3));
              origAddLogCombat(idx, "🔥 《燃燒陷阱》烈焰蔓延！【" + mob.name + "】陷入持續灼燒狀態 (10秒)！", "log-skill");
            } else if (r3TrapName === "冰封陷阱" && Math.random() * 100 < 65) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "❄️ 《冰封陷阱》極寒冰封！【" + mob.name + "】陷入凍結狀態 (3秒)！", "log-skill");
            }
          }
          // RG3-G. 電擊陷阱：70% 機率使敵人陷入高壓電網麻痺定身 3 秒
          if (msg.includes("施放") && msg.includes("電擊陷阱") && Math.random() * 100 < 70) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
            origAddLogCombat(idx, "⚡ 《電擊陷阱》高壓電流麻痺！【" + mob.name + "】陷入電網定身狀態 (3秒)！", "log-skill");
          }
          // RG3-H. 雷管：遙控引爆場上陷阱造成全場範圍追加爆炸傷害
          if (msg.includes("施放") && msg.includes("雷管") && msg.includes("造成")) {
            const cDexDet = (c.stats && c.stats.DEX) || 1;
            const cIntDet = (c.stats && c.stats.INT) || 1;
            const trMultDet = 1 + ((c.skills && c.skills.trap_research) || 0) * 0.06;
            const detBonus = Math.floor((cDexDet * 3.5 + cIntDet * 5.0) * trMultDet);
            if (detBonus > 0) {
              mob.curHp -= detBonus;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= detBonus; });
              }
              origAddLogCombat(idx, "🧨 《雷管》遙控引爆殘餘陷阱！全場額外追加 " + detBonus + " 點無視防禦爆破傷害！", "log-skill");
            }
          }
          // RG3-I. 疾狼術：騎乘戰狼高速衝撞，50% 機率使敵人陷入暈眩 2 秒
          if (msg.includes("施放") && msg.includes("疾狼術") && msg.includes("造成") && Math.random() * 100 < 50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
            origAddLogCombat(idx, "🐺 《疾狼術》戰狼高速撞擊！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
          }
          // === 風鷹師（四轉）實戰機制：漸進狙擊蓄力 / 災厄疾風共鳴 / 獵鷹迴旋與獵鷹突襲 / 四轉四大陷阱 ===
          // WH-A. 漸進狙擊：每次施放累積蓄力層數 (1~3層)，層數越高傷害越痛，且《災厄疾風》開啟時再 +25%
          if (msg.includes("施放") && msg.includes("漸進狙擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseCb = parseInt(mDmg[1], 10);
              c._cresciveStack = Math.min(3, (c._cresciveStack || 0) + 1);
              const stackPct = c._cresciveStack * 0.12; // 1層+12%, 2層+24%, 3層+36%
              const hasGale = c.activeBuffs && (c.activeBuffs.calamity_gale || 0) > Date.now();
              const galePct = hasGale ? 0.25 : 0;
              const cbAdd = Math.floor(baseCb * (stackPct + galePct));
              if (cbAdd > 0) {
                mob.curHp -= cbAdd;
                origAddLogCombat(idx, "🏹 《漸進狙擊》蓄力 [" + c._cresciveStack + "/3 層]" + (hasGale ? "＋災厄疾風共鳴" : "") + "！追加 " + cbAdd + " 點無視防禦貫穿傷害！", "log-skill");
              }
            }
          }
          // WH-B. 疾風暴風雨：開啟《災厄疾風》期間全場威力額外 +25%
          if (msg.includes("施放") && msg.includes("疾風暴風雨") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.calamity_gale || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const gsAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= gsAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= gsAdd; });
                }
                origAddLogCombat(idx, "🌪️ 《災厄疾風》暴風增幅！《疾風暴風雨》全場額外追加 " + gsAdd + " 點毀滅箭雨傷害！", "log-skill");
              }
            }
          }
          // WH-C. 獵鷹迴旋（全場穿透）& 獵鷹突襲（單體無視防禦俯衝）：吃 獵鷹駕馭 + 鋼製喙 + AGI/INT
          if (msg.includes("施放") && (msg.includes("獵鷹迴旋") || msg.includes("獵鷹突襲")) && msg.includes("造成")) {
            const isRush = msg.includes("獵鷹突襲");
            const hmLv = (c.skills && c.skills.hawk_mastery) || 1;
            const scLvWh = (c.skills && c.skills.steel_crow) || 0;
            const cAgiWh = (c.stats && c.stats.AGI) || 1;
            const cIntWh = (c.stats && c.stats.INT) || 1;
            const hawk4Dmg = Math.floor((cAgiWh * 3.0 + cIntWh * 4.5 + scLvWh * 60 + hmLv * 120) * (isRush ? 1.4 : 1.0));
            mob.curHp -= hawk4Dmg;
            if (!isRush && Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= hawk4Dmg; });
            }
            origAddLogCombat(idx, "🦅 《" + (isRush ? "獵鷹突襲" : "獵鷹迴旋") + "》神鷹音速撕裂！" + (isRush ? "" : "全場") + "追加 " + hawk4Dmg + " 點無視防禦神鷹傷害！", "log-skill");
          }
          // === 舞孃（二轉）與合奏實戰機制：驚聲尖叫 / 勿忘我 / 醜陋之舞 / 眨眼之誘 / 臨機應變 / 安可 ===
          // DN-A. 驚聲尖叫：全場怪群橫掃 ＋ 60% 機率使敵人陷入暈眩 3 秒
          if (msg.includes("施放") && msg.includes("驚聲尖叫") && msg.includes("造成")) {
            if (Math.random() * 100 < 60) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "😱 《驚聲尖叫》高分貝音浪！【" + mob.name + "】陷入暈眩狀態 (3秒)！", "log-skill");
            }
          }
          // DN-B. 勿忘我（干擾領域）：對怪物施放期間，怪物反擊 25% 機率因動作遲緩而跳過攻擊
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.dont_forget_me || 0) > Date.now() && Math.random() < 0.25) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
            return origAddLogCombat(idx, "💃 《勿忘我》舞步干擾！【" + mob.name + "】動作遲緩錯失了攻擊時機！", "log-sys");
          }
          // DN-C. 醜陋之舞（干擾領域）：對怪物施放期間，怪物專注力下降、物理與魔法攻擊力降低 15%
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.ugly_dance || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.15));
          }
          // DN-D. 眨眼之誘（任務白金技）：施放時 60% 機率魅惑怪物陷入混亂致盲 8 秒（40% 機率揮空）
          if (msg.includes("施放") && msg.includes("眨眼之誘") && Math.random() * 100 < 60) {
            mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
            origAddLogCombat(idx, "😉 《眨眼之誘》魅惑拋眼！【" + mob.name + "】陷入混亂致盲狀態 (8秒)！", "log-skill");
          }
          // DN-E. 臨機應變：施放時立即中斷僵直並恢復 35 點 SP
          if (msg.includes("施放") && msg.includes("臨機應變")) {
            c.sp = Math.min(st.maxSp, (c.sp || 0) + 35);
            origAddLogCombat(idx, "🎵 《臨機應變》靈活切換舞步！瞬間恢復 +35 SP！", "log-skill");
          }
                   // DN-F. 安可共鳴：開啟《安可》期間所有主動攻擊/魔法技能威力額外 +15%（範圍技同步橫掃怪群）
          if (msg.includes("施放") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.encore || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const encAdd = Math.floor(parseInt(mDmg[1], 10) * 0.15);
              if (encAdd > 0) {
                mob.curHp -= encAdd;
                const isAoeEnc = AOE_SKILL_NAMES.some(function (skN) { return msg.includes("《" + skN + "》") || msg.includes("【" + skN + "】"); });
                if (isAoeEnc && Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= encAdd; });
                }
              }
            }
          }
          // ENS-A. 洛奇的悲鳴（合奏領域）：封印敵方技能使怪物攻勢減弱 20%
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && ((mob._debuffs && (mob._debuffs.loki_veil || 0) > Date.now()) || (c.activeBuffs && (c.activeBuffs.loki_veil || 0) > Date.now()))) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          // ENS-B. 搖籃曲（合奏催眠）：施放時 65% 機率使敵人陷入沉睡定身 3 秒
          if (msg.includes("施放") && msg.includes("搖籃曲") && Math.random() * 100 < 65) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
            origAddLogCombat(idx, "💤 《搖籃曲》催眠旋律！【" + mob.name + "】陷入沉睡狀態 (3秒)！", "log-skill");
          }
          // BD-A. 冷笑話：橫掃全場怪群 ＋ 最高 65% 機率凍結敵人 3 秒
          if (msg.includes("施放") && msg.includes("冷笑話") && msg.includes("造成")) {
            const fjLv = (c.skills && c.skills.frost_joke) || 1;
            if (Math.random() * 100 < (40 + fjLv * 5)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🥶 《冷笑話》冷場寒氣爆發！【" + mob.name + "】陷入凍結狀態 (3秒)！", "log-skill");
            }
          }
          // BD-B. 刺耳聲響（任務白金技）：60% 機率使敵人陷入混亂致盲 8 秒（40% 機率揮空）
          if (msg.includes("施放") && msg.includes("刺耳聲響") && Math.random() * 100 < 60) {
            mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
            origAddLogCombat(idx, "📢 《刺耳聲響》刺耳噪音干擾！【" + mob.name + "】陷入混亂致盲狀態 (8秒)！", "log-skill");
          }
          // ENS-C. 落花伴著月光下的水車小屋（正版原版：領域內敵方防禦歸零，全隊對目標造成 +25% 破甲重擊）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.eternal_chaos || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          // CLW-A. 命運的塔羅牌（正版原版 14 張大阿爾克那命運牌組）
          if (msg.includes("施放") && msg.includes("命運的塔羅牌") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            const baseTarot = mDmg ? parseInt(mDmg[1], 10) : Math.max(50, st.matk * 4);
            const isMvpT = (mob.name || "").includes("MVP");
            const cardRoll = Math.floor(Math.random() * 7);
            if (cardRoll === 0) {
              const deathDmg = isMvpT ? Math.floor(baseTarot * 0.50) : Math.max(baseTarot, Math.floor(mob.curHp * 0.25));
              mob.curHp = Math.max(1, mob.curHp - deathDmg);
              origAddLogCombat(idx, "💀 《命運塔羅：死神》死神鐮刀揮落！削去【" + mob.name + "】" + deathDmg + " 點生命！", "log-skill");
            } else if (cardRoll === 1) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🪢 《命運塔羅：倒吊人》行動封印！【" + mob.name + "】陷入定身狀態 (3秒)！", "log-skill");
            } else if (cardRoll === 2) {
              mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
              origAddLogCombat(idx, "☀️ 《命運塔羅：太陽》烈日眩光！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
            } else if (cardRoll === 3) {
              mob._tarotWeakAtkUntil = Date.now() + 10000;
              origAddLogCombat(idx, "😈 《命運塔羅：惡魔》魔力詛咒！【" + mob.name + "】攻擊力下降 20% (10秒)！", "log-skill");
            } else if (cardRoll === 4) {
              mob._tarotVulnUntil = Date.now() + 10000;
              origAddLogCombat(idx, "⚔️ 《命運塔羅：戰車》破甲衝鋒！【" + mob.name + "】防禦破壞，承受傷害 +20% (10秒)！", "log-skill");
            } else if (cardRoll === 5) {
              const healLover = Math.max(80, Math.floor(st.maxHp * 0.12));
              c.hp = Math.min(st.maxHp, c.hp + healLover);
              origAddLogCombat(idx, "💕 《命運塔羅：戀人》生命祝福！自身恢復 +" + healLover + " HP！", "log-heal");
            } else {
              const judgeDmg = Math.floor(baseTarot * 0.35);
              mob.curHp -= judgeDmg;
              origAddLogCombat(idx, "⚖️ 《命運塔羅：審判》天秤裁決！額外追加 " + judgeDmg + " 點神聖魔法傷害！", "log-skill");
            }
          }
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._tarotWeakAtkUntil && mob._tarotWeakAtkUntil > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._tarotVulnUntil && mob._tarotVulnUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }
          // GYP-A. 奧義箭亂舞：9連音波箭雨額外追加 +25% 無視防禦貫穿追傷
          if (msg.includes("施放") && msg.includes("奧義箭亂舞") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const avTrue = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= avTrue;
              origAddLogCombat(idx, "🏹 《奧義箭亂舞》九連音律齊射！追加 " + avTrue + " 點無視防禦貫穿傷害！", "log-skill");
            }
          }
          // GYP-B. 不確定要素的語言（進階合奏結界）：開啟期間使全隊受到怪物攻擊減傷 15%
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.hermode_wand || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.15));
          }
          // === 浪跡舞者（三轉）實戰機制：大暴雨 / 支配者之舞 / 塞王之音 / 沉睡搖籃曲 ===
          // WN3-A. 大暴雨：依 AGI + DEX 追加全場箭雨爆發傷害
          if (msg.includes("施放") && msg.includes("大暴雨") && msg.includes("造成")) {
            const cAgiWn = (c.stats && c.stats.AGI) || 1;
            const cDexWn = (c.stats && c.stats.DEX) || 1;
            const srBonus = Math.floor(cAgiWn * 3.0 + cDexWn * 3.5);
            if (srBonus > 0) {
              mob.curHp -= srBonus;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= srBonus; });
              }
              origAddLogCombat(idx, "🌧️ 《大暴雨》暴風箭矢傾瀉！全場額外追加 " + srBonus + " 點敏捷靈巧箭雨傷害！", "log-skill");
            }
          }
          // MN3-A. 殘響 / 殘響(樂師)：施放時在敵陣留下「共鳴音場標記 (10秒)」
          if (msg.includes("施放") && (msg.includes("殘響(樂師)") || msg.includes("《殘響》")) && msg.includes("造成")) {
            mob._reverbFieldUntil = Date.now() + 10000;
            origAddLogCombat(idx, "🔊 《殘響》高頻共鳴音場展開！【" + mob.name + "】陷入音場共鳴狀態 (10秒，支配者之舞/重金屬音樂傷害 +30%)！", "log-skill");
          }
          // WN3-B. 支配者之舞：引爆共鳴音浪追加 MATK×1.5 全場無屬性音爆（共鳴音場中再 +30%）
          if (msg.includes("施放") && msg.includes("支配者之舞") && msg.includes("造成")) {
            const hasReverb = mob._reverbFieldUntil && mob._reverbFieldUntil > Date.now();
            const domBonus = Math.max(1, Math.floor((st.matk || 0) * (hasReverb ? 2.1 : 1.5)));
            mob.curHp -= domBonus;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= domBonus; });
            }
            origAddLogCombat(idx, "🎶 《支配者之舞》" + (hasReverb ? "引爆殘響共鳴音場！" : "連鎖音波引爆！") + "全場額外追加 " + domBonus + " 點共鳴魔法傷害！", "log-skill");
          }
          // MN3-B. 重金屬音樂：命中帶有殘響共鳴音場的目標時全場額外追加 +30% 音波爆發傷害
          if (msg.includes("施放") && msg.includes("重金屬音樂") && msg.includes("造成")) {
            if (mob._reverbFieldUntil && mob._reverbFieldUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const metalResBonus = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= metalResBonus;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= metalResBonus; });
                }
                origAddLogCombat(idx, "🎸 《重金屬音樂》引爆殘響共鳴音場！全場額外追加 " + metalResBonus + " 點震耳音波傷害！", "log-skill");
              }
            }
          }
          // WN3-C. 塞王之音（魅惑控場）：70% 機率使敵人陷入魅惑定身 3 秒（無法攻擊）
          if (msg.includes("施放") && msg.includes("塞王之音") && Math.random() * 100 < 70) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
            origAddLogCombat(idx, "🧜‍♀️ 《塞王之音》海妖魅惑歌聲！【" + mob.name + "】陷入魅惑狀態無法攻擊 (3秒)！", "log-skill");
          }
          // WN3-D. 沉睡搖籃曲（深度睡眠＋易傷）：70% 機率使敵人陷入深度睡眠 4 秒，期間承受所有傷害 +25%
          if (msg.includes("施放") && msg.includes("沉睡搖籃曲") && Math.random() * 100 < 70) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 4000);
            mob._deepSleepUntil = Date.now() + 4000;
            origAddLogCombat(idx, "💤 《沉睡搖籃曲》深度催眠！【" + mob.name + "】陷入沉睡 (4秒，承受傷害 +25%)！", "log-skill");
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._deepSleepUntil && mob._deepSleepUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          // === 絢麗舞者／吟遊詩人（四轉）實戰機制：音律融合標記 / 節奏射擊與金屬狂怒共鳴 / 玫瑰綻放二段爆破 / 葛帔尼亞夜曲魔防削弱 ===
          // TR4-A. 音律融合：命中後為目標賦予「音律共鳴標記 (10秒)」
          if (msg.includes("施放") && msg.includes("音律融合") && msg.includes("造成")) {
            mob._soundBlendUntil = Date.now() + 10000;
            origAddLogCombat(idx, "🎵 《音律融合》共鳴標記刻印！【" + mob.name + "】受到音律技能傷害 +30% (10秒)！", "log-skill");
          }
          // TR4-B. 節奏射擊 & 金屬狂怒：命中帶有音律共鳴標記的目標時追加 +30% 音律爆發（金屬狂怒同步橫掃怪群）
          if (msg.includes("施放") && (msg.includes("節奏射擊") || msg.includes("金屬狂怒")) && msg.includes("造成")) {
            if (mob._soundBlendUntil && mob._soundBlendUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const sbAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= sbAdd;
                if (msg.includes("金屬狂怒") && Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= sbAdd; });
                }
                origAddLogCombat(idx, "💥 《" + (msg.includes("金屬狂怒") ? "金屬狂怒" : "節奏射擊") + "》引爆音律共鳴標記！額外追加 " + sbAdd + " 點共鳴爆發傷害！", "log-skill");
              }
            }
          }
          // TR4-C. 玫瑰綻放：魔力花瓣二段開花爆破，全場額外追加 +25% 範圍傷害
          if (msg.includes("施放") && msg.includes("玫瑰綻放") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const roseAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= roseAdd;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= roseAdd; });
              }
              origAddLogCombat(idx, "🌹 《玫瑰綻放》魔力花瓣二段綻放！全場額外追加 " + roseAdd + " 點花雨爆炸傷害！", "log-skill");
            }
          }
          // TR4-D. 葛帔尼亞夜曲：削弱敵方魔法抗性，對目標施放的魔法傷害額外 +25%
          if (msg.includes("施放") && msg.includes("造成") && mob._debuffs && (mob._debuffs.geffenia_nocturne || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          // MN3-C. 毀滅之聲：引爆殘響共鳴音場全場額外追加 +30% 音波爆發傷害
          if (msg.includes("施放") && msg.includes("毀滅之聲") && msg.includes("造成")) {
            if (mob._reverbFieldUntil && mob._reverbFieldUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const sodAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= sodAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= sodAdd; });
                }
                origAddLogCombat(idx, "💥 《毀滅之聲》引爆殘響共鳴音場！全場額外追加 " + sodAdd + " 點毀滅音波傷害！", "log-skill");
              }
            }
          }
          // TR4-E. 亡靈鎮魂歌 & 安息搖籃曲：開啟光環期間對不死／惡魔／無形系魔物額外造成 +20% 淨化傷害
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs && ((c.activeBuffs.requiem_of_undead || 0) > Date.now() || (c.activeBuffs.serenade_of_rest || 0) > Date.now())) {
            if (/殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|泥人|石像|元素/.test(mob.name || "")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
            }
          }

          // WH-C2. 八風標記：為目標刻印疾風弱點標記 (10秒)，期間受到弓箭與神鷹攻擊額外 +25% 傷害
          if (msg.includes("施放") && msg.includes("八風標記") && msg.includes("造成")) {
            mob._galeMarkUntil = Date.now() + 10000;
            origAddLogCombat(idx, "🌪️ 《八風標記》疾風弱點刻印！【" + mob.name + "】受到風鷹師攻擊傷害 +25% (10秒)！", "log-skill");
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._galeMarkUntil && mob._galeMarkUntil > Date.now() && c.job === "windhawk") {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          // WH-D. 四轉四大屬性陷阱（深淵致盲／堅固地刺／疾風爆裂／烈焰焚燒）：吃 DEX/INT + 陷阱研究 + 高階陷阱 全場橫掃並觸發控制
          if (msg.includes("施放") && (msg.includes("深淵致盲陷阱") || msg.includes("堅固地刺陷阱") || msg.includes("疾風爆裂陷阱") || msg.includes("烈焰焚燒陷阱")) && msg.includes("造成")) {
            const cDexW4 = (c.stats && c.stats.DEX) || 1;
            const cIntW4 = (c.stats && c.stats.INT) || 1;
            const trMult4 = (1 + ((c.skills && c.skills.trap_research) || 0) * 0.06) * (1 + ((c.skills && c.skills.advanced_trap) || 0) * 0.15);
            const w4Name = msg.includes("深淵致盲陷阱") ? "深淵致盲陷阱" : (msg.includes("堅固地刺陷阱") ? "堅固地刺陷阱" : (msg.includes("疾風爆裂陷阱") ? "疾風爆裂陷阱" : "烈焰焚燒陷阱"));
            const w4TrapBonus = Math.floor((cDexW4 * 4.0 + cIntW4 * 5.5) * trMult4);
            mob.curHp -= w4TrapBonus;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= w4TrapBonus; });
            }
            origAddLogCombat(idx, "💣 《" + w4Name + "》四轉高能引爆！全場額外追加 " + w4TrapBonus + " 點無視防禦陷阱傷害！", "log-skill");
            if (w4Name === "深淵致盲陷阱" && Math.random() * 100 < 75) {
              mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
              origAddLogCombat(idx, "🌑 《深淵致盲陷阱》暗影吞噬！【" + mob.name + "】陷入重度致盲狀態 (8秒)！", "log-skill");
            } else if (w4Name === "堅固地刺陷阱" && Math.random() * 100 < 75) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🪨 《堅固地刺陷阱》岩刺貫穿！【" + mob.name + "】陷入定身狀態 (3秒)！", "log-skill");
            } else if (w4Name === "疾風爆裂陷阱" && Math.random() * 100 < 75) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "💨 《疾風爆裂陷阱》狂風掀飛！【" + mob.name + "】被震飛擊退打斷攻勢！", "log-skill");
            } else if (w4Name === "烈焰焚燒陷阱") {
              mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
              mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((cIntW4 * 6 + st.atk * 0.35) * trMult4));
              origAddLogCombat(idx, "🔥 《烈焰焚燒陷阱》業火灼燒！【" + mob.name + "】陷入烈焰持續扣血狀態 (12秒)！", "log-skill");
            }
          }
          if (msg.includes("攻擊【") && msg.includes("造成")) {
            if (Math.random() * 100 < st.crit) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const bDmg = parseInt(mDmg[1], 10);
                let critBonusRatio = 0.40;
                const eqObjCr = c.equip || {};
                for (const slCr in eqObjCr) {
                  const itCr = eqObjCr[slCr];
                  if (!itCr) continue;
                  const dbCr = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === itCr.dbId; }) : null;
                  if (dbCr && typeof window.NEW_EQUIPS !== "undefined" && window.NEW_EQUIPS[dbCr.name] && window.NEW_EQUIPS[dbCr.name].critDmgPct) {
                    critBonusRatio += window.NEW_EQUIPS[dbCr.name].critDmgPct;
                  }
                  if (Array.isArray(itCr.cards)) {
                    itCr.cards.forEach(function (cidCr) {
                      const cNameCr = String(cidCr).replace(/^card_?/, "");
                      const cdCr = (typeof window.NEW_CARDS !== "undefined" && window.NEW_CARDS[cNameCr]) ? window.NEW_CARDS[cNameCr] : null;
                      if (cdCr && cdCr.critDmgPct) critBonusRatio += cdCr.critDmgPct;
                    });
                  }
                }
                const exDmg = Math.floor(bDmg * critBonusRatio);
                mob.curHp -= exDmg;
                return origAddLogCombat(idx, "💥 暴擊！對【" + mob.name + "】造成 " + (bDmg + exDmg) + " 點無視防禦傷害！", "log-skill");
              }
            }
          }
          // 格擋系統：雙劍格擋 (parrying) 或 自動防禦 (auto_guard) 開啟時機率完全格擋本次傷害
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成")) {
            let blockRate = 0;
                        const has2h = c.equip && c.equip.r_hand && (typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId && e.hand === "2h"; }));
            if (has2h && c.activeBuffs && (c.activeBuffs.parrying || 0) > Date.now() && c.skills && c.skills.parrying > 0) {
              blockRate = Math.max(blockRate, 20 + c.skills.parrying * 3); // Lv.10 50% 格擋
            }
            const hasShield = c.equip && c.equip.l_hand && (typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.l_hand.dbId && e.slot === "shield"; }));
            if (hasShield && c.activeBuffs && (c.activeBuffs.auto_guard || 0) > Date.now() && c.skills && c.skills.auto_guard > 0) {
              blockRate = Math.max(blockRate, 5 + c.skills.auto_guard * 2.5); // Lv.10 30% 格擋
            }
            if (blockRate > 0 && Math.random() * 100 < blockRate) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
              return origAddLogCombat(idx, "🛡️ 【格擋成功】完全架開了【" + mob.name + "】的攻擊（傷害 0）！", "log-skill");
            }
          }
          // === 十字軍二轉實戰機制：盾擊 / 迴旋盾擊 / 聖十字攻擊 / 聖十字審判 / 反射盾 / 犧牲(依等級保1~5人) ===
          // A. 盾擊：最高 40% 機率暈眩 3 秒
          if (msg.includes("施放") && msg.includes("盾擊") && !msg.includes("迴旋") && !msg.includes("連續") && !msg.includes("重壓")) {
            const scLv = (c.skills && c.skills.shield_charge) || 1;
            if (Math.random() * 100 < (15 + scLv * 5)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "💫 《盾擊》重撞！【" + mob.name + "】陷入暈眩狀態 (3秒)！", "log-skill");
            }
          }
          // B. 迴旋盾擊：左手盾牌精煉值額外追加傷害（每 +1 精煉追加 35 點無視迴避傷害）
          if (msg.includes("施放") && msg.includes("迴旋盾擊") && msg.includes("造成")) {
            const shRef = (c.equip && c.equip.l_hand && c.equip.l_hand.refine) ? c.equip.l_hand.refine : 0;
            const sbLv = (c.skills && c.skills.shield_boomerang) || 1;
            const refBonus = shRef * 35 + sbLv * 15;
            if (refBonus > 0) {
              mob.curHp -= refBonus;
              origAddLogCombat(idx, "🛡️ 《迴旋盾擊》盾牌精煉共鳴！額外追加 " + refBonus + " 點必中傷害！", "log-skill");
            }
          }
          // C. 聖十字攻擊：裝備長矛時額外 +25% 傷害
          if (msg.includes("施放") && msg.includes("聖十字攻擊") && msg.includes("造成")) {
            const hasSpearCru = c.equip && c.equip.r_hand && /矛|槍|戟/.test(((typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; })) || {}).name || "");
            if (hasSpearCru) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const spExtra = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= spExtra;
                origAddLogCombat(idx, "🔱 《聖十字攻擊》長矛雙連增幅！追加 " + spExtra + " 點神聖傷害！", "log-skill");
              }
            }
          }
          // D. 聖十字審判：消耗自身 15% 當前 HP，全場怪群橫掃
          if (msg.includes("施放") && msg.includes("聖十字審判") && msg.includes("造成")) {
            const hpCost = Math.floor((c.hp || 1) * 0.15);
            if (hpCost > 1 && c.hp > hpCost + 10) {
              c.hp -= hpCost;
              origAddLogCombat(idx, "✝️ 《聖十字審判》獻祭 " + hpCost + " 點生命引爆神聖十字架（已橫掃全場怪群）！", "log-sys");
            }
          }
          // E. 反射盾 + 回彈神盾（四轉）：雙盾疊加反傷總上限鎖定 75% 防破格，回彈神盾額外減傷 20%
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs) {
            const nowRef = Date.now();
            const hasRef2 = (c.activeBuffs.reflect_shield || 0) > nowRef && c.skills && c.skills.reflect_shield > 0;
            const hasReb4 = (c.activeBuffs.rebound_shield || 0) > nowRef && c.skills && c.skills.rebound_shield > 0;
            if (hasRef2 || hasReb4) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) {
                const rawHit = parseInt(mHit[1], 10);
                if (hasReb4) {
                  c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.20));
                }
                const pct2 = hasRef2 ? (0.10 + c.skills.reflect_shield * 0.03) : 0;
                const pct4 = hasReb4 ? (0.20 + c.skills.rebound_shield * 0.10) : 0;
                const totalRefPct = Math.min(0.75, pct2 + pct4);
                const refDmg = Math.max(1, Math.floor(rawHit * totalRefPct));
                mob.curHp -= refDmg;
                origAddLogCombat(idx, "🪞 《" + (hasReb4 ? "回彈神盾" : "反射盾") + "》反彈 " + Math.round(totalRefPct * 100) + "% 傷害（" + refDmg + " 點）給【" + mob.name + "】！", "log-skill");
              }
            }
          }
          // F. 犧牲 (devotion)：同小隊十字軍開啟犧牲時，依等級最多保護 1~5 名隊友，替其承受 70% 傷害
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && typeof state !== "undefined" && Array.isArray(state.chars)) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              const myPid = c.partyId || 0;
              if (myPid > 0 && rawHit > 1) {
                const guardIdx = state.chars.findIndex(function (g, gIdx) {
                  if (gIdx === idx || !g || g.hp <= 0) return false;
                  if ((g.partyId || 0) !== myPid) return false;
                  if (!g.activeBuffs || (g.activeBuffs.devotion || 0) <= Date.now()) return false;
                  const devLv = (g.skills && g.skills.devotion) || 0;
                  if (devLv <= 0) return false;
                  const gSt = getStats(g);
                  if (g.hp <= (gSt.maxHp || 100) * 0.2) return false;
                  // 優先讀取該十字軍在自動施放規則中勾選的《犧牲》守護名單（最多 devLv 名隊友）
                  const devRule = Array.isArray(g.skillRules) ? g.skillRules.find(function (r) { return r && r.enabled !== false && r.skKey === "devotion"; }) : null;
                  if (devRule && Array.isArray(devRule.targets) && devRule.targets.length > 0 && !devRule.targets.includes("SQUAD")) {
                    const pickedIds = devRule.targets.map(function (v) { return Number(v); }).filter(function (n) { return Number.isInteger(n) && n !== gIdx; }).slice(0, devLv);
                    return pickedIds.includes(idx);
                  }
                  const mates = [];
                  state.chars.forEach(function (m, mIdx) {
                    if (mIdx !== gIdx && m && m.hp > 0 && (m.partyId || 0) === myPid) mates.push(mIdx);
                  });
                  return mates.slice(0, devLv).includes(idx);

                });
                if (guardIdx !== -1) {
                  const guardian = state.chars[guardIdx];
                  const absorb = Math.max(1, Math.floor(rawHit * 0.70));
                  c.hp = Math.min(st.maxHp, c.hp + absorb);
                  guardian.hp = Math.max(1, guardian.hp - absorb);
                                    origAddLogCombat(guardIdx, "🛡️ 《犧牲守護》替隊友【" + c.name + "】承受了 " + absorb + " 點傷害！", "log-skill");
                }
              }
            }
          }
          // === 聖殿十字軍（進階二轉）實戰機制：連續盾擊 / 捨命攻擊 / 神之威壓 ===
          // G. 連續盾擊：左手盾牌精煉值額外追加 5 連擊必中傷害（每 +1 精煉追加 60 點）
          if (msg.includes("施放") && msg.includes("連續盾擊") && msg.includes("造成")) {
            const shRef2 = (c.equip && c.equip.l_hand && c.equip.l_hand.refine) ? c.equip.l_hand.refine : 0;
            const scLv2 = (c.skills && c.skills.shield_chain) || 1;
            const chainExtra = shRef2 * 60 + scLv2 * 35;
            if (chainExtra > 0) {
              mob.curHp -= chainExtra;
              origAddLogCombat(idx, "🛡️ 《連續盾擊》盾牌精煉五連擊！追加 " + chainExtra + " 點無視迴避傷害！", "log-skill");
            }
          }
          // H. 捨命攻擊：獻祭自身 9% MaxHP 轉化為無視防禦、無視迴避的真實傷害（VIT/MaxHP 越高越痛）
          if (msg.includes("施放") && msg.includes("捨命攻擊") && msg.includes("造成")) {
            const mrLv = (c.skills && c.skills.martyr_reckoning) || 1;
            const sacHp = Math.floor((st.maxHp || 100) * 0.09);
            if ((c.hp || 0) > (st.maxHp || 100) * 0.15 + sacHp) {
              c.hp -= sacHp;
            }
            const trueSacDmg = Math.floor(sacHp * (1.0 + mrLv * 0.30));
            if (trueSacDmg > 0) {
              mob.curHp -= trueSacDmg;
              origAddLogCombat(idx, "🩸 《捨命攻擊》燃燒 " + sacHp + " 生命！爆發 " + trueSacDmg + " 點無視防禦必中真實傷害！", "log-skill");
            }
          }
          // I. 神之威壓：追加固定真實傷害並震懾怪物使其攻擊力下降 15% (10秒)
          if (msg.includes("施放") && msg.includes("神之威壓") && msg.includes("造成")) {
            const prLv = (c.skills && c.skills.pressure) || 1;
            const cVit = (c.stats && c.stats.VIT) || 1;
            const cInt = (c.stats && c.stats.INT) || 1;
            const prTrueDmg = prLv * 180 + cVit * 4 + cInt * 4;
            mob.curHp -= prTrueDmg;
            mob._pressureUntil = Date.now() + 10000;
            origAddLogCombat(idx, "✝️ 《神之威壓》聖十字重壓！追加 " + prTrueDmg + " 點無視防禦真實傷害，並震懾目標降攻 15% (10秒)！", "log-skill");
          }
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._pressureUntil && mob._pressureUntil > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.15));
          }
          // === 皇家禁衛隊（三轉）實戰機制：精準攻擊 / 重壓盾擊 / 大地毀滅 / 半月斬 / 創世之光 ===
          // J. 精準攻擊：必定暴擊（追加 40% 無視防禦暴傷）＋ 50% 機率出血 15 秒
          if (msg.includes("施放") && msg.includes("精準攻擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const critAdd = Math.floor(parseInt(mDmg[1], 10) * 0.40);
              mob.curHp -= critAdd;
              origAddLogCombat(idx, "🎯 《精準攻擊》弱點必暴！追加 " + critAdd + " 點無視防禦暴擊傷害！", "log-skill");
            }
            if (Math.random() * 100 < 50) {
              mob._bleedUntil = Date.now() + 15000;
              mob._bleedDmg = Math.max(50, Math.floor(st.atk * 0.30));
              origAddLogCombat(idx, "🩸 《精準攻擊》刺穿動脈！【" + mob.name + "】陷入出血狀態 (15秒)！", "log-skill");
            }
          }
          // K. 重壓盾擊：左手盾牌精煉值增傷（每+1追加 80 點）＋ 60% 機率暈眩 3 秒
          if (msg.includes("施放") && msg.includes("重壓盾擊") && msg.includes("造成")) {
            const shRef3 = (c.equip && c.equip.l_hand && c.equip.l_hand.refine) ? c.equip.l_hand.refine : 0;
            const spLv3 = (c.skills && c.skills.shield_press) || 1;
            const pressBonus = shRef3 * 80 + spLv3 * 50;
            if (pressBonus > 0) {
              mob.curHp -= pressBonus;
              origAddLogCombat(idx, "🛡️ 《重壓盾擊》重盾精煉衝擊！追加 " + pressBonus + " 點無視防禦傷害！", "log-skill");
            }
            if (Math.random() * 100 < 60) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "💫 《重壓盾擊》強力震盪！【" + mob.name + "】陷入暈眩狀態 (3秒)！", "log-skill");
            }
          }
          // L. 大地毀滅：左手盾牌精煉值額外追加全場地震傷害（每+1追加 60 點）
          if (msg.includes("施放") && msg.includes("大地毀滅") && msg.includes("造成")) {
            const shRef4 = (c.equip && c.equip.l_hand && c.equip.l_hand.refine) ? c.equip.l_hand.refine : 0;
            if (shRef4 > 0) {
              const edBonus = shRef4 * 60;
              mob.curHp -= edBonus;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= edBonus; });
              }
              origAddLogCombat(idx, "🌍 《大地毀滅》盾牌精煉地裂共鳴！全場額外追加 " + edBonus + " 點震盪傷害！", "log-skill");
            }
          }
          // M. 半月斬：50% 機率使敵人強制坐下定身 2 秒
          if (msg.includes("施放") && msg.includes("半月斬") && msg.includes("造成")) {
            if (Math.random() * 100 < 50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "🌙 《半月斬》橫掃下盤！【" + mob.name + "】被強制坐下定身 (2秒)！", "log-skill");
            }
          }
          // N. 創世之光：消耗自身 10% 當前 HP 釋放全場聖屬性核爆
          if (msg.includes("施放") && msg.includes("創世之光") && msg.includes("造成")) {
            const genHpCost = Math.floor((c.hp || 1) * 0.10);
            if (genHpCost > 1 && c.hp > genHpCost + 10) {
              c.hp -= genHpCost;
              origAddLogCombat(idx, "✨ 《創世之光》獻祭 " + genHpCost + " 點生命降下聖光天罰（已橫掃全場怪群）！", "log-sys");
            }
          }
          // N-2. 摧毀：粉碎敵方護甲，使目標承受物理傷害 +20% (15秒)
          if (msg.includes("施放") && msg.includes("摧毀") && msg.includes("造成")) {
            mob._armorDestroyedUntil = Date.now() + 15000;
            origAddLogCombat(idx, "🔨 《摧毀》粉碎防具！【" + mob.name + "】護甲破裂，承受物理傷害 +20% (15秒)！", "log-skill");
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._armorDestroyedUntil && mob._armorDestroyedUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }

          // === 帝國聖衛軍（四轉）實戰機制：架式互斥 / 終極犧牲免死 / 盾牌投擲 / 瞬間斬擊 / 帝國十字斬 / 光輝刺擊 / 聖十字雨 / 末日審判 / 霸權震域 ===
          // O. 防禦架式 & 攻擊架式互斥切換
          if (msg.includes("施放") && msg.includes("防禦架式") && c.activeBuffs) {
            delete c.activeBuffs.attack_stance;
          }
          if (msg.includes("施放") && msg.includes("攻擊架式") && c.activeBuffs) {
            delete c.activeBuffs.guard_stance;
          }
          // P. 終極犧牲：同小隊隊友承受致命一擊時（HP <= 5%），消耗聖衛軍 20% 當前 HP 替隊友抵擋致命傷保命
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && typeof state !== "undefined" && Array.isArray(state.chars)) {
            const myPid4 = c.partyId || 0;
            if (myPid4 > 0 && c.hp > 0 && c.hp <= Math.max(15, Math.floor((st.maxHp || 100) * 0.08))) {
              const sacGuardIdx = state.chars.findIndex(function (g, gIdx) {
                if (gIdx === idx || !g || g.hp <= 0 || (g.partyId || 0) !== myPid4) return false;
                if (!g.activeBuffs || (g.activeBuffs.ultimate_sacrifice || 0) <= Date.now()) return false;
                const gSt = getStats(g);
                return g.hp > (gSt.maxHp || 100) * 0.30;
              });
              if (sacGuardIdx !== -1) {
                const sacGuard = state.chars[sacGuardIdx];
                const sacCost = Math.max(10, Math.floor(sacGuard.hp * 0.20));
                sacGuard.hp = Math.max(1, sacGuard.hp - sacCost);
                c.hp = Math.max(Math.floor((st.maxHp || 100) * 0.25), c.hp);
                origAddLogCombat(sacGuardIdx, "✝️ 《終極犧牲》神聖庇護！消耗 " + sacCost + " 點生命替隊友【" + c.name + "】擋下了致命一擊！", "log-skill");
              }
            }
          }
          // Q. 盾牌投擲：左手盾牌精煉值增傷（每+1追加 120 點必中傷害）＋ 50% 機率暈眩 2 秒
          if (msg.includes("施放") && msg.includes("盾牌投擲") && msg.includes("造成")) {
            const shRef5 = (c.equip && c.equip.l_hand && c.equip.l_hand.refine) ? c.equip.l_hand.refine : 0;
            const ssLv5 = (c.skills && c.skills.shield_shooting) || 1;
            const shootBonus = shRef5 * 120 + ssLv5 * 80;
            mob.curHp -= shootBonus;
            origAddLogCombat(idx, "🛡️ 《盾牌投擲》重盾精煉共鳴！額外追加 " + shootBonus + " 點無視迴避傷害！", "log-skill");
            if (Math.random() * 100 < 50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "💫 《盾牌投擲》猛烈撞擊！【" + mob.name + "】陷入暈眩 (2秒)！", "log-skill");
            }
          }
          // R. 瞬間斬擊：高暴擊連斬（額外 +25% 暴擊率與 35% 暴擊追傷）
          if (msg.includes("施放") && msg.includes("瞬間斬擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg && Math.random() * 100 < (st.crit + 25)) {
              const stepCrit = Math.floor(parseInt(mDmg[1], 10) * 0.35);
              mob.curHp -= stepCrit;
              origAddLogCombat(idx, "⚡ 《瞬間斬擊》神速連段暴擊！額外追加 " + stepCrit + " 點暴擊傷害！", "log-skill");
            }
          }
          // S. 帝國十字斬：單體必殺劍技，額外追加 30% 無視防禦真實傷害
          if (msg.includes("施放") && msg.includes("帝國十字斬") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const impTrue = Math.floor(parseInt(mDmg[1], 10) * 0.30);
              mob.curHp -= impTrue;
              origAddLogCombat(idx, "⚔️ 《帝國十字斬》聖裁貫穿！額外追加 " + impTrue + " 點無視防禦真實傷害！", "log-skill");
            }
          }
          // T. 光輝刺擊：必中長矛連刺，額外追加 25% 聖光穿刺追傷
          if (msg.includes("施放") && msg.includes("光輝刺擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const radAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= radAdd;
              origAddLogCombat(idx, "🔱 《光輝刺擊》聖光穿刺追擊！額外追加 " + radAdd + " 點必中傷害！", "log-skill");
            }
          }
          // U. 聖十字雨：賦予自身 10 秒聖光領域狀態（MATK +15%）
          if (msg.includes("施放") && msg.includes("聖十字雨")) {
            if (!c.activeBuffs) c.activeBuffs = {};
            c.activeBuffs.cross_rain_aura = Date.now() + 10000;
            origAddLogCombat(idx, "🌧️ 《聖十字雨》聖光領域展開（10秒內 MATK +15%）！", "log-sys");
          }
          // V. 末日審判：50% 機率震暈全場目標 2 秒
          if (msg.includes("施放") && msg.includes("末日審判") && msg.includes("造成") && Math.random() * 100 < 50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
            origAddLogCombat(idx, "✝️ 《末日審判》天界神罰震懾！【" + mob.name + "】陷入暈眩 (2秒)！", "log-skill");
          }
          // W. 霸權震域：對不死/惡魔系魔物額外造成 +25% 聖屬性特攻傷害
          if (msg.includes("施放") && msg.includes("霸權震域") && msg.includes("造成")) {
            if (/殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯/.test(mob.name || "")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const holyBane = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= holyBane;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= holyBane; });
                }
                origAddLogCombat(idx, "👑 《霸權震域》神聖霸王領域特攻！對不死/惡魔系額外追加 " + holyBane + " 點全場聖屬性傷害！", "log-skill");
              }
            }
          }
          // === 盜賊一轉實戰機制：二刀連擊 / 施毒中毒破防 / 投擲石頭暈眩 / 噴砂黑暗致盲 ===
          // T1-A. 二刀連擊：裝備短劍（或插黑蛇卡）普攻時最高 50% 機率發動雙連擊
          if (msg.includes("攻擊【") && msg.includes("造成") && c.skills && c.skills.double_attack > 0) {
            const wObj = (c.equip && c.equip.r_hand && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; }) : null;
            const isDagger = wObj && /短劍|匕首|主gauche|笨拙|大馬士革/.test(wObj.name || "");
            const hasSidewinder = ["r_hand", "l_hand"].some(function (sl) {
              return c.equip && c.equip[sl] && Array.isArray(c.equip[sl].cards) && c.equip[sl].cards.some(function (cid) { return String(cid).includes("黑蛇"); });
            });
            if (isDagger || hasSidewinder) {
              const daChance = c.skills.double_attack * 5; // Lv.1 5% ~ Lv.10 50%
              if (Math.random() * 100 < daChance) {
                const mDmg = msg.match(/造成 (\d+)/);
                const baseD = mDmg ? parseInt(mDmg[1], 10) : Math.max(15, st.atk);
                const daDmg = Math.max(1, Math.floor(baseD * 0.80));
                mob.curHp -= daDmg;
                origAddLogCombat(idx, "🗡️ 《二刀連擊》疾風雙斬！額外追擊 " + daDmg + " 點傷害！", "log-skill");
              }
            }
          }
          // T1-B. 施毒：最高 80% 機率使怪物中毒 15 秒（持續扣血＋承受物理傷害 +15%）
          if (msg.includes("施放") && msg.includes("施毒") && msg.includes("造成")) {
            const envLv = (c.skills && c.skills.envenom) || 1;
            if (Math.random() * 100 < (40 + envLv * 4)) {
              mob._poisonUntil = Date.now() + 15000;
              mob._poisonDmg = Math.max(20, Math.floor(st.atk * 0.20 + envLv * 12));
              origAddLogCombat(idx, "☠️ 《施毒》劇毒滲透！【" + mob.name + "】陷入中毒狀態 (15秒，防禦弱化＋持續扣血)！", "log-skill");
            }
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._poisonUntil && mob._poisonUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.15);
          }
          // T1-C. 投擲石頭（任務技）：30% 機率使怪物暈眩 3 秒
          if (msg.includes("施放") && msg.includes("投擲石頭") && msg.includes("造成")) {
            if (Math.random() * 100 < 30) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🪨 《投擲石頭》正中額頭！【" + mob.name + "】陷入暈眩狀態 (3秒)！", "log-skill");
            }
          }
          // T1-D. 噴砂（任務技）：30% 機率使怪物陷入黑暗致盲 8 秒（攻擊 40% 機率揮空）
          if (msg.includes("施放") && msg.includes("噴砂") && msg.includes("造成")) {
            if (Math.random() * 100 < 30) {
              mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
              origAddLogCombat(idx, "🏜️ 《噴砂》揚起沙塵！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
            }
          }
          // === 刺客二轉實戰機制：雙刀副手連斬 / 音速投擲 / 塗毒 / 毒刃 / 毒性感染 / 病毒散播 / 毒性反彈 ===
          // AS-A. 左手修煉（雙刀流）：裝備短劍/單手劍（非拳刃/雙手武）普攻時 35% 機率發動副手二連追擊
          if (msg.includes("攻擊【") && msg.includes("造成") && c.skills && c.skills.left_hand_mastery > 0) {
            const wObjAs = (c.equip && c.equip.r_hand && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; }) : null;
            const is1hBlade = wObjAs && wObjAs.hand !== "2h" && !/拳刃|卡塔|弓|弩|琴|鞭|杖|書|斧|鎚|鈍器/.test(wObjAs.name || "");
            if (is1hBlade && Math.random() * 100 < 35) {
              const lhLv = c.skills.left_hand_mastery || 1;
              const offDmg = Math.max(1, Math.floor(st.atk * (0.30 + lhLv * 0.05)));
              mob.curHp -= offDmg;
              origAddLogCombat(idx, "⚔️ 《雙刀流》副手高速連斬！追加 " + offDmg + " 點物理傷害！", "log-skill");
            }
          }
          // AS-B. 音速投擲：30% 機率暈眩 2 秒；習得《超音速投擲》後威力再 +25%
          if (msg.includes("施放") && msg.includes("音速投擲") && msg.includes("造成")) {
            if (c.skills && c.skills.sonic_acceleration > 0) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const saBonus = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= saBonus;
                origAddLogCombat(idx, "⚡ 《超音速投擲》極速八連斬！追加 " + saBonus + " 點無視迴避傷害！", "log-skill");
              }
            }
            if (Math.random() * 100 < 30) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "💫 《音速投擲》高速連擊震盪！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
            }
          }
          // AS-C. 塗毒開啟期間普攻 25% 機率附毒 10 秒；毒刃 60% 機率附毒 12 秒；毒性感染必附毒 15 秒
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.enchant_poison || 0) > Date.now() && Math.random() * 100 < 25) {
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 10000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.22));
            origAddLogCombat(idx, "🧪 《塗毒》毒刃滲透！【" + mob.name + "】陷入中毒狀態 (10秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("毒刃") && msg.includes("造成") && Math.random() * 100 < 60) {
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 12000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.25));
            origAddLogCombat(idx, "🗡️ 《毒刃》飛刀劇毒發作！【" + mob.name + "】陷入中毒狀態 (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("毒性感染") && msg.includes("造成")) {
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 15000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.30));
            origAddLogCombat(idx, "☣️ 《毒性感染》劇毒擴散全場！【" + mob.name + "】陷入重度中毒狀態 (15秒)！", "log-skill");
          }
          // AS-D. 病毒散播開啟期間，攻擊中毒目標額外追加 +20% 傷害
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.venom_dust || 0) > Date.now() && mob._poisonUntil && mob._poisonUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }
          // AS-E. 毒性反彈：開啟期間受到怪物攻擊時，自動反擊 110%~200% ATK 毒屬性傷害並使敵人中毒
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.poison_react || 0) > Date.now() && c.skills && c.skills.poison_react > 0) {
            const prLvAs = c.skills.poison_react || 1;
            const reactDmg = Math.max(1, Math.floor(st.atk * (1.0 + prLvAs * 0.10)));
            mob.curHp -= reactDmg;
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 12000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.22));
            origAddLogCombat(idx, "🐍 《毒性反彈》猛毒反擊！反刺【" + mob.name + "】造成 " + reactDmg + " 點毒屬性傷害並使其陷入中毒！", "log-skill");
          }
          // === 十字刺客（進階二轉）實戰機制：心靈震波 / 黑暗瞬間 ===
          // AX-A. 心靈震波：物魔雙修必中爆發（追加 MATK×1.8 + INT×12 無視防禦念力傷害）
          if (msg.includes("施放") && msg.includes("心靈震波") && msg.includes("造成")) {
            const cIntAx = (c.stats && c.stats.INT) || 1;
            const sdMagicBonus = Math.max(1, Math.floor((st.matk || 0) * 1.8 + cIntAx * 12));
            mob.curHp -= sdMagicBonus;
            origAddLogCombat(idx, "🔮 《心靈震波》物魔雙修引爆！額外追加 " + sdMagicBonus + " 點無視防禦念力傷害！", "log-skill");
          }
          // AX-B. 黑暗瞬間：橫掃全場怪群時最高 50% 機率觸發暈眩(2秒) / 黑暗(8秒) / 出血(15秒)
          if (msg.includes("施放") && msg.includes("黑暗瞬間") && msg.includes("造成")) {
            const maLv = (c.skills && c.skills.meteor_assault_sin) || 1;
            if (Math.random() * 100 < (20 + maLv * 3)) {
              const rAx = Math.random();
              if (rAx < 0.34) {
                mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
                origAddLogCombat(idx, "💫 《黑暗瞬間》刀氣震懾！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
              } else if (rAx < 0.68) {
                mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
                origAddLogCombat(idx, "🌑 《黑暗瞬間》暗影迷霧！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
              } else {
                mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 15000);
                mob._bleedDmg = Math.max(40, Math.floor(st.atk * 0.25));
                                origAddLogCombat(idx, "🩸 《黑暗瞬間》利刃割裂！【" + mob.name + "】陷入出血狀態 (15秒)！", "log-skill");
              }
            }
          }
          // === 十字斬首者（三轉）實戰機制：迴旋刀刃計數 / 迴旋十字斬爆發 / 致命爪痕連動 / 武器抵禦格擋 / 毒霧 ===
          // GX-A. 迴旋刀刃：每次施放累積 1 層旋轉計數（最高 10 層）
          if (msg.includes("施放") && msg.includes("迴旋刀刃") && msg.includes("造成")) {
            c._spinCounters = Math.min(10, (c._spinCounters || 0) + 1);
            origAddLogCombat(idx, "🌀 《迴旋刀刃》旋轉層數累積至 【" + c._spinCounters + " / 10 層】！", "log-sys");
          }
          // GX-B. 迴旋十字斬：消耗全部旋轉層數，每層額外追加 +15% 全場範圍傷害
          if (msg.includes("施放") && msg.includes("迴旋十字斬") && msg.includes("造成")) {
            const spins = c._spinCounters || 0;
            if (spins > 0) {
              c._spinCounters = 0;
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const spinBonus = Math.floor(parseInt(mDmg[1], 10) * (spins * 0.15));
                mob.curHp -= spinBonus;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= spinBonus; });
                }
                origAddLogCombat(idx, "💥 《迴旋十字斬》消耗 " + spins + " 層旋轉能量！全場額外追加 " + spinBonus + " 點毀滅性十字氣刃傷害！", "log-skill");
              }
            }
          }
          // GX-C. 致命爪痕開啟期間，施放《十字斬》或《永恆斬擊》威力額外 +35%
          if (msg.includes("施放") && (msg.includes("十字斬") || msg.includes("永恆斬擊")) && !msg.includes("迴旋") && !msg.includes("帝國") && !msg.includes("驅魔") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.dark_claw || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const clawAdd = Math.floor(parseInt(mDmg[1], 10) * 0.35);
                mob.curHp -= clawAdd;
                origAddLogCombat(idx, "🩸 《致命爪痕》弱點撕裂共鳴！額外追加 " + clawAdd + " 點近戰爆發傷害！", "log-skill");
              }
            }
          }
          // GX-D. 武器抵禦：開啟期間受近戰攻擊有 12%~20% 機率完全格擋（傷害 0）並自動反擊 150% ATK
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.weapon_blocking || 0) > Date.now() && c.skills && c.skills.weapon_blocking > 0) {
            const wbRate = 10 + c.skills.weapon_blocking * 2; // Lv.1 12% ~ Lv.5 20%
            if (Math.random() * 100 < wbRate) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
              const wbCounter = Math.max(1, Math.floor(st.atk * 1.5));
              mob.curHp -= wbCounter;
              return origAddLogCombat(idx, "⚔️ 《武器抵禦》完美架開攻擊（傷害 0）並順勢反擊【" + mob.name + "】造成 " + wbCounter + " 點斬擊傷害！", "log-skill");
            }
          }
          // GX-E. 毒霧：消耗 500 Zeny 使目標陷入 15 秒重度中毒狀態
          if (msg.includes("施放") && msg.includes("毒霧") && msg.includes("造成")) {
            if ((state.zeny || 0) >= 500) state.zeny -= 500;
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 15000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.35));
            origAddLogCombat(idx, "☠️ 《毒霧》消耗 500 Zeny 劇毒領域籠罩！【" + mob.name + "】陷入重度中毒狀態 (15秒)！", "log-skill");
          }

          // GX-F. 卸除武裝：震落敵方武器，使怪物攻擊力下降 25% (15秒)
          if (msg.includes("施放") && msg.includes("卸除武裝") && msg.includes("造成")) {
            mob._weaponBrokenUntil = Math.max(mob._weaponBrokenUntil || 0, Date.now() + 15000);
            origAddLogCombat(idx, "⚔️ 《卸除武裝》震落武器！【" + mob.name + "】攻擊力下降 25% (15秒)！", "log-skill");
          }
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._weaponBrokenUntil && mob._weaponBrokenUntil > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.25));
          }
          // GX-G. 劇毒強制賦予：引爆中毒目標體內新毒，若目標已中毒則額外追加 +30% 劇毒爆發傷害
          if (msg.includes("施放") && msg.includes("劇毒強制賦予") && msg.includes("造成")) {
            if (mob._poisonUntil && mob._poisonUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const pbAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= pbAdd;
                origAddLogCombat(idx, "☣️ 《劇毒強制賦予》引爆體內劇毒！額外追加 " + pbAdd + " 點猛毒爆發傷害！", "log-skill");
              }
            }
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 15000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.35));
          }
          // === 十字影武（四轉）實戰機制：神力撞擊 / 十字斬擊 / 暗影刺擊 / 永恆斬擊 / 野蠻衝擊 / 影刃旋舞 ===
          // SC-A. 神力撞擊：消耗全部《迴旋刀刃》旋轉層數重擊地面引發全場毀滅爆破（每層 +15% 全場傷害）
          if (msg.includes("施放") && msg.includes("神力撞擊") && msg.includes("造成")) {
            const spins4 = c._spinCounters || 0;
            if (spins4 > 0) {
              c._spinCounters = 0;
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const craterBonus = Math.floor(parseInt(mDmg[1], 10) * (spins4 * 0.15));
                mob.curHp -= craterBonus;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= craterBonus; });
                }
                origAddLogCombat(idx, "💥 《神力撞擊》引爆 " + spins4 + " 層旋轉能量！全場額外追加 " + craterBonus + " 點毀滅性暗影震波！", "log-skill");
              }
            }
          }
          // SC-B. 十字斬擊：暗影死角必殺，額外追加 35% 無視防禦暴擊貫穿傷害
          if (msg.includes("施放") && msg.includes("十字斬擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const stabTrue = Math.floor(parseInt(mDmg[1], 10) * 0.35);
              mob.curHp -= stabTrue;
              origAddLogCombat(idx, "🗡️ 《十字斬擊》暗影死角突刺！額外追加 " + stabTrue + " 點無視防禦貫穿傷害！", "log-skill");
            }
          }
          // SC-C. 暗影刺擊：3次無視防禦物理傷害（追加 25% 穿刺追傷，《偽裝強化》狀態下再 +20%）
          if (msg.includes("施放") && msg.includes("暗影刺擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const hasCloakEx = c.activeBuffs && (c.activeBuffs.cloaking_exceed || 0) > Date.now();
              const strikeAdd = Math.floor(parseInt(mDmg[1], 10) * (hasCloakEx ? 0.45 : 0.25));
              mob.curHp -= strikeAdd;
              origAddLogCombat(idx, "👤 《暗影刺擊》" + (hasCloakEx ? "偽裝強化三連刺！" : "分身必中穿刺！") + "額外追加 " + strikeAdd + " 點無視防禦暗影傷害！", "log-skill");
            }
          }
          // SC-D. 永恆斬擊 & 野蠻衝擊：《魅影強化》狀態下《永恆斬擊》威力 +40%，《暗影超越》或《致命影爪》期間再 +30%
          if (msg.includes("施放") && (msg.includes("永恆斬擊") || msg.includes("野蠻衝擊")) && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              let scExtra = 0;
              const baseSc = parseInt(mDmg[1], 10);
              const isEternal = msg.includes("永恆斬擊");
              const hasEnchSh = isEternal && c.activeBuffs && (c.activeBuffs.enchanting_shadow || 0) > Date.now();
              const hasExceed = c.activeBuffs && ((c.activeBuffs.shadow_exceed || 0) > Date.now() || (c.activeBuffs.fatal_shadow_claw || 0) > Date.now());
              if (hasEnchSh) scExtra += Math.floor(baseSc * 0.40);
              if (hasExceed) scExtra += Math.floor(baseSc * 0.30);
              if (Math.random() * 100 < st.crit) scExtra += Math.floor((baseSc + scExtra) * 0.30);
              if (scExtra > 0) {
                mob.curHp -= scExtra;
                origAddLogCombat(idx, "⚡ 《" + (isEternal ? "永恆斬擊" : "野蠻衝擊") + "》" + (hasEnchSh ? "魅影強化五連斬＋" : (hasExceed ? "暗影超越共鳴＋" : "")) + "極速暴擊連斬！額外追加 " + scExtra + " 點傷害！", "log-skill");
              }
            }
          }

          // SC-E. 影刃旋舞：橫掃怪群時 40% 機率使敵人陷入出血 15 秒
          if (msg.includes("施放") && msg.includes("影刃旋舞") && msg.includes("造成") && Math.random() * 100 < 40) {
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 15000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.35));
            origAddLogCombat(idx, "🩸 《影刃旋舞》利刃割裂！【" + mob.name + "】陷入出血狀態 (15秒)！", "log-skill");
          }
          // === 流氓二轉實戰機制：背刺 / 潛擊 / 偷錢 / 威嚇尋寶 / 霸王魂 / 四件脫卸削弱 ===
          // RG-A. 背刺：額外追加 25% 無視防禦穿刺追傷
          if (msg.includes("施放") && msg.includes("背刺") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const bsTrue = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= bsTrue;
              origAddLogCombat(idx, "🗡️ 《背刺》背後死角突襲！額外追加 " + bsTrue + " 點無視防禦穿刺傷害！", "log-skill");
            }
          }
          // RG-B. 潛擊：50% 機率使目標陷入黑暗致盲 8 秒
          if (msg.includes("施放") && msg.includes("潛擊") && msg.includes("造成") && Math.random() * 100 < 50) {
            mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
            origAddLogCombat(idx, "🌑 《潛擊》暗影閃襲！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
          }
          // RG-C. 偷錢 (gank)：普攻命中時 10%~30% 機率自動摸走 Zeny（搭配威嚇尋寶最高 +75% 現金收益）
          if (msg.includes("攻擊【") && msg.includes("造成") && c.skills && c.skills.gank > 0) {
            const gankLv = c.skills.gank || 1;
            const gankChance = 8 + gankLv * 2.2; // Lv.1 10.2% ~ Lv.10 30%
            if (Math.random() * 100 < gankChance) {
              const cdLv = (c.skills && c.skills.compulsion_discount) || 0;
              const zMult = 1 + cdLv * 0.15;
              const stolenGold = Math.max(12, Math.floor((mob.zeny || 25) * (0.4 + gankLv * 0.1) * zMult));
              state.zeny = (state.zeny || 0) + stolenGold;
              origAddLogCombat(idx, "💰 《偷錢》順手牽羊！從【" + mob.name + "】摸走了 +" + stolenGold + " Zeny！", "log-skill");
            }
          }
          // RG-D. 強制減價(威嚇尋寶)：擊殺魔物時額外獲得 Zeny 加成與最高 +10% 稀有裝備／卡片額外尋寶檢定
          if (msg.includes("擊倒") && c.skills && c.skills.compulsion_discount > 0 && !mob._treasureChecked) {
            mob._treasureChecked = true;
            const cdLv = c.skills.compulsion_discount || 1;
            const extraGold = Math.floor((mob.zeny || 20) * cdLv * 0.15);
            if (extraGold > 0) state.zeny = (state.zeny || 0) + extraGold;
            if (mob.drop && Math.random() * 100 < (cdLv * 2)) {
              if (mob.drop.includes("卡片") && Array.isArray(state.invCards)) {
                state.invCards.push("card" + mob.drop);
                origAddLogCombat(idx, "💎 《威嚇尋寶》黑市眼力發威！額外搜出稀有【" + mob.drop + "】！", "log-skill");
              } else if (typeof EQ_DB !== "undefined" && Array.isArray(state.invEq)) {
                const fEq = EQ_DB.find(function (e) { return e.name === mob.drop; });
                if (fEq) {
                  const nUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
                  state.invEq.push({ uid: nUid, dbId: fEq.id, refine: 0, cards: [] });
                  origAddLogCombat(idx, "💎 《威嚇尋寶》黑市眼力發威！額外搜出裝備【" + mob.drop + "】！", "log-skill");
                }
              }
            }
          }
          // RG-E. 霸王魂：開啟期間受近戰攻擊有 30% 機率減免 50% 傷害並將 50% 傷害反彈給怪物
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.sword_reject || 0) > Date.now() && Math.random() < 0.30) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              const halfDmg = Math.max(1, Math.floor(rawHit * 0.50));
              c.hp = Math.min(st.maxHp, c.hp + halfDmg);
              mob.curHp -= halfDmg;
              origAddLogCombat(idx, "🛡️ 《霸王魂》卸力彈反！減免 " + halfDmg + " 傷害並反彈 " + halfDmg + " 點傷害給【" + mob.name + "】！", "log-skill");
            }
          }
          // RG-F. 四件脫卸系列真實削弱效果（脫卸武器降攻25% / 脫卸鎧甲物傷+25% / 卸除盾牌全傷+15% / 卸除頭盔魔傷+25%）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs) {
            const nowDb = Date.now();
            if ((mob._debuffs.divest_weapon || 0) > nowDb || (mob._debuffs.full_strip || 0) > nowDb) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.25));
            }
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs) {
            const nowDb = Date.now();
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseD = parseInt(mDmg[1], 10);
              let stripBonusPct = 0;
              if ((mob._debuffs.divest_armor || 0) > nowDb || (mob._debuffs.full_strip || 0) > nowDb) stripBonusPct += 0.25;
              if ((mob._debuffs.divest_shield || 0) > nowDb || (mob._debuffs.full_strip || 0) > nowDb) stripBonusPct += 0.15;
              if ((mob._debuffs.divest_helm || 0) > nowDb || (mob._debuffs.full_strip || 0) > nowDb) stripBonusPct += 0.20;
              if (stripBonusPct > 0) mob.curHp -= Math.floor(baseD * stripBonusPct);
            }
          }
          // === 魅影追蹤者（三轉）實戰機制：自動魅影念咒 / 三角射擊 / 魅影形態 / 面具弱化 / 人孔 / 混沌恐慌 / 透明術 ===
          // SC3-A. 自動魅影念咒（暗詠流）：開啟 Buff 期間普攻最高 30% 機率自動觸發暗詠元素魔法追擊
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.auto_shadow_spell || 0) > Date.now() && c.skills && c.skills.auto_shadow_spell > 0) {
            const assLv = c.skills.auto_shadow_spell || 1;
            const assChance = 10 + assLv * 2; // Lv.1 12% ~ Lv.10 30%
            if (Math.random() * 100 < assChance) {
              const cIntSc = (c.stats && c.stats.INT) || 1;
              const repLv = (c.skills && c.skills.reproduce) || 0;
              const assDmg = Math.max(1, Math.floor(((st.matk || 0) * 1.6 + cIntSc * 10) * (1 + repLv * 0.04)));
              mob.curHp -= assDmg;
              origAddLogCombat(idx, "🔮 《自動魅影念咒》暗詠觸發！自動詠唱元素魔法追加 " + assDmg + " 點無視防禦魔法傷害！", "log-skill");
            }
          }
          // SC3-B. 三角射擊：依 AGI 額外追加（AGI × 4）敏捷連射傷害
          if (msg.includes("施放") && msg.includes("三角射擊") && msg.includes("造成")) {
            const cAgiSc = (c.stats && c.stats.AGI) || 1;
            const triAgiBonus = cAgiSc * 4;
            mob.curHp -= triAgiBonus;
            origAddLogCombat(idx, "🏹 《三角射擊》疾風三連矢！額外追加 " + triAgiBonus + " 點敏捷穿刺傷害！", "log-skill");
          }
          // SC3-C. 魅影形態：開啟期間分身代為承受 25% 傷害
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.shadow_form_adv || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.25));
          }
          // SC3-D. 面具：弱化系列（怪物攻擊力 -20% 且承受所有傷害 +20%）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.masquerade_weakness || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.masquerade_weakness || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }
          // SC3-E. 人孔（定身 3 秒）& 混沌恐慌（致盲 8 秒）
          if (msg.includes("施放") && msg.includes("人孔") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
            origAddLogCombat(idx, "🕳️ 《人孔》暗影黑洞！【" + mob.name + "】掉入黑洞定身無法行動 (3秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("混沌恐慌") && Math.random() < 0.50) {
            mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
            origAddLogCombat(idx, "🌀 《混沌恐慌》混亂魔陣！【" + mob.name + "】陷入混亂致盲狀態 (8秒)！", "log-skill");
          }
          // SC3-F. 透明術開啟期間暴擊傷害額外 +15%
          if (msg.includes("暴擊！") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.invisibility || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.15);
          }
          // === 深淵追跡者（四轉）實戰機制：深淵殺戮者共鳴 / 深淵短劍回魔 / 狂亂射擊 / 來自深淵 / 終結深淵打擊 ===
          // AC4-A. 深淵殺戮者開啟期間，所有深淵系主動技威力額外 +25%
          if (msg.includes("施放") && (msg.includes("深淵短劍") || msg.includes("靈巧刺擊") || msg.includes("深淵方陣") || msg.includes("連鎖反應射擊") || msg.includes("狂亂射擊") || msg.includes("終結深淵打擊")) && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.abyss_slayer || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const slayerAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= slayerAdd;
                if (Array.isArray(mob._packMobs) && (msg.includes("靈巧刺擊") || msg.includes("深淵方陣") || msg.includes("連鎖反應射擊") || msg.includes("終結深淵打擊"))) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= slayerAdd; });
                }
                origAddLogCombat(idx, "🌑 《深淵殺戮者》暗影共鳴！額外追加 " + slayerAdd + " 點深淵爆發傷害！", "log-skill");
              }
            }
          }
          // AC4-B. 深淵短劍：命中時吸取深淵魔力恢復 30~50 點 SP
          if (msg.includes("施放") && msg.includes("深淵短劍") && msg.includes("造成")) {
            const adLv = (c.skills && c.skills.abyss_dagger) || 1;
            const spGain = 25 + adLv * 5;
            c.sp = Math.min(st.maxSp, (c.sp || 0) + spGain);
            origAddLogCombat(idx, "🗡️ 《深淵短劍》吸取深淵魔力！恢復 +" + spGain + " SP！", "log-skill");
          }
          // AC4-C. 狂亂射擊：額外 +25% 暴擊率並追加（AGI×6）敏捷狂暴連射傷害
          if (msg.includes("施放") && msg.includes("狂亂射擊") && msg.includes("造成")) {
            const cAgiAc = (c.stats && c.stats.AGI) || 1;
            let frenzyAdd = cAgiAc * 6;
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg && Math.random() * 100 < (st.crit + 25)) {
              frenzyAdd += Math.floor(parseInt(mDmg[1], 10) * 0.35);
            }
            mob.curHp -= frenzyAdd;
            origAddLogCombat(idx, "🏹 《狂亂射擊》疾風暴擊連箭！額外追加 " + frenzyAdd + " 點狂暴穿刺傷害！", "log-skill");
          }
          // AC4-D. 萬丈深淵(來自深淵)（官方原版 Buff）：開啟期間普攻有 25% 機率消耗深淵球體對全場怪群造成 5 連無屬性範圍魔法傷害
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.from_the_abyss || 0) > Date.now() && c.skills && c.skills.from_the_abyss > 0 && Math.random() < 0.25) {
            const ftaLv = c.skills.from_the_abyss || 1;
            const cIntFta = (c.stats && c.stats.INT) || 1;
            const sphereDmg = Math.max(1, Math.floor(((st.matk || 0) * (1.6 + ftaLv * 0.35) + cIntFta * 15)));
            mob.curHp -= sphereDmg;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= sphereDmg; });
            }
            origAddLogCombat(idx, "👁️ 《萬丈深淵》引爆深淵力量球體！全場五連無屬性魔法轟炸追加 " + sphereDmg + " 點傷害！", "log-skill");
          }

          // AC4-E. 終結深淵打擊：對 MVP 或受《面具/脫卸》削弱的目標額外 +30% 終極毀滅傷害
          if (msg.includes("施放") && msg.includes("終結深淵打擊") && msg.includes("造成")) {
            const hasDebuffAc = mob._debuffs && Object.keys(mob._debuffs).some(function (dk) { return (mob._debuffs[dk] || 0) > Date.now(); });
            if ((mob.name || "").includes("MVP") || hasDebuffAc) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const omAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= omAdd;
                origAddLogCombat(idx, "💥 《終結深淵打擊》處決弱點引爆！對強敵額外追加 " + omAdd + " 點終極暗影傷害！", "log-skill");
              }
            }
          }
          // RG-G. 流氓天國（小隊掩護）：同小隊含 2 名以上流氓系時，非 MVP 怪物 25% 機率發呆錯失攻擊
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.skills && c.skills.gangster_paradise > 0 && !(mob.name || "").includes("MVP")) {
            const ROGUE_JOBS = ["rogue", "stalker", "shadow_chaser", "abyss_chaser"];
            const myPidRg = c.partyId || 0;
            const rogueCount = myPidRg > 0 && typeof state !== "undefined" && Array.isArray(state.chars)
              ? state.chars.filter(function (m) { return m && m.partyId === myPidRg && (m.hp || 0) > 0 && ROGUE_JOBS.includes(m.job); }).length
              : 1;
            if (rogueCount >= 2 && Math.random() < 0.25) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
              return origAddLogCombat(idx, "🕶️ 《流氓天國》黑幫兄弟掩護！【" + mob.name + "】被街頭暗號迷惑發呆錯失了攻擊！", "log-skill");
            }
          }
          // RG-H. 塗鴉：開啟期間怪物注意力混亂（20% 機率攻擊落空）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.graffiti || 0) > Date.now() && Math.random() < 0.20) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
            return origAddLogCombat(idx, "🎨 《塗鴉》地面挑釁塗鴉干擾！【" + mob.name + "】分神揮空了！", "log-skill");
          }
          // RG-I. 清洗 & 陷阱移除(流氓)
          if (msg.includes("施放") && msg.includes("清洗")) {
            const cleanHeal = Math.floor(150 + (c.baseLv || 10) * 3);
            c.hp = Math.min(st.maxHp, c.hp + cleanHeal);
            origAddLogCombat(idx, "🧼 《清洗》溶劑淨化戰場！恢復 +" + cleanHeal + " HP！", "log-heal");
          }
          if (msg.includes("施放") && msg.includes("陷阱移除(流氓)") && msg.includes("造成")) {
            c.sp = Math.min(st.maxSp, (c.sp || 0) + 30);
            origAddLogCombat(idx, "♻️ 《陷阱移除(流氓)》回收陷阱魔力！恢復 +30 SP！", "log-skill");
          }
          // SC3-G. 致命感染 / 人體彩繪 / 卸除配件 / 緊急脫身
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.deadly_infect || 0) > Date.now() && Math.random() * 100 < 35) {
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 12000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.28));
            origAddLogCombat(idx, "☣️ 《致命感染》異常傳染！【" + mob.name + "】陷入中毒狀態 (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("人體彩繪") && msg.includes("造成")) {
            if ((state.zeny || 0) >= 300) state.zeny -= 300;
            if (Math.random() * 100 < 60) {
              mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
              origAddLogCombat(idx, "🎨 《人體彩繪》消耗 300 Zeny 魔力顏料飛濺！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
            }
          }

          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.strip_accessory || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.15);
          }
          if (msg.includes("施放") && msg.includes("緊急脫身") && msg.includes("造成")) {
            if (!c.activeBuffs) c.activeBuffs = {};
            c.activeBuffs.escape_flee = Date.now() + 8000;
            origAddLogCombat(idx, "💨 《緊急脫身》後躍撤離！8秒內迴避 Flee +20！", "log-skill");
          }
          // AC4-F. 深淵之焰 / 卸除影子 / 不幸衝擊
          if (msg.includes("施放") && msg.includes("深淵之焰") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.auto_shadow_spell || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const afAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
              mob.curHp -= afAdd;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= afAdd; });
              }
              origAddLogCombat(idx, "🔥 《深淵之焰》暗詠魔火共鳴！全場額外追加 " + afAdd + " 點深淵業火傷害！", "log-skill");
            }
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.strip_shadow || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          if (msg.includes("施放") && msg.includes("不幸衝擊") && msg.includes("造成")) {
            mob._unluckyUntil = Date.now() + 12000;
            origAddLogCombat(idx, "💀 《不幸衝擊》厄運刻印！【" + mob.name + "】承受物理傷害 +20% (12秒)！", "log-skill");
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._unluckyUntil && mob._unluckyUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }

          // === 商人 ➔ 鐵匠 ➔ 神工匠 ➔ 機械工匠 ➔ 機甲神匠 實戰戰鬥與打寶機制 ===
          // MC1-A. 金錢攻擊：消耗少許 Zeny（等級×30z，有《不公平的欺詐》減半）並強化暴擊一擊
          if (msg.includes("施放") && msg.includes("金錢攻擊") && msg.includes("造成")) {
            const mmLv = (c.skills && c.skills.mammonite) || 1;
            const zCost = Math.floor(mmLv * 30 * ((c.skills && c.skills.unfair_trick) ? 0.5 : 1.0));
            if ((state.zeny || 0) >= zCost) {
              state.zeny -= zCost;
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const zBonus = Math.floor(parseInt(mDmg[1], 10) * 0.15);
                mob.curHp -= zBonus;
                origAddLogCombat(idx, "💰 《金錢攻擊》擲出 " + zCost + " Zeny 砸向要害！額外追加 " + zBonus + " 點重擊傷害！", "log-skill");
              }
            }
          }
          // MC1-B. 手推車攻擊：50% 機率將怪物向後擊退硬直 1.5 秒
          if (msg.includes("施放") && msg.includes("手推車攻擊") && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "🛒 《手推車攻擊》猛烈撞飛【" + mob.name + "】，打斷了牠的攻勢 (1.5秒)！", "log-skill");
          }
          // BS2-A. 大地之擊：最高 70% 機率全場範圍震暈 3 秒
          if (msg.includes("施放") && msg.includes("大地之擊") && msg.includes("造成")) {
            const hfLv = (c.skills && c.skills.hammer_fall) || 1;
            if (Math.random() * 100 < (30 + hfLv * 8)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🔨 《大地之擊》劇烈地震波！【" + mob.name + "】陷入範圍暈眩狀態 (3秒)！", "log-skill");
            }
          }
          // BS2-B. 貪婪與露天商店：擊殺魔物時提升 Zeny 收益（貪婪+15%、露天商店每級+3%）
          if (msg.includes("擊倒") && !mob._mercGoldChecked) {
            mob._mercGoldChecked = true;
            const greedPct = (c.skills && c.skills.greed) ? 0.15 : 0;
            const vendPct = ((c.skills && c.skills.vending) || 0) * 0.03;
            const extraZ = Math.floor((mob.zeny || 20) * (greedPct + vendPct));
            if (extraZ > 0) state.zeny = (state.zeny || 0) + extraZ;
                                
            // 礦石探勘與煉金術/專門配藥/仿生配藥提煉：額外獲得神之金屬或鋁機率
            const setDropBonus = (st && st._setDropPct) ? (st._setDropPct * 10) : 0;
            if (st && st._setZenyPct && st._setZenyPct > 0) {
              const setExtraZ = Math.floor((mob.zeny || 20) * st._setZenyPct);
              if (setExtraZ > 0) state.zeny = (state.zeny || 0) + setExtraZ;
            }
            const elixirDropBonus = ((typeof state !== "undefined" && (state.homunElixirUntil || 0) > Date.now()) ? 3.0 : 0) + setDropBonus;
            const oreBonusRate = elixirDropBonus

              + ((c.skills && c.skills.find_ore) ? 3 : 0)
              + ((c.skills && c.skills.iron_tempering) || 0) * 1.0
              + ((c.skills && c.skills.steel_tempering) || 0) * 1.5
              + ((c.skills && c.skills.refine_ore_mastery) || 0) * 2.0
              + ((c.skills && c.skills.craft_device_m4) || 0) * 2.0
              + ((c.skills && c.skills.alchemy_mastery) || 0) * 1.0
              + ((c.skills && c.skills.special_pharmacy) || 0) * 0.8
              + ((c.skills && c.skills.bionic_pharmacy) || 0) * 1.0;

            if (oreBonusRate > 0 && Math.random() * 100 < oreBonusRate) {
              if (Math.random() < 0.5) {
                state.ori = (state.ori || 0) + 1;
                origAddLogCombat(idx, "⛏️ 【礦脈與煉金探勘】從【" + mob.name + "】身上額外採集到【神之金屬】+1！", "log-sys");
              } else {
                state.elu = (state.elu || 0) + 1;
                origAddLogCombat(idx, "⛏️ 【礦脈與煉金探勘】從【" + mob.name + "】身上額外採集到【鋁】+1！", "log-sys");
              }
            }
            // 屬性石製造＆煉金術＆專門配藥＆仿生配藥：額外稀有卡片尋寶檢定
            const stoneRate = elixirDropBonus
              + ((c.skills && c.skills.enchanted_stone) || 0) * 0.5
              + ((c.skills && c.skills.alchemy_mastery) || 0) * 1.0
              + ((c.skills && c.skills.special_pharmacy) || 0) * 0.8
              + ((c.skills && c.skills.bionic_pharmacy) || 0) * 1.0;

            if (stoneRate > 0 && mob.drop && mob.drop.includes("卡片") && Math.random() * 100 < stoneRate && Array.isArray(state.invCards)) {
              state.invCards.push("card_" + mob.drop);
              origAddLogCombat(idx, "🔮 【元素魔石＆煉金共鳴】額外發掘出稀有【" + mob.drop + "】！", "log-drop");
            }
          }
          // WS2-A. 手推車終結技：消耗少量 Zeny 並依《改裝手推車》等級額外追加（等級×55）無視防禦衝擊傷害＋50% 暈眩 2 秒
          if (msg.includes("施放") && msg.includes("手推車終結技") && msg.includes("造成")) {
            const pcLv = (c.skills && c.skills.pushcart) || 1;
            const ctBonus = pcLv * 55;
            if ((state.zeny || 0) >= 150) state.zeny -= 150;
            mob.curHp -= ctBonus;
            origAddLogCombat(idx, "🛒 《手推車終結技》滿載重擊！額外追加 " + ctBonus + " 點無視防禦衝擊傷害！", "log-skill");
            if (Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "💫 《手推車終結技》猛烈震盪！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
            }
          }
          // WS2-B. 野蠻凶砍：開啟期間物理攻擊有 35% 機率破壞敵方護甲（承受物理傷害 +20% 持續 12 秒）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.meltdown || 0) > Date.now() && Math.random() < 0.35) {
            if (!mob._meltdownUntil || mob._meltdownUntil <= Date.now()) {
              origAddLogCombat(idx, "💥 《野蠻凶砍》粉碎護甲！【" + mob.name + "】防禦崩壞，承受物理傷害 +20% (12秒)！", "log-skill");
            }
            mob._meltdownUntil = Date.now() + 12000;
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._meltdownUntil && mob._meltdownUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }
          // MC3-A. 戰斧颶風：依 VIT 額外追加（VIT×4）全場風壓傷害
          if (msg.includes("施放") && msg.includes("戰斧颶風") && msg.includes("造成")) {
            const cVitMc = (c.stats && c.stats.VIT) || 1;
            const atVitBonus = cVitMc * 4;
            mob.curHp -= atVitBonus;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= atVitBonus; });
            }
            origAddLogCombat(idx, "🌪️ 《戰斧颶風》狂暴氣流！全場額外追加 " + atVitBonus + " 點體魄風壓傷害！", "log-skill");
          }
          // MC3-B. 迴旋斧擊退 1.5 秒；揮斧重擊 40% 暈眩 2 秒且普攻 25% 自動追擊迴旋斧
          if (msg.includes("施放") && msg.includes("迴旋斧") && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "🪓 《迴旋斧》迴力重擊將【" + mob.name + "】向後擊退 (1.5秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("揮斧重擊") && msg.includes("造成") && Math.random() < 0.40) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
            origAddLogCombat(idx, "💫 《揮斧重擊》巨斧震擊！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
          }
          if (msg.includes("攻擊【") && msg.includes("造成") && c.skills && c.skills.power_swing > 0 && c.skills.axe_boomerang > 0 && Math.random() < 0.25) {
            const abAutoDmg = Math.max(1, Math.floor(st.atk * 1.8));
            mob.curHp -= abAutoDmg;
            origAddLogCombat(idx, "🪓 《揮斧連擊》順勢擲出《迴旋斧》追加 " + abAutoDmg + " 點物理傷害！", "log-skill");
          }
          // MC3-C. 衝擊椎（破甲增傷 20% 12秒）/ 火焰噴射器與烈火戰車（灼燒 10秒）/ 液體冷卻彈（60% 凍結 3秒）/ 緊急冷卻（回 80 SP）
          if (msg.includes("施放") && msg.includes("衝擊椎") && msg.includes("造成")) {
            mob._meltdownUntil = Math.max(mob._meltdownUntil || 0, Date.now() + 12000);
            origAddLogCombat(idx, "🔩 《衝擊椎》螺旋貫穿護甲！【" + mob.name + "】承受物理傷害 +20% (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("加農砲") && !msg.includes("手推車") && !msg.includes("暴風") && msg.includes("造成")) {
            const acLv = (c.skills && c.skills.arms_cannon) || 1;
            const zCost = acLv * 120;
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
          }
          if (msg.includes("施放") && (msg.includes("火焰噴射器") || msg.includes("烈火戰車(機甲)") || msg.includes("岩漿噴發")) && msg.includes("造成")) {
            if (msg.includes("火焰噴射器")) {
              const flLvM = (c.skills && c.skills.flame_launcher_mado) || 1;
              const zCost = flLvM * 80;
              if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            }
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 10000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.30));
            origAddLogCombat(idx, "🔥 《高溫烈焰》灼燒蔓延！【" + mob.name + "】陷入持續灼燒扣血狀態 (10秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("液體冷卻彈") && msg.includes("造成")) {
            const csLvM = (c.skills && c.skills.cold_slower) || 1;
            const zCost = csLvM * 80;
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            if (Math.random() < 0.60) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "❄️ 《液體冷卻彈》消耗 " + zCost + " Zeny 極寒急凍！【" + mob.name + "】陷入凍結狀態 (3秒)！", "log-skill");
            }
          }

          if (msg.includes("施放") && msg.includes("緊急冷卻")) {
            c.sp = Math.min(st.maxSp, (c.sp || 0) + 80);
            origAddLogCombat(idx, "🧊 《緊急冷卻》機甲爐心降溫！瞬間恢復 +80 SP！", "log-heal");
          }
          // MC3-D. FAW 砲台與四轉 ABR 戰鬥機器人協同齊射（開啟期間每次攻擊自動發射光束/砲火追擊）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs) {
            const nowR = Date.now();
            let botCount = 0;
            if ((c.activeBuffs.faw_turret || 0) > nowR) botCount++;
            if ((c.activeBuffs.abr_battle_warrior || 0) > nowR) botCount++;
            if ((c.activeBuffs.abr_dual_cannon || 0) > nowR) botCount++;
            if ((c.activeBuffs.abr_infinity || 0) > nowR) botCount++;
            if (botCount > 0 && Math.random() < 0.45) {
              const botDmg = Math.max(1, Math.floor(st.atk * (0.28 * botCount)));
              mob.curHp -= botDmg;
              origAddLogCombat(idx, "🤖 【機甲砲台＆ABR機器人齊射】(" + botCount + "座協戰) 追加轟出 " + botDmg + " 點無視防禦火力傷害！", "log-skill");
            }
          }
// MS4-A. 戰斧踏滅（累積踏滅蓄力）➔ 強力粉碎（消耗蓄力追加 +30% 無視防禦爆發）
if (msg.includes("施放") && msg.includes("戰斧踏滅") && msg.includes("造成")) {
c._axeStompReady = true;
origAddLogCombat(idx, "⚡ 《戰斧踏滅》大地共鳴蓄力完成！下一發《強力粉碎》威力 +30%！", "log-sys");
}
if (msg.includes("施放") && msg.includes("強力粉碎") && msg.includes("造成") && c._axeStompReady) {
c._axeStompReady = false;
const mDmg = msg.match(/造成 (\d+)/);
if (mDmg) {
const smashAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
mob.curHp -= smashAdd;
origAddLogCombat(idx, "💥 《強力粉碎》引爆踏滅蓄力！額外追加 " + smashAdd + " 點無視防禦毀滅傷害！", "log-skill");
}
}
// MS4-B. 衝擊撼動（50% 暈眩 2 秒）/ 衛鋒斬擊（+25% 暴擊追傷）/ 爆發推進（+25% 無視防禦貫穿）/ 三重雷射（必暴追傷 35%）
if (msg.includes("施放") && msg.includes("衝擊撼動") && msg.includes("造成") && Math.random() < 0.50) {
mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
origAddLogCombat(idx, "🌍 《衝擊撼動》超重型地震！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
}
if (msg.includes("施放") && msg.includes("衛鋒斬擊") && msg.includes("造成")) {
const mDmg = msg.match(/造成 (\d+)/);
if (mDmg && Math.random() * 100 < (st.crit + 25)) {
const edgeCrit = Math.floor(parseInt(mDmg[1], 10) * 0.35);
mob.curHp -= edgeCrit;
origAddLogCombat(idx, "⚔️ 《衛鋒斬擊》高速突進暴擊！額外追加 " + edgeCrit + " 點暴擊傷害！", "log-skill");
}
}
if (msg.includes("施放") && msg.includes("爆發推進") && msg.includes("造成")) {
const mDmg = msg.match(/造成 (\d+)/);
if (mDmg) {
const bkTrue = Math.floor(parseInt(mDmg[1], 10) * 0.25);
mob.curHp -= bkTrue;
origAddLogCombat(idx, "🚀 《爆發推進》超載火箭重拳！額外追加 " + bkTrue + " 點無視防禦貫穿傷害！", "log-skill");
}
}
if (msg.includes("施放") && msg.includes("三重雷射") && msg.includes("造成")) {
const mDmg = msg.match(/造成 (\d+)/);
if (mDmg) {
const laserAdd = Math.floor(parseInt(mDmg[1], 10) * 0.35);
mob.curHp -= laserAdd;
origAddLogCombat(idx, "🔦 《三重雷射》高能電漿齊射必暴！額外追加 " + laserAdd + " 點毀滅傷害！", "log-skill");
}
}
          // === 鍊金術師 ➔ 創造者 實戰戰鬥機制（支援《濃縮火煙強酸瓶組》優先扣瓶免扣 Zeny 且威力 +20%） ===
          let usedConcBombSet = false;
          if (msg.includes("施放") && msg.includes("造成") && (state.acidBombSet || 0) > 0 && (msg.includes("火煙瓶投擲") || msg.includes("強酸攻擊") || msg.includes("強酸火煙瓶投擲") || msg.includes("手推車加農砲") || msg.includes("地獄植物"))) {
            usedConcBombSet = true;
            state.acidBombSet -= 1;
            const mDmgSet = msg.match(/造成 (\d+)/);
            if (mDmgSet) {
              const setAdd = Math.floor(parseInt(mDmgSet[1], 10) * 0.20);
              mob.curHp -= setAdd;
              if (Array.isArray(mob._packMobs) && !msg.includes("地獄植物")) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= setAdd; });
              }
            }
          }
          // AL2-A. 火煙瓶投擲（非強酸火煙瓶）：優先扣瓶組，否則消耗 Zeny（等級×120z，藥水合成減半）＋ 範圍火海 10 秒灼燒
          if (msg.includes("施放") && msg.includes("火煙瓶投擲") && !msg.includes("強酸") && !msg.includes("(三轉)") && msg.includes("造成")) {
            const bdLv = (c.skills && c.skills.bomb_demonstration) || 1;
            const zCost = usedConcBombSet ? 0 : Math.floor(bdLv * 120 * ((c.skills && c.skills.potion_synthesis) ? 0.5 : 1.0));
            if (zCost > 0 && (state.zeny || 0) >= zCost) state.zeny -= zCost;
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 10000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.32 + bdLv * 25));
            const costTagA = usedConcBombSet ? ("消耗濃縮瓶組(剩" + state.acidBombSet + "組, 威力+20%)") : ("消耗 " + zCost + " Zeny");
            origAddLogCombat(idx, "🔥 《火煙瓶投擲》" + costTagA + " 引爆全場烈焰火海！【" + mob.name + "】陷入持續灼燒狀態 (10秒)！", "log-skill");
          }
          // AL2-B. 強酸攻擊：優先扣瓶組，否則消耗 Zeny（等級×80z，藥水合成減半）＋ 範圍酸雨 ＋ 50% 出血 12 秒
          if (msg.includes("施放") && msg.includes("強酸攻擊") && msg.includes("造成")) {
            const atLv = (c.skills && c.skills.acid_terror) || 1;
            const zCost = usedConcBombSet ? 0 : Math.floor(atLv * 80 * ((c.skills && c.skills.potion_synthesis) ? 0.5 : 1.0));
            if (zCost > 0 && (state.zeny || 0) >= zCost) state.zeny -= zCost;
            if (Math.random() < 0.50) {
              mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
              mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.30 + atLv * 20));
              const costTagB = usedConcBombSet ? ("消耗濃縮瓶組(剩" + state.acidBombSet + "組, 威力+20%)") : ("消耗 " + zCost + " Zeny");
              origAddLogCombat(idx, "🧪 《強酸攻擊》" + costTagB + " 腐蝕全場！【" + mob.name + "】護甲溶解並陷入出血狀態 (12秒)！", "log-skill");
            }
          }
          // CR2-A. 創造者《強酸火煙瓶投擲》（非三轉）：優先扣瓶組，否則消耗 Zeny（等級×180z，藥水合成減半）＋ 依 INT/DEX 追加無視防禦必中化學核爆 ＋ 50% 灼燒出血 12 秒
          if (msg.includes("施放") && msg.includes("強酸火煙瓶投擲") && !msg.includes("(三轉)") && msg.includes("造成")) {
            const adLv = (c.skills && c.skills.acid_demonstration) || 1;
            const zCost = usedConcBombSet ? 0 : Math.floor(adLv * 180 * ((c.skills && c.skills.potion_synthesis) ? 0.5 : 1.0));
            if (zCost > 0 && (state.zeny || 0) >= zCost) state.zeny -= zCost;
            const cIntAd = (c.stats && c.stats.INT) || 1;
            const cDexAd = (c.stats && c.stats.DEX) || 1;
            const adTrueDmg = Math.floor((cIntAd * 8 + cDexAd * 4) * (0.5 + adLv * 0.1) * (usedConcBombSet ? 1.2 : 1.0));
            mob.curHp -= adTrueDmg;
            const costTagC = usedConcBombSet ? ("消耗濃縮瓶組(剩" + state.acidBombSet + "組, 威力+20%)") : ("消耗 " + zCost + " Zeny");
            origAddLogCombat(idx, "💥 《強酸火煙瓶投擲》" + costTagC + " 引爆雙瓶化學反應！額外追加 " + adTrueDmg + " 點無視防禦必中爆炸傷害！", "log-skill");
            if (Math.random() < 0.50) {
              mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
              mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.atk + st.matk) * 0.25));
              origAddLogCombat(idx, "🔥 《強酸火煙瓶投擲》強酸烈焰侵蝕！【" + mob.name + "】陷入灼燒出血狀態 (12秒)！", "log-skill");
            }
          }

          // AL2-C. 氣泡蟲召喚：範圍爆破＋50% 機率擊退硬直 1.5 秒
          if (msg.includes("施放") && msg.includes("氣泡蟲召喚") && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "🫧 《氣泡蟲召喚》水球自爆衝擊將【" + mob.name + "】向後擊退 (1.5秒)！", "log-skill");
          }
          // AL2-D. 生命體召喚 & 生物調撥（吃《植物栽培》增幅）：開啟期間每回合自動協同攻擊追擊
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs) {
            const nowAl = Date.now();
            if ((c.activeBuffs.call_homunculus || 0) > nowAl && Math.random() < 0.45) {
              const evoLv = (c.skills && c.skills.homun_evolution) || 0;
              const bioLv = (c.skills && c.skills.bio_cannibalize) || 0;
              const rem4Lv = (c.skills && c.skills.homun_remodel_4) || 0;
              const homunDmg = Math.max(1, Math.floor((st.atk * 0.35 + st.matk * 0.35) * (1 + evoLv * 0.15 + bioLv * 0.08 + rem4Lv * 0.20)));
              mob.curHp -= homunDmg;
              origAddLogCombat(idx, "🧬 【生命體協戰】生命體發動奧義連擊，追加造成 " + homunDmg + " 點無視防禦傷害！", "log-skill");
            }
            // BO4-Plant. 四大魔界植物軍團協同齊射（開啟期間每回合自動追擊無視防禦傷害）
            let bioPlantCnt = 0;
            if ((c.activeBuffs.wooden_warrior || 0) > nowAl) bioPlantCnt++;
            if ((c.activeBuffs.wooden_fairy || 0) > nowAl) bioPlantCnt++;
            if ((c.activeBuffs.creeper || 0) > nowAl) bioPlantCnt++;
            if ((c.activeBuffs.hell_tree_summon || 0) > nowAl) bioPlantCnt++;
            if (bioPlantCnt > 0 && Math.random() < 0.45) {
              const plantMult4 = 1 + ((c.skills && c.skills.plant_cultivation) || 0) * 0.10;
              const bioPetDmg = Math.max(1, Math.floor(((st.atk + st.matk) * 0.16 * bioPlantCnt) * plantMult4));
              mob.curHp -= bioPetDmg;
              origAddLogCombat(idx, "🌳 【魔界植物軍團齊射】(" + bioPlantCnt + "體協戰) 追加轟出 " + bioPetDmg + " 點無視防禦自然傷害！", "log-skill");
            }

            if ((c.activeBuffs.summon_flora || 0) > nowAl && Math.random() < 0.35) {
              const flLv = (c.skills && c.skills.summon_flora) || 1;
              const plantMult = 1 + ((c.skills && c.skills.plant_cultivation) || 0) * 0.10;
              const floraDmg = Math.max(1, Math.floor(st.matk * (0.25 + flLv * 0.06) * plantMult));
              mob.curHp -= floraDmg;
              origAddLogCombat(idx, "🌺 【生物調撥】召喚魔花噴吐毒刺，追加造成 " + floraDmg + " 點魔法傷害！", "log-skill");
            }
          }
                   // CR2-B. 植物栽培：強化所有植物系主動技能（《地獄植物》《瘋狂野草》《混亂的荊棘》）威力 +10%/級
          if (msg.includes("施放") && (msg.includes("地獄植物") || msg.includes("瘋狂野草") || msg.includes("混亂的荊棘")) && msg.includes("造成") && c.skills && c.skills.plant_cultivation > 0) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const pcBonus = Math.floor(parseInt(mDmg[1], 10) * (c.skills.plant_cultivation * 0.10));
              mob.curHp -= pcBonus;
              if ((msg.includes("瘋狂野草") || msg.includes("混亂的荊棘")) && Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= pcBonus; });
              }
              origAddLogCombat(idx, "🌿 《植物栽培》魔界植物狂化增幅！額外追加 " + pcBonus + " 點蔓藤穿刺傷害！", "log-skill");
            }
          }

          // === 基因學者（三轉）實戰戰鬥機制（全消耗品改扣 Zeny，支援《藥水合成》半價減免） ===
          const synMultGn = (c.skills && c.skills.potion_synthesis) ? 0.5 : 1.0;
          // GN3-A. 手推車加農砲：消耗 Zeny（等級×150z）＋ 依《手推車改良》等級額外追加（等級×85）全場無視防禦砲擊傷
          if (msg.includes("施放") && msg.includes("手推車加農砲") && msg.includes("造成")) {
            const ccLv = (c.skills && c.skills.cart_cannon) || 1;
            const zCost = Math.floor(ccLv * 150 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            const crLv = (c.skills && c.skills.cart_remodeling) || 0;
            const cannonBonus = crLv * 85;
            if (cannonBonus > 0) {
              mob.curHp -= cannonBonus;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= cannonBonus; });
              }
            }
            origAddLogCombat(idx, "💣 《手推車加農砲》消耗 " + zCost + " Zeny 轟炸全場！" + (cannonBonus > 0 ? ("（手推車改良追加 +" + cannonBonus + " 無視防禦傷害）") : ""), "log-skill");
          }
          // GN3-B. 手推車龍捲風：50% 機率將怪物向後擊退硬直 1.5 秒
          if (msg.includes("施放") && msg.includes("手推車龍捲風") && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "🌪️ 《手推車龍捲風》高速旋風將【" + mob.name + "】向後擊退 (1.5秒)！", "log-skill");
          }
          // GN3-C. 瘋狂野草：消耗 Zeny（等級×150z）＋ 50% 機率使敵人陷入暈眩 2 秒
          if (msg.includes("施放") && msg.includes("瘋狂野草") && msg.includes("造成")) {
            const cwLv = (c.skills && c.skills.crazy_weed) || 1;
            const zCost = Math.floor(cwLv * 150 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            if (Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "🌿 《瘋狂野草》消耗 " + zCost + " Zeny 召喚巨型食人花猛砸！【" + mob.name + "】陷入暈眩 (2秒)！", "log-skill");
            }
          }
          // GN3-D. 地獄植物：消耗 Zeny（等級×200z）＋ 50% 機率使敵人陷入出血 12 秒
          if (msg.includes("施放") && msg.includes("地獄植物") && msg.includes("造成")) {
            const hpLv = (c.skills && c.skills.hell_plant) || 1;
            const zCost = Math.floor(hpLv * 200 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            if (Math.random() < 0.50) {
              mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
              mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.35));
              origAddLogCombat(idx, "🪴 《地獄植物》消耗 " + zCost + " Zeny 撕咬動脈！【" + mob.name + "】陷入出血狀態 (12秒)！", "log-skill");
            }
          }
          // GN3-E. 荊棘陷阱：消耗 Zeny（等級×120z）＋ 70% 機率定身 3 秒 ＋ 出血 10 秒
          if (msg.includes("施放") && msg.includes("荊棘陷阱") && msg.includes("造成")) {
            const ttLv = (c.skills && c.skills.thorn_trap) || 1;
            const zCost = Math.floor(ttLv * 120 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 10000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.28));
            if (Math.random() < 0.70) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🌵 《荊棘陷阱》消耗 " + zCost + " Zeny 設下毒刺藤蔓！【" + mob.name + "】陷入定身 (3秒) 並持續出血！", "log-skill");
            }
          }
          // GN3-F. 荊棘之壁：開啟 Buff 期間受近戰攻擊自動反刺 120% ATK 傷害
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.wall_of_thorns || 0) > Date.now()) {
            const thornDmg = Math.max(1, Math.floor(st.atk * 1.2));
            mob.curHp -= thornDmg;
            origAddLogCombat(idx, "🌵 《荊棘之壁》尖刺護盾反刺【" + mob.name + "】造成 " + thornDmg + " 點物理傷害！", "log-skill");
          }
          // GN3-G. 吸血植物：消耗 Zeny（等級×180z）＋ 命中吸取生命恢復自身 15% MaxHP
          if (msg.includes("施放") && msg.includes("吸血植物") && msg.includes("造成")) {
            const bsLv = (c.skills && c.skills.blood_sucker) || 1;
            const zCost = Math.floor(bsLv * 180 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            const drainHeal = Math.max(60, Math.floor((st.maxHp || 100) * 0.15));
            c.hp = Math.min(st.maxHp, c.hp + drainHeal);
            origAddLogCombat(idx, "🩸 《吸血植物》消耗 " + zCost + " Zeny 寄生吸取生命！恢復自身 +" + drainHeal + " HP！", "log-heal");
          }
          // GN3-H. 曼陀羅魔花的尖叫（Debuff）：削弱怪物攻防（降攻 20% ＋ 承受所有傷害 +15%）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.howling_of_mandragora || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.howling_of_mandragora || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.15);
          }
          // GN3-I. 爆炸孢子（消耗 等級×180z ＋ 重度中毒 15秒）/ 惡魔火焰（消耗 等級×180z ＋ 火焰擴散增傷 ＋ 灼燒 10秒）/ 道具投擲（消耗 500z）
          if (msg.includes("施放") && msg.includes("爆炸孢子") && msg.includes("造成")) {
            const seLv = (c.skills && c.skills.spore_explosion) || 1;
            const zCost = Math.floor(seLv * 180 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 15000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(st.atk * 0.35 + seLv * 30));
            origAddLogCombat(idx, "🍄 《爆炸孢子》消耗 " + zCost + " Zeny 引爆劇毒孢子！【" + mob.name + "】陷入重度中毒狀態 (15秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("惡魔火焰") && msg.includes("造成")) {
            const dfLv = (c.skills && c.skills.demonic_fire) || 1;
            const zCost = Math.floor(dfLv * 180 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            const feMult = ((c.skills && c.skills.fire_expansion_boost) || 0) * 0.08;
            if (feMult > 0) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const feBonus = Math.floor(parseInt(mDmg[1], 10) * feMult);
                mob.curHp -= feBonus;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= feBonus; });
                }
              }
            }
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 10000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.matk * 0.35 + dfLv * 30) * (1 + feMult)));
            origAddLogCombat(idx, "🔥 《惡魔火焰》消耗 " + zCost + " Zeny 鋪設烈焰火海！【" + mob.name + "】陷入持續灼燒狀態 (10秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("道具投擲") && msg.includes("造成")) {
            const zCost = Math.floor(500 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            origAddLogCombat(idx, "🍎 《道具投擲》消耗 " + zCost + " Zeny 投出高爆果實炸彈重創【" + mob.name + "】！", "log-skill");
          }
          // === 生命締造者（四轉）實戰戰鬥機制 ===
          // BO4-A. 混亂荊棘：消耗 Zeny（等級×200z）＋ 50% 機率定身 3 秒 ＋ 持續出血 12 秒
          if (msg.includes("施放") && msg.includes("混亂荊棘") && msg.includes("造成")) {
            const mtLv = (c.skills && c.skills.mayhemic_thorns) || 1;
            const zCost = Math.floor(mtLv * 200 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.35));
            if (Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
              origAddLogCombat(idx, "🌿 《混亂荊棘》消耗 " + zCost + " Zeny 召喚狂暴荊棘！【" + mob.name + "】陷入定身 (3秒) 並持續出血！", "log-skill");
            }
          }
          // BO4-B. 爆裂火藥(爆炸炸藥)：消耗 Zeny（等級×220z）＋《研究報告》狀態下 +35% 爆破 ＋ 火焰擴散增傷 ＋ 烈焰灼燒 12 秒
          if (msg.includes("施放") && msg.includes("爆裂火藥") && msg.includes("造成")) {
            const epLv = (c.skills && c.skills.explosive_powder) || 1;
            const zCost = Math.floor(epLv * 220 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            const hasReport4 = c.activeBuffs && (c.activeBuffs.research_report || 0) > Date.now();
            const feMult4 = ((c.skills && c.skills.fire_expansion_boost) || 0) * 0.08 + (hasReport4 ? 0.35 : 0);
            if (feMult4 > 0) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const feAdd4 = Math.floor(parseInt(mDmg[1], 10) * feMult4);
                mob.curHp -= feAdd4;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= feAdd4; });
                }
              }
            }
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(st.atk * 0.38));
            origAddLogCombat(idx, "💥 《爆裂火藥》消耗 " + zCost + " Zeny " + (hasReport4 ? "引爆研究報告強化五連炸藥！" : "引爆高能煉金炸藥！") + "【" + mob.name + "】陷入烈焰灼燒狀態 (12秒)！", "log-skill");
          }

          // BO4-C. 粉塵大爆炸：消耗 Zeny（等級×250z）＋ 若目標正處於灼燒狀態則額外引爆 +30% 粉塵二次爆炸全場傷害
          if (msg.includes("施放") && msg.includes("粉塵大爆炸") && msg.includes("造成")) {
            const deLv = (c.skills && c.skills.dust_explosion) || 1;
            const zCost = Math.floor(deLv * 250 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            if (mob._bleedUntil && mob._bleedUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const dustAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= dustAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= dustAdd; });
                }
                origAddLogCombat(idx, "🔥 《粉塵大爆炸》引燃火焰造成粉塵二次氣爆！全場額外追加 " + dustAdd + " 點毀滅傷害！", "log-skill");
              }
            }
          }
          // BO4-D. 神秘粉末（消耗 等級×180z ＋ 60% 混亂致盲 8 秒）/ 強酸禁地（消耗 等級×250z ＋ 溶解護甲易傷 20% 15秒）
          if (msg.includes("施放") && msg.includes("神秘粉末") && msg.includes("造成")) {
            const mpLv = (c.skills && c.skills.mystery_powder) || 1;
            const zCost = Math.floor(mpLv * 180 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            if (Math.random() < 0.60) {
              mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
              origAddLogCombat(idx, "✨ 《神秘粉末》消耗 " + zCost + " Zeny 散播迷幻粉塵！【" + mob.name + "】陷入混亂致盲狀態 (8秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("強酸禁地(地/火/風/水)") && msg.includes("造成")) {
            const azLv = (c.skills && c.skills.acidified_zone) || 1;
            const zCost = Math.floor(azLv * 250 * synMultGn);
            if ((state.zeny || 0) >= zCost) state.zeny -= zCost;
            mob._acidZoneUntil = Date.now() + 15000;
            origAddLogCombat(idx, "🧪 《強酸禁地》消耗 " + zCost + " Zeny 展開四屬性強酸領域！【" + mob.name + "】護甲溶解，承受所有傷害 +20% (15秒)！", "log-skill");
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._acidZoneUntil && mob._acidZoneUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }

                    // 0. 角色被怪群圍毆陷入硬直（僵直）期間，無法攻擊或施放技能（需等硬直結束或隊友清怪解圍）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c._mobLockStunUntil && c._mobLockStunUntil > Date.now()) {
            const aliveCntNow = 1 + (Array.isArray(mob._packMobs) ? mob._packMobs.filter(function (pm) { return pm.curHp > 0; }).length : 0);
            if (aliveCntNow >= 5) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp += parseInt(mDmg[1], 10);
              return origAddLogCombat(idx, "😫 【" + c.name + "】正被 " + aliveCntNow + " 隻魔物圍毆陷入硬直，動彈不得（需《霸體》或等待隊友清怪解圍）！", "log-dmg");
            } else {
              c._mobLockStunUntil = 0;
            }
          }
          // 1. 怪物處於暈眩或黑暗致盲狀態時，攔截怪物反擊並自動補回損失的 HP

          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成")) {
            if (c.skills && c.skills.skin_tempering > 0) {
              const mHitSt = msg.match(/(\d+)/);
              if (mHitSt) {
                const rawStHit = parseInt(mHitSt[1], 10);
                const isFireMob = /火|炎|烈焰|熔岩|九尾|火蜥蜴|伊夫利特|卡浩|爆鑽|鬼火/.test(mob.name || "");
                const stResist = c.skills.skin_tempering * (isFireMob ? 0.04 : 0.01);
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawStHit * stResist));
              }
            }


            if (mob._stunUntil && mob._stunUntil > Date.now()) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
              return origAddLogCombat(idx, "💫 【" + mob.name + "】處於暈眩狀態，無法行動！", "log-sys");
            }
            if (mob._blindUntil && mob._blindUntil > Date.now() && Math.random() < 0.40) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
              return origAddLogCombat(idx, "🌑 【" + mob.name + "】陷入黑暗致盲狀態，攻擊揮空了 (Miss)！", "log-sys");
            }
            if (mob._cursedUntil && mob._cursedUntil > Date.now()) {
              const mHitCurse = msg.match(/(\d+)/);
              if (mHitCurse) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHitCurse[1], 10) * 0.25));
            }
            if (mob._debuffs && (mob._debuffs.provoke || 0) > Date.now() && !(mob.name || "").includes("MVP")) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.max(1, c.hp - Math.floor(parseInt(mHit[1], 10) * 0.15));
            }
            if (c.activeBuffs && (c.activeBuffs.endure || 0) > Date.now()) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.15));
            }
          }
          // 2. 挑釁狀態下怪物承受額外物理傷害 +25%
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.provoke || 0) > Date.now() && !(mob.name || "").includes("MVP")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          // 3. 施放「狂擊」時依「攻擊弱點」機率觸發怪物暈眩 5 秒
          if (msg.includes("施放") && msg.includes("狂擊") && c.skills && c.skills.fatal_blow > 0) {
            const bLv = c.skills.bash || 1;
            if (bLv >= 5) {
              const stunChance = Math.min(30, (bLv - 4) * 5);
              if (Math.random() * 100 < stunChance) {
                mob._stunUntil = Date.now() + 5000;
                origAddLogCombat(idx, "💫 《攻擊弱點》發動！【" + mob.name + "】陷入暈眩狀態 (5秒)！", "log-skill");
              }
            }
          }
          // 4. 施放「怒爆」後賦予 15 秒火屬性武器增幅（最終 ATK +15%）
          if (msg.includes("施放") && msg.includes("怒爆")) {
            if (!c.activeBuffs) c.activeBuffs = {};
            c.activeBuffs.magnum_break_fire = Date.now() + 15000;
            origAddLogCombat(idx, "🔥 《怒爆》烈焰餘威！武器附加火屬性增幅 15 秒（最終 ATK +15%）！", "log-sys");
          }
          // 5. 施放「反擊」必定暴擊追加 60% 無視防禦傷害
          if (msg.includes("施放") && msg.includes("反擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const exCrit = Math.floor(parseInt(mDmg[1], 10) * 0.6);
              mob.curHp -= exCrit;
              origAddLogCombat(idx, "⚔️ 《反擊》精準格擋必暴！追加 " + exCrit + " 點無視防禦傷害！", "log-skill");
            }
          }
          // 6. 施放「衝鋒」50% 機率使敵人陷入暈眩 3 秒
          if (msg.includes("施放") && msg.includes("衝鋒") && Math.random() * 100 < 50) {
            mob._stunUntil = Date.now() + 3000;
            origAddLogCombat(idx, "💫 《衝鋒》猛烈撞擊！【" + mob.name + "】陷入暈眩狀態 (3秒)！", "log-skill");
          }
          // 7. 靈氣劍開啟期間，每次物理攻擊/技能追加 (等級×20) 無視防禦固定真實傷害
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.aura_blade || 0) > Date.now() && c.skills && c.skills.aura_blade > 0) {
            const trueDmg = c.skills.aura_blade * 20;
            mob.curHp -= trueDmg;
            origAddLogCombat(idx, "✨ 《靈氣劍》追加 " + trueDmg + " 點無視防禦真實傷害！", "log-skill");
          }
          // 8. 螺旋擊刺使目標定身 1 秒
          if (msg.includes("施放") && msg.includes("螺旋擊刺") && msg.includes("造成")) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1200);
            origAddLogCombat(idx, "🌀 《螺旋擊刺》貫穿！【" + mob.name + "】陷入螺旋定身 (1秒)！", "log-skill");
          }
          // 9. 傷害增壓最高 70% 機率使敵人陷入出血狀態 15 秒
          if (msg.includes("施放") && msg.includes("傷害增壓") && msg.includes("造成")) {
            const hcLv = (c.skills && c.skills.head_crush) || 1;
            if (Math.random() * 100 < (20 + hcLv * 10)) {
              mob._bleedUntil = Date.now() + 15000;
              mob._bleedDmg = Math.max(30, Math.floor(st.atk * 0.25));
              origAddLogCombat(idx, "🩸 《傷害增壓》撕裂傷口！【" + mob.name + "】陷入出血狀態 (15秒)！", "log-skill");
            }
          }
          // 10. 巧打最高 55% 機率觸發關節破壞（破甲/破武/暈眩）
          if (msg.includes("施放") && msg.includes("巧打") && msg.includes("造成")) {
            const jbLv = (c.skills && c.skills.joint_beat) || 1;
            if (Math.random() * 100 < (5 + jbLv * 5)) {
              const rJb = Math.random();
              if (rJb < 0.34) {
                if (!mob._debuffs) mob._debuffs = {};
                mob._debuffs.provoke = Date.now() + 15000;
                origAddLogCombat(idx, "🦴 《巧打-破甲》擊碎關節！【" + mob.name + "】防禦大幅下降 (15秒)！", "log-skill");
              } else if (rJb < 0.68) {
                mob._weaponBrokenUntil = Date.now() + 15000;
                origAddLogCombat(idx, "⚔️ 《巧打-破武》震傷武器！【" + mob.name + "】攻擊力下降 25% (15秒)！", "log-skill");
              } else {
                mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
                origAddLogCombat(idx, "💫 《巧打-腦震盪》！【" + mob.name + "】陷入暈眩 (2秒)！", "log-skill");
              }
            }
          }
          // 11. 狂怒之槍開啟瞬間回滿 3 倍 MaxHP，並禁止喝水回復
          if (msg.includes("施放") && msg.includes("狂怒之槍")) {
            const bSt = getStats(c);
            c.hp = bSt.maxHp;
            origAddLogCombat(idx, "🔥 《狂怒之槍》徹底狂化！HP 瞬間回滿（MaxHP×3、ATK翻倍、雙防歸零，期間無法喝水與放技能）！", "log-skill");
          }
          if (c.activeBuffs && (c.activeBuffs.berserk || 0) > Date.now() && (msg.includes("飲用") || msg.includes("恢復"))) {
            const mHeal = msg.match(/(\d+)/);
            if (mHeal) c.hp = Math.max(1, c.hp - parseInt(mHeal[1], 10));
            return origAddLogCombat(idx, "🚫 《狂怒之槍》狀態下無法接受治療或飲用藥水！", "log-dmg");
          }
          // 12. 魔力劍開啟期間，每次普攻額外追加 (等級×35 + MATK×0.3) 魔法追擊傷害
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.enchant_blade || 0) > Date.now() && c.skills && c.skills.enchant_blade > 0) {
            const ebDmg = Math.floor(c.skills.enchant_blade * 35 + (st.matk || 0) * 0.3);
            mob.curHp -= ebDmg;
            origAddLogCombat(idx, "🔮 《魔力劍》附魔追擊！追加 " + ebDmg + " 點魔法傷害！", "log-skill");
          }
          // 12-B. 長矛刺擊：擊退敵人並有 50% 機率打斷攻勢 1.5 秒
          if (msg.includes("施放") && msg.includes("長矛刺擊") && msg.includes("造成")) {
            if (Math.random() * 100 < 50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
              origAddLogCombat(idx, "🔱 《長矛刺擊》猛烈突刺擊退【" + mob.name + "】，打斷了牠的攻勢！", "log-skill");
            }
          }
          // 12-C. 雙向防禦：開啟期間受擊減傷 20%
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.twohand_defending || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          // 12-D. 神龍貫刺：消耗蓄力能量發動超高速貫穿突刺，額外追加 35% 無視防禦真實傷害
          if (msg.includes("施放") && msg.includes("神龍貫刺") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const dpTrue = Math.floor(parseInt(mDmg[1], 10) * 0.35);
              mob.curHp -= dpTrue;
              origAddLogCombat(idx, "🐉 《神龍貫刺》真龍之力貫穿！額外追加 " + dpTrue + " 點無視防禦真實傷害！", "log-skill");
            }
          }
          // 13. 龍之氣息 / 水龍之息 / 天龍氣息 依官方公式吃「MaxHP + MaxSP」、龍之駕馭與《天龍光環》增傷
          if (msg.includes("施放") && (msg.includes("龍之氣息") || msg.includes("水龍之息") || msg.includes("天龍氣息")) && msg.includes("造成")) {
            const isDraconic4 = msg.includes("天龍氣息");
            const dbLv = isDraconic4 ? (c.skills.dragonic_aura || 1) : Math.max(c.skills.dragon_breath || 0, c.skills.dragon_breath_water || 0, 1);
            const masterMult = (isDraconic4 && c.activeBuffs && (c.activeBuffs.dragonic_aura_master || 0) > Date.now()) ? 1.35 : 1.0;
            const flameMult = 1 + ((c.skills.dragonic_flame || 0) * 0.06);
            const dtBonus = (1 + ((c.skills.dragon_training || 0) * 0.1)) * masterMult * flameMult;
            const hpSpBase = isDraconic4 ? ((st.maxHp || 100) * 0.14 + (st.maxSp || 50) * 0.75) : ((c.hp || 100) * 0.08 + (st.maxSp || 50) * 0.5);
            const hpSpBonus = Math.floor(hpSpBase * (dbLv / 10) * dtBonus);
            if (hpSpBonus > 0) {
              mob.curHp -= hpSpBonus;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= hpSpBonus; });
              }
              origAddLogCombat(idx, "🐉 《" + (isDraconic4 ? "天龍氣息" : "龍息血魔共鳴") + "》" + (masterMult > 1 ? "天龍光環增幅！" : "以強大生命與魔力") + "全場額外轟出 " + hpSpBonus + " 點無視防禦龍息傷害！", "log-skill");
            }
          }


          // 14. 音速衝擊波 對 HP 低於 50% 的目標造成 1.5 倍斬殺爆發
          if (msg.includes("施放") && msg.includes("音速衝擊波") && msg.includes("造成") && mob.maxHp > 0 && (mob.curHp / mob.maxHp) < 0.5) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const execDmg = Math.floor(parseInt(mDmg[1], 10) * 0.5);
              mob.curHp -= execDmg;
              origAddLogCombat(idx, "⚡ 《音速衝擊波》半血斬殺發動！額外造成 " + execDmg + " 點爆發傷害！", "log-skill");
            }
          }
          // 15. 百矛穿刺 連動二轉「連刺攻擊」等級增傷（每級 +5%）
          if (msg.includes("施放") && msg.includes("百矛穿刺") && msg.includes("造成") && c.skills && c.skills.pierce > 0) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const pBonus = Math.floor(parseInt(mDmg[1], 10) * (c.skills.pierce * 0.05));
              mob.curHp -= pBonus;
              origAddLogCombat(idx, "🔱 《百矛穿刺》連刺共鳴！追加 " + pBonus + " 點穿刺傷害！", "log-skill");
            }
          }
          // 16. 死亡反彈開啟期間，受擊時將傷害反彈給怪物
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.death_bound || 0) > Date.now() && c.skills && c.skills.death_bound > 0) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              const refMult = 1.5 + c.skills.death_bound * 0.25; // Lv.10 反彈 400%
              const refDmg = Math.floor(rawHit * refMult);
              c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.3));
              mob.curHp -= refDmg;
              origAddLogCombat(idx, "💀 《死亡反彈》架勢發動！將 " + refDmg + " 點反彈傷害轟回【" + mob.name + "】！", "log-skill");
            }
          }
          // 17. 龍之咆哮恐懼狀態：怪物攻擊下降 20%，且 40% 機率恐懼無法反擊
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.dragon_howling || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if (Math.random() < 0.4) {
                c.hp = Math.min(st.maxHp, c.hp + rawHit);
                return origAddLogCombat(idx, "😱 【" + mob.name + "】陷入《龍之咆哮》恐懼狀態，嚇得無法動彈！", "log-sys");
              } else {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.2));
              }
            }
           }
          // 18. 盧恩龍爵《武器僕從》開啟期間，普攻有 40% 機率飛射神兵追加無視防禦傷害（最高 70% ATK）
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.servant_weapon || 0) > Date.now() && c.skills && c.skills.servant_weapon > 0) {
            if (Math.random() < 0.40) {
              const swLv = c.skills.servant_weapon || 1;
              const swDmg = Math.floor(st.atk * (0.30 + swLv * 0.08));
              mob.curHp -= swDmg;
              origAddLogCombat(idx, "🗡️ 《武器僕從》漂浮神兵飛射追擊！追加 " + swDmg + " 點無視防禦傷害！", "log-skill");
            }
          }
          // 19. 盧恩龍爵《風暴斬擊》：支援技能暴擊，且《活力激發》開啟期間額外 +25% 爆發！
          if (msg.includes("施放") && msg.includes("風暴斬擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              let extraStorm = 0;
              const baseS = parseInt(mDmg[1], 10);
              const hasVigor = c.activeBuffs && (c.activeBuffs.vigor || 0) > Date.now();
              if (hasVigor) extraStorm += Math.floor(baseS * 0.25);
              if (Math.random() * 100 < st.crit) extraStorm += Math.floor((baseS + extraStorm) * 0.35);
              if (extraStorm > 0) {
                mob.curHp -= extraStorm;
                origAddLogCombat(idx, "🌪️ 《風暴斬擊》" + (hasVigor ? "活力激發共鳴＋" : "") + "暴風連斬！額外追加 " + extraStorm + " 點無視防禦暴擊傷害！", "log-skill");
              }
            }
          }
          // === 服事（一轉）實戰機制：神聖之光 / 光之障壁 / 緩速術 / 天使之光 / 治療術 / 製作聖水 ===
          // AC1-A. 神聖之光（任務白金技）：對不死／惡魔系魔物額外造成 +25% 聖屬性特攻傷害
          if (msg.includes("施放") && msg.includes("神聖之光") && msg.includes("造成")) {
            if (/殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道/.test(mob.name || "")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const hlBane = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= hlBane;
                origAddLogCombat(idx, "✝️ 《神聖之光》聖光淨化！對不死／惡魔系額外追加 " + hlBane + " 點神聖傷害！", "log-skill");
              }
            }
          }
          // AC1-B. 光之障壁：開啟 Buff 期間阻擋遠距／魔法攻勢，受到怪物攻擊減傷 20%
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.pneuma || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          // AC1-C. 緩速術（Debuff）：對怪物施放期間，怪物動作遲緩、攻擊力下降 15% 且 20% 機率揮空
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.decrease_agi || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if (Math.random() < 0.20) {
                c.hp = Math.min(st.maxHp, c.hp + rawHit);
                return origAddLogCombat(idx, "🐌 《緩速術》遲緩效果！【" + mob.name + "】動作太慢攻擊揮空了 (Miss)！", "log-sys");
              } else {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.15));
              }
            }
          }
          // AC1-D. 天使之光（Debuff）：舉起十字聖光震懾邪惡，使不死與惡魔系魔物防禦崩潰（承受所有傷害 +20%）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.signum_crucis || 0) > Date.now()) {
            if (/殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道/.test(mob.name || "")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
            }
          }
          // AC1-E. 治療術：施放時解除混亂／黑暗硬直並額外恢復少許生命
          if (msg.includes("施放") && msg.includes("治療術") && !msg.includes("(十字軍)")) {
            c._mobLockStunUntil = 0;
            const cureExtra = 35 + ((c.stats && c.stats.INT) || 1) * 2;
            c.hp = Math.min(st.maxHp, c.hp + cureExtra);
          }
          // AC1-F. 製作聖水(天使之淚)：主動施放消耗 100 Zeny 祝聖純水，立即恢復 +45 SP
          if (msg.includes("施放") && msg.includes("製作聖水")) {
            if ((state.zeny || 0) >= 100) {
              state.zeny -= 100;
              c.sp = Math.min(st.maxSp, (c.sp || 0) + 45);
              origAddLogCombat(idx, "💧 《製作聖水》消耗 100 Zeny 祝聖純水！立即恢復 +45 SP！", "log-heal");
            }
          }

          // === 祭司（二轉）實戰機制：天使之怒雙倍爆發 / 沉默之術 / 霸邪與暗壁格擋 / 灑水聖屬性 / 轉生術與十字驅魔 ===
          const isUndeadOrDemonPr = /殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道|闇●|黑暗/.test(mob.name || "");
          // PR2-A. 天使之怒 (lex_aeterna)：目標帶有天使之怒烙印時，下一次攻擊／魔法傷害直接翻倍（200%）並消耗烙印
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.lex_aeterna || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const lexDouble = parseInt(mDmg[1], 10);
              delete mob._debuffs.lex_aeterna;
              mob.curHp -= lexDouble;
              origAddLogCombat(idx, "⚡ 《天使之怒》引爆神聖審判烙印！對【" + mob.name + "】追加雙倍致命傷害 +" + lexDouble + " 點！", "log-skill");
            }
          }
          // PR2-B. 沉默之術 (lex_divina)：封印敵方施法能力，使怪物攻擊力下降 20%
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.lex_divina || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          // PR2-C. 霸邪之陣 (kyrie_eleison) & 暗之障壁 (safety_wall_pri)：開啟期間機率完全抵擋近戰物理攻擊（傷害 0）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs) {
            const nowPr = Date.now();
            let priBlock = 0;
            if ((c.activeBuffs.kyrie_eleison || 0) > nowPr) {
              const kyLv = Math.max(1, (c.skills && c.skills.kyrie_eleison) || 5);
              priBlock = Math.max(priBlock, 10 + kyLv * 2); // Lv.10 30% 格擋
            }
            if ((c.activeBuffs.safety_wall_pri || 0) > nowPr) {
              const swLv = Math.max(1, (c.skills && c.skills.safety_wall_pri) || 5);
              priBlock = Math.max(priBlock, 13 + swLv * 2.2); // Lv.10 35% 格擋
            }
            if (priBlock > 0 && Math.random() * 100 < priBlock) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
              const shieldName = (c.activeBuffs.safety_wall_pri || 0) > nowPr ? "暗之障壁" : "霸邪之陣";
              return origAddLogCombat(idx, "🛡️ 《" + shieldName + "》聖光結界完全抵擋了【" + mob.name + "】的攻擊（傷害 0）！", "log-skill");
            }
          }
          // PR2-D. 灑水祈福 (aspersio)：開啟 Buff 期間攻擊不死／惡魔系魔物額外造成 +20% 聖屬性傷害
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.aspersio || 0) > Date.now() && isUndeadOrDemonPr) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }
          // PR2-E. 轉生術 (turn_undead)：對不死系額外 +35% 傷害，且最高 40% 機率觸發聖光淨化即死級重創（對 MVP 改為追加 +60% 爆發）
          if (msg.includes("施放") && msg.includes("轉生術") && msg.includes("造成") && isUndeadOrDemonPr) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseTu = parseInt(mDmg[1], 10);
              const tuLv = (c.skills && c.skills.turn_undead) || 1;
              const isMvpTu = (mob.name || "").includes("MVP");
              const tuKillRate = Math.min(40, 10 + tuLv * 3 + Math.floor(((c.stats && c.stats.INT) || 1) * 0.15));
              if (!isMvpTu && Math.random() * 100 < tuKillRate) {
                const purgeDmg = Math.max(baseTu, Math.floor(mob.curHp * 0.85));
                mob.curHp -= purgeDmg;
                origAddLogCombat(idx, "✝️ 《轉生術》奇蹟淨化發動！聖光超渡【" + mob.name + "】造成 " + purgeDmg + " 點淨化重創！", "log-skill");
              } else {
                const tuExtra = Math.floor(baseTu * (isMvpTu ? 0.60 : 0.35));
                mob.curHp -= tuExtra;
                origAddLogCombat(idx, "✨ 《轉生術》聖光淨化不死邪靈！額外追加 " + tuExtra + " 點神聖傷害！", "log-skill");
              }
            }
          }
          // PR2-F. 十字驅魔攻擊 (magnus_exorcismus)：消耗 400 Zeny，對不死／惡魔系全場怪群額外追加 +30% 淨化傷害
          if (msg.includes("施放") && msg.includes("十字驅魔攻擊") && msg.includes("造成")) {
            if ((state.zeny || 0) >= 400) state.zeny -= 400;
          }
          if (msg.includes("施放") && msg.includes("十字驅魔攻擊") && msg.includes("造成") && isUndeadOrDemonPr) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const meExtra = Math.floor(parseInt(mDmg[1], 10) * 0.30);
              mob.curHp -= meExtra;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= meExtra; });
              }
              origAddLogCombat(idx, "✝️ 《十字驅魔攻擊》神聖大十字淨化陣！對不死／惡魔怪群全場額外追加 " + meExtra + " 點聖屬性傷害！", "log-skill");
            }
          }

          // === 神官（進階二轉）實戰機制：聖母之祈福 35% 減傷 / 神聖殿堂 15% 全隊減傷 ===
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs) {
            const nowHp2 = Date.now();
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              let holyMitigate = 0;
              if ((c.activeBuffs.assumptio || 0) > nowHp2) holyMitigate += 0.35;
              if ((c.activeBuffs.basilica || 0) > nowHp2) holyMitigate += 0.15;
              if (holyMitigate > 0) {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * holyMitigate));
              }
            }
          }

          // === 大主教（三轉）實戰機制：二道聖光 / 謳歌與審判(天罰增傷+致盲) / 純白百合花格擋 / 祈禱文 / 靜寂 ===
          // AB3-A. 二道聖光 (duple_light)：開啟 Buff 期間普攻有 45% 機率召喚物魔雙聖光追擊（無視防禦傷害）
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.duple_light || 0) > Date.now() && c.skills && c.skills.duple_light > 0 && Math.random() < 0.45) {
            const dlLv = c.skills.duple_light || 1;
            const dlDmg = Math.max(1, Math.floor((st.atk * 0.8 + st.matk * 1.2) * (0.6 + dlLv * 0.08)));
            mob.curHp -= dlDmg;
            origAddLogCombat(idx, "✨ 《二道聖光》物魔雙聖光齊射！額外追加 " + dlDmg + " 點無視防禦聖光傷害！", "log-skill");
          }
          // AB3-B. 謳歌(讚美歌) & 審判：受《天罰》被動對不死／惡魔系增傷（每級+3%），謳歌額外 70% 機率致盲 8 秒
          if (msg.includes("施放") && (msg.includes("謳歌") || msg.includes("讚美歌") || msg.includes("審判")) && !msg.includes("十字") && !msg.includes("末日") && !msg.includes("交錯") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            const euLv = (c.skills && c.skills.eucharistica) || 0;
            if (mDmg && euLv > 0 && isUndeadOrDemonPr) {
              const euAdd = Math.floor(parseInt(mDmg[1], 10) * (euLv * 0.03));
              if (euAdd > 0) {
                mob.curHp -= euAdd;
                if (msg.includes("審判") && Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= euAdd; });
                }
                origAddLogCombat(idx, "✝️ 《天罰》神聖懲戒！對不死／惡魔系額外追加 " + euAdd + " 點聖光傷害！", "log-skill");
              }
            }
            if ((msg.includes("謳歌") || msg.includes("讚美歌")) && Math.random() * 100 < 70) {
              mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
              origAddLogCombat(idx, "🌟 《謳歌》耀眼聖光柱！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
            }
          }
          // AB3-C. 純白百合花 (praefatio)：開啟期間全小隊獲得 20% 機率完全格擋近戰物理攻擊（傷害 0）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.praefatio || 0) > Date.now() && Math.random() < 0.20) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + parseInt(mHit[1], 10));
            return origAddLogCombat(idx, "🌸 《純白百合花》神聖護罩完全抵擋了【" + mob.name + "】的攻擊（傷害 0）！", "log-skill");
          }
          // AB3-D. 祈禱文 (oratio)：使目標承受所有魔法與聖屬性傷害 +25%
          if (msg.includes("施放") && msg.includes("造成") && mob._debuffs && (mob._debuffs.oratio || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          // AB3-E. 靜寂 (silentium)：使怪物攻擊力下降 20% 且有 25% 機率因沉默而錯失攻擊
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._debuffs && (mob._debuffs.silentium || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if (Math.random() < 0.25) {
                c.hp = Math.min(st.maxHp, c.hp + rawHit);
                return origAddLogCombat(idx, "🤫 《靜寂》沉默領域！【" + mob.name + "】技能被封印錯失了攻擊！", "log-sys");
              } else {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.20));
              }
            }
          }

          // === 樞機主教（四轉）實戰機制：三轉贖罪＆四轉破防暴傷祝福 / 聖靈鎮魂・制裁謳歌・驅魔風暴 / 暴力物理三連技 ===
          // CD4-A. 贖罪 (expiatio) & 神聖防護 (argutus_telum) & 光耀天命 (argutus_vita) & 爆裂聖光 (presens_acies) 增傷效果
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs) {
            const nowCd4 = Date.now();
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseCd = parseInt(mDmg[1], 10);
              let penPct = 0;
              if ((c.activeBuffs.expiatio || 0) > nowCd4) penPct += Math.max(1, (c.skills && c.skills.expiatio) || 5) * 0.05;
              if (!msg.includes("施放") && (c.activeBuffs.argutus_telum || 0) > nowCd4) penPct += Math.max(1, (c.skills && c.skills.argutus_telum) || 5) * 0.05;
              if (msg.includes("施放") && (c.activeBuffs.argutus_vita || 0) > nowCd4) penPct += Math.max(1, (c.skills && c.skills.argutus_vita) || 5) * 0.05;
              if (penPct > 0) mob.curHp -= Math.floor(baseCd * penPct);
            }
          }
          if (msg.includes("暴擊！") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.presens_acies || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const paLv = Math.max(1, (c.skills && c.skills.presens_acies) || 5);
              mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * (paLv * 0.06));
            }
          }
          // CD4-B. 聖靈鎮魂 / 制裁謳歌 / 驅魔風暴：吃《靈魂忠誠》(+1.5%/級) 與《天罰》不死惡魔特攻，制裁謳歌附帶 70% 寂靜封印
          if (msg.includes("施放") && (msg.includes("聖靈鎮魂") || msg.includes("制裁謳歌") || msg.includes("驅魔風暴")) && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseHoly4 = parseInt(mDmg[1], 10);
              const faLv4 = (c.skills && c.skills.fidus_animus) || 0;
              const euLv4 = (c.skills && c.skills.eucharistica) || 0;
              let holy4Mult = faLv4 * 0.015;
              if (isUndeadOrDemonPr) holy4Mult += (msg.includes("聖靈鎮魂") ? 0.25 : 0.15) + euLv4 * 0.03;
              if (holy4Mult > 0) {
                const holy4Add = Math.floor(baseHoly4 * holy4Mult);
                mob.curHp -= holy4Add;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= holy4Add; });
                }
                origAddLogCombat(idx, "🌟 《靈魂忠誠》聖光共鳴！全場額外追加 " + holy4Add + " 點神聖魔法傷害！", "log-skill");
              }
            }
            if (msg.includes("制裁謳歌") && Math.random() < 0.70) {
              if (!mob._debuffs) mob._debuffs = {};
              mob._debuffs.silentium = Math.max(mob._debuffs.silentium || 0, Date.now() + 10000);
              origAddLogCombat(idx, "🤫 《制裁謳歌》神聖戒律！【" + mob.name + "】陷入寂靜封印狀態 (10秒)！", "log-skill");
            }
          }
          // CD4-C. 暴力物理驅魔三連技（神聖花雨 / 聖光打擊 / 破壞擊）：吃《鈍器&書籍精熟》(+3%/級) 與《二道聖光》共鳴，破壞擊額外追加 35% 真傷與 50% 暈眩 2 秒
          if (msg.includes("施放") && (msg.includes("神聖花雨") || msg.includes("聖光打擊") || msg.includes("破壞擊")) && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const basePhys4 = parseInt(mDmg[1], 10);
              const mbLv4 = (c.skills && c.skills.mace_book_mastery) || 0;
              const hasDuple4 = c.activeBuffs && (c.activeBuffs.duple_light || 0) > Date.now();
              const isEffligo = msg.includes("破壞擊");
              const phys4Mult = mbLv4 * 0.03 + (hasDuple4 ? 0.20 : 0) + (isEffligo ? 0.35 : 0);
              if (phys4Mult > 0) {
                const phys4Add = Math.floor(basePhys4 * phys4Mult);
                mob.curHp -= phys4Add;
                if (msg.includes("神聖花雨") && Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= phys4Add; });
                }
                origAddLogCombat(idx, "🔨 《" + (isEffligo ? "破壞擊" : (msg.includes("神聖花雨") ? "神聖花雨" : "聖光打擊")) + "》聖錘神力爆發！額外追加 " + phys4Add + " 點無視防禦重擊傷害！", "log-skill");
              }
            }
            if (msg.includes("破壞擊") && Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "💫 《破壞擊》雷霆震擊！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
            }
          }

          // === 武道家（二轉）實戰機制：浸透勁 / 連環全身掌 / 猛龍誇強 / 阿修羅霸凰拳 / 金剛不壞 / 真劍百破道 / 發勁 ===
          // MK2-A. 浸透勁 (investigate)：無視防禦並依目標等級與攻擊力追加高倍率穿透真實傷害
          if (msg.includes("施放") && msg.includes("浸透勁") && msg.includes("造成")) {
            const invLv = (c.skills && c.skills.investigate) || 1;
            const mobLvEst = mob.lv || Math.max(10, Math.floor((mob.atk || 20) * 0.35));
            const invTrueDmg = Math.floor((st.atk * 0.6 + mobLvEst * 14) * (0.5 + invLv * 0.15));
            mob.curHp -= invTrueDmg;
            origAddLogCombat(idx, "💥 《浸透勁》氣勁貫穿護甲！追加 " + invTrueDmg + " 點無視防禦穿透真實傷害！", "log-skill");
          }
          // MK2-B. 連環全身掌 (50%硬直1.5秒) & 猛龍誇強(二轉) (+25%無視防禦氣勁追傷)
          if (msg.includes("施放") && msg.includes("連環全身掌") && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "💫 《連環全身掌》疾風連擊震懾！【" + mob.name + "】陷入硬直狀態 (1.5秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("猛龍誇強(二轉)") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const rqTrue = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= rqTrue;
              origAddLogCombat(idx, "🐉 《猛龍誇強》霸道氣勁爆發！額外追加 " + rqTrue + " 點無視防禦傷害！", "log-skill");
            }
          }
          // MK2-C. 阿修羅霸凰拳 (asura_strike)：爆氣（或潛龍昇天）狀態下消耗全部剩餘 SP 轉化為毀滅性無視防禦真實傷害
          if (msg.includes("施放") && msg.includes("阿修羅霸凰拳") && msg.includes("造成")) {
            const asLv = (c.skills && c.skills.asura_strike) || 1;
            const hasFury = c.activeBuffs && ((c.activeBuffs.fury || 0) > Date.now() || (c.activeBuffs.rising_dragon || 0) > Date.now());
            const remSp = Math.max(0, c.sp || 0);
            c.sp = 0;
            const spMult = (3.5 + asLv * 0.5) * (hasFury ? 1.0 : 0.5);
            const asuraTrueDmg = Math.max(100, Math.floor(remSp * spMult + st.atk * (1.2 + asLv * 0.2)));
            mob.curHp -= asuraTrueDmg;
            origAddLogCombat(idx, "🔥 《阿修羅霸凰拳》" + (hasFury ? "爆氣極限解放！消耗全部 " + remSp + " SP 轟出 " : "未開爆氣威力減半！轟出 ") + asuraTrueDmg + " 點毀天滅地無視防禦真實傷害！", "log-skill");
          }
          // MK2-D. 金剛不壞 (mental_strength 60%減傷) & 真劍百破道 (blade_stop 25%架開攻擊並定身2秒)
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs) {
            const nowMk2 = Date.now();
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if ((c.activeBuffs.blade_stop || 0) > nowMk2 && Math.random() < 0.25) {
                c.hp = Math.min(st.maxHp, c.hp + rawHit);
                mob._stunUntil = Math.max(mob._stunUntil || 0, nowMk2 + 2000);
                return origAddLogCombat(idx, "✋ 《真劍百破道》空手接白刃！完全架開【" + mob.name + "】的攻擊（傷害 0）並定身 2 秒！", "log-skill");
              }
              if ((c.activeBuffs.mental_strength || 0) > nowMk2) {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.60));
              }
            }
          }
          // MK2-E. 發勁(寸勁) (ki_explosion)：任務白金技，50% 機率使敵人陷入暈眩 2 秒
          if (msg.includes("施放") && (msg.includes("發勁") || msg.includes("寸勁")) && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
            origAddLogCombat(idx, "💨 《發勁(寸勁)》貼身氣勁震飛！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
          }

          // === 武術宗師（進階二轉）實戰機制：狂蓄氣共鳴 / 猛虎硬爬山 / 伏虎拳 / 氣絕崩擊 ===
          // CH2-A. 狂蓄氣 (zen_sphere)：開啟 Buff 期間施放《彈指神通》或《阿修羅霸凰拳》額外追加 +25% 氣彈爆發傷害
          if (msg.includes("施放") && (msg.includes("彈指神通") || msg.includes("阿修羅霸凰拳")) && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.zen_sphere || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const zenAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= zenAdd;
              origAddLogCombat(idx, "🔮 《狂蓄氣》五氣朝元共鳴！額外追加 " + zenAdd + " 點神聖氣彈爆發傷害！", "log-skill");
            }
          }
          // CH2-B. 猛虎硬爬山 (palm_push_strike)：爆氣期間威力 +20%，並有 60% 機率震飛擊退硬直 2 秒
          if (msg.includes("施放") && msg.includes("猛虎硬爬山") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.fury || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const tigerPushAdd = Math.floor(parseInt(mDmg[1], 10) * 0.20);
                mob.curHp -= tigerPushAdd;
                origAddLogCombat(idx, "🐯 《猛虎硬爬山》爆氣剛猛推掌！額外追加 " + tigerPushAdd + " 點物理傷害！", "log-skill");
              }
            }
            if (Math.random() < 0.60) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "💨 《猛虎硬爬山》震飛擊退【" + mob.name + "】，打斷了牠的攻勢 (2秒)！", "log-skill");
            }
          }
          // CH2-C. 伏虎拳 (tiger_knuckle_fist)：60% 機率使敵人陷入定身狀態 3 秒
          if (msg.includes("施放") && msg.includes("伏虎拳") && msg.includes("造成") && Math.random() < 0.60) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
            origAddLogCombat(idx, "🐅 《伏虎拳》猛虎鎖喉！【" + mob.name + "】陷入定身狀態 (3秒)！", "log-skill");
          }
          // CH2-D. 氣絕崩擊 (chain_crush_combo)：額外追加 30% 無視防禦氣勁真實傷害
          if (msg.includes("施放") && msg.includes("氣絕崩擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const crushTrue = Math.floor(parseInt(mDmg[1], 10) * 0.30);
              mob.curHp -= crushTrue;
              origAddLogCombat(idx, "💥 《氣絕崩擊》終極氣功貫穿！額外追加 " + crushTrue + " 點無視防禦真實傷害！", "log-skill");
            }
          }

          // === 修羅（三轉）實戰機制：雙龍腳➔大纏崩捶 / 虎砲 / 羅剎破凰擊 / 爆氣散彈 / 天羅地網 / 閃光連擊 / 控制與反震 ===
          // SR3-A. 雙龍腳蓄勢 ➔ 大纏崩捶消耗連段追加 +25% 爆發
          if (msg.includes("施放") && msg.includes("雙龍腳") && msg.includes("造成")) {
            c._dragonComboReady = true;
          }
          if (msg.includes("施放") && msg.includes("大纏崩捶") && msg.includes("造成") && c._dragonComboReady) {
            c._dragonComboReady = false;
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const feAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= feAdd;
              origAddLogCombat(idx, "👊 《大纏崩捶》銜接雙龍腳連段！額外追加 " + feAdd + " 點內勁爆發傷害！", "log-skill");
            }
          }
          // SR3-B. 虎砲 (tiger_cannon)：依 MaxHP + MaxSP 追加無視防禦氣彈核爆，《潛龍昇天》狀態下再 +30%
          if (msg.includes("施放") && msg.includes("虎砲") && msg.includes("造成")) {
            const tcLv = (c.skills && c.skills.tiger_cannon) || 1;
            const hasRd = c.activeBuffs && (c.activeBuffs.rising_dragon || 0) > Date.now();
            const tcAdd = Math.floor(((st.maxHp || 100) * 0.08 + (st.maxSp || 50) * 0.45) * (tcLv / 10) * (hasRd ? 1.30 : 1.0));
            if (tcAdd > 0) {
              mob.curHp -= tcAdd;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= tcAdd; });
              }
              origAddLogCombat(idx, "🐯 《虎砲》" + (hasRd ? "潛龍昇天氣彈解放！" : "猛虎氣勁轟炸！") + "全場額外追加 " + tcAdd + " 點無視防禦氣功傷害！", "log-skill");
            }
          }
          // SR3-C. 羅剎破凰擊 (gates_of_hell)：對半血以下目標再追加 +35% 斬殺，《潛龍昇天》狀態下再 +30%
          if (msg.includes("施放") && msg.includes("羅剎破凰擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseGoh = parseInt(mDmg[1], 10);
              const hasRd = c.activeBuffs && (c.activeBuffs.rising_dragon || 0) > Date.now();
              const isLowHp = mob.maxHp > 0 && (mob.curHp / mob.maxHp) < 0.50;
              const gohMult = (hasRd ? 0.30 : 0) + (isLowHp ? 0.35 : 0);
              if (gohMult > 0) {
                const gohAdd = Math.floor(baseGoh * gohMult);
                mob.curHp -= gohAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= gohAdd; });
                }
                origAddLogCombat(idx, "🔥 《羅剎破凰擊》" + (isLowHp ? "半血破凰斬殺＋" : "") + "極限爆發！全場額外追加 " + gohAdd + " 點毀滅傷害！", "log-skill");
              }
            }
          }
          // SR3-D. 爆氣散彈 ($潛龍昇天$ +30%) / 天羅地網 (依 AGI 旋風追傷) / 閃光連擊 (+40% 無視防禦連段)
          if (msg.includes("施放") && msg.includes("爆氣散彈") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.rising_dragon || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const rbAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
              mob.curHp -= rbAdd;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= rbAdd; });
              }
              origAddLogCombat(idx, "💥 《爆氣散彈》潛龍昇天十五氣彈全開！全場額外追加 " + rbAdd + " 點衝擊波傷害！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("天羅地網") && msg.includes("造成")) {
            const cAgiSr = (c.stats && c.stats.AGI) || 1;
            const skyBonus = cAgiSr * 5;
            mob.curHp -= skyBonus;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= skyBonus; });
            }
            origAddLogCombat(idx, "🌪️ 《天羅地網》疾風旋腿連踢！全場額外追加 " + skyBonus + " 點敏捷風壓傷害！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("閃光連擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const fcTrue = Math.floor(parseInt(mDmg[1], 10) * 0.40);
              mob.curHp -= fcTrue;
              origAddLogCombat(idx, "⚡ 《閃光連擊》三段奧義極速連轟！額外追加 " + fcTrue + " 點無視防禦連擊傷害！", "log-skill");
            }
          }
          // SR3-E. 修羅身彈(擊退) / 地雷震(60%暈眩) / 旋風腿(65%倒地) / 獅子吼(65%恐懼) / 點穴-默(沉默降攻20%)
          if (msg.includes("施放") && msg.includes("修羅身彈") && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "☄️ 《修羅身彈》流星撞飛【" + mob.name + "】，打斷了牠的攻勢 (1.5秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("地雷震") && msg.includes("造成") && Math.random() < 0.60) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
            origAddLogCombat(idx, "🌍 《地雷震》大地崩裂震盪！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("旋風腿") && msg.includes("造成") && Math.random() < 0.65) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
            origAddLogCombat(idx, "🌀 《旋風腿》掃堂腿横掃！【" + mob.name + "】被絆倒陷入硬直 (2秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("獅子吼") && msg.includes("造成") && Math.random() < 0.65) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
            origAddLogCombat(idx, "🦁 《獅子吼》修羅霸王咆哮！【" + mob.name + "】陷入恐懼硬直狀態 (2秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("點穴-默") && msg.includes("造成")) {
            mob._quietPointUntil = Date.now() + 12000;
            origAddLogCombat(idx, "🤫 《點穴-默》封印啞穴！【" + mob.name + "】陷入沉默狀態，攻擊力下降 20% (12秒)！", "log-skill");
          }
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && mob._quietPointUntil && mob._quietPointUntil > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.20));
          }
          // SR3-F. 破碎柱 (crescent_elbow 25%架開並反震 ATK×3.5) & 咒縛陣 (cursed_circle 35%定身3秒)
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs) {
            const nowSr3 = Date.now();
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if ((c.activeBuffs.crescent_elbow || 0) > nowSr3 && Math.random() < 0.25) {
                c.hp = Math.min(st.maxHp, c.hp + rawHit);
                const elbowDmg = Math.max(1, Math.floor(st.atk * 3.5));
                mob.curHp -= elbowDmg;
                return origAddLogCombat(idx, "💪 《破碎柱》剛猛肘擊架開攻擊（傷害 0）並反震【" + mob.name + "】造成 " + elbowDmg + " 點無視防禦傷害！", "log-skill");
              }
              if ((c.activeBuffs.cursed_circle || 0) > nowSr3 && Math.random() < 0.35) {
                mob._stunUntil = Math.max(mob._stunUntil || 0, nowSr3 + 3000);
                origAddLogCombat(idx, "🕸️ 《咒縛陣》修羅封印結界觸發！【" + mob.name + "】被定身無法動彈 (3秒)！", "log-skill");
              }
            }
          }

          // === 聖裁者（四轉）實戰機制：信念意志滅魔 / 聖油➔爆破➔焰魔散彈➔烈焰爆彈 / 三大烙印連段循環 ===
          const isDemonOrUndeadInq = /殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道|闇●|黑暗/.test(mob.name || "");
          // IQ4-A. 信念意志 (will_of_faith)：裝備拳套時對惡魔／不死系增傷 +1.2%/級、減傷 -1%/級
          const rHandDbInq = (c.equip && c.equip.r_hand && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; }) : null;
          if (c.skills && c.skills.will_of_faith > 0 && /拳套|指虎|虎爪|連擊拳/.test(((rHandDbInq && rHandDbInq.name) || ""))) {
            const wfLv = c.skills.will_of_faith;
            if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && isDemonOrUndeadInq) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * (wfLv * 0.012));
            }
            if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && isDemonOrUndeadInq) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * (wfLv * 0.01)));
            }
          }
          // IQ4-B. 聖油洗禮 (oleo_bullet) ➔ 爆破衝擊 (explosion_blaster) ➔ 焰魔散彈 (massive_flame_blaster) ➔ 烈焰爆彈 (blazing_flame_bomb)
          if (msg.includes("施放") && msg.includes("聖油洗禮") && msg.includes("造成")) {
            mob._oleoOilUntil = Date.now() + 10000;
            origAddLogCombat(idx, "🛢️ 《聖油洗禮》聖油潑灑全場！【" + mob.name + "】陷入聖油易傷狀態（承受爆破與遠距傷害 +15%，10秒）！", "log-skill");
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._oleoOilUntil && mob._oleoOilUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const oilBonusPct = msg.includes("爆破衝擊") ? 0.35 : 0.15;
              const oilAdd = Math.floor(parseInt(mDmg[1], 10) * oilBonusPct);
              mob.curHp -= oilAdd;
              if (msg.includes("爆破衝擊") && Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= oilAdd; });
                origAddLogCombat(idx, "💥 《爆破衝擊》引燃聖油大爆炸！全場額外追加 " + oilAdd + " 點毀滅傷害！", "log-skill");
              }
            }
          }
          if (msg.includes("施放") && msg.includes("焰魔散彈") && msg.includes("造成")) {
            if (!c.activeBuffs) c.activeBuffs = {};
            c.activeBuffs.flame_blaster_state = Date.now() + 150000;
            if (/惡魔|動物|狼|熊|狐|豬|虎|猴|蜂|蟲|蛙|鳥|魚|蟹|龜|蜥|龍/.test(mob.name || "")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const fbRaceAdd = Math.floor(parseInt(mDmg[1], 10) * 0.20);
                mob.curHp -= fbRaceAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= fbRaceAdd; });
                }
              }
            }
            origAddLogCombat(idx, "🔥 《焰魔散彈》九重業火核爆！進入「焰魔散彈狀態」150秒（《烈焰爆彈》《爆氣散彈》《雷光彈》威力 +30%）！", "log-skill");
          }
          if (msg.includes("施放") && (msg.includes("烈焰爆彈") || msg.includes("爆氣散彈") || msg.includes("雷光彈")) && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.flame_blaster_state || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const fbStateAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= fbStateAdd;
                if (!msg.includes("烈焰爆彈") && Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= fbStateAdd; });
                }
                origAddLogCombat(idx, "🔥 《焰魔散彈狀態》增幅！額外追加 " + fbStateAdd + " 點烈焰爆發傷害！", "log-skill");
              }
            }
          }
          // IQ4-C. 三大烙印連段循環：第一擊:烙印 ➔ 第二擊(信念/審判/火焰滅絕) ➔ 第三擊(懲治/淨化/火焰彈)
          if (msg.includes("施放") && msg.includes("第一擊:烙印") && msg.includes("造成")) {
            mob._inqBrandUntil = Date.now() + 8000;
            origAddLogCombat(idx, "✝️ 《第一擊:烙印》刻印「聖裁烙印」！（第二擊威力 +25%，8秒）", "log-skill");
          }
          if (msg.includes("施放") && (msg.includes("第二擊:信念") || msg.includes("第二擊:審判") || msg.includes("第二擊:火焰滅絕")) && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg && mob._inqBrandUntil && mob._inqBrandUntil > Date.now()) {
              const b2Add = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= b2Add;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= b2Add; });
              }
            }
            mob._inqJudgeBrandUntil = Date.now() + 8000;
            origAddLogCombat(idx, "⚡ 《第二擊》將烙印昇華為「審判烙印」！（第三擊威力 +35%，8秒）", "log-skill");
          }
          if (msg.includes("施放") && (msg.includes("第三擊:懲治") || msg.includes("第三擊:淨化") || msg.includes("第三擊:火焰彈")) && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            const hasJudgeBrand = mob._inqJudgeBrandUntil && mob._inqJudgeBrandUntil > Date.now();
            if (hasJudgeBrand) mob._inqJudgeBrandUntil = 0;
            let b3Bonus = 0;
            if (mDmg && hasJudgeBrand) {
              b3Bonus += Math.floor(parseInt(mDmg[1], 10) * 0.35);
            }
            if (msg.includes("第三擊:火焰彈")) {
              const tfLv = (c.skills && c.skills.third_flame_bomb) || 1;
              b3Bonus += Math.floor((st.maxHp || 100) * (0.06 + tfLv * 0.02));
            }
            if (b3Bonus > 0) {
              mob.curHp -= b3Bonus;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= b3Bonus; });
              }
            }
            if (msg.includes("第三擊:懲治")) {
              c.sp = Math.min(st.maxSp, (c.sp || 0) + 50);
              origAddLogCombat(idx, "💥 《第三擊:懲治》引爆審判烙印（全場追加 +" + b3Bonus + " 真傷）並觸發狂蓄氣恢復 +50 SP！", "log-skill");
            } else if (msg.includes("第三擊:淨化")) {
              const purHp = Math.max(80, Math.floor((st.maxHp || 100) * 0.15));
              c.hp = Math.min(st.maxHp, c.hp + purHp);
              c.sp = Math.min(st.maxSp, (c.sp || 0) + 80);
              origAddLogCombat(idx, "✨ 《第三擊:淨化》五連神聖審判（全場追加 +" + b3Bonus + " 傷）並恢復 +" + purHp + " HP 與 +80 SP！", "log-heal");
            } else {
              origAddLogCombat(idx, "🔥 《第三擊:火焰彈》終極業火三連轟（全場追加 +" + b3Bonus + " 無視防禦爆發傷）！", "log-skill");
            }
          }

          // === 魔法師（一轉）實戰機制：冰雷連技 / 石化火連技 / 聖靈滅魔 / 火牆反傷擊退 / 暗壁格擋 / 能量外套動態減傷 ===
          // MG1-A. 冰凍術（35%+3%×Lv 機率凍結 3.5 秒，風屬性魔法增傷 +35%）
          if (msg.includes("施放") && msg.includes("冰凍術") && msg.includes("造成")) {
            const fdLv = (c.skills && c.skills.frost_diver) || 1;
            if (Math.random() * 100 < (35 + fdLv * 3)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3500);
              mob._frozenUntil = Date.now() + 3500;
              origAddLogCombat(idx, "❄️ 《冰凍術》極寒凍結！【" + mob.name + "】陷入冰凍狀態 (3.5秒，風屬性魔法傷害 +35%)！", "log-skill");
            }
          }
          if (msg.includes("施放") && (msg.includes("雷擊術") || msg.includes("雷爆術") || msg.includes("雷鳴術") || msg.includes("怒雷強擊") || msg.includes("連鎖電擊")) && msg.includes("造成")) {
            if (mob._frozenUntil && mob._frozenUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const iceLightningAdd = Math.floor(parseInt(mDmg[1], 10) * 0.35);
                mob.curHp -= iceLightningAdd;
                if ((msg.includes("雷爆術") || msg.includes("怒雷強擊") || msg.includes("連鎖電擊")) && Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= iceLightningAdd; });
                }
                origAddLogCombat(idx, "⚡ 《冰雷連技》導電爆發！對冰凍目標額外追加 " + iceLightningAdd + " 點風屬性傷害！", "log-skill");
              }
            }
          }
          // MG1-B. 石化術（20%+4%×Lv 機率石化定身 4 秒，火屬性魔法增傷 +35%）
          if (msg.includes("施放") && msg.includes("石化術") && msg.includes("造成")) {
            const scLvMg = (c.skills && c.skills.stone_curse) || 1;
            if (Math.random() * 100 < (20 + scLvMg * 4)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 4000);
              mob._petrifiedUntil = Date.now() + 4000;
              origAddLogCombat(idx, "🗿 《石化術》大地詛咒！【" + mob.name + "】陷入石化狀態 (4秒，火屬性魔法傷害 +35%)！", "log-skill");
            }
          }
          if (msg.includes("施放") && (msg.includes("火箭術") || msg.includes("火球術") || msg.includes("隕石術") || msg.includes("碧血隕石") || msg.includes("地獄火焰") || msg.includes("豔紅魔矢")) && msg.includes("造成")) {
            if (mob._petrifiedUntil && mob._petrifiedUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const stoneFireAdd = Math.floor(parseInt(mDmg[1], 10) * 0.35);
                mob.curHp -= stoneFireAdd;
                if ((msg.includes("火球術") || msg.includes("隕石術") || msg.includes("碧血隕石")) && Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= stoneFireAdd; });
                }
                origAddLogCombat(idx, "🔥 《石化火連技》屬性相剋爆發！對石化目標額外追加 " + stoneFireAdd + " 點火屬性傷害！", "log-skill");
              }
            }
          }
          // MG1-C. 聖靈召喚：對不死／暗屬性魔物額外追加 +5%×Lv（最高 +50%）念屬性特攻傷害
          if (msg.includes("施放") && msg.includes("聖靈召喚") && msg.includes("造成")) {
            if (/殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道|闇●|黑暗/.test(mob.name || "")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const ssLvMg = Math.max(1, (c.skills && c.skills.soul_strike) || 5);
                const ssUndeadAdd = Math.floor(parseInt(mDmg[1], 10) * (ssLvMg * 0.05));
                mob.curHp -= ssUndeadAdd;
                origAddLogCombat(idx, "👻 《聖靈召喚》念力靈魂貫穿！對不死／暗屬性目標額外追加 " + ssUndeadAdd + " 點念屬性傷害！", "log-skill");
              }
            }
          }
          // MG1-D. 火狩開啟期間：火屬性魔法傷害額外 +8%
          if (msg.includes("施放") && (msg.includes("火箭術") || msg.includes("火球術") || msg.includes("隕石術") || msg.includes("碧血隕石") || msg.includes("地獄火焰")) && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.sight || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.08);
            }
          }
          // MG1-E. 受擊防禦系統：暗之障壁 (safety_wall 80%格擋限次) ➔ 火焰之壁 (fire_wall 反傷+45%擊退硬直) ➔ 能量外套 (energy_coat 5階動態SP減傷)
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs) {
            const nowMg1 = Date.now();
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              let curHit = parseInt(mHit[1], 10);
              // 1) 暗之障壁：80% 機率完全格擋近戰物理攻擊（最多格擋 1+Lv 次）
              if ((c.activeBuffs.safety_wall || 0) > nowMg1 && curHit > 0) {
                const swLvMg = Math.max(1, (c.skills && c.skills.safety_wall) || 5);
                if (c._swBlocksLeft === undefined || c._swBlocksLeft <= 0) c._swBlocksLeft = 1 + swLvMg;
                if (Math.random() < 0.80) {
                  c._swBlocksLeft--;
                  c.hp = Math.min(st.maxHp, c.hp + curHit);
                  if (c._swBlocksLeft <= 0) delete c.activeBuffs.safety_wall;
                  return origAddLogCombat(idx, "🔮 《暗之障壁》念力結界完全格擋了【" + mob.name + "】的攻擊（傷害 0，剩餘 " + Math.max(0, c._swBlocksLeft) + " 次）！", "log-skill");
                }
              }
              // 2) 火焰之壁：反彈 50%×Lv MATK 火傷，並有 45% 機率擊退硬直 1.5 秒
              if ((c.activeBuffs.fire_wall || 0) > nowMg1 && curHit > 0) {
                const fwLv = Math.max(1, (c.skills && c.skills.fire_wall) || 5);
                const fwDmg = Math.max(1, Math.floor((st.matk || 10) * (0.50 * fwLv)));
                mob.curHp -= fwDmg;
                if (Math.random() < 0.45) {
                  mob._stunUntil = Math.max(mob._stunUntil || 0, nowMg1 + 1500);
                  origAddLogCombat(idx, "🔥 《火焰之壁》烈焰灼燒【" + mob.name + "】造成 " + fwDmg + " 點火傷並將其擊退硬直 (1.5秒)！", "log-skill");
                } else {
                  origAddLogCombat(idx, "🔥 《火焰之壁》烈焰灼燒【" + mob.name + "】造成 " + fwDmg + " 點火屬性反傷！", "log-skill");
                }
              }
              // 3) 能量外套：依當前 SP 比例減免 6%~30% 全傷害，並消耗 1% MaxSP
              if ((c.activeBuffs.energy_coat || 0) > nowMg1 && curHit > 0 && (c.sp || 0) > 0) {
                const spRatio = (c.sp || 0) / Math.max(1, st.maxSp || 50);
                let ecReduce = 0.06;
                if (spRatio > 0.80) ecReduce = 0.30;
                else if (spRatio > 0.60) ecReduce = 0.24;
                else if (spRatio > 0.40) ecReduce = 0.18;
                else if (spRatio > 0.20) ecReduce = 0.12;
                const savedHp = Math.max(1, Math.floor(curHit * ecReduce));
                const spDrain = Math.max(1, Math.floor((st.maxSp || 50) * 0.01));
                c.hp = Math.min(st.maxHp, c.hp + savedHp);
                c.sp = Math.max(0, (c.sp || 0) - spDrain);
              }
            }
          }
          // === 巫師（二轉）＆ 超魔導師（轉生）實戰機制 ===
          // WZ2-A. 火之獵殺（45% 擊退硬直 1.5 秒）& 火柱攻擊（追加 INT×8 無視魔防真實火傷 + 灼燒 10 秒）
          if (msg.includes("施放") && msg.includes("火之獵殺") && msg.includes("造成") && Math.random() < 0.45) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "🔥 《火之獵殺》火彈齊射將【" + mob.name + "】向後擊退硬直 (1.5秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("火柱攻擊") && msg.includes("造成")) {
            const cIntFp = (c.stats && c.stats.INT) || 1;
            const fpTrue = cIntFp * 8;
            mob.curHp -= fpTrue;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= fpTrue; });
            }
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 10000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.matk || 10) * 0.30));
            origAddLogCombat(idx, "🌋 《火柱攻擊》地火噴湧！全場追加 " + fpTrue + " 點無視魔防火傷並使敵人持續灼燒 (10秒)！", "log-skill");
          }
          // WZ2-B. 隕石術（45% 暈眩 2.5 秒）/ 雷鳴術（45% 擊退 1.5 秒）/ 怒雷強擊（45% 致盲 8 秒）
          if (msg.includes("施放") && msg.includes("隕石術") && !msg.includes("碧血") && msg.includes("造成") && Math.random() < 0.45) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2500);
            origAddLogCombat(idx, "☄️ 《隕石術》巨岩墜擊震盪！【" + mob.name + "】陷入暈眩狀態 (2.5秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("雷鳴術") && msg.includes("造成") && Math.random() < 0.45) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "⚡ 《雷鳴術》十二連雷球將【" + mob.name + "】向後擊退硬直 (1.5秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("怒雷強擊") && msg.includes("造成") && Math.random() < 0.45) {
            mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
            origAddLogCombat(idx, "🌩️ 《怒雷強擊》刺眼雷光！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
          }
          // WZ2-C. 水球術（追加 INT×10 高壓水彈穿透傷）/ 霜凍之術（最高 65% 凍結 3.5 秒）/ 暴風雪（55% 凍結 3.5 秒）
          if (msg.includes("施放") && msg.includes("水球術") && msg.includes("造成")) {
            const cIntWb = (c.stats && c.stats.INT) || 1;
            const wbTrue = cIntWb * 10;
            mob.curHp -= wbTrue;
            origAddLogCombat(idx, "💧 《水球術》高壓水彈連轟！追加 " + wbTrue + " 點穿透水傷！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("霜凍之術") && msg.includes("造成")) {
            const fnLv = (c.skills && c.skills.frost_nova) || 1;
            if (Math.random() * 100 < (35 + fnLv * 3)) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3500);
              mob._frozenUntil = Date.now() + 3500;
              origAddLogCombat(idx, "❄️ 《霜凍之術》寒環凍結！【" + mob.name + "】陷入冰凍狀態 (3.5秒，風屬性魔法 +35%)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("暴風雪") && msg.includes("造成") && Math.random() < 0.55) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3500);
            mob._frozenUntil = Date.now() + 3500;
            origAddLogCombat(idx, "🌨️ 《暴風雪》極寒冰封全場！【" + mob.name + "】陷入冰凍狀態 (3.5秒，風屬性魔法 +35%)！", "log-skill");
          }
          // WZ2-D. 泥沼地 Debuff（怪物攻擊 25% 揮空且降攻 15%）& 火狩之擊護身火球反擊（250% MATK + 45% 擊退）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成")) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if (mob._debuffs && (mob._debuffs.quagmire || 0) > Date.now()) {
                if (Math.random() < 0.25) {
                  c.hp = Math.min(st.maxHp, c.hp + rawHit);
                  return origAddLogCombat(idx, "🟫 《泥沼地》泥濘減速！【" + mob.name + "】動作遲緩攻擊揮空了 (Miss)！", "log-sys");
                } else {
                  c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.15));
                }
              }
              if (c.activeBuffs && (c.activeBuffs.sight_blaster || 0) > Date.now()) {
                const sbDmg = Math.max(1, Math.floor((st.matk || 10) * 2.5));
                mob.curHp -= sbDmg;
                if (Math.random() < 0.45) {
                  mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
                  origAddLogCombat(idx, "🔥 《火狩之擊》護身火球彈開【" + mob.name + "】造成 " + sbDmg + " 點火傷並擊退硬直 (1.5秒)！", "log-skill");
                } else {
                  origAddLogCombat(idx, "🔥 《火狩之擊》護身火球反擊【" + mob.name + "】造成 " + sbDmg + " 點火屬性傷害！", "log-skill");
                }
              }
            }
          }
          // HW2-A. 念力連擊（念/不死系+25% + 45%詛咒降攻15% 10秒）& 重力原野（INT×14 無視魔防真傷 + 50%定身2秒）
          if (msg.includes("施放") && msg.includes("念力連擊") && msg.includes("造成")) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg && /殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道|闇●|黑暗|波利|幽靈波利|惡魔波利/.test(mob.name || "")) {
              const nvAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
              mob.curHp -= nvAdd;
              if (Array.isArray(mob._packMobs)) {
                mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= nvAdd; });
              }
            }
            if (Math.random() < 0.45) {
              mob._tarotWeakAtkUntil = Math.max(mob._tarotWeakAtkUntil || 0, Date.now() + 10000);
              origAddLogCombat(idx, "🔮 《念力連擊》念動力詛咒！【" + mob.name + "】陷入詛咒狀態，攻擊力下降 15% (10秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("重力原野") && msg.includes("造成")) {
            if ((state.zeny || 0) >= 400) state.zeny -= 400;
            const cIntGf = (c.stats && c.stats.INT) || 1;
            const gfTrue = cIntGf * 14;
            mob.curHp -= gfTrue;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= gfTrue; });
            }
            if (Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "🌌 《重力原野》超高重力壓制！全場追加 " + gfTrue + " 點無視魔防真傷並定身敵人 (2秒)！", "log-skill");
            } else {
              origAddLogCombat(idx, "🌌 《重力原野》超高重力場！全場額外追加 " + gfTrue + " 點無視魔防真實重力傷害！", "log-skill");
            }
          }
          // HW2-B. 吸魂術 (soul_drain)：擊倒魔物時吸收靈魂恢復 20 + 8×Lv SP
          if (msg.includes("擊倒") && c.skills && c.skills.soul_drain > 0 && !mob._soulDrained) {
            mob._soulDrained = true;
            const sdLv = c.skills.soul_drain || 1;
            const spRecover = 20 + sdLv * 8;
            c.sp = Math.min(st.maxSp, (c.sp || 0) + spRecover);
            origAddLogCombat(idx, "👻 《吸魂術》吸收【" + mob.name + "】的靈魂魔力！恢復 +" + spRecover + " SP！", "log-skill");
          }
          // === 咒術士（三轉）實戰機制 ===
          // WL3-A. 四大元素球體自動協同飛射（開啟任一召喚球體期間，普攻或施放魔法 35% 機率追加 INT×10 元素傷害）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs) {
            const nowOrb = Date.now();
            const hasFireOrb = (c.activeBuffs.summon_fire_ball || 0) > nowOrb;
            const hasLightOrb = (c.activeBuffs.summon_lightning_ball || 0) > nowOrb;
            const hasWaterOrb = (c.activeBuffs.summon_water_ball || 0) > nowOrb;
            const hasStoneOrb = (c.activeBuffs.summon_stone || 0) > nowOrb;
            const orbCount = (hasFireOrb ? 1 : 0) + (hasLightOrb ? 1 : 0) + (hasWaterOrb ? 1 : 0) + (hasStoneOrb ? 1 : 0);
            if (orbCount > 0 && Math.random() < 0.35) {
              const cIntOrb = (c.stats && c.stats.INT) || 1;
              const orbDmg = cIntOrb * 10 * orbCount;
              mob.curHp -= orbDmg;
              origAddLogCombat(idx, "🔮 【元素魔力球飛射】(" + orbCount + "系共鳴) 自動轟出 " + orbDmg + " 點無視魔防元素傷害！", "log-skill");
            }
          }
          // WL3-B. 碧血隕石（召喚火焰球+25% + 50%暈眩2.5秒）/ 地獄火焰（灼燒12秒）/ 毀滅彗星（魔法易傷+20% 12秒）
          if (msg.includes("施放") && msg.includes("碧血隕石") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_fire_ball || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const fbBoost = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= fbBoost;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= fbBoost; });
                }
              }
            }
            if (Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2500);
              origAddLogCombat(idx, "☄️ 《碧血隕石》赤紅衝擊波！【" + mob.name + "】陷入暈眩狀態 (2.5秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("地獄火焰") && msg.includes("造成")) {
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.matk || 10) * 0.35));
            origAddLogCombat(idx, "🔥 《地獄火焰》暗影業火焚身！【" + mob.name + "】陷入持續灼燒扣血 (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("毀滅彗星") && msg.includes("造成")) {
            mob._cometVulnUntil = Date.now() + 12000;
            origAddLogCombat(idx, "🌌 《毀滅彗星》星界輻射烙印！【" + mob.name + "】承受所有魔法傷害 +20% (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("造成") && mob._cometVulnUntil && mob._cometVulnUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }
          // WL3-C. 連鎖電擊（召喚雷電球+25%）/ 寒冰濃霧（冰結狀態 12秒）/ 凍僵術（召喚水球或冰結+25% + 65%凍結3.5秒）
          if (msg.includes("施放") && msg.includes("連鎖電擊") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_lightning_ball || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const lbBoost = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= lbBoost;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= lbBoost; });
                }
              }
            }
          }
          if (msg.includes("施放") && msg.includes("寒冰濃霧") && msg.includes("造成")) {
            mob._frostMistyUntil = Date.now() + 12000;
            origAddLogCombat(idx, "🌫️ 《寒冰濃霧》極寒冰結領域！【" + mob.name + "】降攻 15% 且承受水/風魔法傷害 +20% (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && (msg.includes("凍僵術") || msg.includes("連鎖電擊") || msg.includes("暴風雪") || msg.includes("冰晶之雨") || msg.includes("晶鑽衝擊") || msg.includes("毀滅颶風") || msg.includes("鑽石風暴") || msg.includes("雷霆大地")) && msg.includes("造成")) {
            if (mob._frostMistyUntil && mob._frostMistyUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const fmAdd = Math.floor(parseInt(mDmg[1], 10) * 0.20);
                mob.curHp -= fmAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= fmAdd; });
                }
              }
            }
          }
          if (msg.includes("施放") && msg.includes("凍僵術") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_water_ball || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const wbBoost = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= wbBoost;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= wbBoost; });
                }
              }
            }
            if (Math.random() < 0.65) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3500);
              mob._frozenUntil = Date.now() + 3500;
              origAddLogCombat(idx, "🧊 《凍僵術》絕對零度冰封！【" + mob.name + "】陷入冰凍狀態 (3.5秒，風屬性魔法 +35%)！", "log-skill");
            }
          }
          // WL3-D. 石化詛咒（65% 石化4秒）/ 大地扭曲（召喚石塊+25% + 50%破武降攻20%）/ 深淵沼地 Debuff（30%揮空+易傷15%）
          if (msg.includes("施放") && msg.includes("石化詛咒") && Math.random() < 0.65) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 4000);
            mob._petrifiedUntil = Date.now() + 4000;
            origAddLogCombat(idx, "🗿 《石化詛咒》範圍石化魔眼！【" + mob.name + "】陷入石化定身 (4秒，火屬性魔法 +35%)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("大地扭曲") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_stone || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const stBoost = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= stBoost;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= stBoost; });
                }
              }
            }
            if (Math.random() < 0.50) {
              mob._weaponBrokenUntil = Math.max(mob._weaponBrokenUntil || 0, Date.now() + 12000);
              origAddLogCombat(idx, "🌍 《大地扭曲》地殼劇烈翻湧！【" + mob.name + "】武器震落，攻擊力下降 20% (12秒)！", "log-skill");
            }
          }
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成")) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if (mob._frostMistyUntil && mob._frostMistyUntil > Date.now()) {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.15));
              }
              if (mob._debuffs && (mob._debuffs.marsh_of_abyss || 0) > Date.now()) {
                if (Math.random() < 0.30) {
                  c.hp = Math.min(st.maxHp, c.hp + rawHit);
                  return origAddLogCombat(idx, "🌑 《深淵沼地》深淵泥淖吞噬！【" + mob.name + "】動作遲緩攻擊揮空了 (Miss)！", "log-sys");
                }
              }
              if (mob._stasisUntil && mob._stasisUntil > Date.now()) {
                if (Math.random() < 0.30) {
                  c.hp = Math.min(st.maxHp, c.hp + rawHit);
                  return origAddLogCombat(idx, "🔇 《魔力凍結》禁制領域發動！【" + mob.name + "】魔力被封印無法攻擊！", "log-sys");
                } else {
                  c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.25));
                }
              }
            }
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs && (mob._debuffs.marsh_of_abyss || 0) > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.15);
          }
          // WL3-E. 屬性漩渦（開啟任一元素球體再 +35% 四元素爆發）/ 釋放（受《魔法保存》每級+6%增幅）/ 吸星大法（回復 +20% MaxHP）
          if (msg.includes("施放") && msg.includes("屬性漩渦") && msg.includes("造成")) {
            const nowTv = Date.now();
            const hasAnyOrb = c.activeBuffs && ((c.activeBuffs.summon_fire_ball || 0) > nowTv || (c.activeBuffs.summon_lightning_ball || 0) > nowTv || (c.activeBuffs.summon_water_ball || 0) > nowTv || (c.activeBuffs.summon_stone || 0) > nowTv);
            if (hasAnyOrb) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const tvAdd = Math.floor(parseInt(mDmg[1], 10) * 0.35);
                mob.curHp -= tvAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= tvAdd; });
                }
                origAddLogCombat(idx, "🌀 《屬性漩渦》引爆環繞元素魔力球！全場額外追加 " + tvAdd + " 點四元素毀滅核爆！", "log-skill");
              }
            }
          }
          if (msg.includes("施放") && msg.includes("《釋放》") && msg.includes("造成") && c.skills && c.skills.preserve_magic_wl > 0) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const relAdd = Math.floor(parseInt(mDmg[1], 10) * (c.skills.preserve_magic_wl * 0.06));
              mob.curHp -= relAdd;
              origAddLogCombat(idx, "📖 《魔法保存》解放儲存魔導書威力！額外追加 " + relAdd + " 點奧術傷害！", "log-skill");
            }
          }
if (msg.includes("施放") && msg.includes("吸星大法") && msg.includes("造成")) {
const dlHeal = Math.max(80, Math.floor((st.maxHp || 100) * 0.20));
c.hp = Math.min(st.maxHp, c.hp + dlHeal);
origAddLogCombat(idx, "🩸 《吸星大法》吸取敵人生命能量！自身恢復 +" + dlHeal + " HP！", "log-heal");
}
// WL3-F. 魔力凍結 (stasis 全場沉默降攻25%+30%封印) / 白色監獄（定身3秒+念屬性雙倍 200% 傷害）/ 靈魂爆炸（念/不死+30%+白色監獄雙倍）
if (msg.includes("施放") && msg.includes("魔力凍結") && msg.includes("造成")) {
mob._stasisUntil = Date.now() + 10000;
origAddLogCombat(idx, "🔇 《魔力凍結》全場魔力禁制領域展開！【" + mob.name + "】降攻 25% 且 30% 機率無法攻擊 (10秒)！", "log-skill");
}
if (msg.includes("施放") && msg.includes("白色監獄")) {
mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
mob._whiteImprisonUntil = Date.now() + 4000;
origAddLogCombat(idx, "🧊 《白色監獄》念動力牢籠封印！【" + mob.name + "】定身無法行動 (3秒，念屬性魔法造成雙倍 200% 傷害)！", "log-skill");
}
if (msg.includes("施放") && (msg.includes("靈魂爆炸") || msg.includes("念力連擊") || msg.includes("心靈爆破") || msg.includes("聖靈召喚") || msg.includes("靈魂連彈")) && msg.includes("造成")) {
const mDmg = msg.match(/造成 (\d+)/);
if (mDmg) {
const basePsi = parseInt(mDmg[1], 10);
let psiExtra = 0;
const isInPrison = mob._whiteImprisonUntil && mob._whiteImprisonUntil > Date.now();
if (isInPrison) {
psiExtra += basePsi; // 白色監獄內念屬性雙倍（200%）
}
if (msg.includes("靈魂爆炸") && /殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道|闇●|黑暗|波利|幽靈波利|惡魔波利/.test(mob.name || "")) {
psiExtra += Math.floor(basePsi * 0.30);
}
if (psiExtra > 0) {
mob.curHp -= psiExtra;
if (msg.includes("靈魂爆炸") && Array.isArray(mob._packMobs)) {
mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= psiExtra; });
}
                if (isInPrison) {
                  origAddLogCombat(idx, "💥 《白色監獄共鳴》念力引爆牢籠！追加雙倍毀滅傷害 +" + psiExtra + " 點！", "log-skill");
                }
              }
            }
          }
          // === 大魔導士／禁咒魔導士（四轉）實戰機制 ===
          // AM4-A. 魔力巔峰開啟期間，所有四轉元素大招額外 +25% 爆發（星際突襲再 +30%）
          if (msg.includes("施放") && (msg.includes("豔紅魔矢") || msg.includes("萬紫千紅") || msg.includes("水晶波爆") || msg.includes("毀滅颶風") || msg.includes("震裂術") || msg.includes("星際突襲")) && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.climax || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const isAstral = msg.includes("星際突襲");
                const climaxAdd = Math.floor(parseInt(mDmg[1], 10) * (isAstral ? 0.30 : 0.25));
                mob.curHp -= climaxAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= climaxAdd; });
                }
                origAddLogCombat(idx, "🌟 《魔力巔峰》極限共鳴！全場額外追加 " + climaxAdd + " 點禁咒爆發傷害！", "log-skill");
              }
            }
          }
          // AM4-B. 靈魂連擊（白色監獄雙倍）/ 致命放射（魔法易傷 +25% 12秒）/ 神秘幻象（60% 黑暗致盲 8秒）
          if (msg.includes("施放") && msg.includes("靈魂連擊") && msg.includes("造成")) {
            if (mob._whiteImprisonUntil && mob._whiteImprisonUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const svDouble = parseInt(mDmg[1], 10);
                mob.curHp -= svDouble;
                origAddLogCombat(idx, "💥 《靈魂連擊》貫穿白色監獄！追加雙倍念力傷害 +" + svDouble + " 點！", "log-skill");
              }
            }
          }
          if (msg.includes("施放") && msg.includes("致命放射") && msg.includes("造成")) {
            mob._deadlyProjUntil = Date.now() + 12000;
            origAddLogCombat(idx, "🔮 《致命放射》魔力抗性瓦解！【" + mob.name + "】承受所有魔法傷害 +25% (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("造成") && mob._deadlyProjUntil && mob._deadlyProjUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.25);
          }
          if (msg.includes("施放") && msg.includes("神秘幻象") && msg.includes("造成") && Math.random() < 0.60) {
            mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
            origAddLogCombat(idx, "🌑 《神秘幻象》深淵幻影吞噬！【" + mob.name + "】陷入黑暗致盲狀態 (8秒)！", "log-skill");
          }
          // AM4-C. 火系（焰火之徑／萬紫千紅：烈焰灼燒 12秒）
          if (msg.includes("施放") && (msg.includes("焰火之徑") || msg.includes("萬紫千紅")) && msg.includes("造成")) {
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.matk || 10) * 0.35));
            origAddLogCombat(idx, "🔥 《" + (msg.includes("萬紫千紅") ? "萬紫千紅" : "焰火之徑") + "》花海業火焚身！【" + mob.name + "】陷入持續灼燒扣血 (12秒)！", "log-skill");
          }
          // AM4-D. 水系（冰晶之雨：冰結狀態 12秒 / 冰刃斬擊：65% 凍結 3.5秒）
          if (msg.includes("施放") && msg.includes("冰晶之雨") && msg.includes("造成")) {
            mob._frostMistyUntil = Math.max(mob._frostMistyUntil || 0, Date.now() + 12000);
            origAddLogCombat(idx, "❄️ 《冰晶之雨》極寒冰結領域！【" + mob.name + "】降攻 15% 且水/風魔法傷害 +20% (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("冰刃斬擊") && msg.includes("造成") && Math.random() < 0.65) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3500);
            mob._frozenUntil = Date.now() + 3500;
            origAddLogCombat(idx, "🧊 《冰刃斬擊》極凍斬裂！【" + mob.name + "】陷入冰凍狀態 (3.5秒，風屬性魔法 +35%)！", "log-skill");
          }
          // AM4-E. 風系（龍捲風暴：50% 捲飛硬直 1.5秒 / 暴風加農砲：對冰凍或冰結目標 +35% 導電爆發）
          if (msg.includes("施放") && msg.includes("龍捲風暴") && msg.includes("造成") && Math.random() < 0.50) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
            origAddLogCombat(idx, "🌪️ 《龍捲風暴》狂風捲飛【" + mob.name + "】，打斷攻勢硬直 (1.5秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("暴風加農砲") && msg.includes("造成")) {
            const isIceTarget = (mob._frozenUntil && mob._frozenUntil > Date.now()) || (mob._frostMistyUntil && mob._frostMistyUntil > Date.now());
            if (isIceTarget) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const scBoost = Math.floor(parseInt(mDmg[1], 10) * 0.35);
                mob.curHp -= scBoost;
                origAddLogCombat(idx, "⚡ 《暴風加農砲》高壓導電引爆冰霜！額外追加 " + scBoost + " 點雷暴傷害！", "log-skill");
              }
            }
          }
          // AM4-F. 地系（地層震動：50% 震落武器降攻 20% / 巨石降臨：60% 石化暈眩 3秒）
          if (msg.includes("施放") && msg.includes("地層震動") && msg.includes("造成") && Math.random() < 0.50) {
            mob._weaponBrokenUntil = Math.max(mob._weaponBrokenUntil || 0, Date.now() + 12000);
            origAddLogCombat(idx, "🌍 《地層震動》地脈崩裂！【" + mob.name + "】武器震落，攻擊力下降 20% (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("巨石降臨") && msg.includes("造成") && Math.random() < 0.60) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
            mob._petrifiedUntil = Date.now() + 3000;
            origAddLogCombat(idx, "🪨 《巨石降臨》巨岩重壓！【" + mob.name + "】陷入石化暈眩狀態 (3秒)！", "log-skill");
          }
          // === 賢者（二轉）＆ 智者（轉生）實戰機制 ===
          // SG2-A. 自動念咒 (hindsight)：開啟 Buff 期間普攻最高 35% 機率自動詠唱元素三箭追擊
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.hindsight || 0) > Date.now() && c.skills && c.skills.hindsight > 0) {
            const hsLv = c.skills.hindsight || 1;
            const hsChance = 15 + hsLv * 2;
            if (Math.random() * 100 < hsChance) {
              const hsDmg = Math.max(1, Math.floor((st.matk || 10) * (1.8 + hsLv * 0.25)));
              const boltNames = ["火箭術", "冰箭術", "雷擊術"];
              const pickBolt = boltNames[Math.floor(Math.random() * boltNames.length)];
              mob.curHp -= hsDmg;
              origAddLogCombat(idx, "📖 《自動念咒》自動詠唱 Lv." + hsLv + "《" + pickBolt + "》！追加 " + hsDmg + " 點無視魔防元素傷害！", "log-skill");
            }
          }
          // SG2-B. 念咒拆除 (spell_breaker)：立即恢復 +35 SP 並有 50% 機率打斷攻勢硬直 1.5 秒
          if (msg.includes("施放") && msg.includes("念咒拆除") && msg.includes("造成")) {
            c.sp = Math.min(st.maxSp, (c.sp || 0) + 35);
            if (Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 1500);
              origAddLogCombat(idx, "🔇 《念咒拆除》打斷詠唱並吸收 +35 SP，使【" + mob.name + "】陷入硬直 (1.5秒)！", "log-skill");
            } else {
              origAddLogCombat(idx, "💧 《念咒拆除》吸收魔力恢復 +35 SP！", "log-heal");
            }
          }
          // SG2-C. 龍知識 (dragonology)：對龍族魔物額外造成 +4%/級 傷害
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.skills && c.skills.dragonology > 0) {
            if (/龍|飛龍|地龍|火龍|水龍|風龍|龍蠅|德古拉|畢帝特|達納托斯/.test(mob.name || "")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * (c.skills.dragonology * 0.04));
            }
          }
          // SG2-D. 四大屬性附加 Buff（武器剋屬增傷 +15%）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs) {
            const nowElem = Date.now();
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseEl = parseInt(mDmg[1], 10);
              let elemAddPct = 0;
              if ((c.activeBuffs.flame_launcher || 0) > nowElem && /地|土|木|草|波利|殭屍|骷髏|木乃伊|蟲|植物/.test(mob.name || "")) elemAddPct += 0.15;
              if ((c.activeBuffs.frost_weapon || 0) > nowElem && /火|炎|烈焰|熔岩|九尾|火蜥蜴|伊夫利特/.test(mob.name || "")) elemAddPct += 0.15;
              if ((c.activeBuffs.seismic_weapon || 0) > nowElem && /風|雷|鳥|鷹|蜂|蝶|蜻蜓|獅鷲/.test(mob.name || "")) elemAddPct += 0.15;
              if ((c.activeBuffs.lightning_loader || 0) > nowElem && /水|冰|海|魚|蟹|蛙|人魚|海神|烏賊/.test(mob.name || "")) elemAddPct += 0.15;
              if (elemAddPct > 0) mob.curHp -= Math.floor(baseEl * elemAddPct);
            }
          }
          // SG2-E. 魔法懲罰(減傷15%+吸15SP) / 地屬性領域(減傷15%) / 薄霧牆(20%揮空Miss) / 魔法效果解除 Debuff
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成")) {
            const nowSgDef = Date.now();
            const mHit = msg.match(/(\d+)/);
            if (mHit) {
              const rawHit = parseInt(mHit[1], 10);
              if (c.activeBuffs && (c.activeBuffs.wall_of_fog || 0) > nowSgDef && Math.random() < 0.20) {
                c.hp = Math.min(st.maxHp, c.hp + rawHit);
                return origAddLogCombat(idx, "🌫️ 《薄霧牆》濃霧遮蔽視線！【" + mob.name + "】在迷霧中攻擊揮空了 (Miss)！", "log-sys");
              }
              if (c.activeBuffs && (c.activeBuffs.magic_rod || 0) > nowSgDef) {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.15));
                c.sp = Math.min(st.maxSp, (c.sp || 0) + 15);
              }
              if (c.activeBuffs && (c.activeBuffs.land_protector || 0) > nowSgDef) {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.15));
              }
              if (mob._debuffs && (mob._debuffs.dispel || 0) > nowSgDef) {
                c.hp = Math.min(st.maxHp, c.hp + Math.floor(rawHit * 0.20));
              }
            }
          }
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && mob._debuffs) {
            const nowSgDb = Date.now();
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) {
              const baseDb = parseInt(mDmg[1], 10);
              if ((mob._debuffs.dispel || 0) > nowSgDb) mob.curHp -= Math.floor(baseDb * 0.15);
              if (msg.includes("施放") && (mob._debuffs.elemental_change || 0) > nowSgDb) mob.curHp -= Math.floor(baseDb * 0.20);
            }
          }
          // PF2-A. 雙倍投擲 (double_casting)：開啟 Buff 期間施放單體元素魔法自動追加第二發齊射 (+40%+8%×Lv)
          if (msg.includes("施放") && (msg.includes("火箭術") || msg.includes("冰箭術") || msg.includes("雷擊術") || msg.includes("地震術") || msg.includes("水球術") || msg.includes("雷鳴術")) && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.double_casting || 0) > Date.now() && c.skills && c.skills.double_casting > 0) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const dcLv = c.skills.double_casting || 1;
                const dcAdd = Math.floor(parseInt(mDmg[1], 10) * (0.40 + dcLv * 0.08));
                mob.curHp -= dcAdd;
                origAddLogCombat(idx, "✨ 《雙倍投擲》雙重詠唱齊射！追加第二發元素魔法造成 " + dcAdd + " 點傷害！", "log-skill");
              }
            }
          }
          // PF2-B. 精神耗弱術 (soul_burn)：追加 INT×14 無視魔防精神爆破傷 + 50% 降攻 15% (10秒)
          if (msg.includes("施放") && msg.includes("精神耗弱術") && msg.includes("造成")) {
            const cIntSb = (c.stats && c.stats.INT) || 1;
            const sbTrue = cIntSb * 14;
            mob.curHp -= sbTrue;
            if (Math.random() < 0.50) {
              mob._tarotWeakAtkUntil = Math.max(mob._tarotWeakAtkUntil || 0, Date.now() + 10000);
              origAddLogCombat(idx, "🧠 《精神耗弱術》引爆精神魔力！追加 " + sbTrue + " 點無視魔防真傷並封印魔力降攻 15% (10秒)！", "log-skill");
            } else {
              origAddLogCombat(idx, "🧠 《精神耗弱術》精神波動衝擊！額外追加 " + sbTrue + " 點無視魔防真傷！", "log-skill");
            }
          }
          // PF2-C. 蜘蛛絲 (spider_web)：75% 機率定身 4 秒 + 火屬性魔法／攻擊傷害額外 +50%
          if (msg.includes("施放") && msg.includes("蜘蛛絲")) {
            if (Math.random() < 0.75) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 4000);
              mob._spiderWebUntil = Date.now() + 6000;
              origAddLogCombat(idx, "🕸️ 《蜘蛛絲》黏性蛛網束縛！【" + mob.name + "】定身無法動彈 (4秒，承受火屬性傷害 +50%)！", "log-skill");
            }
          }
                   if (msg.includes("施放") && (msg.includes("火箭術") || msg.includes("火球術") || msg.includes("隕石術") || msg.includes("火柱攻擊") || msg.includes("火之獵殺") || msg.includes("碧血隕石") || msg.includes("地獄火焰") || msg.includes("焰火之徑") || msg.includes("豔紅魔矢") || msg.includes("萬紫千紅") || msg.includes("烈焰燎原") || msg.includes("活性燃燒")) && msg.includes("造成")) {
            if (mob._spiderWebUntil && mob._spiderWebUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const webFireAdd = Math.floor(parseInt(mDmg[1], 10) * 0.50);
                mob.curHp -= webFireAdd;
                origAddLogCombat(idx, "🔥 《蜘蛛絲燃燒》烈焰點燃蛛網！對【" + mob.name + "】額外引爆 +50% 火屬性傷害 (" + webFireAdd + " 點)！", "log-skill");
              }
            }
          }
          // === 妖術師（三轉）實戰機制 ===
          // SR3-W1. 魔力拳 (spell_fist)：開啟 Buff 期間普攻額外追加 MATK×(1.4+0.15×Lv) 無視防禦元素拳擊傷
          if (msg.includes("攻擊【") && msg.includes("造成") && c.activeBuffs && (c.activeBuffs.spell_fist || 0) > Date.now() && c.skills && c.skills.spell_fist > 0) {
            const sfLv = c.skills.spell_fist || 1;
            const sfDmg = Math.max(1, Math.floor((st.matk || 10) * (1.4 + sfLv * 0.15)));
            mob.curHp -= sfDmg;
            origAddLogCombat(idx, "👊 《魔力拳》元素魔武連打！追加 " + sfDmg + " 點無視防禦元素拳擊傷害！", "log-skill");
          }
          // SR3-W2. 四大精靈王協同齊射（開啟任一精靈召喚期間，普攻或施放魔法 40% 機率自動追擊）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs) {
            const nowSp3 = Date.now();
            const hasAgni = (c.activeBuffs.summon_agni || 0) > nowSp3;
            const hasAqua = (c.activeBuffs.summon_aqua || 0) > nowSp3;
            const hasVentus = (c.activeBuffs.summon_ventus || 0) > nowSp3;
            const hasTera = (c.activeBuffs.summon_tera || 0) > nowSp3;
            const spCount = (hasAgni ? 1 : 0) + (hasAqua ? 1 : 0) + (hasVentus ? 1 : 0) + (hasTera ? 1 : 0);
            if (spCount > 0 && Math.random() < 0.40) {
              const scMult = 1 + ((c.skills && c.skills.spirit_control) || 0) * 0.15;
              const spDmg = Math.max(1, Math.floor((st.matk || 10) * 0.85 * spCount * scMult));
              mob.curHp -= spDmg;
              origAddLogCombat(idx, "✨ 【元素精靈王協戰】(" + spCount + "精靈共鳴) 轟出 " + spDmg + " 點無視防禦自然元素傷害！", "log-skill");
            }
          }
          // SR3-W3. 超自然波（INT×14 無視魔防念力波動 + 火精靈+25%）/ 鑽石星塵（水精靈+25% + 65%冰結12秒）
          if (msg.includes("施放") && msg.includes("超自然波") && msg.includes("造成")) {
            const cIntPw = (c.stats && c.stats.INT) || 1;
            let pwExtra = cIntPw * 14;
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg && c.activeBuffs && (c.activeBuffs.summon_agni || 0) > Date.now()) {
              pwExtra += Math.floor(parseInt(mDmg[1], 10) * 0.25);
            }
            mob.curHp -= pwExtra;
            if (Array.isArray(mob._packMobs)) {
              mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= pwExtra; });
            }
            origAddLogCombat(idx, "🌊 《超自然波》高頻念力震盪！全場額外追加 " + pwExtra + " 點無視魔防波動傷害！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("鑽石星塵") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_aqua || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const aqAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= aqAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= aqAdd; });
                }
              }
            }
            if (Math.random() < 0.65) {
              mob._frostMistyUntil = Math.max(mob._frostMistyUntil || 0, Date.now() + 12000);
              origAddLogCombat(idx, "❄️ 《鑽石星塵》極寒冰結暴風！【" + mob.name + "】陷入冰結狀態（降攻15%＋水/風魔傷+20%，12秒）！", "log-skill");
            }
          }
          // SR3-W4. 大地墳場（地精靈+25% + 65%出血12秒）/ 聖槍刺擊（風精靈+25% + 50%暈眩2秒）
          if (msg.includes("施放") && msg.includes("大地墳場") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_tera || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const teAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= teAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= teAdd; });
                }
              }
            }
            if (Math.random() < 0.65) {
              mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
              mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.matk || 10) * 0.35));
              origAddLogCombat(idx, "🪨 《大地墳場》地刺穿刺！【" + mob.name + "】陷入出血狀態 (12秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("聖槍刺擊") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_ventus || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const veAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= veAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= veAdd; });
                }
              }
            }
            if (Math.random() < 0.50) {
              mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
              origAddLogCombat(idx, "⚡ 《聖槍刺擊》天雷貫穿震懾！【" + mob.name + "】陷入暈眩狀態 (2秒)！", "log-skill");
            }
          }
          // SR3-W5. 雲殺（火精靈+25% + 重度中毒15秒）/ 劇毒猛擊（中毒目標+35%）/ 極限真空（75% 定身 3.5秒）
          if (msg.includes("施放") && msg.includes("雲殺") && msg.includes("造成")) {
            if (c.activeBuffs && (c.activeBuffs.summon_agni || 0) > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const ckAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= ckAdd;
                if (Array.isArray(mob._packMobs)) {
                  mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= ckAdd; });
                }
              }
            }
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 15000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor((st.matk || 10) * 0.35));
            origAddLogCombat(idx, "☠️ 《雲殺》劇毒烏雲籠罩！【" + mob.name + "】陷入重度中毒狀態 (15秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("劇毒猛擊") && msg.includes("造成")) {
            if (mob._poisonUntil && mob._poisonUntil > Date.now()) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const pbSorAdd = Math.floor(parseInt(mDmg[1], 10) * 0.35);
                mob.curHp -= pbSorAdd;
                origAddLogCombat(idx, "☣️ 《劇毒猛擊》引爆目標體內劇毒！額外追加 " + pbSorAdd + " 點猛毒爆發傷害！", "log-skill");
              }
            }
          }
          if (msg.includes("施放") && msg.includes("極限真空") && msg.includes("造成") && Math.random() < 0.75) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3500);
            origAddLogCombat(idx, "🌪️ 《極限真空》龍捲漩渦吸附！【" + mob.name + "】被吸入定身無法動彈 (3.5秒)！", "log-skill");
          }
          // SR3-W6. 精靈結界 (elemental_shield 30%減傷) & 極限空虛 Debuff（深層催眠定身4秒 + 魔法傷害+20%）
          if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成") && c.activeBuffs && (c.activeBuffs.elemental_shield || 0) > Date.now()) {
            const mHit = msg.match(/(\d+)/);
            if (mHit) c.hp = Math.min(st.maxHp, c.hp + Math.floor(parseInt(mHit[1], 10) * 0.30));
          }
          if (msg.includes("施放") && msg.includes("極限空虛")) {
            mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 4000);
            mob._arrulloUntil = Date.now() + 8000;
            origAddLogCombat(idx, "💤 《極限空虛》深層精神催眠！【" + mob.name + "】陷入沉睡定身 (4秒，承受所有魔法傷害 +20%)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("造成") && mob._arrulloUntil && mob._arrulloUntil > Date.now()) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg) mob.curHp -= Math.floor(parseInt(mDmg[1], 10) * 0.20);
          }
          // === 元素支配者（四轉）實戰機制 ===
          // EM4-A. 五大上級精靈王協同齊射（開啟任一上級精靈召喚期間，普攻或施放魔法 45% 機率自動追擊）
          if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成") && c.activeBuffs) {
            const nowEm4 = Date.now();
            const hasArdor = (c.activeBuffs.summon_ardor || 0) > nowEm4;
            const hasDiluvio = (c.activeBuffs.summon_diluvio || 0) > nowEm4;
            const hasProcella = (c.activeBuffs.summon_procella || 0) > nowEm4;
            const hasTerremotus = (c.activeBuffs.summon_terremotus || 0) > nowEm4;
            const hasSerpens = (c.activeBuffs.summon_serpens || 0) > nowEm4;
            const advSpCount = (hasArdor ? 1 : 0) + (hasDiluvio ? 1 : 0) + (hasProcella ? 1 : 0) + (hasTerremotus ? 1 : 0) + (hasSerpens ? 1 : 0);
            if (advSpCount > 0 && Math.random() < 0.45) {
              const advMult = 1 + ((c.skills && c.skills.elemental_spirit_mastery) || 0) * 0.15;
              const advDmg = Math.max(1, Math.floor((st.matk || 10) * 1.45 * advSpCount * advMult));
              mob.curHp -= advDmg;
              origAddLogCombat(idx, "👑 【上級精靈王神威齊射】(" + advSpCount + "柱上級精靈共鳴) 轟出 " + advDmg + " 點無視防禦毀滅元素傷害！", "log-skill");
            }
          }
          // EM4-B. 活性燃燒 (activity_burn)：恢復 +80 SP 並持續灼燒扣血 12 秒
          if (msg.includes("施放") && msg.includes("活性燃燒") && msg.includes("造成")) {
            c.sp = Math.min(st.maxSp, (c.sp || 0) + 80);
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.matk || 10) * 0.35));
            origAddLogCombat(idx, "🔥 《活性燃燒》引爆目標魔力恢復 +80 SP，並使【" + mob.name + "】陷入魔力灼燒狀態 (12秒)！", "log-skill");
          }
          // EM4-C. 五大元素大禁咒（烈焰燎原 / 雷霆大地 / 鑽石風暴 / 大地驅動 / 劇毒沼澤）與對應精靈共鳴
          if (msg.includes("施放") && msg.includes("烈焰燎原") && msg.includes("造成")) {
            const hasFireSp = c.activeBuffs && ((c.activeBuffs.summon_ardor || 0) > Date.now() || (c.activeBuffs.summon_agni || 0) > Date.now());
            if (hasFireSp) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const fAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= fAdd;
                if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= fAdd; });
              }
            }
            mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
            mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor((st.matk || 10) * 0.40));
            origAddLogCombat(idx, "🌋 《烈焰燎原》火精靈王降下滅世火海！【" + mob.name + "】陷入烈焰灼燒 (12秒)！", "log-skill");
          }
          if (msg.includes("施放") && msg.includes("雷霆大地") && msg.includes("造成")) {
            const hasWindSp = c.activeBuffs && ((c.activeBuffs.summon_procella || 0) > Date.now() || (c.activeBuffs.summon_ventus || 0) > Date.now());
            if (hasWindSp) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const wAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= wAdd;
                if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= wAdd; });
              }
            }
          }
          if (msg.includes("施放") && msg.includes("鑽石風暴") && msg.includes("造成")) {
            const hasWaterSp = c.activeBuffs && ((c.activeBuffs.summon_diluvio || 0) > Date.now() || (c.activeBuffs.summon_aqua || 0) > Date.now());
            if (hasWaterSp) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const waAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= waAdd;
                if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= waAdd; });
              }
            }
            if (Math.random() < 0.70) {
              mob._frostMistyUntil = Math.max(mob._frostMistyUntil || 0, Date.now() + 12000);
              origAddLogCombat(idx, "❄️ 《鑽石風暴》水精靈王極寒風暴！【" + mob.name + "】陷入冰結狀態 (12秒，水/風魔法 +20%)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("大地驅動") && msg.includes("造成")) {
            const hasEarthSp = c.activeBuffs && ((c.activeBuffs.summon_terremotus || 0) > Date.now() || (c.activeBuffs.summon_tera || 0) > Date.now());
            if (hasEarthSp) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const eAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= eAdd;
                if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= eAdd; });
              }
            }
            if (Math.random() < 0.60) {
              mob._weaponBrokenUntil = Math.max(mob._weaponBrokenUntil || 0, Date.now() + 12000);
              origAddLogCombat(idx, "🌍 《大地驅動》地精靈王撼動地脈！【" + mob.name + "】武器震落，攻擊力下降 20% (12秒)！", "log-skill");
            }
          }
          if (msg.includes("施放") && msg.includes("劇毒沼澤") && msg.includes("造成")) {
            const hasPoisonSp = c.activeBuffs && (c.activeBuffs.summon_serpens || 0) > Date.now();
            if (hasPoisonSp) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const pAdd = Math.floor(parseInt(mDmg[1], 10) * 0.25);
                mob.curHp -= pAdd;
                if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= pAdd; });
              }
            }
            mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 15000);
            mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor((st.matk || 10) * 0.40));
            mob._acidZoneUntil = Math.max(mob._acidZoneUntil || 0, Date.now() + 12000);
            origAddLogCombat(idx, "☠️ 《劇毒沼澤》毒精靈王深淵毒沼！【" + mob.name + "】陷入重度中毒並護甲腐蝕易傷 20% (12秒)！", "log-skill");
          }
          // EM4-D. 元素爆裂 (elemental_buster)：開啟任一上級精靈召喚全場再 +30% 終極元素核爆
          if (msg.includes("施放") && msg.includes("元素爆裂") && msg.includes("造成")) {
            const nowEb = Date.now();
            const hasAnyAdvSp = c.activeBuffs && ((c.activeBuffs.summon_ardor || 0) > nowEb || (c.activeBuffs.summon_diluvio || 0) > nowEb || (c.activeBuffs.summon_procella || 0) > nowEb || (c.activeBuffs.summon_terremotus || 0) > nowEb || (c.activeBuffs.summon_serpens || 0) > nowEb);
            if (hasAnyAdvSp) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const ebAdd = Math.floor(parseInt(mDmg[1], 10) * 0.30);
                mob.curHp -= ebAdd;
                if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= ebAdd; });
                origAddLogCombat(idx, "🌟 《元素爆裂》五大上級精靈本源共鳴！全場額外追加 " + ebAdd + " 點毀天滅地元素核爆！", "log-skill");
              }
            }
          }

          if (_isDeal && st) {
            const mDmgSetB = msg.match(/造成 (\d+)/);
            if (mDmgSetB) {
              const baseSetD = parseInt(mDmgSetB[1], 10);
              const isMagSet = _isMagicSkillMessage(msg);

              let setMultAdd = st._setAllDmgPct || 0;
              if (st._setBossDmgPct && (mob.name || "").includes("MVP") && !isMagSet) {
                setMultAdd += st._setBossDmgPct;
              }
              if (msg.includes("施放")) {
                setMultAdd += isMagSet ? (st._setMagicPct || 0) : (st._setPhysPct || 0);
              }

              if (setMultAdd > 0) {
                const setExtraDmg = Math.floor(baseSetD * setMultAdd);
                if (setExtraDmg > 0) {
                  mob.curHp -= setExtraDmg;
                  const isAoeSet = AOE_SKILL_NAMES.some(function (skN) { return msg.includes("《" + skN + "》") || msg.includes("【" + skN + "】"); });
                  if (isAoeSet && Array.isArray(mob._packMobs)) {
                    mob._packMobs.forEach(function (pm) { if (pm.curHp > 0) pm.curHp -= setExtraDmg; });
                  }
                }
              }
            }
          }
          if (msg.includes("飲用【紅色藥水】") && st.healMult > 1) {
            const exHeal = Math.floor(120 * (st.healMult - 1));
            c.hp = Math.min(st.maxHp, c.hp + exHeal);
            msg += " (VIT加成額外 +" + exHeal + " HP)";
          }

        }
      } catch (e) {}
      return origAddLogCombat(idx, msg, cls);
    };
    addLog._combatCritPatched = true;
  }


setInterval(function () {
        try {
          if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
          const nowT = Date.now();
          state.chars.forEach(function (c, idx) {
            if (!c || (c.hp || 0) <= 0) return;
            const st = typeof getStats === "function" ? getStats(c) : null;
            if (!st) return;
            if (c.skills && c.skills.moving_hp_rec > 0 && c.hp < st.maxHp) {
              c.hp = Math.min(st.maxHp, c.hp + 8);
            }
            if (c.activeBuffs && (c.activeBuffs.relax || 0) > nowT && c.hp < st.maxHp) {
              c.hp = Math.min(st.maxHp, c.hp + 35);
            }
            if (c.skills && c.skills.gangster_paradise > 0 && c.hp < st.maxHp && (c.partyId || 0) > 0) {
              const ROGUE_JOBS_HP = ["rogue", "stalker", "shadow_chaser", "abyss_chaser"];
              const rCnt = state.chars.filter(function (m) { return m && m.partyId === c.partyId && (m.hp || 0) > 0 && ROGUE_JOBS_HP.includes(m.job); }).length;
              if (rCnt >= 2) c.hp = Math.min(st.maxHp, c.hp + 15);
            }
            if (c.activeBuffs && (c.activeBuffs.gospel || 0) > nowT && c.hp < st.maxHp) {
              const gLv = Math.max(1, (c.skills && c.skills.gospel) || 5);
              c.hp = Math.min(st.maxHp, c.hp + gLv * 15);
            }
if (c.activeBuffs && (c.activeBuffs.apple_of_idun || 0) > nowT && c.hp < st.maxHp) {
  const apMeta = (c._buffMeta && c._buffMeta.apple_of_idun) || null;
  const apLv = apMeta ? apMeta.lv : Math.max(1, (c.skills && c.skills.apple_of_idun) || 8);
  const apVit = (apMeta && apMeta.stats) ? (apMeta.stats.VIT || 1) : ((c.stats && c.stats.VIT) || 1);
  c.hp = Math.min(st.maxHp, c.hp + apLv * 12 + Math.floor(apVit / 5));
}

            if (c.activeBuffs && (c.activeBuffs.circle_of_nature || 0) > nowT && c.hp < st.maxHp) {
              const cnLv = Math.max(1, (c.skills && c.skills.circle_of_nature) || 5);
              c.hp = Math.min(st.maxHp, c.hp + cnLv * 15);
            }
            if (c.activeBuffs && (c.activeBuffs.renovatio || 0) > nowT && c.hp < st.maxHp) {
              const renHeal = Math.max(15, Math.floor((st.maxHp || 100) * 0.02));
              c.hp = Math.min(st.maxHp, c.hp + renHeal);
            }
            if (c.activeBuffs && (c.activeBuffs.mediale_votum || 0) > nowT && c.hp < st.maxHp) {
              const mvLv = Math.max(1, (c.skills && c.skills.mediale_votum) || 5);
              const mvHeal = Math.max(25, Math.floor((st.maxHp || 100) * (mvLv * 0.01)));
              c.hp = Math.min(st.maxHp, c.hp + mvHeal);
            }
            if (c.activeBuffs && (c.activeBuffs.warmer || 0) > nowT && c.hp < st.maxHp) {
              const wmLv = Math.max(1, (c.skills && c.skills.warmer) || 5);
              const wmHeal = Math.max(20, Math.floor((st.maxHp || 100) * (0.005 + wmLv * 0.005)));
              c.hp = Math.min(st.maxHp, c.hp + wmHeal);
            }

            if (c.activeBuffs && (c.activeBuffs.gentle_touch_revitalize || 0) > nowT && c.hp < st.maxHp) {
              const gtrLv = Math.max(1, (c.skills && c.skills.gentle_touch_revitalize) || 5);
              c.hp = Math.min(st.maxHp, c.hp + gtrLv * 20);
            }
            if (c.skills && ((c.skills.tk_peaceful_break || 0) > 0 || (c.skills.tk_happy_break || 0) > 0)) {
              if (!c._tkRestTick || nowT - c._tkRestTick >= 10000) {
                c._tkRestTick = nowT;
                if (c.skills.tk_peaceful_break > 0 && c.hp < st.maxHp) {
                  const pHeal = c.skills.tk_peaceful_break * 30 + ((c.stats && c.stats.VIT) || 1) * 2;
                  c.hp = Math.min(st.maxHp, c.hp + pHeal);
                }
                if (c.skills.tk_happy_break > 0 && (c.sp || 0) < st.maxSp) {
                  const hSp = c.skills.tk_happy_break * 3 + Math.floor((st.maxSp || 50) * 0.02);
                  c.sp = Math.min(st.maxSp, (c.sp || 0) + hSp);
                }
              }
            }

            if (c.activeBuffs && (c.activeBuffs.berserk || 0) > Date.now()) {
              const drain = Math.max(1, Math.floor(st.maxHp * 0.005));
              c.hp = Math.max(1, c.hp - drain);
            }
            if (c.activeBuffs && ((c.activeBuffs.edp || 0) > nowT || (c.activeBuffs.hallucination_drug || 0) > nowT) && c.hp > (st.maxHp || 100) * 0.15) {
              const edpDrain = Math.max(1, Math.floor(c.hp * 0.01));
              c.hp = Math.max(1, c.hp - edpDrain);
            }
            if (c.activeBuffs && ((c.activeBuffs.into_the_abyss || 0) > nowT || (c.activeBuffs.maelstrom || 0) > nowT) && (c.sp || 0) < st.maxSp) {
              c.sp = Math.min(st.maxSp, (c.sp || 0) + ((c.activeBuffs.into_the_abyss || 0) > nowT ? 8 : 5));
            }

            // === 怪物持續負面狀態每秒扣血（中毒 / 出血） ===
            const curMob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
            if (curMob && curMob.curHp > 1) {
              let dotTotal = 0;
              if (curMob._poisonUntil && curMob._poisonUntil > nowT) {
                dotTotal += Math.max(1, curMob._poisonDmg || 20);
              }
              if (curMob._bleedUntil && curMob._bleedUntil > nowT) {
                dotTotal += Math.max(1, curMob._bleedDmg || 30);
              }
              if (dotTotal > 0) {
                curMob.curHp = Math.max(1, curMob.curHp - dotTotal);
              }
            }
          });
        } catch (e) {}
      }, 1000);
            if (typeof giveExp === "function" && !giveExp._ensembleWrapped) {
        const origGiveExpEn = giveExp;
        giveExp = function (idx, bExp, jExp) {
          try {
            if (typeof state !== "undefined" && Array.isArray(state.chars) && state.chars[idx]) {
              const ch = state.chars[idx];
              const BARD_JOBS = ["bard", "clown", "minstrel", "troubadour"];
              const DANCER_JOBS = ["dancer", "gypsy", "wanderer", "trouvere"];
              const sq = ch.partyId || 0;
              const members = sq > 0 ? state.chars.filter(function (m) { return m && m.partyId === sq && (m.hp || 0) > 0; }) : [ch];
              const hasBard = members.some(function (m) { return BARD_JOBS.includes(m.job); });
              const hasDancer = members.some(function (m) { return DANCER_JOBS.includes(m.job); });
              let totalExpMult = 1.0;
              if (hasBard && hasDancer) {
                totalExpMult += 0.25;
                if (ch.activeBuffs && (ch.activeBuffs.mr_kim || 0) > Date.now()) totalExpMult += 0.25;
              }
              const flagCount = members.filter(function (m) { return m && m.skills && m.skills.flag_graffiti > 0; }).length;
              if (flagCount > 0) {
                totalExpMult += Math.min(0.10, flagCount * 0.03);
              }
              if (ch.activeBuffs && (ch.activeBuffs.convenio || 0) > Date.now()) {
                totalExpMult += 0.05;
              }
              if (typeof window.getBasicSkillBonus === "function") {
                totalExpMult += window.getBasicSkillBonus(ch).expPct;
              }

              if (totalExpMult > 1.0) {

                bExp = Math.floor(bExp * totalExpMult);
                jExp = Math.floor(jExp * totalExpMult);
              }
            }
          } catch (e) {}
          return origGiveExpEn.call(this, idx, bExp, jExp);
        };
        giveExp._ensembleWrapped = true;
      }

setInterval(function () {
try {
if (typeof state !== "undefined" && state.chars && typeof running !== "undefined") {
state.chars.forEach(function (c, idx) {
if (running[idx]) {
const st = getStats(c);
c.hp = Math.min(st.maxHp, c.hp + (st.hpRegen || 1));
c.sp = Math.min(st.maxSp, c.sp + (st.spRegen || 1));
}
});
}
} catch (e) {}
const pChar = document.getElementById("ro-page-char");
if (!pChar || pChar.style.display !== "none") updateExtraStatPanel();
}, 1000);

setTimeout(updateExtraStatPanel, 100);
// ==================== 三、全六大職業一至四轉完整技能樹與轉生技能池 (skills_expand) ====================
window.getBasicSkillBonus = function (c) {
  const lv = Math.max(0, Math.min(9, (c && c.skills && c.skills.basic) || 0));
  return {
    lv: lv,
    allStat: lv >= 9 ? 10 : lv,
    hpSpPct: lv >= 6 ? 0.10 : (lv >= 2 ? 0.05 : 0),
    potPct: lv >= 7 ? 0.10 : (lv >= 3 ? 0.05 : 0),
    expPct: lv >= 8 ? 0.10 : (lv >= 4 ? 0.05 : 0)
  };
};
const FULL_SKILLS = {
basic: { name: "基本技能", jobs: ["all"], type: "passive", max: 9, desc: "初心者基礎修煉（點滿 Lv.9 解鎖一轉資格）。每級全素質+1（Lv.9 變+10）；Lv.2/6 MaxHP/SP +5%/+10%；Lv.3/7 喝水效果 +5%/+10%；Lv.4/8 打怪經驗 +5%/+10%！" },

first_aid: { name: "緊急治療", jobs: ["all"], type: "heal", sp: 3, max: 1, isQuest: true, reqJobLv: 4, desc: "★任務習得（初心者 Job Lv.4 自動滿級）：消耗 SP 3 進行緊急包紮恢復生命。" },
play_dead: { name: "裝死", jobs: ["all"], type: "buff", sp: 5, max: 1, isQuest: true, reqJobLv: 7, desc: "★任務習得（初心者 Job Lv.7 自動滿級）：假裝死亡躲避敵人追擊，永久提升 5 點 Flee(迴避)。" },
// === 劍士系 ===
bash:             { name: "狂擊", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard"], type: "active", sp: 8, mult: 4.0, max: 10, desc: "單體強力重擊，Lv.10 造成 400% 物理傷害，且 Lv.6 以上每級額外提升命中率（最高 +50%）。" },
sword_mastery:    { name: "單手劍修煉", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard"], type: "passive", max: 10, desc: "裝備單手武器時，每級永久增加 4 點物理攻擊力 (ATK)。" },
twohand_mastery:  { name: "雙手劍修煉", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard"], type: "passive", max: 10, desc: "裝備雙手武器時，每級永久增加 4 點物理攻擊力 (ATK)。" },
hp_recovery:      { name: "快速回復", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard"], type: "passive", max: 10, desc: "每級每秒額外自動恢復 5 點 HP。" },
provoke:          { name: "挑釁", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard"], type: "buff", sp: 10, max: 10, desc: "激怒目標使怪物防禦大幅下降（受傷害 +32%），但怪物攻擊力也會提升（對 MVP 無效）。" },
endure:           { name: "霸體", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard"], type: "buff", sp: 15, max: 10, desc: "進入不屈鋼鐵意志狀態，受擊不硬直（物理減傷 15%）並每級提升 1 點 MDEF。" },
magnum_break:     { name: "怒爆", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard"], type: "active", sp: 30, mult: 3.2, max: 10, desc: "引爆烈焰衝擊波（Lv.10 造成 320% 傷害），施放後 15 秒內武器附帶火屬性增幅（最終 ATK +15%）。" },
moving_hp_rec:    { name: "移動時恢復HP", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard", "dragon_knight", "imperial_guard"], type: "passive", max: 1, desc: "移動中持續自然回血，每秒額外自動恢復 8 點 HP。" },
fatal_blow:       { name: "攻擊弱點", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard", "dragon_knight", "imperial_guard"], type: "passive", max: 1, req: { bash: 5 }, desc: "施放狂擊（Lv.5 以上）時，有最高 30% 機率使敵人陷入暈眩 5 秒（暈眩期間無法反擊）。" },
auto_berserk:     { name: "狂暴狀態", jobs: ["swordman", "knight", "crusader", "rune_knight", "royal_guard", "dragon_knight", "imperial_guard"], type: "passive", max: 1, desc: "HP 低於 25% 時自動爆發狂暴狀態：最終 ATK +32%、DEF -55%，血量回升後自動解除。" },
spear_mastery:    { name: "長矛熟練度", jobs: ["knight", "crusader", "rune_knight", "royal_guard"], type: "passive", max: 10, desc: "裝備長矛時每級永久增加 4 點 ATK（習得騎乘術後提升為每級 +5 ATK）。" },
twohand_quicken:  { name: "雙手劍加速", jobs: ["knight", "rune_knight"], type: "buff", sp: 30, max: 10, req: { twohand_mastery: 1 }, desc: "【雙手劍專用Buff】開啟期間每級大幅提升攻速（縮短間隔 0.02s）。" },
pierce:           { name: "連刺攻擊", jobs: ["knight", "rune_knight"], type: "active", sp: 18, mult: 3.5, max: 10, req: { spear_mastery: 1 }, desc: "【長矛專用】依魔物體型發動連續穿刺，Lv.10 造成最高 350% 物理傷害。" },
stabbing:         { name: "長矛刺擊", jobs: ["knight", "rune_knight"], type: "active", sp: 16, mult: 3.8, max: 10, req: { pierce: 5 }, desc: "【長矛專用】猛烈突刺重創單體敵人（Lv.10 達 380% 物理傷害），並有 50% 機率將敵人向後擊退打斷攻勢！" },
spear_boomerang:  { name: "投擲長矛", jobs: ["knight", "rune_knight"], type: "active", sp: 16, mult: 3.5, max: 5, req: { pierce: 3 }, desc: "【長矛專用】遠距離投擲長矛貫穿敵人，Lv.5 造成 350% 物理傷害。" },
brandish_spear:   { name: "騎乘攻擊", jobs: ["knight", "rune_knight"], type: "active", sp: 24, mult: 5.0, max: 10, req: { riding: 1, spear_mastery: 3, stabbing: 3 }, desc: "【騎乘＋長矛專用】橫掃範圍敵軍並附帶擊退延遲效果，Lv.10 造成 500% 物理傷害。" },
bowling_bash:     { name: "怪物互擊", jobs: ["knight", "rune_knight"], type: "active", sp: 28, mult: 5.2, max: 10, req: { bash: 10, magnum_break: 3, twohand_mastery: 5 }, desc: "【雙手劍招牌技】猛烈揮砍引發衝擊波重創全場（Lv.10 造成 520% 物理傷害）。" },
cavalier_mastery: { name: "騎乘修煉", jobs: ["knight", "crusader", "rune_knight", "royal_guard"], type: "passive", max: 5, req: { riding: 1 }, desc: "強化騎乘大嘴鳥的戰鬥速度，每級提升攻速（縮短 0.015s）。" },
riding:           { name: "騎乘術", jobs: ["knight", "crusader", "rune_knight", "royal_guard", "dragon_knight", "imperial_guard"], type: "passive", max: 1, req: { endure: 1 }, desc: "習得大嘴鳥騎乘術，永久提升 300 MaxHP 與 5 點 DEF。" },
counter_attack:   { name: "反擊", jobs: ["knight", "rune_knight", "dragon_knight"], type: "active", sp: 15, mult: 3.0, max: 5, req: { twohand_mastery: 1 }, desc: "【雙手劍專用】精準格擋敵方攻勢並發動必中必暴反擊（額外追加 60% 無視防禦暴傷）。" },
faith:            { name: "信任(HP提升)", jobs: ["crusader", "royal_guard"], type: "passive", max: 10, desc: "每級永久增加 200 點最大血量 (MaxHP) 與 1 點 MDEF（聖屬性抗性）。" },
auto_guard:       { name: "自動防禦", jobs: ["crusader", "royal_guard"], type: "buff", sp: 25, max: 10, desc: "【盾牌限定】開啟後有 5%~30% 機率完全格擋物理攻擊（傷害 0），每級增加 3 點 DEF。" },
shield_charge:    { name: "盾擊", jobs: ["crusader", "royal_guard"], type: "active", sp: 14, mult: 2.6, max: 5, desc: "【盾牌限定】持盾猛擊敵人造成 260% 物理傷害，最高 40% 機率使敵人陷入暈眩 3 秒。" },
shield_boomerang: { name: "迴旋盾擊", jobs: ["crusader", "royal_guard"], type: "active", sp: 18, mult: 3.4, max: 5, desc: "【盾牌限定】遠距投擲盾牌造成 340% 必中傷害，並依左手盾牌精煉值額外追加傷害（每+1追加 35 點）。" },
reflect_shield:   { name: "反射盾", jobs: ["crusader", "royal_guard"], type: "buff", sp: 30, max: 10, desc: "【盾牌限定】開啟期間受近戰攻擊時，反彈 13%~40% 傷害給怪物，每級增加 2 點 DEF。" },
defender:         { name: "光之盾", jobs: ["crusader", "royal_guard"], type: "buff", sp: 30, max: 5, desc: "【盾牌限定】展開神聖光盾減免遠距與魔法傷害，每級提升 4 點 DEF 與 3 點 MDEF。" },
devotion:         { name: "犧牲", jobs: ["crusader", "royal_guard"], type: "buff", sp: 35, max: 5, desc: "【盾牌限定】守護同小隊隊友（Lv.1~5 依等級保護 1~5 名隊友），替受保護隊友承受 70% 所受傷害，每級提升 150 MaxHP。" },
holy_cross:       { name: "聖十字攻擊", jobs: ["crusader", "royal_guard"], type: "active", sp: 16, mult: 4.5, max: 10, desc: "揮出雙連神聖十字斬（Lv.10 達 450% 物理傷害），裝備長矛時威力額外 +25%！" },
grand_cross:      { name: "聖十字審判", jobs: ["crusader", "royal_guard"], type: "magic", sp: 55, mult: 5.4, max: 10, desc: "召喚巨大神聖十字審判全場怪群（Lv.10 達 540% 範圍傷害），施放時消耗自身 15% 當前 HP。" },
shield_chain:     { name: "連續盾擊", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "active", sp: 28, mult: 4.8, max: 5, requireRebirth: true, req: { shield_boomerang: 5 }, desc: "進階二轉專屬（盾牌限定）：持盾發動高速 5 連擊（Lv.5 達 480% 必中傷害），並依左手盾牌精煉值額外追加傷害（每+1追加 60 點）。" },
spear_quicken:    { name: "長矛加速術", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "buff", sp: 30, max: 10, req: { spear_mastery: 10 }, desc: "【長矛限定】開啟期間每級大幅縮短攻擊間隔 (-0.02s) 並提升 1% Crit。" },
cru_heal:         { name: "治癒術(十字軍)", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "heal", sp: 15, max: 10, req: { faith: 10, cru_demon_bane: 5 }, desc: "十字軍習得之聖光治癒術，自動為隊友恢復 HP。" },
cru_cure:         { name: "治療術(十字軍)", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "heal", sp: 15, max: 1, req: { faith: 5 }, desc: "解除異常狀態並微幅回血。" },
cru_divine_prot:  { name: "天使之護(十字軍)", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "passive", max: 10, req: { cru_cure: 1 }, desc: "神聖護佑，每級永久增加 3 點 DEF。" },
cru_demon_bane:   { name: "天使之擊(十字軍)", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "passive", max: 10, req: { cru_divine_prot: 3 }, desc: "對不死與惡魔系特攻，每級永久增加 5 點 ATK。" },
providence:       { name: "神祐之光", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "buff", sp: 30, max: 5, req: { cru_divine_prot: 5 }, desc: "提升神聖抗性，每級增加 5 點 MDEF 與 3 點 DEF。" },
enchant_blade:    { name: "魔力劍", jobs: ["rune_knight", "dragon_knight"], type: "buff", sp: 60, max: 5, req: { twohand_mastery: 5 }, desc: "在武器賦予魔力，開啟期間每級提升 25 ATK、25 MATK，且普攻額外追加魔法追擊傷害。" },
dragon_training:  { name: "龍之駕馭", jobs: ["rune_knight", "dragon_knight"], type: "passive", max: 5, req: { cavalier_mastery: 1 }, desc: "駕馭魔導龍作戰，每級永久提升 600 MaxHP 與 6 點 DEF，並強化龍息威力。" },
dragon_breath:    { name: "龍之氣息", jobs: ["rune_knight", "dragon_knight"], type: "active", sp: 75, mult: 8.5, max: 10, req: { dragon_training: 2 }, desc: "魔導龍噴吐滅世烈焰（火屬性範圍），傷害受「當前HP與最大SP」大幅加成！" },
dragon_breath_water:{ name: "水龍之息", jobs: ["rune_knight", "dragon_knight"], type: "active", sp: 75, mult: 8.5, max: 10, req: { dragon_training: 2 }, desc: "魔導龍噴吐極寒冰息（水屬性範圍），傷害受「當前HP與最大SP」大幅加成！" },
hundred_spear:    { name: "百矛穿刺", jobs: ["rune_knight", "dragon_knight"], type: "active", sp: 65, mult: 9.0, max: 10, req: { phantom_thrust: 3 }, desc: "長矛專用極速連刺！受二轉「連刺攻擊」等級加成（每級連刺額外 +5% 傷害）。" },
rune_mastery:     { name: "盧恩精熟", jobs: ["rune_knight", "dragon_knight"], type: "passive", max: 10, desc: "精通古老盧恩符文奧義，每級永久提升 22 ATK、22 MATK 與 2% Crit。" },
sonic_wave:       { name: "音速衝擊波", jobs: ["rune_knight", "dragon_knight"], type: "active", sp: 55, mult: 7.8, max: 10, req: { enchant_blade: 3 }, desc: "揮出遠距離超音速劍氣，對 HP 低於 50% 的目標造成 1.5 倍斬殺爆發！" },
wind_cutter:      { name: "風壓飛刃", jobs: ["rune_knight", "dragon_knight"], type: "active", sp: 60, mult: 7.4, max: 5, req: { enchant_blade: 5 }, desc: "橫掃武器捲起暴風劍氣重創全場敵軍（風屬性範圍物理傷害）。" },
ignition_break:   { name: "致命爆裂", jobs: ["rune_knight", "dragon_knight"], type: "active", sp: 70, mult: 8.8, max: 5, req: { sonic_wave: 2, wind_cutter: 2 }, desc: "引爆熾熱火焰衝擊波焚盡全場怪群（火屬性大範圍物理傷害）。" },
death_bound:      { name: "死亡反彈", jobs: ["rune_knight", "dragon_knight"], type: "buff", sp: 65, max: 10, req: { endure: 1, counter_attack: 1 }, desc: "開啟反彈架勢，受擊時將 150%~400% 的近戰物理傷害反彈給敵人（自身減傷 30%）。" },
phantom_thrust:   { name: "幻影刺擊", jobs: ["rune_knight", "dragon_knight"], type: "active", sp: 50, mult: 6.8, max: 5, req: { brandish_spear: 2 }, desc: "長矛專用突襲技，無視敵方部分防禦造成高速穿刺傷害。" },
dragon_howling:   { name: "龍之咆哮", jobs: ["rune_knight", "dragon_knight"], type: "buff", sp: 60, max: 5, req: { dragon_training: 2 }, desc: "魔導龍發出震懾咆哮，使目標陷入恐懼狀態（降攻 20% 並有 40% 機率無法反擊）。" },
dragonic_flame:   { name: "烈火戰車", jobs: ["rune_knight", "dragon_knight"], type: "passive", max: 5, req: { dragon_training: 3 }, desc: "強化魔導龍體內炎寒核心，每級永久提升 500 MaxHP、15 MATK，並使火／水《龍之氣息》威力額外 +6%（滿級 +30%）！" },
inspiration:      { name: "靈感", jobs: ["royal_guard"], type: "buff", sp: 80, max: 5, req: { shield_spell: 3, genesis_ray: 4, piety: 5 }, desc: "皇家終極降神狀態！大幅解放戰神潛能，每級提升 32 ATK/MATK、700 MaxHP 與 3% Crit。" },
cannon_spear:     { name: "加農砲攻擊", jobs: ["royal_guard"], type: "active", sp: 45, mult: 5.8, max: 5, req: { banishing_point: 5, pinpoint_attack: 5 }, desc: "【長矛限定】發射直線貫穿氣勁砲擊敵人（Lv.5 達 580% 物理傷害）。" },
pinpoint_attack:  { name: "精準攻擊", jobs: ["royal_guard"], type: "active", sp: 40, mult: 5.4, max: 5, req: { banishing_point: 5 }, desc: "【長矛限定】鎖定敵人弱點發動必定暴擊穿刺（追加 40% 無視防禦暴傷），並有 50% 機率使敵人出血 15 秒。" },
shield_press:     { name: "重壓盾擊", jobs: ["royal_guard"], type: "active", sp: 42, mult: 5.5, max: 5, req: { shield_charge: 3, shield_boomerang: 3 }, desc: "【盾牌限定】持重盾猛烈壓擊敵人（Lv.5 達 550% 傷害），吃盾牌精煉值增傷（每+1追加 80 點）並有 60% 機率暈眩 3 秒。" },
overbrand:        { name: "支配烙印", jobs: ["royal_guard"], type: "active", sp: 48, mult: 6.2, max: 5, req: { moon_slasher: 3, pinpoint_attack: 1 }, desc: "【長矛限定】皇家招牌槍系範圍橫掃！劃出神聖十字烙印橫掃全場怪群（Lv.5 達 620% 物理傷害）。" },
genesis_ray:      { name: "創世之光", jobs: ["royal_guard"], type: "magic", sp: 75, mult: 7.2, max: 5, req: { grand_cross: 5 }, desc: "降下神聖創世光柱轟炸全場怪群（Lv.5 達 720% 範圍聖屬性核爆），施放時消耗自身 10% 當前 HP。" },
shield_spell:     { name: "盾咒", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 50, max: 3, req: { shield_press: 2, earth_drive: 2 }, desc: "【盾牌限定】引出盾牌隱藏魔力，每級提升 30 ATK、30 MATK 與 10 DEF。" },
kings_grace:      { name: "王的恩典", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 65, max: 5, req: { reflect_shield: 5 }, desc: "展開無敵聖光護罩大幅提升生存力，每級提升 12 DEF 與 400 MaxHP。" },
piety:            { name: "虔誠", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 40, max: 5, req: { faith: 5 }, desc: "為全隊鎧甲賦予神聖屬性加護，每級提升 8 點 MDEF。" },
force_of_vanguard:{ name: "先鋒部隊", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 45, max: 5, desc: "前鋒重裝架勢累積憤怒氣息，每級提升 500 MaxHP 與 6 點 DEF。" },
banding:          { name: "聚集", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 50, max: 5, req: { pinpoint_attack: 3, rage_burst: 1 }, desc: "與皇家隊友集結戰陣共鳴，每級提升 18 ATK 與 6 點 DEF。" },
prestige:         { name: "威信", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 55, max: 5, req: { banding: 2 }, desc: "皇家威嚴光環，每級大幅提升 12 點 DEF 與 12 點 MDEF。" },
exceed_break:     { name: "瞬閃攻擊", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 55, max: 5, req: { banishing_point: 3 }, desc: "【長矛限定】爆發極限速度強化普攻與長矛突刺威力，每級提升 35 ATK 與 4% Crit。" },
earth_drive:      { name: "大地毀滅", jobs: ["royal_guard", "imperial_guard"], type: "active", sp: 54, mult: 6.3, max: 5, req: { shield_press: 3 }, desc: "【盾牌限定】揮動重盾猛擊大地引發全場地震物理傷害（橫掃全場怪群，每+1盾牌精煉追加 60 點傷害）。" },
moon_slasher:     { name: "半月斬", jobs: ["royal_guard", "imperial_guard"], type: "active", sp: 46, mult: 5.7, max: 5, req: { pinpoint_attack: 1 }, desc: "【長矛限定】橫掃周圍怪群（570% 範圍物理傷害），並有 50% 機率使敵人強制坐下定身 2 秒。" },
banishing_point:  { name: "放逐攻擊", jobs: ["royal_guard", "imperial_guard"], type: "active", sp: 38, mult: 5.5, max: 10, req: { spear_mastery: 1 }, desc: "【長矛限定】高速中距離長矛連續突刺（Lv.10 達 550% 物理傷害）。" },
rage_burst:       { name: "憤怒突擊", jobs: ["royal_guard", "imperial_guard"], type: "active", sp: 60, mult: 6.8, max: 5, req: { force_of_vanguard: 3 }, desc: "消耗累積的憤怒氣息發出無視防禦必殺重擊（Lv.5 達 680% 物理傷害）。" },
hesperus_lit:     { name: "黃昏星之光", jobs: ["royal_guard", "imperial_guard"], type: "active", sp: 68, mult: 7.2, max: 5, req: { banding: 3, prestige: 3 }, desc: "【長矛限定】與皇家衛士共鳴發動七連星光槍擊爆發（Lv.5 達 720% 物理傷害）。" },
trample:          { name: "強化衝擊", jobs: ["royal_guard", "imperial_guard"], type: "buff", sp: 42, max: 3, desc: "解除戰場地面陷阱並強化重裝防禦架勢，開啟 Buff 期間每級提升 12 DEF、12 MDEF 與 500 MaxHP。" },
shield_destroy:   { name: "摧毀", jobs: ["royal_guard", "imperial_guard"], type: "active", sp: 48, mult: 6.0, max: 5, req: { shield_press: 2 }, desc: "【盾牌/長矛】猛烈撞擊並粉碎敵方防具，造成 600% 物理傷害並使目標承受物理傷害 +20%（15秒）。" },
shield_mastery4:  { name: "防盾精熟", jobs: ["imperial_guard"], type: "passive", max: 10, desc: "帝國聖衛軍四轉盾系核心修煉，每級永久提升 6 DEF、4 MDEF 與 400 MaxHP。" },
cross_rain:       { name: "聖十字雨", jobs: ["imperial_guard"], type: "magic", sp: 80, mult: 9.0, max: 10, req: { attack_stance: 3 }, desc: "召喚無數聖光之雨淨化全場怪群（聖屬性範圍魔法傷害），施放後賦予自身 10 秒聖光領域（MATK +15%）。" },
over_slash:       { name: "交錯審判", jobs: ["imperial_guard"], type: "active", sp: 75, mult: 8.8, max: 10, req: { attack_stance: 1 }, desc: "【長矛/單手劍】揮舞神兵發動十字交叉範圍斬擊（Lv.10 達 880% 橫掃全場怪群）。" },
spear_sword_mast4:{ name: "矛&劍精熟", jobs: ["imperial_guard"], type: "passive", max: 10, desc: "帝國聖衛軍四轉武器核心修煉，每級永久提升 18 ATK、10 MATK 與 4 Hit。" },
guard_stance:     { name: "防禦架式", jobs: ["imperial_guard"], type: "buff", sp: 60, max: 5, req: { shield_mastery4: 1 }, desc: "【盾牌限定】進入鐵壁防禦姿態（與攻擊架式互斥），每級提升 18 DEF、10 MDEF 與 800 MaxHP。" },
attack_stance:    { name: "攻擊架式", jobs: ["imperial_guard"], type: "buff", sp: 60, max: 5, req: { spear_sword_mast4: 1 }, desc: "進入狂攻突擊姿態（與防禦架式互斥），每級提升 32 ATK、24 MATK 與 3% Crit。" },
guardian_shield:  { name: "守護神盾", jobs: ["imperial_guard"], type: "buff", sp: 75, max: 5, req: { guard_stance: 2 }, desc: "為全小隊展開吸收傷害的神聖光盾，每級提升全隊 600 MaxHP 與 10 DEF。" },
rebound_shield:   { name: "回彈神盾", jobs: ["imperial_guard"], type: "buff", sp: 70, max: 5, req: { guard_stance: 2 }, desc: "【盾牌限定】開啟期間受擊減傷 20%，並反彈 30%~70% 傷害給怪物（與反射盾疊加總上限 75%），每級提升 14 DEF 與 14 MDEF。" },
ultimate_sacrifice:{ name: "終極犧牲", jobs: ["imperial_guard"], type: "buff", sp: 90, max: 5, req: { guardian_shield: 3 }, desc: "以自身聖光庇護全隊免於致命打擊（同小隊隊友將陣亡時消耗自身 20% 血量代為抵擋致命傷保命），每級提升全隊 600 MaxHP。" },
holy_shield:      { name: "抗性聖盾", jobs: ["imperial_guard"], type: "buff", sp: 75, max: 5, req: { rebound_shield: 3 }, desc: "賦予全小隊神聖抗性加護，每級提升全隊 18 MATK 與 12 MDEF。" },
overslash_step:   { name: "瞬間斬擊", jobs: ["imperial_guard"], type: "active", sp: 76, mult: 9.1, max: 5, req: { over_slash: 3 }, desc: "【長矛/單手劍】瞬步逼近目標發動高速十字多段連斬（額外 +25% 暴擊率與 35% 暴擊追傷）。" },
imperial_cross:   { name: "帝國十字斬", jobs: ["imperial_guard"], type: "active", sp: 86, mult: 9.6, max: 5, req: { overslash_step: 3 }, desc: "【長矛/單手劍】帝國聖衛軍單體必殺劍技！額外追加 30% 無視防禦真實傷害重創強敵。" },
shield_shooting:  { name: "盾牌投擲", jobs: ["imperial_guard"], type: "active", sp: 80, mult: 9.2, max: 5, req: { shield_mastery4: 3 }, desc: "【盾牌限定】遠距飛擲神聖重盾（必中），吃左手盾牌精煉值增傷（每+1追加 120 點傷害）並有 50% 機率暈眩 2 秒。" },
radiant_spear:    { name: "光輝刺擊", jobs: ["imperial_guard"], type: "active", sp: 84, mult: 9.5, max: 5, req: { spear_sword_mast4: 3 }, desc: "【長矛限定】貫穿敵陣的神聖長矛極速遠程連刺（無視怪物迴避必中，追加 25% 聖光穿刺追傷）。" },
judgement_cross:  { name: "末日審判", jobs: ["imperial_guard"], type: "magic", sp: 96, mult: 10.4, max: 5, req: { cross_rain: 5 }, desc: "召喚天界審判之光淨化全場怪群（聖屬性範圍魔法傷害），並有 50% 機率震暈敵人 2 秒。" },
sovereign_quake:  { name: "霸權震域", jobs: ["imperial_guard"], type: "active", sp: 105, mult: 11.0, max: 5, req: { cross_rain: 5, imperial_cross: 3 }, desc: "帝國聖衛軍終極奧義！釋放霸王領域轟炸全場怪群（對不死與惡魔系額外造成 +25% 聖屬性特攻傷害）。" },
// === 魔法師系 ===
sp_recovery:      { name: "禪心", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "passive", max: 10, desc: "被動：每級每秒額外自動恢復 3 點 SP（滿級 +30 SP/秒），並提高藍水恢復量 10%×Lv。" },
sight:            { name: "火狩", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "buff", sp: 10, max: 1, desc: "自我Buff：召喚火球環繞偵測隱匿敵人，開啟期間 Hit +15、火屬性魔法傷害 +8%。" },
fire_bolt:        { name: "火箭術", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 15, mult: 3.5, max: 10, desc: "火屬性單體魔法：降下火矢轟擊單體目標（Lv.10 達 350% MATK），對石化目標傷害 +35%。" },
fire_ball:        { name: "火球術", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 25, mult: 3.0, max: 10, req: { fire_bolt: 4 }, desc: "火屬性範圍魔法：引爆烈焰火球橫掃全場怪群（Lv.10 達 300% MATK）。" },
fire_wall:        { name: "火焰之壁", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "buff", sp: 35, max: 10, req: { sight: 1, fire_ball: 5 }, desc: "自我火牆Buff：開啟期間受近戰攻擊時灼燒反擊 50%×Lv MATK 火傷，並有 45% 機率擊退硬直 1.5 秒。" },
lightning_bolt:   { name: "雷擊術", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 18, mult: 3.6, max: 10, desc: "風屬性單體魔法：引導落雷連續劈擊目標（Lv.10 達 360% MATK），對冰凍目標觸發冰雷連技傷害 +35%。" },
thunder_storm:    { name: "雷爆術", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 32, mult: 3.4, max: 10, req: { lightning_bolt: 4 }, desc: "風屬性範圍魔法：召喚雷雲落雷轟炸全場怪群（Lv.10 達 340% MATK），對冰凍目標傷害 +35%。" },
cold_bolt:        { name: "冰箭術", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 18, mult: 3.6, max: 10, desc: "水屬性單體魔法：召喚銳利冰箭連續貫穿目標（Lv.10 達 360% MATK）。" },
frost_diver:      { name: "冰凍術", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 22, mult: 2.8, max: 10, req: { cold_bolt: 5 }, desc: "水屬性控場魔法：造成 280% MATK 水傷，並有 35%+3%×Lv 機率（最高 65%）使目標冰凍 3.5 秒（風屬性魔法傷害 +35%）。" },
stone_curse:      { name: "石化術", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 22, mult: 2.4, max: 10, desc: "地屬性異常魔法：造成 240% MATK 地傷，並有 20%+4%×Lv 機率（最高 60%）使目標石化定身 4 秒（火屬性魔法傷害 +35%）。" },
napalm_beat:      { name: "心靈爆破", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 14, mult: 2.5, max: 10, desc: "念屬性範圍魔法：引爆念動力衝擊全場怪群（Lv.10 達 250% MATK）。" },
soul_strike:      { name: "聖靈召喚", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 18, mult: 3.2, max: 10, req: { napalm_beat: 4 }, desc: "念屬性多段魔法：召喚靈魂光彈攻擊單體（Lv.10 達 320% MATK），對不死／暗屬性魔物追加 +5%×Lv（最高 +50%）傷害。" },
safety_wall:      { name: "暗之障壁", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "buff", sp: 35, max: 10, req: { napalm_beat: 7, soul_strike: 5 }, desc: "自我防護Buff(消耗200z)：展開念力結界每級 DEF+2，受近戰物理攻擊時有 80% 機率完全格擋歸零（最多格擋 1+Lv 次）。" },
energy_coat:      { name: "能量外套", jobs: ["mage", "wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "buff", sp: 30, max: 1, desc: "自我防護Buff：依當前剩餘 SP 比例減免 6%~30% 全傷害（SP 80%以上減傷 30%），每次受擊消耗 1% MaxSP（永久 DEF/MDEF+12）。" },
earth_spike:      { name: "地震術", jobs: ["wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 24, mult: 4.5, max: 5, req: { stone_curse: 1 }, desc: "地屬性單體魔法：從地底隆起岩柱刺穿目標（Lv.5 達 450% MATK 地屬性魔法傷害）。" },
heavens_drive:    { name: "崩裂術", jobs: ["wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "magic", sp: 34, mult: 4.8, max: 5, req: { earth_spike: 3 }, desc: "地屬性範圍魔法：引發大範圍地裂衝擊波橫掃全場怪群（Lv.5 達 480% MATK 地屬性傷害）。" },
sightrasher:      { name: "火之獵殺", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 35, mult: 4.2, max: 10, req: { sight: 1, lightning_bolt: 1 }, desc: "火屬性範圍魔法：向四周射出護身火彈橫掃全場怪群（Lv.10 達 420% MATK），45% 機率擊退硬直 1.5 秒。" },
fire_pillar:      { name: "火柱攻擊", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 45, mult: 4.8, max: 10, req: { fire_wall: 1 }, desc: "火屬性範圍魔法：召喚烈焰火柱轟炸全場（Lv.10 達 480% MATK＋追加 INT×8 無視魔防火傷，並灼燒 10 秒）。" },
quagmire:         { name: "泥沼地", jobs: ["wizard", "warlock", "arch_mage"], type: "buff", sp: 25, max: 5, req: { heavens_drive: 1 }, desc: "地屬性負面領域(Debuff)：降低敵人敏捷與命中（怪物攻擊 25% 機率揮空且降攻 15%），每級永久 Flee +4。" },
frost_nova:       { name: "霜凍之術", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 38, mult: 4.2, max: 10, req: { frost_diver: 3 }, desc: "水屬性範圍控場魔法：釋放寒冰衝擊波橫掃全場（Lv.10 達 420% MATK），最高 65% 機率凍結敵人 3.5 秒（風屬性+35%）。" },
jupitel_thunder:  { name: "雷鳴術", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 45, mult: 5.6, max: 10, req: { lightning_bolt: 1, napalm_beat: 1 }, desc: "風屬性單體連擊魔法：發射高速雷球轟擊（Lv.10 達 560% MATK，對冰凍目標+35%），45% 機率擊退硬直 1.5 秒。" },
storm_gust:       { name: "暴風雪", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 78, mult: 6.3, max: 10, req: { frost_diver: 1, jupitel_thunder: 3 }, desc: "水屬性全場禁咒：召喚大範圍暴風雪轟炸全場怪群（Lv.10 達 630% MATK），55% 機率凍結目標 3.5 秒（風屬性+35%）。" },
lord_of_vermilion:{ name: "怒雷強擊", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 85, mult: 6.4, max: 10, req: { thunder_storm: 1, jupitel_thunder: 5 }, desc: "風屬性全場禁咒：引爆毀滅性雷電風暴橫掃全場（Lv.10 達 640% MATK，對冰凍目標+35%），45% 機率致盲 8 秒。" },
meteor_storm:     { name: "隕石術", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 82, mult: 6.2, max: 10, req: { thunder_storm: 1, sightrasher: 2 }, desc: "火屬性全場禁咒：召喚巨型隕石雨轟炸全場怪群（Lv.10 達 620% MATK），45% 機率使敵人陷入暈眩 2.5 秒。" },
water_ball:       { name: "水球術", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", sp: 32, mult: 5.4, max: 5, req: { cold_bolt: 1, lightning_bolt: 1 }, desc: "水屬性單體連擊魔法：凝聚高壓水球狂轟目標（Lv.5 達 540% MATK＋額外追加 INT×10 高壓水彈穿透傷害）。" },
ice_wall:         { name: "冰刃之牆", jobs: ["wizard", "warlock", "arch_mage"], type: "passive", max: 10, disabledSkill: true, desc: "⛔ 本放置版無需地形阻擋，此技能用不到（已停用升級）。" },
sense:            { name: "怪物情報", jobs: ["wizard", "sage", "warlock", "sorcerer", "arch_mage", "elemental_master"], type: "passive", max: 1, desc: "洞悉魔物弱點與屬性，永久提升 5 點 Hit(命中) 與 2% Crit(暴擊率)。" },
study:            { name: "進化之書", jobs: ["sage", "sorcerer", "elemental_master"], type: "passive", max: 10, desc: "被動：精研魔導典籍，每級永久增加 8 MATK 並縮短攻擊／詠唱間隔 (-0.01s)。" },
cast_cancel:      { name: "取消施法", jobs: ["sage", "sorcerer", "elemental_master"], type: "passive", max: 5, req: { study: 2 }, desc: "被動：自由中斷詠唱並保留魔力，每級永久提升 30 點 MaxSP（滿級 +150 MaxSP）。" },
magic_rod:        { name: "魔法懲罰", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 10, max: 5, req: { cast_cancel: 1 }, desc: "自我吸收護盾Buff：開啟期間受敵方攻擊減傷 15% 並吸收轉化 +15 SP，每級永久提升 4 點 MDEF。" },
free_cast:        { name: "自由施法", jobs: ["sage", "sorcerer", "elemental_master"], type: "passive", max: 10, req: { cast_cancel: 1 }, desc: "被動：詠唱期間仍可自由移動與普攻，每級永久縮短攻擊／施法間隔 (-0.015s，滿級 -0.15s)。" },
hindsight:        { name: "自動念咒", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 30, max: 10, req: { free_cast: 4 }, desc: "自我暗詠Buff：開啟期間普攻有 15%+2%×Lv（滿級35%）機率自動詠唱元素箭追擊（MATK×(1.8+0.25×Lv)），每級永久提升 5 MATK。" },
spell_breaker:    { name: "念咒拆除", jobs: ["sage", "sorcerer", "elemental_master"], type: "magic", sp: 20, mult: 2.8, max: 5, req: { magic_rod: 1 }, desc: "無屬性破魔魔法：中斷敵方施法（280% MATK＋50% 打斷硬直 1.5 秒）並吸收轉化 +35 SP！" },
dispel:           { name: "魔法效果解除", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 35, max: 5, req: { spell_breaker: 3 }, desc: "怪物減益(Debuff)：強制解除目標增益（怪物降攻 20% 且承受所有傷害 +15%，20秒），每級永久提升 5 Hit。" },
dragonology:      { name: "龍知識", jobs: ["sage", "sorcerer", "elemental_master"], type: "passive", max: 5, req: { study: 9 }, desc: "被動：精通龍族弱點，每級永久提升 8 MATK、3 DEF，且對龍族魔物傷害額外 +4%/級（滿級 +20%）。" },
flame_launcher:   { name: "火焰屬性附加", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 25, max: 5, req: { fire_bolt: 1, study: 5 }, desc: "武器火屬性賦予Buff：開啟期間每級提升 6 ATK/MATK，對地／不死屬性魔物額外 +15% 火傷。" },
frost_weapon:     { name: "冰霜屬性附加", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 25, max: 5, req: { cold_bolt: 1, study: 5 }, desc: "武器水屬性賦予Buff：開啟期間每級提升 6 ATK/MATK，對火屬性魔物額外 +15% 水傷。" },
seismic_weapon:   { name: "地震屬性附加", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 25, max: 5, req: { stone_curse: 1, study: 5 }, desc: "武器地屬性賦予Buff：開啟期間每級提升 6 ATK/MATK，對風屬性魔物額外 +15% 地傷。" },
lightning_loader: { name: "風之屬性附加", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 25, max: 5, req: { lightning_bolt: 1, study: 5 }, desc: "武器風屬性賦予Buff：開啟期間每級提升 6 ATK/MATK，對水屬性魔物額外 +15% 風傷。" },
volcano:          { name: "火屬性領域", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 40, max: 5, req: { flame_launcher: 2 }, desc: "全小隊火領域光環：開啟期間每級提升全小隊 10 ATK 與 10 MATK（滿級全隊雙攻 +50）。" },
deluge:           { name: "水屬性領域", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 40, max: 5, req: { frost_weapon: 2 }, desc: "全小隊水領域光環：開啟期間每級提升全小隊 250 MaxHP 與 6 MDEF（滿級全隊 MaxHP+1250、MDEF+30）。" },
violent_gale:     { name: "風屬性領域", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 40, max: 5, req: { lightning_loader: 2 }, desc: "全小隊風領域光環：開啟期間每級提升全小隊 5 Flee 與 5 Hit（滿級全隊 Flee+25、Hit+25）。" },
land_protector:   { name: "地屬性領域", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 50, max: 5, req: { volcano: 3, deluge: 3, violent_gale: 3 }, desc: "全小隊大地結界光環：無效化地面魔法（全小隊受擊減傷 15%），每級提升全小隊 6 DEF 與 6 MDEF。" },
abracadabra:      { name: "隨機技能", jobs: ["sage", "sorcerer", "elemental_master"], type: "passive", max: 10, disabledSkill: true, desc: "⛔ 本放置版無需隨機消耗礦石施法，此技能用不到（已停用升級）。" },
summon_fire_ball: { name: "召喚火焰球", jobs: ["warlock", "arch_mage"], type: "buff", sp: 45, max: 5, req: { meteor_storm: 1 }, desc: "自我元素球體Buff：每級提升 20 MATK，普攻或火魔法 35% 機率飛射火焰球追加 INT×10 火傷，《碧血隕石》威力 +25%！" },
crimson_rock:     { name: "碧血隕石", jobs: ["warlock", "arch_mage"], type: "magic", sp: 95, mult: 7.2, max: 5, req: { summon_fire_ball: 1 }, desc: "火屬性全場禁咒：召喚巨大赤紅隕石橫掃全場怪群（720% MATK），50% 機率暈眩 2.5 秒（開啟召喚火焰球再 +25%）。" },
hell_inferno:     { name: "地獄火焰", jobs: ["warlock", "arch_mage"], type: "magic", sp: 78, mult: 6.7, max: 5, req: { crimson_rock: 2 }, desc: "火/暗雙屬性單體魔法：召喚地獄業火焚燒單體強敵（670% MATK），並使敵人陷入烈焰灼燒扣血 12 秒。" },
comet:            { name: "毀滅彗星", jobs: ["warlock", "arch_mage"], type: "magic", sp: 110, mult: 8.0, max: 5, req: { hell_inferno: 3 }, desc: "無屬性全場禁咒：召喚宇宙毀滅彗星轟炸全場怪群（800% MATK），並使敵人承受所有魔法傷害 +20% (12秒)。" },
summon_lightning_ball: { name: "召喚雷電球", jobs: ["warlock", "arch_mage"], type: "buff", sp: 45, max: 5, req: { lord_of_vermilion: 1 }, desc: "自我元素球體Buff：每級提升 20 MATK，普攻或風魔法 35% 機率飛射雷電球追加 INT×10 風傷，《連鎖電擊》威力 +25%！" },
chain_lightning:  { name: "連鎖電擊", jobs: ["warlock", "arch_mage"], type: "magic", sp: 85, mult: 6.9, max: 5, req: { summon_lightning_ball: 1 }, desc: "風屬性全場彈跳魔法：狂暴閃電在全場怪群間連續彈跳轟炸（690% MATK，開啟召喚雷電球再 +25%，冰凍目標再 +35%）。" },
summon_water_ball:{ name: "召喚水球", jobs: ["warlock", "arch_mage"], type: "buff", sp: 45, max: 5, req: { storm_gust: 1 }, desc: "自我元素球體Buff：每級提升 20 MATK，普攻或水魔法 35% 機率飛射水球追加 INT×10 水傷，《凍僵術》威力 +25%！" },
frost_misty_fog:  { name: "寒冰濃霧", jobs: ["warlock", "arch_mage"], type: "magic", sp: 65, mult: 5.8, max: 5, req: { summon_water_ball: 1 }, desc: "水屬性範圍減益魔法：散播極寒冰霧橫掃全場（580% MATK），使怪物陷入冰結狀態（降攻 15% 且水/風魔法傷害 +20%，12秒）。" },
jack_frost:       { name: "凍僵術", jobs: ["warlock", "arch_mage"], type: "magic", sp: 90, mult: 6.8, max: 5, req: { frost_misty_fog: 2 }, desc: "水屬性全場禁咒：釋放極寒霜氣轟炸全場怪群（680% MATK，召喚水球或冰結目標再 +25%），65% 機率凍結 3.5 秒！" },
summon_stone:     { name: "召喚石塊", jobs: ["warlock", "arch_mage"], type: "buff", sp: 45, max: 5, req: { heavens_drive: 1 }, desc: "自我元素球體Buff：每級提升 15 MATK 與 8 DEF，普攻或地魔法 35% 機率飛射石塊追加 INT×10 地傷，《大地扭曲》威力 +25%！" },
sienna_execrate:  { name: "石化詛咒", jobs: ["warlock", "arch_mage"], type: "buff", sp: 50, max: 5, req: { summon_stone: 1 }, desc: "地屬性範圍異常(Debuff)：65% 機率使敵人陷入石化定身 4 秒（期間火屬性魔法傷害 +35%），每級永久提升 12 MATK。" },
earth_strain:     { name: "大地扭曲", jobs: ["warlock", "arch_mage"], type: "magic", sp: 88, mult: 6.8, max: 5, req: { sienna_execrate: 2 }, desc: "地屬性全場禁咒：掀起毀滅性地殼波浪橫掃全場怪群（680% MATK，開啟召喚石塊再 +25%），50% 機率震落武器降攻 20% (12秒)。" },
marsh_of_abyss:   { name: "深淵沼地", jobs: ["warlock", "arch_mage"], type: "buff", sp: 48, max: 5, req: { quagmire: 1 }, desc: "暗屬性領域減益(Debuff)：對怪物施放期間怪物攻擊 30% 機率揮空且承受所有傷害 +15% (15秒)，每級永久提升 6 Flee。" },
tetra_vortex:     { name: "屬性漩渦", jobs: ["warlock", "arch_mage"], type: "magic", sp: 115, mult: 8.2, max: 5, req: { comet: 2, chain_lightning: 2, jack_frost: 2, earth_strain: 2 }, desc: "咒術士四元素終極禁咒！融合火水風地四元素連續轟炸全場怪群（820% MATK），開啟任一元素球體再 +35% 爆發！" },
spell_fist:       { name: "魔力拳", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 55, max: 10, req: { hindsight: 4 }, desc: "自我魔武附魔Buff：開啟期間每級提升 22 MATK、18 ATK，且普攻額外追加 MATK×(1.4+0.15×Lv) 無視防禦元素拳擊傷害！" },
psychic_wave:     { name: "超自然波", jobs: ["sorcerer", "elemental_master"], type: "magic", sp: 95, mult: 7.0, max: 5, req: { spell_breaker: 2 }, desc: "無屬性全場禁咒：釋放高頻念力波紋橫掃全場怪群（700% MATK＋追加 INT×14 無視魔防念力波動，召喚火精靈再 +25%）！" },
diamond_dust:     { name: "鑽石星塵", jobs: ["sorcerer", "elemental_master"], type: "magic", sp: 88, mult: 6.6, max: 5, req: { deluge: 3 }, desc: "水屬性全場大範圍魔法：降下極低溫冰晶暴風橫掃全場（660% MATK，召喚水精靈再 +25%），65% 機率使敵人冰結 12 秒！" },
earth_grave:      { name: "大地墳場", jobs: ["sorcerer", "elemental_master"], type: "magic", sp: 88, mult: 6.6, max: 5, req: { land_protector: 1 }, desc: "地屬性全場大範圍魔法：召喚巨型地刺突襲橫掃全場（660% MATK，召喚地精靈再 +25%），65% 機率使敵人出血 12 秒！" },
varetyr_spear:    { name: "聖槍刺擊", jobs: ["sorcerer", "elemental_master"], type: "magic", sp: 80, mult: 6.5, max: 5, req: { violent_gale: 3, lightning_bolt: 1 }, desc: "風屬性範圍魔法：召喚天界雷霆之槍橫掃全場（650% MATK，召喚風精靈再 +25%，對冰結/冰凍目標再 +35%＋50% 暈眩 2 秒）！" },
cloud_kill:       { name: "雲殺", jobs: ["sorcerer", "elemental_master"], type: "magic", sp: 78, mult: 6.2, max: 5, req: { volcano: 3 }, desc: "毒屬性範圍持續毒雲魔法：召喚劇毒烏雲橫掃全場怪群（620% MATK，召喚火精靈再 +25%），使敵人陷入重度中毒 15 秒！" },
poison_buster_sor:{ name: "劇毒猛擊", jobs: ["sorcerer", "elemental_master"], type: "magic", sp: 74, mult: 6.8, max: 5, req: { cloud_kill: 2 }, desc: "毒屬性爆發魔法：引爆目標體內劇毒（680% MATK），若目標處於中毒狀態威力額外 +35%！" },
warmer:           { name: "加熱術", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 65, max: 5, req: { volcano: 1, violent_gale: 1 }, desc: "全小隊再生＆解凍光環：展開暖風領域解除冰凍，開啟期間每 2 秒恢復全小隊 2%~6% MaxHP 並提升全隊 12 DEF/MDEF！" },
vacuum_extreme:   { name: "極限真空", jobs: ["sorcerer", "elemental_master"], type: "magic", sp: 68, mult: 5.8, max: 5, req: { violent_gale: 2 }, desc: "風屬性全場吸附控場魔法：掀起龍捲風漩渦橫掃全場（580% MATK），75% 機率將敵人吸入定身 3.5 秒無法攻擊！" },
striking:         { name: "打擊強化", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 60, max: 5, req: { flame_launcher: 1, seismic_weapon: 1 }, desc: "全小隊物理強攻祝福光環：開啟期間每級提升全小隊 26 ATK 與 3% Crit(暴擊率)（Lv.5 達全隊 ATK+130、Crit+15%）。" },
arrullo:          { name: "極限空虛", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 58, max: 5, req: { wall_of_fog: 1 }, desc: "範圍催眠減益(Debuff)：使目標陷入深度睡眠定身 4 秒無法行動（期間承受所有魔法傷害 +20%），每級永久提升 12 MATK。" },
elemental_analysis:{ name: "元素分析", jobs: ["sorcerer", "elemental_master"], type: "passive", max: 2, req: { study: 10, dragonology: 3 }, desc: "被動：精通四大元素結晶提純，每級永久提升 20 MATK、150 MaxSP 與打怪獲得稀有元素寶石／卡片掉落率 +1%/級！" },
spirit_control:   { name: "精靈控制", jobs: ["sorcerer", "elemental_master"], type: "passive", max: 4, req: { elemental_analysis: 1 }, desc: "被動：支配四大精靈王，每級永久提升 18 MATK、120 MaxSP，並強化四大精靈召喚的協戰威力 +15%/級（滿級 +60%）！" },
elemental_cure:   { name: "精靈治癒", jobs: ["sorcerer", "elemental_master"], type: "heal", sp: 45, max: 5, req: { spirit_control: 1 }, desc: "元素治癒：引導自然精靈魔力為隊友恢復大量 HP 並同時恢復 +80 SP（每級永久提升 150 MaxSP）。" },
summon_agni:      { name: "火精靈召喚", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 70, max: 3, req: { spirit_control: 1, flame_launcher: 1 }, desc: "自我精靈協戰Buff：召喚火精靈王「阿格尼」，每級提升 35 MATK，自動噴射烈焰追擊並強化《超自然波》《雲殺》+25%！" },
summon_aqua:      { name: "水精靈召喚", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 70, max: 3, req: { spirit_control: 1, frost_weapon: 1 }, desc: "自我精靈協戰Buff：召喚水精靈王「阿庫婭」，每級提升 35 MATK 與每秒回魔 +8 SP，自動噴射寒冰追擊並強化《鑽石星塵》+25%！" },
summon_ventus:    { name: "風精靈召喚", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 70, max: 3, req: { spirit_control: 1, lightning_loader: 1 }, desc: "自我精靈協戰Buff：召喚風精靈王「溫蒂斯」，每級提升 25 MATK、15 Flee 與攻速 (-0.03s)，自動發射風刃追擊並強化《聖槍刺擊》+25%！" },
summon_tera:      { name: "地精靈召喚", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 70, max: 3, req: { spirit_control: 1, seismic_weapon: 1 }, desc: "自我精靈協戰Buff：召喚地精靈王「泰拉」，每級提升 20 DEF、20 MDEF 與 800 MaxHP，自動投擲巨岩追擊並強化《大地墳場》+25%！" },
elemental_shield: { name: "精靈結界", jobs: ["sorcerer", "elemental_master"], type: "buff", sp: 75, max: 5, req: { spirit_control: 2 }, desc: "自我絕對護盾Buff：展開精靈魔力結界，開啟期間承受所有傷害直接減免 30%，並每級提升 12 DEF 與 12 MDEF！" },

spell_enchanting: { name: "咒力賦予", jobs: ["elemental_master"], type: "buff", sp: 70, max: 5, desc: "解放元素支配者深層魔力，每級永久提升最終 MATK 6%。" },
conflagration:    { name: "灼熱岩漿", jobs: ["elemental_master"], type: "magic", sp: 95, mult: 9.5, max: 5, desc: "召喚炙熱地底岩漿噴發形成火海持續焚燒敵人（火屬性魔法傷害）。" },
elemental_buster: { name: "元素破壞", jobs: ["elemental_master"], type: "magic", sp: 115, mult: 10.8, max: 5, desc: "元素支配者終極必殺技！引爆純粹自然元素本源造成毀滅性全場魔法轟炸。" },

// === 弓箭手系 ===
double_strafe:    { name: "二連矢", jobs: ["archer", "hunter", "bard", "dancer", "ranger", "minstrel", "wanderer"], type: "active", sp: 12, mult: 3.2, max: 10, desc: "弓箭手招牌單體連射技！同時射出兩支高速箭矢重創目標（Lv.10 達 320% 物理傷害）。" },
owls_eye:         { name: "梟雄之眼", jobs: ["archer", "hunter", "bard", "dancer", "ranger", "minstrel", "wanderer"], type: "passive", max: 10, desc: "銳利鷹眼洞察弱點，每級永久增加 2 Hit 與 3 ATK。" },
vultures_eye:     { name: "蒼鷹之眼", jobs: ["archer", "hunter", "bard", "dancer", "ranger", "minstrel", "wanderer"], type: "passive", max: 10, desc: "大幅強化弓箭射程與準度，每級永久增加 2 Hit 與 4 ATK。" },
improve_conc:     { name: "心神凝聚", jobs: ["archer", "hunter", "bard", "dancer", "ranger", "minstrel", "wanderer"], type: "buff", sp: 25, max: 10, req: { vultures_eye: 1 }, desc: "集中精神爆發敏捷與靈巧，開啟 Buff 期間每級提升 6 ATK、4 Hit 與 2 Flee（Lv.10 達 ATK+60、Hit+40、Flee+20）。" },
arrow_shower:     { name: "箭雨", jobs: ["archer", "hunter", "bard", "dancer", "ranger", "minstrel", "wanderer"], type: "active", sp: 18, mult: 2.6, max: 10, req: { double_strafe: 5 }, desc: "向敵陣傾瀉密集箭雨橫掃全場怪群（Lv.10 達 260% 範圍物理傷害）。" },
arrow_crafting:   { name: "製作箭", jobs: ["archer", "hunter", "bard", "dancer", "ranger", "minstrel", "wanderer", "windhawk", "troubadour", "trouvere"], type: "passive", max: 1, desc: "就地取材製作各式屬性箭矢，永久提升 5 點 ATK。" },
arrow_repel:      { name: "衝鋒箭", jobs: ["archer", "hunter", "bard", "dancer", "ranger", "minstrel", "wanderer", "windhawk", "troubadour", "trouvere"], type: "active", sp: 15, mult: 2.5, max: 1, desc: "發射強力擊退箭矢造成物理傷害。" },
ankle_snare:      { name: "定位陷阱", jobs: ["hunter", "ranger"], type: "buff", sp: 15, max: 5, desc: "設置陷阱夾住敵人腳踝（最高 65% 機率定身敵人 3 秒無法反擊），每級永久提升 3 Hit。" },
land_mine:        { name: "爆散陷阱", jobs: ["hunter", "ranger"], type: "active", sp: 20, mult: 3.3, max: 5, desc: "設置地屬性單體陷阱，踩中時引發爆炸造成 330% 傷害並依 DEX/INT 追加無視防禦陷阱傷害。" },
freezing_trap:    { name: "冰霜陷阱", jobs: ["hunter", "ranger"], type: "magic", sp: 22, mult: 3.4, max: 5, desc: "設置水屬性寒冰陷阱造成 340% 魔法傷害，並有最高 65% 機率使敵人陷入凍結狀態 (3秒)。" },
falconry_mastery: { name: "馴鷹術", jobs: ["hunter", "ranger"], type: "passive", max: 1, desc: "習得馴鷹術，普攻依 LUK 機率自動觸發獵鷹《閃電衝擊》協同作戰。" },
blitz_beat:       { name: "閃電衝擊", jobs: ["hunter", "ranger"], type: "active", sp: 25, mult: 3.6, max: 5, desc: "指揮獵鷹俯衝猛擊目標（360% 傷害＋鋼製喙與 AGI/INT 無視防禦鷹傷），普攻時亦會自動觸發。" },
beast_bane:       { name: "動物殺手", jobs: ["hunter", "ranger", "windhawk"], type: "passive", max: 10, desc: "熟練狩獵技巧，每級永久增加 5 點物理攻擊力 (ATK)。" },
steel_crow:       { name: "鋼製喙", jobs: ["hunter", "ranger", "windhawk"], type: "passive", max: 10, req: { falconry_mastery: 1 }, desc: "強化獵鷹的喙部，每級大幅提升主動與被動《閃電衝擊》及《獵鷹突擊》35 點無視防禦傷害。" },
sandman:          { name: "睡魔陷阱", jobs: ["hunter", "ranger", "windhawk"], type: "magic", mult: 2.0, sp: 18, max: 5, desc: "設置催眠陷阱造成 200% 精神魔法傷害，並有最高 65% 機率使敵人陷入沉睡定身狀態 (3秒)。" },
shockwave_trap:   { name: "魔力陷阱", jobs: ["hunter", "ranger", "windhawk"], type: "magic", mult: 2.4, sp: 22, max: 5, desc: "引爆魔力衝擊波震盪敵人，造成 240% 無視防禦精神魔法傷害。" },
spring_trap:      { name: "陷阱移除", jobs: ["hunter", "ranger", "windhawk"], type: "active", mult: 2.2, sp: 10, max: 5, desc: "指揮獵鷹引爆場上殘餘陷阱能量（造成 220% 傷害），命中時立即回收恢復 15~35 點 SP！" },
phantasmic_arrow: { name: "幻箭", jobs: ["hunter", "ranger", "windhawk"], type: "active", mult: 2.5, sp: 15, max: 1, desc: "無需消耗箭矢即可射出幻影之箭（250% 傷害），50% 機率將敵人向後擊退並打斷攻勢。" },
detect:           { name: "偵測", jobs: ["hunter", "ranger", "windhawk"], type: "buff", sp: 12, max: 4, req: { falconry_mastery: 1 }, desc: "派遣獵鷹高空偵察並鎖定弱點，開啟 Buff 期間每級提升 5 點 Hit 與 2% Crit(暴擊率)。" },
skid_trap:        { name: "滑動陷阱", jobs: ["hunter", "ranger", "windhawk"], type: "active", sp: 10, mult: 2.0, max: 5, desc: "設置滑動陷阱造成 200% 傷害，最高 65% 機率將敵人向後擊退並打斷本輪攻勢！" },
flasher:          { name: "強光陷阱", jobs: ["hunter", "ranger", "windhawk"], type: "active", sp: 12, mult: 2.1, max: 5, req: { skid_trap: 1 }, desc: "發出強烈閃光造成 210% 傷害，最高 65% 機率使敵人陷入黑暗致盲狀態 (8秒，40% 機率揮空)。" },
blast_mine:       { name: "定時爆炸陷阱", jobs: ["hunter", "ranger", "windhawk"], type: "magic", sp: 24, mult: 3.8, max: 5, req: { land_mine: 1, shockwave_trap: 1 }, desc: "高威力風屬性範圍炸彈陷阱，橫掃全場怪群並依 DEX/INT 追加無視防禦風屬性爆炸傷害。" },
claymore_trap:    { name: "地雷陷阱", jobs: ["hunter", "ranger"], type: "active", sp: 28, mult: 4.0, max: 10, req: { blast_mine: 1 }, desc: "設置連鎖火屬性大範圍地雷，橫掃全場怪群並依 DEX/INT 追加無視防禦烈焰爆炸傷害。" },
talkie_box:       { name: "留言箱", jobs: ["hunter", "ranger", "windhawk"], type: "buff", sp: 12, max: 1, req: { spring_trap: 1, shockwave_trap: 1 }, desc: "放置戰術發聲誘餌箱吸引怪物注意力，開啟期間 50% 機率使怪物撲向假人盒子攻擊落空，並永久提升 6 點 Flee。" },
trap_research:    { name: "陷阱研究", jobs: ["ranger", "windhawk"], type: "passive", max: 5, desc: "三轉遊俠專屬：精研高階陷阱構造，每級永久提升 10 MATK、60 MaxSP，並使所有陷阱傷害額外 +6%！" },
musical_strike:   { name: "樂器攻擊", jobs: ["bard", "minstrel", "troubadour"], type: "active", sp: 15, mult: 3.2, max: 5, req: { instrument_mastery: 3 }, desc: "【樂器限定】撥動樂器琴弦高速射出音波箭矢攻擊敵人（Lv.5 達 320% 遠距離物理傷害）。" },
frost_joke:       { name: "冷笑話", jobs: ["bard", "minstrel", "troubadour"], type: "magic", sp: 16, mult: 2.6, max: 5, req: { encore: 1 }, desc: "講出冷到極點的笑話橫掃全場怪群（260% 水屬性範圍魔法傷害），並有最高 65% 機率使敵人陷入凍結狀態 (3秒)！" },
apple_of_idun:    { name: "伊甸園的蘋果", jobs: ["bard", "minstrel"], type: "buff", sp: 35, max: 10, desc: "【原版演奏｜受施放者基礎 VIT 加成】基礎 MaxHP +250/級、每秒回血 +12/級；額外依白字 VIT 追加 MaxHP +⌊VIT÷10⌋×1.5%、每秒回血 +⌊VIT÷5⌋。" },
assassin_cross:   { name: "刺客的黃昏", jobs: ["bard", "minstrel"], type: "buff", sp: 35, max: 10, desc: "【原版演奏｜受施放者基礎 AGI 加成】基礎攻速間隔 -0.02s/級；額外依白字 AGI 再減 ⌊AGI÷10⌋×0.004s（依正版規則演奏者自身不受此加速加成）。" },
poems_bragi:      { name: "布萊奇之詩", jobs: ["bard", "minstrel"], type: "buff", sp: 40, max: 10, desc: "【原版演奏｜受施放者基礎 INT、DEX 加成】基礎 MATK +10/級、攻速間隔 -0.015s/級；額外依白字追加 MATK +⌊DEX÷10⌋×1.5%、攻速間隔再減 ⌊INT÷5⌋×0.0025s。" },
instrument_mastery:{ name: "操控樂器", jobs: ["bard", "minstrel", "troubadour"], type: "passive", max: 10, desc: "詩人核心被動，每級永久提升 6 ATK、6 MATK 與 2% Crit(暴擊率)。" },
whistle:          { name: "吹口哨", jobs: ["bard", "minstrel", "troubadour"], type: "buff", sp: 24, max: 10, req: { instrument_mastery: 1 }, desc: "【原版演奏｜受施放者基礎 AGI、LUK 加成】基礎 Flee +4/級、完迴 +1%/級；額外依白字追加 Flee +⌊AGI÷10⌋×1.5、完迴 +⌊LUK÷10⌋%。" },
slinging_arrow:   { name: "纏箭投擲", jobs: ["dancer", "wanderer"], type: "active", sp: 15, mult: 3.2, max: 5, req: { dance_lessons: 3 }, desc: "【鞭子限定】將箭矢纏繞在鞭梢高速甩射出去，造成 320% 遠距離物理傷害。" },
kiss_of_fortune:  { name: "女神之吻", jobs: ["dancer", "wanderer"], type: "buff", sp: 35, max: 10, req: { dance_lessons: 3 }, desc: "【原版舞蹈｜受施放者基礎 LUK 加成】基礎全隊 Crit +2%/級；額外依白字 LUK 追加 Crit +⌊LUK÷10⌋×1.5%。" },
dont_forget_me:   { name: "勿忘我", jobs: ["dancer", "wanderer"], type: "buff", sp: 30, max: 10, req: { dance_lessons: 3 }, desc: "【原版舞蹈｜受施放者基礎 AGI、DEX 影響】在敵陣展開遲緩舞步干擾怪物攻速（怪物反擊 25% 機率錯失攻擊），並每級永久提升自身 3 點 Flee。" },
humming:          { name: "哼唱之音", jobs: ["dancer", "wanderer"], type: "buff", sp: 35, max: 10, req: { dance_lessons: 3 }, desc: "【原版舞蹈｜受施放者基礎 DEX 加成】基礎全隊 Hit +4/級、ATK +5/級；額外依白字 DEX 追加 Hit +⌊DEX÷10⌋×1.5、ATK +⌊DEX÷10⌋×1.5%。" },
service_for_you:  { name: "為您服務", jobs: ["dancer", "wanderer"], type: "buff", sp: 40, max: 10, req: { dance_lessons: 3 }, desc: "【原版舞蹈｜受施放者基礎 INT 加成】基礎全隊 MaxSP +100/級、回魔 +1.5/級；額外依白字 INT 追加 MaxSP +⌊INT÷10⌋×1.5%、技能 SP 消耗減少 ⌊INT÷10⌋×1.5%（上限40%）、每秒回魔 +⌊INT÷10⌋。" },
dance_lessons:    { name: "練習舞蹈", jobs: ["dancer", "wanderer", "trouvere"], type: "passive", max: 10, desc: "舞孃核心被動，每級永久提升 6 ATK、6 MATK 與 2% Crit(暴擊率)。" },
adaptation:       { name: "臨機應變", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 10, max: 1, desc: "原版演奏控制技：自由切換與中斷演奏／舞蹈僵直，施放時立即恢復 +35 SP，並永久提升 6 點 Flee(迴避)。" },
encore:           { name: "安可", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 10, max: 1, req: { adaptation: 1 }, desc: "原版安可再演技：開啟 Buff 期間所有主動技能威力額外 +15% 並節省消耗，且永久提升 60 點 MaxSP。" },
scream:           { name: "驚聲尖叫", jobs: ["dancer", "wanderer", "trouvere"], type: "active", sp: 20, mult: 3.0, max: 5, req: { encore: 1 }, desc: "發出高分貝尖叫橫掃全場怪群（300% 範圍傷害），並有 60% 機率使敵人陷入暈眩狀態 (3秒)！" },
ugly_dance:       { name: "醜陋之舞", jobs: ["dancer", "wanderer", "trouvere"], type: "buff", sp: 25, max: 5, req: { dance_lessons: 1 }, desc: "跳出滑稽舞步干擾怪物專注力（怪物物理/魔法攻擊力下降 15%），並每級永久提升自身 3 點 Flee。" },
loki_veil:        { name: "洛奇的悲鳴", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 40, max: 1, desc: "【原版雙人合奏｜不吃素質倍率】展開沉默封印領域使敵方無法施放特殊技，怪物攻擊力下降 20%。" },
siegfried:        { name: "不死神齊格弗里德", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 45, max: 5, desc: "【原版雙人合奏｜不吃素質倍率，依技能等級計算】開啟合奏期間每級提升全隊 12 DEF 與 15 MDEF（Lv.5 達 DEF+60、MDEF+75）。" },
mr_kim:           { name: "經驗值倍增", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 45, max: 5, desc: "【原版雙人合奏｜不吃素質倍率】吟唱祝福祝賀曲，開啟合奏期間全小隊獲得 Base/Job 經驗值額外 +25%（與雙人合奏疊加最高 +50%）！" },
drum_battle:      { name: "戰鼓震天", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 40, max: 5, desc: "【原版雙人合奏｜不吃素質倍率，依技能等級計算】開啟合奏期間每級提升全小隊 18 ATK 與 8 DEF（Lv.5 達全隊 ATK+90、DEF+40）。" },
ring_nibelungen:  { name: "尼貝隆根之戒指", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 50, max: 5, desc: "【原版雙人合奏｜不吃素質倍率，依技能等級計算】開啟合奏期間每級提升全小隊 22 ATK 與 22 MATK（Lv.5 達全隊 ATK+110、MATK+110）。" },
eternal_chaos:    { name: "落花伴著月光下的水車小屋", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 45, max: 1, desc: "【原版雙人合奏｜不吃素質倍率】將領域內敵方防禦力歸零，開啟合奏期間全小隊對目標造成 +25% 破甲重擊傷害！" },
lullaby:          { name: "搖籃曲", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 35, max: 1, req: { whistle: 10 }, desc: "【原版雙人合奏｜不吃素質倍率】吹奏與舞動催眠旋律，65% 機率使敵人陷入沉睡定身 (3秒)，並提升全小隊 15 點 Flee（前置：詩人吹口哨 Lv.10／舞孃哼唱之音 Lv.10）。" },
into_the_abyss:   { name: "無限之歌", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 50, max: 1, req: { lullaby: 1 }, desc: "【原版雙人合奏｜不吃素質倍率】吟唱深淵魔力樂章，開啟合奏期間提升全小隊 30 MATK 並每秒額外回復 8 點 SP！" },
tarot_card:       { name: "命運的塔羅牌", jobs: ["bard", "minstrel", "troubadour"], type: "magic", sp: 42, mult: 6.5, max: 5, requireRebirth: true, req: { instrument_mastery: 3 }, desc: "進階二轉專屬：抽出神秘命運塔羅牌造成 650% 魔法傷害，並隨機觸發原版大阿爾克那命運牌組（死神削血／倒吊人定身／太陽致盲／惡魔降攻／戰車破防易傷／戀人回血／審判追傷）！" },
wink_charm:       { name: "眨眼之誘", jobs: ["dancer", "wanderer", "trouvere"], type: "buff", sp: 25, max: 1, desc: "魅惑敵人使其混亂，永久提升 4% Crit(暴擊率)。" },
warg_mastery:     { name: "馴狼術", jobs: ["ranger"], type: "passive", max: 1, desc: "召喚戰狼並肩作戰，永久增加 35 ATK 與 5% Crit，普攻依 LUK 與敏銳嗅覺自動觸發《狼突擊》。" },
tooth_of_warg:    { name: "尖銳外衣", jobs: ["ranger"], type: "passive", max: 10, req: { warg_mastery: 1 }, desc: "強化戰狼利齒與爪擊，每級永久增加 8 點 ATK，並大幅提升主動與被動《狼突擊》及《狼牙》傷害！" },
warg_strike:      { name: "狼突擊", jobs: ["ranger"], type: "active", sp: 45, mult: 5.8, max: 5, req: { warg_mastery: 1 }, desc: "指揮戰狼猛撲目標（580% 傷害＋吃尖銳外衣與 AGI/DEX 的無視防禦戰狼追傷），普攻亦會自動觸發。" },
aimed_bolt:       { name: "瞄準標靶", jobs: ["ranger"], type: "active", sp: 50, mult: 6.4, max: 10, req: { ankle_snare: 5 }, desc: "鎖定目標弱點發動高速連射（Lv.10 達 640% 物理傷害），對定身或暈眩狀態的敵人額外造成 +30% 狙殺爆發！" },
fear_breeze:      { name: "微風恐懼", jobs: ["ranger"], type: "buff", sp: 45, max: 5, desc: "原版疾風連射 Buff！開啟 Buff 期間每級縮短攻擊間隔 (-0.02s)，且弓箭普攻有 14%~30% 機率連續追加 2~4 發高速連矢！" },
arrow_storm:      { name: "箭雨風暴", jobs: ["ranger"], type: "active", sp: 55, mult: 6.6, max: 10, desc: "遊俠練功核心神技！向敵陣傾瀉毀滅性暴風箭雨橫掃全場怪群（Lv.10 達 660% 範圍物理傷害）。" },
unlimit:          { name: "無邊廣闊", jobs: ["ranger"], type: "buff", sp: 70, max: 5, desc: "遊俠終極爆發狀態！開啟 Buff 期間每級提升最終 ATK 10%（Lv.5 達 +50% 物理攻擊力）。" },
camouflage:       { name: "偽裝戰術", jobs: ["ranger"], type: "buff", sp: 45, max: 5, desc: "完美融入環境潛行狙擊，開啟 Buff 期間每級提升 20 ATK、4% Crit 與 8 Flee（Lv.5 達 ATK+100、Crit+20%、Flee+40）。" },
warg_rider:       { name: "騎狼術", jobs: ["ranger"], type: "passive", max: 3, req: { warg_mastery: 1 }, desc: "騎乘戰狼高速奔馳，每級永久提升 400 MaxHP 與 6 Flee。" },
warg_bite:        { name: "狼牙", jobs: ["ranger"], type: "active", sp: 48, mult: 6.0, max: 5, req: { tooth_of_warg: 1 }, desc: "指揮戰狼猛烈緊咬目標（600% 傷害＋尖銳外衣追傷），75% 機率使敵人陷入定身 (3秒) 並持續出血 (10秒)！" },
keen_nose:        { name: "敏銳嗅覺", jobs: ["ranger"], type: "passive", max: 5, req: { warg_mastery: 1 }, desc: "戰狼敏銳嗅覺鎖定弱點，每級永久提升 6 Hit、2% Crit，並提高普攻自動《狼突擊》發動率 +2.5%！" },
cluster_bomb:     { name: "榴霰彈", jobs: ["ranger"], type: "active", sp: 52, mult: 6.4, max: 5, req: { trap_research: 1 }, desc: "設置集束爆破陷阱引發全場大範圍連鎖爆炸（640% 範圍傷害＋DEX/INT 與陷阱研究無視防禦加成）。" },
firing_trap:      { name: "燃燒陷阱", jobs: ["ranger"], type: "magic", sp: 48, mult: 6.0, max: 5, req: { trap_research: 1 }, desc: "引爆烈焰陷阱橫掃全場怪群（600% 火屬性範圍傷害＋陷阱研究公式），並使敵人陷入烈焰灼燒狀態 (10秒)。" },
icebound_trap:    { name: "冰封陷阱", jobs: ["ranger"], type: "magic", sp: 48, mult: 6.0, max: 5, req: { trap_research: 1 }, desc: "引爆極寒陷阱橫掃全場怪群（600% 水屬性範圍傷害＋陷阱研究公式），65% 機率使敵人陷入凍結狀態 (3秒)。" },
electric_shocker: { name: "電擊陷阱", jobs: ["ranger"], type: "buff", sp: 45, max: 5, req: { trap_research: 1 }, desc: "設下高壓電網，主動施放有 70% 機率使敵人陷入麻痺定身 (3秒)，且每級永久提升 6 Hit。" },
ranger_main:      { name: "遊俠主意", jobs: ["ranger"], type: "passive", max: 10, desc: "精研荒野狩獵與自然求生之道，每級永久提升 12 ATK、6 DEF 與 4 Flee。" },
detonator:        { name: "雷管", jobs: ["ranger"], type: "active", sp: 46, mult: 5.8, max: 1, req: { cluster_bomb: 1 }, desc: "遙控引爆戰場上殘餘的陷阱能源橫掃全場怪群（580% 範圍傷害＋DEX/INT 與陷阱研究公式追加爆破傷）。" },
warg_dash:        { name: "疾狼術", jobs: ["ranger"], type: "active", sp: 48, mult: 6.2, max: 5, req: { warg_rider: 1 }, desc: "騎乘戰狼高速猛撞敵人造成 620% 物理傷害，並有 50% 機率使敵人陷入暈眩狀態 (2秒)！" },
metallic_sound:   { name: "重金屬音樂", jobs: ["minstrel", "wanderer"], type: "magic", sp: 60, mult: 5.8, max: 5, req: { dominion_impulse: 1 }, desc: "【樂器/鞭子限定】奏出震耳欲聾的重金屬音波橫掃全場怪群（580% 無屬性範圍魔法傷害，引爆殘響共鳴音場再 +30%）。" },
reverberation:    { name: "殘響", jobs: ["wanderer"], type: "magic", sp: 60, mult: 5.8, max: 5, req: { wanderer_lesson: 1 }, desc: "【鞭子限定】在敵陣設置共鳴音場並引爆高頻聲波，橫掃全場怪群造成 580% 無屬性魔法傷害。" },
dominion_impulse: { name: "支配者之舞", jobs: ["minstrel", "wanderer", "trouvere"], type: "magic", sp: 64, mult: 6.2, max: 5, req: { wanderer_lesson: 1 }, desc: "【樂器/鞭子限定】引爆戰場殘餘音波引發連鎖音爆，橫掃全場怪群造成 620% 魔法傷害＋MATK×1.5 共鳴追傷（命中殘響共鳴目標再 +30%）！" },
reverberation_b:  { name: "殘響(樂師)", jobs: ["minstrel", "troubadour"], type: "magic", sp: 60, mult: 5.8, max: 5, req: { wanderer_lesson: 1 }, desc: "【樂器限定】在敵陣設置共鳴音場並引爆高頻聲波，橫掃全場怪群造成 580% 無屬性魔法傷害，並賦予目標 10 秒音場共鳴狀態。" },
windmill_rush:    { name: "朝風車突擊", jobs: ["minstrel", "troubadour"], type: "buff", sp: 55, max: 5, req: { wanderer_lesson: 1 }, desc: "【個人獨奏｜受施放者基礎 DEX 與 JobLv 加成】基礎全隊 ATK +18/級；額外依白字 DEX 與 JobLv 追加 ATK +⌊(DEX÷8)×(JobLv÷50)⌋×3。" },
echo_song:        { name: "迴音之歌", jobs: ["minstrel", "troubadour"], type: "buff", sp: 55, max: 5, req: { wanderer_lesson: 1 }, desc: "【個人獨奏｜受施放者基礎 VIT 與 JobLv 加成】基礎全隊 DEF +10/級；額外依白字 VIT 與 JobLv 追加 DEF +⌊(VIT÷8)×(JobLv÷50)⌋×2。" },
harmonize:        { name: "協調", jobs: ["minstrel"], type: "buff", sp: 50, max: 5, req: { wanderer_lesson: 1 }, desc: "【個人獨奏｜受施放者基礎 INT、DEX 與 JobLv 加成】基礎全隊 15 ATK/MATK、8 DEF/MDEF、6 Hit/Flee；額外依白字 (INT+DEX) 與 JobLv 提升全能力。" },
gloomy_day:       { name: "羞怯一天的憂鬱", jobs: ["minstrel", "wanderer"], type: "buff", sp: 55, max: 5, req: { wanderer_lesson: 3 }, desc: "【原版增益曲｜不吃素質倍率】大幅激發全隊物攻威力，開啟期間全小隊 ATK +28/級、Hit +8/級（滿級 ATK+140、Hit+40），但降低 15 點 Flee 與攻速 (+0.04s)。" },
swing_dance:      { name: "搖擺舞", jobs: ["wanderer"], type: "buff", sp: 48, max: 5, req: { wanderer_lesson: 1 }, desc: "【個人舞曲｜受施放者基礎 AGI 與 JobLv 加成】基礎全隊攻速間隔 -0.02s/級；額外依白字 AGI 與 JobLv 再減 ⌊(AGI÷8)×(JobLv÷50)⌋×0.004s。" },
moonlight_serenade:{ name: "月光小夜曲", jobs: ["wanderer"], type: "buff", sp: 48, max: 5, req: { wanderer_lesson: 1 }, desc: "【個人舞曲｜受施放者基礎 INT 與 JobLv 加成】基礎全隊 MATK +22/級；額外依白字 INT 與 JobLv 追加 MATK +⌊(INT÷8)×(JobLv÷50)⌋×3。" },
severe_rainstorm: { name: "大暴雨", jobs: ["minstrel", "wanderer"], type: "active", sp: 70, mult: 6.6, max: 5, req: { wanderer_lesson: 1 }, desc: "【弓/樂器/鞭子】練功招牌清怪神技！向空中射出無數箭矢傾瀉橫掃全場怪群（660% 範圍傷害＋AGI/DEX 箭雨追傷）。" },
wanderer_lesson:  { name: "課程", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "passive", max: 10, desc: "三轉演奏核心被動，每級永久提升 100 MaxSP 與 10 MATK。" },
siren_voice:      { name: "塞王之音", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 45, max: 5, req: { wanderer_lesson: 1 }, desc: "唱出魅惑海妖之音，70% 機率使敵人陷入魅惑狀態 (3秒無法攻擊)，並每級永久提升 5 Flee。" },
deep_sleep_lullaby:{ name: "沉睡搖籃曲", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 50, max: 5, req: { wanderer_lesson: 3 }, desc: "唱出深沉催眠曲，70% 機率使敵人陷入深度睡眠 (4秒無法行動且承受傷害 +25%)，每級永久提升 4 Hit 與 4 Flee。" },
valley_of_death:  { name: "死亡峽谷", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "heal", sp: 75, max: 5, req: { wanderer_lesson: 5 }, desc: "詠唱鎮魂曲喚醒並治癒隊友，每級永久提升 250 MaxHP。" },
symphony_of_lover:{ name: "戀人交響樂", jobs: ["wanderer", "trouvere"], type: "buff", sp: 55, max: 5, req: { wanderer_lesson: 1 }, desc: "【個人舞曲｜受施放者基礎 INT 與 JobLv 加成】基礎全隊 MDEF +10/級、MATK +14/級；額外依白字 INT 與 JobLv 追加 MDEF +⌊INT÷10⌋、MATK +⌊(INT÷8)×(JobLv÷50)⌋×2。" },
lerad_dew:        { name: "雷拉多露水", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 55, max: 5, req: { wanderer_lesson: 1 }, desc: "【三轉合唱】滋潤全軍的生命合唱，開啟合唱期間每級提升全小隊 500 點 MaxHP（Lv.5 達全隊 MaxHP+2500）。" },
mana_song:        { name: "魔力之歌", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 60, max: 5, req: { wanderer_lesson: 3 }, desc: "【三轉合唱】魔力源泉合唱，開啟合唱期間每級提升全小隊 150 MaxSP 與每秒額外回魔 +4 點 SP。" },
dance_with_warg:  { name: "與狼共舞", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 60, max: 5, req: { wanderer_lesson: 3 }, desc: "【三轉合唱】狂野戰狼節奏合唱，開啟合唱期間每級提升全小隊 20 ATK 與攻速縮短 (-0.015s)。" },
circle_of_nature: { name: "循環的大自然之音", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "heal", sp: 65, max: 5, req: { wanderer_lesson: 3 }, desc: "【三轉合唱】自然治癒合唱，高效治療同小隊隊友並每秒額外自動恢復 15 點 HP。" },
song_of_abundance:{ name: "豐年頌", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 65, max: 5, req: { wanderer_lesson: 5 }, desc: "【三轉合唱】豐收祝福合唱，開啟合唱期間每級提升全小隊 24 ATK 與 24 MATK（Lv.5 達全隊 ATK+120、MATK+120）。" },
war_cry_beyond:   { name: "戰嚎的彼端", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 62, max: 5, req: { wanderer_lesson: 3 }, desc: "【三轉合唱】激昂戰吼合唱，開啟合唱期間每級提升全小隊 22 ATK 與 600 MaxHP（Lv.5 達全隊 ATK+110、MaxHP+3000）。" },
sinking_melody:   { name: "消沉旋律", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 60, max: 5, req: { wanderer_lesson: 3 }, desc: "【三轉合唱】深沉共鳴合唱，開啟合唱期間每級提升全小隊 22 MATK 與 12 MDEF（Lv.5 達全隊 MATK+110、MDEF+60）。" },
saturday_night_fever:{ name: "狂歡週末夜", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 68, max: 5, req: { wanderer_lesson: 5 }, desc: "【三轉合唱】使全軍陷入狂熱狀態，開啟合唱期間每級提升全小隊 32 ATK 與 4% Crit（Lv.5 達 ATK+160、Crit+20%），但全隊 DEF 下降 15。" },
sound_of_destruction:{ name: "毀滅之聲", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "magic", sp: 66, mult: 6.4, max: 5, req: { dominion_impulse: 2 }, desc: "【樂器/鞭子限定】奏出高頻毀滅音波橫掃全場怪群（640% 範圍魔法傷害，引爆殘響共鳴音場再 +30%）！" },
unlimited_humming_voice:{ name: "無限哼唱聲", jobs: ["minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 64, max: 5, req: { wanderer_lesson: 5 }, desc: "【三轉合唱】無限共鳴吟唱，開啟合唱期間每級提升全小隊 26 MATK 與 8 Hit（Lv.5 達全隊 MATK+130、Hit+40）。" },
// === 盜賊系 ===
double_attack:    { name: "二刀連擊", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser"], type: "passive", max: 10, desc: "每級提升 5 點 ATK，且普攻時有 5%~50% 機率發動二刀連擊追加 80% 物理傷害。" },
improve_dodge:    { name: "殘影", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser"], type: "passive", max: 10, desc: "每級永久增加 3 點 Flee(迴避)。" },
envenom:          { name: "施毒", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser"], type: "active", sp: 12, mult: 2.4, max: 10, desc: "以塗毒利刃刺擊敵人造成 240% 毒屬性物理傷害，最高 80% 機率使敵人中毒 15 秒（持續扣血且承受物理傷害 +15%）。" },
hiding:           { name: "隱匿", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser"], type: "buff", sp: 10, max: 10, req: { steal_zeny: 5 }, desc: "潛入地下躲避攻擊，每級增加 2 點 Flee。" },
steal_zeny:       { name: "偷竊", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"], type: "steal", sp: 10, max: 10, desc: "主動消耗 SP 10 對魔物發動偷竊，依等級與 DEX 機率直接偷取 Zeny 或魔物掉落物！" },
detoxify:         { name: "解毒", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"], type: "heal", sp: 10, max: 1, req: { envenom: 3 }, desc: "解除中毒異常狀態並微幅回血。" },
back_slide:       { name: "後退迴避", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"], type: "buff", sp: 8, max: 1, desc: "向後滑步閃避攻擊，永久提升 5 點 Flee(迴避)。" },
find_stone:       { name: "撿石頭", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"], type: "passive", max: 1, desc: "就地拾取石塊，永久提升 2 點 Hit(命中)。" },
throw_stone:      { name: "投擲石頭", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"], type: "active", sp: 6, mult: 1.8, max: 1, req: { find_stone: 1 }, desc: "投擲石塊使目標暈眩並造成物理傷害。" },
sprinkle_sand:    { name: "噴砂", jobs: ["thief", "assassin", "rogue", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"], type: "active", sp: 10, mult: 2.0, max: 1, desc: "揚起砂塵致盲敵人並造成地屬性物理傷害。" },
katar_mastery:    { name: "拳刃修煉", jobs: ["assassin", "guillotine_cross"], type: "passive", max: 10, desc: "【拳刃限定】裝備拳刃時每級提升 7 ATK 與 1.5% Crit，並賦予拳刃暴擊率大幅強化（額外 +15% Crit）。" },
cloaking:         { name: "偽裝", jobs: ["assassin", "guillotine_cross"], type: "buff", sp: 15, max: 10, desc: "隱身暗影潛行突襲，每級增加 4 點 ATK 與 1.5% Crit。" },
enchant_poison:   { name: "塗毒", jobs: ["assassin", "guillotine_cross"], type: "buff", sp: 20, max: 10, desc: "武器賦予劇毒屬性，每級增加 5 點 ATK，開啟期間普攻有 25% 機率使敵人中毒 10 秒。" },
sonic_blow:       { name: "音速投擲", jobs: ["assassin", "guillotine_cross"], type: "active", sp: 34, mult: 6.0, max: 10, desc: "【拳刃限定】超高速八連斬（Lv.10 達 600% 物理傷害），30% 機率使敵人暈眩 2 秒；習得《超音速投擲》後威力再 +25%！" },
grimtooth:        { name: "無影之牙", jobs: ["assassin", "guillotine_cross"], type: "active", sp: 18, mult: 3.6, max: 10, desc: "【拳刃限定】潛影遠距突刺地刺橫掃全場怪群（Lv.10 達 360% 範圍物理傷害）。" },
venom_splasher:   { name: "毒性感染", jobs: ["assassin", "guillotine_cross"], type: "active", sp: 35, mult: 5.5, max: 10, desc: "引爆目標體內劇毒波及全場怪群（Lv.10 達 550% 毒屬性範圍傷害），並使目標中毒 15 秒。" },
right_hand_mastery:{ name: "右手修煉", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "passive", max: 5, desc: "【雙刀流（短劍/單手劍）】強化主手武器威力，每級提升 8 點 ATK。" },
left_hand_mastery:{ name: "左手修煉", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "passive", max: 5, req: { right_hand_mastery: 2 }, desc: "【雙刀流（短劍/單手劍）】解放副手連斬！每級提升 8 ATK 與 2 Hit，普攻時有 35% 機率發動副手二連追擊（追加 50% ATK）。" },
adv_katar_mastery:{ name: "高階拳刃修煉", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "passive", max: 5, req: { katar_mastery: 7 }, desc: "進階二轉專屬（拳刃限定）：每級提升 12 點 ATK 與 2% Crit(暴擊率)。" },
sonic_acceleration:{ name: "超音速投擲", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "passive", max: 1, req: { sonic_blow: 5 }, desc: "大幅強化音速投擲命中與威力（音速投擲傷害額外 +25% 且必中），永久提升 15 ATK 與 10 Hit。" },
venom_knife:      { name: "毒刃", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "active", sp: 15, mult: 2.9, max: 1, req: { enchant_poison: 1 }, desc: "遠距離投擲塗毒飛刀造成 290% 毒屬性物理傷害，並有 60% 機率使敵人中毒 12 秒。" },
poison_react:     { name: "毒性反彈", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "buff", sp: 25, max: 10, req: { enchant_poison: 3 }, desc: "開啟期間受到怪物攻擊時，自動發動猛毒反擊（110%~200% ATK 毒屬性傷害並使敵人中毒），每級提升 4 ATK 與 3 Flee。" },
venom_dust:       { name: "病毒散播", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "buff", sp: 25, max: 10, req: { enchant_poison: 5 }, desc: "開啟期間散播劇毒氣場，攻擊中毒目標額外追加 +20% 傷害，每級提升 5 點 ATK。" },
create_deadly_poison:{ name: "毒液製作", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "passive", max: 1, req: { enchant_poison: 10 }, desc: "精通致命毒藥調配，永久提升 25 點 ATK。" },
soul_destroyer:   { name: "心靈震波", jobs: ["assassin", "guillotine_cross"], type: "active", sp: 30, mult: 5.5, max: 10, desc: "進階二轉專屬：融合物理與念力發出遠程必中衝擊波（550% 物理傷害＋額外追加 MATK×1.8 + INT×12 無視防禦念力爆發）。" },
meteor_assault_sin:{ name: "黑暗瞬間", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "active", sp: 36, mult: 5.2, max: 10, req: { soul_destroyer: 1 }, desc: "進階二轉專屬：高速橫掃全場怪群（520% 範圍傷害），最高 50% 機率使敵人陷入暈眩(2秒)、黑暗(8秒)或出血(15秒)！" },
edp: { name: "致命塗毒", jobs: ["assassin", "guillotine_cross", "shadow_cross"], type: "buff", sp: 50, max: 5, requireRebirth: true, req: { create_deadly_poison: 1 }, desc: "進階二轉專屬：喝下致命毒藥並塗抹於武器，開啟 Buff 期間最終物理攻擊力暴增 30%~150%（Lv.5 達 2.5 倍攻擊力，每秒消耗 1% 當前 HP 模擬劇毒反噬）。" },
back_stab:        { name: "背刺", jobs: ["rogue", "shadow_chaser"], type: "active", sp: 24, mult: 5.2, max: 10, desc: "繞至敵人背後發動必中致命背刺（Lv.10 達 520% 傷害＋額外追加 25% 無視防禦穿刺追傷）。" },
sightless_mind:   { name: "潛擊", jobs: ["rogue", "shadow_chaser"], type: "active", sp: 20, mult: 3.8, max: 5, desc: "突然現身揮刃橫掃全場怪群（380% 範圍傷害），並有 50% 機率使敵人陷入黑暗致盲 8 秒！" },
stalk:            { name: "潛遁", jobs: ["rogue", "shadow_chaser"], type: "buff", sp: 20, max: 5, req: { hiding: 1 }, desc: "在隱匿狀態下潛伏移動，每級增加 5 ATK 與 3 Flee。" },
divest_weapon:    { name: "脫卸武器", jobs: ["rogue", "shadow_chaser"], type: "buff", sp: 25, max: 5, desc: "解除敵人武裝，使怪物攻擊力下降 25%（20秒），每級提升 5 點 DEF。" },
divest_armor:     { name: "脫卸鎧甲", jobs: ["rogue", "shadow_chaser"], type: "buff", sp: 25, max: 5, desc: "破壞敵人鎧甲，使怪物承受物理傷害 +25%（20秒），每級提升 6 點 ATK。" },
intimidate:       { name: "脅持", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "active", sp: 20, mult: 3.1, max: 5, req: { back_stab: 4, stalk: 2 }, desc: "突襲敵人並學習其招式，每級提升 3 點 ATK。" },
plagiarism:       { name: "抄襲", jobs: ["rogue", "shadow_chaser"], type: "passive", max: 10, req: { intimidate: 5 }, desc: "複製敵方技能，每級提升 4 ATK、4 MATK 與攻速（縮短 0.01s）。" },
rogue_sword_mastery:{ name: "單手劍使用熟練度", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "passive", max: 10, desc: "【短劍/單手劍】流氓系刀劍修煉，每級增加 6 點物理攻擊力 (ATK)。" },
rogue_vultures_eye:{ name: "蒼鷹之眼(流氓)", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "passive", max: 10, desc: "【弓限定】強化弓箭射程與命中，每級增加 3 Hit 與 4 ATK。" },
rogue_double_strafe:{ name: "二連矢(流氓)", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "active", sp: 12, mult: 2.6, max: 10, req: { rogue_vultures_eye: 3 }, desc: "【弓限定】弓流氓核心輸出連射技能（Lv.10 達 260% 物理傷害）。" },
gank:             { name: "偷錢", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "passive", max: 10, desc: "普攻命中時有 10%~30% 機率自動發動無消耗《偷竊》，直接摸走 Zeny（有機會摸走魔物掉落物）！" },
compulsion_discount:{ name: "強制減價(威嚇尋寶)", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "passive", max: 5, desc: "【打寶神技】威嚇魔物交出財寶！每級提升 15% Zeny 收益（Lv.5 達 +75%），擊殺時額外獲得最高 +10% 稀有裝備／卡片尋寶機率，並永久提升 3 ATK 與 2 Hit。" },
gangster_paradise:{ name: "流氓天國", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "passive", max: 1, desc: "【小隊掩護神技】同小隊含 2 名以上流氓系角色並肩作戰時，非 MVP 魔物有 25% 機率發呆錯失攻擊，且自身 Flee +12、每秒額外自然恢復 +15 HP！" },
graffiti:         { name: "塗鴉", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "buff", sp: 18, max: 1, desc: "在地面繪製挑釁塗鴉標記，開啟 Buff 期間提升 15 ATK、10 Hit，並使怪物分神有 20% 機率攻擊落空！" },
flag_graffiti:    { name: "旗幟塗鴉", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "passive", max: 1, desc: "插上黑幫專屬戰旗，永久提升自身 12 ATK 與 8 Flee，並使同小隊打怪獲得經驗值額外 +3%（多隻流氓可疊加最高 +10%）！" },
cleaner:          { name: "清洗", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "heal", sp: 16, max: 1, desc: "噴灑溶劑清洗戰場與傷口，立即恢復自身生命並永久提升 5 點 MDEF。" },
rogue_remove_trap:{ name: "陷阱移除(流氓)", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "active", sp: 10, mult: 2.2, max: 1, desc: "拆除戰場陷阱並回收魔力（220% 傷害＋立即恢復 30 點 SP）。" },
close_confine:    { name: "自由保護", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "buff", sp: 25, max: 1, desc: "鎖定目標無法逃脫，永久提升 8 點 Hit 與 5 點 Flee。" },
divest_shield:    { name: "卸除盾牌", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "buff", sp: 25, max: 5, req: { divest_armor: 1 }, desc: "破壞敵人盾牌，使怪物承受所有傷害 +15%（20秒），每級提升 6 點 ATK。" },
divest_helm:      { name: "卸除頭盔", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "buff", sp: 25, max: 5, req: { divest_shield: 1 }, desc: "破壞敵人頭盔，使怪物承受魔法傷害 +25%（20秒），每級提升 6 點 MATK。" },
cross_impact:     { name: "十字斬", jobs: ["guillotine_cross"], type: "active", sp: 55, mult: 7.4, max: 5, desc: "斬首者招牌七連必殺斬（Lv.5 達 740% 物理傷害）；開啟《致命爪痕》狀態時威力額外 +35%！" },
rolling_cutter:   { name: "迴旋刀刃", jobs: ["guillotine_cross"], type: "active", sp: 40, mult: 5.6, max: 5, desc: "【拳刃限定】高速旋轉切割周圍怪群（560% 範圍傷害），每次施放累積 1 層旋轉計數（最高 10 層），強化下一發《迴旋十字斬》！" },
hallucination_walk:{ name: "幻影步", jobs: ["guillotine_cross", "shadow_cross"], type: "buff", sp: 55, max: 5, desc: "製造殘影高速移動，每級大幅提升 12 點 Flee 與 10 點 MDEF。" },
weapon_blocking:  { name: "武器抵禦", jobs: ["guillotine_cross", "shadow_cross"], type: "buff", sp: 35, max: 5, req: { left_hand_mastery: 3 }, desc: "開啟期間受近戰攻擊有 12%~20% 機率完全格擋（傷害 0）並自動反擊 150% ATK 斬擊，每級提升 6 DEF 與 4 Flee。" },
counter_slash:    { name: "反擊斬", jobs: ["guillotine_cross", "shadow_cross"], type: "active", sp: 42, mult: 6.0, max: 5, req: { weapon_blocking: 1 }, desc: "發動無視敵方防禦的高倍率旋風反擊斬（600% 無視防禦物理傷害）。" },
cloaking_exceed:  { name: "偽裝強化", jobs: ["guillotine_cross", "shadow_cross"], type: "buff", sp: 30, max: 5, req: { cloaking: 3 }, desc: "完美隱身潛行，每級提升 10 點 ATK 與 6 點 Flee。" },
dark_illusion:    { name: "黑色幻影", jobs: ["guillotine_cross", "shadow_cross"], type: "active", sp: 40, mult: 5.5, max: 5, req: { cloaking_exceed: 1 }, desc: "瞬移至目標身旁發動暗影突襲（550% 物理傷害）。" },
phantom_menace:   { name: "惡靈威脅", jobs: ["guillotine_cross", "shadow_cross"], type: "active", sp: 45, mult: 5.8, max: 1, req: { dark_illusion: 3 }, desc: "釋放暗影殺氣橫掃全場怪群（580% 範圍物理傷害，揭露並重創潛行敵人）。" },
cross_ripper_slasher:{ name: "迴旋十字斬", jobs: ["guillotine_cross", "shadow_cross"], type: "active", sp: 50, mult: 6.4, max: 5, req: { rolling_cutter: 1 }, desc: "【拳刃限定】消耗全部《迴旋刀刃》旋轉層數投出巨型十字氣刃橫掃全場，每層額外追加 +15% 範圍傷害（滿 10 層達 2.5 倍爆發）！" },
dark_claw:        { name: "致命爪痕", jobs: ["guillotine_cross", "shadow_cross"], type: "buff", sp: 50, max: 5, req: { dark_illusion: 5 }, desc: "撕裂敵人要害並標記弱點，開啟 Buff 期間最終 ATK +6%/級，且施放《十字斬》與《永恆斬擊》威力額外 +35%！" },
new_poison_research:{ name: "新毒研究", jobs: ["guillotine_cross", "shadow_cross"], type: "passive", max: 10, desc: "研究三轉劇毒配方，每級提升 8 點 ATK 與延長毒效。" },
create_new_poison:{ name: "新毒製作", jobs: ["guillotine_cross", "shadow_cross"], type: "passive", max: 1, req: { new_poison_research: 1 }, desc: "調配八種三轉劇毒藥劑，永久提升 20 點 ATK。" },
poisoning_weapon: { name: "劇毒武器", jobs: ["guillotine_cross", "shadow_cross"], type: "buff", sp: 40, max: 5, req: { create_new_poison: 1 }, desc: "在武器塗抹新毒，每級提升 14 點 ATK 與 2% Crit。" },
venom_impress:    { name: "毒耐性弱化", jobs: ["guillotine_cross", "shadow_cross"], type: "buff", sp: 35, max: 5, desc: "大幅削弱敵方毒屬性抗性，每級提升 12 點 ATK。" },
poison_smoke:     { name: "毒霧", jobs: ["guillotine_cross", "shadow_cross"], type: "magic", sp: 55, mult: 6.0, max: 5, req: { poisoning_weapon: 3 }, desc: "展開劇毒煙幕領域持續侵蝕全場敵軍。" },
weapon_crush:     { name: "卸除武裝", jobs: ["guillotine_cross", "shadow_cross"], type: "active", sp: 44, mult: 6.2, max: 5, req: { counter_slash: 1 }, desc: "反擊斬後續衍生技！猛擊敵人造成 620% 物理傷害並震落武器，使目標攻擊力下降 25%（15秒）。" },
poison_buster:    { name: "劇毒強制賦予", jobs: ["guillotine_cross", "shadow_cross"], type: "active", sp: 54, mult: 6.8, max: 5, req: { poisoning_weapon: 3 }, desc: "引爆中毒目標體內的劇毒造成 680% 爆發傷害，若目標處於中毒狀態威力額外 +30% 並延長中毒 15 秒！" },
antidote:         { name: "解毒劑", jobs: ["guillotine_cross", "shadow_cross"], type: "heal", sp: 25, max: 1, req: { new_poison_research: 5 }, desc: "解除所有新毒與異常狀態並恢復生命。" },
reproduce:        { name: "繁殖", jobs: ["shadow_chaser"], type: "passive", max: 10, desc: "進階技能記憶，每級永久提升 6 ATK 與 6 MATK，強化暗詠與複製技能威力。" },
triangle_shot:    { name: "三角射擊", jobs: ["shadow_chaser"], type: "active", sp: 45, mult: 6.2, max: 10, desc: "【弓限定】同時射出三支疾風箭矢重創目標（Lv.10 達 620% 傷害），並依 AGI 額外追加（AGI×4）敏捷連射傷害！" },
fatal_menace:     { name: "致命威脅", jobs: ["shadow_chaser"], type: "active", sp: 50, mult: 6.2, max: 10, desc: "【短劍/單手劍】高速瞬移橫掃全場怪群（Lv.10 達 620% 範圍物理傷害）。" },
auto_shadow_spell:{ name: "自動魅影念咒", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 55, max: 10, req: { reproduce: 5 }, desc: "暗詠流核心！開啟 Buff 期間每級提升 14 MATK 與攻速，且普攻命中時最高 30% 機率自動觸發暗詠元素魔法追擊！" },
shadow_form_adv:  { name: "魅影形態", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 50, max: 5, req: { stalk: 3 }, desc: "留下暗影分身代為承受傷害（開啟期間受擊減傷 25%），每級提升 8 點 Flee 與 6 點 DEF。" },
man_hole:         { name: "人孔", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 35, max: 3, desc: "在地面繪製黑洞陷阱，50% 機率將敵人困入黑洞定身 3 秒，每級提升 5 點 Flee。" },
chaos_panic:      { name: "混沌恐慌", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 40, max: 3, desc: "繪製混亂魔陣，50% 機率使敵人陷入混亂致盲 8 秒（攻擊 40% 機率揮空），每級提升 5 點 Hit。" },
maelstrom:        { name: "漩渦", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 50, max: 3, desc: "吸收敵方地面魔法轉化為自身魔力（開啟期間每秒額外回復 5 SP），每級提升 10 點 MDEF。" },
feint_bomb:       { name: "虛擊炸彈", jobs: ["shadow_chaser", "abyss_chaser"], type: "active", sp: 45, mult: 6.0, max: 3, desc: "留下假身引爆炸彈橫掃全場怪群（600% 範圍物理傷害）並後跳脫離。" },
severe_paint_fire:{ name: "烈火戰車", jobs: ["shadow_chaser", "abyss_chaser"], type: "magic", sp: 65, mult: 6.6, max: 5, desc: "彩繪火焰戰車衝撞燃燒全場怪群（660% 火屬性範圍魔法傷害）。" },
masquerade_weakness:{ name: "面具：弱化系列", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 45, max: 3, desc: "為敵人戴上弱化面具，使怪物攻擊力下降 20% 且承受所有傷害 +20%（20秒），每級提升 12 ATK 與 12 MATK。" },
invisibility:     { name: "透明術", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 60, max: 5, desc: "完全透明化攻擊（開啟期間暴擊傷害額外 +15%），每級提升 3% Crit 與 6 點 Flee。" },
deadly_infect:    { name: "致命感染", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 45, max: 5, req: { shadow_form_adv: 2 }, desc: "將劇毒病毒附著於武器，開啟 Buff 期間每級提升 15 ATK，且普攻有 35% 機率使敵人陷入中毒狀態 (12秒)！" },
body_painting:    { name: "人體彩繪", jobs: ["shadow_chaser", "abyss_chaser"], type: "active", sp: 48, mult: 5.6, max: 5, desc: "向四周噴灑魔力顏料橫掃全場怪群（560% 範圍傷害），並有 60% 機率使敵人陷入黑暗致盲狀態 (8秒)！" },
strip_accessory:  { name: "卸除配件", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 45, max: 5, req: { divest_helm: 3 }, desc: "卸除敵方飾品削弱全抗性，使怪物承受所有傷害 +15%（20秒），每級提升 14 ATK 與 14 MATK。" },
bloody_lust:      { name: "血腥欲望", jobs: ["shadow_chaser", "abyss_chaser"], type: "buff", sp: 55, max: 3, req: { body_painting: 2 }, desc: "在腳下繪製猩紅狂暴魔陣，開啟 Buff 期間最終 ATK +18%、攻速縮短 (-0.03s)，但 DEF 下降 15%。" },
escape:           { name: "緊急脫身", jobs: ["shadow_chaser", "abyss_chaser"], type: "active", sp: 40, mult: 5.4, max: 5, desc: "留下陷阱並向後瞬移脫離危險（540% 物理傷害），施放後 8 秒內自身 Flee +20！" },
shadow_sense:     { name: "暗影感知", jobs: ["shadow_cross"], type: "passive", max: 10, desc: "與深淵暗影融為一體，每級永久提升 35 ATK、4% Crit 與 8 Flee。" },
dancing_knife:    { name: "影刃旋舞", jobs: ["shadow_cross"], type: "active", sp: 74, mult: 9.0, max: 5, req: { shadow_sense: 1 }, desc: "十字影武練功核心！召喚環繞影刃持續切割全場怪群（900% 範圍傷害），40% 機率使敵人出血 15 秒。" },
shadow_dance:     { name: "舞動血刃", jobs: ["shadow_cross"], type: "active", sp: 78, mult: 9.3, max: 5, req: { dancing_knife: 2 }, desc: "高速旋轉利刃橫掃全場怪群（930% 範圍物理傷害，支援暴擊）。" },
shadow_stab:      { name: "十字斬擊", jobs: ["shadow_cross"], type: "active", sp: 82, mult: 9.6, max: 5, req: { shadow_sense: 2 }, desc: "從暗影死角發動無視防禦雙重致命突刺（960% 傷害＋額外追加 35% 無視防禦暴擊貫穿傷害）。" },
eternal_slash:    { name: "永恆斬擊", jobs: ["shadow_cross"], type: "active", sp: 88, mult: 10.0, max: 5, req: { cross_impact: 5 }, desc: "十字影武極速連斬奧義！在《魅影強化》狀態下威力額外 +40%（《暗影超越》或《致命影爪》期間再 +30%）！" },
shadow_strike:    { name: "暗影刺擊", jobs: ["shadow_cross"], type: "active", sp: 76, mult: 9.1, max: 5, req: { shadow_stab: 2 }, desc: "【短劍限定】對目標造成 3 次無視防禦近距離物理傷害（追加 25% 穿刺追傷），在《偽裝強化》狀態下威力額外 +20%！" },
savage_impact:    { name: "野蠻衝擊", jobs: ["shadow_cross"], type: "active", sp: 84, mult: 9.4, max: 10, req: { shadow_sense: 1 }, desc: "化作暗影殘像高速瞬移連斬橫掃全場怪群（Lv.10 達 940% 範圍傷害）；《暗影超越》期間威力再 +30%！" },
impact_crater:    { name: "神力撞擊", jobs: ["shadow_cross"], type: "active", sp: 98, mult: 10.4, max: 5, req: { rolling_cutter: 5, shadow_dance: 2 }, desc: "【拳刃限定】消耗全部《迴旋刀刃》旋轉層數重擊地面引發全場毀滅爆破，每層額外追加 +15% 範圍傷害（滿 10 層達 2.5 倍核爆）！" },
fatal_shadow_claw:{ name: "致命影爪", jobs: ["shadow_cross"], type: "buff", sp: 80, max: 10, req: { dark_claw: 3 }, desc: "撕裂敵人弱點標記，開啟 Buff 期間最終 ATK +4%/級（Lv.10 達 +40%）且提升 2% Crit/級。" },
illusion_shadow:  { name: "迷惑魅影", jobs: ["shadow_cross"], type: "buff", sp: 75, max: 5, req: { shadow_sense: 2 }, desc: "召喚魅影替身迷惑敵人，每級提升 12 點 Flee 與攻速。" },
potent_venom:     { name: "強效毒液", jobs: ["shadow_cross"], type: "buff", sp: 85, max: 10, req: { shadow_sense: 2 }, desc: "提煉四轉深淵劇毒，開啟 Buff 期間每級提升 22 點 ATK 與 2% Crit。" },
enchanting_shadow:{ name: "魅影強化", jobs: ["shadow_cross"], type: "buff", sp: 85, max: 10, req: { shadow_sense: 2 }, desc: "賦予暗影之力強化，開啟 Buff 期間最終 ATK +3.5%/級（Lv.10 達 +35%）與 4 Flee/級。" },
shadow_exceed:    { name: "暗影超越", jobs: ["shadow_cross"], type: "buff", sp: 105, max: 10, req: { enchanting_shadow: 3 }, desc: "超越暗殺者極限！開啟 Buff 期間每級提升 25 ATK、3% Crit、8 Flee，並使《永恆斬擊》與《野蠻衝擊》威力額外 +30%！" },

// === 服事系 ===
heal:             { name: "治癒術", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "heal", sp: 15, max: 10, desc: "消耗 SP 15，自動恢復目標 HP 血量（受 BaseLv 與 INT 加成）。" },
divine_protection:{ name: "天使之護", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "passive", max: 10, desc: "神聖庇護體魄，每級永久增加 3 點 DEF 與 1 點 MDEF。" },
demon_bane:       { name: "天使之擊", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "passive", max: 10, req: { divine_protection: 3 }, desc: "強化對不死與惡魔系特攻，每級永久增加 5 點 ATK 與 3 點 MATK。" },
blessing:         { name: "天使之賜福", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "buff", sp: 28, max: 10, req: { divine_protection: 5 }, desc: "【神聖祝福】開啟 Buff 期間每級提升 6 ATK、6 MATK 與 3 Hit（Lv.10 達 ATK+60、MATK+60、Hit+30）。" },
inc_agi:          { name: "加速術", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "buff", sp: 18, max: 10, req: { heal: 3 }, desc: "【敏捷祝福】開啟 Buff 期間每級提升攻速（縮短間隔 -0.015s）與 3 點 Flee(迴避)（Lv.10 達攻速 -0.15s、Flee+30）。" },
decrease_agi:     { name: "緩速術", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "buff", sp: 15, max: 10, req: { inc_agi: 1 }, desc: "【怪物減益 Debuff】降低敵人敏捷與攻速，使怪物攻擊力下降 15% 且有 20% 機率揮空 (Miss)。" },
signum_crucis:    { name: "天使之光", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "buff", sp: 20, max: 10, req: { demon_bane: 3 }, desc: "【不死/惡魔減防 Debuff】舉起十字聖光震懾邪惡，使不死與惡魔系魔物防禦崩潰（承受所有傷害 +20%，每級永久提升 2 Hit）。" },
ruwach:           { name: "光獵", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "buff", sp: 10, max: 1, desc: "召喚偵測光球環繞自身，開啟 Buff 期間提升 12 Hit 與 2% Crit（永久提升 4 Hit）。" },
ruwach_light:     { name: "神聖之光", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "magic", sp: 15, mult: 2.6, max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（服事 Job Lv.30 自動滿級）：召喚神聖之光裁決敵人（260% 聖屬性魔法傷害，對不死／惡魔系額外 +25% 聖屬性特攻）。" },
pneuma:           { name: "光之障壁", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "buff", sp: 15, max: 1, req: { ruwach: 1 }, desc: "【全小隊光環】展開神聖光壁抵擋遠距與魔法攻勢，開啟 Buff 期間全小隊受擊減傷 20% 且提升 8 DEF 與 8 MDEF。" },
aqua_benedicta:   { name: "製作聖水(天使之淚)", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura"], type: "buff", sp: 10, max: 1, desc: "消耗 100 Zeny 祝聖純水恢復 +45 SP，並賦予聖水加護（開啟 Buff 期間每 5 秒自動回魔 +5 SP，永久提升 50 MaxSP）。" },
teleport:         { name: "瞬間移動", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura", "cardinal", "inquisitor"], type: "passive", max: 2, disabledSkill: true, desc: "⛔ 本放置版無需地圖移動，此技能用不到（已停用升級）。" },
warp_portal:      { name: "傳送之陣", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura", "cardinal", "inquisitor"], type: "passive", max: 4, req: { teleport: 2 }, disabledSkill: true, desc: "⛔ 本放置版無需地圖傳送，此技能用不到（已停用升級）。" },
angelus:          { name: "天使之障壁", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura", "cardinal", "inquisitor"], type: "buff", sp: 25, max: 10, req: { divine_protection: 3 }, desc: "【全小隊光環】強化全隊聖光護甲，開啟 Buff 期間每級提升全小隊 5 點 DEF 與 3 點 MDEF（Lv.10 達全隊 DEF+50、MDEF+30）。" },
cure:             { name: "治療術", jobs: ["acolyte", "priest", "monk", "arch_bishop", "sura", "cardinal", "inquisitor"], type: "heal", sp: 15, max: 1, req: { heal: 2 }, desc: "解除沉默、混亂、黑暗與圍毆硬直狀態並額外恢復生命。" },
mace_mastery:     { name: "鈍器使用熟練度", jobs: ["priest", "arch_bishop", "cardinal"], type: "passive", max: 10, desc: "【鈍器/魔導書】強化戰鬥牧師近戰武藝，每級永久增加 5 點 ATK 與 2 點 Hit（Lv.10 達 ATK+50、Hit+20）。" },
impositio_manus:  { name: "神威祈福", jobs: ["priest", "arch_bishop"], type: "buff", sp: 25, max: 5, desc: "【單體祝福】開啟 Buff 期間每級提升目標 10 點物理攻擊力 (ATK)（Lv.5 達 ATK+50）。" },
kyrie_eleison:    { name: "霸邪之陣", jobs: ["priest", "arch_bishop"], type: "buff", sp: 30, max: 10, req: { angelus: 2 }, desc: "【神聖護盾】開啟 Buff 期間每級提升 4 點 DEF，並有 12%~30% 機率完全格擋近戰物理攻擊（傷害 0）！" },
magnificat:       { name: "聖母之頌歌", jobs: ["priest", "arch_bishop"], type: "buff", sp: 40, max: 5, desc: "【全小隊光環】大幅加速全隊 SP 自然回復速度，開啟 Buff 期間全小隊每秒額外回魔 +5 SP/級（Lv.5 達 +25 SP/秒）。" },
gloria:           { name: "幸運之頌歌", jobs: ["priest", "arch_bishop"], type: "buff", sp: 20, max: 5, req: { kyrie_eleison: 4, magnificat: 3 }, desc: "【全小隊光環】頌唱幸運讚美詩，開啟 Buff 期間每級提升全小隊 3% Crit(暴擊率)（Lv.5 達全隊 +15% Crit）。" },
suffragium:       { name: "犧牲祈福", jobs: ["priest", "arch_bishop"], type: "buff", sp: 20, max: 3, req: { impositio_manus: 2 }, desc: "【單體祝福】大幅縮短詠唱時間，開啟 Buff 期間每級提升目標 14 點 MATK 與攻速（縮短間隔 -0.015s/級）。" },
aspersio:         { name: "灑水祈福", jobs: ["priest", "arch_bishop"], type: "buff", sp: 22, max: 5, req: { aqua_benedicta: 1, impositio_manus: 3 }, desc: "【聖屬性賦予】消耗 100z 聖水為武器賦予聖屬性，開啟 Buff 期間每級提升 8 點 ATK，且攻擊不死／惡魔系魔物額外 +20% 聖屬性傷害！" },
sanctuary:        { name: "光耀之堂", jobs: ["priest", "arch_bishop"], type: "heal", sp: 35, max: 10, req: { heal: 1 }, desc: "【群體治癒法陣】展開神聖光陣一次替全小隊多名受傷隊友恢復大量 HP（受 BaseLv 與 INT 加成）。" },
turn_undead:      { name: "轉生術", jobs: ["priest", "arch_bishop"], type: "magic", sp: 40, mult: 5.8, max: 10, req: { resurrection: 1, lex_divina: 3 }, desc: "【不死系淨化】以聖光淨化不死系魔物（580% 聖屬性傷害），對不死系額外 +35% 傷害並有最高 40% 機率觸發聖光淨化即死級重創！" },
lex_aeterna:      { name: "天使之怒", jobs: ["priest", "arch_bishop"], type: "buff", sp: 25, max: 1, req: { lex_divina: 5 }, desc: "【招牌雙倍易傷 Debuff】降下神聖審判烙印，使目標承受的下一次攻擊或魔法傷害直接翻倍（200% 致命爆發）！" },
magnus_exorcismus:{ name: "十字驅魔攻擊", jobs: ["priest", "arch_bishop"], type: "magic", sp: 65, mult: 5.4, max: 10, req: { turn_undead: 3, lex_aeterna: 1, safety_wall_pri: 1 }, desc: "【全場驅魔禁咒】在地面刻畫巨大神聖十字架持續淨化全場怪群（Lv.10 達 540% 聖屬性範圍傷害，對不死／惡魔系額外 +30% 淨化傷）。" },
acolyte_sp_rec:   { name: "禪心(回魔)", jobs: ["priest", "arch_bishop", "cardinal"], type: "passive", max: 10, desc: "祭司冥想回魔，每級每秒額外自動恢復 3 點 SP。" },
lex_divina:       { name: "沉默之術", jobs: ["priest", "arch_bishop", "cardinal"], type: "buff", sp: 20, max: 10, req: { ruwach: 1 }, desc: "【怪物減益 Debuff】封印敵方施法能力，使怪物攻擊力下降 20%（每級永久提升 2 點 Hit 與 2 點 Flee）。" },
resurrection:     { name: "復活術", jobs: ["priest", "arch_bishop", "cardinal"], type: "heal", sp: 60, max: 4, req: { acolyte_sp_rec: 4, recovery: 1 }, desc: "【原地復活】喚醒陣亡隊友並恢復 10%~80% 生命值（每級永久提升 200 MaxHP）。" },
recovery:         { name: "痊癒術", jobs: ["priest", "arch_bishop", "cardinal"], type: "heal", sp: 10, max: 1, req: { cure: 1 }, desc: "解除隊友冰凍、石化、暈眩與硬直狀態並額外恢復生命。" },
status_recovery:  { name: "緩毒術", jobs: ["priest", "arch_bishop", "cardinal"], type: "heal", sp: 12, max: 1, req: { recovery: 1 }, desc: "解除劇毒狀態並恢復生命，永久提升 4 點 MDEF。" },
safety_wall_pri:  { name: "暗之障壁(祭司)", jobs: ["priest", "arch_bishop", "cardinal"], type: "buff", sp: 30, max: 10, req: { sanctuary: 3, aspersio: 4 }, desc: "【近戰絕對防禦】召喚防禦結界，開啟 Buff 期間每級提升 4 點 DEF，並有 15%~35% 機率完全抵擋近戰物理攻擊（傷害 0）！" },
bs_sacramenti:    { name: "聖之祈福(鎧甲)", jobs: ["priest", "arch_bishop", "cardinal"], type: "buff", sp: 35, max: 5, req: { gloria: 3, aspersio: 5 }, desc: "【全小隊光環】賦予全隊鎧甲神聖屬性，開啟 Buff 期間每級提升全小隊 6 點 DEF 與 6 點 MDEF（Lv.5 達全隊雙防 +30）。" },


iron_fists:       { name: "鐵沙掌", jobs: ["monk", "sura"], type: "passive", max: 10, desc: "【空手/拳套】修煉剛猛掌力，每級永久增加 7 點物理攻擊力 (ATK)（Lv.10 達 ATK+70）。" },
call_spirits:     { name: "蓄氣", jobs: ["monk", "sura"], type: "buff", sp: 15, max: 5, req: { iron_fists: 2 }, desc: "【氣彈凝聚】凝聚神聖氣彈護體，開啟 Buff 期間每級提升 8 點 ATK 與 3 點 Hit（Lv.5 達 ATK+40、Hit+15）。" },
investigate:      { name: "浸透勁", jobs: ["monk", "sura"], type: "active", sp: 22, mult: 4.2, max: 5, req: { call_spirits: 3 }, desc: "【破甲真傷】將氣勁貫穿敵方護甲（420% 傷害＋無視防禦並依目標等級與防禦追加高倍率穿透真實傷害，防越硬打越痛）！" },
finger_offensive: { name: "彈指神通", jobs: ["monk", "sura"], type: "active", sp: 26, mult: 4.6, max: 5, req: { investigate: 3 }, desc: "【遠距離氣功五連擊】將凝聚的氣彈化作光束遠距離連續轟擊目標（Lv.5 達 460% 必中遠距離物理傷害）。" },
chain_combo:      { name: "六合拳", jobs: ["monk", "sura"], type: "active", sp: 25, mult: 4.3, max: 5, req: { iron_fists: 5 }, desc: "【武道家連招起手】主動施放造成 430% 傷害；且普攻命中時有 20%~30% 機率自動發動《六合拳》連擊追傷（已習得後續連招時還會順勢打出連段追擊）！" },
raging_thrust:    { name: "連環全身掌", jobs: ["monk", "sura", "inquisitor"], type: "active", sp: 26, mult: 4.5, max: 5, req: { chain_combo: 3 }, desc: "【連招二段】銜接六合拳後的疾風四連掌擊（450% 物理傷害），並有 50% 機率震懾敵人硬直 1.5 秒！" },
raging_quadruple: { name: "猛龍誇強(二轉)", jobs: ["monk", "sura"], type: "active", sp: 28, mult: 4.8, max: 5, req: { raging_thrust: 3 }, desc: "【連招三段終結】武道家二轉高階連招終結掌（480% 物理傷害＋額外追加 25% 無視防禦氣勁傷害）。" },
asura_strike:     { name: "阿修羅霸凰拳", jobs: ["monk", "sura"], type: "active", sp: 65, mult: 7.5, max: 5, req: { fury: 3, finger_offensive: 3, raging_quadruple: 3 }, desc: "【終極一擊必殺】爆氣（或潛龍昇天）狀態下消耗全部剩餘 SP 轉化為毀天滅地的無視防禦真實傷害（剩餘 SP × (3.5 + Lv×0.5)，Lv.5 達剩餘 SP 6 倍真傷；未開爆氣時威力減半）！" },
spirit_recovery:  { name: "運氣調息", jobs: ["monk", "sura", "inquisitor"], type: "passive", max: 5, req: { blade_stop: 2 }, desc: "坐下調息快速恢復氣血，每級每秒額外自動恢復 6 點 HP 與 3 點 SP（Lv.5 達每秒 HP+30、SP+15）。" },
absorb_spirits:   { name: "吸氣", jobs: ["monk", "sura", "inquisitor"], type: "buff", sp: 5, max: 1, req: { call_spirits: 5 }, desc: "吸收氣彈與敵方魔力轉化為自身魔力，施放時立即恢復 +60 SP（永久提升 40 點 MaxSP）。" },
fury:             { name: "爆氣", jobs: ["monk", "sura", "inquisitor"], type: "buff", sp: 25, max: 5, req: { absorb_spirits: 1 }, desc: "【爆氣解放】解放體內潛能進入爆氣狀態，開啟 Buff 期間每級提升 3% Crit(暴擊率) 與 10 點 ATK（Lv.5 達 Crit+15%、ATK+50，並解鎖阿修羅霸凰拳完全威力）！" },
mental_strength:  { name: "金剛不壞", jobs: ["monk", "sura", "inquisitor"], type: "buff", sp: 60, max: 5, req: { fury: 3 }, desc: "【神級減傷坦克 Buff】將肉體鍛鍊至金剛不壞之境，開啟 Buff 期間每級提升 12 DEF 與 12 MDEF（Lv.5 達雙防+60），並直接減免 60% 怪物傷害（攻速微降 +0.06s）！" },
dodge_monk:       { name: "移花接木", jobs: ["monk", "sura", "inquisitor"], type: "passive", max: 10, req: { iron_fists: 5, call_spirits: 5 }, desc: "精通卸力身法，每級永久增加 2 點 Flee(迴避) 與 2 點 DEF（Lv.10 達 Flee+20、DEF+20）。" },
blade_stop:       { name: "真劍百破道", jobs: ["monk", "sura", "inquisitor"], type: "buff", sp: 20, max: 5, req: { dodge_monk: 5 }, desc: "【空手接白刃】架起反制架勢，開啟 Buff 期間每級提升 4 DEF 與 3 Hit，且受近戰攻擊時有 25% 機率完全架開攻擊（傷害 0）並定身敵人 2 秒！" },
snap:             { name: "弓身彈影", jobs: ["monk", "sura", "inquisitor"], type: "buff", sp: 15, max: 1, req: { mental_strength: 3, spirit_recovery: 2 }, desc: "瞬間閃現機動身法，開啟 Buff 期間提升 15 Flee 與 10 Hit（永久提升 8 點 Flee 與 5 點 Hit）。" },

judex:            { name: "審判", jobs: ["arch_bishop"], type: "magic", sp: 50, mult: 6.2, max: 5, req: { turn_undead: 1 }, desc: "大主教練功招牌範圍聖光法術！召喚神聖雷光橫掃全場怪群（620% 聖屬性範圍魔法傷害，受《天罰》增幅）。" },
adoramus:         { name: "謳歌(讚美歌)", jobs: ["arch_bishop"], type: "magic", sp: 78, mult: 7.4, max: 10, req: { magnus_exorcismus: 1, judex: 5, ancilla: 1 }, desc: "大主教單體極限爆發聖法！降下強烈聖光柱重創強敵（Lv.10 達 740% 聖屬性傷害，70% 機率致盲 8 秒，受《天罰》增幅）。" },
clementia:        { name: "慈悲術", jobs: ["arch_bishop"], type: "buff", sp: 55, max: 3, req: { blessing: 10 }, desc: "【全小隊光環】群體強化版天使之賜福（不與天使之賜福重複疊加），開啟 Buff 期間依等級提升全小隊 ATK/MATK +24/級、Hit +10/級（Lv.3 達全隊 ATK/MATK+72、Hit+30）。" },

highness_heal:    { name: "高階治癒術", jobs: ["arch_bishop", "cardinal"], type: "heal", sp: 45, max: 5, req: { renovatio: 1 }, desc: "大主教單體緊急大補血！治癒恢復量高達一般治癒術的 2.2 倍，拯救殘血坦克神技。" },
duple_light:      { name: "二道聖光", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 50, max: 10, req: { aspersio: 1 }, desc: "【戰鬥牧師核心 Buff】召喚物魔雙聖光護體，開啟 Buff 期間每級提升 15 ATK 與 15 MATK，且普攻有 45% 機率自動追擊（ATK×0.8 + MATK×1.2）無視防禦聖光傷害！" },
sacrament:        { name: "聖典", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 60, max: 5, req: { expiatio: 1, epiclesis: 1 }, desc: "【聖典詠唱加速】大幅縮短固定詠唱與延遲，開啟 Buff 期間每級提升目標 18 MATK 與攻速（縮短間隔 -0.02s/級，Lv.5 達 MATK+90、攻速 -0.10s）。" },
lauda_agnus:      { name: "羔羊歌頌", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 45, max: 4, req: { status_recovery: 1, recovery: 1 }, desc: "【全小隊光環】群體淨化異常並強化體魄，開啟 Buff 期間每級提升全小隊 400 MaxHP 與 8 MDEF（Lv.4 達全隊 MaxHP+1600、MDEF+32）。" },
lauda_ramus:      { name: "感恩歌", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 45, max: 4, req: { lauda_agnus: 2 }, desc: "【全小隊光環】激勵全隊戰鬥士氣，開啟 Buff 期間每級提升全小隊 4% Crit(暴擊率) 與 12 ATK（Lv.4 達全隊 Crit+16%、ATK+48）。" },
dragon_combo:     { name: "雙龍腳", jobs: ["sura"], type: "active", sp: 45, mult: 5.8, max: 10, desc: "修羅三轉連擊起手技，高速雙連踢重創目標並使下一發《大纏崩捶》威力 +25%！" },
fallen_empire:    { name: "大纏崩捶", jobs: ["sura"], type: "active", sp: 55, mult: 6.5, max: 10, req: { dragon_combo: 1 }, desc: "雙龍腳後續必殺重拳（650% 物理傷害），消耗《雙龍腳》連段狀態時額外追加 +25% 內勁爆發傷害！" },
knuckle_arrow:    { name: "修羅身彈", jobs: ["sura"], type: "active", sp: 50, mult: 6.0, max: 10, desc: "化作流星高速突進撞擊敵人（600% 物理傷害），並有 50% 機率將敵人向後擊退硬直 1.5 秒！" },
tiger_cannon:     { name: "虎砲", jobs: ["sura"], type: "active", sp: 80, mult: 7.2, max: 10, req: { fallen_empire: 3 }, desc: "【練功核爆範圍神技】消耗氣彈釋放猛虎咆哮衝擊波橫掃全場怪群（720%＋依 MaxHP 與 MaxSP 追加無視防禦氣彈轟炸，在《潛龍昇天》狀態下再 +30%）！" },
gates_of_hell:    { name: "羅剎破凰擊", jobs: ["sura"], type: "active", sp: 90, mult: 8.0, max: 10, req: { tiger_cannon: 5, rising_dragon: 5 }, desc: "【修羅終極奧義】凝聚全部氣彈轟出毀天滅地破凰必殺拳（Lv.10 達 800% 全場橫掃，對半血以下目標再追加 +35% 斬殺傷害，《潛龍昇天》期間再 +30%）！" },

// === 商人系（一轉商人 ➔ 二轉鐵匠 ➔ 轉生神工匠） ===

loud_voice:       { name: "大聲吶喊", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic"], type: "buff", sp: 8, max: 1, desc: "開啟 Buff 期間提升 20 ATK 與 8 Hit（且永久提升 10 點基礎 ATK）。" },
mammonite:        { name: "金錢攻擊", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic"], type: "active", sp: 15, mult: 6.0, max: 10, desc: "消耗 Zeny 揮出強力重擊（Lv.10 達 600% 單體物理傷害，消耗等級×30z 額外追加 15% 重擊傷）。" },
cart_revolution:  { name: "手推車攻擊", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic"], type: "active", sp: 20, mult: 3.0, max: 1, desc: "揮動滿載手推車橫掃全場怪群（300% 範圍物理傷害），並有 50% 機率將怪物向後擊退硬直 1.5 秒。" },
discount:         { name: "低價買進", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic"], type: "passive", max: 10, desc: "向道具商人購買藥水與裝備享受折扣優惠（隊伍含商人系享 8 折）。" },
overcharge:       { name: "高價賣出", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic"], type: "passive", max: 10, desc: "賣出倉庫白裝與雜物時獲得 +24% 額外 Zeny。" },
enlarge_weight:   { name: "負重量上升", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 10, desc: "提升負重上限與體魄，每級永久增加 150 點 MaxHP。" },
pushcart:         { name: "改裝手推車", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 10, desc: "解鎖並強化手推車載重，每級增加 5 點 ATK（同步強化《手推車終結技》傷害）。" },
vending:          { name: "露天商店", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 10, req: { pushcart: 3 }, desc: "開設露天攤位交易，每級提升打怪 Zeny 收益 +3%（滿級 +30%），並解鎖未來拍賣場高價上架欄位。" },
item_appraisal:   { name: "物品鑑定", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 1, desc: "鑑定未知裝備與弱點，永久提升 5 點 Hit(命中)。" },
buying_store:     { name: "開設採購商店", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 1, req: { vending: 1 }, desc: "專精高價值品交易（高精煉裝備、卡片、稀有礦石），永久提升 10 Hit 與 3% Crit，並解鎖未來虛擬玩家高價收購單資格！" },
change_cart_2:    { name: "改裝手推車2", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 1, isQuest: true, reqJobLv: 40, req: { pushcart: 5 }, desc: "★任務習得（商人 Job Lv.40 自動滿級）：進階手推車改裝，永久提升 12 點 ATK 與 250 點 MaxHP。" },
greed:            { name: "貪婪", jobs: ["blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 1, desc: "一鍵拾取周圍所有戰利品，永久提升打怪 Zeny 收益 +15% 與掉寶手感。" },
cart_boost:       { name: "手推車加速", jobs: ["blacksmith", "alchemist", "mechanic", "genetic"], type: "buff", sp: 20, max: 1, requireRebirth: true, desc: "進階二轉專屬：啟動手推車渦輪加速，開啟 Buff 期間大幅提升攻速（縮短間隔 -0.06s）與 15 點 Flee！" },
hilt_binding:     { name: "武器保有(ATK)", jobs: ["blacksmith", "mechanic"], type: "passive", max: 1, desc: "精通武器握持與結構，永久增加 20 點物理攻擊力 (ATK)。" },
weaponry_research:{ name: "武器研究", jobs: ["blacksmith", "mechanic"], type: "passive", max: 10, desc: "精研兵器構造，每級提升 6 ATK 與 3 Hit。" },
hammer_fall:      { name: "大地之擊", jobs: ["blacksmith", "mechanic"], type: "active", sp: 18, mult: 3.4, max: 5, desc: "揮動重鎚猛擊地面引發地震波橫掃全場怪群（340% 範圍傷害），並有最高 70% 機率使敵人陷入暈眩 3 秒！" },
adrenaline_rush:  { name: "速度激發", jobs: ["blacksmith", "mechanic"], type: "buff", sp: 32, max: 5, desc: "【全小隊光環】激發全隊武器揮舞極速，開啟 Buff 期間每級縮短全小隊攻擊間隔 (-0.025s，Lv.5 達全隊 -0.125s)！" },
overthrust:       { name: "凶砍", jobs: ["blacksmith", "mechanic"], type: "buff", sp: 28, max: 5, desc: "【全小隊光環】強化全隊兵器破壞力，開啟 Buff 期間每級提升全小隊最終物理攻擊力 (ATK) 5%（Lv.5 達全隊 +25%）！" },
weapon_perfection:{ name: "無視體型攻擊", jobs: ["blacksmith", "mechanic"], type: "buff", sp: 25, max: 5, desc: "【全小隊光環】破除武器對大中小體型魔物的傷害懲罰，開啟 Buff 期間每級提升全小隊 5 ATK 與 4 Hit！" },
skin_tempering:   { name: "強化火屬性", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 5, desc: "長期在鍛造爐前淬鍊肉體，原版效果：每級增加火屬性耐性 +4%（Lv.5 達 +20%）、無屬性耐性 +1%（Lv.5 達 +5%）。" },
find_ore:         { name: "尋找礦石", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 1, req: { weapon_perfection: 1, skin_tempering: 1 }, desc: "精通礦脈探勘，打怪獲得神之金屬／鋁的掉落率額外 +3%，並永久提升 5 點 Hit。" },
iron_tempering:   { name: "鐵製造", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 5, desc: "精煉礦脈辨識，每級提升打怪獲得神之金屬／鋁機率 +1%（滿級 +5%），並永久增加 4 點 ATK。" },
steel_tempering:  { name: "鋼製造", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 5, req: { iron_tempering: 1 }, desc: "掌握高強度金屬提煉，每級提升打怪獲得神之金屬／鋁機率 +1.5%（滿級 +7.5%），並永久增加 5 ATK 與 2 DEF。" },
enchanted_stone:  { name: "屬性石製造", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 5, req: { iron_tempering: 1 }, desc: "元素魔石探勘，每級提升打怪獲得稀有卡片掉落率 +0.5%（滿級 +2.5%），並永久提升 6 MATK 與 2% Crit。" },
oridecon_research:{ name: "神之金屬研究", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 5, desc: "精通高級礦石鍛造，每級增加 8 點物理攻擊力 (ATK)。" },
weapon_repair:    { name: "武器修理", jobs: ["blacksmith", "mechanic", "meister"], type: "buff", sp: 15, max: 1, desc: "修復並保養全隊武裝，永久提升 8 點 ATK 與 5 點 DEF。" },
weapon_refine_sk: { name: "武器精煉", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 10, requireRebirth: true, req: { oridecon_research: 1 }, desc: "進階二轉神工匠專屬：大師級精煉技藝，每級永久提升 15 ATK 與 3% Crit（未來系統大更新將連動提升全隊精煉成功率）！" },
smith_forging:    { name: "武器製作(7系整合)", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 10, desc: "整合短劍/單雙手劍/斧/拳套/鈍器/長矛七大鍛造學！每級提升 6 ATK 與 2% Crit，未來拍賣場實作時高精煉武器賣給虛擬玩家成交價 +5%/級（滿級 +50%）！" },
meltdown:         { name: "野蠻凶砍", jobs: ["blacksmith", "mechanic", "meister"], type: "buff", sp: 40, max: 10, requireRebirth: true, req: { overthrust: 3 }, desc: "進階二轉神工匠專屬：開啟 Buff 期間最終 ATK +2.5%/級（Lv.10 達 +25%），且物理攻擊有 35% 機率粉碎敵方護甲（承受物理傷害 +20% 持續 12 秒）！" },
maximize_power_adv:{ name: "武器值最大化", jobs: ["blacksmith", "mechanic", "meister"], type: "buff", sp: 30, max: 5, req: { weapon_perfection: 3 }, desc: "永遠打出武器最高浮動上限威力，開啟 Buff 期間每級提升 12 ATK、4 Hit 與 2% Crit。" },
full_adrenaline:  { name: "所有速度激發", jobs: ["blacksmith", "mechanic", "meister"], type: "buff", sp: 50, max: 1, requireRebirth: true, req: { adrenaline_rush: 5 }, desc: "進階二轉神工匠專屬：解放全武器種類極限攻速，開啟 Buff 期間額外縮短全小隊攻擊間隔 (-0.06s)！" },
axe_mastery:      { name: "斧頭與單手劍使用熟練度", jobs: ["alchemist", "genetic"], type: "passive", max: 10, desc: "每級永久增加 6 點物理攻擊力 (ATK)。" },
potion_research:  { name: "知識藥水", jobs: ["alchemist", "genetic"], type: "passive", max: 10, desc: "精研藥理構造，每級提升 50 點 MaxSP 與補品回復效能 +2%（滿級 +20%）。" },
prepare_potion:   { name: "配藥", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 10, req: { potion_research: 5 }, desc: "調和各種回復與屬性藥水，每級提升 60 點 MaxSP，未來拍賣場系統實作時高價值煉金藥劑賣給虛擬玩家成交價 +4%/級（滿級 +40%）！" },
potion_pitcher:   { name: "藥水投擲", jobs: ["alchemist", "genetic", "biolo"], type: "heal", sp: 15, max: 5, req: { potion_research: 3 }, desc: "向同小隊隊友精準投擲回復藥水，高效恢復目標 HP 血量。" },
bioethics:        { name: "生命倫理(生命體)", jobs: ["alchemist", "genetic"], type: "passive", max: 1, desc: "領悟生命創造禁忌，解鎖生命體召喚並永久提升 25 ATK/MATK。" },
acid_terror:      { name: "強酸攻擊", jobs: ["alchemist", "genetic"], type: "active", sp: 20, mult: 4.8, max: 10, req: { prepare_potion: 5 }, desc: "消耗 Zeny（等級×80z）投擲強酸雨橫掃全場怪群（Lv.10 達 480% 無視防禦傷害），並有 50% 機率使敵人出血 12 秒！" },
bomb_demonstration:{ name: "火煙瓶投擲", jobs: ["alchemist", "genetic"], type: "active", sp: 24, mult: 4.5, max: 5, req: { prepare_potion: 4 }, desc: "消耗 Zeny（等級×120z）引爆烈焰火海橫掃全場怪群（450% 火屬性範圍傷害＋持續灼燒扣血 10 秒）！" },
summon_flora:     { name: "生物調撥", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 30, max: 5, req: { prepare_potion: 6 }, desc: "召喚食人花、曼陀羅魔花協同作戰，開啟 Buff 期間每級提升 12 MATK 並自動噴射毒刺追擊！" },
summon_marine_sphere:{ name: "氣泡蟲召喚", jobs: ["alchemist", "genetic", "biolo"], type: "active", sp: 25, mult: 3.8, max: 5, req: { prepare_potion: 2 }, desc: "召喚自爆水球衝撞敵陣橫掃全場怪群（380% 水屬性範圍傷害＋50% 擊退硬直 1.5 秒）！" },
chem_protect_helm:{ name: "化學頭盔保護", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 20, max: 5, req: { potion_research: 2 }, desc: "【全小隊光環】消耗 Zeny（等級×50z）為全隊頭盔鍍上化學護膜，開啟期間提升全小隊 4 點 MDEF/級！" },
chem_protect_shield:{ name: "化學盾牌保護", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 20, max: 5, req: { chem_protect_helm: 3 }, desc: "【全小隊光環】消耗 Zeny（等級×50z）為全隊盾牌鍍上化學護膜，開啟期間提升全小隊 5 點 DEF/級！" },
chem_protect_armor:{ name: "化學鎧甲保護", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 25, max: 5, req: { chem_protect_shield: 3 }, desc: "【全小隊光環】消耗 Zeny（等級×50z）為全隊鎧甲鍍上化學護膜，開啟期間提升全小隊 200 點 MaxHP/級！" },
chem_protect_weapon:{ name: "化學武器保護", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 25, max: 5, req: { chem_protect_armor: 3 }, desc: "【全小隊光環】消耗 Zeny（等級×50z）為全隊武器鍍上化學護膜，開啟期間提升全小隊 6 點 ATK/級！" },
full_chem_protect:{ name: "所有化學武器保護", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 40, max: 5, requireRebirth: true, req: { chem_protect_weapon: 5 }, desc: "【全小隊光環】進階二轉創造者專屬：消耗 Zeny（等級×50z）為全隊四件裝備鍍上頂級護膜，開啟期間提升全小隊 12 ATK/級、12 DEF/級 與 300 MaxHP/級！" },
homun_rest:       { name: "安息", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 1, req: { bioethics: 1 }, desc: "讓生命體休息保存體力，永久提升 150 點 MaxHP。" },
call_homunculus:  { name: "生命體召喚", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 30, max: 1, req: { homun_rest: 1 }, desc: "召喚培養的生命體並肩作戰，開啟期間每回合自動發動奧義連擊追傷（永久提升 20 ATK/MATK）。" },
resurrect_homun:  { name: "復活生命體", jobs: ["alchemist", "genetic", "biolo"], type: "heal", sp: 45, max: 5, req: { call_homunculus: 1 }, desc: "喚醒倒下的生命體，每級提升 200 點 MaxHP。" },
bio_cannibalize:  { name: "生命工學研究", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 5, req: { call_homunculus: 1 }, desc: "提升生命體戰力與親密度，每級增加 8 ATK 與 8 MATK（同步強化生命體協戰傷害）。" },
homun_evolution:  { name: "生命體進化(培養/治癒/奧義)", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 5, req: { call_homunculus: 1 }, desc: "整合生命體培養、治癒與攻擊力訓練！每級提升生命體協戰傷害 +15%、自身每秒自然回血 +10 HP 與 10 ATK/MATK。" },
berserk_pitcher:  { name: "紅色克投擲(菠色克藥水)", jobs: ["alchemist", "genetic", "biolo"], type: "buff", sp: 25, max: 1, isQuest: true, reqJobLv: 35, desc: "★任務習得（鍊金術師 Job Lv.35 自動滿級）：飲用特製菠色克藥水，開啟 Buff 期間大幅縮短攻擊間隔 (-0.04s) 並提升 15 ATK！" },
slim_prepare_123: { name: "寬廣配藥 1~3(高階煉金學)", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 1, isQuest: true, reqJobLv: 40, req: { prepare_potion: 5 }, desc: "★任務習得（鍊金術師 Job Lv.40 自動滿級）：精通高純度藥水煉成！永久提升 15 MATK、150 MaxSP，未來拍賣場系統實作時高價值煉金藥劑賣給虛擬玩家成交價額外 +25%！" },
axe_tornado:      { name: "戰斧颶風", jobs: ["mechanic"], type: "active", sp: 48, mult: 7.2, max: 5, req: { axe_training: 1 }, desc: "機械工匠招牌清怪神技！高速旋轉戰斧捲起風屬性暴風橫掃全場怪群（720% 範圍傷害＋依 VIT 追加體魄風壓傷害）。" },
axe_boomerang:    { name: "迴旋斧", jobs: ["mechanic"], type: "active", sp: 40, mult: 6.2, max: 5, req: { axe_training: 1 }, desc: "將戰斧如迴力鏢般遠距投擲重創目標（620% 傷害），並有 50% 機率將敵人向後擊退硬直 1.5 秒！" },
vulcan_arm:       { name: "火神砲", jobs: ["mechanic"], type: "active", sp: 38, mult: 5.8, max: 3, req: { knuckle_boost: 2 }, desc: "魔導機甲手臂重機槍高速連射子彈掃射目標（580% 物理傷害）。" },
knuckle_boost:    { name: "噴射飛拳", jobs: ["mechanic"], type: "active", sp: 42, mult: 6.2, max: 5, req: { madogear_license: 1 }, desc: "發射火箭推進機械拳套遠距轟擊目標（620% 物理傷害）。" },
pile_bunker:      { name: "衝擊椎", jobs: ["mechanic"], type: "active", sp: 50, mult: 7.4, max: 3, req: { knuckle_boost: 2 }, desc: "以超高速螺旋鑽頭貫穿敵方護甲（740% 物理傷害），並使目標承受物理傷害 +20%（12秒）！" },
flame_launcher_mado:{ name: "火焰噴射器", jobs: ["mechanic"], type: "active", sp: 46, mult: 6.5, max: 3, req: { vulcan_arm: 1 }, desc: "噴射高溫烈焰橫掃全場怪群（650% 火屬性範圍傷害），並使敵人陷入持續灼燒狀態 (10秒)。" },
cold_slower:      { name: "液體冷卻彈", jobs: ["mechanic"], type: "active", sp: 46, mult: 6.5, max: 3, req: { vulcan_arm: 1 }, desc: "發射極寒冷凍彈橫掃全場怪群（650% 水屬性範圍傷害），並有 60% 機率使敵人陷入凍結狀態 (3秒)。" },
arms_cannon:      { name: "加農砲", jobs: ["mechanic"], type: "active", sp: 62, mult: 8.2, max: 5, req: { flame_launcher_mado: 2, cold_slower: 2 }, desc: "魔導機甲主力重砲！發射超高爆加農砲彈轟炸全場怪群（820% 必中範圍物理傷害）。" },
lava_flow:        { name: "岩漿噴發", jobs: ["mechanic"], type: "magic", sp: 58, mult: 7.0, max: 5, req: { fire_earth_research: 1 }, desc: "敲擊大地引發滾燙岩漿噴湧橫掃全場（700% 火屬性範圍傷害＋持續灼燒 10 秒）。" },
lava_slide_mech:  { name: "烈火戰車(機甲)", jobs: ["mechanic"], type: "active", sp: 60, mult: 7.1, max: 5, req: { fire_earth_research: 2 }, desc: "機械工匠火海領域技！在地面鋪設高溫火焰領域橫掃全場怪群（710% 火屬性範圍傷害＋灼燒 10 秒）。" },
axe_training:     { name: "斧頭鍛鍊", jobs: ["mechanic", "meister"], type: "passive", max: 10, desc: "機械工匠斧系核心被動，每級永久提升 16 ATK 與 4 Hit。" },
power_swing:      { name: "揮斧重擊", jobs: ["mechanic", "meister"], type: "active", sp: 46, mult: 7.0, max: 10, req: { axe_boomerang: 3 }, desc: "高倍率單體重斧劈砍（700% 物理傷害），40% 機率使敵人暈眩 2 秒，且普攻有 25% 機率自動追擊《迴旋斧》！" },
madogear_license: { name: "魔導機甲執照", jobs: ["mechanic", "meister"], type: "passive", max: 5, desc: "駕駛魔導機甲作戰，每級永久提升 800 MaxHP 與 15 DEF。" },
mado_accel:       { name: "魔導機甲加速", jobs: ["mechanic", "meister"], type: "buff", sp: 40, max: 3, req: { madogear_license: 1 }, desc: "啟動機甲渦輪加速器，開啟 Buff 期間每級縮短攻擊間隔 (-0.02s) 與提升 8 點 Flee。" },
mado_repair:      { name: "修復(機甲)", jobs: ["mechanic", "meister"], type: "heal", sp: 45, max: 5, req: { madogear_license: 1 }, desc: "緊急修復機甲裝甲，恢復大量 HP 血量。" },
mado_hover_slide: { name: "懸停/大步前進與後退", jobs: ["mechanic", "meister"], type: "passive", max: 3, req: { madogear_license: 1 }, desc: "整合機甲噴射懸停與高機動推進器，每級永久提升 8 點 Flee(迴避)。" },
mainframe_remodel:{ name: "主體改造", jobs: ["mechanic", "meister"], type: "passive", max: 4, req: { madogear_license: 2 }, desc: "強化魔導機甲裝甲合金，每級永久提升 15 DEF、15 MDEF 與 600 MaxHP。" },
shape_shift:      { name: "形態轉換", jobs: ["mechanic", "meister"], type: "buff", sp: 45, max: 4, req: { mainframe_remodel: 1 }, desc: "切換機甲屬性反應裝甲，開啟 Buff 期間每級提升 12 DEF 與 12 MDEF。" },
analyze:          { name: "解析", jobs: ["mechanic", "meister"], type: "buff", sp: 38, max: 3, req: { infrared_scan: 1 }, desc: "掃描分析目標裝甲弱點，使怪物防禦大幅下降（承受所有傷害 +20% 持續 20 秒），每級提升 12 ATK。" },
infrared_scan:    { name: "紅外線掃描", jobs: ["mechanic", "meister"], type: "buff", sp: 35, max: 1, req: { madogear_license: 2 }, desc: "釋放紅外線偵測波揭露隱形並鎖定要害，開啟期間提升 30 Hit 與 15% Crit。" },
emergency_cool:   { name: "緊急冷卻", jobs: ["mechanic", "meister"], type: "heal", sp: 10, max: 1, req: { self_destruction: 1 }, desc: "緊急排放機甲爐心過熱蒸氣，施放時立即恢復 +80 SP 並微幅回血！" },
neutral_barrier:  { name: "中性防護罩", jobs: ["mechanic", "meister"], type: "buff", sp: 55, max: 3, req: { madogear_license: 2 }, desc: "展開無屬性能量護盾，開啟 Buff 期間每級提升 16 DEF 與 16 MDEF。" },
stealth_field:    { name: "隱形力場", jobs: ["mechanic", "meister"], type: "buff", sp: 55, max: 3, req: { neutral_barrier: 2 }, desc: "展開光學迷彩隱形護罩，開啟 Buff 期間每級提升 12 點 Flee 與 12 點 MDEF。" },
magnetic_field:   { name: "磁場", jobs: ["mechanic", "meister"], type: "buff", sp: 60, max: 3, req: { neutral_barrier: 1 }, desc: "釋放強力電磁場定身周圍敵人，每級提升 18 ATK。" },
self_destruction: { name: "自我毀滅", jobs: ["mechanic", "meister"], type: "active", sp: 100, mult: 12.0, max: 3, req: { madogear_license: 3 }, desc: "引爆機甲核心能源橫掃全場怪群（1200% 毀滅性核爆傷害）。" },
fire_earth_research:{ name: "火焰與大地的研究", jobs: ["mechanic", "meister"], type: "passive", max: 5, desc: "精通地熱與炎爆工學，每級永久提升 18 ATK 與 18 MATK。" },
faw_turret:       { name: "FAW銀色狙擊手/魔法傀儡/解體", jobs: ["mechanic", "meister"], type: "buff", sp: 55, max: 5, desc: "部署全自動雙砲台協戰，開啟 Buff 期間每級提升 22 ATK 與 22 MATK，且每次攻擊自動發射砲火齊射追擊！" },
cart_cannon:      { name: "手推車加農砲", jobs: ["genetic"], type: "active", sp: 52, mult: 7.5, max: 5, req: { cart_remodeling: 2 }, desc: "基因學者練功神技！消耗 Zeny（等級×150z）以改造手推車發射必中加農砲橫掃全場（750%＋手推車改良追加無視防禦砲傷）！" },
cart_tornado:     { name: "手推車龍捲風", jobs: ["genetic"], type: "active", sp: 48, mult: 6.8, max: 5, req: { cart_remodeling: 1 }, desc: "高速旋轉重型手推車掀起龍捲風橫掃全場怪群（680% 範圍傷害＋50% 擊退硬直 1.5 秒）。" },
cart_boost_genetic:{ name: "手推車加速(基因)", jobs: ["genetic", "biolo"], type: "buff", sp: 45, max: 5, req: { cart_remodeling: 2 }, desc: "強化手推車渦輪引擎，開啟 Buff 期間每級提升 15 ATK、6 Flee 與縮短攻擊間隔 (-0.015s)。" },
hell_plant:       { name: "地獄植物", jobs: ["genetic"], type: "active", sp: 55, mult: 6.8, max: 5, req: { special_pharmacy: 1 }, desc: "消耗 Zeny（等級×200z）召喚兇猛地獄食人植物連續啃咬目標（680% 傷害＋50% 出血 12 秒，吃《植物栽培》增幅）！" },
thorn_trap:       { name: "荊棘陷阱", jobs: ["genetic"], type: "active", sp: 45, mult: 6.0, max: 5, req: { special_pharmacy: 1 }, desc: "消耗 Zeny（等級×120z）設下帶刺荊棘藤蔓（600% 地屬性傷害＋70% 機率定身敵人 3 秒＋出血 10 秒）！" },
wall_of_thorns:   { name: "荊棘之壁", jobs: ["genetic"], type: "buff", sp: 50, max: 5, req: { thorn_trap: 2 }, desc: "消耗 Zeny（等級×150z）築起帶刺荊棘壁壘，開啟 Buff 期間每級提升 12 DEF、12 MDEF 並自動反刺近戰攻擊 120% ATK！" },
blood_sucker:     { name: "吸血植物", jobs: ["genetic"], type: "active", sp: 52, mult: 6.2, max: 5, req: { special_pharmacy: 2 }, desc: "消耗 Zeny（等級×180z）寄生吸血植物（620% 傷害），命中時吸取生命為自身恢復 +15% MaxHP 血量！" },
howling_of_mandragora:{ name: "曼陀羅魔花的尖叫", jobs: ["genetic"], type: "buff", sp: 55, max: 5, req: { hell_plant: 2 }, desc: "拔起曼陀羅魔花發出震耳尖叫（對怪物負面狀態 Debuff），使怪物攻擊力下降 20% 且承受所有傷害 +15%（15秒），每級提升 10 MATK！" },
special_pharmacy: { name: "專門配藥", jobs: ["genetic", "biolo"], type: "passive", max: 10, req: { prepare_potion: 5 }, desc: "基因學者高階製藥，每級永久提升 12 MATK、80 MaxSP 與打怪獲得神之金屬／鋁與稀有卡片掉落率 +0.8%/級（滿級 +8%）！" },
cart_remodeling:  { name: "手推車改良", jobs: ["genetic", "biolo"], type: "passive", max: 5, req: { pushcart: 5 }, desc: "強化手推車動力與載重，每級提升 18 ATK、200 MaxHP 與攻速（同步強化《手推車加農砲》傷害）。" },
crazy_weed:       { name: "瘋狂野草", jobs: ["genetic", "biolo"], type: "active", sp: 55, mult: 7.2, max: 10, req: { special_pharmacy: 1 }, desc: "消耗 Zeny（等級×150z）召喚巨型食人植物猛擊橫掃全場怪群（720% 範圍傷害＋50% 暈眩 2 秒，吃《植物栽培》增幅）！" },
spore_explosion:  { name: "爆炸孢子", jobs: ["genetic", "biolo"], type: "active", sp: 52, mult: 6.8, max: 5, req: { special_pharmacy: 2 }, desc: "消耗 Zeny（等級×180z）種下毒孢子引發全場連鎖爆炸（680% 範圍傷害＋使敵人陷入重度中毒 15 秒）！" },
demonic_fire:     { name: "惡魔火焰", jobs: ["genetic", "biolo"], type: "magic", sp: 58, mult: 6.8, max: 5, req: { spore_explosion: 2 }, desc: "消耗 Zeny（等級×180z）鋪設燃燒火海領域橫掃全場怪群（680% 火屬性範圍傷害＋持續灼燒 10 秒）！" },
fire_expansion_boost:{ name: "火焰擴散", jobs: ["genetic", "biolo"], type: "passive", max: 5, req: { demonic_fire: 2 }, desc: "強化煉金火焰反應威力，每級永久提升 16 ATK、16 MATK，並使《惡魔火焰》威力額外 +8%/級（滿級 +40%）！" },
hallucination_drug:{ name: "幻覺禁藥", jobs: ["genetic", "biolo"], type: "buff", sp: 65, max: 1, req: { special_pharmacy: 3 }, desc: "消耗 800 Zeny 服用禁斷覺醒秘藥！開啟 Buff 期間最終 ATK +20%、MATK +20%、攻速縮短 (-0.04s)（每秒消耗 1% 當前 HP）！" },
mix_cooking:      { name: "調配料理", jobs: ["genetic", "biolo"], type: "passive", max: 2, req: { special_pharmacy: 2 }, desc: "烹調頂級屬性強化料理，每級永久提升 10 ATK、10 MATK、5 Hit、5 Flee 與 2% Crit！" },
change_material:  { name: "素材變化 & 炸彈製作", jobs: ["genetic", "biolo"], type: "passive", max: 2, req: { special_pharmacy: 1 }, desc: "整合素材變化與炸彈製作書！每級永久提升 15 ATK、15 MATK，並使未來拍賣場高價值煉金道具賣給虛擬玩家成交價再 +15%/級（滿級 +30%）！" },
sling_item:       { name: "道具投擲", jobs: ["genetic", "biolo"], type: "active", sp: 45, mult: 6.8, max: 1, req: { change_material: 1 }, desc: "消耗 500 Zeny 投出特製高爆果實炸彈（680% 單體必中物理傷害）！" },
// === 三轉技能完整補齊擴充 ===
reading_spellbook:{ name: "閱讀魔法書", jobs: ["warlock", "arch_mage"], type: "passive", max: 1, desc: "解析禁咒魔法書，永久提升 25 MATK 與 200 MaxSP。" },
preserve_magic_wl:{ name: "魔法保存", jobs: ["warlock", "arch_mage"], type: "passive", max: 5, req: { reading_spellbook: 1 }, desc: "擴充魔法書保存容量，每級永久提升 12 MATK、80 MaxSP，並強化《釋放》威力 +6%/級（滿級+30%）。" },
release:          { name: "釋放", jobs: ["warlock", "arch_mage"], type: "magic", sp: 40, mult: 5.8, max: 2, req: { reading_spellbook: 1 }, desc: "瞬間釋放保存的高階魔法轟擊目標（580% MATK，受《魔法保存》每級+6%增幅）。" },
radius:           { name: "半徑擴大", jobs: ["warlock", "arch_mage"], type: "passive", max: 3, req: { reading_spellbook: 1 }, desc: "擴張魔法施展範圍並縮短詠唱，每級永久提升 15 MATK、8 Hit 與縮短攻擊/施法間隔 (-0.015s)。" },
drain_life:       { name: "吸星大法", jobs: ["warlock", "arch_mage"], type: "magic", sp: 50, mult: 5.6, max: 5, req: { radius: 1 }, desc: "無屬性吸血魔法：造成 560% MATK 傷害並吸取生命為自身恢復 +20% MaxHP 血量！" },
stasis:           { name: "魔力凍結", jobs: ["warlock", "arch_mage"], type: "magic", sp: 70, mult: 6.0, max: 5, req: { drain_life: 1 }, desc: "無屬性全場沉默領域：橫掃全場怪群（600% MATK），使怪物陷入魔法凍結狀態（降攻 25% 且 30% 機率無法攻擊 10秒）。" },
soul_expansion:   { name: "靈魂爆炸", jobs: ["warlock", "arch_mage"], type: "magic", sp: 65, mult: 6.4, max: 5, req: { drain_life: 1 }, desc: "念屬性範圍魔法：引爆凝縮靈魂能量橫掃全場怪群（640% MATK，念/不死系+30%，對白色監獄目標傷害翻倍 200%）。" },
white_imprison:   { name: "白色監獄", jobs: ["warlock", "arch_mage"], type: "buff", sp: 55, max: 5, req: { soul_expansion: 3 }, desc: "念屬性封印牢籠(Debuff)：將目標封入念動力牢籠定身 3 秒（念屬性魔法對監獄內目標造成雙倍 200% 傷害），每級永久 MATK+15。" },
recognized_spell: { name: "魔法省悟", jobs: ["warlock", "arch_mage"], type: "buff", sp: 65, max: 5, req: { white_imprison: 1, stasis: 1 }, desc: "自我極限Buff：開啟期間每級提升最終 MATK +6%（Lv.5 達 +30% MATK）。" },

coluceo_heal:     { name: "燦爛聖光(治愈之光)", jobs: ["arch_bishop"], type: "heal", sp: 55, max: 3, req: { heal: 1 }, desc: "大主教招牌群體大治癒術！一次為全小隊所有受傷隊友恢復大量生命值（恢復量為一般治癒術 1.5 倍）。" },
expiatio:         { name: "贖罪(穿透)", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 50, max: 5, req: { oratio: 5, duple_light: 5 }, desc: "【全小隊光環】賦予全隊無視防禦的神聖雙穿力，開啟 Buff 期間每級提升全小隊 20 ATK、20 MATK 與 6 Hit（Lv.5 達全隊 ATK/MATK+100）。" },
offertorium:      { name: "折枝讚頌", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 65, max: 5, req: { highness_heal: 2 }, desc: "【全小隊光環】開啟 Buff 期間每級提升全小隊 22 MATK，並使施放者所有治癒技能補血量額外 +30%！" },
epiclesis:        { name: "聖靈降臨祈禱", jobs: ["arch_bishop"], type: "heal", sp: 85, max: 5, req: { ancilla: 1, highness_heal: 1 }, desc: "【群體復活聖樹】召喚神聖生命之樹原地復活陣亡隊友並為受傷隊友恢復大量生命（每級永久提升 300 MaxHP）。" },
silentium:        { name: "靜寂", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 50, max: 5, req: { clearance: 1 }, desc: "【範圍沉默 Debuff】釋放神聖沉默結界，使怪物攻擊力下降 20% 且有 25% 機率因沉默而錯失攻擊（每級永久提升 6 點 MDEF）。" },
odin_power:       { name: "奧丁之神力", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 65, max: 2, desc: "【單體神力祝福】賜予主神奧丁的神聖祝福，開啟 Buff 期間每級大幅提升目標 45 ATK 與 45 MATK（Lv.2 達 ATK/MATK+90）。" },
clearance:        { name: "淨化", jobs: ["arch_bishop", "cardinal"], type: "heal", sp: 45, max: 5, req: { lauda_ramus: 2 }, desc: "以純淨聖光驅散目標身上所有負面與異常狀態並大幅恢復生命。" },
ancilla:          { name: "安希拉", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 15, max: 1, req: { clementia: 3 }, desc: "消耗 300 Zeny 凝結聖魔石！施放時立即恢復 +120 SP，開啟 Buff 期間治療效能額外 +15%（永久提升 120 MaxSP）。" },
oratio:           { name: "祈禱文", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 48, max: 10, req: { praefatio: 5 }, desc: "【範圍聖抗削弱 Debuff】吟唱神聖祈禱文削弱敵軍聖屬性與魔法抗性，使目標承受所有魔法與聖屬性傷害 +25%（20秒）。" },
eucharistica:     { name: "天罰", jobs: ["arch_bishop", "cardinal"], type: "passive", max: 10, req: { epiclesis: 1, expiatio: 1 }, desc: "驅魔與審判核心被動！每級永久提升 12 MATK、10 ATK，且《審判》《謳歌》《十字驅魔攻擊》對不死／惡魔系傷害額外 +3%/級（Lv.10 達 +30%）。" },
convenio:         { name: "集結", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 50, max: 1, req: { canto_candidus: 3 }, desc: "【全小隊集結光環】凝聚全小隊陣型與向心力，開啟 Buff 期間提升全小隊 15 Hit、15 Flee，並使同小隊獲得經驗值額外 +5%！" },
praefatio:        { name: "純白百合花", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 60, max: 10, req: { kyrie_eleison: 1 }, desc: "【全小隊強化霸邪光環】為全小隊展開純白神聖護罩，開啟 Buff 期間每級提升全小隊 5 點 DEF，並賦予全隊 20% 機率完全格擋近戰物理攻擊（傷害 0）！" },
canto_candidus:   { name: "奉獻頌", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 55, max: 3, req: { inc_agi: 10 }, desc: "【全小隊範圍加速光環】全隊強化版加速術，開啟 Buff 期間每級提升全小隊 4 點 Flee 與縮短攻擊間隔 (-0.02s/級，Lv.3 達全隊 Flee+12、攻速 -0.06s)。" },
renovatio:        { name: "解除(再生之光)", jobs: ["arch_bishop", "cardinal"], type: "buff", sp: 45, max: 1, req: { coluceo_heal: 3 }, desc: "【持續再生光環】為隊友賦予神聖再生祝福，開啟 Buff 期間每 2 秒自動恢復 4% MaxHP（並自動淨化中毒／出血異常）。" },

rising_dragon:    { name: "潛龍昇天", jobs: ["sura"], type: "buff", sp: 65, max: 10, req: { zen_sphere: 1 }, desc: "【修羅核心狀態】解放 15 顆氣彈上限並維持爆氣狀態，開啟 Buff 期間每級提升 24 ATK、600 MaxHP 與 120 MaxSP，且《虎砲》《羅剎破凰擊》《爆氣散彈》威力額外 +30%！" },
sky_net_blow:     { name: "天羅地網", jobs: ["sura"], type: "active", sp: 48, mult: 6.2, max: 5, req: { dragon_combo: 3 }, desc: "【修羅練功神技】高速旋轉發出暴風連環腿擊橫掃全場怪群（620% 範圍傷害＋依 AGI 追加敏捷旋風追傷）！" },
earth_shaker:     { name: "地雷震", jobs: ["sura"], type: "active", sp: 54, mult: 6.3, max: 5, req: { dragon_combo: 1 }, desc: "猛擊地面引發強力震盪波橫掃全場怪群（630% 範圍傷害），並有 60% 機率使敵人陷入暈眩狀態 (2秒)！" },
rampage_blaster:  { name: "爆氣散彈", jobs: ["sura"], type: "active", sp: 68, mult: 7.0, max: 5, req: { earth_shaker: 2 }, desc: "引爆體內全部氣彈發射全範圍毀滅性氣功衝擊波（700% 全場橫掃，《潛龍昇天》狀態下威力再 +30%）！" },
power_absorb:     { name: "吸氣功", jobs: ["sura"], type: "buff", sp: 10, max: 1, desc: "瞬間吸收周圍氣彈轉化為自身魔力，施放時立即恢復 +100 SP（永久提升 150 MaxSP）。" },
gentle_touch_energy:{ name: "點穴-球", jobs: ["sura"], type: "buff", sp: 45, max: 5, req: { gentle_touch_quiet: 3 }, desc: "【自身攻暴穴道】刺激自身經脈凝聚氣勁，開啟 Buff 期間每級提升 24 ATK 與 3% Crit(暴擊率)（Lv.5 達 ATK+120、Crit+15%）。" },
gentle_touch_revitalize:{ name: "點穴-活", jobs: ["sura"], type: "buff", sp: 50, max: 5, req: { gentle_touch_change: 3 }, desc: "【自身體魄再生】活化全身氣血經絡，開啟 Buff 期間每級提升 800 MaxHP、12 DEF 與每秒自動恢復 +20 HP（Lv.5 達 MaxHP+4000、DEF+60、每秒回血+100）。" },
flash_combo:      { name: "閃光連擊", jobs: ["sura"], type: "active", sp: 75, mult: 7.6, max: 5, req: { fallen_empire: 3, tiger_cannon: 1 }, desc: "【修羅高速連段奧義】瞬間連續施展雙龍腳、大纏崩捶與虎砲轟殺強敵（760% 傷害＋額外追加 +40% 無視防禦連擊爆發）！" },
cursed_circle:    { name: "咒縛陣", jobs: ["sura", "inquisitor"], type: "buff", sp: 52, max: 5, req: { blade_stop: 2, gentle_touch_quiet: 2 }, desc: "【封印反制領域】展開修羅咒縛結界，開啟 Buff 期間每級提升 12 DEF、12 MDEF 與 8 Hit，且受擊時有 35% 機率封印定身敵人 3 秒！" },
windmill:         { name: "旋風腿", jobs: ["sura", "inquisitor"], type: "active", sp: 42, mult: 5.4, max: 1, req: { cursed_circle: 1 }, desc: "【範圍掃堂控場】低掃旋風腿橫掃全場怪群（540% 範圍傷害），並有 65% 機率使敵人強制倒地硬直 2 秒！" },
lightning_walk:   { name: "閃電步", jobs: ["sura", "inquisitor"], type: "buff", sp: 48, max: 5, req: { windmill: 1 }, desc: "【雷光極速閃避】化作雷光閃避攻勢，開啟 Buff 期間每級提升 10 點 Flee 與 2% 完全迴避（Lv.5 達 Flee+50、完迴+10%）。" },
crescent_elbow:   { name: "破碎柱", jobs: ["sura", "inquisitor"], type: "buff", sp: 50, max: 5, req: { sky_net_blow: 1 }, desc: "【剛猛肘擊反震】架起破碎反震架勢，開啟 Buff 期間受近戰攻擊有 25% 機率完全架開（傷害 0）並反震造成 ATK×3.5 無視防禦傷害！" },
full_spirit_inject:{ name: "全氣注入", jobs: ["sura", "inquisitor"], type: "heal", sp: 45, max: 1, req: { power_absorb: 1 }, desc: "【隊友氣彈灌注】將自身氣彈能量灌注給同小隊隊友，替隊友恢復大量 HP 並同時恢復 +120 SP！" },
lightning_ride:   { name: "雷光彈", jobs: ["sura", "inquisitor"], type: "active", sp: 58, mult: 6.5, max: 5, req: { finger_offensive: 3 }, desc: "【遠距離全場氣彈】從空中降下無數雷光氣彈橫掃全場怪群（650% 風屬性範圍物理傷害）。" },
lion_howling:     { name: "獅子吼", jobs: ["sura", "inquisitor"], type: "active", sp: 60, mult: 6.2, max: 5, req: { absorb_spirits: 1, rising_dragon: 3 }, desc: "【全場震懾獅吼】發出震天動地的修羅獅吼橫掃全場怪群（620% 範圍傷害），並有 65% 機率使敵人陷入恐懼硬直 2 秒！" },
gentle_touch_quiet:{ name: "點穴-默", jobs: ["sura", "inquisitor"], type: "active", sp: 44, mult: 5.6, max: 5, req: { zen_sphere: 1 }, desc: "【啞穴沉默重擊】點中敵方啞穴造成 560% 物理傷害，並使目標陷入沉默狀態（怪物攻擊力下降 20%，12秒）！" },
gentle_touch_cure:{ name: "點穴-快", jobs: ["sura", "inquisitor"], type: "heal", sp: 40, max: 5, req: { zen_sphere: 1 }, desc: "【急救淨化點穴】點中隊友或自身急救穴道，解除冰凍／石化／暈眩／硬直等異常並恢復大量生命！" },
gentle_touch_change:{ name: "點穴-反", jobs: ["sura", "inquisitor"], type: "buff", sp: 48, max: 5, req: { gentle_touch_cure: 4 }, desc: "【攻防轉換爆發】犧牲部分防禦換取極限拳勁，開啟 Buff 期間每級提升 38 ATK 與 3% Crit（Lv.5 達 ATK+190、Crit+15%，DEF 下降 15%）。" },

plagiarized_cast: {
  name: "抄襲技能",
  jobs: ["rogue", "stalker", "shadow_chaser", "abyss_chaser"],
  type: "active",
  sp: 35,
  mult: 4.5,
  max: 10,
  desc: "施放流氓透過「抄襲」記憶下來的經典一二轉攻擊技能，施放等級受限於抄襲技能等級。"
},
plagiarized_cast2: {
  name: "抄襲技能(副槽)",
  jobs: ["rogue", "stalker", "shadow_chaser", "abyss_chaser"],
  type: "active",
  sp: 35,
  mult: 4.5,
  max: 10,
  requireRebirth: true,
  desc: "進階二轉「抄襲保存」解鎖之第二記憶槽技能。"
},
reproduced_cast: {
  name: "繁殖技能",
  jobs: ["shadow_chaser", "abyss_chaser"],
  type: "active",
  sp: 75,
  mult: 6.5,
  max: 10,
  desc: "魅影追蹤者透過「繁殖」記憶下來的經典三轉攻擊／魔法技能，施放等級受限於繁殖技能等級。"
},
// ==================== 四轉全 13 職業完整技能表（正版 RO 原版全收錄） ====================
// 1. 盧恩龍爵 (dragon_knight)
dk_weapon_mastery:    { name: "雙手劍&長矛精熟", jobs: ["dragon_knight"], type: "passive", max: 10, desc: "盧恩龍爵四轉核心修煉，每級永久提升 30 ATK 與 5 點 Hit。" },
servant_weapon:       { name: "武器僕從", jobs: ["dragon_knight"], type: "buff", sp: 80, max: 5, req: { dk_weapon_mastery: 1 }, desc: "召喚漂浮神兵護體，開啟期間普攻有 40% 機率自動飛射神兵追加無視防禦傷害（最高 70% ATK）。" },
servant_weapon_sign:  { name: "武器僕從-印記", jobs: ["dragon_knight"], type: "active", sp: 70, mult: 8.6, max: 5, req: { servant_weapon: 1 }, desc: "在目標身上刻印神兵標記並引導僕從連續突刺。" },
servant_weapon_phantom:{ name: "武器僕從-幻影", jobs: ["dragon_knight"], type: "active", sp: 85, mult: 9.4, max: 5, req: { servant_weapon_sign: 2 }, desc: "解放所有武器僕從幻影對目標發動高速齊射斬擊。" },
servant_weapon_demolish:{ name: "武器僕從-毀滅", jobs: ["dragon_knight"], type: "active", sp: 95, mult: 10.1, max: 5, req: { servant_weapon_phantom: 2 }, desc: "引爆神兵僕從釋放毀滅性劍氣重創周圍敵軍。" },
charging_pierce:      { name: "蓄力穿刺", jobs: ["dragon_knight"], type: "buff", sp: 75, max: 5, desc: "凝聚長矛突刺力量，每級提升 30 ATK 與 12 Hit。" },
hack_and_slasher:     { name: "橫劈斬", jobs: ["dragon_knight"], type: "active", sp: 85, mult: 9.2, max: 10, req: { servant_weapon: 2 }, desc: "揮舞巨劍橫掃前方大範圍敵軍造成強力物理傷害。" },
dragonic_aura:        { name: "天龍氣息", jobs: ["dragon_knight"], type: "active", sp: 88, mult: 10.6, max: 10, req: { dragon_training: 5 }, desc: "【騎乘魔導龍】盧恩龍爵主力範圍大招！噴發無視防禦遠距離龍息橫掃全場怪群（Lv.10 達 1060%＋受 MaxHP 與 MaxSP 大幅加成，在《天龍光環》狀態下血魔比例再 +35%）！" },
madness_crusher:      { name: "狂怒粉碎", jobs: ["dragon_knight"], type: "active", sp: 95, mult: 10.4, max: 5, req: { charging_pierce: 3 }, desc: "傾注全身力量的毀滅性重擊重創單體強敵。" },
twohand_defending:    { name: "雙向防禦", jobs: ["dragon_knight"], type: "buff", sp: 75, max: 5, req: { dk_weapon_mastery: 2 }, desc: "【雙手劍/長矛限定】架起神兵格擋姿態，開啟 Buff 期間受擊減傷 20%，且每級提升 15 DEF 與 15 MDEF。" },
dragonic_pierce:      { name: "神龍貫刺", jobs: ["dragon_knight"], type: "active", sp: 92, mult: 9.8, max: 5, req: { charging_pierce: 3 }, desc: "【雙手劍/長矛限定】凝聚真龍之力的超高速貫穿突刺（980% 傷害＋額外追加 35% 無視防禦真實傷害）！" },
storm_slash:          { name: "風暴斬擊", jobs: ["dragon_knight"], type: "active", sp: 90, mult: 8.8, max: 5, req: { servant_weapon: 3 }, desc: "捲起風屬性暴風劍氣連續斬裂目標（可暴擊）；開啟《活力激發》狀態時威力再提升 25%！" },
vigor:                { name: "活力激發", jobs: ["dragon_knight"], type: "buff", sp: 100, max: 5, req: { dragonic_aura: 3 }, desc: "燃燒生命力換取極限近戰爆發力，每級提升 40 ATK 與 5% Crit。" },
dragonic_aura_master: { name: "天龍光環", jobs: ["dragon_knight"], type: "buff", sp: 115, max: 5, req: { dragonic_aura: 5 }, desc: "釋放真龍霸主全軍光環，開啟 Buff 期間每級提升全小隊 30 ATK、30 MATK、800 MaxHP 與 3% Crit！" },
// 3. 大魔導士 / 禁咒魔導士 (arch_mage) — 對齊《仙境全書》19 招完整收錄
two_hand_staff_m:     { name: "雙手杖使用熟練度", jobs: ["arch_mage"], type: "passive", max: 10, desc: "掌握四轉雙手杖元素奧義，每級永久提升 32 MATK 與 150 MaxSP（滿級 MATK+320、MaxSP+1500）。" },
climax:               { name: "魔力巔峰", jobs: ["arch_mage"], type: "buff", sp: 110, max: 5, req: { two_hand_staff_m: 3 }, desc: "自我極限Buff：開啟期間每級提升最終 MATK +8%（Lv.5 達 +40% MATK），並強化所有四轉大招額外 +25% 爆發！" },
soul_vulcan_strike:   { name: "靈魂連擊", jobs: ["arch_mage"], type: "magic", sp: 85, mult: 9.0, max: 5, req: { two_hand_staff_m: 1 }, desc: "念屬性單體多段魔法：連續發射高密度念動力魔彈轟擊目標（900% MATK，白色監獄目標雙倍 200% 傷害）。" },
deadly_projection:    { name: "致命放射", jobs: ["arch_mage"], type: "magic", sp: 90, mult: 9.9, max: 5, req: { soul_vulcan_strike: 2 }, desc: "念屬性貫穿魔法：發射高濃度念力光束（990% MATK），刻印致命魔力易傷（承受魔法傷害 +25% 持續 12 秒）。" },
mystery_illusion:     { name: "神秘幻象", jobs: ["arch_mage"], type: "magic", sp: 112, mult: 10.7, max: 5, req: { soul_vulcan_strike: 3 }, desc: "暗屬性全場禁咒：扭曲空間釋放暗影領域轟炸全場怪群（1070% MATK），60% 機率使敵人陷入黑暗致盲 8 秒。" },
floral_flare_road:    { name: "焰火之徑", jobs: ["arch_mage"], type: "magic", sp: 92, mult: 9.8, max: 5, req: { two_hand_staff_m: 2 }, desc: "火屬性範圍魔法：在戰場鋪設烈焰花海橫掃全場怪群（980% MATK），並使敵人陷入烈焰灼燒扣血 12 秒。" },
crimson_arrow:        { name: "豔紅魔矢", jobs: ["arch_mage"], type: "magic", sp: 90, mult: 9.6, max: 5, req: { floral_flare_road: 2 }, desc: "火屬性貫穿爆破魔法：射出高溫烈焰魔矢橫掃全場怪群（960% MATK），在《魔力巔峰》狀態下威力額外 +25%！" },
all_bloom:            { name: "萬紫千紅", jobs: ["arch_mage"], type: "magic", sp: 106, mult: 10.6, max: 5, req: { crimson_arrow: 3 }, desc: "火屬性全場大範圍禁咒：降下漫天烈焰花雨轟炸全場怪群（1060% MATK＋烈焰灼燒 12 秒），魔力巔峰下再 +25%！" },
rain_of_crystal:      { name: "冰晶之雨", jobs: ["arch_mage"], type: "magic", sp: 92, mult: 9.5, max: 5, req: { two_hand_staff_m: 2 }, desc: "水屬性範圍魔法：召喚無數銳利冰晶貫穿全場怪群（950% MATK），使敵人陷入冰結狀態（降攻15%＋水/風魔傷+20%）。" },
ice_blade_slash:      { name: "冰刃斬擊", jobs: ["arch_mage"], type: "magic", sp: 90, mult: 9.7, max: 5, req: { rain_of_crystal: 2 }, desc: "水屬性貫穿魔法：凝聚極寒冰刃連續斬裂目標（970% MATK），65% 機率凍結目標 3.5 秒（風屬性魔法 +35%）。" },
crystal_impact:       { name: "水晶波爆", jobs: ["arch_mage"], type: "magic", sp: 104, mult: 10.5, max: 5, req: { ice_blade_slash: 3 }, desc: "水屬性全場大範圍禁咒：召喚巨型極寒水晶粉碎全場怪群（1050% MATK），在《魔力巔峰》狀態下威力額外 +25%！" },
tornado_storm:        { name: "龍捲風暴", jobs: ["arch_mage"], type: "magic", sp: 92, mult: 9.5, max: 5, req: { two_hand_staff_m: 2 }, desc: "風屬性範圍魔法：在敵群中心掀起狂暴龍捲風橫掃全場（950% MATK），50% 機率將敵人捲飛硬直 1.5 秒。" },
storm_cannon:         { name: "暴風加農砲", jobs: ["arch_mage"], type: "magic", sp: 90, mult: 9.8, max: 5, req: { tornado_storm: 2 }, desc: "風屬性貫穿魔法：發射超高壓風暴雷電光砲重創強敵（980% MATK），對冰凍／冰結目標額外 +35% 導電爆發！" },
destructive_hurricane:{ name: "毀滅颶風", jobs: ["arch_mage"], type: "magic", sp: 106, mult: 10.6, max: 5, req: { storm_cannon: 3 }, desc: "風屬性全場大範圍禁咒：掀起撕裂天地的雷暴颶風席捲全場怪群（1060% MATK），在《魔力巔峰》狀態下威力額外 +25%！" },
stratum_tremor:       { name: "地層震動", jobs: ["arch_mage"], type: "magic", sp: 92, mult: 9.5, max: 5, req: { two_hand_staff_m: 2 }, desc: "地屬性範圍魔法：引動深層地殼劇烈震動橫掃全場怪群（950% MATK），50% 機率震落武器降攻 20% (12秒)。" },
rock_down:            { name: "巨石降臨", jobs: ["arch_mage"], type: "magic", sp: 90, mult: 9.8, max: 5, req: { stratum_tremor: 2 }, desc: "地屬性貫穿魔法：從高空召喚巨型隕石岩塊砸碎目標（980% MATK），60% 機率使敵人陷入石化／暈眩 3 秒。" },
violent_quake:        { name: "震裂術", jobs: ["arch_mage"], type: "magic", sp: 106, mult: 10.6, max: 5, req: { rock_down: 3 }, desc: "地屬性全場大範圍禁咒：引發毀滅性地裂吞噬全場怪群（1060% MATK），在《魔力巔峰》狀態下威力額外 +25%！" },
astral_strike:        { name: "星際突襲", jobs: ["arch_mage"], type: "magic", sp: 120, mult: 11.4, max: 10, req: { climax: 2 }, desc: "大魔導士終極星界禁咒！召喚墜落星辰轟炸全場怪群（Lv.10 達 1140% MATK），在《魔力巔峰》狀態下全場威力再 +30%！" },
energy_conversion:    { name: "能量轉化", jobs: ["arch_mage"], type: "buff", sp: 10, max: 5, req: { two_hand_staff_m: 3 }, desc: "魔力轉換秘術：施放時立即恢復 150 + 50×Lv 點 SP（滿級 +400 SP），並每級永久提升 120 MaxSP！" },


// 4. 元素支配者 (elemental_master) — 對齊《仙境全書》16 招完整收錄
magic_book_mastery:   { name: "魔法書精熟", jobs: ["elemental_master"], type: "passive", max: 10, desc: "精通精靈契約與魔導書，每級永久提升 30 MATK 與 180 MaxSP（滿級 MATK+300、MaxSP+1800）。" },
spell_enchanting:     { name: "魔力附魔", jobs: ["elemental_master"], type: "buff", sp: 90, max: 5, req: { magic_book_mastery: 2 }, desc: "全小隊元素附魔光環：開啟期間每級提升全小隊 28 ATK、32 MATK 與最終 MATK +3%/級（Lv.5 達全隊 ATK+140、MATK+160）。" },
activity_burn:        { name: "活性燃燒", jobs: ["elemental_master"], type: "magic", sp: 85, mult: 8.9, max: 5, req: { magic_book_mastery: 1 }, desc: "無屬性魔力灼燒魔法：引爆目標魔力（890% MATK），立即恢復 +80 SP 並使敵人持續灼燒扣血 12 秒！" },
increasing_activity:  { name: "魔力活化", jobs: ["elemental_master"], type: "buff", sp: 85, max: 5, req: { activity_burn: 2 }, desc: "全小隊精神活化光環：開啟期間每級提升全小隊 25 MATK、150 MaxSP 與每秒回魔 +5 SP/級（Lv.5 達全隊 MATK+125、每秒 +25 SP）。" },
conflagration:        { name: "烈焰燎原", jobs: ["elemental_master"], type: "magic", sp: 96, mult: 9.8, max: 5, req: { magic_book_mastery: 3 }, desc: "火屬性全場禁咒：召喚火精靈王降下滅世火海橫掃全場（980% MATK＋烈焰灼燒 12 秒，召喚火/上級火精靈再 +25%）！" },
lightning_land:       { name: "雷霆大地", jobs: ["elemental_master"], type: "magic", sp: 96, mult: 9.8, max: 5, req: { magic_book_mastery: 3 }, desc: "風屬性全場禁咒：召喚風精靈王引動萬雷轟頂橫掃全場（980% MATK，對冰結/冰凍目標+35%，召喚風/上級風精靈再 +25%）！" },
diamond_storm:        { name: "鑽石風暴", jobs: ["elemental_master"], type: "magic", sp: 96, mult: 9.8, max: 5, req: { magic_book_mastery: 3 }, desc: "水屬性全場禁咒：召喚水精靈王掀起極凍暴雪橫掃全場（980% MATK＋70% 冰結 12 秒，召喚水/上級水精靈再 +25%）！" },
terra_drive:          { name: "大地驅動", jobs: ["elemental_master"], type: "magic", sp: 98, mult: 10.0, max: 5, req: { magic_book_mastery: 3 }, desc: "地屬性全場禁咒：召喚地精靈王撼動地脈粉碎全場（1000% MATK＋60% 震落武器降攻 20%，召喚地/上級地精靈再 +25%）！" },
venom_swamp:          { name: "劇毒沼澤", jobs: ["elemental_master"], type: "magic", sp: 98, mult: 10.0, max: 5, req: { magic_book_mastery: 3 }, desc: "毒屬性全場禁咒：展開腐蝕性深淵毒沼橫掃全場（1000% MATK＋重度中毒 15 秒＋護甲腐蝕易傷 20%，召喚毒精靈再 +25%）！" },
elemental_buster:     { name: "元素爆裂", jobs: ["elemental_master"], type: "magic", sp: 115, mult: 11.2, max: 10, req: { spell_enchanting: 3 }, desc: "元素支配者終極奧義！融合五大元素本源轟炸全場怪群（Lv.10 達 1120% MATK），開啟任一上級精靈召喚全場再 +30%！" },
elemental_spirit_mastery:{ name: "上級精靈控制", jobs: ["elemental_master"], type: "passive", max: 10, req: { spirit_control: 4 }, desc: "被動：掌握五大上級精靈王契約，每級永久提升 25 MATK、150 MaxSP，並強化上級精靈王協戰威力 +15%/級（滿級 +150%）！" },
summon_ardor:         { name: "召喚上級火精靈-阿爾多", jobs: ["elemental_master"], type: "buff", sp: 100, max: 1, req: { elemental_spirit_mastery: 1, summon_agni: 3 }, desc: "自我上級火精靈Buff：召喚火精靈王「阿爾多」，提升 80 MATK、5% Crit，自動噴射超新星火球協戰並強化《烈焰燎原》+25%！" },
summon_diluvio:       { name: "召喚上級水精靈-迪路維奧", jobs: ["elemental_master"], type: "buff", sp: 100, max: 1, req: { elemental_spirit_mastery: 1, summon_aqua: 3 }, desc: "自我上級水精靈Buff：召喚水精靈王「迪路維奧」，提升 80 MATK 與每秒回魔 +15 SP，自動發射極寒水砲協戰並強化《鑽石風暴》+25%！" },
summon_procella:      { name: "召喚上級風精靈-普羅塞拉", jobs: ["elemental_master"], type: "buff", sp: 100, max: 1, req: { elemental_spirit_mastery: 1, summon_ventus: 3 }, desc: "自我上級風精靈Buff：召喚風精靈王「普羅塞拉」，提升 65 MATK、25 Flee 與攻速 (-0.04s)，自動發射暴風雷電協戰並強化《雷霆大地》+25%！" },
summon_terremotus:    { name: "召喚上級地精靈-特雷莫托", jobs: ["elemental_master"], type: "buff", sp: 100, max: 1, req: { elemental_spirit_mastery: 1, summon_tera: 3 }, desc: "自我上級地精靈Buff：召喚地精靈王「特雷莫托」，提升 40 DEF、40 MDEF 與 2500 MaxHP，自動投擲隕石協戰並強化《大地驅動》+25%！" },
summon_serpens:       { name: "召喚上級毒精靈-瑟彭斯", jobs: ["elemental_master"], type: "buff", sp: 100, max: 1, req: { elemental_spirit_mastery: 1, cloud_kill: 3 }, desc: "自我上級毒精靈Buff：召喚毒精靈王「瑟彭斯」，提升 85 MATK 與 15 Hit，自動噴射深淵劇毒協戰並強化《劇毒沼澤》+25%！" },


// 5. 風鷹師 (windhawk)
hawk_mastery:         { name: "獵鷹駕馭", jobs: ["windhawk"], type: "passive", max: 5, desc: "與神鷹建立靈魂共鳴，每級永久提升 35 ATK、4% Crit 與 10 Hit，並大幅強化《獵鷹迴旋》與《獵鷹突襲》威力。" },
calamity_gale:        { name: "災厄疾風", jobs: ["windhawk"], type: "buff", sp: 95, max: 5, req: { hawk_mastery: 2 }, desc: "喚起暴風神鷹加持，開啟 Buff 期間每級提升 40 ATK、5% Crit 與攻速，並使《漸進狙擊》與《疾風暴風雨》威力額外 +25%！" },
wild_walk:            { name: "野性覺醒", jobs: ["windhawk"], type: "buff", sp: 85, max: 5, req: { hawk_mastery: 1 }, desc: "喚醒原始野性本能，開啟 Buff 期間每級提升 12 Flee、3% Crit 與縮短攻擊間隔 (-0.015s)。" },
hawk_boomerang:       { name: "獵鷹迴旋", jobs: ["windhawk"], type: "active", sp: 80, mult: 8.9, max: 5, req: { hawk_mastery: 1 }, desc: "指揮神鷹化作疾風利刃橫掃全場怪群（890% 範圍傷害＋獵鷹駕馭與鋼製喙無視防禦追傷）。" },
hawk_rush:            { name: "獵鷹突襲", jobs: ["windhawk"], type: "active", sp: 90, mult: 9.6, max: 5, req: { hawk_boomerang: 2 }, desc: "神鷹以音速俯衝撕裂單體強敵（960% 傷害＋高額無視防禦神鷹爆發傷害）。" },
crescive_bolt:        { name: "漸進狙擊", jobs: ["windhawk"], type: "active", sp: 88, mult: 9.5, max: 10, req: { aimed_bolt: 5 }, desc: "風鷹師招牌單體狙擊神技！每次施放累積蓄力層數 (1~3層，每層+12%無視防禦傷)，《災厄疾風》期間再 +25%！" },
gale_storm:           { name: "疾風暴風雨", jobs: ["windhawk"], type: "active", sp: 105, mult: 10.4, max: 10, req: { arrow_storm: 5 }, desc: "風鷹師全場清怪神技！釋放毀滅性箭矢風暴橫掃全場怪群（Lv.10 達 1040% 傷害），《災厄疾風》期間威力再 +25%！" },
deep_blind_trap:      { name: "深淵致盲陷阱", jobs: ["windhawk"], type: "active", sp: 82, mult: 8.8, max: 5, req: { trap_research: 3 }, desc: "設置暗影致盲陷阱橫掃全場怪群（暗屬性＋陷阱研究公式），75% 機率使敵人陷入黑暗致盲 (8秒)。" },
solid_trap:           { name: "堅固地刺陷阱", jobs: ["windhawk"], type: "active", sp: 85, mult: 9.1, max: 5, req: { trap_research: 3 }, desc: "設置岩刺陷阱橫掃全場怪群（地屬性＋陷阱研究公式），75% 機率使敵人陷入定身狀態 (3秒)。" },
swift_trap:           { name: "疾風爆裂陷阱", jobs: ["windhawk"], type: "active", sp: 85, mult: 9.1, max: 5, req: { trap_research: 3 }, desc: "設置高壓風暴陷阱橫掃全場怪群（風屬性＋陷阱研究公式），75% 機率將敵人向後擊退打斷攻勢！" },
flame_trap:           { name: "烈焰焚燒陷阱", jobs: ["windhawk"], type: "active", sp: 85, mult: 9.1, max: 5, req: { trap_research: 3 }, desc: "設置高溫烈焰陷阱引爆火海橫掃全場（火屬性＋陷阱研究公式），並使敵人陷入烈焰持續灼燒 (12秒)。" },
nature_friendly:      { name: "熱愛自然", jobs: ["windhawk"], type: "passive", max: 5, desc: "與大自然和諧共鳴，每級永久提升 600 MaxHP、10 DEF、10 MDEF 與 6 Flee。" },
gale_mark:            { name: "八風標記", jobs: ["windhawk"], type: "active", sp: 82, mult: 8.6, max: 5, req: { hawk_mastery: 1 }, desc: "射出疾風符文箭矢造成 860% 傷害並刻印「八風弱點標記 (10秒)」，期間受到風鷹師所有攻擊傷害額外 +25%！" },
advanced_trap:        { name: "高階陷阱", jobs: ["windhawk"], type: "passive", max: 5, req: { trap_research: 3 }, desc: "精通四轉高階陷阱工學，每級永久提升 25 MATK、150 MaxSP，並使四轉四大屬性陷阱威力再 +15%！" },

// 6. 吟遊詩人 / 絢麗舞者 (troubadour / trouvere)
stage_manners:        { name: "舞台禮儀", jobs: ["troubadour", "trouvere"], type: "passive", max: 5, desc: "大師級演奏風範，每級永久提升 28 ATK、28 MATK 與 150 MaxSP。" },
mystic_symphony:      { name: "神秘交響曲", jobs: ["troubadour", "trouvere"], type: "buff", sp: 100, max: 5, req: { stage_manners: 2 }, desc: "演奏傳奇交響樂章，開啟 Buff 期間每級大幅提升全小隊 35 ATK、35 MATK 與 10 Hit（Lv.5 達全隊 ATK/MATK+175、Hit+50）。" },
kvasir_sonata:        { name: "克瓦希爾奏鳴曲", jobs: ["troubadour", "trouvere"], type: "buff", sp: 95, max: 5, req: { stage_manners: 2 }, desc: "獨自演奏即可觸發合奏共鳴之力！開啟期間無需搭檔即可發動所有合奏技能，並每級提升全小隊 25 ATK、25 MATK 與 800 MaxHP。" },
sound_blend:          { name: "音律融合", jobs: ["troubadour", "trouvere"], type: "magic", sp: 85, mult: 9.1, max: 5, req: { stage_manners: 1 }, desc: "將魔力旋律化作共鳴衝擊波轟擊敵人（910% 魔法傷害），並刻印「音律共鳴標記」使後續《節奏射擊》與《金屬狂怒》傷害 +30%！" },
rhythm_shooting:      { name: "節奏射擊", jobs: ["troubadour", "trouvere"], type: "active", sp: 82, mult: 9.0, max: 5, req: { stage_manners: 1 }, desc: "隨著快節奏旋律連續射出高威力箭矢重創目標（900% 傷害），對音律共鳴目標額外追加 +30% 爆發傷害！" },
rose_blossom:         { name: "玫瑰綻放", jobs: ["troubadour", "trouvere"], type: "active", sp: 95, mult: 9.8, max: 5, req: { rhythm_shooting: 2 }, desc: "射出帶有魔力花瓣的箭矢在敵群中綻放引爆（980% 範圍傷害＋花瓣二段開花全場追加 +25% 爆炸傷害）。" },
metallic_fury:        { name: "金屬狂怒", jobs: ["troubadour", "trouvere"], type: "magic", sp: 98, mult: 10.1, max: 5, req: { sound_blend: 2 }, desc: "奏出震耳欲聾的狂暴音波撕裂全場怪群（1010% 範圍魔法傷害），對音律共鳴目標全場額外追加 +30% 音波傷害！" },
geffenia_nocturne:    { name: "葛帔尼亞夜曲", jobs: ["troubadour", "trouvere"], type: "buff", sp: 85, max: 5, req: { sound_blend: 3 }, desc: "奏出魔界夜曲削弱敵方魔法抗性（使怪物承受所有魔法傷害 +25%），並每級永久提升自身 20 點 MATK。" },
march_of_prontera:    { name: "普隆德拉進行曲", jobs: ["troubadour"], type: "buff", sp: 90, max: 5, req: { stage_manners: 2 }, desc: "【吟遊詩人專屬】奏響王國榮耀進行曲激發全隊物理戰意，開啟 Buff 期間每級提升全小隊 30 ATK 與 4% Crit（Lv.5 達全隊 ATK+150、Crit+20%）。" },
serenade_of_jawaii:   { name: "爪哇伊小夜曲", jobs: ["troubadour"], type: "buff", sp: 90, max: 5, req: { stage_manners: 2 }, desc: "【吟遊詩人專屬】奏響浪漫海島小夜曲，開啟 Buff 期間每級提升全小隊 30 MATK 與 250 MaxSP（Lv.5 達全隊 MATK+150、MaxSP+1250）。" },
nippleheim_rhapsody:  { name: "尼芙菲姆狂想曲", jobs: ["troubadour"], type: "buff", sp: 90, max: 5, req: { stage_manners: 2 }, desc: "【吟遊詩人專屬】奏響冥界狂想曲強化全隊抗性與生命，開啟 Buff 期間每級提升全小隊 20 DEF、20 MDEF 與 1000 MaxHP（Lv.5 達全隊雙防+100、MaxHP+5000）。" },
retrospection:        { name: "美麗回顧", jobs: ["troubadour", "trouvere"], type: "buff", sp: 88, max: 5, req: { stage_manners: 1 }, desc: "重現傳奇樂章共鳴之力，開啟 Buff 期間每級提升全小隊 25 MATK 與 150 MaxSP（Lv.5 達全隊 MATK+125、MaxSP+750）。" },
medley_song:          { name: "音樂連播曲", jobs: ["troubadour", "trouvere"], type: "passive", max: 5, req: { stage_manners: 2 }, desc: "精通多首樂曲無縫串聯共鳴，每級永久提升 24 ATK、24 MATK 與 150 MaxSP。" },
loki_sonata:          { name: "洛基奏鳴曲", jobs: ["troubadour"], type: "buff", sp: 92, max: 5, req: { stage_manners: 2 }, desc: "【吟遊詩人專屬】奏響戰神洛基奏鳴曲，開啟 Buff 期間每級提升全小隊 32 ATK 與 10 Hit（Lv.5 達全隊 ATK+160、Hit+50）。" },
requiem_of_undead:    { name: "亡靈鎮魂歌", jobs: ["troubadour"], type: "buff", sp: 92, max: 5, req: { stage_manners: 2 }, desc: "【吟遊詩人專屬】奏響淨化冥界鎮魂曲，開啟 Buff 期間每級提升全小隊 22 MDEF 與每秒回魔 +5 SP，且對不死／惡魔系魔物造成 +20% 額外傷害！" },
evening_serenade:     { name: "黃昏小夜曲", jobs: ["trouvere"], type: "buff", sp: 90, max: 5, req: { sound_blend: 2 }, desc: "【絢麗舞者專屬】奏響華麗黃昏小夜曲，開啟 Buff 期間每級提升全小隊 30 MATK 與 250 MaxSP（Lv.5 達全隊 MATK+150、MaxSP+1250）。" },
enchanting_dance:     { name: "絢麗舞步", jobs: ["trouvere"], type: "buff", sp: 90, max: 5, req: { rhythm_shooting: 2 }, desc: "【絢麗舞者專屬】跳起絢麗迷人舞步，開啟 Buff 期間每級提升全小隊 20 DEF、20 MDEF 與 1000 MaxHP（Lv.5 達全隊雙防+100、MaxHP+5000）。" },
gaia_rhapsody:        { name: "蓋亞狂想曲", jobs: ["trouvere"], type: "buff", sp: 90, max: 5, req: { stage_manners: 2 }, desc: "【絢麗舞者專屬】奏響大地律動狂想曲，開啟 Buff 期間每級提升全小隊 30 ATK 與 4% Crit（Lv.5 達全隊 ATK+150、Crit+20%）。" },
serenade_of_rest:     { name: "安息搖籃曲", jobs: ["trouvere"], type: "buff", sp: 92, max: 5, req: { stage_manners: 2 }, desc: "【絢麗舞者專屬】跳起寧靜安魂之舞，開啟 Buff 期間每級提升全小隊 22 DEF 與每秒自然回血 +20 HP，且對不死／惡魔／無形系魔物造成 +20% 額外傷害！" },
dagger_bow_mastery:   { name: "短劍與弓精熟", jobs: ["abyss_chaser"], type: "passive", max: 10, desc: "【短劍/弓限定】精通雙武器暗殺術，每級永久提升 32 ATK、32 MATK 與 8 Hit。" },
magic_sword_mastery:  { name: "魔劍精熟", jobs: ["abyss_chaser"], type: "passive", max: 10, desc: "【短劍/單手劍】精通刀劍與魔力融合奧義，每級永久提升 32 ATK 與 32 MATK。" },
abyss_slayer:         { name: "深淵殺戮者", jobs: ["abyss_chaser"], type: "buff", sp: 95, max: 5, req: { dagger_bow_mastery: 3 }, desc: "喚醒深淵暗殺者本能，開啟 Buff 期間每級提升 36 ATK、36 MATK 與 4% Crit，且所有深淵主動技威力額外 +25%！" },
abyss_dagger:         { name: "深淵短劍", jobs: ["abyss_chaser"], type: "active", sp: 80, mult: 8.9, max: 5, req: { dagger_bow_mastery: 1 }, desc: "【短劍/單手劍】揮舞深淵魔刃高速連刺目標，命中時吸取深淵魔力恢復 30~50 點 SP！" },
deft_stab:            { name: "靈巧刺擊", jobs: ["abyss_chaser"], type: "active", sp: 88, mult: 9.6, max: 10, req: { abyss_dagger: 2 }, desc: "【短劍/單手劍】刀劍流四轉範圍神技！高速旋斬橫掃全場怪群（Lv.10 達 960% 範圍物理傷害）。" },
abyss_square:         { name: "深淵方陣", jobs: ["abyss_chaser"], type: "magic", sp: 90, mult: 9.5, max: 5, req: { magic_sword_mastery: 2 }, desc: "暗詠法系主力！在地面刻畫深淵魔法陣持續轟炸全場怪群（950% 無屬性範圍魔法傷害）。" },
chain_reaction_shot:  { name: "連鎖反應射擊", jobs: ["abyss_chaser"], type: "active", sp: 92, mult: 9.8, max: 5, req: { dagger_bow_mastery: 2 }, desc: "【弓限定】弓系四轉範圍神技！射出附帶深淵爆裂符文的箭矢在全場怪群間連鎖引爆（980% 範圍傷害）。" },
frenzy_shot:          { name: "狂亂射擊", jobs: ["abyss_chaser"], type: "active", sp: 96, mult: 10.1, max: 10, req: { chain_reaction_shot: 2 }, desc: "【弓限定】弓系單體必殺！額外 +25% 暴擊率並追加（AGI×6）敏捷狂暴連射傷害。" },
hit_and_run:          { name: "突擊滑行", jobs: ["abyss_chaser"], type: "active", sp: 76, mult: 9.2, max: 5, req: { dagger_bow_mastery: 1 }, desc: "【短劍/單手劍】高速滑步逼近敵人發動連續斬擊（920% 物理傷害）。" },
chase_break:          { name: "追擊突斷", jobs: ["abyss_chaser"], type: "active", sp: 84, mult: 9.7, max: 5, req: { hit_and_run: 2 }, desc: "【短劍/單手劍】瞬步突進封鎖目標退路並發動致命穿刺（970% 物理傷害）。" },
unlucky_rush:         { name: "不幸衝擊", jobs: ["abyss_chaser"], type: "active", sp: 82, mult: 9.4, max: 5, req: { abyss_dagger: 2 }, desc: "【短劍/單手劍】突襲目標造成 940% 傷害並刻印厄運，使目標承受物理傷害 +20%（12秒）！" },
abyss_flame:          { name: "深淵之焰", jobs: ["abyss_chaser"], type: "magic", sp: 98, mult: 10.2, max: 5, req: { abyss_square: 2 }, desc: "召喚深淵業火焚燒全場怪群（1020% 暗/火屬性範圍魔法傷害）；開啟《自動魅影念咒》時威力額外 +30%！" },
strip_shadow:         { name: "卸除影子", jobs: ["abyss_chaser"], type: "buff", sp: 80, max: 5, req: { strip_accessory: 3 }, desc: "剝除敵方影子護甲使其全抗性崩潰，使怪物承受所有傷害 +25%（20秒），每級提升 25 ATK 與 25 MATK。" },
chasing_shot:         { name: "追蹤射擊", jobs: ["abyss_chaser"], type: "active", sp: 90, mult: 9.9, max: 5, req: { dagger_bow_mastery: 2 }, desc: "【弓限定】發射追蹤魔矢精準貫穿目標要害（990% 必中遠距離物理傷害）。" },
from_the_abyss:       { name: "萬丈深淵", jobs: ["abyss_chaser"], type: "buff", sp: 80, max: 5, req: { abyss_slayer: 2 }, desc: "【自身深淵球體強化】召喚 5 個深淵力量球體環繞自身，開啟 Buff 期間每級提升 35 MATK，且普通攻擊時有 25% 機率消耗球體對目標與全場怪群造成 5 連無屬性範圍魔法轟炸！" },

omega_abyss_strike:   { name: "終結深淵打擊", jobs: ["abyss_chaser"], type: "magic", sp: 115, mult: 11.1, max: 5, req: { from_the_abyss: 3 }, desc: "深淵追跡者終極禁咒！引爆深淵魔力核心橫掃全場怪群（1110% 範圍核爆），對 MVP 或受削弱敵軍額外 +30% 傷害！" },
// 9. 樞機主教 (cardinal)
// 9. 樞機主教 (cardinal) — 對齊《仙境全書》與台版正版 17 招
dilectio_heal:        { name: "博愛治癒", jobs: ["cardinal"], type: "heal", sp: 90, max: 5, req: { coluceo_heal: 3 }, desc: "樞機主教頂級群體大治癒術！一次為全小隊所有受傷隊友恢復巨量生命值（恢復量為一般治癒術 3.0 倍）。" },
mediale_votum:        { name: "治癒誓言", jobs: ["cardinal"], type: "buff", sp: 95, max: 5, req: { dilectio_heal: 3 }, desc: "【全小隊持續再生光環】為全小隊展開神聖治癒結界，開啟 Buff 期間每 2 秒自動恢復 2%~10% MaxHP（每級 +1%/秒）！" },
reparatio:            { name: "聖光治癒", jobs: ["cardinal"], type: "heal", sp: 80, max: 5, req: { highness_heal: 3 }, desc: "【單體完全治癒】瞬間將指定隊友的生命值恢復至 100% 滿血狀態（恢復量高達一般治癒術 3.5 倍）。" },
argutus_telum:        { name: "神聖防護", jobs: ["cardinal"], type: "buff", sp: 85, max: 5, req: { benedictum: 2 }, desc: "【物理破防祝福】賦予目標無視物理防禦 (RES) 之力，開啟 Buff 期間每級提升 32 ATK、15 DEF，且物理攻擊額外無視防禦追傷 +5%/級（Lv.5 達 +25% 破防追傷）！" },
argutus_vita:         { name: "光耀天命", jobs: ["cardinal"], type: "buff", sp: 85, max: 5, req: { religio: 2 }, desc: "【魔法破防祝福】賦予目標無視魔法防禦 (MRES) 之力，開啟 Buff 期間每級提升 32 MATK、15 MDEF，且魔法攻擊額外無視防禦追傷 +5%/級（Lv.5 達 +25% 魔穿追傷）！" },
presens_acies:        { name: "爆裂聖光", jobs: ["cardinal"], type: "buff", sp: 90, max: 5, req: { benedictum: 3 }, desc: "【暴擊傷害增幅祝福】賦予目標暴擊傷害比例 (C.Rate) 強化，開啟 Buff 期間每級提升 4% Crit 與 8 Hit，且觸發暴擊時額外追加 +6%/級 暴擊傷害（Lv.5 達 +30% 暴傷）！" },
religio:              { name: "全心奉獻", jobs: ["cardinal"], type: "buff", sp: 85, max: 5, req: { fidus_animus: 2 }, desc: "【魔法系素質祝福】強化目標 SPL/WIS/STA 特性，開啟 Buff 期間每級提升 30 MATK、20 MDEF 與 800 MaxHP（Lv.5 達 MATK+150、MDEF+100、MaxHP+4000）。" },
competentia:          { name: "神聖權能", jobs: ["cardinal"], type: "buff", sp: 110, max: 5, req: { religio: 3, benedictum: 3 }, desc: "【全小隊頂級雙攻光環】樞機主教最高團隊祝福！開啟 Buff 期間每級大幅提升全小隊 40 ATK、40 MATK 與 1200 MaxHP（Lv.5 達全隊 ATK/MATK+200、MaxHP+6000）。" },
benedictum:           { name: "祝福讚歌", jobs: ["cardinal"], type: "buff", sp: 85, max: 5, req: { fidus_animus: 2 }, desc: "【物理系素質祝福】強化目標 POW/CRT/CON 特性，開啟 Buff 期間每級提升 32 ATK、3% Crit 與 10 Hit（Lv.5 達 ATK+160、Crit+15%、Hit+50）。" },
fidus_animus:         { name: "靈魂忠誠", jobs: ["cardinal"], type: "passive", max: 10, desc: "驅魔與審判四轉核心被動！每級永久提升 32 MATK、200 MaxSP，並強化所有聖屬性魔法（《聖靈鎮魂》《制裁謳歌》《驅魔風暴》）威力 +1.5%/級（Lv.10 達 +15%）。" },
framen:               { name: "聖靈鎮魂", jobs: ["cardinal"], type: "magic", sp: 88, mult: 9.4, max: 5, req: { fidus_animus: 1 }, desc: "【快速範圍聖法】吟唱神聖審判聖言橫掃全場怪群（940% 聖屬性範圍魔法傷害，受《靈魂忠誠》增幅，對不死／惡魔系額外 +25% 傷害）。" },
arbitrium:            { name: "制裁謳歌", jobs: ["cardinal"], type: "magic", sp: 105, mult: 10.6, max: 10, req: { adoramus: 5, framen: 3 }, desc: "【主力二段爆發聖法】降下毀滅聖光柱並引爆大範圍衝擊波橫掃全場怪群（Lv.10 達 1060% 聖屬性範圍傷害，受《靈魂忠誠》增幅，並附帶寂靜封印敵方施法）。" },
petitio:              { name: "神聖花雨", jobs: ["cardinal"], type: "active", sp: 96, mult: 10.2, max: 10, req: { mace_book_mastery: 3 }, desc: "【鈍器/書限定】暴力驅魔四轉清怪神技！揮舞聖錘引發漫天聖光花雨橫掃全場怪群（Lv.10 達 1020% 範圍物理傷害，受《鈍器&書籍精熟》與《二道聖光》加成）。" },
pneumaticus_procella: { name: "驅魔風暴", jobs: ["cardinal"], type: "magic", sp: 115, mult: 11.2, max: 10, req: { arbitrium: 3 }, desc: "【終極神聖禁咒】召喚神聖天罰雷暴持續席捲全場邪惡魔物（Lv.10 達 1120% 聖屬性大範圍魔法傷害，受《靈魂忠誠》與《天罰》增幅）。" },
mace_book_mastery:    { name: "鈍器&書籍精熟", jobs: ["cardinal"], type: "passive", max: 10, desc: "【鈍器/魔導書】精通戰鬥牧師武藝與聖典，每級永久提升 35 ATK、35 MATK 與 6 Hit（同步強化《神聖花雨》《聖光打擊》《破壞擊》威力）。" },
holy_strike:          { name: "聖光打擊", jobs: ["cardinal"], type: "active", sp: 86, mult: 9.6, max: 10, req: { mace_book_mastery: 2 }, desc: "【鈍器/書限定】暴力驅魔主力連打技！揮舞聖錘發動高速神聖重擊（Lv.10 達 960% 物理傷害，受《鈍器&書籍精熟》與《二道聖光》追傷）。" },
effligo:              { name: "破壞擊", jobs: ["cardinal"], type: "active", sp: 98, mult: 10.5, max: 10, req: { petitio: 5, holy_strike: 5 }, desc: "【鈍器/書限定】暴力驅魔終極必殺重錘技！傾盡全力轟出神聖毀滅一擊（Lv.10 達 1050% 物理傷害＋額外追加 35% 無視防禦真實傷害與 50% 暈眩 2 秒）。" },

// 10. 聖裁者 (inquisitor) — 對齊《仙境全書》與台版官方完整圖鑑
will_of_faith:        { name: "信念意志", jobs: ["inquisitor"], type: "passive", max: 10, desc: "【拳套限定滅魔信念】千錘百鍊的武道聖心，每級永久提升 35 ATK、600 MaxHP，裝備拳套時對惡魔／不死系傷害 +1.2%/級（Lv.10 +12%）且受其傷害 -1%/級（Lv.10 -10%）！" },
firm_faith:           { name: "堅毅信念", jobs: ["inquisitor"], type: "buff", sp: 70, max: 5, req: { will_of_faith: 2 }, desc: "【自身物理強攻信念】（與堅定/真誠信念互斥）開啟 Buff 期間每級提升 45 ATK 與最終物理攻擊力 +3%/級（Lv.5 達 ATK+225、最終 ATK+15%）。" },
powerful_faith:       { name: "堅定信念", jobs: ["inquisitor"], type: "buff", sp: 70, max: 5, req: { will_of_faith: 2 }, desc: "【自身鐵壁生存信念】（與堅毅/真誠信念互斥）開啟 Buff 期間每級提升 25 DEF、25 MDEF 與 1500 MaxHP（Lv.5 達雙防+125、MaxHP+7500）。" },
sincere_faith:        { name: "真誠信念", jobs: ["inquisitor"], type: "buff", sp: 70, max: 5, req: { will_of_faith: 2 }, desc: "【自身極速必中信念】（與堅毅/堅定信念互斥）開啟 Buff 期間每級提升 12 Hit、3% Crit 與大幅縮短攻擊間隔 (-0.02s/級，Lv.5 達 -0.10s)。" },
oleo_bullet:          { name: "聖油洗禮", jobs: ["inquisitor"], type: "active", sp: 85, mult: 9.0, max: 5, req: { will_of_faith: 1 }, desc: "【遠距離範圍弱化】向周圍揮灑聖油橫掃全場怪群（900% 遠距物理傷害），並使目標陷入「聖油洗禮」狀態（承受遠距與爆破傷害 +15%）！" },
explosion_blaster:    { name: "爆破衝擊", jobs: ["inquisitor"], type: "active", sp: 105, mult: 10.0, max: 5, req: { oleo_bullet: 2 }, desc: "【遠距離範圍爆破】引爆炸彈橫掃全場怪群（1000% 遠距物理傷害），對處於「聖油洗禮」狀態的目標額外追加 +35% 毀滅傷害！" },
massive_flame_blaster:{ name: "焰魔散彈", jobs: ["inquisitor"], type: "active", sp: 115, mult: 11.2, max: 10, req: { explosion_blaster: 3 }, desc: "【終極全場核爆】引爆體內強烈能量橫掃全場怪群（Lv.10 達 1120% 遠距物理傷害，對惡魔／動物系再 +20%），並賦予自身「焰魔散彈狀態」強化《烈焰爆彈》《爆氣散彈》《雷光彈》+30%！" },
blazing_flame_bomb:   { name: "烈焰爆彈", jobs: ["inquisitor"], type: "active", sp: 82, mult: 9.5, max: 5, req: { oleo_bullet: 1 }, desc: "【爆氣遠程重擊】凝聚熾熱氣彈轟擊目標（950% 遠距物理傷害），在「焰魔散彈狀態」下基礎傷害額外 +30%！" },
first_brand:          { name: "第一擊:烙印", jobs: ["inquisitor"], type: "active", sp: 62, mult: 8.6, max: 5, req: { will_of_faith: 1 }, desc: "【三大連段起手式】近距離範圍橫掃全場怪群（860% 傷害），並為目標刻印「聖裁烙印」（強化後續第二擊威力 +25%）！" },
first_faith_power:    { name: "首章:信仰之力", jobs: ["inquisitor"], type: "buff", sp: 80, max: 5, req: { first_brand: 1 }, desc: "【第一階段狀態】進入信仰之力狀態，開啟 Buff 期間每級提升 32 ATK、600 MaxHP，並強化《大纏崩捶》與信念系連段威力！" },
second_faith:         { name: "第二擊:信念", jobs: ["inquisitor"], type: "active", sp: 72, mult: 9.4, max: 5, req: { first_faith_power: 1 }, desc: "【信念連段二段】橫掃全場怪群（940% 範圍物理傷害，命中烙印目標再 +25%），並將烙印昇華為「審判烙印」（強化第三擊 +35%）！" },
third_punish:         { name: "第三擊:懲治", jobs: ["inquisitor"], type: "active", sp: 84, mult: 10.2, max: 5, req: { second_faith: 3 }, desc: "【信念連段終結技】橫掃全場怪群造成 3 次近距離物理傷害（1020%，引爆審判烙印再 +35% 無視防禦真傷），並觸發狂蓄氣恢復 +50 SP！" },
second_faith_power:   { name: "次章:審判者", jobs: ["inquisitor"], type: "buff", sp: 90, max: 5, req: { first_faith_power: 3 }, desc: "【第二階段狀態】進入審判者狀態，開啟 Buff 期間每級提升 38 ATK、800 MaxHP 與 3% Crit，並強化《閃光連擊》與審判系連段威力！" },
second_judgement:     { name: "第二擊:審判", jobs: ["inquisitor"], type: "active", sp: 76, mult: 9.6, max: 5, req: { second_faith_power: 1 }, desc: "【審判連段二段】橫掃全場怪群（960% 範圍物理傷害，命中烙印目標再 +25%），並將烙印昇華為「審判烙印」（強化第三擊 +35%）！" },
third_consecration:   { name: "第三擊:淨化", jobs: ["inquisitor"], type: "active", sp: 88, mult: 10.4, max: 5, req: { second_judgement: 3 }, desc: "【審判連段終結技】橫掃全場怪群造成 5 次近距離物理傷害（1040%，引爆審判烙印再 +35%），並透過淨化之力恢復自身 15% MaxHP 與 +80 SP！" },
third_faith_power:    { name: "最終章:驅魔火焰", jobs: ["inquisitor"], type: "buff", sp: 100, max: 5, req: { second_faith_power: 3 }, desc: "【最終階段狀態】進入驅魔火焰至高狀態，開啟 Buff 期間每級提升 48 ATK、1000 MaxHP 與 4% Crit，並強化《虎砲》與火焰系連段威力！" },
second_flame_extinguish:{ name: "第二擊:火焰滅絕", jobs: ["inquisitor"], type: "active", sp: 80, mult: 9.8, max: 5, req: { third_faith_power: 1 }, desc: "【驅魔火焰連段二段】橫掃全場怪群（980% 範圍物理傷害，命中烙印目標再 +25%），並將烙印昇華為「審判烙印」！" },
third_flame_bomb:     { name: "第三擊:火焰彈", jobs: ["inquisitor"], type: "active", sp: 96, mult: 10.8, max: 5, req: { second_flame_extinguish: 3 }, desc: "【驅魔火焰終極連段】橫掃全場怪群造成 3 次毀滅物理轟炸（1080%＋依 MaxHP 與審判烙印追加巨額無視防禦爆發傷害）！" },

// 11. 機甲神匠 (meister)
// 11. 機甲神匠 (meister) - 對照台版正版圖鑑 16 招完整版
two_hand_axe_def:     { name: "雙手斧防禦", jobs: ["meister"], type: "passive", max: 10, desc: "精通重型機甲與戰斧工學，每級永久提升 40 ATK、15 DEF 與 800 MaxHP。" },
axe_stomp:            { name: "戰斧踏滅", jobs: ["meister"], type: "active", sp: 84, mult: 9.5, max: 5, req: { two_hand_axe_def: 1 }, desc: "四轉核心範圍技！躍起以巨斧猛踏大地橫掃全場怪群（950% 範圍傷害），並使下一發《強力粉碎》威力 +30%！" },
mighty_smash:         { name: "強力粉碎", jobs: ["meister"], type: "active", sp: 92, mult: 10.2, max: 10, req: { axe_stomp: 2 }, desc: "四轉單體連環重擊（Lv.10 達 1020% 物理傷害），消耗《戰斧踏滅》蓄力時額外追加 +30% 無視防禦毀滅傷害！" },
rush_quake:           { name: "衝擊撼動", jobs: ["meister"], type: "active", sp: 105, mult: 10.8, max: 5, req: { mighty_smash: 3 }, desc: "機甲神匠終極地震奧義！釋放超重型地震衝擊波橫掃全場怪群（1080% 範圍傷害），並有 50% 機率暈眩敵人 2 秒！" },
axe_rush_edge:        { name: "衛鋒斬擊", jobs: ["meister"], type: "active", sp: 86, mult: 9.6, max: 5, req: { two_hand_axe_def: 2 }, desc: "雙手斧高速突進斬擊（960% 單體物理傷害），附帶 +25% 暴擊率與 35% 暴傷追擊！" },
boost_knuckle_adv:    { name: "爆發推進", jobs: ["meister"], type: "active", sp: 88, mult: 9.8, max: 5, req: { two_hand_axe_def: 2 }, desc: "魔導機甲超載推進重拳（980% 遠程物理傷害），額外追加 +25% 無視防禦貫穿傷害！" },
craft_device_m4:      { name: "製造裝置", jobs: ["meister"], type: "passive", max: 5, req: { two_hand_axe_def: 2 }, desc: "四轉高階機甲零件精煉學，每級永久提升 25 ATK、15 DEF 與打怪獲得神之金屬／鋁機率 +2%（未來可製作四轉高階機甲配件賣給虛擬玩家）！" },
spark_blaster:        { name: "閃光衝擊波", jobs: ["meister"], type: "active", sp: 96, mult: 10.4, max: 10, req: { boost_knuckle_adv: 2 }, desc: "發射高壓等離子電漿砲橫掃全場怪群（Lv.10 達 1040% 範圍物理傷害）。" },
triple_laser:         { name: "三重雷射", jobs: ["meister"], type: "active", sp: 108, mult: 11.2, max: 5, req: { spark_blaster: 3 }, desc: "機甲神匠終極光束兵器！同時齊射三道超高能毀滅雷射砲轟殺強敵（1120% 傷害＋必暴追傷 35%）！" },
energy_manipulation:  { name: "能量操作", jobs: ["meister"], type: "buff", sp: 95, max: 5, req: { two_hand_axe_def: 3 }, desc: "啟動機甲超載反應爐！開啟 Buff 期間每級提升最終 ATK +8%（Lv.5 達 +40% 物理攻擊力）與 +5% Crit！" },
activate_attack_dev:  { name: "啟動攻擊裝置", jobs: ["meister"], type: "buff", sp: 85, max: 5, req: { craft_device_m4: 1 }, desc: "啟動武器超頻模組，開啟 Buff 期間每級提升 45 ATK 與 12 Hit。" },
activate_defense_dev: { name: "啟動防禦裝置", jobs: ["meister"], type: "buff", sp: 85, max: 5, req: { craft_device_m4: 1 }, desc: "啟動裝甲力場模組，開啟 Buff 期間每級提升 25 DEF、25 MDEF 與 1200 MaxHP。" },
abr_mastery:          { name: "ABR精熟", jobs: ["meister"], type: "passive", max: 10, desc: "精通自主戰鬥機器人控制核心，每級永久提升 25 ATK 與 25 MATK。" },
abr_battle_warrior:   { name: "ABR-決戰勇士", jobs: ["meister"], type: "buff", sp: 95, max: 4, req: { abr_mastery: 1 }, desc: "部署自主近戰機器人協同作戰，開啟 Buff 期間每級提升 38 ATK 與 10 Hit，並自動發動光束齊射追擊！" },
abr_dual_cannon:      { name: "ABR-雙子加農砲", jobs: ["meister"], type: "buff", sp: 105, max: 4, req: { abr_battle_warrior: 2 }, desc: "部署重裝雙管火砲塔火力壓制全場，開啟 Buff 期間每級提升 45 ATK 與 4% Crit，並自動發動砲火齊射追擊！" },
abr_mother_net:       { name: "ABR-天網聖母", jobs: ["meister"], type: "buff", sp: 105, max: 4, req: { abr_battle_warrior: 2 }, desc: "【全小隊光環】展開戰術母艦防禦力場，開啟 Buff 期間每級提升全小隊 22 DEF、22 MDEF 與 1000 MaxHP！" },
abr_infinity:         { name: "ABR-無限戰火", jobs: ["meister"], type: "buff", sp: 115, max: 4, req: { abr_dual_cannon: 2, abr_mother_net: 2 }, desc: "召喚終極旗艦機器人無限火力支援！開啟 Buff 期間每級提升 55 ATK 與 5% Crit，並自動發動重砲齊射追擊！" },
// 12. 生命締造者 (biolo) - 對照台版正版圖鑑 16 招完整版（消耗品全改扣 Zeny）
bionic_mastery:       { name: "仿生精熟", jobs: ["biolo"], type: "passive", max: 10, desc: "生命締造者四轉核心修煉，每級永久提升 32 ATK 與 32 MATK。" },
bionic_pharmacy:      { name: "仿生配藥", jobs: ["biolo"], type: "passive", max: 5, req: { special_pharmacy: 5 }, desc: "掌握禁忌生命煉成術，每級永久提升 25 MATK、200 MaxSP 與打怪掉礦/卡片率 +1%/級（未來拍賣場高價值煉金道具賣給虛擬玩家成交價再 +30%）！" },
research_report:      { name: "研究報告", jobs: ["biolo"], type: "buff", sp: 100, max: 5, req: { bionic_mastery: 3 }, desc: "解析魔物弱點並強化煉金藥劑，開啟 Buff 期間每級提升最終 ATK +5%（Lv.5 達 +25%）與最終 MATK +5%（Lv.5 達 +25%）！" },
total_chem_protect:   { name: "全體化學保護", jobs: ["biolo"], type: "buff", sp: 75, max: 5, req: { full_chem_protect: 5 }, desc: "【全小隊光環】消耗 Zeny（等級×180z）為全小隊所有裝備鍍上頂級防護力場，開啟期間提升全小隊 22 ATK/級、22 MATK/級 與 12 DEF/級！" },
shadow_chem_protect:  { name: "全影化學保護", jobs: ["biolo"], type: "buff", sp: 70, max: 5, req: { total_chem_protect: 3 }, desc: "消耗 Zeny（等級×150z）展開暗影級防具護膜，開啟 Buff 期間每級提升 35 ATK、10 Flee 與 15 MDEF。" },
homun_remodel_4:      { name: "生命體改造", jobs: ["biolo"], type: "passive", max: 5, req: { bionic_mastery: 2 }, desc: "四轉高階生命體潛能解放，每級永久提升 25 ATK、25 MATK，並使《生命體召喚》協戰連擊傷害額外 +20%/級（滿級 +100%）！" },
wooden_warrior:       { name: "召喚：木頭戰士", jobs: ["biolo"], type: "buff", sp: 85, max: 5, req: { bionic_mastery: 1 }, desc: "消耗 Zeny（等級×150z）煉成高防禦生命體護衛作戰，開啟期間每級提升 20 DEF、15 MDEF 與 1000 MaxHP，並參與魔界植物軍團齊射！" },
wooden_fairy:         { name: "召喚：木頭妖精", jobs: ["biolo"], type: "buff", sp: 85, max: 5, req: { bionic_mastery: 1 }, desc: "消耗 Zeny（等級×150z）煉成治愈妖精生命體提供魔力支援，開啟期間每級提升 32 MATK 與 200 MaxSP，並參與魔界植物軍團齊射！" },
creeper:              { name: "召喚：爬行藤蔓", jobs: ["biolo"], type: "buff", sp: 90, max: 5, req: { wooden_warrior: 2 }, desc: "消耗 Zeny（等級×150z）召喚魔界藤蔓纏繞敵軍，開啟期間每級提升 34 ATK 與 10 Hit，並參與魔界植物軍團齊射！" },
hell_tree_summon:     { name: "召喚：地獄之樹", jobs: ["biolo"], type: "buff", sp: 95, max: 5, req: { wooden_fairy: 2 }, desc: "消耗 Zeny（等級×150z）召喚兇猛魔界植物協同攻擊，開啟期間每級提升 38 ATK、38 MATK 與 3% Crit，並參與魔界植物軍團齊射！" },
mayhemic_thorns:      { name: "混亂荊棘", jobs: ["biolo"], type: "active", sp: 92, mult: 10.4, max: 10, req: { creeper: 2 }, desc: "消耗 Zeny（等級×200z）從地底召喚劇毒魔界荊棘橫掃全場怪群（Lv.10 達 1040%＋50% 定身 3 秒＋出血 12 秒，吃《植物栽培》增幅）！" },
explosive_powder:     { name: "爆裂火藥", jobs: ["biolo"], type: "active", sp: 96, mult: 10.0, max: 5, req: { bionic_pharmacy: 2 }, desc: "消耗 Zeny（等級×220z）撒出高爆煉金粉末橫掃全場怪群（1000% 範圍物理傷害＋烈焰灼燒 12 秒），在《研究報告》狀態下額外追加 +35% 五連爆破傷害！" },
dust_explosion:       { name: "粉塵大爆炸", jobs: ["biolo"], type: "active", sp: 112, mult: 11.2, max: 10, req: { explosive_powder: 3 }, desc: "消耗 Zeny（等級×250z）引爆超臨界煉金粉塵橫掃全場怪群（Lv.10 達 1120% 範圍傷害，若目標正處於灼燒狀態再引爆 +30% 二次氣爆）！" },
mystery_powder:       { name: "神秘粉末", jobs: ["biolo"], type: "magic", sp: 88, mult: 9.4, max: 5, req: { bionic_pharmacy: 1 }, desc: "消耗 Zeny（等級×180z）撒出煉金神秘粉末橫掃全場怪群（940% 範圍魔法傷害），並有 60% 機率使敵人陷入混亂致盲狀態 (8秒)！" },
acidified_zone:       { name: "強酸禁地(地/火/風/水)", jobs: ["biolo"], type: "magic", sp: 105, mult: 10.8, max: 5, req: { bionic_mastery: 3 }, desc: "消耗 Zeny（等級×250z）展開四屬性強酸領域橫掃全場怪群（1080% 範圍魔法傷害），並溶解敵方護甲使其承受所有傷害 +20% (15秒)！" },

// === 跆拳少年 ➔ 拳聖 ➔ 拳皇 ➔ 天帝（一至四轉完整擴充職業線・零經驗加成平衡版） ===
// 一轉：跆拳少年 (taekwon)
tk_run:               { name: "跑步", jobs: ["taekwon"], type: "buff", sp: 20, max: 10, desc: "高速衝刺體術！每級永久增加 10 點無視防禦空手 ATK，開啟 Buff 進入「爆發狀態」獲得 STR+10（僅空手有效）。" },
tk_tornado_prep:      { name: "迴旋準備", jobs: ["taekwon"], type: "passive", max: 1, req: { tk_tornado_kick: 1 }, desc: "被動：普攻命中時有 15% 機率自動觸發《迴旋踢》橫掃全場怪群。" },
tk_tornado_kick:      { name: "迴旋踢", jobs: ["taekwon"], type: "active", sp: 10, mult: 3.0, max: 7, desc: "迴旋踢擊橫掃周圍怪群（Lv.7 達 300% 範圍物理傷害）。" },
tk_heel_prep:         { name: "砸踢準備", jobs: ["taekwon"], type: "passive", max: 1, req: { tk_heel_drop: 1 }, desc: "被動：普攻命中時有 15% 機率自動觸發《砸踢》重劈目標（20% 機率暈眩）。" },
tk_heel_drop:         { name: "砸踢", jobs: ["taekwon"], type: "active", sp: 10, mult: 3.0, max: 7, desc: "高舉腿部猛力下劈單體目標（Lv.7 達 300% 物理傷害）。" },
tk_kick_prep:         { name: "踢準備", jobs: ["taekwon"], type: "passive", max: 1, req: { tk_roundhouse: 1 }, desc: "被動：提升所有踢技傷害 +10%，普攻命中時有 15% 機率自動觸發《轉身踢》。" },
tk_roundhouse:        { name: "轉身踢", jobs: ["taekwon"], type: "active", sp: 10, mult: 4.0, max: 7, desc: "高速轉身必中踢擊（Lv.7 達 400% 物理傷害，HIT+30）。" },
tk_counter_prep:      { name: "還擊準備", jobs: ["taekwon"], type: "passive", max: 1, req: { tk_counter_kick: 1 }, desc: "被動：普攻命中時有 20% 機率自動觸發《還擊踢》。" },
tk_counter_kick:      { name: "還擊踢", jobs: ["taekwon"], type: "active", sp: 10, mult: 4.0, max: 7, desc: "無視敵方迴避的必中必爆致命踢擊（Lv.7 達 400% 物理傷害）。" },
tk_flying_kick:       { name: "飛腳踢", jobs: ["taekwon"], type: "active", sp: 12, mult: 2.8, max: 7, desc: "遠距離瞬間飛踢突襲目標（習得《落法》後隨 BaseLv 額外增傷）。" },
tk_dodge:             { name: "落法", jobs: ["taekwon"], type: "buff", sp: 15, max: 1, req: { tk_flying_kick: 7 }, desc: "體術身法！受到攻擊有 20% 機率完全迴避並進入爆發狀態（STR+10），同時強化《飛腳踢》隨 BaseLv 增傷。" },
tk_peaceful_break:    { name: "平安的休息", jobs: ["taekwon"], type: "passive", max: 10, desc: "被動續航（免坐下限制）：戰鬥中每 10 秒自動恢復 (Lv×30 + VIT×2) 點 HP。" },
tk_happy_break:       { name: "快樂的休息", jobs: ["taekwon"], type: "passive", max: 10, desc: "被動續航（免坐下限制）：戰鬥中每 10 秒自動恢復 (Lv×3 + MaxSP×2%) 點 SP。" },
tk_katar_shout:       { name: "加油", jobs: ["taekwon"], type: "passive", max: 5, req: { tk_peaceful_break: 5, tk_happy_break: 5 }, desc: "被動氣勢強化：空手時每級提升最終 ATK +10%（滿級 +50%）；裝備書本時每級提升最終 ATK +5%（滿級 +25%）。" },
tk_warm_wind:         { name: "溫暖的風", jobs: ["taekwon"], type: "buff", sp: 20, max: 7, req: { tk_peaceful_break: 5, tk_happy_break: 5, tk_katar_shout: 5 }, desc: "屬性附魔：依等級賦予攻擊屬性（1地/2風/3水/4火/5念/6暗/7聖），每級永久提升 5 ATK 與 3 Hit。" },
tk_high_jump:         { name: "跳高", jobs: ["taekwon"], type: "passive", max: 5, desc: "輕功身法：每級永久提升 4 點 Flee(迴避) 與 1% 物理減傷。" },
tk_mission:           { name: "太拳任務", jobs: ["taekwon"], type: "passive", max: 1, req: { tk_katar_shout: 5 }, desc: "修行里程碑：使所有「準備姿勢」普攻觸發機率翻倍（15%➔30%、還擊 20%➔40%）。" },

// 二轉：拳聖 (star_gladiator) — 零經驗加成，日月星分別對應小／中／大型魔物
sg_feeling:           { name: "太陽和月亮和星星的感覺", jobs: ["star_gladiator"], type: "passive", max: 3, desc: "動態感應所有地圖為日月星場所（解鎖三溫暖與知識），每級永久提升 8 ATK 與 5 Hit。" },
sg_hatred:            { name: "太陽和月亮和星星的憎惡", jobs: ["star_gladiator"], type: "passive", max: 3, desc: "鎖定魔物體型弱點（Lv.1 小型/太陽、Lv.2 中型/月亮、Lv.3 大型/星星），每級永久提升 8 ATK。" },
sg_sun_warmth:        { name: "太陽的溫暖", jobs: ["star_gladiator"], type: "buff", sp: 25, max: 3, req: { sg_feeling: 1 }, desc: "太陽熱浪光環：開啟期間每級提升 12 ATK 與 5 DEF。" },
sg_moon_warmth:       { name: "月亮的溫暖", jobs: ["star_gladiator"], type: "buff", sp: 25, max: 3, req: { sg_feeling: 2 }, desc: "月光波動光環：開啟期間每級提升 12 ATK 與 6 Flee。" },
sg_star_warmth:       { name: "星星的溫暖", jobs: ["star_gladiator"], type: "buff", sp: 25, max: 3, req: { sg_feeling: 3 }, desc: "星辰光環：開啟期間每級提升 12 ATK 與 3% Crit。" },
sg_sun_comfort:       { name: "太陽的平安感", jobs: ["star_gladiator"], type: "buff", sp: 25, max: 4, req: { sg_feeling: 1 }, desc: "太陽守護姿態：開啟期間每級提升 6 DEF 與 300 MaxHP。" },
sg_moon_comfort:      { name: "月亮的平安感", jobs: ["star_gladiator"], type: "buff", sp: 25, max: 4, req: { sg_feeling: 2 }, desc: "月影閃避姿態：開啟期間每級提升 6 Flee 與 4 Hit。" },
sg_star_comfort:      { name: "星星的平安感", jobs: ["star_gladiator"], type: "buff", sp: 25, max: 4, req: { sg_feeling: 3 }, desc: "星速爆發姿態：開啟期間每級縮短攻擊間隔 (-0.015s) 並提升 2% Crit。" },
sg_sun_anger:         { name: "太陽的憤怒", jobs: ["star_gladiator"], type: "passive", max: 3, req: { sg_hatred: 1 }, desc: "被動：攻擊【小型魔物】時依 (BaseLv+DEX+LUK) 增加物理攻擊力（上限 8% / 16% / 25%）。" },
sg_moon_anger:        { name: "月亮的憤怒", jobs: ["star_gladiator"], type: "passive", max: 3, req: { sg_hatred: 2 }, desc: "被動：攻擊【中型魔物】時依 (BaseLv+DEX+LUK) 增加物理攻擊力（上限 8% / 16% / 25%）。" },
sg_star_anger:        { name: "星星的憤怒", jobs: ["star_gladiator"], type: "passive", max: 3, req: { sg_hatred: 3 }, desc: "被動：攻擊【大型魔物/MVP】時依 (BaseLv+STR+DEX+LUK) 增加物理攻擊力（上限 8% / 16% / 25%）。" },
sg_sun_bless:         { name: "太陽的祝福", jobs: ["star_gladiator"], type: "passive", max: 5, req: { sg_feeling: 1, sg_hatred: 1 }, desc: "【本版戰鬥化·無經驗加成】太陽庇佑：每級永久提升 4 DEF 與 2 MDEF。" },
sg_moon_bless:        { name: "月亮的祝福", jobs: ["star_gladiator"], type: "passive", max: 5, req: { sg_feeling: 2, sg_hatred: 2 }, desc: "【本版戰鬥化·無經驗加成】月亮庇佑：每級永久提升 3 Hit 與 3 Flee。" },
sg_star_bless:        { name: "星星的祝福", jobs: ["star_gladiator"], type: "passive", max: 5, req: { sg_feeling: 3, sg_hatred: 3 }, desc: "【本版戰鬥化·無經驗加成】星星庇佑：每級永久提升 6 ATK 與 2% Crit。" },
sg_demon:             { name: "太陽和月亮和星星的惡魔", jobs: ["star_gladiator"], type: "passive", max: 10, desc: "被動：犧牲部分視野換取攻速，每級提升攻速（滿級縮短間隔 -0.08s）。" },
sg_friend:            { name: "太陽和月亮和星星的朋友", jobs: ["star_gladiator"], type: "passive", max: 3, desc: "武道共鳴：提升還擊踢與隊伍武道家連招默契，每級永久提升 6 ATK 與 2% Crit。" },
sg_knowledge:         { name: "太陽和月亮和星星的知識", jobs: ["star_gladiator"], type: "passive", max: 10, req: { sg_feeling: 1 }, desc: "星象學識：每級永久提升 150 MaxHP 與 30 MaxSP。" },
sg_fusion:            { name: "太陽和月亮和星星的融合", jobs: ["star_gladiator"], type: "buff", sp: 60, max: 1, req: { sg_knowledge: 9 }, desc: "靈魂爆發狀態（自動防暴斃保護）：開啟期間傷害 +25% 且無視迴避，每次攻擊消耗 2% HP（HP 低於 30% 自動解除）。" },

// 三轉：拳皇 (star_emperor) — 保守平衡倍率・解除 PVP 限制
se_record:            { name: "太陽和月亮和星星的紀錄", jobs: ["star_emperor"], type: "passive", max: 3, desc: "【無經驗加成】精研星象紀錄，每級減少技能 SP 消耗 2% 並提升 60 MaxSP。" },
se_purify:            { name: "太陽和月亮和星星的淨化", jobs: ["star_emperor"], type: "passive", max: 1, req: { sg_demon: 5 }, desc: "淨化惡魔視野懲罰，永久提升 10 點 Hit(命中)。" },
se_sun_stance:        { name: "太陽英姿", jobs: ["star_emperor"], type: "buff", sp: 20, max: 3, req: { sg_sun_warmth: 1 }, desc: "解鎖太陽連段並提升 ATK +3%~5%（由宇宙英姿覆蓋統合）。" },
se_flame_kick:        { name: "紅焰腳", jobs: ["star_emperor"], type: "active", sp: 24, mult: 5.0, max: 7, req: { se_sun_stance: 1 }, desc: "太陽連段起手：踢出烈焰衝擊波橫掃周圍怪群（Lv.7 達 500% 範圍傷害）。" },
se_solar_burst:       { name: "太陽爆炸", jobs: ["star_emperor"], type: "active", sp: 48, mult: 14.5, max: 10, req: { se_flame_kick: 3 }, desc: "太陽連段終結技：引爆體內太陽能量橫掃全場怪群（Lv.10 達 1450% 範圍物理傷害）。" },
se_sun_brightness:    { name: "太陽光輝", jobs: ["star_emperor"], type: "buff", sp: 40, max: 5, req: { se_solar_burst: 3 }, desc: "強化 Buff：開啟期間《太陽爆炸》傷害額外 +5%~25%。" },
se_moon_stance:       { name: "月亮英姿", jobs: ["star_emperor"], type: "buff", sp: 20, max: 3, req: { sg_moon_warmth: 1 }, desc: "解鎖月亮連段並提升 MaxHP +3%~5%（由宇宙英姿覆蓋統合）。" },
se_new_moon_kick:     { name: "朔月腳", jobs: ["star_emperor"], type: "active", sp: 35, mult: 7.5, max: 7, req: { se_moon_stance: 1 }, desc: "月亮連段起手：橫掃周圍怪群（Lv.7 達 750% 範圍傷害）並隱匿身形。" },
se_full_moon_kick:    { name: "滿月腳", jobs: ["star_emperor"], type: "active", sp: 52, mult: 13.5, max: 10, req: { se_new_moon_kick: 3 }, desc: "月亮連段終結技：月光重擊橫掃全場怪群（Lv.10 達 1350% 範圍物理傷害）。" },
se_moon_brightness:   { name: "月亮光輝", jobs: ["star_emperor"], type: "buff", sp: 40, max: 5, req: { se_full_moon_kick: 3 }, desc: "強化 Buff：開啟期間《滿月腳》傷害額外 +5%~25%。" },
se_star_stance:       { name: "星星英姿", jobs: ["star_emperor"], type: "buff", sp: 20, max: 3, req: { sg_star_warmth: 1 }, desc: "解鎖星星連段並提升攻速（由宇宙英姿覆蓋統合）。" },
se_flash_kick:        { name: "閃光腳", jobs: ["star_emperor"], type: "active", sp: 20, mult: 4.5, max: 7, req: { se_star_stance: 1 }, desc: "星星連段起手：踢擊目標並印下星星標誌（Lv.7 達 450% 物理傷害）。" },
se_falling_star:      { name: "流星殞落", jobs: ["star_emperor"], type: "buff", sp: 55, max: 10, req: { se_flash_kick: 3 }, desc: "星辰領域 Buff：開啟期間普攻有 15% 機率召喚流星轟炸目標與周圍怪群（Lv.10 達 550% 倍率）。" },
se_star_brightness:   { name: "星星光輝", jobs: ["star_emperor"], type: "buff", sp: 40, max: 5, req: { se_falling_star: 3 }, desc: "強化 Buff：開啟期間《流星殞落》傷害額外 +5%~25%。" },
se_universe_stance:   { name: "宇宙英姿", jobs: ["star_emperor"], type: "buff", sp: 45, max: 3, req: { se_sun_stance: 3, se_moon_stance: 3, se_star_stance: 3 }, desc: "統合日月星三姿態，開啟期間常駐全素質 +3 ~ +5！" },
se_nova_explosion:    { name: "新星爆炸", jobs: ["star_emperor"], type: "active", sp: 65, mult: 8.5, max: 5, req: { se_universe_stance: 1 }, desc: "【本版全圖開放】凝聚宇宙能量轟擊單體強敵（Lv.5 達 850% 無視部分防禦物理傷害）。" },
se_emperor_advent:    { name: "拳皇降臨", jobs: ["star_emperor"], type: "active", sp: 75, mult: 11.0, max: 5, req: { se_universe_stance: 1 }, desc: "【本版全圖開放】釋放宇宙真理震懾全場怪群（Lv.5 達 1100% 範圍物理傷害）。" },
se_gravity_control:   { name: "重力調整", jobs: ["star_emperor"], type: "active", sp: 60, mult: 7.5, max: 1, req: { se_universe_stance: 1 }, desc: "【本版全圖開放】操控重力使目標浮空並墜落造成 750% 無屬性物理傷害。" },
se_book_dimension:    { name: "次元之書", jobs: ["star_emperor"], type: "buff", sp: 50, max: 5, req: { se_nova_explosion: 3, se_emperor_advent: 3 }, desc: "開啟期間每級提升 18 ATK 與 600 MaxHP。" },
se_book_creation:     { name: "創星之書", jobs: ["star_emperor"], type: "active", sp: 65, mult: 9.0, max: 5, req: { se_gravity_control: 1 }, desc: "創造引力星辰領域持續壓制全場怪群（Lv.5 達 900% 範圍物理傷害）。" },

// 四轉：天帝 (sky_emperor) — 保守平衡最終版（封頂約 2000%~2400%）
sky_war_book_mastery: { name: "兵法修鍊", jobs: ["sky_emperor"], type: "passive", max: 10, desc: "被動：裝備書本武器時，每級永久提升 10 ATK（白字加算）與 3 Hit（滿級 ATK+100、Hit+30）。" },
sky_celestial_mastery:{ name: "天機修鍊", jobs: ["sky_emperor"], type: "passive", max: 10, desc: "被動：領悟天氣運行原理，每級提升所有四轉陽／月／星技能傷害 +2%（滿級 +20%）。" },
sky_heaven_sun:       { name: "天地一陽", jobs: ["sky_emperor"], type: "active", sp: 60, mult: 11.5, max: 5, req: { sky_celestial_mastery: 1 }, desc: "太陽連段一式：操控白晝太陽能量重擊單體（Lv.5 達 1150% 物理傷害，+3 AP）。" },
sky_dawn_sun:         { name: "天晨一陽", jobs: ["sky_emperor"], type: "active", sp: 68, mult: 13.5, max: 5, req: { sky_heaven_sun: 2 }, desc: "太陽連段二式：照射烈日範圍物理傷害（Lv.5 達 1350% 範圍傷害，可觸發爆擊，+3 AP）。" },
sky_sky_sun:          { name: "天陽", jobs: ["sky_emperor"], type: "active", sp: 75, mult: 16.0, max: 5, req: { sky_dawn_sun: 2 }, desc: "太陽連段三式：熾熱太陽能量橫掃全場（Lv.5 達 1600% 範圍傷害，可觸發爆擊，+3 AP）。" },
sky_heaven_moon:      { name: "天地一月", jobs: ["sky_emperor"], type: "active", sp: 64, mult: 11.5, max: 5, req: { sky_celestial_mastery: 1 }, desc: "月亮連段一式：操控夜空月光橫掃周圍怪群（Lv.5 達 1150% 範圍物理傷害，+3 AP）。" },
sky_dawn_moon:        { name: "天晨一月", jobs: ["sky_emperor"], type: "active", sp: 70, mult: 13.5, max: 5, req: { sky_heaven_moon: 2 }, desc: "月亮連段二式：凝聚月能範圍踢擊（Lv.5 達 1350% 範圍傷害，+3 AP）。" },
sky_sky_moon:         { name: "天月", jobs: ["sky_emperor"], type: "active", sp: 76, mult: 16.0, max: 5, req: { sky_dawn_moon: 2 }, desc: "月亮連段三式：滿月光輝橫掃全場怪群（Lv.5 達 1600% 範圍傷害，+3 AP）。" },
sky_all_stars:        { name: "天地萬星", jobs: ["sky_emperor"], type: "active", sp: 75, mult: 11.5, max: 5, req: { sky_celestial_mastery: 1 }, desc: "星星連段一式：召喚群星隕落轟炸全場怪群（Lv.5 達 1150% 範圍傷害，+3 AP）。" },
sky_star_fall:        { name: "天命落星", jobs: ["sky_emperor"], type: "active", sp: 72, mult: 13.5, max: 5, req: { sky_all_stars: 2 }, desc: "星星連段二式：聚焦流星雨持續轟擊目標與周圍怪群（Lv.5 達 1350% 範圍傷害，+3 AP）。" },
sky_sky_star:         { name: "天星", jobs: ["sky_emperor"], type: "active", sp: 82, mult: 16.0, max: 5, req: { sky_all_stars: 2 }, desc: "星星連段三式：雙星連墜橫掃全場怪群（Lv.5 達 1600% 範圍傷害，+3 AP）。" },
sky_all_things:       { name: "天羅萬象", jobs: ["sky_emperor"], type: "active", sp: 85, mult: 21.0, max: 10, req: { sky_sky_sun: 2, sky_sky_moon: 2, sky_sky_star: 2 }, desc: "消耗 70 AP 匯聚所有天體能量衝擊目標（Lv.10 達 2100% 物理爆發，可觸發爆擊）。" },
sky_heaven_earth_god: { name: "天氣地神", jobs: ["sky_emperor"], type: "buff", sp: 100, max: 10, req: { sky_sky_sun: 3, sky_sky_moon: 3, sky_sky_star: 3 }, desc: "將蒼天之力注入體內進入【天機合一】狀態！開啟期間每級提升 25 ATK 與 500 MaxHP，並解鎖天氣神陽／神月／天星地行。" },
sky_god_sun:          { name: "天氣神陽", jobs: ["sky_emperor"], type: "active", sp: 88, mult: 20.0, max: 5, req: { sky_heaven_earth_god: 1 }, desc: "天機合一終極技：釋出焰陽能量橫掃全場怪群（Lv.5 達 2000% 範圍物理傷害，可觸發爆擊，+2 AP）。" },
sky_god_moon:         { name: "天氣神月", jobs: ["sky_emperor"], type: "active", sp: 84, mult: 20.4, max: 5, req: { sky_heaven_earth_god: 1 }, desc: "天機合一終極技：發出月亮光芒造成 3 段範圍物理傷害（Lv.5 總計 2040% 範圍傷害，+2 AP）。" },
sky_star_earth_walk:  { name: "天星地行", jobs: ["sky_emperor"], type: "active", sp: 86, mult: 20.3, max: 5, req: { sky_heaven_earth_god: 1 }, desc: "天機合一終極技：極速逼近目標發動 7 段星辰連擊橫掃全場（Lv.5 總計 2030% 範圍傷害，+2 AP）。" },

// === 二轉：悟靈士 (soul_linker) — 精準職業催化劑 ＋ 屬性起手連攜（克制平衡版） ===
sl_spirit_assassin:   { name: "刺客的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖刺客系隊友生效：物理技能傷害 +8%~24%、暴擊傷害 +5%~15%（移除雙倍耗魔負面效果）。" },
sl_spirit_rogue:      { name: "流氓的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖流氓系隊友生效：偷竊與掉寶率額外 +2%~10%、Flee +8~20、ATK +4%~12%。" },
sl_spirit_crusader:   { name: "十字軍的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖十字軍系隊友生效：DEF/MDEF +8%~20%、MaxHP +6%~18%、盾系技能傷害 +8%~24%。" },
sl_spirit_knight:     { name: "騎士的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖騎士系隊友生效：攻速間隔 -0.01s~-0.05s、Hit +8~24、ATK +5%~15%。" },
sl_spirit_monk:       { name: "武道家的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖武道家系隊友生效：SP 自然恢復 +30%~90%、MaxSP +6%~18%、技能傷害 +8%~24%。" },
sl_spirit_priest:     { name: "祭司的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖祭司系隊友生效：治癒術效果 +8%~24%、MATK +10%~30%（強化贊謳/驅魔）。" },
sl_spirit_sage:       { name: "賢者的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖賢者系隊友生效：MATK +6%~18%、雙倍投擲/暗詠觸發率 +4%~12%、攻速間隔 -0.01s~-0.04s。" },
sl_spirit_wizard:     { name: "巫師的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖巫師系隊友生效：全屬性魔法傷害 +8%~24%、攻速/詠唱間隔 -0.01s~-0.04s。" },
sl_spirit_alchemist:  { name: "鍊金術師的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖鍊金系隊友生效：投擲與藥水恢復效果 +10%~30%、ATK/MATK +5%~15%。" },
sl_spirit_blacksmith: { name: "鐵匠的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖鐵匠系隊友生效：攻速間隔 -0.01s~-0.05s、ATK +6%~18%、打怪 Zeny +4%~12%。" },
sl_spirit_bard_dancer:{ name: "吟遊詩人和舞孃的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】對同地圖詩舞系生效：演奏者自身也能吃到全額演奏光環（100% 同步），且演奏數值額外 +5%~15%。" },
sl_spirit_hunter:     { name: "獵人的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖獵人系隊友生效：遠距離物理傷害 +8%~24%、Crit +3~12、鷹狼觸發率 +3%~10%。" },
sl_spirit_starglad:   { name: "拳聖的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】僅對同地圖拳聖/拳皇/天帝隊友生效：ATK 與暴傷 +8%~24%，且融合狀態扣血減半。" },
sl_spirit_soullinker: { name: "悟靈士的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【核心權限】無需雙悟靈互放！點滿即可直接對全小隊施放凱系列護盾，並使凱系列效果額外 +5%~15%。" },
sl_spirit_supernovice:{ name: "超級初學者的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【職業靈魂｜全隊同時最多啟動 3 種】對同地圖初心者/超初系生效：全素質 +4~20、MaxHP/SP +10%~25%、ATK/MATK +6%~18%。" },
sl_spirit_firstjob:   { name: "一轉上等職業的靈魂", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 5, desc: "【帶小號神技】對同地圖一轉/進階一轉或未滿 99 級隊友生效：全素質補足至最高 +10~40（保底 50）；滿級隊友獲得全素質 +2~6。" },
sl_kaina:             { name: "凱易娜", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "passive", max: 7, desc: "被動：MaxSP +40~280、快樂的休息回魔 +40%~100%，並降低悟靈/獵靈/契靈主動技能 SP 消耗 4%~28%。" },
sl_kaizel:            { name: "凱易哲", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 60, max: 7, req: { sl_spirit_priest: 1 }, desc: "【高危免死保險】賦予同地圖隊友靈魂復活加護，受到致命傷害時立即復活並恢復 15%~60% HP（全隊內建冷卻 90 秒）。" },
sl_kaahi:             { name: "凱阿希", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 40, max: 7, req: { sl_spirit_priest: 1, sl_spirit_monk: 1, sl_spirit_crusader: 1 }, desc: "【高耗魔緊急保命】同地圖隊友低血量受擊時（自身 SP > 30%），自動消耗 15~25 SP 立即恢復 250~1,400 HP（受悟靈士的靈魂加成）。" },
sl_kaupe:             { name: "凱誣僕", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 40, max: 3, req: { sl_spirit_assassin: 1, sl_spirit_rogue: 1 }, desc: "【靈魂幻影】賦予同地圖全隊完全迴避 +2 / +4 / +6，並有 8% / 14% / 20% 機率完全閃避單次攻擊傷害。" },
sl_kaite:             { name: "凱易特", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 70, max: 7, req: { sl_spirit_wizard: 1, sl_spirit_sage: 1 }, desc: "【魔抗反傷盾（移除物理增傷負面效果）】同地圖全隊 MDEF +6~24，並將受到的 10%~30% 魔法傷害反彈給敵人。" },
sl_eske:              { name: "艾斯克", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 25, max: 3, req: { sl_spirit_knight: 1 }, desc: "【安全破甲詛咒（移除怪物加攻負面效果）】降低敵人 DEF/MDEF 8% / 16% / 24%（Boss 減半），並開啟艾斯麻連攜狀態。" },
sl_eska:              { name: "艾斯卡", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 50, max: 3, req: { sl_spirit_monk: 1 }, desc: "【屬性弱化詛咒】使敵人受到的屬性魔法傷害額外 +8% / +16% / +24%（Boss 減半）。" },
sl_eswoo:             { name: "艾斯誣", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "buff", sp: 30, max: 7, req: { sl_spirit_priest: 1 }, desc: "【縮小弱化（移除自暈負面效果）】縮小敵人使其攻擊力降低 5%~20%，並有 15%~35% 機率遲緩敵人攻擊。" },
sl_estin:             { name: "艾斯提", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "magic", sp: 26, mult: 2.6, max: 7, req: { sl_spirit_wizard: 1 }, desc: "【全體型起手連擊】對所有體型造成 100%~260% MATK 魔法傷害（受「溫暖的風」屬性加成，小型怪額外 +25%），施放後開啟艾斯麻連攜！" },
sl_estun:             { name: "艾斯敦", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "magic", sp: 26, mult: 2.8, max: 7, req: { sl_spirit_wizard: 1 }, desc: "【全體型暈眩連擊】對所有體型造成 110%~280% MATK 魔法傷害（受「溫暖的風」屬性加成，中型怪額外 +25%），15%~40% 機率暈眩 1.5 秒並開啟艾斯麻連攜！" },
sl_esma:              { name: "艾斯麻", jobs: ["soul_linker", "soul_reaper", "soul_ascetic"], type: "magic", sp: 65, mult: 5.2, max: 10, req: { sl_estin: 7, sl_estun: 7 }, desc: "【悟靈士招牌終結技】造成 160%~520% MATK 屬性魔法傷害（隨 BaseLv 額外增傷，受「溫暖的風」影響）；若處於艾斯克/提/敦連攜狀態下傷害再 +40%！" },

// === 三轉：獵靈士 (soul_reaper) — 能量循環引擎 ＋ 屬性破防單體法砲（克制平衡版） ===
sr_soul_collect:      { name: "靈魂蓄積", jobs: ["soul_reaper", "soul_ascetic"], type: "passive", max: 5, desc: "【常駐充能引擎】進場獲得 2~5 個靈魂能量，每回合/擊殺有 35%~85% 機率額外獲得 1 個靈魂能量（基礎上限 5 個）。" },
sr_soul_energy_study: { name: "靈魂能量研究", jobs: ["soul_reaper", "soul_ascetic"], type: "passive", max: 5, req: { sr_soul_collect: 1 }, desc: "將靈魂能量上限提升至 8 / 11 / 14 / 17 / 20 個，且每持有 1 個能量自身 MATK +0.5%~1.5%（滿 20 顆最高 +30% MATK）。" },
sr_soul_unity:        { name: "靈魂集結", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 55, max: 7, req: { sr_soul_collect: 3 }, desc: "消耗 5 個靈魂能量，為同地圖全隊賦予再生光環（持續 90 秒，每回合恢復 200~1,100 HP，不搶主教主補定位）。" },
sr_kaite_sp:          { name: "凱渥特", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 40, max: 5, req: { sr_soul_unity: 3 }, desc: "【安全回魔支援】消耗 3 個能量與自身 5% HP（HP 低於 50% 免扣血），恢復同地圖全隊 8%~20% MaxSP（CD 20 秒）。" },
sr_soul_circulation:  { name: "靈魂循環", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 45, max: 3, req: { sr_soul_unity: 3 }, desc: "消耗 2 個能量恢復同地圖全隊 60 / 120 / 180 SP（若隊友帶有職業靈魂 Buff 恢復量 +50% 且保留原 Buff 不解除）。" },
sr_shadow_soul:       { name: "影子靈魂", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 80, max: 5, req: { sr_soul_collect: 3 }, desc: "【進階單體核心拐｜全隊同時僅能存在 1 種進階靈魂】消耗 2 個能量，賦予主力輸出 CRI +6~15、攻速間隔 -0.01s~-0.05s、暴傷 +5%~12%。" },
sr_fairy_soul:        { name: "精靈靈魂", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 80, max: 5, req: { sr_soul_collect: 3 }, desc: "【進階單體核心拐｜全隊同時僅能存在 1 種進階靈魂】消耗 2 個能量，賦予法系主力 MATK +20~80（並 +4%~12% MATK）。" },
sr_golem_soul:        { name: "巨人靈魂", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 80, max: 5, req: { sr_soul_collect: 3 }, desc: "【進階單體核心拐｜全隊同時僅能存在 1 種進階靈魂】消耗 2 個能量，賦予前排坦克 DEF +40~200、MDEF +15~45、MaxHP +5%~15%。" },
sr_falcon_soul:       { name: "隼鷹靈魂", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 80, max: 5, req: { sr_soul_collect: 3 }, desc: "【進階單體核心拐｜全隊同時僅能存在 1 種進階靈魂】消耗 2 個能量，賦予物理主力 ATK +20~80（並 +4%~12% ATK）、HIT +10~30。" },
sr_soul_reap:         { name: "靈魂收割", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 50, max: 5, req: { sr_soul_energy_study: 3 }, desc: "消耗 2 個能量，持續 180 秒內每次攻擊敵人有 20%~45% 機率收割 1 個靈魂能量，並使耗能法術傷害 +4%~15%。" },
sr_evil_curse:        { name: "邪惡靈魂詛咒", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 70, max: 5, req: { sr_soul_collect: 2 }, desc: "【屬性破耐核心】消耗 2 個能量，60%~100% 機率使敵人暗屬性與「溫暖的風」對應屬性耐性 -20%~-60%（Boss 減半）。" },
sr_soul_explosion:    { name: "邪靈爆炸", jobs: ["soul_reaper", "soul_ascetic"], type: "magic", sp: 75, mult: 8.5, max: 5, req: { sr_evil_curse: 3 }, desc: "消耗 3 個能量，對敵方造成 450%~850% MATK 屬性範圍轟炸（受溫暖的風影響；對「邪靈詛咒」目標傷害再 +35%）。" },
sr_soul_detonate:     { name: "靈魂引爆", jobs: ["soul_reaper", "soul_ascetic"], type: "magic", sp: 90, mult: 12.5, max: 5, req: { sr_soul_explosion: 3 }, desc: "【PvE 解放斬殺砲】消耗 6 個能量，對一般怪造成當前 HP 15%~35% 真傷；對 Boss/MVP 造成 750%~1,250% MATK 無視魔防重擊（CD 15 秒）。" },
sr_esha:              { name: "艾斯哈", jobs: ["soul_reaper", "soul_ascetic"], type: "magic", sp: 32, mult: 5.2, max: 5, req: { sr_soul_collect: 1 }, desc: "消耗 1 個能量，造成 220%~520% MATK 屬性範圍傷害（受溫暖的風影響），減緩敵人攻勢並開啟艾斯麻連攜。" },
sr_espa:              { name: "艾斯帕", jobs: ["soul_reaper", "soul_ascetic"], type: "magic", sp: 72, mult: 9.8, max: 10, req: { sr_esha: 1 }, desc: "【三連核爆第一段】消耗 1 個能量（Lv.10 免能量消耗！），造成 450%~980% MATK 屬性單體傷害（受溫暖的風與 BaseLv 加成），開啟艾斯核連攜。" },
sr_eswhoo:            { name: "艾斯核", jobs: ["soul_reaper", "soul_ascetic"], type: "magic", sp: 88, mult: 11.8, max: 10, req: { sr_espa: 1 }, desc: "【三連核爆第二段】消耗 2 個能量（Lv.10 僅耗 1 顆），造成 600%~1,180% MATK 屬性範圍傷害（受溫暖的風影響）；緊接艾斯帕施放再 +30% 並開啟艾斯麻連攜！" },
sr_soul_division:     { name: "靈魂分裂", jobs: ["soul_reaper", "soul_ascetic"], type: "buff", sp: 48, max: 5, req: { sr_soul_collect: 1 }, desc: "【PvE 解放干擾技】消耗 1 個能量，干擾敵人靈魂使其攻擊頻率降低 10%~25%，且受到的暴擊與魔法傷害 +5%~15%。" },
// === 四轉：契靈士 (soul_ascetic) — 陣地 SP 永動機 ＋ 四神獸連段屬性砲（克制平衡版） ===
sa_soul_mastery:      { name: "引魂術研究", jobs: ["soul_ascetic"], type: "passive", max: 10, desc: "四轉法術核心被動：永久增加 INT +2~15、MATK +2%~18%，並使靈魂/引魂系魔法傷害額外 +2%~20%。" },
sa_soul_gather:       { name: "靈魂聚集", jobs: ["soul_ascetic"], type: "buff", sp: 80, max: 5, req: { sa_soul_mastery: 1 }, desc: "【自動低能量救急】當靈魂能量低於 5 顆時瞬間補滿能量至上限，並使接下來 12 秒內耗能法術傷害 +8%~20%（CD 20 秒）。" },
sa_necromancy_purge:  { name: "死靈淨化", jobs: ["soul_ascetic"], type: "magic", sp: 105, mult: 9.5, max: 5, req: { sa_soul_mastery: 3 }, desc: "【能量傾瀉核爆】消耗最多 10 顆靈魂能量（能量 ≥ 8 顆時觸發），造成 450%~950% MATK 屬性範圍傷害（每消耗 1 顆能量再 +10%；邪靈詛咒/城隍廟內再 +30%）。" },
sa_talisman_mastery:  { name: "符咒研究", jobs: ["soul_ascetic"], type: "passive", max: 10, desc: "四轉符咒核心被動：永久增加 LUK +2~15、無視敵人 MDEF +2%~20%，並使所有符咒與四方神符傷害/效果 +2%~25%。" },
sa_totem_tutelary:    { name: "城隍廟", jobs: ["soul_ascetic"], type: "buff", sp: 110, max: 5, req: { sa_talisman_mastery: 3 }, desc: "【陣地聖域領域（免消耗符咒）】展開結界 60 秒，使同地圖全隊每回合自動恢復 600~1,800 HP 與 35~150 SP，並強化死靈淨化威力。" },
sa_talisman_protect:  { name: "護身符", jobs: ["soul_ascetic"], type: "buff", sp: 65, max: 5, req: { sa_talisman_mastery: 1 }, desc: "【陣地光環（免消耗）】為同地圖全隊貼上護身符（持續 300 秒），每回合額外自動恢復 350~1,200 HP。" },
sa_talisman_warrior:  { name: "武士符", jobs: ["soul_ascetic"], type: "buff", sp: 65, max: 5, req: { sa_talisman_mastery: 1 }, desc: "【陣地光環（免消耗）】為同地圖全隊賦予武士符（持續 300 秒），提升全隊物理攻擊力（ATK）+4%~12%。" },
sa_talisman_magician: { name: "法師符", jobs: ["soul_ascetic"], type: "buff", sp: 65, max: 5, req: { sa_talisman_mastery: 1 }, desc: "【陣地光環（免消耗）】為同地圖全隊賦予法師符（持續 300 秒），提升全隊魔法攻擊力（MATK）+4%~12%。" },
sa_talisman_five_elem:{ name: "五行符", jobs: ["soul_ascetic"], type: "buff", sp: 70, max: 5, req: { sa_talisman_warrior: 2, sa_talisman_magician: 2 }, desc: "【陣地光環（免消耗）】為同地圖全隊賦予五行符（持續 300 秒），使全隊對全屬性魔物的物理與魔法傷害額外 +5%~15%。" },
sa_heaven_earth_deity:{ name: "天地神靈", jobs: ["soul_ascetic"], type: "buff", sp: 140, max: 10, req: { sa_totem_tutelary: 3, sa_talisman_five_elem: 3 }, desc: "【SP 永動機大招】消耗 10 顆靈魂能量，立即完全恢復同地圖全隊 100% SP，300 秒內全隊全傷害 +8%~20%（城隍廟內施放額外返還 5 顆能量，CD 60 秒）。" },
sa_soul_steal_charm:  { name: "竊魂平安符", jobs: ["soul_ascetic"], type: "magic", sp: 80, mult: 8.8, max: 5, req: { sa_soul_mastery: 2, sa_talisman_mastery: 2 }, desc: "【吸魔續航主砲】造成 480%~880% MATK 屬性魔法傷害（受溫暖的風與研究總和加成），並立即恢復自身 6%~15% MaxSP。" },
sa_azure_dragon:      { name: "青龍符", jobs: ["soul_ascetic"], type: "magic", sp: 65, mult: 6.5, max: 5, req: { sa_talisman_mastery: 2 }, desc: "【四神獸起手式】造成 350%~650% MATK 屬性單體傷害（受溫暖的風影響），回復 1 顆能量並推進至「東方的保佑」（四方五行下再 +25%）。" },
sa_white_tiger:       { name: "白虎符", jobs: ["soul_ascetic"], type: "magic", sp: 85, mult: 6.0, max: 5, req: { sa_azure_dragon: 2 }, desc: "【四神獸第二式】造成 320%~600% MATK 屬性範圍傷害（受溫暖的風影響），回復 1 顆能量並推進至「西方的保佑」（四方五行下再 +25%）。" },
sa_vermilion_bird:    { name: "朱雀符", jobs: ["soul_ascetic"], type: "magic", sp: 80, mult: 6.8, max: 5, req: { sa_white_tiger: 2 }, desc: "【四神獸第三式】造成 380%~680% MATK 屬性範圍傷害（受溫暖的風影響），回復 1 顆能量並推進至「南方的保佑」（四方五行下再 +25%）。" },
sa_black_tortoise:    { name: "玄武符", jobs: ["soul_ascetic"], type: "magic", sp: 85, mult: 7.2, max: 5, req: { sa_vermilion_bird: 2 }, desc: "【四神獸第四式】造成 400%~720% MATK 屬性範圍傷害（受溫暖的風影響），回復 1 顆能量並推進至「北方的保佑」（四方五行下再 +25%）。" },
sa_four_directions:   { name: "四方神符", jobs: ["soul_ascetic"], type: "magic", sp: 90, mult: 3.0, max: 5, req: { sa_black_tortoise: 2 }, desc: "【7 連擊屬性終結砲】造成 140%~300% MATK 屬性範圍傷害，依保佑階段連續轟炸（東方2次/西方3次/南方4次/北方5次/四方五行 7 次，最高總計 2,100% MATK！）。" },
sa_five_elem_array:   { name: "四方五行陣", jobs: ["soul_ascetic"], type: "magic", sp: 130, mult: 14.5, max: 5, req: { sa_four_directions: 3 }, desc: "【終極五行覺醒】消耗 5 顆能量發動 5 次五靈轟炸（總計 750%~1,450% MATK），並進入 120 秒「四方五行的保佑」（MATK +12%~25%、無視魔防 +10%~20%，解鎖 7 連擊）。" }
};

  const SKILL_REQS = {
    aura_blade: { sword_mastery: 5, twohand_mastery: 5 }, parrying: { provoke: 5, twohand_mastery: 10, twohand_quicken: 3 },
    concentration: { hp_recovery: 5, spear_mastery: 5, riding: 1 }, spiral_pierce: { spear_mastery: 5, pierce: 5, riding: 1, spear_boomerang: 5 },
    head_crush: { spear_mastery: 9, riding: 1 }, joint_beat: { cavalier_mastery: 3, head_crush: 3 },
    twohand_mastery: { sword_mastery: 1 }, magnum_break: { bash: 5 }, endure: { provoke: 5 },
    twohand_quicken: { twohand_mastery: 1 }, bowling_bash: { bash: 10, magnum_break: 3, twohand_mastery: 5 },
    pierce: { spear_mastery: 1 }, stabbing: { pierce: 5 }, brandish_spear: { riding: 1, spear_mastery: 3, stabbing: 3 }, spear_boomerang: { pierce: 3 },
    auto_guard: { endure: 1 }, faith: { endure: 1 }, shield_charge: { auto_guard: 3 },
    shield_boomerang: { shield_charge: 3 }, reflect_shield: { shield_boomerang: 3 },
    defender: { shield_boomerang: 1 }, devotion: { faith: 5 }, shield_chain: { shield_boomerang: 5 },
    holy_cross: { faith: 7 }, grand_cross: { faith: 10, holy_cross: 6 },
    enchant_blade: { twohand_mastery: 5 }, hundred_spear: { pierce: 5 },
    storm_slash: { bowling_bash: 5 }, dragonic_aura: { dragon_breath: 5 }, cross_rain: { grand_cross: 5 },
    fire_ball: { fire_bolt: 4 }, fire_wall: { sight: 1, fire_ball: 5 }, thunder_storm: { lightning_bolt: 4 },
    sightrasher: { sight: 1, lightning_bolt: 1 }, fire_pillar: { fire_wall: 1 }, quagmire: { heavens_drive: 1 },
    frost_nova: { frost_diver: 3 }, jupitel_thunder: { lightning_bolt: 1, napalm_beat: 1 },
    lord_of_vermilion: { thunder_storm: 1, jupitel_thunder: 5 },
    meteor_storm: { thunder_storm: 1, sightrasher: 2 }, storm_gust: { frost_diver: 1, jupitel_thunder: 3 },
    soul_drain: { sp_recovery: 5, soul_strike: 7 }, mystical_amp: { sp_recovery: 5 },
    napalm_vulcan: { napalm_beat: 5 }, gravitation: { heavens_drive: 1, mystical_amp: 10, napalm_vulcan: 3 },
    study: { sp_recovery: 3 }, cast_cancel: { study: 2 }, magic_rod: { cast_cancel: 1 },
    free_cast: { cast_cancel: 1 }, hindsight: { free_cast: 4 }, spell_breaker: { magic_rod: 1 },
    dispel: { spell_breaker: 3 }, dragonology: { study: 9 },
    flame_launcher: { fire_bolt: 1, study: 5 }, frost_weapon: { cold_bolt: 1, study: 5 },
    seismic_weapon: { stone_curse: 1, study: 5 }, lightning_loader: { lightning_bolt: 1, study: 5 },
    volcano: { flame_launcher: 2 }, deluge: { frost_weapon: 2 }, violent_gale: { lightning_loader: 2 },
    land_protector: { volcano: 3, deluge: 3, violent_gale: 3 },
    health_conversion: { magic_rod: 1 }, soul_burn: { cast_cancel: 5, magic_rod: 3, spell_breaker: 2 },
    soul_change: { magic_rod: 3, soul_burn: 2 }, double_casting: { hindsight: 1 },
    wall_of_fog: { volcano: 2, deluge: 2 }, spider_web: { dragonology: 4 },
    memorize: { study: 5, free_cast: 5, hindsight: 1 },
    preserve_magic_wl: { reading_spellbook: 1 }, release: { reading_spellbook: 1 }, radius: { reading_spellbook: 1 },
    drain_life: { radius: 1 }, stasis: { drain_life: 1 }, soul_expansion: { drain_life: 1 },
    white_imprison: { soul_expansion: 3 }, recognized_spell: { white_imprison: 1, stasis: 1 },
    summon_fire_ball: { meteor_storm: 1 }, crimson_rock: { summon_fire_ball: 1 }, hell_inferno: { crimson_rock: 2 }, comet: { hell_inferno: 3 },
    summon_lightning_ball: { lord_of_vermilion: 1 }, chain_lightning: { summon_lightning_ball: 1 },
    summon_water_ball: { storm_gust: 1 }, frost_misty_fog: { summon_water_ball: 1 }, jack_frost: { frost_misty_fog: 2 },
    summon_stone: { heavens_drive: 1 }, sienna_execrate: { summon_stone: 1 }, earth_strain: { sienna_execrate: 2 },
    marsh_of_abyss: { quagmire: 1 }, tetra_vortex: { comet: 2, chain_lightning: 2, jack_frost: 2, earth_strain: 2 },
        spell_fist: { hindsight: 4 }, psychic_wave: { spell_breaker: 2 }, diamond_dust: { deluge: 3 },
    earth_grave: { land_protector: 1 }, varetyr_spear: { violent_gale: 3, lightning_bolt: 1 },
    cloud_kill: { volcano: 3 }, poison_buster_sor: { cloud_kill: 2 }, warmer: { volcano: 1, violent_gale: 1 },
    vacuum_extreme: { violent_gale: 2 }, striking: { flame_launcher: 1, seismic_weapon: 1 },
    arrullo: { wall_of_fog: 1 }, elemental_analysis: { study: 10, dragonology: 3 },
    spirit_control: { elemental_analysis: 1 }, elemental_cure: { spirit_control: 1 },
    summon_agni: { spirit_control: 1, flame_launcher: 1 }, summon_aqua: { spirit_control: 1, frost_weapon: 1 },
    summon_ventus: { spirit_control: 1, lightning_loader: 1 }, summon_tera: { spirit_control: 1, seismic_weapon: 1 },
    elemental_shield: { spirit_control: 2 },
    vultures_eye: { owls_eye: 3 }, improve_conc: { vultures_eye: 1 }, arrow_shower: { double_strafe: 5 },
    falconry_mastery: { improve_conc: 1 }, blitz_beat: { falconry_mastery: 1 }, true_sight: { improve_conc: 10, vultures_eye: 10 },
    land_mine: { ankle_snare: 1 }, freezing_trap: { ankle_snare: 1 }, claymore_trap: { land_mine: 1 },
    assassin_cross: { improve_conc: 5 }, poems_bragi: { improve_conc: 5 }, apple_of_idun: { improve_conc: 5 },
    humming: { improve_conc: 5 }, service_for_you: { improve_conc: 5 }, dont_forget_me: { improve_conc: 5 },
    arrow_vulcan: { arrow_shower: 5 }, arrow_storm: { arrow_shower: 5 }, aimed_bolt: { true_sight: 5 },
    warg_strike: { warg_mastery: 1 }, fear_breeze: { true_sight: 5 }, severe_rainstorm: { arrow_shower: 10 },
    crescive_bolt: { arrow_storm: 5 }, gale_storm: { arrow_storm: 5 },
    envenom: { double_attack: 1 }, steal_zeny: { improve_dodge: 1 }, hiding: { steal_zeny: 5 }, cloaking: { hiding: 2 },
    sonic_blow: { katar_mastery: 4 }, grimtooth: { cloaking: 2, sonic_blow: 5 }, soul_destroyer: { double_attack: 5, envenom: 5 },
    venom_splasher: { enchant_poison: 5, poison_react: 5 }, back_stab: { stalk: 4 }, sightless_mind: { back_stab: 2 }, gank: { steal_zeny: 1 },
    stalk: { hiding: 1  }, divest_armor: { divest_weapon: 1 },
    preserve: { plagiarism: 10 }, reproduce: { plagiarism: 5 },
    edp: { create_deadly_poison: 1 }, cross_impact: { sonic_blow: 10 }, rolling_cutter: { sonic_blow: 10 },
    shadow_dance: { rolling_cutter: 5 }, eternal_slash: { cross_impact: 5 },
    demon_bane: { divine_protection: 3 }, blessing: { divine_protection: 5 },
    inc_agi: { heal: 3 }, decrease_agi: { inc_agi: 1 }, ruwach_light: { ruwach: 1 }, pneuma: { ruwach: 1 },
    impositio_manus: { blessing: 3 }, kyrie_eleison: { blessing: 3 }, aspersio: { impositio_manus: 3 },
    magnificat: { inc_agi: 5 }, gloria: { magnificat: 3 }, suffragium: { impositio_manus: 2 },
    sanctuary: { heal: 1 }, turn_undead: { sanctuary: 3 }, lex_aeterna: { turn_undead: 1 },
    magnus_exorcismus: { turn_undead: 3, lex_aeterna: 1 },
    call_spirits: { iron_fists: 2 }, investigate: { call_spirits: 3 }, finger_offensive: { investigate: 3 },
    chain_combo: { iron_fists: 5 }, raging_quadruple: { chain_combo: 3 }, asura_strike: { call_spirits: 5, raging_quadruple: 3 },
    adoramus: { magnus_exorcismus: 5 }, gates_of_hell: { asura_strike: 5 },
    overcharge: { discount: 3 }, mammonite: { discount: 1 }, cart_revolution: { discount: 1 },
    adrenaline_rush: { hilt_binding: 1 }, overthrust: { adrenaline_rush: 3 }, weapon_perfection: { hilt_binding: 1 },
    axe_tornado: { axe_mastery: 1 }, arms_cannon: { vulcan_arm: 2 },
    acid_bomb_genetic: { acid_terror: 5, bomb_demonstration: 5 }, cart_tornado: { cart_boost: 1 }
  };

  const INHERIT_T4 = {
    rune_knight: "dragon_knight", royal_guard: "imperial_guard", warlock: "arch_mage",
    sorcerer: "elemental_master", ranger: "windhawk", minstrel: "troubadour",
    wanderer: "trouvere", guillotine_cross: "shadow_cross", shadow_chaser: "abyss_chaser",
    arch_bishop: "cardinal", sura: "inquisitor", mechanic: "meister", genetic: "biolo",
    star_emperor: "sky_emperor", soul_reaper: "soul_ascetic"
  };

  const REBIRTH_EXPANSION_SKILLS = {
    aura_blade:    { name: "靈氣劍", jobs: ["knight", "rune_knight", "dragon_knight"], type: "buff", sp: 54, max: 5, requireRebirth: true, req: { sword_mastery: 5, twohand_mastery: 5 }, desc: "進階二轉專屬：開啟期間每次物理攻擊額外附加（技能等級×20）點無視防禦固定真實傷害。" },
parrying:      { name: "雙劍格擋", jobs: ["knight", "rune_knight", "dragon_knight"], type: "buff", sp: 50, max: 10, requireRebirth: true, req: { provoke: 5, twohand_mastery: 10, twohand_quicken: 3 }, desc: "進階二轉專屬（雙手劍限定）：開啟期間最高 50% 機率完全格擋物理攻擊（傷害 0）。" },
concentration: { name: "集中攻擊", jobs: ["knight", "rune_knight", "dragon_knight"], type: "buff", sp: 30, max: 5, requireRebirth: true, req: { hp_recovery: 5, spear_mastery: 5, riding: 1 }, desc: "進階二轉專屬：開啟期間 ATK +5%~25%、HIT +10~50 且附帶霸體，但自身 DEF 下降 5%~25%。" },
spiral_pierce: { name: "螺旋擊刺", jobs: ["knight", "rune_knight", "dragon_knight"], type: "active", sp: 30, mult: 5.5, max: 5, requireRebirth: true, req: { spear_mastery: 5, pierce: 5, riding: 1, spear_boomerang: 5 }, desc: "進階二轉專屬：發動高速螺旋連擊造成 550% 物理傷害，並使目標定身無法行動 1 秒。" },
head_crush:    { name: "傷害增壓", jobs: ["knight", "rune_knight", "dragon_knight"], type: "active", sp: 23, mult: 3.4, max: 5, requireRebirth: true, req: { spear_mastery: 9, riding: 1 }, desc: "進階二轉專屬：重擊敵人造成 340% 物理傷害，最高 70% 機率使敵人陷入出血（持續扣血 15 秒）。" },
joint_beat:    { name: "巧打", jobs: ["knight", "rune_knight", "dragon_knight"], type: "active", sp: 30, mult: 2.5, max: 10, requireRebirth: true, req: { cavalier_mastery: 3, head_crush: 3 }, desc: "進階二轉專屬：精準打擊關節造成 250% 傷害，最高 55% 機率觸發破甲（增傷25%）、破武（降攻25%）或暈眩。" },
relax:         { name: "極速回復", jobs: ["knight", "rune_knight", "dragon_knight"], type: "buff", sp: 25, max: 1, requireRebirth: true, req: { hp_recovery: 10 }, desc: "進階二轉專屬：進入深度調息回復狀態，開啟 Buff 期間提升 800 MaxHP 並每秒額外自然恢復 +35 HP。" },
berserk:       { name: "狂怒之槍", jobs: ["knight", "rune_knight", "dragon_knight"], type: "buff", sp: 200, max: 1, requireRebirth: true, desc: "進階二轉終極技：回滿HP、MaxHP×3、ATK翻倍、攻速+30%，但雙防歸零、每10秒扣5%HP，期間無法喝水與放技能。" },
       gospel: { name: "聖音", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "buff", sp: 50, max: 10, requireRebirth: true, req: { faith: 8, cru_divine_prot: 3, cru_demon_bane: 5 }, desc: "進階二轉專屬：頌唱聖潔福音光環，開啟期間全小隊 ATK/MATK +6/級、DEF/MDEF +4/級、MaxHP +300/級，且全隊每秒額外自然回血 +15/級。" },
    martyr_reckoning: { name: "捨命攻擊", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "active", mult: 3.8, sp: 25, max: 5, requireRebirth: true, req: { faith: 5, devotion: 3 }, desc: "進階二轉專屬：獻祭自身 9% MaxHP 轉化為無視防禦、無視迴避（必中）的巨額真實傷害（Lv.5 達獻祭血量 2.5 倍真傷，VIT 越高越痛）。" },
    pressure: { name: "神之威壓", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "magic", mult: 3.2, sp: 35, max: 5, requireRebirth: true, req: { faith: 5, shield_charge: 2, holy_cross: 5 }, desc: "進階二轉專屬：召喚巨型聖十字架重壓敵人，追加（等級×180 + VIT×4 + INT×4）無視防禦真實傷害，並震懾目標使怪物攻擊力下降 15%（10秒）。" },
    soul_drain: { name: "吸魂術", jobs: ["wizard", "warlock", "arch_mage"], type: "passive", max: 10, requireRebirth: true, req: { sp_recovery: 5, soul_strike: 7 }, desc: "進階二轉專屬被動：每級永久提升 120 MaxSP（滿級+1200），且每次擊倒魔物時吸收靈魂恢復 20+8×Lv SP（滿級+100 SP）！" },
    mystical_amp: { name: "魔力增幅", jobs: ["wizard", "warlock", "arch_mage"], type: "buff", sp: 35, max: 10, requireRebirth: true, desc: "進階二轉專屬自我Buff：開啟期間每級提升最終 MATK +4%（Lv.10 達 +40% MATK）。" },
    napalm_vulcan: { name: "念力連擊", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", mult: 5.5, sp: 40, max: 5, requireRebirth: true, req: { napalm_beat: 5 }, desc: "進階二轉專屬念屬性範圍魔法：連續發射念力爆破橫掃全場（Lv.5 達 550% MATK，對念／不死系+25%，45%機率詛咒降攻15%）。" },
    gravitation: { name: "重力原野", jobs: ["wizard", "warlock", "arch_mage"], type: "magic", mult: 6.6, sp: 68, max: 5, requireRebirth: true, req: { heavens_drive: 1, mystical_amp: 10, napalm_vulcan: 3 }, desc: "進階二轉專屬無屬性禁咒：展開超高重力場橫掃全場怪群（Lv.5 達 660% MATK＋追加 INT×14 無視魔防真傷，50%機率重力定身2秒）。" },
    ganbantein: { name: "咖般塔音", jobs: ["wizard", "warlock", "arch_mage"], type: "passive", max: 1, requireRebirth: true, disabledSkill: true, desc: "⛔ 本放置版無需消除地面陣法，此技能用不到（已停用升級）。" },
    health_conversion: { name: "生命力轉換", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 10, max: 5, requireRebirth: true, req: { magic_rod: 1 }, desc: "進階二轉智者專屬自我Buff：消耗 10% 當前 HP 立即恢復 120 + 40×Lv 點 SP（滿級 +320 SP），並每級永久提升 100 MaxSP！" },
    soul_change: { name: "心神互換", jobs: ["sage", "sorcerer", "elemental_master"], type: "heal", sp: 20, max: 1, requireRebirth: true, req: { magic_rod: 3, soul_burn: 2 }, desc: "進階二轉智者專屬：將自身魔力能量灌注給隊友，高效恢復隊友 HP 並同時補充 +120 SP！" },
    soul_burn: { name: "精神耗弱術", jobs: ["sage", "sorcerer", "elemental_master"], type: "magic", sp: 45, mult: 6.2, max: 5, requireRebirth: true, req: { cast_cancel: 5, magic_rod: 3, spell_breaker: 2 }, desc: "進階二轉智者專屬無屬性破魔魔法：造成 620% MATK＋追加 INT×14 無視魔防精神爆破傷，50% 機率封印魔力降攻 15% (10秒)！" },
    double_casting: { name: "雙倍投擲", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 35, max: 5, requireRebirth: true, req: { hindsight: 1 }, desc: "進階二轉智者專屬自我Buff：開啟期間施放單體元素魔法（火箭/冰箭/雷擊/地震/水球/雷鳴）自動追加第二發齊射（+40%+8%×Lv 傷害）！" },
    wall_of_fog: { name: "薄霧牆", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 45, max: 1, requireRebirth: true, req: { volcano: 2, deluge: 2 }, desc: "進階二轉智者專屬全隊掩護光環：展開濃霧結界提升全小隊 15 Flee，並使怪物攻擊有 20% 機率在濃霧中揮空 Miss！" },
    spider_web: { name: "蜘蛛絲", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 35, max: 1, requireRebirth: true, req: { dragonology: 4 }, desc: "進階二轉智者專屬地屬性控制(Debuff)：75% 機率使目標定身 4 秒無法反擊，且期間受到火屬性魔法／攻擊傷害額外 +50%！" },
    memorize: { name: "速讀術", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 40, max: 1, requireRebirth: true, req: { study: 5, free_cast: 5, hindsight: 1 }, desc: "進階二轉智者專屬自我詠唱加速Buff：開啟期間大幅縮短攻擊／詠唱間隔 (-0.08s) 並提升 25 MATK！" },
    true_sight: { name: "狙殺瞄準", jobs: ["hunter", "ranger", "windhawk"], type: "buff", sp: 40, max: 10, requireRebirth: true, req: { owls_eye: 5 }, desc: "進階二轉專屬：開啟 Buff 期間每級提升 8 ATK、3 Hit、1.5% Crit 與 2 Flee（Lv.10 達 ATK+80、Hit+30、Crit+15%、Flee+20）。" },
    wind_walk: { name: "風之步", jobs: ["hunter", "ranger", "windhawk"], type: "buff", sp: 35, max: 10, requireRebirth: true, desc: "進階二轉專屬：為全小隊賦予疾風加護，開啟 Buff 期間每級提升全隊 2.5 Flee 與攻速（Lv.10 達全隊 Flee+25、攻速縮短 0.05s）。" },
    falcon_assault: { name: "獵鷹突擊", jobs: ["hunter", "ranger", "windhawk"], type: "active", mult: 4.0, sp: 35, max: 5, requireRebirth: true, req: { steel_crow: 3 }, desc: "進階二轉專屬：指揮獵鷹以極限速度猛撲單體敵人（400% 傷害＋吃 AGI/INT/鋼製喙的高額無視防禦爆發傷害）。" },
    sharp_shooting: { name: "銳利射擊", jobs: ["hunter", "ranger", "windhawk"], type: "active", mult: 4.5, sp: 32, max: 5, requireRebirth: true, req: { true_sight: 5 }, desc: "進階二轉專屬：射出直線貫穿全場怪群的致命一箭（450% 範圍傷害），並附帶 +25% 暴擊率與 40% 暴傷追擊！" },
        arrow_vulcan: { name: "奧義箭亂舞", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "active", mult: 7.8, sp: 55, max: 10, requireRebirth: true, req: { arrow_shower: 5 }, desc: "進階二轉專屬（樂器/鞭子限定）：瞬間射出九連音波箭雨狂轟單體強敵（Lv.10 達 780% 傷害＋額外追加 25% 無視防禦貫穿追傷）！" },
    marionette_control: { name: "傀儡師的把戲", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 60, max: 1, requireRebirth: true, req: { encore: 1 }, desc: "進階二轉專屬：指定【單一】同隊隊友建立能量連結（同時僅能強化 1 名隊友），開啟期間賦予該隊友 ATK/MATK +45、DEF/MDEF +15、Hit/Flee +15、Crit +5%！" },
    longing_for_freedom: { name: "擺脫束縛", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "passive", max: 5, requireRebirth: true, req: { loki_veil: 1 }, desc: "進階二轉專屬：解放演奏與合奏時的動作限制，每級永久提升自身 10 ATK、10 MATK 與縮短攻擊間隔 (-0.015s)（Lv.5 達 ATK+50、MATK+50、攻速 -0.075s）。" },
    hermode_wand: { name: "不確定要素的語言", jobs: ["bard", "dancer", "minstrel", "wanderer", "troubadour", "trouvere"], type: "buff", sp: 55, max: 5, requireRebirth: true, req: { encore: 1 }, desc: "進階二轉【合奏】：展開神聖抗魔結界，開啟期間每級提升全小隊 8 MDEF、4 Flee 與 200 MaxHP（Lv.5 達 MDEF+40、Flee+20、MaxHP+1000），並附帶 15% 受擊減傷！" },
    sword_reject: { name: "霸王魂", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "buff", sp: 25, max: 5, requireRebirth: true, desc: "進階二轉專屬：開啟期間受近戰攻擊時有 30% 機率減免 50% 傷害並將 50% 傷害反彈給怪物，每級提升 4 DEF 與 3 Flee。" },
    chase_walk: { name: "潛行", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "buff", sp: 30, max: 5, requireRebirth: true, req: { hiding: 5, stalk: 3 }, desc: "進階二轉專屬：完全隱藏氣息並大幅提升 STR 與暴擊威力（開啟期間每級 +7 ATK、+2% Crit、+3 Flee）。" },
    preserve: { name: "雙重抄襲", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "passive", max: 1, requireRebirth: true, req: { plagiarism: 10 }, desc: "進階二轉專屬（原版技能：抄襲保存）：解鎖第二個『抄襲記憶技（副槽）』，可同時記憶並施放兩招不同流派的技能！" },
    full_strip: { name: "所有卸除", jobs: ["rogue", "shadow_chaser", "abyss_chaser"], type: "buff", sp: 40, max: 5, requireRebirth: true, req: { divest_helm: 3 }, desc: "進階二轉專屬：一口氣卸除敵方武器、鎧甲、盾牌與頭盔（同時觸發降攻 25% 與全屬性易傷），每級提升 10 ATK 與 10 MATK。" },
    mana_recharge: { name: "魔力減免", jobs: ["priest", "arch_bishop", "cardinal"], type: "passive", max: 5, requireRebirth: true, req: { acolyte_sp_rec: 10 }, desc: "進階二轉神官專屬：大幅降低所有技能的 SP 消耗（每級減少 4% SP 消耗，Lv.5 達 -20% 省魔），並永久提升 80 MaxSP/級 與每秒回魔 +2 SP/級。" },
    basilica: { name: "神聖殿堂", jobs: ["priest", "arch_bishop", "cardinal"], type: "buff", sp: 60, max: 5, requireRebirth: true, req: { gloria: 2, sanctuary: 3, safety_wall_pri: 1 }, desc: "進階二轉神官專屬【全小隊光環】：展開神聖聖域結界守護全小隊，開啟期間全小隊受擊減傷 15%，並每級提升全隊 10 DEF、10 MDEF 與 400 MaxHP（Lv.5 達雙防+50、MaxHP+2000）。" },
    assumptio: { name: "聖母之祈福", jobs: ["priest", "arch_bishop", "cardinal"], type: "buff", sp: 45, max: 5, requireRebirth: true, req: { angelus: 1, acolyte_sp_rec: 3, impositio_manus: 3 }, desc: "進階二轉神官專屬【神聖守護】：（與《霸邪之陣》互斥）天使降臨庇護目標，開啟 Buff 期間承受物理與魔法傷害直接減免 35%，並每級提升 12 DEF 與 12 MDEF（Lv.5 達雙防+60）！" },
    meditatio: { name: "冥想", jobs: ["priest", "arch_bishop", "cardinal"], type: "passive", max: 10, requireRebirth: true, req: { acolyte_sp_rec: 5, lex_divina: 5, aspersio: 3 }, desc: "進階二轉神官專屬：深度神聖冥想修煉，每級永久提升 100 MaxSP、8 MATK、每秒回魔 +3 SP，並使所有治癒類技能補血量額外 +4%/級（Lv.10 達 +40% 治療量）！" },

    zen_sphere: { name: "狂蓄氣", jobs: ["monk", "sura", "inquisitor"], type: "buff", sp: 20, max: 1, requireRebirth: true, req: { call_spirits: 5 }, desc: "進階二轉武術宗師專屬：一口氣凝聚全部 5 顆神聖氣彈，開啟 Buff 期間提升 25 ATK 與 12 Hit，且施放《彈指神通》或《阿修羅霸凰拳》威力額外 +25%！" },
    palm_push_strike: { name: "猛虎硬爬山", jobs: ["monk", "sura", "inquisitor"], type: "active", mult: 5.8, sp: 28, max: 5, requireRebirth: true, req: { fury: 3, iron_fists: 7 }, desc: "進階二轉武術宗師專屬：爆氣狀態下發動剛猛推掌造成 580% 物理傷害（爆氣期間再 +20%），並有 60% 機率將敵人震飛擊退打斷攻勢 2 秒！" },
    tiger_knuckle_fist: { name: "伏虎拳", jobs: ["monk", "sura", "inquisitor"], type: "active", mult: 6.2, sp: 32, max: 5, requireRebirth: true, req: { raging_quadruple: 3 }, desc: "進階二轉武術宗師專屬：銜接《猛龍誇強》的高速連段重擊（620% 物理傷害），命中時 60% 機率使敵人陷入定身狀態 3 秒（同步融入普攻自動連招鏈）！" },
    chain_crush_combo: { name: "氣絕崩擊", jobs: ["monk", "sura", "inquisitor"], type: "active", mult: 7.8, sp: 40, max: 10, requireRebirth: true, req: { tiger_knuckle_fist: 2 }, desc: "進階二轉武術宗師終極連招：銜接《伏虎拳》轟出連續氣功重拳（Lv.10 達 780% 傷害＋額外追加 30% 無視防禦氣勁真傷，同步融入普攻五段終極連招）！" },
    cart_termination: { name: "手推車終結技", jobs: ["blacksmith", "mechanic", "meister"], type: "active", mult: 3.8, sp: 30, max: 10, desc: "進階二轉專屬：揮動滿載重物的手推車粉碎敵人，造成毀滅性打擊！" },
    maximum_overthrust: { name: "野蠻凶砍", jobs: ["blacksmith", "mechanic", "meister"], type: "buff", sp: 40, max: 5, desc: "進階二轉專屬：將武器破壞力催谷至極限，物理攻擊力大幅狂飆。" },
    acid_demonstration: { name: "強酸火煙瓶投擲", jobs: ["alchemist", "genetic", "biolo"], type: "active", mult: 6.5, sp: 35, max: 10, requireRebirth: true, req: { acid_terror: 5, bomb_demonstration: 5 }, desc: "進階二轉創造者專屬：消耗 Zeny（等級×180z）同時投擲強酸與火煙瓶（Lv.10 達 650%＋依 INT/DEX 追加無視防禦必中化學核爆，50% 灼燒出血 12 秒）！" },
    slim_pitcher: { name: "纖細藥水投擲", jobs: ["alchemist", "genetic", "biolo"], type: "heal", sp: 25, max: 10, requireRebirth: true, req: { potion_pitcher: 5 }, desc: "進階二轉創造者專屬：向全小隊拋灑高濃縮藥水，自動為血量低於門檻的隊友恢復大量生命值！" },
    plant_cultivation: { name: "植物栽培", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 2, requireRebirth: true, desc: "進階二轉創造者專屬：培育魔界珍稀植物，每級永久提升 15 MATK、150 MaxSP，並使所有植物系技能（生物調撥/地獄植物/瘋狂野草/混亂的荊棘）威力額外 +10%/級（滿級 +20%）！" },
    alchemy_mastery: { name: "煉金術", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 10, requireRebirth: true, desc: "進階二轉創造者專屬：高階物質煉成學，每級永久提升 12 ATK、12 MATK，並使打怪獲得神之金屬／鋁與稀有卡片掉落率額外 +1%/級（滿級 +10%）！" },
    potion_synthesis: { name: "藥水合成", jobs: ["alchemist", "genetic", "biolo"], type: "passive", max: 1, requireRebirth: true, req: { alchemy_mastery: 3 }, desc: "進階二轉創造者專屬：大師級藥劑合成配方！所有消耗 Zeny 的投擲與化學保護技能金幣消耗減半 (-50%)，未來拍賣場系統實作時高階煉金藥劑賣給虛擬玩家成交價額外 +35%！" }
  };

  const EXTRA_QUEST_SKILLS = {
  charge_attack:  { name: "衝鋒", jobs: ["knight", "rune_knight", "dragon_knight"], type: "active", sp: 20, mult: 3.5, max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（騎士 Job Lv.30 自動滿級）：瞬間衝向目標發動猛烈撞擊（350% 傷害），並有 50% 機率使敵人陷入暈眩 3 秒。" },
  onehand_quicken:{ name: "單手劍攻擊速度增加", jobs: ["knight", "rune_knight", "dragon_knight"], type: "buff", sp: 30, max: 1, isQuest: true, reqJobLv: 35, req: { sword_mastery: 5 }, desc: "★任務習得（騎士 Job Lv.35＋單手劍修煉 Lv.5 自動滿級）：【單手劍限定】開啟 Buff 期間大幅提升單手劍攻擊速度（縮短間隔 -0.12s）。" },
    shrink:         { name: "退縮", jobs: ["crusader", "royal_guard", "imperial_guard"], type: "buff", sp: 15, max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（十字軍 Job Lv.30 自動滿級）：格擋時震退敵人，永久提升 6 點 DEF。" },
    sight_blaster:  { name: "火狩之擊", jobs: ["wizard", "warlock", "arch_mage"], type: "buff", sp: 25, max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（巫師 Job Lv.30 自動滿級）：自我護身火球Buff，開啟期間受近戰攻擊自動反擊 250% MATK 火傷並 45% 機率擊退硬直 1.5 秒。" },
    elemental_change:{ name: "元素更換", jobs: ["sage", "sorcerer", "elemental_master"], type: "buff", sp: 25, max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（賢者 Job Lv.30 自動滿級）：轉換元素屬性弱點，永久提升 12 點 MATK。" },
    pang_voice:     { name: "刺耳聲響", jobs: ["bard", "minstrel", "troubadour"], type: "buff", sp: 20, max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（詩人 Job Lv.30 自動滿級）：發出怪聲使敵人混亂，永久提升 6 點 Flee。" },
    redemptio:      { name: "贖罪", jobs: ["priest", "arch_bishop", "cardinal"], type: "heal", sp: 80, max: 1, isQuest: true, reqJobLv: 35, desc: "★任務習得（祭司 Job Lv.35 自動滿級）：奉獻聖光復活並大範圍治療全隊，永久提升 300 MaxHP。" },
    ki_translation: { name: "振氣注入(氣絕崩擊)", jobs: ["monk", "sura", "inquisitor"], type: "buff", sp: 15, max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（武道家 Job Lv.30 自動滿級）：引導神聖氣勁注入全隊，開啟 Buff 期間提升全小隊 15 ATK 與 8 Hit（永久提升 10 點 ATK）。" },
    ki_explosion:   { name: "發勁(寸勁)", jobs: ["monk", "sura", "inquisitor"], type: "active", sp: 25, mult: 3.2, max: 1, isQuest: true, reqJobLv: 35, desc: "★任務習得（武道家 Job Lv.35 自動滿級）：近身爆發氣勁震飛並重創敵人（320% 傷害＋50% 機率使敵人暈眩 2 秒）。" },

    change_cart:    { name: "改裝手推車(外觀)", jobs: ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"], type: "passive", max: 1, isQuest: true, reqJobLv: 25, desc: "★任務習得（商人 Job Lv.25 自動滿級）：強化手推車結構，永久提升 8 點 ATK 與 150 MaxHP。" },
    unfair_trick:   { name: "不公平的欺詐(詭計的商術)", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 1, isQuest: true, reqJobLv: 30, desc: "★任務習得（鐵匠 Job Lv.30 自動滿級）：《金錢攻擊》Zeny 消耗減半，並永久提升 12 點 ATK 與 2% Crit。" },
    refine_ore_mastery:{ name: "金屬塊製造(濃縮礦石學)", jobs: ["blacksmith", "mechanic", "meister"], type: "passive", max: 5, requireRebirth: true, req: { oridecon_research: 3 }, desc: "進階二轉神工匠專屬：濃縮礦石提純學！每級提升打怪獲得神之金屬／鋁機率 +2%（滿級 +10%），且未來開放「濃縮神之金屬／濃縮鋁」合成時可大幅降低材料消耗！" },
    siege_turret_craft:{ name: "攻擊塔製作(戰術機槍塔)", jobs: ["blacksmith", "mechanic", "meister"], type: "buff", sp: 35, max: 5, requireRebirth: true, req: { weaponry_research: 5 }, desc: "進階二轉神工匠專屬：架設高能戰術機槍塔協戰，開啟 Buff 期間每級提升 20 ATK 與 10 DEF（未來可將戰術零件高價賣給虛擬玩家）！" }
  };

  const QUEST_SKILL_META = {
    moving_hp_rec:      { reqJobLv: 25, desc: "★任務習得（劍士 Job Lv.25 自動滿級）：移動中持續自然回血，每秒額外自動恢復 8 點 HP。" },
    fatal_blow:         { reqJobLv: 25, desc: "★任務習得（劍士 Job Lv.25＋狂擊 Lv.5 自動滿級）：精準打擊要害附加暈眩，永久提升 3% Crit。" },
    auto_berserk:       { reqJobLv: 30, desc: "★任務習得（劍士 Job Lv.30 自動滿級）：危機時爆發潛能，永久增加 15 點物理攻擊力 (ATK)。" },
    energy_coat:        { reqJobLv: 35, desc: "★任務習得（法師 Job Lv.35 自動滿級）：以魔力抵銷傷害，永久增加 12 DEF 與 12 MDEF。" },
    arrow_crafting:     { reqJobLv: 25, desc: "★任務習得（弓箭手 Job Lv.25 自動滿級）：就地取材製作箭矢，永久提升 5 點 ATK。" },
    arrow_repel:        { reqJobLv: 30, desc: "★任務習得（弓箭手 Job Lv.30 自動滿級）：發射強力擊退箭矢造成物理傷害。" },
    phantasmic_arrow:   { reqJobLv: 35, desc: "★任務習得（獵人 Job Lv.35 自動滿級）：無需箭矢即可射出擊退幻影之箭。" },
    wink_charm:         { reqJobLv: 35, desc: "★任務習得（舞孃 Job Lv.35 自動滿級）：魅惑敵人使其混亂，永久提升 4% Crit。" },
    find_stone:         { reqJobLv: 15, desc: "★任務習得（盜賊 Job Lv.15 自動滿級）：就地拾取石塊，永久提升 2 點 Hit(命中)。" },
    throw_stone:        { reqJobLv: 15, desc: "★任務習得（盜賊 Job Lv.15 自動滿級）：投擲石塊造成 180% 必中物理傷害，並有 30% 機率使目標陷入暈眩 3 秒。" },
    sprinkle_sand:      { reqJobLv: 25, desc: "★任務習得（盜賊 Job Lv.25 自動滿級）：揚起砂塵造成 200% 地屬性物理傷害，並有 30% 機率使敵人陷入黑暗致盲 8 秒（攻擊 40% 機率揮空）。" },
    back_slide:         { reqJobLv: 30, desc: "★任務習得（盜賊 Job Lv.30 自動滿級）：向後滑步閃避攻擊，永久提升 5 點 Flee(迴避)。" },
    sonic_acceleration: { reqJobLv: 35, desc: "★任務習得（刺客 Job Lv.35＋音速投擲 Lv.5 自動滿級）：永久提升 15 ATK 與 10 Hit。" },
    venom_knife:        { reqJobLv: 35, desc: "★任務習得（刺客 Job Lv.35 自動滿級）：遠距離投擲塗毒飛刀造成毒屬性物理傷害。" },
    close_confine:      { reqJobLv: 35, desc: "★任務習得（流氓 Job Lv.35 自動滿級）：鎖定目標無法逃脫，永久提升 8 點 Hit 與 5 點 Flee。" },
    ruwach_light:       { reqJobLv: 30, desc: "★任務習得（服事 Job Lv.30 自動滿級）：召喚神聖之光裁決敵人（聖屬性魔法傷害）。" },
    loud_voice:         { reqJobLv: 15, desc: "★任務習得（商人 Job Lv.15 自動滿級）：大聲吶喊鼓舞士氣，開啟 Buff 期間提升 20 ATK 與 8 Hit（永久提升 10 ATK）。" },
    cart_revolution:    { reqJobLv: 35, desc: "★任務習得（商人 Job Lv.35 自動滿級）：揮動滿載手推車橫掃全場怪群（300% 範圍傷害＋50% 擊退硬直 1.5 秒）。" },
    greed:              { reqJobLv: 35, desc: "★任務習得（鐵匠 Job Lv.35 自動滿級）：一鍵拾取戰利品，永久提升打怪 Zeny 收益 +15% 與掉寶手感。" },
    bioethics:          { reqJobLv: 30, desc: "★任務習得（鍊金術師 Job Lv.30 自動滿級）：召喚生命體協戰，永久提升 25 ATK/MATK。" }
  };

const REBIRTH_LOCK_KEYS = Object.keys(REBIRTH_EXPANSION_SKILLS).concat(["soul_drain", "ganbantein", "health_conversion", "soul_burn", "wall_of_fog", "spider_web", "memorize", "meteor_assault_sin", "soul_destroyer", "adv_katar_mastery", "create_deadly_poison", "shield_chain", "sword_reject", "full_strip", "tarot_card", "weapon_refine_sk", "cart_boost", "meltdown", "full_adrenaline", "refine_ore_mastery", "siege_turret_craft", "full_chem_protect"]);

  if (typeof SKILLS !== "undefined") {
    const combined = Object.assign({}, FULL_SKILLS, REBIRTH_EXPANSION_SKILLS, EXTRA_QUEST_SKILLS);
    for (const k in combined) {
      const item = Object.assign({}, combined[k]);
      const jobs = item.jobs.slice();
      for (const j3 in INHERIT_T4) {
        if (jobs.includes(j3) && !jobs.includes(INHERIT_T4[j3])) jobs.push(INHERIT_T4[j3]);
      }
      item.jobs = jobs;
      if (SKILL_REQS[k]) item.req = SKILL_REQS[k];
      if (QUEST_SKILL_META[k]) {
        item.isQuest = true;
        item.reqJobLv = QUEST_SKILL_META[k].reqJobLv;
        item.desc = QUEST_SKILL_META[k].desc;
      }
      if (REBIRTH_LOCK_KEYS.includes(k)) item.requireRebirth = true;
      SKILLS[k] = item;
    }

    // === 轉職階級分層 ＋ 前置技能拓撲排序（保證所有前置技一定排在衍生技前面） ===

    const SORT_TIER_MAP = {
      novice: 0,
      swordman: 1, mage: 1, archer: 1, thief: 1, acolyte: 1, merchant: 1, taekwon: 1,
      knight: 2, crusader: 2, wizard: 2, sage: 2, hunter: 2, bard: 2, dancer: 2, assassin: 2, rogue: 2, priest: 2, monk: 2, blacksmith: 2, alchemist: 2, star_gladiator: 2, soul_linker: 2,
      rune_knight: 3, royal_guard: 3, warlock: 3, sorcerer: 3, ranger: 3, minstrel: 3, wanderer: 3, guillotine_cross: 3, shadow_chaser: 3, arch_bishop: 3, sura: 3, mechanic: 3, genetic: 3, star_emperor: 3, soul_reaper: 3,
      dragon_knight: 4, imperial_guard: 4, arch_mage: 4, elemental_master: 4, windhawk: 4, troubadour: 4, trouvere: 4, shadow_cross: 4, abyss_chaser: 4, cardinal: 4, inquisitor: 4, meister: 4, biolo: 4, sky_emperor: 4, soul_ascetic: 4
    };

    const getSortWeight = function (key, skObj) {
      if (key === "basic" || key === "first_aid" || key === "play_dead") return 0;
      if (!skObj || !Array.isArray(skObj.jobs) || skObj.jobs.includes("all")) return 0;
      let minT = 4;
      skObj.jobs.forEach(function (j) {
        if (typeof SORT_TIER_MAP[j] === "number" && SORT_TIER_MAP[j] < minT) minT = SORT_TIER_MAP[j];
      });
      if (minT === 2 && skObj.requireRebirth) return 2.5;
      return minT;
    };

    const allKeys = Object.keys(SKILLS);
    const origIdxMap = {};
    allKeys.forEach(function (k, i) { origIdxMap[k] = i; });

    const baseOrder = allKeys.slice().sort(function (a, b) {
      const skA = SKILLS[a], skB = SKILLS[b];
      const wA = getSortWeight(a, skA), wB = getSortWeight(b, skB);
      if (wA !== wB) return wA - wB;
      const qA = skA && skA.isQuest ? 1 : 0;
      const qB = skB && skB.isQuest ? 1 : 0;
      if (qA !== qB) return qA - qB;
      return origIdxMap[a] - origIdxMap[b];
    });

    const topoKeys = [];
    const visited = new Set();
    const visiting = new Set();
    const visitSkill = function (k) {
      if (visited.has(k) || visiting.has(k) || !SKILLS[k]) return;
      visiting.add(k);
      const sk = SKILLS[k];
      if (sk.req && typeof sk.req === "object") {
        Object.keys(sk.req).forEach(function (rk) {
          if (SKILLS[rk]) visitSkill(rk);
          if (k === "lullaby" && rk === "whistle" && SKILLS.humming) visitSkill("humming");
        });
      }
      visiting.delete(k);
      visited.add(k);
      topoKeys.push(k);
    };
    baseOrder.forEach(visitSkill);

    const sortedSkillsObj = {};
    topoKeys.forEach(function (k) { sortedSkillsObj[k] = SKILLS[k]; });
    for (const k in SKILLS) delete SKILLS[k];
    for (const k in sortedSkillsObj) SKILLS[k] = sortedSkillsObj[k];
  }
if (typeof getStats === "function" && !getStats._fullPatched) {


const origGetStats = getStats;
getStats = function (c) {
  // 自動將超過 +20 的舊版超高精煉裝在計算能力值時以 +20 封頂（完整保留原裝備與卡片不需賣掉）
  if (c && c.equip) {
    let hasOver20 = false;
    for (const sl in c.equip) {
      if (c.equip[sl] && (c.equip[sl].refine || 0) > 20) { hasOver20 = true; break; }
    }
    if (hasOver20) {
      const cappedEq = {};
      for (const sl in c.equip) {
        const it = c.equip[sl];
        cappedEq[sl] = (it && (it.refine || 0) > 20) ? Object.assign({}, it, { refine: 20 }) : it;
      }
      c = Object.assign({}, c, { equip: cappedEq });
    }
  }
const bBonus = (typeof window.getBasicSkillBonus === "function") ? window.getBasicSkillBonus(c) : { allStat: 0, hpSpPct: 0, potPct: 0, expPct: 0 };

let calcChar = c;
if (c && c.stats && bBonus.allStat > 0) {
  calcChar = Object.assign({}, c, {
    stats: {
      STR: (c.stats.STR || 1) + bBonus.allStat,
      AGI: (c.stats.AGI || 1) + bBonus.allStat,
      VIT: (c.stats.VIT || 1) + bBonus.allStat,
      INT: (c.stats.INT || 1) + bBonus.allStat,
      DEX: (c.stats.DEX || 1) + bBonus.allStat,
      LUK: (c.stats.LUK || 1) + bBonus.allStat
    }
  });
}
const st = origGetStats(calcChar);
if (bBonus.hpSpPct > 0) {
  st.maxHp = Math.floor(st.maxHp * (1 + bBonus.hpSpPct));
  st.maxSp = Math.floor(st.maxSp * (1 + bBonus.hpSpPct));
}
if (bBonus.potPct > 0) {
  st._basicPotMult = 1 + bBonus.potPct;
}
const sk = (c && c.skills) || {};

if (sk.sword_mastery && (!c.equip || !c.equip.r_hand || !(typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId && e.hand === "2h"; })))) {
  st.atk += sk.sword_mastery * 4;
}
if (sk.twohand_mastery && c.equip && c.equip.r_hand && (typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId && e.hand === "2h"; }))) {
  st.atk += sk.twohand_mastery * 4;
}
if (sk.spear_mastery && c.equip && c.equip.r_hand && /矛|槍|戟/.test(((typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; })) || {}).name || "")) {
  st.atk += sk.spear_mastery * (sk.riding ? 5 : 4);
}
if (sk.hp_recovery) st.hpRegen = (st.hpRegen || 1) + sk.hp_recovery * 5;
if (sk.moving_hp_rec) st.hpRegen = (st.hpRegen || 1) + 8;
if (sk.bash && sk.bash >= 6) st.hit += (sk.bash - 5) * 6;
if (sk.endure && c.activeBuffs && (c.activeBuffs.endure || 0) > Date.now()) {
  st.mdef = (st.mdef || 0) + sk.endure * 1;
}
if (c.activeBuffs && (c.activeBuffs.magnum_break_fire || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * 1.15);
}
if (sk.auto_berserk && c.hp > 0 && st.maxHp > 0 && (c.hp / st.maxHp) < 0.25) {
  st.atk = Math.floor(st.atk * 1.32);
  st.def = Math.floor(st.def * 0.45);
}
if (sk.faith) { st.maxHp += sk.faith * 200; st.mdef = (st.mdef || 0) + sk.faith * 1; }
if (sk.auto_guard) st.def += sk.auto_guard * 3;
if (sk.reflect_shield) st.def += sk.reflect_shield * 2;
if (sk.defender) { st.def += sk.defender * 4; st.mdef = (st.mdef || 0) + sk.defender * 3; }
if (sk.devotion) st.maxHp += sk.devotion * 150;
if (sk.peco_ride_cru) { st.maxHp += 300; st.def += 5; }
if (sk.riding) { st.maxHp += 300; st.def += 5; }
if (c.activeBuffs && (c.activeBuffs.gospel || 0) > Date.now()) {
  const gLv = Math.max(1, sk.gospel || 5);
  st.atk += gLv * 6;
  st.matk += gLv * 6;
  st.def += gLv * 4;
  st.mdef = (st.mdef || 0) + gLv * 4;
  st.maxHp += gLv * 300;
  st.hpRegen = (st.hpRegen || 1) + gLv * 15;
}
if (sk.cru_divine_prot) st.def += sk.cru_divine_prot * 3;
if (sk.cru_demon_bane) st.atk += sk.cru_demon_bane * 5;
if (sk.providence) { st.mdef = (st.mdef || 0) + sk.providence * 5; st.def += sk.providence * 3; }
if (sk.enchant_blade && c.activeBuffs && (c.activeBuffs.enchant_blade || 0) > Date.now()) {
  st.atk += sk.enchant_blade * 25;
  st.matk += sk.enchant_blade * 25;
}
if (sk.inspiration) { st.atk += sk.inspiration * 32; st.matk += sk.inspiration * 32; st.maxHp += sk.inspiration * 700; st.crit += sk.inspiration * 3; }
if (sk.shield_spell) { st.atk += sk.shield_spell * 30; st.matk += sk.shield_spell * 30; st.def += sk.shield_spell * 10; }
if (sk.kings_grace) { st.def += sk.kings_grace * 12; st.maxHp += sk.kings_grace * 400; }
if (sk.piety) st.mdef = (st.mdef || 0) + sk.piety * 8;
if (sk.force_of_vanguard) { st.maxHp += sk.force_of_vanguard * 500; st.def += sk.force_of_vanguard * 6; }
if (sk.banding) { st.atk += sk.banding * 18; st.def += sk.banding * 6; }
if (sk.prestige) { st.def += sk.prestige * 12; st.mdef = (st.mdef || 0) + sk.prestige * 12; }
if (sk.trample && c.activeBuffs && (c.activeBuffs.trample || 0) > Date.now()) { st.def += sk.trample * 12; st.mdef = (st.mdef || 0) + sk.trample * 12; st.maxHp += sk.trample * 500; }
if (sk.exceed_break) { st.atk += sk.exceed_break * 35; st.crit += sk.exceed_break * 4; }
if (sk.servant_weapon) { st.atk += sk.servant_weapon * 25; st.crit += sk.servant_weapon * 3; }
if (sk.shield_mastery4) { st.def += sk.shield_mastery4 * 6; st.mdef = (st.mdef || 0) + sk.shield_mastery4 * 4; st.maxHp += sk.shield_mastery4 * 400; }
if (sk.spear_sword_mast4) { st.atk += sk.spear_sword_mast4 * 18; st.matk += sk.spear_sword_mast4 * 10; st.hit += sk.spear_sword_mast4 * 4; }
if (sk.guard_stance) { st.def += sk.guard_stance * 18; st.mdef = (st.mdef || 0) + sk.guard_stance * 10; st.maxHp += sk.guard_stance * 800; }
if (sk.attack_stance) { st.atk += sk.attack_stance * 32; st.matk += sk.attack_stance * 24; st.crit += sk.attack_stance * 3; }
if (sk.guardian_shield) { st.maxHp += sk.guardian_shield * 600; st.def += sk.guardian_shield * 10; }
if (sk.rebound_shield) { st.def += sk.rebound_shield * 14; st.mdef = (st.mdef || 0) + sk.rebound_shield * 14; }
if (sk.ultimate_sacrifice) st.maxHp += sk.ultimate_sacrifice * 600;
if (sk.holy_shield) { st.matk += sk.holy_shield * 18; st.mdef = (st.mdef || 0) + sk.holy_shield * 12; }
if (c.activeBuffs && (c.activeBuffs.cross_rain_aura || 0) > Date.now()) { st.matk = Math.floor(st.matk * 1.15); }
if (sk.sp_recovery) {
  st.spRegen = (st.spRegen || 1) + sk.sp_recovery * 3 + Math.floor((st.maxSp || 50) * 0.002 * sk.sp_recovery);
}
if (c.activeBuffs && (c.activeBuffs.sight || 0) > Date.now()) {
  st.hit += 15;
}
if (sk.energy_coat) { st.def += 12; st.mdef = (st.mdef || 0) + 12; }
if (sk.safety_wall) st.def += sk.safety_wall * 2;
if (sk.quagmire) st.flee += sk.quagmire * 4;
if (sk.soul_drain) st.maxSp += sk.soul_drain * 120;
if (sk.mystical_amp && c.activeBuffs && (c.activeBuffs.mystical_amp || 0) > Date.now()) {
  st.matk = Math.floor(st.matk * (1 + sk.mystical_amp * 0.04));
}
if (sk.study) st.matk += sk.study * 8;
if (sk.hindsight) st.matk += sk.hindsight * 5;
if (sk.spell_enchanting) st.matk = Math.floor(st.matk * (1 + sk.spell_enchanting * 0.06));
if (sk.owls_eye) { st.hit += sk.owls_eye * 2; st.atk += sk.owls_eye * 3; }
if (sk.vultures_eye) { st.hit += sk.vultures_eye * 2; st.atk += sk.vultures_eye * 4; }
if (sk.improve_conc && c.activeBuffs && (c.activeBuffs.improve_conc || 0) > Date.now()) {
  st.atk += sk.improve_conc * 6;
  st.hit += sk.improve_conc * 4;
  st.flee += sk.improve_conc * 2;
}
if (sk.arrow_crafting) st.atk += 5;
if (sk.beast_bane) st.atk += sk.beast_bane * 5;
if (sk.detect && c.activeBuffs && (c.activeBuffs.detect || 0) > Date.now()) {
  st.hit += sk.detect * 5;
  st.crit += sk.detect * 2;
}
if (sk.ankle_snare) st.hit += sk.ankle_snare * 3;
if (sk.talkie_box) st.flee += 6;
if (sk.trap_research) { st.matk += sk.trap_research * 10; st.maxSp += sk.trap_research * 60; }
if (sk.true_sight && c.activeBuffs && (c.activeBuffs.true_sight || 0) > Date.now()) {
  st.atk += sk.true_sight * 8;
  st.hit += sk.true_sight * 3;
  st.crit += Math.floor(sk.true_sight * 1.5);
  st.flee += sk.true_sight * 2;
}
if (c.activeBuffs && (c.activeBuffs.wind_walk || 0) > Date.now()) {
  const wwLv = Math.max(1, sk.wind_walk || 5);
  st.flee += Math.floor(wwLv * 2.5);
}
if (sk.warg_mastery) { st.atk += 35; st.crit += 5; }
if (sk.tooth_of_warg) st.atk += sk.tooth_of_warg * 8;
if (sk.unlimit && c.activeBuffs && (c.activeBuffs.unlimit || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.unlimit * 0.10));
}
if (sk.instrument_mastery) { st.atk += sk.instrument_mastery * 6; st.matk += sk.instrument_mastery * 6; st.crit += sk.instrument_mastery * 2; }
if (sk.dont_forget_me) st.flee += sk.dont_forget_me * 3;
if (sk.dance_lessons) { st.atk += sk.dance_lessons * 6; st.matk += sk.dance_lessons * 6; st.crit += sk.dance_lessons * 2; }
if (sk.adaptation) st.flee += 6;
if (sk.encore) st.maxSp += 60;
if (sk.ugly_dance) st.flee += sk.ugly_dance * 3;
if (sk.longing_for_freedom) {
  st.atk += sk.longing_for_freedom * 10;
  st.matk += sk.longing_for_freedom * 10;
}
if (sk.wink_charm) st.crit += 4;
if (sk.wanderer_lesson) { st.maxSp += sk.wanderer_lesson * 100; st.matk += sk.wanderer_lesson * 10; }
if (sk.siren_voice) st.flee += sk.siren_voice * 5;
if (sk.deep_sleep_lullaby) { st.hit += sk.deep_sleep_lullaby * 4; st.flee += sk.deep_sleep_lullaby * 4; }
if (sk.valley_of_death) st.maxHp += sk.valley_of_death * 250;
if (sk.hawk_mastery) { st.atk += sk.hawk_mastery * 15; st.hit += sk.hawk_mastery * 4; }
if (sk.geffenia_nocturne) st.matk += sk.geffenia_nocturne * 20;
if (sk.double_attack) st.atk += sk.double_attack * 5;
if (sk.improve_dodge) st.flee += sk.improve_dodge * 3;
if (sk.hiding) st.flee += sk.hiding * 2;
if (sk.back_slide) st.flee += 5;
if (sk.find_stone) st.hit += 2;
const rHandItem = (c.equip && c.equip.r_hand && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; }) : null;
const isKatarEq = rHandItem && /拳刃|卡塔/.test(rHandItem.name || "");
const isDualBladeEq = rHandItem && rHandItem.hand !== "2h" && !/拳刃|卡塔|弓|弩|琴|鞭|杖|書|斧|鎚|鈍器/.test(rHandItem.name || "");
if (sk.katar_mastery && isKatarEq) { st.atk += sk.katar_mastery * 7; st.crit += Math.floor(sk.katar_mastery * 1.5) + 15; }
if (sk.right_hand_mastery && isDualBladeEq) st.atk += sk.right_hand_mastery * 8;
if (sk.left_hand_mastery && isDualBladeEq) { st.atk += sk.left_hand_mastery * 8; st.hit += sk.left_hand_mastery * 2; }
if (sk.adv_katar_mastery && isKatarEq) { st.atk += sk.adv_katar_mastery * 12; st.crit += sk.adv_katar_mastery * 2; }
if (sk.sonic_acceleration) { st.atk += 15; st.hit += 10; }
if (sk.cloaking) { st.atk += sk.cloaking * 4; st.crit += Math.floor(sk.cloaking * 1.5); }
if (sk.enchant_poison) st.atk += sk.enchant_poison * 5;
if (sk.poison_react) { st.atk += sk.poison_react * 4; st.flee += sk.poison_react * 3; }
if (sk.venom_dust) st.atk += sk.venom_dust * 5;
if (sk.create_deadly_poison) st.atk += 25;
if (sk.stalk) { st.atk += sk.stalk * 5; st.flee += sk.stalk * 3; }
if (sk.chase_walk && c.activeBuffs && (c.activeBuffs.chase_walk || 0) > Date.now()) {
  st.atk += sk.chase_walk * 7;
  st.crit += sk.chase_walk * 2;
  st.flee += sk.chase_walk * 3;
}
if (sk.divest_weapon) st.def += sk.divest_weapon * 5;
if (sk.divest_armor) st.atk += sk.divest_armor * 6;
if (sk.plagiarism) { st.atk += sk.plagiarism * 4; st.matk += sk.plagiarism * 4; }
const isBowEqRg = rHandItem && /弓|弩/.test(rHandItem.name || "");
if (sk.rogue_sword_mastery && isDualBladeEq) st.atk += sk.rogue_sword_mastery * 6;
if (sk.rogue_vultures_eye && isBowEqRg) { st.hit += sk.rogue_vultures_eye * 3; st.atk += sk.rogue_vultures_eye * 4; }
if (sk.compulsion_discount) { st.atk += sk.compulsion_discount * 3; st.hit += sk.compulsion_discount * 2; }
if (sk.intimidate) st.atk += sk.intimidate * 3;
if (sk.sword_reject) { st.def += sk.sword_reject * 4; st.flee += sk.sword_reject * 3; }
if (sk.gangster_paradise && (c.partyId || 0) > 0 && typeof state !== "undefined" && Array.isArray(state.chars)) {
  const ROGUE_JOBS_ST = ["rogue", "stalker", "shadow_chaser", "abyss_chaser"];
  const rCntSt = state.chars.filter(function (m) { return m && m.partyId === c.partyId && (m.hp || 0) > 0 && ROGUE_JOBS_ST.includes(m.job); }).length;
  if (rCntSt >= 2) st.flee += 12;
}
if (sk.graffiti && c.activeBuffs && (c.activeBuffs.graffiti || 0) > Date.now()) { st.atk += 15; st.hit += 10; }
if (sk.flag_graffiti) { st.atk += 12; st.flee += 8; }
if (sk.cleaner) st.mdef = (st.mdef || 0) + 5;
if (c.activeBuffs && (c.activeBuffs.escape_flee || 0) > Date.now()) st.flee += 20;
if (sk.deadly_infect && c.activeBuffs && (c.activeBuffs.deadly_infect || 0) > Date.now()) st.atk += sk.deadly_infect * 15;
if (sk.strip_accessory) { st.atk += sk.strip_accessory * 14; st.matk += sk.strip_accessory * 14; }
if (sk.bloody_lust && c.activeBuffs && (c.activeBuffs.bloody_lust || 0) > Date.now()) { st.atk = Math.floor(st.atk * 1.18); st.def = Math.floor(st.def * 0.85); }
if (sk.strip_shadow) { st.atk += sk.strip_shadow * 25; st.matk += sk.strip_shadow * 25; }
if (sk.close_confine) { st.hit += 8; st.flee += 5; }
if (sk.divest_shield) st.atk += sk.divest_shield * 6;
if (sk.divest_helm) st.matk += sk.divest_helm * 6;
if (sk.full_strip) { st.atk += sk.full_strip * 10; st.matk += sk.full_strip * 10; }
if (sk.reproduce) { st.atk += sk.reproduce * 6; st.matk += sk.reproduce * 6; }
if (sk.edp && c.activeBuffs && (c.activeBuffs.edp || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.edp * 0.3));
}
if (sk.hallucination_walk) { st.flee += sk.hallucination_walk * 12; st.mdef = (st.mdef || 0) + sk.hallucination_walk * 10; }
if (sk.weapon_blocking) { st.def += sk.weapon_blocking * 6; st.flee += sk.weapon_blocking * 4; }
if (sk.cloaking_exceed) { st.atk += sk.cloaking_exceed * 10; st.flee += sk.cloaking_exceed * 6; }
if (sk.dark_claw && c.activeBuffs && (c.activeBuffs.dark_claw || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.dark_claw * 0.06));
}
if (sk.new_poison_research) st.atk += sk.new_poison_research * 8;
if (sk.create_new_poison) st.atk += 20;
if (sk.poisoning_weapon) { st.atk += sk.poisoning_weapon * 14; st.crit += sk.poisoning_weapon * 2; }
if (sk.venom_impress) st.atk += sk.venom_impress * 12;
if (sk.auto_shadow_spell) st.matk += sk.auto_shadow_spell * 14;
if (sk.shadow_form_adv) { st.flee += sk.shadow_form_adv * 8; st.def += sk.shadow_form_adv * 6; }
if (sk.man_hole) st.flee += sk.man_hole * 5;
if (sk.chaos_panic) st.hit += sk.chaos_panic * 5;
if (sk.maelstrom) st.mdef = (st.mdef || 0) + sk.maelstrom * 10;
if (sk.masquerade_weakness) { st.atk += sk.masquerade_weakness * 12; st.matk += sk.masquerade_weakness * 12; }
if (sk.invisibility) { st.crit += sk.invisibility * 3; st.flee += sk.invisibility * 6; }
if (sk.enchanting_shadow && c.activeBuffs && (c.activeBuffs.enchanting_shadow || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.enchanting_shadow * 0.035));
  st.flee += sk.enchanting_shadow * 4;
}
if (sk.fatal_shadow_claw && c.activeBuffs && (c.activeBuffs.fatal_shadow_claw || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.fatal_shadow_claw * 0.04));
  st.crit += sk.fatal_shadow_claw * 2;
}
if (sk.potent_venom && c.activeBuffs && (c.activeBuffs.potent_venom || 0) > Date.now()) {
  st.atk += sk.potent_venom * 22;
  st.crit += sk.potent_venom * 2;
}

if (sk.dagger_bow_mastery) { st.atk += sk.dagger_bow_mastery * 16; st.matk += sk.dagger_bow_mastery * 16; st.hit += sk.dagger_bow_mastery * 3; }
if (sk.divine_protection) { st.def += sk.divine_protection * 3; st.mdef = (st.mdef || 0) + sk.divine_protection * 1; }
if (sk.demon_bane) { st.atk += sk.demon_bane * 5; st.matk += sk.demon_bane * 3; }
if (sk.signum_crucis) st.hit += sk.signum_crucis * 2;
if (sk.ruwach) st.hit += 4;
if (sk.aqua_benedicta) st.maxSp += 50;
if (c.activeBuffs) {
  const nowAc1 = Date.now();
  const hasBless = (c.activeBuffs.blessing || 0) > nowAc1;
  const hasClem = (c.activeBuffs.clementia || 0) > nowAc1;
  if (hasBless || hasClem) {
    const bAtk = hasBless ? Math.max(1, sk.blessing || 10) * 6 : 0;
    const cAtk = hasClem ? Math.max(1, sk.clementia || 3) * 24 : 0;
    const bHit = hasBless ? Math.max(1, sk.blessing || 10) * 3 : 0;
    const cHit = hasClem ? Math.max(1, sk.clementia || 3) * 10 : 0;
    st.atk += Math.max(bAtk, cAtk);
    st.matk += Math.max(bAtk, cAtk);
    st.hit += Math.max(bHit, cHit);
  }
  const hasAgi = (c.activeBuffs.inc_agi || 0) > nowAc1;
  const hasCanto = (c.activeBuffs.canto_candidus || 0) > nowAc1;
  if (hasAgi || hasCanto) {
    const aFlee = hasAgi ? Math.max(1, sk.inc_agi || 10) * 3 : 0;
    const cFlee = hasCanto ? Math.max(1, sk.canto_candidus || 3) * 4 : 0;
    st.flee += Math.max(aFlee, cFlee);
  }
  if ((c.activeBuffs.ruwach || 0) > nowAc1) { st.hit += 12; st.crit += 2; }
  if ((c.activeBuffs.pneuma || 0) > nowAc1) { st.def += 8; st.mdef = (st.mdef || 0) + 8; }
  if ((c.activeBuffs.angelus || 0) > nowAc1) { const lv = Math.max(1, sk.angelus || 10); st.def += lv * 5; st.mdef = (st.mdef || 0) + lv * 3; }
  if ((c.activeBuffs.aqua_benedicta || 0) > nowAc1) { st.spRegen = (st.spRegen || 1) + 5; }
}

const isMaceOrBookPr = rHandItem && /鈍器|鎚|錘|棒|杖|書|聖典|日記/.test(rHandItem.name || "");
if (sk.mace_mastery && isMaceOrBookPr) { st.atk += sk.mace_mastery * 5; st.hit += sk.mace_mastery * 2; }
if (c.activeBuffs) {
  const nowPr2 = Date.now();
  if ((c.activeBuffs.impositio_manus || 0) > nowPr2) { const lv = Math.max(1, sk.impositio_manus || 5); st.atk += lv * 10; }
  if ((c.activeBuffs.kyrie_eleison || 0) > nowPr2) { const lv = Math.max(1, sk.kyrie_eleison || 10); st.def += lv * 4; }
  if ((c.activeBuffs.magnificat || 0) > nowPr2) { const lv = Math.max(1, sk.magnificat || 5); st.spRegen = (st.spRegen || 1) + lv * 5; }
  if ((c.activeBuffs.gloria || 0) > nowPr2) { const lv = Math.max(1, sk.gloria || 5); st.crit += lv * 3; }
  if ((c.activeBuffs.suffragium || 0) > nowPr2) { const lv = Math.max(1, sk.suffragium || 3); st.matk += lv * 14; }
  if ((c.activeBuffs.aspersio || 0) > nowPr2) { const lv = Math.max(1, sk.aspersio || 5); st.atk += lv * 8; }
  if ((c.activeBuffs.safety_wall_pri || 0) > nowPr2) { const lv = Math.max(1, sk.safety_wall_pri || 10); st.def += lv * 4; }
  if ((c.activeBuffs.bs_sacramenti || 0) > nowPr2) { const lv = Math.max(1, sk.bs_sacramenti || 5); st.def += lv * 6; st.mdef = (st.mdef || 0) + lv * 6; }
}
if (sk.mana_recharge) { st.maxSp += sk.mana_recharge * 80; st.spRegen = (st.spRegen || 1) + sk.mana_recharge * 2; }
if (sk.meditatio) { st.maxSp += sk.meditatio * 100; st.matk += sk.meditatio * 8; st.spRegen = (st.spRegen || 1) + sk.meditatio * 3; }
if (sk.acolyte_sp_rec) st.spRegen = (st.spRegen || 1) + sk.acolyte_sp_rec * 3;
if (sk.lex_divina) { st.hit += sk.lex_divina * 2; st.flee += sk.lex_divina * 2; }
if (sk.resurrection) st.maxHp += sk.resurrection * 200;
if (c.activeBuffs) {
  const nowHp2St = Date.now();
  if ((c.activeBuffs.assumptio || 0) > nowHp2St) { const lv = Math.max(1, sk.assumptio || 5); st.def += lv * 12; st.mdef = (st.mdef || 0) + lv * 12; }
  if ((c.activeBuffs.basilica || 0) > nowHp2St) { const lv = Math.max(1, sk.basilica || 5); st.def += lv * 10; st.mdef = (st.mdef || 0) + lv * 10; st.maxHp += lv * 400; }
}
const isFistOrBareMk = !rHandItem || /拳套|指虎|虎爪|連擊拳/.test(rHandItem.name || "");
if (sk.iron_fists && isFistOrBareMk) st.atk += sk.iron_fists * 7;
if (c.activeBuffs && (c.activeBuffs.call_spirits || 0) > Date.now()) {
  const csLv = Math.max(1, sk.call_spirits || 5);
  st.atk += csLv * 8;
  st.hit += csLv * 3;
}

if (sk.highness_heal) st.matk += sk.highness_heal * 12;
if (sk.epiclesis) st.maxHp += sk.epiclesis * 300;
if (sk.ancilla) st.maxSp += 120;
if (sk.eucharistica) { st.atk += sk.eucharistica * 10; st.matk += sk.eucharistica * 12; }
if (c.activeBuffs) {
  const nowAb3 = Date.now();
  if ((c.activeBuffs.duple_light || 0) > nowAb3) { const lv = Math.max(1, sk.duple_light || 10); st.atk += lv * 15; st.matk += lv * 15; }
  if ((c.activeBuffs.sacrament || 0) > nowAb3) { const lv = Math.max(1, sk.sacrament || 5); st.matk += lv * 18; }
  if ((c.activeBuffs.lauda_agnus || 0) > nowAb3) { const lv = Math.max(1, sk.lauda_agnus || 4); st.maxHp += lv * 400; st.mdef = (st.mdef || 0) + lv * 8; }
  if ((c.activeBuffs.lauda_ramus || 0) > nowAb3) { const lv = Math.max(1, sk.lauda_ramus || 4); st.crit += lv * 4; st.atk += lv * 12; }
  if ((c.activeBuffs.expiatio || 0) > nowAb3) { const lv = Math.max(1, sk.expiatio || 5); st.atk += lv * 18; st.matk += lv * 18; }
  if ((c.activeBuffs.offertorium || 0) > nowAb3) { const lv = Math.max(1, sk.offertorium || 5); st.matk += lv * 22; }
  if ((c.activeBuffs.odin_power || 0) > nowAb3) { const lv = Math.max(1, sk.odin_power || 2); st.atk += lv * 45; st.matk += lv * 45; }
  if ((c.activeBuffs.convenio || 0) > nowAb3) { st.hit += 15; st.flee += 15; }
  if ((c.activeBuffs.praefatio || 0) > nowAb3) { const lv = Math.max(1, sk.praefatio || 10); st.def += lv * 5; }
}
if (sk.competentia) { st.atk += sk.competentia * 22; st.matk += sk.competentia * 22; }
if (sk.religio) { st.atk += sk.religio * 25; st.matk += sk.religio * 25; st.def += sk.religio * 5; }
if (sk.loud_voice) st.atk += 10;
if (c.activeBuffs && (c.activeBuffs.loud_voice || 0) > Date.now()) { st.atk += 20; st.hit += 8; }
if (sk.enlarge_weight) st.maxHp += sk.enlarge_weight * 150;
if (sk.pushcart) st.atk += sk.pushcart * 5;
if (sk.change_cart_2) { st.atk += 12; st.maxHp += 250; }
if (sk.item_appraisal) st.hit += 5;
if (sk.buying_store) { st.hit += 10; st.crit += 3; }
if (sk.hilt_binding) st.atk += 20;
if (sk.weaponry_research) { st.atk += sk.weaponry_research * 6; st.hit += sk.weaponry_research * 3; }
if (c.activeBuffs && (c.activeBuffs.overthrust || 0) > Date.now()) {
  const otLv = Math.max(1, sk.overthrust || 5);
  st.atk = Math.floor(st.atk * (1 + otLv * 0.05));
}
if (c.activeBuffs && (c.activeBuffs.weapon_perfection || 0) > Date.now()) {
  const wpLv = Math.max(1, sk.weapon_perfection || 5);
  st.atk += wpLv * 5;
  st.hit += wpLv * 4;
}
if (sk.oridecon_research) st.atk += sk.oridecon_research * 8;
if (sk.weapon_repair) { st.atk += 8; st.def += 5; }
if (sk.weapon_refine_sk) { st.atk += sk.weapon_refine_sk * 15; st.crit += sk.weapon_refine_sk * 3; }
if (sk.smith_forging) { st.atk += sk.smith_forging * 6; st.crit += sk.smith_forging * 2; }
if (sk.meltdown && c.activeBuffs && (c.activeBuffs.meltdown || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.meltdown * 0.025));
}
if (sk.maximum_overthrust && c.activeBuffs && (c.activeBuffs.maximum_overthrust || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.maximum_overthrust * 0.10));
}
if (sk.maximize_power_adv && c.activeBuffs && (c.activeBuffs.maximize_power_adv || 0) > Date.now()) {
  st.atk += sk.maximize_power_adv * 12;
  st.hit += sk.maximize_power_adv * 4;
  st.crit += sk.maximize_power_adv * 2;
}
if (sk.cart_boost && c.activeBuffs && (c.activeBuffs.cart_boost || 0) > Date.now()) { st.flee += 15; }
if (sk.siege_turret_craft && c.activeBuffs && (c.activeBuffs.siege_turret_craft || 0) > Date.now()) {
  st.atk += sk.siege_turret_craft * 20;
  st.def += sk.siege_turret_craft * 10;
}
if (sk.mainframe_remodel) { st.def += sk.mainframe_remodel * 15; st.mdef = (st.mdef || 0) + sk.mainframe_remodel * 15; st.maxHp += sk.mainframe_remodel * 600; }
if (sk.shape_shift && c.activeBuffs && (c.activeBuffs.shape_shift || 0) > Date.now()) { st.def += sk.shape_shift * 12; st.mdef = (st.mdef || 0) + sk.shape_shift * 12; }
if (sk.analyze) st.atk += sk.analyze * 12;
if (sk.infrared_scan && c.activeBuffs && (c.activeBuffs.infrared_scan || 0) > Date.now()) { st.hit += 30; st.crit += 15; }
if (sk.stealth_field && c.activeBuffs && (c.activeBuffs.stealth_field || 0) > Date.now()) { st.flee += sk.stealth_field * 12; st.mdef = (st.mdef || 0) + sk.stealth_field * 12; }
if (sk.fire_earth_research) { st.atk += sk.fire_earth_research * 18; st.matk += sk.fire_earth_research * 18; }
if (sk.mado_accel && c.activeBuffs && (c.activeBuffs.mado_accel || 0) > Date.now()) { st.flee += sk.mado_accel * 8; }
if (sk.axe_mastery) st.atk += sk.axe_mastery * 6;
if (sk.bioethics) { st.atk += 25; st.matk += 25; }
if (sk.play_dead) st.flee += 5;
if (sk.shrink) st.def += 6;
if (sk.elemental_change) st.matk += 12;
if (sk.pang_voice) st.flee += 6;
if (sk.redemptio) st.maxHp += 300;
if (sk.ki_translation) st.atk += 10;
if (c.activeBuffs && (c.activeBuffs.ki_translation || 0) > Date.now()) { st.atk += 15; st.hit += 8; }
if (sk.change_cart) { st.atk += 8; st.maxHp += 150; }
if (sk.unfair_trick) { st.atk += 12; st.crit += 2; }
if (sk.status_recovery) st.mdef = (st.mdef || 0) + sk.status_recovery * 4;
if (sk.spirit_recovery) { st.hpRegen = (st.hpRegen || 1) + sk.spirit_recovery * 6; st.spRegen = (st.spRegen || 1) + sk.spirit_recovery * 3; }
if (sk.absorb_spirits) st.maxSp += 40;
if (sk.dodge_monk) { st.flee += sk.dodge_monk * 2; st.def += sk.dodge_monk * 2; }
if (sk.snap) { st.flee += 8; st.hit += 5; }
if (c.activeBuffs) {
  const nowMkSt = Date.now();
  if ((c.activeBuffs.fury || 0) > nowMkSt) { const lv = Math.max(1, sk.fury || 5); st.crit += lv * 3; st.atk += lv * 10; }
  if ((c.activeBuffs.mental_strength || 0) > nowMkSt) { const lv = Math.max(1, sk.mental_strength || 5); st.def += lv * 12; st.mdef = (st.mdef || 0) + lv * 12; }
  if ((c.activeBuffs.blade_stop || 0) > nowMkSt) { const lv = Math.max(1, sk.blade_stop || 5); st.def += lv * 4; st.hit += lv * 3; }
  if ((c.activeBuffs.snap || 0) > nowMkSt) { st.flee += 15; st.hit += 10; }
  if ((c.activeBuffs.zen_sphere || 0) > nowMkSt) { st.atk += 25; st.hit += 12; }
}

if (sk.find_ore) st.hit += 5;
if (sk.iron_tempering) st.atk += sk.iron_tempering * 4;
if (sk.steel_tempering) { st.atk += sk.steel_tempering * 5; st.def += sk.steel_tempering * 2; }
if (sk.enchanted_stone) { st.matk += sk.enchanted_stone * 5; st.crit += sk.enchanted_stone * 2; }
if (sk.potion_research) { st.maxSp += sk.potion_research * 50; st.healMult = (st.healMult || 1) + sk.potion_research * 0.02; }
if (sk.summon_flora) st.matk += sk.summon_flora * 8;
if (sk.ice_wall) { st.def += sk.ice_wall * 3; st.mdef = (st.mdef || 0) + sk.ice_wall * 3; }
if (sk.sense) { st.hit += 5; st.crit += 2; }
if (sk.cast_cancel) st.maxSp += sk.cast_cancel * 30;
if (sk.magic_rod) st.mdef = (st.mdef || 0) + sk.magic_rod * 4;
if (sk.health_conversion) st.maxSp += sk.health_conversion * 100;
if (c.activeBuffs) {
  const nowSg2 = Date.now();
  if ((c.activeBuffs.flame_launcher || 0) > nowSg2) { const lv = Math.max(1, sk.flame_launcher || 5); st.atk += lv * 6; st.matk += lv * 6; }
  if ((c.activeBuffs.frost_weapon || 0) > nowSg2) { const lv = Math.max(1, sk.frost_weapon || 5); st.atk += lv * 6; st.matk += lv * 6; }
  if ((c.activeBuffs.seismic_weapon || 0) > nowSg2) { const lv = Math.max(1, sk.seismic_weapon || 5); st.atk += lv * 6; st.matk += lv * 6; }
  if ((c.activeBuffs.lightning_loader || 0) > nowSg2) { const lv = Math.max(1, sk.lightning_loader || 5); st.atk += lv * 6; st.matk += lv * 6; }
  if ((c.activeBuffs.volcano || 0) > nowSg2) { const lv = Math.max(1, sk.volcano || 5); st.atk += lv * 10; st.matk += lv * 10; }
  if ((c.activeBuffs.deluge || 0) > nowSg2) { const lv = Math.max(1, sk.deluge || 5); st.maxHp += lv * 250; st.mdef = (st.mdef || 0) + lv * 6; }
  if ((c.activeBuffs.violent_gale || 0) > nowSg2) { const lv = Math.max(1, sk.violent_gale || 5); st.flee += lv * 5; st.hit += lv * 5; }
  if ((c.activeBuffs.land_protector || 0) > nowSg2) { const lv = Math.max(1, sk.land_protector || 5); st.def += lv * 6; st.mdef = (st.mdef || 0) + lv * 6; }
  if ((c.activeBuffs.wall_of_fog || 0) > nowSg2) { st.flee += 15; }
  if ((c.activeBuffs.memorize || 0) > nowSg2) { st.matk += 25; }
}
if (sk.dispel) st.hit += sk.dispel * 5;
if (sk.dragonology) { st.matk += sk.dragonology * 8; st.def += sk.dragonology * 3; }
if (sk.elemental_analysis) { st.matk += sk.elemental_analysis * 20; st.maxSp += sk.elemental_analysis * 150; }
if (sk.spirit_control) { st.matk += sk.spirit_control * 18; st.maxSp += sk.spirit_control * 120; }
if (sk.elemental_cure) st.maxSp += sk.elemental_cure * 150;
if (sk.arrullo) st.matk += sk.arrullo * 12;
if (c.activeBuffs) {
  const nowSor3 = Date.now();
  if ((c.activeBuffs.spell_fist || 0) > nowSor3) { const lv = Math.max(1, sk.spell_fist || 5); st.matk += lv * 22; st.atk += lv * 18; }
  if ((c.activeBuffs.warmer || 0) > nowSor3) { st.def += 12; st.mdef = (st.mdef || 0) + 12; }
  if ((c.activeBuffs.striking || 0) > nowSor3) { const lv = Math.max(1, sk.striking || 5); st.atk += lv * 26; st.crit += lv * 3; }
  if ((c.activeBuffs.summon_agni || 0) > nowSor3) { const lv = Math.max(1, sk.summon_agni || 3); st.matk += lv * 35; }
  if ((c.activeBuffs.summon_aqua || 0) > nowSor3) { const lv = Math.max(1, sk.summon_aqua || 3); st.matk += lv * 35; st.spRegen = (st.spRegen || 1) + 8; }
  if ((c.activeBuffs.summon_ventus || 0) > nowSor3) { const lv = Math.max(1, sk.summon_ventus || 3); st.matk += lv * 25; st.flee += lv * 15; }
  if ((c.activeBuffs.summon_tera || 0) > nowSor3) { const lv = Math.max(1, sk.summon_tera || 3); st.def += lv * 20; st.mdef = (st.mdef || 0) + lv * 20; st.maxHp += lv * 800; }
  if ((c.activeBuffs.elemental_shield || 0) > nowSor3) { const lv = Math.max(1, sk.elemental_shield || 5); st.def += lv * 12; st.mdef = (st.mdef || 0) + lv * 12; }
}
if (typeof state !== "undefined" && Array.isArray(state.chars)) {
const BARD_JOBS = ["bard", "clown", "minstrel", "troubadour"];
const DANCER_JOBS = ["dancer", "gypsy", "wanderer", "trouvere"];
const mySquad = c.partyId || 0;
const squadMembers = mySquad > 0 ? state.chars.filter(function (m) { return m && m.partyId === mySquad && (m.hp || 0) > 0; }) : [c];
const bardPartner = squadMembers.find(function (m) { return BARD_JOBS.includes(m.job); });
const dancerPartner = squadMembers.find(function (m) { return DANCER_JOBS.includes(m.job); });
if (bardPartner && dancerPartner) {
const duoLv = Math.max(1, Math.floor(((bardPartner.jobLv || 1) + (dancerPartner.jobLv || 1)) / 20));
st.atk += 18 + duoLv * 6;
st.matk += 18 + duoLv * 6;
st.def += 10 + duoLv * 3;
st.mdef += 10 + duoLv * 3;
st.hit += 8 + duoLv * 2;
st.flee += 8 + duoLv * 2;
}
}
if (c.activeBuffs) {
const nowB = Date.now();
const bm = c._buffMeta || {};
const getMetaLv = function (k, defLv) { return (bm[k] && bm[k].lv) ? bm[k].lv : Math.max(1, sk[k] || defLv); };
const getMetaStat = function (k, statKey) { return (bm[k] && bm[k].stats && bm[k].stats[statKey]) ? bm[k].stats[statKey] : ((c.stats && c.stats[statKey]) || 1); };
const getMetaJobRatio = function (k) { return ((bm[k] && bm[k].jobLv) ? bm[k].jobLv : (c.jobLv || 50)) / 50; };

// 1. 雙人合奏（完全比照原版：不吃素質倍率，依施放者真實技能等級計算）
if ((c.activeBuffs.drum_battle || 0) > nowB) { const lv = getMetaLv("drum_battle", 5); st.atk += lv * 18; st.def += lv * 8; }
if ((c.activeBuffs.ring_nibelungen || 0) > nowB) { const lv = getMetaLv("ring_nibelungen", 5); st.atk += lv * 22; st.matk += lv * 22; }
if ((c.activeBuffs.siegfried || 0) > nowB) { const lv = getMetaLv("siegfried", 5); st.def += lv * 12; st.mdef += lv * 15; }
if ((c.activeBuffs.lullaby || 0) > nowB) { st.flee += 15; }
if ((c.activeBuffs.into_the_abyss || 0) > nowB) { st.matk += 30; }
if ((c.activeBuffs.marionette_control || 0) > nowB) {
  st.atk += 45;
  st.matk += 45;
  st.def += 15;
  st.mdef = (st.mdef || 0) + 15;
  st.hit += 15;
  st.flee += 15;
  st.crit += 5;
}
if ((c.activeBuffs.hermode_wand || 0) > nowB) {
  const lv = getMetaLv("hermode_wand", 3);
  st.mdef = (st.mdef || 0) + lv * 8;
  st.flee += lv * 4;
  st.maxHp += lv * 200;
}
if ((c.activeBuffs.lerad_dew || 0) > nowB) { const lv = getMetaLv("lerad_dew", 5); st.maxHp += lv * 500; }
if ((c.activeBuffs.mana_song || 0) > nowB) { const lv = getMetaLv("mana_song", 5); st.maxSp += lv * 150; st.spRegen = (st.spRegen || 1) + lv * 4; }
if ((c.activeBuffs.dance_with_warg || 0) > nowB) { const lv = getMetaLv("dance_with_warg", 5); st.atk += lv * 20; }
if ((c.activeBuffs.song_of_abundance || 0) > nowB) { const lv = getMetaLv("song_of_abundance", 5); st.atk += lv * 24; st.matk += lv * 24; }
if ((c.activeBuffs.war_cry_beyond || 0) > nowB) { const lv = getMetaLv("war_cry_beyond", 5); st.atk += lv * 22; st.maxHp += lv * 600; }
if ((c.activeBuffs.sinking_melody || 0) > nowB) { const lv = getMetaLv("sinking_melody", 5); st.matk += lv * 22; st.mdef = (st.mdef || 0) + lv * 12; }
if ((c.activeBuffs.saturday_night_fever || 0) > nowB) { const lv = getMetaLv("saturday_night_fever", 5); st.atk += lv * 32; st.crit += lv * 4; st.def = Math.max(0, st.def - 15); }
if ((c.activeBuffs.unlimited_humming_voice || 0) > nowB) { const lv = getMetaLv("unlimited_humming_voice", 5); st.matk += lv * 26; st.hit += lv * 8; }
if ((c.activeBuffs.gloomy_day || 0) > nowB) { const lv = getMetaLv("gloomy_day", 5); st.atk += lv * 28; st.hit += lv * 8; st.flee = Math.max(1, st.flee - 15); }

// 2. 二轉獨奏光環（吃施放者基礎白字素質 ×1.5 倍率紅利）
if ((c.activeBuffs.apple_of_idun || 0) > nowB) {
  const lv = getMetaLv("apple_of_idun", 8);
  const cVit = getMetaStat("apple_of_idun", "VIT");
  const hpPctBonus = Math.floor(cVit / 10) * 0.015;
  st.maxHp = Math.floor((st.maxHp + lv * 250) * (1 + hpPctBonus));
}
if ((c.activeBuffs.poems_bragi || 0) > nowB) {
  const lv = getMetaLv("poems_bragi", 8);
  const cDex = getMetaStat("poems_bragi", "DEX");
  const matkPctBonus = Math.floor(cDex / 10) * 0.015;
  st.matk = Math.floor((st.matk + lv * 10) * (1 + matkPctBonus));
}
if ((c.activeBuffs.whistle || 0) > nowB) {
  const lv = getMetaLv("whistle", 8);
  const cAgi = getMetaStat("whistle", "AGI");
  const cLuk = getMetaStat("whistle", "LUK");
  st.flee += lv * 4 + Math.floor(Math.floor(cAgi / 10) * 1.5);
  st.luckyDodge = (st.luckyDodge || 1) + lv + Math.floor(cLuk / 10);
}
if ((c.activeBuffs.kiss_of_fortune || 0) > nowB) {
  const lv = getMetaLv("kiss_of_fortune", 8);
  const cLuk = getMetaStat("kiss_of_fortune", "LUK");
  st.crit += lv * 2 + Math.floor(Math.floor(cLuk / 10) * 1.5);
}
if ((c.activeBuffs.humming || 0) > nowB) {
  const lv = getMetaLv("humming", 8);
  const cDex = getMetaStat("humming", "DEX");
  const atkPctBonus = Math.floor(cDex / 10) * 0.015;
  st.hit += lv * 4 + Math.floor(Math.floor(cDex / 10) * 1.5);
  st.atk = Math.floor((st.atk + lv * 5) * (1 + atkPctBonus));
}
if ((c.activeBuffs.service_for_you || 0) > nowB) {
  const lv = getMetaLv("service_for_you", 8);
  const cInt = getMetaStat("service_for_you", "INT");
  const spPctBonus = Math.floor(cInt / 10) * 0.015;
  st.maxSp = Math.floor((st.maxSp + lv * 100) * (1 + spPctBonus));
  st.spRegen = (st.spRegen || 1) + Math.floor(lv * 1.5) + Math.floor(cInt / 10);
  st._spCostReducePct = Math.min(0.40, Math.floor(cInt / 10) * 0.015);
}

// 3. 三轉獨奏曲（吃施放者基礎白字主素質 + JobLv/50 成長）
if ((c.activeBuffs.moonlight_serenade || 0) > nowB) {
  const lv = getMetaLv("moonlight_serenade", 5);
  const cInt = getMetaStat("moonlight_serenade", "INT");
  const jRatio = getMetaJobRatio("moonlight_serenade");
  st.matk += lv * 22 + Math.floor((cInt / 8) * jRatio) * 3;
}
if ((c.activeBuffs.symphony_of_lover || 0) > nowB) {
  const lv = getMetaLv("symphony_of_lover", 5);
  const cInt = getMetaStat("symphony_of_lover", "INT");
  const jRatio = getMetaJobRatio("symphony_of_lover");
  st.mdef = (st.mdef || 0) + lv * 10 + Math.floor(cInt / 10);
  st.matk += lv * 14 + Math.floor((cInt / 8) * jRatio) * 2;
}
if ((c.activeBuffs.windmill_rush || 0) > nowB) {
  const lv = getMetaLv("windmill_rush", 5);
  const cDex = getMetaStat("windmill_rush", "DEX");
  const jRatio = getMetaJobRatio("windmill_rush");
  st.atk += lv * 18 + Math.floor((cDex / 8) * jRatio) * 3;
}
if ((c.activeBuffs.echo_song || 0) > nowB) {
  const lv = getMetaLv("echo_song", 5);
  const cVit = getMetaStat("echo_song", "VIT");
  const jRatio = getMetaJobRatio("echo_song");
  st.def += lv * 10 + Math.floor((cVit / 8) * jRatio) * 2;
}
if ((c.activeBuffs.harmonize || 0) > nowB) {
  const lv = getMetaLv("harmonize", 5);
  const cInt = getMetaStat("harmonize", "INT");
  const cDex = getMetaStat("harmonize", "DEX");
  const jRatio = getMetaJobRatio("harmonize");
  const harmStatAdd = Math.floor(((cInt + cDex) / 16) * jRatio) * 2;
  st.atk += lv * 15 + harmStatAdd;
  st.matk += lv * 15 + harmStatAdd;
  st.def += lv * 8 + Math.floor(harmStatAdd / 2);
  st.mdef = (st.mdef || 0) + lv * 8 + Math.floor(harmStatAdd / 2);
  st.hit += lv * 6 + Math.floor(harmStatAdd / 2);
  st.flee += lv * 6 + Math.floor(harmStatAdd / 2);
}
}

if (c.activeBuffs && (c.activeBuffs.chem_protect_helm || 0) > Date.now()) { const lv = Math.max(1, sk.chem_protect_helm || 5); st.mdef = (st.mdef || 0) + lv * 4; }
if (c.activeBuffs && (c.activeBuffs.chem_protect_shield || 0) > Date.now()) { const lv = Math.max(1, sk.chem_protect_shield || 5); st.def += lv * 5; }
if (c.activeBuffs && (c.activeBuffs.chem_protect_armor || 0) > Date.now()) { const lv = Math.max(1, sk.chem_protect_armor || 5); st.maxHp += lv * 200; }
if (c.activeBuffs && (c.activeBuffs.chem_protect_weapon || 0) > Date.now()) { const lv = Math.max(1, sk.chem_protect_weapon || 5); st.atk += lv * 6; }
if (c.activeBuffs && (c.activeBuffs.full_chem_protect || 0) > Date.now()) { const lv = Math.max(1, sk.full_chem_protect || 5); st.atk += lv * 12; st.def += lv * 12; st.maxHp += lv * 300; }
if (sk.plant_cultivation) { st.matk += sk.plant_cultivation * 15; st.maxSp += sk.plant_cultivation * 150; }
if (sk.alchemy_mastery) { st.atk += sk.alchemy_mastery * 12; st.matk += sk.alchemy_mastery * 12; }
if (sk.homun_rest) st.maxHp += 150;
if (sk.call_homunculus) { st.atk += 20; st.matk += 20; }
if (sk.resurrect_homun) st.maxHp += sk.resurrect_homun * 200;
if (sk.bio_cannibalize) { st.atk += sk.bio_cannibalize * 8; st.matk += sk.bio_cannibalize * 8; }
if (sk.homun_evolution) { st.atk += sk.homun_evolution * 10; st.matk += sk.homun_evolution * 10; st.hpRegen = (st.hpRegen || 1) + sk.homun_evolution * 10; }
if (sk.slim_prepare_123) { st.matk += 15; st.maxSp += 150; }
if (sk.berserk_pitcher && c.activeBuffs && (c.activeBuffs.berserk_pitcher || 0) > Date.now()) { st.atk += 15; }
if (sk.summon_flora && c.activeBuffs && (c.activeBuffs.summon_flora || 0) > Date.now()) { st.matk += sk.summon_flora * 12; }
if (sk.prepare_potion) st.maxSp += sk.prepare_potion * 60;
if (sk.axe_training) { st.atk += sk.axe_training * 14; st.hit += sk.axe_training * 3; }
if (sk.madogear_license) { st.maxHp += sk.madogear_license * 600; st.def += sk.madogear_license * 12; }
if (sk.mado_hover_slide) st.flee += sk.mado_hover_slide * 6;
if (sk.neutral_barrier) { st.def += sk.neutral_barrier * 12; st.mdef = (st.mdef || 0) + sk.neutral_barrier * 12; }
if (sk.magnetic_field) st.atk += sk.magnetic_field * 18;
if (sk.faw_turret) { st.atk += sk.faw_turret * 16; st.matk += sk.faw_turret * 16; }
if (sk.special_pharmacy) { st.matk += sk.special_pharmacy * 12; st.maxSp += sk.special_pharmacy * 80; }
if (sk.cart_remodeling) { st.atk += sk.cart_remodeling * 18; st.maxHp += sk.cart_remodeling * 200; }
if (sk.cart_boost_genetic && c.activeBuffs && (c.activeBuffs.cart_boost_genetic || 0) > Date.now()) {
  st.atk += sk.cart_boost_genetic * 15;
  st.flee += sk.cart_boost_genetic * 6;
}
if (sk.wall_of_thorns && c.activeBuffs && (c.activeBuffs.wall_of_thorns || 0) > Date.now()) {
  st.def += sk.wall_of_thorns * 12;
  st.mdef = (st.mdef || 0) + sk.wall_of_thorns * 12;
}
if (sk.howling_of_mandragora) st.matk += sk.howling_of_mandragora * 10;
if (sk.fire_expansion_boost) { st.atk += sk.fire_expansion_boost * 16; st.matk += sk.fire_expansion_boost * 16; }
if (sk.hallucination_drug && c.activeBuffs && (c.activeBuffs.hallucination_drug || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * 1.20);
  st.matk = Math.floor(st.matk * 1.20);
}
if (sk.mix_cooking) {
  st.atk += sk.mix_cooking * 10;
  st.matk += sk.mix_cooking * 10;
  st.hit += sk.mix_cooking * 5;
  st.flee += sk.mix_cooking * 5;
  st.crit += sk.mix_cooking * 2;
}
if (sk.change_material) { st.atk += sk.change_material * 15; st.matk += sk.change_material * 15; }
if (sk.abr_infinity) st.atk += sk.abr_infinity * 35;
if (sk.abr_dual_cannon) { st.atk += sk.abr_dual_cannon * 28; st.crit += sk.abr_dual_cannon * 3; }
if (sk.abr_mother_net) { st.atk += sk.abr_mother_net * 35; st.matk += sk.abr_mother_net * 35; st.maxHp += sk.abr_mother_net * 600; }
if (sk.bionic_mastery) { st.atk += sk.bionic_mastery * 14; st.matk += sk.bionic_mastery * 14; }
if (sk.total_chem_protect) { st.atk += sk.total_chem_protect * 18; st.matk += sk.total_chem_protect * 18; st.def += sk.total_chem_protect * 6; }
if (sk.shadow_chem_protect) { st.atk += sk.shadow_chem_protect * 20; st.flee += sk.shadow_chem_protect * 6; }
if (sk.bionic_pharmacy) { st.atk += sk.bionic_pharmacy * 18; st.matk += sk.bionic_pharmacy * 18; }
if (sk.creeper) st.atk += sk.creeper * 24;
if (sk.wooden_warrior) { st.def += sk.wooden_warrior * 10; st.maxHp += sk.wooden_warrior * 500; }
if (sk.wooden_fairy) st.matk += sk.wooden_fairy * 28;
if (sk.hell_tree_summon) { st.atk += sk.hell_tree_summon * 35; st.matk += sk.hell_tree_summon * 35; st.crit += sk.hell_tree_summon * 3; }
if (sk.rune_mastery) { st.atk += sk.rune_mastery * 15; st.matk += sk.rune_mastery * 15; st.crit += sk.rune_mastery * 2; }
if (sk.dragon_training) { st.maxHp += sk.dragon_training * 600; st.def += sk.dragon_training * 6; }
if (sk.death_bound) { st.def += sk.death_bound * 8; st.mdef = (st.mdef || 0) + sk.death_bound * 8; }
if (sk.dragon_howling) { st.atk += sk.dragon_howling * 15; st.flee += sk.dragon_howling * 5; }
if (sk.reading_spellbook) { st.matk += 25; st.maxSp += 200; }
if (sk.preserve_magic_wl) { st.matk += sk.preserve_magic_wl * 12; st.maxSp += sk.preserve_magic_wl * 80; }
if (sk.radius) { st.matk += sk.radius * 15; st.hit += sk.radius * 8; }
if (sk.sienna_execrate) st.matk += sk.sienna_execrate * 12;
if (sk.marsh_of_abyss) st.flee += sk.marsh_of_abyss * 6;
if (c.activeBuffs) {
  const nowWl3 = Date.now();
  if ((c.activeBuffs.summon_fire_ball || 0) > nowWl3) st.matk += Math.max(1, sk.summon_fire_ball || 5) * 20;
  if ((c.activeBuffs.summon_lightning_ball || 0) > nowWl3) st.matk += Math.max(1, sk.summon_lightning_ball || 5) * 20;
  if ((c.activeBuffs.summon_water_ball || 0) > nowWl3) st.matk += Math.max(1, sk.summon_water_ball || 5) * 20;
  if ((c.activeBuffs.summon_stone || 0) > nowWl3) {
    const ssLv = Math.max(1, sk.summon_stone || 5);
    st.matk += ssLv * 15;
    st.def += ssLv * 8;
  }
  if (sk.recognized_spell && (c.activeBuffs.recognized_spell || 0) > nowWl3) {
    st.matk = Math.floor(st.matk * (1 + sk.recognized_spell * 0.06));
  }
}
if (sk.white_imprison) st.matk += sk.white_imprison * 15;

if (sk.camouflage && c.activeBuffs && (c.activeBuffs.camouflage || 0) > Date.now()) {
  st.atk += sk.camouflage * 20;
  st.crit += sk.camouflage * 4;
  st.flee += sk.camouflage * 8;
}
if (sk.warg_rider) { st.maxHp += sk.warg_rider * 400; st.flee += sk.warg_rider * 6; }
if (sk.keen_nose) { st.hit += sk.keen_nose * 6; st.crit += sk.keen_nose * 2; }
if (sk.electric_shocker) st.hit += sk.electric_shocker * 6;
if (sk.ranger_main) { st.atk += sk.ranger_main * 12; st.def += sk.ranger_main * 6; st.flee += sk.ranger_main * 4; }
if (sk.nature_friendly) { st.maxHp += sk.nature_friendly * 600; st.def += sk.nature_friendly * 10; st.mdef = (st.mdef || 0) + sk.nature_friendly * 10; st.flee += sk.nature_friendly * 6; }
if (sk.advanced_trap) { st.matk += sk.advanced_trap * 25; st.maxSp += sk.advanced_trap * 150; }
if (sk.silentium) st.mdef = (st.mdef || 0) + sk.silentium * 6;

if (sk.power_absorb) st.maxSp += 150;
if (c.activeBuffs) {
  const nowSr3St = Date.now();
  if ((c.activeBuffs.rising_dragon || 0) > nowSr3St) { const lv = Math.max(1, sk.rising_dragon || 10); st.atk += lv * 24; st.maxHp += lv * 600; st.maxSp += lv * 120; }
  if ((c.activeBuffs.gentle_touch_energy || 0) > nowSr3St) { const lv = Math.max(1, sk.gentle_touch_energy || 5); st.atk += lv * 24; st.crit += lv * 3; }
  if ((c.activeBuffs.gentle_touch_revitalize || 0) > nowSr3St) { const lv = Math.max(1, sk.gentle_touch_revitalize || 5); st.maxHp += lv * 800; st.def += lv * 12; }
  if ((c.activeBuffs.gentle_touch_change || 0) > nowSr3St) { const lv = Math.max(1, sk.gentle_touch_change || 5); st.atk += lv * 38; st.crit += lv * 3; st.def = Math.floor(st.def * 0.85); }
  if ((c.activeBuffs.cursed_circle || 0) > nowSr3St) { const lv = Math.max(1, sk.cursed_circle || 5); st.def += lv * 12; st.mdef = (st.mdef || 0) + lv * 12; st.hit += lv * 8; }
  if ((c.activeBuffs.lightning_walk || 0) > nowSr3St) { const lv = Math.max(1, sk.lightning_walk || 5); st.flee += lv * 10; st.luckyDodge = (st.luckyDodge || 1) + lv * 2; }
}

if ((c.plagiarizedSkill === "raging_trifecta" || ((sk.preserve || 0) > 0 && c.plagiarizedSkill2 === "raging_trifecta")) && sk.plagiarism) {
  const triChance = 0.30 - (sk.plagiarism - 1) * 0.01;
  const triMult = 1.0 + sk.plagiarism * 0.20;
  st.atk = Math.floor(st.atk * (1 + triChance * (triMult - 1)));
}
if (sk.concentration && c.activeBuffs && (c.activeBuffs.concentration || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.concentration * 0.05));
  st.hit += sk.concentration * 10;
  st.def = Math.floor(st.def * (1 - sk.concentration * 0.05));
}
if (sk.berserk && c.activeBuffs && (c.activeBuffs.berserk || 0) > Date.now()) {
  st.maxHp = Math.floor(st.maxHp * 3);
  st.atk = Math.floor(st.atk * 2);
  st.def = 0;
  st.mdef = 0;
}
// === 四轉全 13 職業能力值加成（完整版） ===
if (sk.dk_weapon_mastery) { st.atk += sk.dk_weapon_mastery * 30; st.hit += sk.dk_weapon_mastery * 5; }
if (sk.servant_weapon) { st.atk += sk.servant_weapon * 35; st.crit += sk.servant_weapon * 4; }
if (sk.charging_pierce) { st.atk += sk.charging_pierce * 30; st.hit += sk.charging_pierce * 12; }
if (sk.relax && c.activeBuffs && (c.activeBuffs.relax || 0) > Date.now()) { st.maxHp += 800; st.hpRegen = (st.hpRegen || 1) + 35; }
if (sk.dragonic_flame) { st.maxHp += sk.dragonic_flame * 500; st.matk += sk.dragonic_flame * 15; }
if (sk.twohand_defending && c.activeBuffs && (c.activeBuffs.twohand_defending || 0) > Date.now()) { st.def += sk.twohand_defending * 15; st.mdef = (st.mdef || 0) + sk.twohand_defending * 15; }
if (sk.from_the_abyss && c.activeBuffs && (c.activeBuffs.from_the_abyss || 0) > Date.now()) { st.matk += sk.from_the_abyss * 35; }
if (sk.vigor) { st.atk += sk.vigor * 40; st.crit += sk.vigor * 5; }
if (c.activeBuffs && (c.activeBuffs.dragonic_aura_master || 0) > Date.now()) { const lv = Math.max(1, sk.dragonic_aura_master || 5); st.atk += lv * 30; st.matk += lv * 30; st.maxHp += lv * 800; st.crit += lv * 3; }
if (sk.two_hand_staff_m) { st.matk += sk.two_hand_staff_m * 32; st.maxSp += sk.two_hand_staff_m * 150; }
if (sk.energy_conversion) st.maxSp += sk.energy_conversion * 120;
if (sk.climax && c.activeBuffs && (c.activeBuffs.climax || 0) > Date.now()) {
  st.matk = Math.floor(st.matk * (1 + sk.climax * 0.08));
}
if (sk.magic_book_mastery) { st.matk += sk.magic_book_mastery * 30; st.maxSp += sk.magic_book_mastery * 180; }
if (sk.elemental_spirit_mastery) { st.matk += sk.elemental_spirit_mastery * 25; st.maxSp += sk.elemental_spirit_mastery * 150; }
if (c.activeBuffs) {
  const nowEm4 = Date.now();
  if ((c.activeBuffs.spell_enchanting || 0) > nowEm4) {
    const lv = Math.max(1, sk.spell_enchanting || 5);
    st.atk += lv * 28;
    st.matk = Math.floor((st.matk + lv * 32) * (1 + lv * 0.03));
  }
  if ((c.activeBuffs.increasing_activity || 0) > nowEm4) {
    const lv = Math.max(1, sk.increasing_activity || 5);
    st.matk += lv * 25;
    st.maxSp += lv * 150;
    st.spRegen = (st.spRegen || 1) + lv * 5;
  }
  if ((c.activeBuffs.summon_ardor || 0) > nowEm4) { st.matk += 80; st.crit += 5; }
  if ((c.activeBuffs.summon_diluvio || 0) > nowEm4) { st.matk += 80; st.spRegen = (st.spRegen || 1) + 15; }
  if ((c.activeBuffs.summon_procella || 0) > nowEm4) { st.matk += 65; st.flee += 25; }
  if ((c.activeBuffs.summon_terremotus || 0) > nowEm4) { st.def += 40; st.mdef = (st.mdef || 0) + 40; st.maxHp += 2500; }
  if ((c.activeBuffs.summon_serpens || 0) > nowEm4) { st.matk += 85; st.hit += 15; }
}

if (sk.hawk_mastery) { st.atk += sk.hawk_mastery * 35; st.crit += sk.hawk_mastery * 4; st.hit += sk.hawk_mastery * 10; }
if (sk.calamity_gale && c.activeBuffs && (c.activeBuffs.calamity_gale || 0) > Date.now()) {
  st.atk += sk.calamity_gale * 40;
  st.crit += sk.calamity_gale * 5;
}
if (sk.wild_walk && c.activeBuffs && (c.activeBuffs.wild_walk || 0) > Date.now()) {
  st.flee += sk.wild_walk * 12;
  st.crit += sk.wild_walk * 3;
}
if (sk.stage_manners) { st.atk += sk.stage_manners * 28; st.matk += sk.stage_manners * 28; st.maxSp += sk.stage_manners * 150; }
if (sk.medley_song) { st.atk += sk.medley_song * 24; st.matk += sk.medley_song * 24; st.maxSp += sk.medley_song * 150; }
if (c.activeBuffs) {
  const nowTr4 = Date.now();
  if ((c.activeBuffs.mystic_symphony || 0) > nowTr4) { const lv = Math.max(1, sk.mystic_symphony || 5); st.atk += lv * 35; st.matk += lv * 35; st.hit += lv * 10; }
  if ((c.activeBuffs.kvasir_sonata || 0) > nowTr4) { const lv = Math.max(1, sk.kvasir_sonata || 5); st.atk += lv * 25; st.matk += lv * 25; st.maxHp += lv * 800; }
  if ((c.activeBuffs.retrospection || 0) > nowTr4) { const lv = Math.max(1, sk.retrospection || 5); st.matk += lv * 25; st.maxSp += lv * 150; }
  if ((c.activeBuffs.loki_sonata || 0) > nowTr4) { const lv = Math.max(1, sk.loki_sonata || 5); st.atk += lv * 32; st.hit += lv * 10; }
  if ((c.activeBuffs.requiem_of_undead || 0) > nowTr4) { const lv = Math.max(1, sk.requiem_of_undead || 5); st.mdef = (st.mdef || 0) + lv * 22; st.spRegen = (st.spRegen || 1) + lv * 5; }
    if ((c.activeBuffs.march_of_prontera || 0) > nowTr4) { const lv = Math.max(1, sk.march_of_prontera || 5); st.atk += lv * 30; st.crit += lv * 4; }
  if ((c.activeBuffs.serenade_of_jawaii || 0) > nowTr4) { const lv = Math.max(1, sk.serenade_of_jawaii || 5); st.matk += lv * 30; st.maxSp += lv * 250; }
  if ((c.activeBuffs.nippleheim_rhapsody || 0) > nowTr4) { const lv = Math.max(1, sk.nippleheim_rhapsody || 5); st.def += lv * 20; st.mdef = (st.mdef || 0) + lv * 20; st.maxHp += lv * 1000; }
  if ((c.activeBuffs.evening_serenade || 0) > nowTr4) { const lv = Math.max(1, sk.evening_serenade || 5); st.matk += lv * 30; st.maxSp += lv * 250; }
  if ((c.activeBuffs.enchanting_dance || 0) > nowTr4) { const lv = Math.max(1, sk.enchanting_dance || 5); st.def += lv * 20; st.mdef = (st.mdef || 0) + lv * 20; st.maxHp += lv * 1000; }
  if ((c.activeBuffs.gaia_rhapsody || 0) > nowTr4) { const lv = Math.max(1, sk.gaia_rhapsody || 5); st.atk += lv * 30; st.crit += lv * 4; }
  if ((c.activeBuffs.serenade_of_rest || 0) > nowTr4) { const lv = Math.max(1, sk.serenade_of_rest || 5); st.def += lv * 22; st.hpRegen = (st.hpRegen || 1) + lv * 20; }
}
if (sk.shadow_sense) { st.atk += sk.shadow_sense * 35; st.crit += sk.shadow_sense * 4; st.flee += sk.shadow_sense * 8; }
if (sk.shadow_exceed && c.activeBuffs && (c.activeBuffs.shadow_exceed || 0) > Date.now()) {
  st.atk += sk.shadow_exceed * 25;
  st.crit += sk.shadow_exceed * 3;
  st.flee += sk.shadow_exceed * 8;
}
const isDaggerOrBowAc = rHandItem && (isBowEqRg || /短劍|匕首|主gauche|笨拙|大馬士革/.test(rHandItem.name || ""));
if (sk.dagger_bow_mastery && isDaggerOrBowAc) { st.atk += sk.dagger_bow_mastery * 32; st.matk += sk.dagger_bow_mastery * 32; st.hit += sk.dagger_bow_mastery * 8; }
if (sk.magic_sword_mastery && isDualBladeEq) { st.atk += sk.magic_sword_mastery * 32; st.matk += sk.magic_sword_mastery * 32; }
if (sk.abyss_slayer && c.activeBuffs && (c.activeBuffs.abyss_slayer || 0) > Date.now()) {
  st.atk += sk.abyss_slayer * 36;
  st.matk += sk.abyss_slayer * 36;
  st.crit += sk.abyss_slayer * 4;
}
if (sk.fidus_animus) { st.matk += sk.fidus_animus * 32; st.maxSp += sk.fidus_animus * 200; }
if (sk.mace_book_mastery && isMaceOrBookPr) { st.atk += sk.mace_book_mastery * 35; st.matk += sk.mace_book_mastery * 35; st.hit += sk.mace_book_mastery * 6; }
if (c.activeBuffs) {
  const nowCd4St = Date.now();
  if ((c.activeBuffs.competentia || 0) > nowCd4St) { const lv = Math.max(1, sk.competentia || 5); st.atk += lv * 40; st.matk += lv * 40; st.maxHp += lv * 1200; }
  if ((c.activeBuffs.religio || 0) > nowCd4St) { const lv = Math.max(1, sk.religio || 5); st.matk += lv * 30; st.mdef = (st.mdef || 0) + lv * 20; st.maxHp += lv * 800; }
  if ((c.activeBuffs.benedictum || 0) > nowCd4St) { const lv = Math.max(1, sk.benedictum || 5); st.atk += lv * 32; st.crit += lv * 3; st.hit += lv * 10; }
  if ((c.activeBuffs.argutus_vita || 0) > nowCd4St) { const lv = Math.max(1, sk.argutus_vita || 5); st.matk += lv * 32; st.mdef = (st.mdef || 0) + lv * 15; }
  if ((c.activeBuffs.argutus_telum || 0) > nowCd4St) { const lv = Math.max(1, sk.argutus_telum || 5); st.atk += lv * 32; st.def += lv * 15; }
  if ((c.activeBuffs.presens_acies || 0) > nowCd4St) { const lv = Math.max(1, sk.presens_acies || 5); st.crit += lv * 4; st.hit += lv * 8; }
}
if (sk.will_of_faith) { st.atk += sk.will_of_faith * 35; st.maxHp += sk.will_of_faith * 600; }
if (c.activeBuffs) {
  const nowIq4St = Date.now();
  if ((c.activeBuffs.firm_faith || 0) > nowIq4St) { const lv = Math.max(1, sk.firm_faith || 5); st.atk = Math.floor((st.atk + lv * 45) * (1 + lv * 0.03)); }
  if ((c.activeBuffs.powerful_faith || 0) > nowIq4St) { const lv = Math.max(1, sk.powerful_faith || 5); st.def += lv * 25; st.mdef = (st.mdef || 0) + lv * 25; st.maxHp += lv * 1500; }
  if ((c.activeBuffs.sincere_faith || 0) > nowIq4St) { const lv = Math.max(1, sk.sincere_faith || 5); st.hit += lv * 12; st.crit += lv * 3; }
  if ((c.activeBuffs.first_faith_power || 0) > nowIq4St) { const lv = Math.max(1, sk.first_faith_power || 5); st.atk += lv * 32; st.maxHp += lv * 600; }
  if ((c.activeBuffs.second_faith_power || 0) > nowIq4St) { const lv = Math.max(1, sk.second_faith_power || 5); st.atk += lv * 38; st.maxHp += lv * 800; st.crit += lv * 3; }
  if ((c.activeBuffs.third_faith_power || 0) > nowIq4St) { const lv = Math.max(1, sk.third_faith_power || 5); st.atk += lv * 48; st.maxHp += lv * 1000; st.crit += lv * 4; }
}
if (sk.two_hand_axe_def) { st.atk += sk.two_hand_axe_def * 40; st.def += sk.two_hand_axe_def * 15; st.maxHp += sk.two_hand_axe_def * 800; }
if (sk.craft_device_m4) { st.atk += sk.craft_device_m4 * 25; st.def += sk.craft_device_m4 * 15; }
if (sk.abr_mastery) { st.atk += sk.abr_mastery * 25; st.matk += sk.abr_mastery * 25; }
if (sk.energy_manipulation && c.activeBuffs && (c.activeBuffs.energy_manipulation || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.energy_manipulation * 0.08));
  st.crit += sk.energy_manipulation * 5;
}
if (sk.activate_attack_dev && c.activeBuffs && (c.activeBuffs.activate_attack_dev || 0) > Date.now()) {
  st.atk += sk.activate_attack_dev * 45;
  st.hit += sk.activate_attack_dev * 12;
}
if (sk.activate_defense_dev && c.activeBuffs && (c.activeBuffs.activate_defense_dev || 0) > Date.now()) {
  st.def += sk.activate_defense_dev * 25;
  st.mdef = (st.mdef || 0) + sk.activate_defense_dev * 25;
  st.maxHp += sk.activate_defense_dev * 1200;
}
if (sk.abr_battle_warrior && c.activeBuffs && (c.activeBuffs.abr_battle_warrior || 0) > Date.now()) { st.atk += sk.abr_battle_warrior * 38; st.hit += sk.abr_battle_warrior * 10; }
if (sk.abr_dual_cannon && c.activeBuffs && (c.activeBuffs.abr_dual_cannon || 0) > Date.now()) { st.atk += sk.abr_dual_cannon * 45; st.crit += sk.abr_dual_cannon * 4; }
if (c.activeBuffs && (c.activeBuffs.abr_mother_net || 0) > Date.now()) { const lv = Math.max(1, sk.abr_mother_net || 4); st.def += lv * 22; st.mdef = (st.mdef || 0) + lv * 22; st.maxHp += lv * 1000; }
if (sk.abr_infinity && c.activeBuffs && (c.activeBuffs.abr_infinity || 0) > Date.now()) { st.atk += sk.abr_infinity * 55; st.crit += sk.abr_infinity * 5; }
if (sk.bionic_mastery) { st.atk += sk.bionic_mastery * 32; st.matk += sk.bionic_mastery * 32; }
if (sk.bionic_pharmacy) { st.matk += sk.bionic_pharmacy * 25; st.maxSp += sk.bionic_pharmacy * 200; }
if (sk.homun_remodel_4) { st.atk += sk.homun_remodel_4 * 25; st.matk += sk.homun_remodel_4 * 25; }
if (sk.research_report && c.activeBuffs && (c.activeBuffs.research_report || 0) > Date.now()) {
  st.atk = Math.floor(st.atk * (1 + sk.research_report * 0.05));
  st.matk = Math.floor(st.matk * (1 + sk.research_report * 0.05));
}
if (c.activeBuffs && (c.activeBuffs.total_chem_protect || 0) > Date.now()) {
  const lv = Math.max(1, sk.total_chem_protect || 5);
  st.atk += lv * 22;
  st.matk += lv * 22;
  st.def += lv * 12;
}
if (sk.shadow_chem_protect && c.activeBuffs && (c.activeBuffs.shadow_chem_protect || 0) > Date.now()) {
  st.atk += sk.shadow_chem_protect * 35;
  st.flee += sk.shadow_chem_protect * 10;
  st.mdef = (st.mdef || 0) + sk.shadow_chem_protect * 15;
}
if (sk.wooden_warrior && c.activeBuffs && (c.activeBuffs.wooden_warrior || 0) > Date.now()) {
  st.def += sk.wooden_warrior * 20;
  st.mdef = (st.mdef || 0) + sk.wooden_warrior * 15;
  st.maxHp += sk.wooden_warrior * 1000;
}
if (sk.wooden_fairy && c.activeBuffs && (c.activeBuffs.wooden_fairy || 0) > Date.now()) {
  st.matk += sk.wooden_fairy * 32;
  st.maxSp += sk.wooden_fairy * 200;
}
if (sk.creeper && c.activeBuffs && (c.activeBuffs.creeper || 0) > Date.now()) {
  st.atk += sk.creeper * 34;
  st.hit += sk.creeper * 10;
}
if (sk.hell_tree_summon && c.activeBuffs && (c.activeBuffs.hell_tree_summon || 0) > Date.now()) {
  st.atk += sk.hell_tree_summon * 38;
  st.matk += sk.hell_tree_summon * 38;
  st.crit += sk.hell_tree_summon * 3;
}
// === 跆拳少年 ➔ 拳聖 ➔ 拳皇 ➔ 天帝 面板加成 ===
const isBareHandTk = !c.equip || !c.equip.r_hand;
const isBookTk = rHandItem && /書|聖典|日記|法典/.test(rHandItem.name || "");
if (sk.tk_run && isBareHandTk) {
  st.atk += sk.tk_run * 10;
  if (c.activeBuffs && ((c.activeBuffs.tk_run || 0) > Date.now() || (c.activeBuffs.tk_spurt || 0) > Date.now())) {
    st.atk += 20;
  }
}
if (sk.tk_katar_shout) {
  if (isBareHandTk) st.atk = Math.floor(st.atk * (1 + sk.tk_katar_shout * 0.10));
  else if (isBookTk) st.atk = Math.floor(st.atk * (1 + sk.tk_katar_shout * 0.05));
}
if (sk.tk_warm_wind) { st.atk += sk.tk_warm_wind * 5; st.hit += sk.tk_warm_wind * 3; }
if (sk.tk_high_jump) st.flee += sk.tk_high_jump * 4;
if (sk.sg_feeling) { st.atk += sk.sg_feeling * 8; st.hit += sk.sg_feeling * 5; }
if (sk.sg_hatred) st.atk += sk.sg_hatred * 8;
if (sk.sg_sun_bless) { st.def += sk.sg_sun_bless * 4; st.mdef = (st.mdef || 0) + sk.sg_sun_bless * 2; }
if (sk.sg_moon_bless) { st.hit += sk.sg_moon_bless * 3; st.flee += sk.sg_moon_bless * 3; }
if (sk.sg_star_bless) { st.atk += sk.sg_star_bless * 6; st.crit += sk.sg_star_bless * 2; }
if (sk.sg_friend) { st.atk += sk.sg_friend * 6; st.crit += sk.sg_friend * 2; }
if (sk.sg_knowledge) { st.maxHp += sk.sg_knowledge * 150; st.maxSp += sk.sg_knowledge * 30; }
if (sk.se_record) st.maxSp += sk.se_record * 60;
if (sk.se_purify) st.hit += 10;
if (sk.sky_war_book_mastery && isBookTk) { st.atk += sk.sky_war_book_mastery * 10; st.hit += sk.sky_war_book_mastery * 3; }
if (c.activeBuffs) {
  const nowTk = Date.now();
  if ((c.activeBuffs.sg_sun_warmth || 0) > nowTk) { const lv = Math.max(1, sk.sg_sun_warmth || 3); st.atk += lv * 12; st.def += lv * 5; }
  if ((c.activeBuffs.sg_moon_warmth || 0) > nowTk) { const lv = Math.max(1, sk.sg_moon_warmth || 3); st.atk += lv * 12; st.flee += lv * 6; }
  if ((c.activeBuffs.sg_star_warmth || 0) > nowTk) { const lv = Math.max(1, sk.sg_star_warmth || 3); st.atk += lv * 12; st.crit += lv * 3; }
  if ((c.activeBuffs.sg_sun_comfort || 0) > nowTk) { const lv = Math.max(1, sk.sg_sun_comfort || 4); st.def += lv * 6; st.maxHp += lv * 300; }
  if ((c.activeBuffs.sg_moon_comfort || 0) > nowTk) { const lv = Math.max(1, sk.sg_moon_comfort || 4); st.flee += lv * 6; st.hit += lv * 4; }
  if ((c.activeBuffs.sg_star_comfort || 0) > nowTk) { const lv = Math.max(1, sk.sg_star_comfort || 4); st.crit += lv * 2; }
  if ((c.activeBuffs.se_universe_stance || 0) > nowTk) {
    const uLv = Math.max(1, sk.se_universe_stance || 3);
    const uBonus = uLv + 2;
    st.atk += uBonus * 4; st.matk += uBonus * 4; st.def += uBonus; st.mdef = (st.mdef || 0) + uBonus; st.hit += uBonus * 2; st.flee += uBonus * 2;
  } else {
    if ((c.activeBuffs.se_sun_stance || 0) > nowTk) { const lv = Math.max(1, sk.se_sun_stance || 3); st.atk = Math.floor(st.atk * (1 + (lv + 2) * 0.01)); }
    if ((c.activeBuffs.se_moon_stance || 0) > nowTk) { const lv = Math.max(1, sk.se_moon_stance || 3); st.maxHp = Math.floor(st.maxHp * (1 + (lv + 2) * 0.01)); }
  }
  if ((c.activeBuffs.se_book_dimension || 0) > nowTk) { const lv = Math.max(1, sk.se_book_dimension || 5); st.atk += lv * 18; st.maxHp += lv * 600; }
  if ((c.activeBuffs.sky_heaven_earth_god || 0) > nowTk) { const lv = Math.max(1, sk.sky_heaven_earth_god || 10); st.atk += lv * 25; st.maxHp += lv * 500; }
}
// === 悟靈士 ➔ 獵靈士 ➔ 契靈士 面板與光環加成（克制平衡版） ===
if (sk.sl_kaina) { st.maxSp += sk.sl_kaina * 40; st._spCostReducePct = Math.min(0.50, (st._spCostReducePct || 0) + sk.sl_kaina * 0.04); }
if (sk.sr_soul_energy_study && (c._soulEnergy || 0) > 0) {
  st.matk = Math.floor(st.matk * (1 + Math.min(20, c._soulEnergy) * (sk.sr_soul_energy_study * 0.003)));
}
if (sk.sa_soul_mastery) { st.matk = Math.floor(st.matk * (1 + sk.sa_soul_mastery * 0.018)); }
if (c.activeBuffs) {
  const nowSl = Date.now();
  if ((c.activeBuffs.sl_kaupe || 0) > nowSl) { const lv = Math.max(1, sk.sl_kaupe || 3); st.luckyDodge = (st.luckyDodge || 1) + lv * 2; }
  if ((c.activeBuffs.sl_kaite || 0) > nowSl) { const lv = Math.max(1, sk.sl_kaite || 7); st.mdef = (st.mdef || 0) + Math.min(24, 3 + lv * 3); }
  if ((c.activeBuffs.sr_shadow_soul || 0) > nowSl) { const lv = Math.max(1, sk.sr_shadow_soul || 5); st.crit += 4 + lv * 2; }
  if ((c.activeBuffs.sr_fairy_soul || 0) > nowSl) { const lv = Math.max(1, sk.sr_fairy_soul || 5); st.matk = Math.floor((st.matk + 10 + lv * 14) * (1 + 0.02 + lv * 0.02)); }
  if ((c.activeBuffs.sr_golem_soul || 0) > nowSl) { const lv = Math.max(1, sk.sr_golem_soul || 5); st.def += lv * 40; st.mdef = (st.mdef || 0) + 10 + lv * 7; st.maxHp = Math.floor(st.maxHp * (1 + 0.03 + lv * 0.024)); }
  if ((c.activeBuffs.sr_falcon_soul || 0) > nowSl) { const lv = Math.max(1, sk.sr_falcon_soul || 5); st.atk = Math.floor((st.atk + 10 + lv * 14) * (1 + 0.02 + lv * 0.02)); st.hit += 6 + lv * 5; }
  if ((c.activeBuffs.sa_talisman_warrior || 0) > nowSl) { const lv = Math.max(1, sk.sa_talisman_warrior || 5); st.atk = Math.floor(st.atk * (1 + 0.02 + lv * 0.02)); }
  if ((c.activeBuffs.sa_talisman_magician || 0) > nowSl) { const lv = Math.max(1, sk.sa_talisman_magician || 5); st.matk = Math.floor(st.matk * (1 + 0.02 + lv * 0.02)); }
  if ((c.activeBuffs.sa_five_elem_array || 0) > nowSl) { const lv = Math.max(1, sk.sa_five_elem_array || 5); st.matk = Math.floor(st.matk * (1 + 0.09 + lv * 0.032)); }
}


const hasSpearEq = c.equip && c.equip.r_hand && /矛|槍|戟/.test(((typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId; })) || {}).name || "");


const spd = ((sk.twohand_quicken && c.activeBuffs && (c.activeBuffs.twohand_quicken || 0) > Date.now() && c.equip && c.equip.r_hand && (typeof EQ_DB !== "undefined" && EQ_DB.find(function (e) { return e.id === c.equip.r_hand.dbId && e.hand === "2h"; }))) ? sk.twohand_quicken * 0.02 : 0) +
((sk.onehand_quicken && has1hSwordEq && c.activeBuffs && (c.activeBuffs.onehand_quicken || 0) > Date.now()) ? 0.12 : 0) +
((sk.spear_quicken && hasSpearEq && c.activeBuffs && (c.activeBuffs.spear_quicken || 0) > Date.now()) ? sk.spear_quicken * 0.02 : 0) +
((sk.berserk && c.activeBuffs && (c.activeBuffs.berserk || 0) > Date.now()) ? 0.09 : 0) +
((c.activeBuffs && (c.activeBuffs.wind_walk || 0) > Date.now()) ? Math.max(1, sk.wind_walk || 5) * 0.005 : 0) + ((c.activeBuffs && (c.activeBuffs.sincere_faith || 0) > Date.now()) ? Math.max(1, sk.sincere_faith || 5) * 0.02 : 0) +
((sk.fear_breeze && c.activeBuffs && (c.activeBuffs.fear_breeze || 0) > Date.now()) ? sk.fear_breeze * 0.02 : 0) + ((sk.calamity_gale && c.activeBuffs && (c.activeBuffs.calamity_gale || 0) > Date.now()) ? sk.calamity_gale * 0.015 : 0) + ((sk.wild_walk && c.activeBuffs && (c.activeBuffs.wild_walk || 0) > Date.now()) ? sk.wild_walk * 0.015 : 0) + (sk.swing_dance || 0) * 0.025 +
((c.activeBuffs && (c.activeBuffs.swing_dance || 0) > Date.now()) ? (
  (((c._buffMeta && c._buffMeta.swing_dance && c._buffMeta.swing_dance.lv) || Math.max(1, sk.swing_dance || 5)) * 0.02) +
  (Math.floor((((c._buffMeta && c._buffMeta.swing_dance && c._buffMeta.swing_dance.stats && c._buffMeta.swing_dance.stats.AGI) || (c.stats && c.stats.AGI) || 1) / 8) * (((c._buffMeta && c._buffMeta.swing_dance && c._buffMeta.swing_dance.jobLv) || c.jobLv || 50) / 50)) * 0.004)
) : 0) + (sk.longing_for_freedom || 0) * 0.015 +
((c.activeBuffs && (c.activeBuffs.dance_with_warg || 0) > Date.now()) ? (((c._buffMeta && c._buffMeta.dance_with_warg && c._buffMeta.dance_with_warg.lv) || Math.max(1, sk.dance_with_warg || 5)) * 0.015) : 0) +
Math.max(((c.activeBuffs && (c.activeBuffs.inc_agi || 0) > Date.now()) ? Math.max(1, sk.inc_agi || 10) * 0.015 : 0), ((c.activeBuffs && (c.activeBuffs.canto_candidus || 0) > Date.now()) ? Math.max(1, sk.canto_candidus || 3) * 0.02 : 0)) + ((c.activeBuffs && (c.activeBuffs.suffragium || 0) > Date.now()) ? Math.max(1, sk.suffragium || 3) * 0.015 : 0) + ((c.activeBuffs && (c.activeBuffs.sacrament || 0) > Date.now()) ? Math.max(1, sk.sacrament || 5) * 0.02 : 0) +
((c.activeBuffs && (c.activeBuffs.adrenaline_rush || 0) > Date.now()) ? Math.max(1, sk.adrenaline_rush || 5) * 0.025 : 0) + ((c.activeBuffs && (c.activeBuffs.full_adrenaline || 0) > Date.now()) ? 0.06 : 0) + (sk.study || 0) * 0.01 +
((sk.cart_boost && c.activeBuffs && (c.activeBuffs.cart_boost || 0) > Date.now()) ? 0.06 : 0) + ((sk.mado_accel && c.activeBuffs && (c.activeBuffs.mado_accel || 0) > Date.now()) ? sk.mado_accel * 0.02 : 0) + (sk.auto_shadow_spell || 0) * 0.015 + (sk.illusion_shadow || 0) * 0.02 + (sk.radius || 0) * 0.015 +
(sk.cart_remodeling || 0) * 0.015 + ((sk.cart_boost_genetic && c.activeBuffs && (c.activeBuffs.cart_boost_genetic || 0) > Date.now()) ? sk.cart_boost_genetic * 0.015 : 0) + ((sk.hallucination_drug && c.activeBuffs && (c.activeBuffs.hallucination_drug || 0) > Date.now()) ? 0.04 : 0) + (sk.mado_hover_slide || 0) * 0.015 + ((sk.berserk_pitcher && c.activeBuffs && (c.activeBuffs.berserk_pitcher || 0) > Date.now()) ? 0.04 : 0) + (sk.free_cast || 0) * 0.015 + ((c.activeBuffs && (c.activeBuffs.memorize || 0) > Date.now()) ? 0.08 : 0) +
((c.activeBuffs && (c.activeBuffs.summon_ventus || 0) > Date.now()) ? 0.03 : 0) + ((c.activeBuffs && (c.activeBuffs.summon_procella || 0) > Date.now()) ? 0.04 : 0) + (sk.plagiarism || 0) * 0.01 + (sk.sg_demon || 0) * 0.008 + ((c.activeBuffs && (c.activeBuffs.sg_star_comfort || 0) > Date.now()) ? Math.max(1, sk.sg_star_comfort || 4) * 0.015 : 0) + ((c.activeBuffs && (c.activeBuffs.se_star_stance || 0) > Date.now()) ? (Math.max(1, sk.se_star_stance || 3) + 2) * 0.01 : 0) +

((c.activeBuffs && (c.activeBuffs.bloody_lust || 0) > Date.now()) ? 0.03 : 0) +

((c.activeBuffs && (c.activeBuffs.poems_bragi || 0) > Date.now()) ? (
  (((c._buffMeta && c._buffMeta.poems_bragi && c._buffMeta.poems_bragi.lv) || Math.max(1, sk.poems_bragi || 8)) * 0.015) +
  (Math.floor((((c._buffMeta && c._buffMeta.poems_bragi && c._buffMeta.poems_bragi.stats && c._buffMeta.poems_bragi.stats.INT) || (c.stats && c.stats.INT) || 1) / 5)) * 0.0025)
) : 0) +
((c.activeBuffs && (c.activeBuffs.assassin_cross || 0) > Date.now() && !["bard", "clown", "minstrel", "troubadour"].includes(c.job)) ? (
  (((c._buffMeta && c._buffMeta.assassin_cross && c._buffMeta.assassin_cross.lv) || Math.max(1, sk.assassin_cross || 8)) * 0.02) +
  (Math.floor((((c._buffMeta && c._buffMeta.assassin_cross && c._buffMeta.assassin_cross.stats && c._buffMeta.assassin_cross.stats.AGI) || (c.stats && c.stats.AGI) || 1) / 10)) * 0.004)
) : 0) -

((c.activeBuffs && (c.activeBuffs.gloomy_day || 0) > Date.now()) ? 0.04 : 0) -
((c.activeBuffs && (c.activeBuffs.mental_strength || 0) > Date.now()) ? 0.06 : 0);

if (spd > 0) st.aspd = Math.max(0.20, parseFloat(st.aspd) - spd).toFixed(2);
// 正版 RO 被圍毆扣迴避 (Flee) 公式：第 3 隻怪物起每多 1 隻扣除 10% Flee（最低保留 10%）
if (c && typeof state !== "undefined" && Array.isArray(state.chars) && typeof mobs !== "undefined" && Array.isArray(mobs)) {
  const cIdx = state.chars.indexOf(c);
  const curMob = cIdx >= 0 ? mobs[cIdx] : null;
  if (curMob && curMob.curHp > 0 && Array.isArray(curMob._packMobs)) {
    const surroundCnt = 1 + curMob._packMobs.filter(function (pm) { return pm.curHp > 0; }).length;
    if (surroundCnt >= 3) {
      const fleeKeepRatio = Math.max(0.10, 1.0 - (surroundCnt - 2) * 0.10);
      st.flee = Math.max(1, Math.floor(st.flee * fleeKeepRatio));
    }
  }
}
if (typeof window.evalCharSetBonuses === "function" && c) {
const sb = window.evalCharSetBonuses(c);
st.atk += sb.atk;
st.matk += sb.matk;
st.def += sb.def;
st.mdef = (st.mdef || 0) + sb.mdef;
st.maxHp += sb.maxHp;
st.maxSp += sb.maxSp;
st.hit += sb.hit;
st.flee += sb.flee;
st.crit += sb.crit;
if (sb.aspd > 0) st.aspd = Math.max(0.20, parseFloat(st.aspd) - sb.aspd).toFixed(2);
st.healMult = (st.healMult || 1) + sb.healPct;
st._setPhysPct = sb.physPct;
st._setMagicPct = sb.magicPct;
st._setAllDmgPct = sb.allDmgPct;
st._setBossDmgPct = sb.bossDmgPct || 0;
if (sb.hpPct > 0) st.maxHp = Math.floor(st.maxHp * (1 + sb.hpPct));
if (sb.mageMatkPct > 0) st.matk = Math.floor(st.matk * (1 + sb.mageMatkPct));
if (sb.potPct > 0) st.potHealPct = (st.potHealPct || 0) + sb.potPct;
if (sb.ignoreSize) st._ignoreSizePenalty = true;
if (sb.killRedPot) st._setKillRedPot = true;
if (sb.holyArmor) st._holyArmorGuard = true;
if (sb.archerAnimal) st._archerAnimalInstakill = true;
if (sb.bardAutoTarot) st._bardAutoTarot = true;
if (sb.sealAutoIntimidate) st._sealAutoIntimidate = true;
if (sb.attackSpGain) st._setAttackSpGain = sb.attackSpGain;
if (sb.rogueAutoStripArmor) st._rogueAutoStripArmor = true;
if (sb.merchantPurpleBox) st._merchantPurpleBox = true;
if (sb.alchemistSetBonus) st._alchemistSetBonus = true;
if (sb.acolyteSetBonus) st._acolyteSetBonus = true;
if (sb.monkSetBonus) st._monkSetBonus = true;
if (sb.autoAngelusAttack) st._monkAutoAngelus = true;
if (sb.spReducePct > 0) st._spCostReducePct = Math.min(0.50, (st._spCostReducePct || 0) + sb.spReducePct);
st._setZenyPct = sb.zenyPct;
st._setDropPct = sb.dropPct;
st._activeSets = sb.activeList;
}



if (typeof state !== "undefined" && (state.homunElixirUntil || 0) > Date.now()) {
st.atk += 45;
st.matk += 45;
st.maxHp += 1800;
}
if (c && c.isRebirth) {
st.maxHp = Math.floor(st.maxHp * 1.25);
st.maxSp = Math.floor(st.maxSp * 1.25);
}
return st;

};
getStats._fullPatched = true;
}
const RO_SET_DEFS = [
  { id: "set_swd", name: "⚔️ 劍士系五龜正版套裝", kind: "card", members: ["風靈龜卡片", "果樹龜卡片", "岩石龜卡片", "水靈龜卡片", "火焰龜卡片"], bonus: { str: 10, atk: 75, def: 15, maxHp: 2500, hpPct: 0.20, physPct: 0.20, ignoreSize: true, killRedPot: true, swordOnlyPotPct: 0.50 }, desc: "STR+10, ATK+75, DEF+15, MaxHP+2500與+20%, 物理技能+20%, 無視體型懲罰, 擊殺機率掉紅水｜【劍士系專屬】喝水恢復+50%" },
  { id: "set_cru", name: "🛡️ 十字軍系四龜正版套裝", kind: "card", members: ["果樹龜卡片", "阿克坦卡片", "水靈龜卡片", "火焰龜卡片"], bonus: { str: 5, int: 5, def: 25, mdef: 25, maxHp: 3000, physPct: 0.20, magicPct: 0.15, aspd: 0.06, cruOnlyHolyArmor: true }, desc: "STR+5, INT+5, 雙防+25, MaxHP+3000, 盾擊/捨命/聖十字審判+25%, 詠唱間隔-0.06s｜【十字軍系專屬】常駐聖屬性守護(暗/不死/惡魔減傷+15%)" },
  { id: "set_mag", name: "🔮 魔法師系六卡正版套裝", kind: "card", members: ["鳥人哈比卡片", "妖仙女卡片", "銀月魔女卡片", "苗娃佩瑞絲卡片", "米雅畢卡片", "血蝴蝶卡片"], bonus: { matk: 95, def: 15, mdef: 15, maxHp: 1500, magicPct: 0.20, mageOnlyMatkPct: 0.06, mageOnlyAspd: 0.08 }, desc: "MATK+95, 雙防+15, MaxHP+1500, 火箭/冰箭/雷擊與全魔法傷害+20%｜【法師系專屬】MATK+6%, 詠唱間隔-0.08s" },
  { id: "set_arc", name: "🏹 弓箭手系五卡正版套裝", kind: "card", members: ["玩具士兵卡片", "虎蜥人卡片", "刺尾蜻蜓卡片", "鱷魚人卡片", "人魚士兵卡片"], bonus: { agi: 5, dex: 3, atk: 65, hit: 35, crit: 12, aspd: 0.08, physPct: 0.20, archerOnlyAnimalBonus: true }, desc: "AGI+5, DEX+3, ATK+65, Hit+35, Crit+12%, 遠距離物理傷害+20%, 必中誘導攻擊+20%｜【弓箭手系專屬】擊殺動物系經驗+5%, 攻擊機率使動物系瀕死" },
  { id: "set_brd", name: "🎵 詩人／舞孃系五卡正版套裝", kind: "card", members: ["玩具士兵卡片", "虎蜥人卡片", "刺尾蜻蜓卡片", "鱷魚人卡片", "綠貝勒斯卡片"], bonus: { dex: 5, atk: 65, matk: 65, maxHp: 1500, physPct: 0.20, magicPct: 0.15, bardOnlyAutoTarot: true }, desc: "DEX+5, ATK/MATK+65, MaxHP+1500, 《奧義箭亂舞》傷害+15%, 《樂器攻擊》《纏箭投擲》傷害+20%｜【詩舞系專屬】受物理攻擊機率自動施展《命運的塔羅牌 Lv.2》" },
  { id: "set_aco", name: "✝️ 服事系五卡正版套裝", kind: "card", members: ["飛行魔書卡片", "海豹寶寶卡片", "甜餅人卡片", "邪惡向日葵卡片", "猴桃木卡片"], bonus: { vit: 10, matk: 55, hp: 1000, healPct: 0.25, aspd: 0.06, spReducePct: 0.10, acolyteOnlyBonus: true }, desc: "VIT+10, MATK+55, 治療量+25%, 變動詠唱-10%, 技能SP消耗-10%｜【服事系專屬】惡魔/不死系減傷30%＆擊殺經驗+5%" },
  { id: "set_mnk", name: "👊 武道家系四卡正版套裝", kind: "card", members: ["飛行魔書卡片", "海豹寶寶卡片", "甜餅人卡片", "廢鐵暖爐卡片"], bonus: { str: 3, int: 1, atk: 65, sp: 80, crit: 12, physPct: 0.15, autoAngelusAttack: true, monkOnlyBonus: true }, desc: "STR+3, INT+1, ATK+65, MaxSP+80, 《阿修羅霸凰拳》與物理技能+15%, 普攻機率施展《天使之光 Lv.5》｜【武道家專屬】SP消耗-10%＆詠唱防斷詠" },
  { id: "set_thf", name: "🗡️ 盜賊系五卡正版套裝", kind: "card", members: ["紙妖卡片", "邪骸浪人卡片", "狂暴野貓卡片", "火忍西怒畢卡片", "舞獅卡片"], bonus: { str: 5, agi: 5, atk: 60, flee: 35, crit: 18, aspd: 0.08, physPct: 0.15, attackSpGain: 1, sealAutoIntimidate: true, thiefOnlySpReduce: 0.20 }, desc: "STR+5, AGI+5, ATK+60, Flee+35, Crit+18%, 攻速-0.08s, 物理技能+15%, 普攻回魔+1 SP, 封印自動脅持｜【盜賊系專屬】技能SP消耗-20%" },
  { id: "set_rog", name: "🎭 流氓系五卡正版套裝", kind: "card", members: ["瓢蟲卡片", "邪骸浪人卡片", "狂暴野貓卡片", "火忍西怒畢卡片", "闇●盜賊卡片"], bonus: { str: 6, agi: 4, atk: 70, flee: 30, hit: 25, aspd: 0.08, physPct: 0.15, sealAutoIntimidate: true, rogueAutoStripArmor: true, rogueOnlySpReduce: 0.20 }, desc: "STR+6, AGI+4, ATK+70, Flee+30, Hit+25, 攻速-0.08s, 《背刺》與物理技能+15%, 普攻機率自動施展《卸除鎧甲 Lv.5》, 封印自動脅持｜【流氓系專屬】技能SP消耗-20%" },
  { id: "set_mer", name: "💰 商人系五卡正版套裝", kind: "card", members: ["拉鍊熊卡片", "小花豹卡片", "奈吉鳥卡片", "邪惡禮盒卡片", "兔斯拉卡片"], bonus: { luk: 10, atk: 75, hp: 1200, zenyPct: 0.15, physPct: 0.20, attackSpGain: 2, merchantOnlyPurpleBox: true }, desc: "LUK+10, ATK+75, MaxHP+1200, Zeny+15%, 《金錢攻擊》與物理技能+20%, 普攻回魔+2 SP (淨賺+1)｜【商人系專屬】擊殺機率掉神秘紫箱＆20%反射魔法" },
  { id: "set_alc", name: "⚗️ 鍊金術師系五卡正版套裝", kind: "card", members: ["拉鍊熊卡片", "小花豹卡片", "奈吉鳥卡片", "摩爾卡片", "摩卡卡片"], bonus: { str: 4, int: 4, atk: 70, hp: 1200, sp: 180, physPct: 0.20, attackSpGain: 1, alchemistOnlyBonus: true }, desc: "STR+4, INT+4, ATK+70, MaxHP/SP+7%, 《金錢攻擊》與物理技能+20%, 普攻回魔+1 SP｜【鍊金專屬】普攻機率自動施展《速度激發》＆擊殺掉護貝藥/植物梗" },
  { id: "set_nov", name: "🌱 初心者雙卡正版套裝", kind: "card", members: ["波利卡片", "瘋兔卡片"], bonus: { atk: 25, hp: 350, flee: 15, crit: 8 }, desc: "全素質+2, 早期開荒最愛雙卡組合" },
  { id: "set_valk", name: "👑 巴基力五件神裝套裝", kind: "eq", members: ["巴基力頭具", "巴基力鎧甲", "巴基力亞鋼盾", "巴基力斗篷", "巴基力長靴"], bonus: { atk: 120, matk: 120, def: 45, mdef: 45, maxHp: 8000, maxSp: 800, allDmgPct: 0.15 }, desc: "ATK/MATK+120, 雙防+45, MaxHP+8000, MaxSP+800, 全傷害+15%" },
  { id: "set_diab_link_robe", name: "😈 魔王外袍＆赤焰魔戒連動", kind: "eq", members: ["魔王的外袍", "赤焰小惡魔魔戒"], bonus: { matk: 15, physPct: 0.03, magicPct: 0.03 }, desc: "物理傷害+3%, MATK+3% (正版連動)" },
  { id: "set_diab_link_armor", name: "😈 魔王戰甲＆赤焰魔戒連動", kind: "eq", members: ["魔王戰甲", "赤焰小惡魔魔戒"], bonus: { matk: 15, physPct: 0.03, magicPct: 0.03 }, desc: "物理傷害+3%, MATK+3% (正版連動)" },
  { id: "set_diab_link_boots", name: "😈 魔王斗篷＆長靴連動", kind: "eq", members: ["魔王的斗篷", "魔王的長靴"], bonus: { hpPct: 0.06 }, desc: "MaxHP+6% (正版連動)" },
  { id: "set_diab_full_robe", name: "😈 魔王夢羅克外袍四件全套", kind: "eq", members: ["魔王的外袍", "魔王的斗篷", "魔王的長靴", "赤焰小惡魔魔戒"], bonus: { atk: 90, matk: 110, crit: 15, hit: 30, allDmgPct: 0.15 }, desc: "ATK+90, MATK+110, Crit+15%, Hit+30, 全傷害+15%" },
  { id: "set_diab_full_armor", name: "😈 魔王夢羅克戰甲四件全套", kind: "eq", members: ["魔王戰甲", "魔王的斗篷", "魔王的長靴", "赤焰小惡魔魔戒"], bonus: { atk: 110, matk: 90, crit: 15, hit: 30, allDmgPct: 0.15 }, desc: "ATK+110, MATK+90, Crit+15%, Hit+30, 全傷害+15%" },
  { id: "set_bio", name: "🧪 生體實驗室六人組全套卡", kind: "card", members: ["艾勒梅斯卡片", "迪文卡片", "凱特莉娜卡片", "瑪嘉雷特卡片", "哈沃得卡片", "賽依連MVP卡片"], bonus: { atk: 200, matk: 200, maxHp: 8000, allDmgPct: 0.30 }, desc: "ATK/MATK+200, MaxHP+8000, 全技能傷害+30%" },
  { id: "set_edda", name: "💀 戰死者榮耀雙寶套裝", kind: "eq", members: ["戰死者榮耀頭盔", "戰死者霸王戰靴"], bonus: { atk: 220, matk: 220, crit: 25, maxHp: 9000, allDmgPct: 0.25 }, desc: "ATK/MATK+220, Crit+25%, MaxHP+9000, 全技能傷害+25%" },
  { id: "set_odin", name: "🏛️ 古代奧丁四件神裝套裝", kind: "eq", members: ["奧丁神殿王冠", "古代奧丁神鎧", "古代奧丁斗篷", "古代奧丁戰靴"], bonus: { atk: 180, matk: 180, def: 30, mdef: 15, maxHp: 8000, allDmgPct: 0.15 }, desc: "基礎連動：ATK/MATK+180, DEF+30, MDEF+15, MaxHP+8000, 全傷+15%（依神鎧自選神性額外強化）" },
  { id: "set_thanatos", name: "⚔️ 達納托斯記憶正版套裝", kind: "mixed", eqMembers: ["達納托斯記憶徽章"], cardMembers: ["達納托斯的記憶卡片"], members: ["達納托斯記憶徽章", "達納托斯的記憶卡片"], bonus: { atk: 180, crit: 20, bossDmgPct: 0.25 }, desc: "【原版連動＋本版強化】ATK+180, Crit+20, 對BOSS級魔物物理傷害+25%" },
  { id: "set_demon_god_morocc", name: "👿 魔王夢羅克魔神之戒共鳴", kind: "mixed", eqMembers: ["魔王的戒指"], cardMembers: ["魔王夢羅克卡片"], members: ["魔王的戒指", "魔王夢羅克卡片"], bonus: { atk: 80, matk: 80, maxHp: 3000, allDmgPct: 0.15 }, desc: "【原版魔神連動】ATK/MATK+80, MaxHP+3000, 全傷害+15%" },
  { id: "set_demon_god_despair", name: "👿 絕望之神夢羅克魔戒共鳴", kind: "mixed", eqMembers: ["魔王的戒指"], cardMembers: ["絕望之神夢羅克卡片"], members: ["魔王的戒指", "絕望之神夢羅克卡片"], bonus: { atk: 110, matk: 110, maxHp: 4500, allDmgPct: 0.18 }, desc: "【原版魔神連動】ATK/MATK+110, MaxHP+4500, 全傷害+18%" },  { id: "set_demon_god_apostle", name: "👿 魔神使徒魔戒共鳴", kind: "mixed", eqMembers: ["魔王的戒指"], cardMembers: ["魔神使徒卡片"], members: ["魔王的戒指", "魔神使徒卡片"], bonus: { atk: 60, matk: 60, maxHp: 2500, allDmgPct: 0.12 }, desc: "【原版魔神連動】ATK/MATK+60, MaxHP+2500, 全傷害+12%" },
  { id: "set_leather", name: "🧥 皮衣過渡兩件套", kind: "eq", members: ["皮製外套", "皮製腰帶"], bonus: { def: 2, maxHp: 350, flee: 5 }, desc: "【原版】DEF+2, MaxHP+100｜【本版強化】MaxHP+250, Flee+5" },
  { id: "set_padded", name: "🛡️ 鐵製過渡兩件套", kind: "eq", members: ["鐵製鎧甲", "過度的改變"], bonus: { def: 5, maxHp: 500, atk: 15 }, desc: "【原版】DEF+5, MaxHP+150｜【本版強化】ATK+15, MaxHP+350" },
  { id: "set_mink", name: "🔮 毛皮法系兩件套", kind: "eq", members: ["毛皮大衣", "毛皮領"], bonus: { matk: 20, mdef: 8, maxSp: 150 }, desc: "【原版】MDEF+3, INT+1｜【本版強化】MATK+20, MaxSP+150, MDEF+5" },
  { id: "set_chain", name: "⛓️ 鏈甲重裝兩件套", kind: "eq", members: ["鏈甲", "鋼鐵手鐲"], bonus: { def: 14, maxHp: 500, atk: 18 }, desc: "【原版】DEF+4, VIT+1｜【本版強化】DEF+10, MaxHP+500, ATK+18" },
  { id: "set_tights", name: "🏹 連身敏系兩件套", kind: "eq", members: ["緊身便衣", "敏銳別針"], bonus: { flee: 17, crit: 5, aspd: 0.04 }, desc: "【原版】AGI+1, Flee+5｜【本版強化】Flee+12, Crit+5, 攻速+4%" },
  { id: "set_shinobi", name: "🥷 忍者血櫻兩件套", kind: "eq", members: ["忍服血櫻", "火忍西怒畢的腰帶"], bonus: { maxHp: 300, atk: 35, flee: 15, crit: 6, spReducePct: 0.20 }, desc: "【原版】MaxHP+300, 技能SP消耗-20%｜【本版強化】ATK+35, Flee+15, Crit+6" },
  { id: "set_tidal_wool", name: "🌊 潮汐羊毛轉生兩件套", kind: "eq", members: ["潮汐戰靴", "羊毛圍巾"], bonus: { hpPct: 0.10, mdef: 10, atk: 35, matk: 35 }, desc: "【原版】MaxHP+10%, HP恢復+5%｜【本版強化】MDEF+10, ATK/MATK+35" },
  { id: "set_sprint", name: "🏃 奔跑衝刺三件套", kind: "eq", members: ["奔跑鎧甲", "奔跑長靴", "奔跑指環"], bonus: { hpPct: 0.07, aspd: 0.06, atk: 60, matk: 60, allDmgPct: 0.08 }, desc: "【原版】MaxHP/SP+7%, 技能後延遲-15%｜【本版強化】攻速間隔-0.06s, ATK/MATK+60, 全傷+8%" }

];


window.RO_SET_DEFS = RO_SET_DEFS;

window.evalCharSetBonuses = function (c) {
  const res = { atk: 0, matk: 0, def: 0, mdef: 0, maxHp: 0, maxSp: 0, hit: 0, flee: 0, crit: 0, aspd: 0, healPct: 0, physPct: 0, magicPct: 0, allDmgPct: 0, bossDmgPct: 0, zenyPct: 0, dropPct: 0, activeList: [] };
  if (!c || !c.equip) return res;
  const wornEqNames = new Set();
  const wornCardNames = new Set();
  for (const slot in c.equip) {
    const it = c.equip[slot];
    if (!it) continue;
    const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
    const eName = db ? db.name : String(it.dbId || "").replace(/^(ex_|norm_)/, "");
    if (eName) wornEqNames.add(eName);
    if (Array.isArray(it.cards)) {
      it.cards.forEach(function (cid) {
        const cd = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid; }) : null;
        const cName = cd ? cd.name : String(cid || "").replace(/^card_?/, "");
        if (cName) wornCardNames.add(cName);
      });
    }
  }
  RO_SET_DEFS.forEach(function (sDef) {
    let matched = 0;
    if (sDef.kind === "mixed") {
      (sDef.eqMembers || []).forEach(function (m) { if (wornEqNames.has(m)) matched++; });
      (sDef.cardMembers || []).forEach(function (m) { if (wornCardNames.has(m)) matched++; });
    } else {
      const pool = sDef.kind === "card" ? wornCardNames : wornEqNames;
      sDef.members.forEach(function (m) { if (pool.has(m)) matched++; });
    }
    if (matched >= sDef.members.length) {
      const b = sDef.bonus;
      res.atk += b.atk || 0;
      res.matk += b.matk || 0;
      res.def += b.def || 0;
      res.mdef += b.mdef || 0;
      res.maxHp += b.maxHp || 0;
      res.maxSp += b.maxSp || 0;
      res.hit += b.hit || 0;
      res.flee += b.flee || 0;
      res.crit += b.crit || 0;
      res.aspd += b.aspd || 0;
      res.healPct += b.healPct || 0;
      res.physPct += b.physPct || 0;
      res.magicPct += b.magicPct || 0;
      res.allDmgPct += b.allDmgPct || 0;
      res.bossDmgPct += b.bossDmgPct || 0;
      res.zenyPct += b.zenyPct || 0;
      res.dropPct += b.dropPct || 0;

      if (b.hpPct) res.hpPct = (res.hpPct || 0) + b.hpPct;
      if (b.ignoreSize) res.ignoreSize = true;
      if (b.killRedPot) res.killRedPot = true;
      const isSwordLine = ["swordsman", "swordman", "knight", "crusader", "lord_knight", "paladin", "rune_knight", "royal_guard", "dragon_knight", "imperial_guard"].includes(c.job);
      if (isSwordLine && b.swordOnlyPotPct) {
        res.potPct = (res.potPct || 0) + b.swordOnlyPotPct;
      }
      const isCruLine = ["crusader", "paladin", "royal_guard", "imperial_guard"].includes(c.job);
      if (isCruLine && b.cruOnlyHolyArmor) {
        res.holyArmor = true;
      }
      const isArcherLine = ["archer", "hunter", "sniper", "ranger", "windhawk"].includes(c.job);
      if (isArcherLine && b.archerOnlyAnimalBonus) {
        res.archerAnimal = true;
      }
      const isBardDancerLine = ["bard", "dancer", "clown", "gypsy", "minstrel", "wanderer", "troubadour", "trouvere"].includes(c.job);
      if (isBardDancerLine && b.bardOnlyAutoTarot) {
        res.bardAutoTarot = true;
      }
      const isThiefLine = ["thief", "assassin", "assassin_cross", "guillotine_cross", "shadow_cross"].includes(c.job);
      if (isThiefLine && b.thiefOnlySpReduce) {
        res.spReducePct = (res.spReducePct || 0) + b.thiefOnlySpReduce;
      }
      const isRogueLine = ["rogue", "stalker", "shadow_chaser", "abyss_chaser"].includes(c.job);
      if (isRogueLine && b.rogueOnlySpReduce) {
        res.spReducePct = (res.spReducePct || 0) + b.rogueOnlySpReduce;
      }
      const isMerchantLine = ["merchant", "blacksmith", "alchemist", "whitesmith", "creator", "mechanic", "genetic", "meister", "biolo"].includes(c.job);
      if (isMerchantLine && b.merchantOnlyPurpleBox) {
        res.merchantPurpleBox = true;
      }
      const isAlchemistLine = ["alchemist", "creator", "genetic", "biolo"].includes(c.job);
      if (isAlchemistLine && b.alchemistOnlyBonus) {
        res.alchemistSetBonus = true;
      }
      const isAcolytePriestLine = ["acolyte", "priest", "high_priest", "arch_bishop", "cardinal"].includes(c.job);
      if (isAcolytePriestLine && b.acolyteOnlyBonus) {
        res.acolyteSetBonus = true;
      }
      const isMonkLine = ["monk", "champion", "sura", "inquisitor"].includes(c.job);
      if (isMonkLine && b.monkOnlyBonus) {
        res.monkSetBonus = true;
        res.spReducePct = (res.spReducePct || 0) + 0.10;
      }
      if (b.sealAutoIntimidate) res.sealAutoIntimidate = true;
      if (b.attackSpGain) res.attackSpGain = (res.attackSpGain || 0) + b.attackSpGain;
      if (b.rogueAutoStripArmor) res.rogueAutoStripArmor = true;

      const isMageLine = ["mage", "wizard", "sage", "high_wizard", "professor", "warlock", "sorcerer", "arch_mage", "elemental_master"].includes(c.job);


      if (isMageLine) {
        if (b.mageOnlyMatkPct) res.mageMatkPct = (res.mageMatkPct || 0) + b.mageOnlyMatkPct;
        if (b.mageOnlyAspd) res.aspd += b.mageOnlyAspd;
      }
      res.activeList.push({ name: sDef.name, matched: matched, total: sDef.members.length, desc: sDef.desc });


    }
  });
  // 🏛️ 古代奧丁神鎧單一自選神性屬性（只可選一次）與四件套專屬共鳴
  try {
    const armorIt = c && c.equip && c.equip.armor;
    const aDb = (armorIt && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === armorIt.dbId; }) : null;
    if (armorIt && aDb && aDb.name === "古代奧丁神鎧" && armorIt.odinAttr) {
      const ODIN_SINGLE_MAP = {
        STR: { label: "力量(STR)", atk: 45, physPct: 0.06, setDesc: "力量神性：ATK+120、物理技能+12%", setBonus: { atk: 120, physPct: 0.12 } },
        AGI: { label: "敏捷(AGI)", flee: 25, aspd: 0.05, setDesc: "敏捷神性：FLEE+45、攻速間隔-0.10s", setBonus: { flee: 45, aspd: 0.10 } },
        VIT: { label: "體質(VIT)", maxHp: 3500, def: 20, setDesc: "體質神性：MaxHP+12000、DEF+35", setBonus: { maxHp: 12000, def: 35 } },
        INT: { label: "智慧(INT)", matk: 45, magicPct: 0.06, setDesc: "智慧神性：MATK+120、魔法技能+12%", setBonus: { matk: 120, magicPct: 0.12 } },
        DEX: { label: "靈巧(DEX)", hit: 25, rangedPct: 0.06, setDesc: "靈巧神性：HIT+45、遠距/技能+12%", setBonus: { hit: 45, allDmgPct: 0.12 } },
        LUK: { label: "幸運(LUK)", crit: 12, critDmgPct: 0.12, setDesc: "幸運神性：CRIT+20%、暴傷+25%", setBonus: { crit: 20, allDmgPct: 0.12 } }
      };
      const spec = ODIN_SINGLE_MAP[armorIt.odinAttr];
      if (spec) {
        if (spec.atk) res.atk += spec.atk;
        if (spec.matk) res.matk += spec.matk;
        if (spec.def) res.def += spec.def;
        if (spec.maxHp) res.maxHp += spec.maxHp;
        if (spec.hit) res.hit += spec.hit;
        if (spec.flee) res.flee += spec.flee;
        if (spec.crit) res.crit += spec.crit;
        if (spec.aspd) res.aspd += spec.aspd;
        if (spec.physPct) res.physPct += spec.physPct;
        if (spec.magicPct) res.magicPct += spec.magicPct;
        if (spec.rangedPct) res.rangedPct += spec.rangedPct;
        const odinSetEntry = res.activeList.find(function (x) { return x.name === "🏛️ 古代奧丁四件神裝套裝"; });
        if (odinSetEntry && spec.setBonus) {
          Object.keys(spec.setBonus).forEach(function (k) { res[k] = (res[k] || 0) + spec.setBonus[k]; });
          odinSetEntry.desc += " ＋ 【" + spec.setDesc + "】";
        }
      }
    }
  } catch (e) {}
  return res;
};



// ==================== 四、技能預配點與 "?" 說明展開系統 ====================
let pendingSkills = {}, pendingSkillCost = 0, lastSkillCharIdx = -1;
const JOB_TIER_ORDER = {
novice: 0,
swordman: 1, mage: 1, archer: 1, thief: 1, acolyte: 1, merchant: 1, taekwon: 1,
knight: 2, crusader: 2, wizard: 2, sage: 2, hunter: 2, bard: 2, dancer: 2, assassin: 2, rogue: 2, priest: 2, monk: 2, blacksmith: 2, alchemist: 2, star_gladiator: 2, soul_linker: 2,
rune_knight: 3, royal_guard: 3, warlock: 3, sorcerer: 3, ranger: 3, minstrel: 3, wanderer: 3, guillotine_cross: 3, shadow_chaser: 3, arch_bishop: 3, sura: 3, mechanic: 3, genetic: 3, star_emperor: 3, soul_reaper: 3,
dragon_knight: 4, imperial_guard: 4, arch_mage: 4, elemental_master: 4, windhawk: 4, troubadour: 4, trouvere: 4, shadow_cross: 4, abyss_chaser: 4, cardinal: 4, inquisitor: 4, meister: 4, biolo: 4, sky_emperor: 4, soul_ascetic: 4
};

function getSkillMinTier(k, sk) {
if (k === "basic" || !sk || !Array.isArray(sk.jobs) || sk.jobs.includes("all")) return 0;
let minT = 4;
sk.jobs.forEach(function (j) {
const t = JOB_TIER_ORDER[j];
if (typeof t === "number" && t < minT) minT = t;
});
return minT;
}
const openSkillDescs = new Set();
window._toggleSkillDesc = function (k) {
const el = document.getElementById("sk-desc-" + k);
if (!el) return;
const willOpen = el.style.display === "none";
el.style.display = willOpen ? "block" : "none";
if (willOpen) openSkillDescs.add(k);
else openSkillDescs.delete(k);
};
window.renderSkillPreview = function () {
try {
if (typeof state === "undefined" || !state.chars || typeof activeIdx === "undefined" || typeof SKILLS === "undefined") return;
if (lastSkillCharIdx !== activeIdx) { lastSkillCharIdx = activeIdx; pendingSkills = {}; pendingSkillCost = 0; openSkillDescs.clear(); }
const c = state.chars[activeIdx];
const box = document.getElementById("skills-box");
const ptsEl = document.getElementById("c-kpts");
if (!c || !box || !ptsEl) return;
const remPts = (c.skillPts || 0) - pendingSkillCost;
ptsEl.innerHTML = "";
ptsEl.appendChild(document.createTextNode(String(remPts)));
if (pendingSkillCost > 0) {
const sp = document.createElement("span");
sp.style.color = "#ff79c6";
sp.textContent = " -" + pendingSkillCost;
ptsEl.appendChild(sp);
}
const curLevels = Object.assign({}, c.skills || {});
for (const k in pendingSkills) curLevels[k] = (curLevels[k] || 0) + pendingSkills[k];
const curTier = JOB_TIER_ORDER[c.job] || 0;
box.innerHTML = "";
for (const k in SKILLS) {
const sk = SKILLS[k];
if (!sk.jobs || (!sk.jobs.includes("all") && !sk.jobs.includes(c.job))) continue;
const baseLv = (c.skills && c.skills[k]) || 0;
const addLv = pendingSkills[k] || 0;
const curLv = baseLv + addLv;
const reqTier = getSkillMinTier(k, sk);
let reqMet = true;
const reqTexts = [];
if (sk.req) {
const isDancerLine = ["dancer", "gypsy", "wanderer", "trouvere"].includes(c.job);
for (const rk in sk.req) {
const actualRk = (k === "lullaby" && rk === "whistle" && isDancerLine) ? "humming" : rk;
const need = sk.req[rk];
const rName = SKILLS[actualRk] ? SKILLS[actualRk].name : actualRk;
reqTexts.push(rName + " Lv." + need);
if ((curLevels[actualRk] || 0) < need) reqMet = false;
}
}
const SEALED_SKILL_KEYS = new Set([
  "teleport", "warp_portal",
  "ice_wall", "abracadabra"
]);
const tierLock = curTier < reqTier;
const rebLock = REBIRTH_LOCK_KEYS.includes(k) && (!c.isRebirth || curTier < 2);
const isQuestSk = !!sk.isQuest;
const isSealed = !!sk.disabledSkill || SEALED_SKILL_KEYS.has(k);
const isDisabled = isSealed || isQuestSk || tierLock || rebLock || !reqMet || remPts <= 0 || curLv >= sk.max;
const row = document.createElement("div");
row.className = "row";
const left = document.createElement("span");
if (isQuestSk) {
const qTag = document.createElement("span");
qTag.style.cssText = "background:#78350f;color:#fde68a;font-size:10px;padding:1px 4px;border-radius:3px;margin-right:4px;font-weight:bold;";
qTag.textContent = "任務技";
left.appendChild(qTag);
}
left.appendChild(document.createTextNode(sk.name + " (" + baseLv));
if (addLv > 0) {
const b = document.createElement("b");
b.style.color = "#2ecc71";
b.textContent = " +" + addLv;
left.appendChild(b);
}
left.appendChild(document.createTextNode("/" + sk.max + ")"));
const qBtn = document.createElement("button");
qBtn.type = "button";
qBtn.textContent = "?";
qBtn.style.cssText = "margin-left:6px;padding:0 5px;font-size:11px;border-radius:50%;background:#34495e;border:1px solid #5d6d7e;color:#f1c40f;cursor:pointer;";
qBtn.onclick = function () { window._toggleSkillDesc(k); };
left.appendChild(qBtn);
const btnGroup = document.createElement("div");
btnGroup.style.cssText = "display:inline-flex;align-items:center;gap:2px;flex-shrink:0;";

if (!isSealed && !isQuestSk) {
const minusBtn = document.createElement("button");
minusBtn.type = "button";
minusBtn.textContent = "-";
minusBtn.style.cssText = "padding:2px 6px;font-size:11px;font-weight:bold;background:#7f1d1d;border-color:#ef4444;color:#fff;";
minusBtn.disabled = addLv <= 0;
minusBtn.title = "退回 1 點預配技能點";
minusBtn.onclick = function () { window.downSkill(k); };
btnGroup.appendChild(minusBtn);
}

const upBtn = document.createElement("button");
upBtn.type = "button";
if (isSealed) {
upBtn.textContent = "用不到";
upBtn.style.cssText = "font-size:10px;padding:2px 5px;background:#334155;color:#94a3b8;border-color:#475569;cursor:not-allowed;";
} else if (isQuestSk) {
upBtn.textContent = baseLv >= sk.max ? "已滿級" : ("Job" + (sk.reqJobLv || 1));
upBtn.style.cssText = baseLv >= sk.max ? "font-size:10px;padding:2px 5px;background:#14532d;color:#86efac;border-color:#22c55e;" : "font-size:10px;padding:2px 5px;";
} else {
upBtn.textContent = "+";
upBtn.style.cssText = "padding:2px 6px;font-size:11px;font-weight:bold;";
}
upBtn.disabled = isDisabled;
upBtn.setAttribute("onclick", "upSkill('" + k + "')");
if (isQuestSk) upBtn.title = "★ 任務習得技能（不消耗技能點，達成條件自動滿級）";
else if (tierLock) upBtn.title = "🔒 需先晉升至 " + reqTier + " 轉職業才可學習";
else if (rebLock) upBtn.title = "🔒 需先完成華爾基里轉生並達進階二轉才可學習";
else if (!reqMet) upBtn.title = "🔒 前置條件：" + reqTexts.join(" + ");
btnGroup.appendChild(upBtn);

if (!isSealed && !isQuestSk) {
const maxBtn = document.createElement("button");
maxBtn.type = "button";
maxBtn.textContent = "MAX";
maxBtn.style.cssText = "padding:2px 5px;font-size:10px;font-weight:bold;background:#1d4ed8;border-color:#60a5fa;color:#fff;";
maxBtn.disabled = isDisabled;
maxBtn.title = "一鍵預配至最高等級（或耗盡剩餘技能點）";
maxBtn.onclick = function () { window.maxSkill(k); };
btnGroup.appendChild(maxBtn);
}

row.append(left, btnGroup);
box.appendChild(row);

const descDiv = document.createElement("div");
descDiv.id = "sk-desc-" + k;
const isDescOpen = openSkillDescs.has(k);
descDiv.style.cssText = "display:" + (isDescOpen ? "block" : "none") + ";font-size:11px;color:#a3e4d7;background:#1c2833;padding:5px 8px;margin:-2px 0 6px 0;border-left:2px solid #1abc9c;border-radius:3px;line-height:1.4;";
const baseDesc = isSealed
  ? "⛔ 本放置版無需地圖移動、擺攤或手動鍛造，此技能用不到（已停用升級）。"
  : (sk.desc || (sk.type === "magic"
    ? "【魔法】消耗 SP " + (sk.sp || 0) + "，造成 " + Math.round((sk.mult || 1) * 100) + "% 魔法傷害。"
    : sk.type === "active"
    ? "【主動】消耗 SP " + (sk.sp || 0) + "，造成 " + Math.round((sk.mult || 1) * 100) + "% 物理傷害。"
    : "【" + sk.type + "】消耗 SP " + (sk.sp || 0) + "。"));
descDiv.appendChild(document.createTextNode(baseDesc));
if (reqTexts.length > 0) {
descDiv.appendChild(document.createElement("br"));
const rSp = document.createElement("span");
rSp.style.color = reqMet ? "#2ecc71" : "#f39c12";
rSp.textContent = "🔒 前置需求：" + reqTexts.join(" + ") + (reqMet ? " (已達成)" : " (未達成)");
descDiv.appendChild(rSp);
}
if (tierLock) {
descDiv.appendChild(document.createElement("br"));
const tSp = document.createElement("span");
tSp.style.color = "#f59e0b";
tSp.textContent = "🔒 轉職限制：需晉升至 " + reqTier + " 轉職業才可學習";
descDiv.appendChild(tSp);
}
if (rebLock) {
descDiv.appendChild(document.createElement("br"));
const rbSp = document.createElement("span");
rbSp.style.color = "#ff79c6";
rbSp.textContent = "🔥 轉生專屬：需完成華爾基里轉生並晉升進階二轉後才可學習";
descDiv.appendChild(rbSp);
}
box.appendChild(descDiv);
}
} catch (e) {}
};
window.checkAutoQuestSkills = function (c, idx, silent) {
try {
if (!c || typeof SKILLS === "undefined") return false;
if (!c.skills) c.skills = {};
const curTier = JOB_TIER_ORDER[c.job] || 0;
let learnedAny = false;
for (const k in SKILLS) {
const sk = SKILLS[k];
if (!sk || !sk.isQuest) continue;
if (!sk.jobs || (!sk.jobs.includes("all") && !sk.jobs.includes(c.job))) continue;
if ((c.skills[k] || 0) >= sk.max) continue;
const reqTier = getSkillMinTier(k, sk);
if (curTier < reqTier) continue;
if (curTier === reqTier && (c.jobLv || 1) < (sk.reqJobLv || 1)) continue;
let reqMet = true;
if (sk.req) {
for (const rk in sk.req) {
if ((c.skills[rk] || 0) < sk.req[rk]) { reqMet = false; break; }
}
}
if (!reqMet) continue;
c.skills[k] = sk.max;
learnedAny = true;
if (!silent && typeof addLog === "function") {
addLog(idx, "📜 領悟任務白金技能：《" + sk.name + "》自動滿級（不消耗技能點）！", "log-sys");
}
}
return learnedAny;
} catch (e) {
return false;
}
};

// ==================== 階梯式順序目標自動點技能引擎（含自動補前置與跨轉職跳過） ====================
window.SKILL_BUILD_PRESETS = {
  priest_main_heal: {
    name: "✝️ 主坦補祭司流 (雙輔A·群補＋大光環)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "heal", target: 10 }, { skKey: "inc_agi", target: 10 }, { skKey: "blessing", target: 10 }, { skKey: "angelus", target: 10 }, { skKey: "cure", target: 1 },
      { skKey: "magnificat", target: 5 }, { skKey: "sanctuary", target: 10 }, { skKey: "resurrection", target: 4 }, { skKey: "gloria", target: 5 }, { skKey: "acolyte_sp_rec", target: 10 },
      { skKey: "meditatio", target: 10 }, { skKey: "mana_recharge", target: 5 },
      { skKey: "coluceo_heal", target: 3 }, { skKey: "renovatio", target: 1 }, { skKey: "clementia", target: 3 }, { skKey: "canto_candidus", target: 3 }, { skKey: "highness_heal", target: 5 }, { skKey: "offertorium", target: 5 }, { skKey: "epiclesis", target: 5 }, { skKey: "lauda_ramus", target: 4 }, { skKey: "clearance", target: 5 },
      { skKey: "dilectio_heal", target: 5 }, { skKey: "mediale_votum", target: 5 }, { skKey: "reparatio", target: 5 }, { skKey: "competentia", target: 5 }
    ]
  },
  priest_fast_sup: {
    name: "⚡ 速詠輔祭司流 (雙輔B·護盾＋天怒減防)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "heal", target: 10 }, { skKey: "inc_agi", target: 10 }, { skKey: "blessing", target: 10 }, { skKey: "pneuma", target: 1 }, { skKey: "decrease_agi", target: 5 },
      { skKey: "kyrie_eleison", target: 10 }, { skKey: "suffragium", target: 3 }, { skKey: "impositio_manus", target: 5 }, { skKey: "lex_aeterna", target: 1 }, { skKey: "safety_wall_pri", target: 10 }, { skKey: "bs_sacramenti", target: 5 }, { skKey: "resurrection", target: 4 },
      { skKey: "assumptio", target: 5 }, { skKey: "basilica", target: 5 }, { skKey: "mana_recharge", target: 5 },
      { skKey: "praefatio", target: 10 }, { skKey: "oratio", target: 10 }, { skKey: "sacrament", target: 5 }, { skKey: "odin_power", target: 2 }, { skKey: "silentium", target: 5 }, { skKey: "expiatio", target: 5 }, { skKey: "convenio", target: 1 },
      { skKey: "benedictum", target: 5 }, { skKey: "argutus_telum", target: 5 }, { skKey: "argutus_vita", target: 5 }, { skKey: "presens_acies", target: 5 }
    ]
  },
  priest_battle_farm: {
    name: "🔨 打寶團戰牧流 (二道聖光＋神聖花雨)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "demon_bane", target: 10 }, { skKey: "blessing", target: 10 }, { skKey: "inc_agi", target: 10 }, { skKey: "heal", target: 10 },
      { skKey: "mace_mastery", target: 10 }, { skKey: "impositio_manus", target: 5 }, { skKey: "aspersio", target: 5 }, { skKey: "magnificat", target: 5 }, { skKey: "gloria", target: 5 }, { skKey: "kyrie_eleison", target: 10 },
      { skKey: "meditatio", target: 10 }, { skKey: "assumptio", target: 5 },
      { skKey: "duple_light", target: 10 }, { skKey: "clementia", target: 3 }, { skKey: "canto_candidus", target: 3 }, { skKey: "expiatio", target: 5 }, { skKey: "odin_power", target: 2 }, { skKey: "lauda_ramus", target: 4 }, { skKey: "highness_heal", target: 5 },
      { skKey: "mace_book_mastery", target: 10 }, { skKey: "holy_strike", target: 10 }, { skKey: "petitio", target: 10 }, { skKey: "effligo", target: 5 }, { skKey: "competentia", target: 5 }
    ]
  },
  sura_combo_burst: {
    name: "👊 修羅連招爆發流 (五段連招＋虎砲羅剎)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "demon_bane", target: 10 }, { skKey: "blessing", target: 10 }, { skKey: "inc_agi", target: 10 }, { skKey: "heal", target: 5 },
      { skKey: "iron_fists", target: 10 }, { skKey: "raging_quadruple", target: 5 }, { skKey: "fury", target: 5 }, { skKey: "asura_strike", target: 5 }, { skKey: "mental_strength", target: 5 }, { skKey: "dodge_monk", target: 10 },
      { skKey: "zen_sphere", target: 1 }, { skKey: "chain_crush_combo", target: 10 }, { skKey: "palm_push_strike", target: 5 },
      { skKey: "rising_dragon", target: 10 }, { skKey: "tiger_cannon", target: 10 }, { skKey: "gates_of_hell", target: 10 }, { skKey: "sky_net_blow", target: 5 }, { skKey: "flash_combo", target: 5 }, { skKey: "gentle_touch_energy", target: 5 }, { skKey: "gentle_touch_revitalize", target: 5 },
      { skKey: "will_of_faith", target: 10 }, { skKey: "firm_faith", target: 5 }, { skKey: "third_flame_bomb", target: 5 }, { skKey: "massive_flame_blaster", target: 10 }, { skKey: "blazing_flame_bomb", target: 5 }
    ]
  },
  bard_support: {
    name: "🎵 純唱輔助詩人流 (布萊奇／蘋果／合奏)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "owls_eye", target: 10 }, { skKey: "vultures_eye", target: 10 }, { skKey: "improve_conc", target: 10 }, { skKey: "arrow_shower", target: 10 },
      { skKey: "instrument_mastery", target: 10 }, { skKey: "poems_bragi", target: 10 }, { skKey: "apple_of_idun", target: 10 }, { skKey: "assassin_cross", target: 10 }, { skKey: "whistle", target: 10 }, { skKey: "encore", target: 1 }, { skKey: "lullaby", target: 1 }, { skKey: "into_the_abyss", target: 1 }, { skKey: "mr_kim", target: 5 }, { skKey: "ring_nibelungen", target: 5 },
      { skKey: "longing_for_freedom", target: 5 }, { skKey: "hermode_wand", target: 5 },
      { skKey: "wanderer_lesson", target: 10 }, { skKey: "severe_rainstorm", target: 5 }, { skKey: "windmill_rush", target: 5 }, { skKey: "echo_song", target: 5 }, { skKey: "harmonize", target: 5 }, { skKey: "song_of_abundance", target: 5 }, { skKey: "mana_song", target: 5 },
      { skKey: "stage_manners", target: 5 }, { skKey: "mystic_symphony", target: 5 }, { skKey: "kvasir_sonata", target: 5 }, { skKey: "march_of_prontera", target: 5 }, { skKey: "serenade_of_jawaii", target: 5 }, { skKey: "nippleheim_rhapsody", target: 5 }
    ]
  },
  dancer_support: {
    name: "💃 純舞服務舞孃流 (為您服務／哼唱／合奏)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "owls_eye", target: 10 }, { skKey: "vultures_eye", target: 10 }, { skKey: "improve_conc", target: 10 }, { skKey: "arrow_shower", target: 10 },
      { skKey: "dance_lessons", target: 10 }, { skKey: "service_for_you", target: 10 }, { skKey: "humming", target: 10 }, { skKey: "kiss_of_fortune", target: 10 }, { skKey: "dont_forget_me", target: 10 }, { skKey: "encore", target: 1 }, { skKey: "lullaby", target: 1 }, { skKey: "drum_battle", target: 5 }, { skKey: "siegfried", target: 5 }, { skKey: "eternal_chaos", target: 1 },
      { skKey: "longing_for_freedom", target: 5 }, { skKey: "marionette_control", target: 1 },
      { skKey: "wanderer_lesson", target: 10 }, { skKey: "severe_rainstorm", target: 5 }, { skKey: "swing_dance", target: 5 }, { skKey: "moonlight_serenade", target: 5 }, { skKey: "symphony_of_lover", target: 5 }, { skKey: "lerad_dew", target: 5 }, { skKey: "dance_with_warg", target: 5 },
      { skKey: "stage_manners", target: 5 }, { skKey: "mystic_symphony", target: 5 }, { skKey: "kvasir_sonata", target: 5 }, { skKey: "gaia_rhapsody", target: 5 }, { skKey: "evening_serenade", target: 5 }, { skKey: "enchanting_dance", target: 5 }
    ]
  },
  rogue_farm_loot: {
    name: "🗡️ 打寶尋寶流氓流 (偷錢尋寶＋抄襲連擊)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "double_attack", target: 10 }, { skKey: "improve_dodge", target: 10 }, { skKey: "steal_zeny", target: 10 }, { skKey: "envenom", target: 10 }, { skKey: "hiding", target: 5 },
      { skKey: "gank", target: 10 }, { skKey: "compulsion_discount", target: 5 }, { skKey: "gangster_paradise", target: 1 }, { skKey: "flag_graffiti", target: 1 }, { skKey: "rogue_sword_mastery", target: 10 }, { skKey: "plagiarism", target: 10 }, { skKey: "sightless_mind", target: 5 },
      { skKey: "preserve", target: 1 }, { skKey: "sword_reject", target: 5 }, { skKey: "chase_walk", target: 5 },
      { skKey: "reproduce", target: 10 }, { skKey: "auto_shadow_spell", target: 10 }, { skKey: "fatal_menace", target: 10 }, { skKey: "shadow_form_adv", target: 5 }, { skKey: "deadly_infect", target: 5 },
      { skKey: "dagger_bow_mastery", target: 10 }, { skKey: "magic_sword_mastery", target: 10 }, { skKey: "abyss_slayer", target: 5 }, { skKey: "deft_stab", target: 10 }, { skKey: "abyss_flame", target: 5 }, { skKey: "from_the_abyss", target: 5 }
    ]
  },
  smith_farm_axe: {
    name: "⚒️ 戰斧打寶鐵匠流 (探礦掉寶＋團隊速度激發)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "enlarge_weight", target: 10 }, { skKey: "pushcart", target: 10 }, { skKey: "discount", target: 10 }, { skKey: "overcharge", target: 10 }, { skKey: "vending", target: 1 }, { skKey: "buying_store", target: 1 },
      { skKey: "hilt_binding", target: 1 }, { skKey: "weaponry_research", target: 10 }, { skKey: "adrenaline_rush", target: 5 }, { skKey: "overthrust", target: 5 }, { skKey: "weapon_perfection", target: 5 }, { skKey: "skin_tempering", target: 5 }, { skKey: "find_ore", target: 1 }, { skKey: "iron_tempering", target: 5 }, { skKey: "steel_tempering", target: 5 }, { skKey: "enchanted_stone", target: 5 }, { skKey: "hammer_fall", target: 5 }, { skKey: "smith_forging", target: 10 },
      { skKey: "meltdown", target: 10 }, { skKey: "weapon_refine_sk", target: 10 }, { skKey: "refine_ore_mastery", target: 5 }, { skKey: "full_adrenaline", target: 1 }, { skKey: "cart_boost", target: 1 },
      { skKey: "axe_training", target: 10 }, { skKey: "axe_tornado", target: 5 }, { skKey: "power_swing", target: 10 }, { skKey: "fire_earth_research", target: 5 }, { skKey: "faw_turret", target: 5 }, { skKey: "madogear_license", target: 5 },
      { skKey: "two_hand_axe_def", target: 10 }, { skKey: "axe_stomp", target: 5 }, { skKey: "mighty_smash", target: 10 }, { skKey: "rush_quake", target: 5 }, { skKey: "energy_manipulation", target: 5 }, { skKey: "craft_device_m4", target: 5 }, { skKey: "abr_mastery", target: 10 }, { skKey: "abr_battle_warrior", target: 4 }, { skKey: "abr_dual_cannon", target: 4 }, { skKey: "abr_infinity", target: 4 }
    ]
  },
  alchemist_farm_pot: {
    name: "🧪 藥水打寶煉金流 (掉寶提煉＋生命體加農砲)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "enlarge_weight", target: 10 }, { skKey: "pushcart", target: 10 }, { skKey: "discount", target: 10 }, { skKey: "overcharge", target: 10 }, { skKey: "vending", target: 1 }, { skKey: "buying_store", target: 1 },
      { skKey: "potion_research", target: 10 }, { skKey: "prepare_potion", target: 10 }, { skKey: "homun_evolution", target: 5 }, { skKey: "bio_cannibalize", target: 5 }, { skKey: "acid_terror", target: 10 }, { skKey: "bomb_demonstration", target: 5 }, { skKey: "chem_protect_weapon", target: 5 },
      { skKey: "alchemy_mastery", target: 10 }, { skKey: "potion_synthesis", target: 1 }, { skKey: "full_chem_protect", target: 5 }, { skKey: "acid_demonstration", target: 10 }, { skKey: "plant_cultivation", target: 2 },
      { skKey: "special_pharmacy", target: 10 }, { skKey: "cart_remodeling", target: 5 }, { skKey: "cart_cannon", target: 5 }, { skKey: "crazy_weed", target: 10 }, { skKey: "spore_explosion", target: 5 }, { skKey: "demonic_fire", target: 5 }, { skKey: "fire_expansion_boost", target: 5 },
      { skKey: "bionic_mastery", target: 10 }, { skKey: "bionic_pharmacy", target: 5 }, { skKey: "research_report", target: 5 }, { skKey: "total_chem_protect", target: 5 }, { skKey: "homun_remodel_4", target: 5 }, { skKey: "mayhemic_thorns", target: 10 }, { skKey: "explosive_powder", target: 5 }, { skKey: "dust_explosion", target: 10 }
    ]
  },
  sin_crit_katar: {

    name: "🗡️ 暴擊拳刃流 (高暴平A＋迴旋十字神力)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "improve_dodge", target: 10 }, { skKey: "double_attack", target: 10 }, { skKey: "envenom", target: 10 }, { skKey: "steal_zeny", target: 5 }, { skKey: "hiding", target: 5 },
      { skKey: "katar_mastery", target: 10 }, { skKey: "cloaking", target: 10 }, { skKey: "enchant_poison", target: 10 }, { skKey: "sonic_blow", target: 10 }, { skKey: "grimtooth", target: 5 },
      { skKey: "adv_katar_mastery", target: 5 }, { skKey: "sonic_acceleration", target: 1 }, { skKey: "create_deadly_poison", target: 1 }, { skKey: "edp", target: 5 },
      { skKey: "rolling_cutter", target: 5 }, { skKey: "cross_ripper_slasher", target: 5 }, { skKey: "dark_claw", target: 5 }, { skKey: "hallucination_walk", target: 5 }, { skKey: "cloaking_exceed", target: 5 }, { skKey: "cross_impact", target: 5 },
      { skKey: "shadow_sense", target: 10 }, { skKey: "dancing_knife", target: 5 }, { skKey: "shadow_dance", target: 5 }, { skKey: "impact_crater", target: 5 }, { skKey: "fatal_shadow_claw", target: 10 }, { skKey: "enchanting_shadow", target: 5 }, { skKey: "shadow_exceed", target: 10 }
    ]
  },
  sin_dual_dagger: {
    name: "⚔️ 雙刀連斬流 (二刀雙斬＋致命塗毒連段)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "double_attack", target: 10 }, { skKey: "improve_dodge", target: 10 }, { skKey: "envenom", target: 10 }, { skKey: "steal_zeny", target: 10 },
      { skKey: "right_hand_mastery", target: 5 }, { skKey: "left_hand_mastery", target: 5 }, { skKey: "enchant_poison", target: 10 }, { skKey: "poison_react", target: 10 }, { skKey: "venom_dust", target: 10 },
      { skKey: "create_deadly_poison", target: 1 }, { skKey: "edp", target: 5 }, { skKey: "meteor_assault_sin", target: 10 },
      { skKey: "weapon_blocking", target: 5 }, { skKey: "counter_slash", target: 5 }, { skKey: "dark_claw", target: 5 }, { skKey: "new_poison_research", target: 10 }, { skKey: "poisoning_weapon", target: 5 }, { skKey: "cross_impact", target: 5 }, { skKey: "poison_buster", target: 5 },      { skKey: "shadow_sense", target: 10 }, { skKey: "shadow_stab", target: 5 }, { skKey: "shadow_strike", target: 5 }, { skKey: "eternal_slash", target: 5 }, { skKey: "savage_impact", target: 10 }, { skKey: "fatal_shadow_claw", target: 10 }, { skKey: "enchanting_shadow", target: 10 }, { skKey: "shadow_exceed", target: 10 }
    ]
  },
  hunter_adl_falcon: {
    name: "🦅 鷹暴狼擊流 (平A鷹狼追擊＋風暴狙擊)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "owls_eye", target: 10 }, { skKey: "vultures_eye", target: 10 }, { skKey: "improve_conc", target: 10 }, { skKey: "double_strafe", target: 10 }, { skKey: "arrow_shower", target: 9 },
      { skKey: "falconry_mastery", target: 1 }, { skKey: "blitz_beat", target: 5 }, { skKey: "steel_crow", target: 10 }, { skKey: "beast_bane", target: 10 }, { skKey: "ankle_snare", target: 5 }, { skKey: "detect", target: 1 },
      { skKey: "true_sight", target: 10 }, { skKey: "wind_walk", target: 10 }, { skKey: "falcon_assault", target: 5 }, { skKey: "sharp_shooting", target: 5 },
      { skKey: "warg_mastery", target: 1 }, { skKey: "tooth_of_warg", target: 10 }, { skKey: "keen_nose", target: 5 }, { skKey: "warg_strike", target: 5 }, { skKey: "fear_breeze", target: 5 }, { skKey: "arrow_storm", target: 10 }, { skKey: "aimed_bolt", target: 10 }, { skKey: "unlimit", target: 5 }, { skKey: "camouflage", target: 5 }, { skKey: "ranger_main", target: 10 },
      { skKey: "hawk_mastery", target: 5 }, { skKey: "calamity_gale", target: 5 }, { skKey: "wild_walk", target: 5 }, { skKey: "gale_mark", target: 5 }, { skKey: "crescive_bolt", target: 10 }, { skKey: "gale_storm", target: 10 }, { skKey: "hawk_boomerang", target: 5 }, { skKey: "hawk_rush", target: 5 }
    ]
  },
  hunter_trap_int: {
    name: "🎯 陷阱清怪流 (無視防禦元素陷阱爆破)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "owls_eye", target: 10 }, { skKey: "vultures_eye", target: 10 }, { skKey: "improve_conc", target: 10 }, { skKey: "double_strafe", target: 10 }, { skKey: "arrow_shower", target: 9 },
      { skKey: "ankle_snare", target: 5 }, { skKey: "land_mine", target: 5 }, { skKey: "shockwave_trap", target: 5 }, { skKey: "blast_mine", target: 5 }, { skKey: "claymore_trap", target: 10 }, { skKey: "freezing_trap", target: 5 }, { skKey: "sandman", target: 5 }, { skKey: "spring_trap", target: 5 }, { skKey: "falconry_mastery", target: 1 }, { skKey: "steel_crow", target: 5 },
      { skKey: "true_sight", target: 10 }, { skKey: "wind_walk", target: 10 }, { skKey: "falcon_assault", target: 5 },
      { skKey: "trap_research", target: 5 }, { skKey: "cluster_bomb", target: 5 }, { skKey: "firing_trap", target: 5 }, { skKey: "icebound_trap", target: 5 }, { skKey: "electric_shocker", target: 5 }, { skKey: "detonator", target: 1 }, { skKey: "arrow_storm", target: 10 }, { skKey: "camouflage", target: 5 }, { skKey: "ranger_main", target: 10 },
      { skKey: "advanced_trap", target: 5 }, { skKey: "flame_trap", target: 5 }, { skKey: "swift_trap", target: 5 }, { skKey: "solid_trap", target: 5 }, { skKey: "deep_blind_trap", target: 5 }, { skKey: "nature_friendly", target: 5 }, { skKey: "hawk_mastery", target: 5 }, { skKey: "gale_storm", target: 10 }
    ]
  },
  rk_dragon_breath: {
    name: "🐉 龍息體魔流 (雙龍氣息＋天龍光環清怪)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "bash", target: 10 }, { skKey: "hp_recovery", target: 10 }, { skKey: "endure", target: 10 }, { skKey: "magnum_break", target: 10 }, { skKey: "sword_mastery", target: 5 },
      { skKey: "spear_mastery", target: 10 }, { skKey: "riding", target: 1 }, { skKey: "cavalier_mastery", target: 5 }, { skKey: "pierce", target: 10 }, { skKey: "brandish_spear", target: 10 }, { skKey: "twohand_mastery", target: 5 },
      { skKey: "aura_blade", target: 5 }, { skKey: "concentration", target: 5 }, { skKey: "relax", target: 1 }, { skKey: "spiral_pierce", target: 5 },
      { skKey: "dragon_training", target: 5 }, { skKey: "dragon_breath", target: 10 }, { skKey: "dragon_breath_water", target: 10 }, { skKey: "dragonic_flame", target: 5 }, { skKey: "dragon_howling", target: 5 }, { skKey: "enchant_blade", target: 5 }, { skKey: "rune_mastery", target: 10 }, { skKey: "hundred_spear", target: 10 },
      { skKey: "dk_weapon_mastery", target: 10 }, { skKey: "dragonic_aura", target: 10 }, { skKey: "dragonic_aura_master", target: 5 }, { skKey: "servant_weapon", target: 5 }, { skKey: "vigor", target: 5 }, { skKey: "dragonic_pierce", target: 5 }
    ]
  },
  rk_agi_crit: {
    name: "⚔️ 速暴魔力劍流 (雙劍加速＋靈氣魔力僕從)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "sword_mastery", target: 10 }, { skKey: "twohand_mastery", target: 10 }, { skKey: "bash", target: 10 }, { skKey: "magnum_break", target: 10 }, { skKey: "hp_recovery", target: 9 },
      { skKey: "twohand_quicken", target: 10 }, { skKey: "bowling_bash", target: 10 }, { skKey: "counter_attack", target: 5 }, { skKey: "riding", target: 1 }, { skKey: "cavalier_mastery", target: 5 },
      { skKey: "aura_blade", target: 5 }, { skKey: "parrying", target: 10 }, { skKey: "concentration", target: 5 }, { skKey: "relax", target: 1 },
      { skKey: "enchant_blade", target: 5 }, { skKey: "rune_mastery", target: 10 }, { skKey: "sonic_wave", target: 10 }, { skKey: "wind_cutter", target: 5 }, { skKey: "ignition_break", target: 5 }, { skKey: "death_bound", target: 5 },
      { skKey: "dk_weapon_mastery", target: 10 }, { skKey: "servant_weapon", target: 5 }, { skKey: "vigor", target: 5 }, { skKey: "storm_slash", target: 5 }, { skKey: "hack_and_slasher", target: 10 }, { skKey: "twohand_defending", target: 5 }
    ]
  },
  rg_shield_tank: {
    name: "🛡️ 盾反犧牲流 (雙盾反傷＋犧牲守護精煉盾擊)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "endure", target: 10 }, { skKey: "hp_recovery", target: 10 }, { skKey: "bash", target: 10 }, { skKey: "provoke", target: 10 }, { skKey: "sword_mastery", target: 9 },
      { skKey: "faith", target: 10 }, { skKey: "auto_guard", target: 10 }, { skKey: "shield_charge", target: 5 }, { skKey: "shield_boomerang", target: 5 }, { skKey: "reflect_shield", target: 10 }, { skKey: "defender", target: 5 }, { skKey: "devotion", target: 5 }, { skKey: "cru_heal", target: 5 },
      { skKey: "shield_chain", target: 5 }, { skKey: "martyr_reckoning", target: 5 }, { skKey: "gospel", target: 10 }, { skKey: "pressure", target: 5 },
      { skKey: "shield_press", target: 5 }, { skKey: "earth_drive", target: 5 }, { skKey: "shield_spell", target: 3 }, { skKey: "kings_grace", target: 5 }, { skKey: "force_of_vanguard", target: 5 }, { skKey: "prestige", target: 5 }, { skKey: "piety", target: 5 },
      { skKey: "shield_mastery4", target: 10 }, { skKey: "guard_stance", target: 5 }, { skKey: "rebound_shield", target: 5 }, { skKey: "guardian_shield", target: 5 }, { skKey: "ultimate_sacrifice", target: 5 }, { skKey: "holy_shield", target: 5 }, { skKey: "shield_shooting", target: 5 }
    ]
  },
  rg_holy_spear: {
    name: "🔱 聖矛審判流 (長矛加速＋創世聖十字霸權)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "bash", target: 10 }, { skKey: "endure", target: 10 }, { skKey: "hp_recovery", target: 10 }, { skKey: "magnum_break", target: 10 }, { skKey: "sword_mastery", target: 9 },
      { skKey: "faith", target: 10 }, { skKey: "spear_mastery", target: 10 }, { skKey: "spear_quicken", target: 10 }, { skKey: "holy_cross", target: 10 }, { skKey: "grand_cross", target: 10 }, { skKey: "riding", target: 1 }, { skKey: "cavalier_mastery", target: 5 },
      { skKey: "gospel", target: 10 }, { skKey: "pressure", target: 5 }, { skKey: "cru_demon_bane", target: 10 },
      { skKey: "banishing_point", target: 10 }, { skKey: "pinpoint_attack", target: 5 }, { skKey: "moon_slasher", target: 5 }, { skKey: "overbrand", target: 5 }, { skKey: "genesis_ray", target: 5 }, { skKey: "inspiration", target: 5 }, { skKey: "exceed_break", target: 5 }, { skKey: "piety", target: 5 },
      { skKey: "spear_sword_mast4", target: 10 }, { skKey: "attack_stance", target: 5 }, { skKey: "cross_rain", target: 10 }, { skKey: "over_slash", target: 10 }, { skKey: "overslash_step", target: 5 }, { skKey: "imperial_cross", target: 5 }, { skKey: "radiant_spear", target: 5 }, { skKey: "judgement_cross", target: 5 }, { skKey: "sovereign_quake", target: 5 }
    ]
  },
  wz_elem_nuke: {
    name: "☄️ 四象禁咒流 (暴風隕石＋元素球屬性漩渦)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "sp_recovery", target: 10 }, { skKey: "fire_bolt", target: 10 }, { skKey: "cold_bolt", target: 10 }, { skKey: "lightning_bolt", target: 10 }, { skKey: "frost_diver", target: 5 }, { skKey: "fire_ball", target: 5 }, { skKey: "thunder_storm", target: 4 },
      { skKey: "storm_gust", target: 10 }, { skKey: "lord_of_vermilion", target: 10 }, { skKey: "meteor_storm", target: 10 }, { skKey: "jupitel_thunder", target: 10 }, { skKey: "heavens_drive", target: 5 }, { skKey: "quagmire", target: 5 },
      { skKey: "mystical_amp", target: 10 }, { skKey: "soul_drain", target: 10 },
      { skKey: "reading_spellbook", target: 1 }, { skKey: "radius", target: 3 }, { skKey: "summon_fire_ball", target: 5 }, { skKey: "crimson_rock", target: 5 }, { skKey: "hell_inferno", target: 5 }, { skKey: "comet", target: 5 }, { skKey: "summon_lightning_ball", target: 5 }, { skKey: "chain_lightning", target: 5 }, { skKey: "summon_water_ball", target: 5 }, { skKey: "jack_frost", target: 5 }, { skKey: "summon_stone", target: 5 }, { skKey: "earth_strain", target: 5 }, { skKey: "tetra_vortex", target: 5 }, { skKey: "recognized_spell", target: 5 },
      { skKey: "two_hand_staff_m", target: 10 }, { skKey: "climax", target: 5 }, { skKey: "astral_strike", target: 10 }, { skKey: "all_bloom", target: 5 }, { skKey: "destructive_hurricane", target: 5 }, { skKey: "crystal_impact", target: 5 }, { skKey: "violent_quake", target: 5 }, { skKey: "energy_conversion", target: 5 }
    ]
  },
  wz_ghost_prison: {
    name: "👻 白色念力流 (白色監獄＋靈魂爆炸重力場)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "sp_recovery", target: 10 }, { skKey: "napalm_beat", target: 10 }, { skKey: "soul_strike", target: 10 }, { skKey: "safety_wall", target: 10 }, { skKey: "cold_bolt", target: 5 }, { skKey: "frost_diver", target: 4 },
      { skKey: "storm_gust", target: 10 }, { skKey: "quagmire", target: 5 }, { skKey: "heavens_drive", target: 5 }, { skKey: "jupitel_thunder", target: 10 }, { skKey: "frost_nova", target: 5 },
      { skKey: "mystical_amp", target: 10 }, { skKey: "soul_drain", target: 10 }, { skKey: "napalm_vulcan", target: 5 }, { skKey: "gravitation", target: 5 },
      { skKey: "reading_spellbook", target: 1 }, { skKey: "radius", target: 3 }, { skKey: "drain_life", target: 5 }, { skKey: "soul_expansion", target: 5 }, { skKey: "white_imprison", target: 5 }, { skKey: "stasis", target: 5 }, { skKey: "recognized_spell", target: 5 }, { skKey: "marsh_of_abyss", target: 5 },
      { skKey: "two_hand_staff_m", target: 10 }, { skKey: "climax", target: 5 }, { skKey: "soul_vulcan_strike", target: 5 }, { skKey: "deadly_projection", target: 5 }, { skKey: "mystery_illusion", target: 5 }, { skKey: "astral_strike", target: 10 }, { skKey: "energy_conversion", target: 5 }
    ]
  },
  sg_spirit_wave: {
    name: "✨ 自然波法流 (精靈王齊射＋超自然波光環)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "sp_recovery", target: 10 }, { skKey: "fire_bolt", target: 10 }, { skKey: "cold_bolt", target: 10 }, { skKey: "lightning_bolt", target: 10 }, { skKey: "stone_curse", target: 5 }, { skKey: "napalm_beat", target: 4 },
      { skKey: "study", target: 10 }, { skKey: "free_cast", target: 10 }, { skKey: "spell_breaker", target: 5 }, { skKey: "dispel", target: 5 }, { skKey: "volcano", target: 5 }, { skKey: "deluge", target: 5 }, { skKey: "violent_gale", target: 5 }, { skKey: "land_protector", target: 5 }, { skKey: "dragonology", target: 5 },
      { skKey: "memorize", target: 1 }, { skKey: "health_conversion", target: 5 }, { skKey: "wall_of_fog", target: 1 }, { skKey: "spider_web", target: 1 }, { skKey: "soul_burn", target: 5 },
      { skKey: "elemental_analysis", target: 2 }, { skKey: "spirit_control", target: 4 }, { skKey: "summon_agni", target: 3 }, { skKey: "summon_aqua", target: 3 }, { skKey: "summon_ventus", target: 3 }, { skKey: "summon_tera", target: 3 }, { skKey: "psychic_wave", target: 5 }, { skKey: "diamond_dust", target: 5 }, { skKey: "earth_grave", target: 5 }, { skKey: "varetyr_spear", target: 5 }, { skKey: "striking", target: 5 }, { skKey: "warmer", target: 5 }, { skKey: "elemental_shield", target: 5 },
      { skKey: "magic_book_mastery", target: 10 }, { skKey: "elemental_spirit_mastery", target: 10 }, { skKey: "summon_ardor", target: 1 }, { skKey: "summon_diluvio", target: 1 }, { skKey: "summon_procella", target: 1 }, { skKey: "summon_terremotus", target: 1 }, { skKey: "spell_enchanting", target: 5 }, { skKey: "increasing_activity", target: 5 }, { skKey: "elemental_buster", target: 10 }, { skKey: "conflagration", target: 5 }, { skKey: "diamond_storm", target: 5 }
    ]
  },
  sg_spell_fist: {
    name: "👊 魔拳暗詠流 (自動念咒＋魔力拳元素連打)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "sp_recovery", target: 10 }, { skKey: "fire_bolt", target: 10 }, { skKey: "cold_bolt", target: 10 }, { skKey: "lightning_bolt", target: 10 }, { skKey: "stone_curse", target: 5 }, { skKey: "safety_wall", target: 4 },
      { skKey: "study", target: 10 }, { skKey: "free_cast", target: 10 }, { skKey: "hindsight", target: 10 }, { skKey: "flame_launcher", target: 5 }, { skKey: "frost_weapon", target: 5 }, { skKey: "lightning_loader", target: 5 }, { skKey: "seismic_weapon", target: 5 }, { skKey: "dragonology", target: 5 },
      { skKey: "double_casting", target: 5 }, { skKey: "memorize", target: 1 }, { skKey: "health_conversion", target: 5 }, { skKey: "wall_of_fog", target: 1 },
      { skKey: "spell_fist", target: 10 }, { skKey: "elemental_analysis", target: 2 }, { skKey: "spirit_control", target: 4 }, { skKey: "summon_agni", target: 3 }, { skKey: "summon_ventus", target: 3 }, { skKey: "elemental_shield", target: 5 }, { skKey: "striking", target: 5 }, { skKey: "psychic_wave", target: 5 }, { skKey: "vacuum_extreme", target: 5 },
      { skKey: "magic_book_mastery", target: 10 }, { skKey: "elemental_spirit_mastery", target: 10 }, { skKey: "summon_ardor", target: 1 }, { skKey: "summon_procella", target: 1 }, { skKey: "spell_enchanting", target: 5 }, { skKey: "activity_burn", target: 5 }, { skKey: "elemental_buster", target: 10 }, { skKey: "lightning_land", target: 5 }
    ]
  },
  tk_star_emperor: {
    name: "🥋 跆拳拳聖天帝流 (日月星連段＋天機合一)",
    steps: [
      { skKey: "basic", target: 9 },
      { skKey: "tk_run", target: 10 }, { skKey: "tk_tornado_kick", target: 7 }, { skKey: "tk_tornado_prep", target: 1 }, { skKey: "tk_counter_kick", target: 7 }, { skKey: "tk_counter_prep", target: 1 }, { skKey: "tk_peaceful_break", target: 5 }, { skKey: "tk_happy_break", target: 5 }, { skKey: "tk_katar_shout", target: 5 }, { skKey: "tk_warm_wind", target: 7 }, { skKey: "tk_mission", target: 1 },
      { skKey: "sg_feeling", target: 3 }, { skKey: "sg_hatred", target: 3 }, { skKey: "sg_sun_anger", target: 3 }, { skKey: "sg_moon_anger", target: 3 }, { skKey: "sg_star_anger", target: 3 }, { skKey: "sg_sun_warmth", target: 3 }, { skKey: "sg_moon_warmth", target: 3 }, { skKey: "sg_star_warmth", target: 3 }, { skKey: "sg_star_bless", target: 5 }, { skKey: "sg_demon", target: 10 }, { skKey: "sg_knowledge", target: 9 }, { skKey: "sg_fusion", target: 1 },
      { skKey: "se_universe_stance", target: 3 }, { skKey: "se_flame_kick", target: 7 }, { skKey: "se_solar_burst", target: 10 }, { skKey: "se_sun_brightness", target: 5 }, { skKey: "se_flash_kick", target: 7 }, { skKey: "se_falling_star", target: 10 }, { skKey: "se_star_brightness", target: 5 }, { skKey: "se_emperor_advent", target: 5 }, { skKey: "se_nova_explosion", target: 5 }, { skKey: "se_book_dimension", target: 5 }, { skKey: "se_purify", target: 1 },
      { skKey: "sky_war_book_mastery", target: 10 }, { skKey: "sky_celestial_mastery", target: 10 }, { skKey: "sky_heaven_sun", target: 5 }, { skKey: "sky_dawn_sun", target: 5 }, { skKey: "sky_sky_sun", target: 5 }, { skKey: "sky_heaven_moon", target: 5 }, { skKey: "sky_dawn_moon", target: 5 }, { skKey: "sky_sky_moon", target: 5 }, { skKey: "sky_all_stars", target: 5 }, { skKey: "sky_sky_star", target: 5 }, { skKey: "sky_all_things", target: 10 }, { skKey: "sky_heaven_earth_god", target: 10 }, { skKey: "sky_god_sun", target: 5 }, { skKey: "sky_god_moon", target: 5 }, { skKey: "sky_star_earth_walk", target: 5 }
    ]
  }
};


window.ensureCharAutoSkillCfg = function (c) {

  if (!c) return null;
  if (!c.autoSkillCfg || !Array.isArray(c.autoSkillCfg.steps)) {
    c.autoSkillCfg = {
      enabled: false,
      preset: "",
      steps: [{ skKey: "basic", target: 9 }]
    };
  }
  return c.autoSkillCfg;
};

window.runAutoAllocateSkills = function (idx, silent) {
  try {
    if (typeof state === "undefined" || !Array.isArray(state.chars) || typeof SKILLS === "undefined") return 0;
    const c = state.chars[idx];
    if (!c || (c.skillPts || 0) <= 0) return 0;
    const cfg = window.ensureCharAutoSkillCfg(c);
    if (!cfg || !cfg.enabled || !Array.isArray(cfg.steps) || cfg.steps.length === 0) return 0;
    if (!c.skills) c.skills = {};

    const curTier = JOB_TIER_ORDER[c.job] || 0;
    const isDancerLine = ["dancer", "gypsy", "wanderer", "trouvere"].includes(c.job);
    const SEALED_KEYS = new Set(["teleport", "warp_portal", "ice_wall", "abracadabra"]);

    const canLearnNow = function (skKey) {
      const sk = SKILLS[skKey];
      if (!sk || sk.isQuest || sk.disabledSkill || SEALED_KEYS.has(skKey)) return false;
      if (!sk.jobs || (!sk.jobs.includes("all") && !sk.jobs.includes(c.job))) return false;
      const reqTier = getSkillMinTier(skKey, sk);
      if (curTier < reqTier) return false;
      if (REBIRTH_LOCK_KEYS.includes(skKey) && (!c.isRebirth || curTier < 2)) return false;
      return true;
    };

    const resolveNextSkillToUpgrade = function (targetKey, targetLv, visited) {
      if (visited.has(targetKey) || !canLearnNow(targetKey)) return null;
      visited.add(targetKey);
      const sk = SKILLS[targetKey];
      const capLv = Math.min(sk.max, Math.max(1, parseInt(targetLv, 10) || sk.max));
      if ((c.skills[targetKey] || 0) >= capLv) return null;

      if (sk.req && typeof sk.req === "object") {
        for (const rk in sk.req) {
          const actualRk = (targetKey === "lullaby" && rk === "whistle" && isDancerLine) ? "humming" : rk;
          const needLv = sk.req[rk];
          if ((c.skills[actualRk] || 0) < needLv) {
            const sub = resolveNextSkillToUpgrade(actualRk, needLv, visited);
            if (sub) return sub;
            return null;
          }
        }
      }
      return targetKey;
    };

    let totalSpent = 0;
    let guard = 0;
    while ((c.skillPts || 0) > 0 && guard < 300) {
      guard++;
      let pickedKey = null;
      for (let i = 0; i < cfg.steps.length; i++) {
        const stp = cfg.steps[i];
        if (!stp || !stp.skKey) continue;
        pickedKey = resolveNextSkillToUpgrade(stp.skKey, stp.target, new Set());
        if (pickedKey) break;
      }
      if (!pickedKey) break;
      c.skills[pickedKey] = (c.skills[pickedKey] || 0) + 1;
      c.skillPts -= 1;
      totalSpent += 1;
    }

    if (totalSpent > 0) {
      window.checkAutoQuestSkills(c, idx, true);
      if (idx === (typeof activeIdx !== "undefined" ? activeIdx : 0)) {
        pendingSkills = {};
pendingSkillCost = 0;
}
if (!silent && typeof addLog === "function") {
addLog(idx, "📘 【階段自動點技能】自動投資 " + totalSpent + " 點技能點（剩餘 " + c.skillPts + " 點）！", "log-sys");
}
}
return totalSpent;
} catch (e) {
return 0;
}
};
window.upSkill = function (k) {
try {
const c = state.chars[activeIdx], sk = SKILLS[k];
if (!c || !sk || sk.isQuest) return;
const baseLv = (c.skills && c.skills[k]) || 0, addLv = pendingSkills[k] || 0;
if ((c.skillPts - pendingSkillCost) > 0 && (baseLv + addLv) < sk.max) {
pendingSkills[k] = addLv + 1;
pendingSkillCost += 1;
window.renderSkillPreview();
}
} catch (e) {}
};
window.downSkill = function (k) {
try {
const c = state.chars[activeIdx], sk = SKILLS[k];
if (!c || !sk || sk.isQuest) return;
const addLv = pendingSkills[k] || 0;
if (addLv <= 0) return;
pendingSkills[k] = addLv - 1;
if (pendingSkills[k] <= 0) delete pendingSkills[k];
pendingSkillCost = Math.max(0, pendingSkillCost - 1);

let cascade = true;
const isDancerLine = ["dancer", "gypsy", "wanderer", "trouvere"].includes(c.job);
while (cascade) {
cascade = false;
for (const pk in pendingSkills) {
const pSk = SKILLS[pk];
if (!pSk || !pSk.req) continue;
for (const rk in pSk.req) {
const actualRk = (pk === "lullaby" && rk === "whistle" && isDancerLine) ? "humming" : rk;
const curReqLv = ((c.skills && c.skills[actualRk]) || 0) + (pendingSkills[actualRk] || 0);
if (curReqLv < pSk.req[rk]) {
pendingSkillCost = Math.max(0, pendingSkillCost - pendingSkills[pk]);
delete pendingSkills[pk];
cascade = true;
break;
}
}
}
}
window.renderSkillPreview();
} catch (e) {}
};
window.maxSkill = function (k) {
try {
const c = state.chars[activeIdx], sk = SKILLS[k];
if (!c || !sk || sk.isQuest) return;
const baseLv = (c.skills && c.skills[k]) || 0, addLv = pendingSkills[k] || 0;
const remPts = (c.skillPts || 0) - pendingSkillCost;
const canAdd = Math.min(remPts, sk.max - (baseLv + addLv));
if (canAdd > 0) {
pendingSkills[k] = addLv + canAdd;
pendingSkillCost += canAdd;
window.renderSkillPreview();
}
} catch (e) {}
};

window._confirmSkills = function () {
try {
const c = state.chars[activeIdx];
if (!c) return;
if (!c.skills) c.skills = {};
for (const k in pendingSkills) c.skills[k] = (c.skills[k] || 0) + pendingSkills[k];
c.skillPts -= pendingSkillCost;
pendingSkills = {};
pendingSkillCost = 0;
window.checkAutoQuestSkills(c, activeIdx, false);
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
window.renderSkillPreview();
} catch (e) {}
};
window._cancelSkills = function () {
pendingSkills = {};
pendingSkillCost = 0;
if (typeof renderUI === "function") renderUI();
window.renderSkillPreview();
};
if (typeof doJob === "function" && !doJob._questWrapped) {
const origDoJob = doJob;
doJob = function (nj) {
origDoJob.apply(this, arguments);
const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
if (typeof state !== "undefined" && state.chars && state.chars[idx]) {
if (window.checkAutoQuestSkills(state.chars[idx], idx, false)) {
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
}
}
};
doJob._questWrapped = true;
}
if (typeof renderUI === "function" && !renderUI._skWrapped) {
const origRender = renderUI;
renderUI = function () {
if (typeof state !== "undefined" && Array.isArray(state.chars)) {
state.chars.forEach(function (ch, i) { window.checkAutoQuestSkills(ch, i, false); });
}
origRender.apply(this, arguments);
window.renderSkillPreview();
};
renderUI._skWrapped = true;
}
setTimeout(function () {
if (typeof state !== "undefined" && Array.isArray(state.chars)) {
let changed = false;
state.chars.forEach(function (ch, i) {
if (window.checkAutoQuestSkills(ch, i, true)) changed = true;
});
if (changed && typeof saveAll === "function") saveAll();
}
window.renderSkillPreview();
}, 200);
})();
// ==================== 流氓「抄襲」完整可抄襲技能庫（純六大基本職業一二轉） ====================
window.PLAGIARISM_POOL = {
  "":                   { name: "（尚未記憶技能）",         type: "active",  sp: 20, mult: 1.0 },
  // 普攻被動追擊
  "raging_trifecta":    { name: "抄襲：六合拳(普攻追擊)",   type: "passive", sp: 0,  mult: 3.0 },
  // 劍士／騎士／十字軍系
  "bash":               { name: "抄襲：狂擊",               type: "active",  sp: 15, mult: 3.2 },
  "magnum_break":       { name: "抄襲：怒爆",               type: "active",  sp: 30, mult: 3.0 },
  "bowling_bash":       { name: "抄襲：怪物互擊",           type: "active",  sp: 32, mult: 4.5 },
  "pierce":             { name: "抄襲：連刺攻擊",           type: "active",  sp: 24, mult: 3.6 },
  "brandish_spear":     { name: "抄襲：騎乘攻擊",           type: "active",  sp: 28, mult: 4.0 },
  "holy_cross":         { name: "抄襲：聖十字攻擊",         type: "active",  sp: 22, mult: 3.8 },
  "grand_cross":        { name: "抄襲：聖十字審判",         type: "magic",   sp: 65, mult: 5.3 },
  "shield_boomerang":   { name: "抄襲：迴旋盾擊",           type: "active",  sp: 20, mult: 3.3 },
  // 法師／巫師／賢者系
  "fire_bolt":          { name: "抄襲：火箭術",             type: "magic",   sp: 24, mult: 3.5 },
  "cold_bolt":          { name: "抄襲：冰箭術",             type: "magic",   sp: 24, mult: 3.5 },
  "lightning_bolt":     { name: "抄襲：雷擊術",             type: "magic",   sp: 24, mult: 3.5 },
  "fire_ball":          { name: "抄襲：火球術",             type: "magic",   sp: 25, mult: 3.2 },
  "sight":              { name: "抄襲：火狩",               type: "magic",   sp: 10, mult: 1.8 },
  "napalm_beat":        { name: "抄襲：心靈爆破",           type: "magic",   sp: 18, mult: 2.6 },
  "soul_strike":        { name: "抄襲：聖靈召喚",           type: "magic",   sp: 24, mult: 3.4 },
  "frost_diver":        { name: "抄襲：霜凍之術",           type: "magic",   sp: 25, mult: 2.8 },
  "water_ball":         { name: "抄襲：水球術",             type: "magic",   sp: 35, mult: 4.6 },
  "jupitel_thunder":    { name: "抄襲：雷鳴術",             type: "magic",   sp: 38, mult: 4.3 },
  "storm_gust":         { name: "抄襲：暴風雪",             type: "magic",   sp: 58, mult: 5.2 },
  "meteor_storm":       { name: "抄襲：隕石術",             type: "magic",   sp: 62, mult: 5.4 },
  "lord_of_vermilion":  { name: "抄襲：怒雷強擊",           type: "magic",   sp: 60, mult: 5.1 },
  "earth_spike":        { name: "抄襲：地震術",             type: "magic",   sp: 28, mult: 3.6 },
  "heavens_drive":      { name: "抄襲：崩裂術",             type: "magic",   sp: 34, mult: 3.9 },
  // 弓箭手／獵人／詩舞系
  "double_strafe":      { name: "抄襲：二連矢",             type: "active",  sp: 12, mult: 2.6 },
  "arrow_shower":       { name: "抄襲：箭雨",               type: "active",  sp: 15, mult: 2.3 },
  "charge_arrow":       { name: "抄襲：衝鋒箭",             type: "active",  sp: 15, mult: 2.5 },
  "triple_arrow":       { name: "抄襲：三連矢",             type: "active",  sp: 30, mult: 3.8 },
  "musical_strike":     { name: "抄襲：幻想箭(投擲箭)",     type: "active",  sp: 18, mult: 2.8 },
  // 服事／祭司／武道家系
  "holy_light":         { name: "抄襲：神聖之光",           type: "magic",   sp: 15, mult: 2.5 },
  "heal":               { name: "抄襲：治癒術",             type: "heal",    sp: 25, mult: 2.5 },
  "turn_undead":        { name: "抄襲：轉生術",             type: "magic",   sp: 40, mult: 4.8 },
  "magnus_exorcismus":  { name: "抄襲：十字驅魔攻擊",       type: "magic",   sp: 68, mult: 5.5 },
  "raging_quadruple":   { name: "抄襲：連環全身掌",         type: "active",  sp: 26, mult: 3.9 },
  "investigate":        { name: "抄襲：浸透勁",             type: "active",  sp: 30, mult: 4.4 },
  "finger_offensive":   { name: "抄襲：猛龍誇強(投擲氣彈)", type: "active",  sp: 32, mult: 4.5 },
  // 盜賊／刺客／流氓／商人系
  "envenom":            { name: "抄襲：施毒",               type: "active",  sp: 12, mult: 2.4 },
  "sonic_blow":         { name: "抄襲：音速投擲",           type: "active",  sp: 34, mult: 4.6 },
  "grimtooth":          { name: "抄襲：無影之牙",           type: "active",  sp: 18, mult: 3.1 },
  "venom_splasher":     { name: "抄襲：毒液感染",           type: "active",  sp: 35, mult: 4.7 },
  "back_stab":          { name: "抄襲：背刺",               type: "active",  sp: 24, mult: 4.1 },
  "raid":               { name: "抄襲：潛擊",               type: "active",  sp: 22, mult: 3.5 },
  "mammonite":          { name: "抄襲：金錢攻擊",           type: "active",  sp: 25, mult: 4.2 },
  "cart_revolution":    { name: "抄襲：手推車攻擊",         type: "active",  sp: 22, mult: 3.3 }
};
function syncPlagiarismSkillMeta(c) {
  if (!c || typeof SKILLS === "undefined" || !SKILLS.plagiarized_cast) return;
  const pLv = (c.skills && c.skills.plagiarism) || 0;
  const pool = window.PLAGIARISM_POOL || {};

  const pick1 = (c.plagiarizedSkill && pool[c.plagiarizedSkill]) ? c.plagiarizedSkill : "";
  const info1 = pool[pick1] || pool[""];
  SKILLS.plagiarized_cast.name = info1.name;
  SKILLS.plagiarized_cast.type = info1.type;
  SKILLS.plagiarized_cast.sp = info1.sp;
  SKILLS.plagiarized_cast.mult = info1.mult;
  if (!c.skills) c.skills = {};
  if (pLv > 0 && pick1) c.skills.plagiarized_cast = pLv;
  else delete c.skills.plagiarized_cast;

   if (SKILLS.plagiarized_cast2) {
    const hasPreserve = (c.skills.preserve || 0) > 0;
    const pick2 = (hasPreserve && c.plagiarizedSkill2 && pool[c.plagiarizedSkill2]) ? c.plagiarizedSkill2 : "";
    const info2 = pool[pick2] || pool[""];
    SKILLS.plagiarized_cast2.name = pick2 ? (info2.name + "[副]") : "（副槽未記憶）";
    SKILLS.plagiarized_cast2.type = info2.type;
    SKILLS.plagiarized_cast2.sp = info2.sp;
    SKILLS.plagiarized_cast2.mult = info2.mult;
    if (pLv > 0 && hasPreserve && pick2) c.skills.plagiarized_cast2 = pLv;
    else delete c.skills.plagiarized_cast2;
  }

  if (SKILLS.reproduced_cast) {
    const repLv = (c.skills && c.skills.reproduce) || 0;
    const repPool = window.REPRODUCE_POOL || {};
    const pickRep = (c.reproducedSkill && repPool[c.reproducedSkill]) ? c.reproducedSkill : "";
    const infoRep = repPool[pickRep] || repPool[""];
    SKILLS.reproduced_cast.name = infoRep.name;
    SKILLS.reproduced_cast.type = infoRep.type;
    SKILLS.reproduced_cast.sp = infoRep.sp;
    SKILLS.reproduced_cast.mult = infoRep.mult;
    if (repLv > 0 && pickRep) c.skills.reproduced_cast = repLv;
    else delete c.skills.reproduced_cast;
  }
}

window.REPRODUCE_POOL = {
  "":                   { name: "（尚未繁殖三轉技能）",       type: "active", sp: 60, mult: 1.0 },
  // 盧恩騎士／皇家禁衛隊
  "ignition_break":     { name: "繁殖：致命爆裂",             type: "active", sp: 70, mult: 8.8 },
  "sonic_wave":         { name: "繁殖：音速衝擊波",           type: "active", sp: 55, mult: 7.8 },
  "wind_cutter":        { name: "繁殖：風壓飛刃",             type: "active", sp: 60, mult: 7.4 },
  "overbrand":          { name: "繁殖：支配烙印",             type: "active", sp: 48, mult: 6.2 },
  "genesis_ray":        { name: "繁殖：創世之光",             type: "magic",  sp: 75, mult: 7.2 },
  // 咒術士／妖術師
  "crimson_rock":       { name: "繁殖：碧血隕石",             type: "magic",  sp: 95, mult: 7.2 },
  "chain_lightning":    { name: "繁殖：連鎖電擊",             type: "magic",  sp: 85, mult: 6.9 },
  "jack_frost":         { name: "繁殖：凍僵術",               type: "magic",  sp: 90, mult: 6.8 },
  "earth_strain":       { name: "繁殖：大地扭曲",             type: "magic",  sp: 88, mult: 6.8 },
  "psychic_wave":       { name: "繁殖：超自然波",             type: "magic",  sp: 95, mult: 7.0 },
  "diamond_dust":       { name: "繁殖：鑽石星塵",             type: "magic",  sp: 88, mult: 6.6 },
  "varetyr_spear":      { name: "繁殖：聖槍刺擊",             type: "magic",  sp: 80, mult: 6.5 },
  // 遊俠／宮廷畫師／浪跡舞者
  "arrow_storm":        { name: "繁殖：箭雨風暴",             type: "active", sp: 55, mult: 6.4 },
  "aimed_bolt":         { name: "繁殖：瞄準標靶",             type: "active", sp: 50, mult: 6.4 },
  "severe_rainstorm":   { name: "繁殖：大暴雨",               type: "active", sp: 70, mult: 6.6 },
  "metallic_sound":     { name: "繁殖：重金屬音樂",           type: "magic",  sp: 60, mult: 5.8 },
  // 十字斬首者
  "cross_impact":       { name: "繁殖：十字斬",               type: "active", sp: 55, mult: 7.4 },
  "rolling_cutter":     { name: "繁殖：迴旋刀刃",             type: "active", sp: 40, mult: 5.6 },
  // 大主教／修羅
  "adoramus":           { name: "繁殖：讚美歌",               type: "magic",  sp: 78, mult: 6.8 },
  "judex":              { name: "繁殖：審判",                 type: "magic",  sp: 50, mult: 5.6 },
  "coluceo_heal":       { name: "繁殖：治愈之光",             type: "heal",   sp: 55, mult: 4.5 },
  "tiger_cannon":       { name: "繁殖：虎砲",                 type: "active", sp: 80, mult: 7.0 },
  "sky_net_blow":       { name: "繁殖：天羅地網",             type: "active", sp: 48, mult: 6.1 },
  // 機械工匠／基因學者
  "axe_tornado":        { name: "繁殖：戰斧颶風",             type: "active", sp: 45, mult: 6.0 },
  "arms_cannon":        { name: "繁殖：加農砲",               type: "active", sp: 58, mult: 6.6 },
  "cart_cannon":        { name: "繁殖：手推車加農砲",         type: "active", sp: 52, mult: 6.4 },
  "crazy_weed":         { name: "繁殖：瘋狂野草",             type: "active", sp: 55, mult: 6.4 }
};
	
setInterval(function () {
  if (typeof state !== "undefined" && Array.isArray(state.chars)) {
    const cur = state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0];
    if (cur && ["rogue", "stalker", "shadow_chaser", "abyss_chaser"].includes(cur.job)) syncPlagiarismSkillMeta(cur);
  }
}, 1000);

// ==================== 全職業技能「武器類型需求」說明自動標註系統 ====================
(function attachSkillWeaponDescriptions() {
  const WEAPON_REQ_MAP = {
    // 劍士 / 騎士 / 盧恩龍爵
    sword_mastery: "單手劍 / 短劍",
    dk_weapon_mastery: "雙手劍 / 長矛",
    twohand_mastery: "雙手劍限定",
    twohand_quicken: "雙手劍限定",
    onehand_quicken: "單手劍限定",
    twohand_defending: "雙手劍 / 長矛限定",
    dragonic_pierce: "雙手劍 / 長矛限定",
    parrying: "雙手劍限定",
    counter_attack: "雙手劍限定",
    bowling_bash: "雙手劍 / 單手劍 / 長矛",
    wind_cutter: "雙手劍 / 長矛",
    ignition_break: "雙手劍 / 長矛",
    storm_slash: "雙手劍 / 長矛",
    hack_and_slasher: "雙手劍 / 單手劍 / 長矛",
    spear_mastery: "長矛限定",
    pierce: "長矛限定",
    stabbing: "長矛限定",
    spear_boomerang: "長矛限定",
    brandish_spear: "長矛限定（需騎乘大嘴鳥）",
    spiral_pierce: "長矛 / 單手劍",
    head_crush: "長矛 / 單手劍 / 雙手劍",
    joint_beat: "長矛限定",
    phantom_thrust: "長矛限定",
    hundred_spear: "長矛限定",
    cannon_spear: "長矛限定",
    pinpoint_attack: "長矛限定",
    charging_pierce: "長矛限定",
    madness_crusher: "雙手劍 / 長矛",
    bash: "近戰武器通用（空手/弓/樂器/鞭子除外）",
    magnum_break: "近戰武器通用（空手/弓/樂器/鞭子除外）",
    charge_attack: "近戰武器通用",
    aura_blade: "近戰武器通用",
    enchant_blade: "單手劍 / 雙手劍 / 短劍",
    sonic_wave: "單手劍 / 雙手劍 / 長矛",
    servant_weapon: "單手劍 / 雙手劍 / 長矛",
    dragon_breath: "全武器通用（需駕馭魔導龍）",
    dragon_breath_water: "全武器通用（需駕馭魔導龍）",
    dragonic_aura: "全武器通用（需駕馭魔導龍）",

    // 十字軍 / 聖殿十字軍 / 皇家禁衛隊 / 帝國聖衛軍
    auto_guard: "單手武器＋盾牌限定",
    shield_charge: "單手武器＋盾牌限定",
    shield_boomerang: "單手武器＋盾牌限定",
    reflect_shield: "單手武器＋盾牌限定",
    defender: "單手武器＋盾牌限定",
    shield_chain: "單手武器＋盾牌限定",
    shield_press: "單手武器＋盾牌限定",
    shield_spell: "單手武器＋盾牌限定",
    shield_shooting: "單手武器＋盾牌限定",
    spear_quicken: "長矛限定",
    holy_cross: "長矛 / 單手劍",
    grand_cross: "長矛 / 單手劍 / 鈍器",
    martyr_reckoning: "長矛 / 單手劍",
    banishing_point: "長矛限定",
    overbrand: "長矛限定",
    moon_slasher: "長矛 / 單手劍",
    earth_drive: "單手武器＋盾牌限定",
    exceed_break: "長矛限定",
    rage_burst: "長矛限定",
    hesperus_lit: "長矛限定",
    shield_destroy: "長矛 / 單手武器＋盾牌",
    guard_stance: "單手武器＋盾牌限定",
    rebound_shield: "單手武器＋盾牌限定",
    over_slash: "長矛 / 單手劍",
    overslash_step: "長矛 / 單手劍",
    imperial_cross: "長矛 / 單手劍",
    radiant_spear: "長矛限定",

    // 法師 / 巫師 / 賢者 / 咒術士 / 妖術師 / 大魔導士 / 元素支配者
    two_hand_staff_m: "雙手杖限定",
    magic_book_mastery: "魔導書限定",
    spell_fist: "魔導書 / 法杖",
    double_casting: "魔導書 / 法杖 / 短劍",

    // 弓箭手 / 獵人 / 神射手 / 遊俠 / 風鷹師
    double_strafe: "弓限定",
    arrow_shower: "弓限定",
    charge_arrow: "弓限定",
    triple_arrow: "弓限定",
    sharp_shooting: "弓限定",
    focused_arrow_strike: "弓限定",
    arrow_storm: "弓限定",
    aimed_bolt: "弓限定",
    crescive_bolt: "弓限定",
    gale_storm: "弓限定",
    blitz_beat: "全武器通用（需馴鷹）",
    falcon_assault: "全武器通用（需馴鷹）",
    tooth_of_warg: "全武器通用（需馴狼）",
    warg_strike: "全武器通用（需馴狼）",
    warg_bite: "全武器通用（需馴狼）",
    hawk_mastery: "全武器通用（需馴鷹）",
    calamity_gale: "弓限定",
    wild_walk: "全武器通用",
    warg_dash: "全武器通用（需騎狼）",
    gale_mark: "弓限定",
    hawk_boomerang: "全武器通用（需馴鷹）",
    hawk_rush: "全武器通用（需馴鷹）",

    // 詩人 / 舞孃 / 藝人 / 舞姬 / 宮廷畫師 / 浪跡舞者 / 吟遊詩人 / 絢麗舞者
    musical_strike: "樂器 / 鞭子限定",
    longing_for_freedom: "樂器 / 鞭子限定",
    hermode_wand: "樂器 / 鞭子限定（需雙人合奏）",
    slinging_arrow: "鞭子限定",
    scream: "鞭子限定",
    frost_joke: "樂器限定",
    arrow_vulcan: "樂器 / 鞭子限定",
    metallic_sound: "樂器 / 鞭子限定",
    sound_of_destruction: "樂器 / 鞭子限定",
    reverberation: "樂器 / 鞭子限定",
    dominion_impulse: "鞭子限定",
    severe_rainstorm: "弓 / 樂器 / 鞭子",
    sound_blend: "樂器 / 鞭子限定",
    rhythm_shooting: "弓 / 樂器 / 鞭子",
    rose_blossom: "弓 / 樂器 / 鞭子",
    metallic_fury: "樂器 / 鞭子限定",
    gaia_rhapsody: "鞭子限定",
    evening_serenade: "鞭子限定",
    enchanting_dance: "鞭子限定",

    // 盜賊 / 刺客 / 十字刺客 / 十字斬首者 / 十字影武
    double_attack: "短劍限定",
    katar_mastery: "拳刃限定",
    adv_katar_mastery: "拳刃限定",
    sonic_blow: "拳刃限定",
    grimtooth: "拳刃限定",
    rolling_cutter: "拳刃限定",
    cross_ripper_slasher: "拳刃限定",
    impact_crater: "拳刃限定",
    shadow_dance: "拳刃 / 雙刀短劍",
    shadow_strike: "拳刃 / 雙刀短劍",
    cross_impact: "拳刃 / 雙刀短劍",
    eternal_slash: "拳刃 / 雙刀短劍",
    back_stab: "短劍 / 單手劍 / 拳刃",
    envenom: "短劍 / 單手劍 / 拳刃",
    venom_splasher: "短劍 / 單手劍 / 拳刃",
    meteor_assault_sin: "短劍 / 單手劍 / 拳刃",
    soul_destroyer: "短劍 / 單手劍 / 拳刃",
    savage_impact: "拳刃 / 雙刀短劍",
    shadow_stab: "拳刃 / 雙刀短劍",
    dancing_knife: "拳刃 / 雙刀短劍",
    weapon_crush: "拳刃 / 雙刀短劍",
    poison_buster: "拳刃 / 雙刀短劍",

    // 流氓 / 神行太保 / 魅影追蹤者 / 深淵追跡者
    rogue_sword_mastery: "短劍 / 單手劍",
    rogue_vultures_eye: "弓限定",
    rogue_double_strafe: "弓限定",
    sightless_mind: "短劍 / 單手劍 / 弓",
    intimidate: "短劍 / 單手劍 / 弓",
    dagger_bow_mastery: "短劍 / 弓",
    magic_sword_mastery: "短劍 / 單手劍",
    triangle_shot: "弓限定",
    chain_reaction_shot: "弓限定",
    frenzy_shot: "弓限定",
    abyss_dagger: "短劍 / 單手劍",
    deft_stab: "短劍 / 單手劍",
    fatal_menace: "短劍 / 單手劍",
    abyss_square: "短劍 / 單手劍",
    hit_and_run: "短劍 / 單手劍",
    chase_break: "短劍 / 單手劍",
    unlucky_rush: "短劍 / 單手劍",
    chasing_shot: "弓限定",
    from_the_abyss: "短劍 / 單手劍 / 弓",
    omega_abyss_strike: "短劍 / 單手劍 / 弓",

    // 服事 / 祭司 / 神官 / 大主教 / 樞機主教
    mace_mastery: "鈍器 / 魔導書",
    mace_book_mastery: "鈍器 / 魔導書",
    duple_light: "鈍器 / 魔導書 / 法杖",
    effligo: "鈍器 / 魔導書",

    // 武道家 / 武術宗師 / 修羅 / 聖裁者
    iron_fists: "空手 / 拳套限定",
    finger_offensive: "空手 / 拳套 / 鈍器",
    asura_strike: "空手 / 拳套 / 鈍器",
    guillotine_fist: "空手 / 拳套 / 鈍器",
    palm_push_strike: "空手 / 拳套 / 鈍器",
    tiger_cannon: "空手 / 拳套 / 鈍器",
    gate_of_hell: "空手 / 拳套 / 鈍器",
    sky_net_blow: "空手 / 拳套 / 鈍器",
    earth_shaker: "空手 / 拳套 / 鈍器",
    rampage_blaster: "空手 / 拳套 / 鈍器",
    flash_combo: "空手 / 拳套 / 鈍器",
    oleo_bullet: "空手 / 拳套 / 鈍器",
    explosion_blaster: "空手 / 拳套 / 鈍器",
    massive_flame_blaster: "空手 / 拳套 / 鈍器",
    judgement_cross: "空手 / 拳套 / 鈍器",

    // 商人 / 鐵匠 / 神工匠 / 機械工匠 / 機甲神匠
    axe_mastery: "單手斧 / 雙手斧 / 鈍器",
    two_hand_axe_def: "雙手斧 / 單手斧 / 鈍器",
    axe_tornado: "單手斧 / 雙手斧 / 鈍器",
    axe_stomp: "單手斧 / 雙手斧 / 鈍器",
    mighty_smash: "單手斧 / 雙手斧 / 鈍器",
    cart_revolution: "全武器通用（需裝備手推車）",
    cart_termination: "全武器通用（需裝備手推車）",
    cart_cannon: "全武器通用（需裝備手推車）",
    cart_tornado: "全武器通用（需裝備手推車）",
    arm_cannon: "全武器通用（需魔導機甲）",
    knuckle_boost: "全武器通用（需魔導機甲）",
    vulcan_arm: "全武器通用（需魔導機甲）",
    spark_blaster: "全武器通用（需魔導機甲）",
    triple_laser: "全武器通用（需魔導機甲）"
  };

  function applyWeaponTags() {
    if (typeof SKILLS === "undefined") return;
    Object.keys(SKILLS).forEach(function (k) {
      const sk = SKILLS[k];
      if (!sk || typeof sk.desc !== "string" || sk.desc.includes("武器需求：")) return;
      const TRAP_OR_NON_STAFF_MAGIC = new Set([
        "land_mine", "freezing_trap", "sandman", "shockwave_trap", "blast_mine", "claymore_trap",
        "firing_trap", "icebound_trap", "deep_blind_trap", "solid_trap", "swift_trap", "flame_trap",
        "venom_splasher", "poison_smoke", "abyss_square", "abyss_flame", "omega_abyss_strike",
        "lava_flow", "demonic_fire", "mystery_powder", "acidified_zone",
        "grand_cross", "genesis_ray", "cross_rain", "judgement_cross",
        "frost_joke", "tarot_card", "metallic_sound", "reverberation", "dominion_impulse",
        "reverberation_b", "sound_of_destruction", "sound_blend", "metallic_fury"
      ]);
      let wReq = WEAPON_REQ_MAP[k];
      if (!wReq) {
        if (TRAP_OR_NON_STAFF_MAGIC.has(k) || /陷阱|炸彈|孢子|火焰|強酸|粉末|音波|樂|舞|夜曲|鎮魂/.test(sk.name || "")) {
          wReq = "全武器通用";
        } else if (sk.type === "magic" || sk.type === "heal") {
          wReq = "全武器通用（法杖/魔導書效果最佳）";
        } else {
          wReq = "全武器通用";
        }
      }

      sk.desc = sk.desc + " ｜ 🗡️ 武器需求：" + wReq;
    });
  }

  setTimeout(applyWeaponTags, 200);
  setTimeout(applyWeaponTags, 1500);
})();


// ==================== 弓與箭矢嚴格連動系統（真實消耗支數 ＋ 沒箭自動扣金幣買箭筒） ====================
(function installBowArrowStrictGuard() {
  function isBowItem(eq) {
    if (!eq || !eq.dbId || typeof EQ_DB === "undefined") return false;
    const db = EQ_DB.find(function (e) { return e.id === eq.dbId; });
    return !!(db && db.slot === "weapon" && /弓|弩/.test(db.name || ""));
  }

  function ensureArrowStore() {
    if (typeof state === "undefined" || !state) return {};
    if (!state.arrows || typeof state.arrows !== "object") state.arrows = {};
    return state.arrows;
  }

  function getArrowStock(arrowId) {
    const store = ensureArrowStore();
    return Math.max(0, Math.floor(store[arrowId] || 0));
  }

  function tryAutoRefillArrow(c, arrowObj) {
    if (!c || !arrowObj || typeof state === "undefined") return false;
    const autoBuyOn = !c.botCfg || c.botCfg.autoBuyArrow !== false;
    if (!autoBuyOn) return false;
    const hasMerc = Array.isArray(state.chars) && state.chars.some(function (m) {
      return m && ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"].includes(m.job);
    });
    const cost = Math.floor((arrowObj.price || 500) * (hasMerc ? 0.8 : 1.0));
    if ((state.zeny || 0) < cost) return false;
    state.zeny -= cost;
    const store = ensureArrowStore();
    const addQty = arrowObj.packQty || 500;
    store[arrowObj.id] = (store[arrowObj.id] || 0) + addQty;
    return { cost: cost, qty: addQty };
  }

  function getEquippedArrowObj(c) {
    if (!c || !c.equippedArrowId || !Array.isArray(window.ARROW_DB)) return null;
    const ar = window.ARROW_DB.find(function (a) { return a.id === c.equippedArrowId; }) || null;
    if (!ar) return null;
    if (getArrowStock(ar.id) <= 0) {
      const refilled = tryAutoRefillArrow(c, ar);
      if (!refilled) return null;
    }
    return ar;
  }

  window.getBowArrowCombatState = function (c) {
    const rHand = c && c.equip && c.equip.r_hand;
    const hasBow = isBowItem(rHand);
    const hasSelectedArrow = !!(c && c.equippedArrowId);
    const arrowObj = getEquippedArrowObj(c);
    if (hasBow && !arrowObj) return { ok: false, reason: hasSelectedArrow ? "EMPTY_ARROW" : "NO_ARROW" };
    if (!hasBow && hasSelectedArrow) return { ok: false, reason: "ARROW_WITHOUT_BOW" };
    return { ok: true, hasBow: hasBow, arrow: arrowObj };
  };

  if (typeof getStats === "function" && !getStats._arrowPatched) {
    const origGetStatsArrow = getStats;
    getStats = function (c) {
      const st = origGetStatsArrow(c);
      try {
        const ba = window.getBowArrowCombatState(c);
        if (ba.ok && ba.hasBow && ba.arrow) {
          st.atk += (ba.arrow.atk || 0);
        }
      } catch (e) {}
      return st;
    };
    getStats._arrowPatched = true;
  }

  if (typeof addLog === "function" && !addLog._arrowGuardPatched) {
    const prevAddLogArrow = addLog;
    addLog = function (idx, msg, cls) {
      try {
        const c = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[idx] : null;
        const mob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
        if (c && typeof msg === "string" && (msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成")) {
          const rHand = c.equip && c.equip.r_hand;
          const hasBow = isBowItem(rHand);
          const selId = c.equippedArrowId || "";
          const arDef = Array.isArray(window.ARROW_DB) ? window.ARROW_DB.find(function (a) { return a.id === selId; }) : null;

          if (!hasBow && selId) {
            const mDmg = msg.match(/造成 (\d+)/);
            if (mDmg && mob) mob.curHp += parseInt(mDmg[1], 10);
            const now = Date.now();
            if (!c._arrowWarnNoBow || now - c._arrowWarnNoBow > 6000) {
              c._arrowWarnNoBow = now;
              return prevAddLogArrow(idx, "🏹 ⚠️ 【無法攻擊】左手裝備了箭矢但右手沒有拿弓（請裝備弓或卸下箭矢）！", "log-dmg");
            }
            return;
          }

          if (hasBow) {
            let needArrows = 1;
            if (msg.includes("二連矢")) needArrows = 2;
            else if (msg.includes("箭雨") || msg.includes("大暴雨") || msg.includes("疾風暴風雨")) needArrows = 5;

            if (!arDef) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg && mob) mob.curHp += parseInt(mDmg[1], 10);
              const now = Date.now();
              if (!c._arrowWarnNone || now - c._arrowWarnNone > 6000) {
                c._arrowWarnNone = now;
                return prevAddLogArrow(idx, "🏹 ⚠️ 【無法攻擊】裝備了弓但左手尚未選擇箭矢（請至裝備欄左手格選擇箭矢）！", "log-dmg");
              }
              return;
            }

            let curStock = getArrowStock(arDef.id);
            let refillNotice = "";
            if (curStock < needArrows) {
              const refilled = tryAutoRefillArrow(c, arDef);
              if (refilled) {
                curStock = getArrowStock(arDef.id);
                refillNotice = "🏹 箭矢用盡！自動扣 " + refilled.cost + " Zeny 補購【" + arDef.name + "】+" + refilled.qty + " 支！";
              } else {
                const mDmg = msg.match(/造成 (\d+)/);
                if (mDmg && mob) mob.curHp += parseInt(mDmg[1], 10);
                const now = Date.now();
                if (!c._arrowWarnEmpty || now - c._arrowWarnEmpty > 6000) {
                  c._arrowWarnEmpty = now;
                  return prevAddLogArrow(idx, "🏹 ⚠️ 【箭矢耗盡無法攻擊】【" + arDef.name + "】已用完（請至道具商人購買箭矢筒或開啟自動買箭）！", "log-dmg");
                }
                return;
              }
            }

            const store = ensureArrowStore();
            store[arDef.id] = Math.max(0, curStock - needArrows);
            if (refillNotice) prevAddLogArrow(idx, refillNotice, "log-sys");

            if (mob) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const baseD = parseInt(mDmg[1], 10);
                const el = arDef.elem;
                const mName = mob.name || "";
                let elemMult = 0;
                if (el === "聖" && /殭屍|骷髏|木乃伊|吸血鬼|惡魔|幽靈|死靈|暗黑|巴風特|德古拉|俄賽里斯|腐屍|邪骸|鬼女|鬼火|妖道|闇●|黑暗/.test(mName)) elemMult = 0.35;
                else if (el === "火" && /地|土|木|草|波利|殭屍|骷髏|木乃伊|蟲|植物|蜂|蝶/.test(mName)) elemMult = 0.30;
                else if (el === "水" && /火|炎|烈焰|熔岩|九尾|火蜥蜴|伊夫利特/.test(mName)) elemMult = 0.30;
                else if (el === "風" && /水|冰|海|魚|蟹|蛙|人魚|海神|烏賊/.test(mName)) elemMult = 0.30;
                else if (el === "地" && /風|雷|鳥|鷹|蜂|蝶|蜻蜓|獅鷲/.test(mName)) elemMult = 0.30;
                else if (el === "念" && /幽靈|念|暗黑|邪骸|死靈|夢魘|闇●/.test(mName)) elemMult = 0.35;
                if (elemMult > 0) {
                  mob.curHp -= Math.floor(baseD * elemMult);
                }
              }
            }
          }
        }
      } catch (e) {}
      return prevAddLogArrow(idx, msg, cls);
    };
    addLog._arrowGuardPatched = true;
  }

  // ==================== 範圍技「怪群數量門檻」與「單怪最多 N 次」自動施法攔截 ====================
  if (typeof addLog === "function" && !addLog._aoeMinMobPatched) {
    const prevAddLogAoeMin = addLog;
    addLog = function (idx, msg, cls) {
      try {
        const c = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[idx] : null;
        const mob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
        if (c && mob && typeof msg === "string" && msg.includes("施放") && msg.includes("造成") && !msg.includes("🔗【條件連續技】") && Array.isArray(c.skillRules) && typeof SKILLS !== "undefined") {
          const ruleIdx = c.skillRules.findIndex(function (r) {
            if (!r || !r.enabled || !r.skKey || !SKILLS[r.skKey]) return false;
            return msg.includes("《" + SKILLS[r.skKey].name + "》") || msg.includes("【" + SKILLS[r.skKey].name + "】");
          });
          const matchedRule = ruleIdx >= 0 ? c.skillRules[ruleIdx] : null;
          if (matchedRule) {
            const failMobCnt = typeof window.isSkillRuleMobCountReady === "function" && !window.isSkillRuleMobCountReady(c, matchedRule, mob);
            const failCastCap = typeof window.canCastRuleOnMob === "function" && !window.canCastRuleOnMob(idx, matchedRule, ruleIdx, mob);
            if (failMobCnt || failCastCap) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) mob.curHp += parseInt(mDmg[1], 10);
              const skDef = SKILLS[matchedRule.skKey];
              if (skDef && typeof getStats === "function") {
                const stRefund = getStats(c);
                const cLv = Math.max(1, Number(matchedRule.lv) || 1);
                const manaMult = 1 - ((c.skills && c.skills.mana_recharge) || 0) * 0.04;
                const spRefund = Math.max(5, Math.floor((skDef.sp || 15) * (0.4 + cLv * 0.08) * manaMult));
                c.sp = Math.min(stRefund.maxSp || 50, (c.sp || 0) + spRefund);
              }
              return;
            }
            if (typeof window.recordRuleCastOnMob === "function") {
              window.recordRuleCastOnMob(idx, matchedRule, ruleIdx, mob);
            }
          }
        }
      } catch (e) {}
      return prevAddLogAoeMin(idx, msg, cls);
    };
    addLog._aoeMinMobPatched = true;
  }

})();

	
