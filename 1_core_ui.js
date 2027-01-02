/**
 * 1_core_ui.js - 三主分頁、Alt+Q/A經典面板、角色立繪、隊伍編制、戰鬥策略、自動施放規則器、華爾基里轉生、道具商人與自動清白裝
 */
(function () {
  'use strict';

  function mk(t, s, txt) {
    const e = document.createElement(t);
    if (s) e.style.cssText = s;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }

  // ==================== 一、12 人分隊編制與隊長跟隨系統 ====================
  function ensurePartyData() {
    try {
      if (typeof state === "undefined" || !state.chars) return;
      if (!state.partyLeaders) state.partyLeaders = { 1: 0, 2: -1, 3: -1, 4: -1 };
      if (typeof state.autoFollowLeader === "undefined") state.autoFollowLeader = true;
      state.chars.forEach(function (c) {
        if (typeof c.partyId === "undefined") c.partyId = 1;
      });
    } catch (e) {}
  }

  window._followPartyLeader = function (pId, silent) {
    try {
      ensurePartyData();
      const targetParty = pId || state.chars[activeIdx].partyId || 1;
      if (targetParty === 0) {
        if (!silent) alert("目前角色為「單練模式」，請先加入第 1~4 隊！");
        return;
      }
      let leaderIdx = state.partyLeaders[targetParty];
      if (leaderIdx === undefined || leaderIdx < 0 || !state.chars[leaderIdx] || state.chars[leaderIdx].partyId !== targetParty) {
        leaderIdx = state.chars.findIndex(function (c) { return c.partyId === targetParty; });
        state.partyLeaders[targetParty] = leaderIdx;
      }
      if (leaderIdx < 0) return;

      const leader = state.chars[leaderIdx];
      const targetMap = leader.map;
      let movedCount = 0;

      state.chars.forEach(function (c, idx) {
        if (c.partyId === targetParty && idx !== leaderIdx) {
          if (c.map !== targetMap) {
            c.map = targetMap;
            if (typeof mobs !== "undefined") mobs[idx] = null;
            movedCount++;
          }
        }
      });

      if (typeof saveAll === "function") saveAll(true);
      if (typeof renderUI === "function") renderUI();
      if (!silent && typeof addLog === "function") {
        const mapName = (typeof MAPS !== "undefined" && MAPS[targetMap]) ? MAPS[targetMap].name : targetMap;
        addLog(activeIdx, "🚩 【第 " + targetParty + " 隊】共 " + movedCount + " 名隊員已跟隨隊長【" + leader.name + "】前往【" + mapName + "】！", "log-sys");
      }
    } catch (e) {}
  };

  window._setAsPartyLeader = function () {
    try {
      ensurePartyData();
      const c = state.chars[activeIdx];
      if (!c || (c.partyId || 0) <= 0) return;
      state.partyLeaders[c.partyId] = activeIdx;
      const bar = document.getElementById("ro-multi-party-bar");
      if (bar) bar.dataset.lastSig = "";
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
    } catch (e) {}
  };

  window._setPartyDirective = function (modeVal) {
    try {
      ensurePartyData();
      if (!modeVal || typeof state === "undefined" || !Array.isArray(state.chars)) return;
      const cur = state.chars[activeIdx];
      if (!cur) return;
      const pid = cur.partyId || 0;
      if (pid <= 0 || state.partyLeaders[pid] !== activeIdx) return;
      const targets = state.chars.filter(function (m) { return m && m.partyId === pid; });
      if (!state.partyDirectives) state.partyDirectives = {};
      state.partyDirectives[pid] = modeVal;

      targets.forEach(function (m) {

        const idx = state.chars.indexOf(m);
        if (!m.botCfg) m.botCfg = {};
        const actualMode = (modeVal === "focus" && idx === activeIdx) ? "solo" : modeVal;
        m.botCfg.combatMode = actualMode;
        m.combatMode = actualMode;
        if (actualMode === "support" && typeof stopChar === "function" && idx >= 0) stopChar(idx);
        if ((actualMode === "focus" || actualMode === "solo") && typeof startChar === "function" && idx >= 0) startChar(idx);
      });

      if (typeof applyCombatModeRules === "function") applyCombatModeRules();
      lastBotPanelIdx = -1;
      stagedBotDraft = null;
      const bar = document.getElementById("ro-multi-party-bar");
      if (bar) bar.dataset.lastSig = "";
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();

      const labelMap = {
        solo: "⚔️ 各打各的 (自由練功)",
        focus: "🎯 集中打 (全隊集火隊長目標)",
        support: "💚 專心補助 (全隊只放自動技能)"
      };
      if (typeof addLog === "function") {
        addLog(activeIdx, "🧭 【" + (pid > 0 ? ("第 " + pid + " 隊") : "單練") + "】隊伍方針已套用為【" + (labelMap[modeVal] || modeVal) + "】（共 " + targets.length + " 人，可再單獨調整個別隊員）！", "log-sys");
      }
    } catch (e) {}
  };

  window._setSingleCharCombatMode = function (modeVal) {
    try {
      if (!modeVal || typeof state === "undefined" || !Array.isArray(state.chars)) return;
      const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
      const ch = state.chars[idx];
      if (!ch) return;
      if (!ch.botCfg) ch.botCfg = {};
      ch.botCfg.combatMode = modeVal;
      ch.combatMode = modeVal;
      if (modeVal === "support" && typeof stopChar === "function") stopChar(idx);
      if ((modeVal === "focus" || modeVal === "solo") && typeof startChar === "function") startChar(idx);
      if (typeof applyCombatModeRules === "function") applyCombatModeRules();
      lastBotPanelIdx = -1;
      stagedBotDraft = null;
      const bar = document.getElementById("ro-multi-party-bar");
      if (bar) bar.dataset.lastSig = "";
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
    } catch (e) {}
  };

  window._resetSingleChar = function () {
    try {
      const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
      const c = state.chars[idx];
      if (!c) return;
      const jobTitle = (typeof JOBS !== "undefined" && JOBS[c.job]) ? JOBS[c.job].name : c.job;
      if (!confirm("🔄 第一次確認：\n確定要將【" + c.name + "】(Lv." + (c.baseLv || 1) + " " + jobTitle + ") 重置回初心者 Base Lv.1 / Job Lv.1 嗎？\n（身上穿戴的裝備會自動安全卸下放回共用倉庫，Zeny 與倉庫道具全部保留）")) return;
      if (!confirm("⚠️ 第二次防呆確認（無法復原）：\n重置後【" + c.name + "】的等級、素質、已學技能、自動施放規則" + (c.isRebirth ? "以及【華爾基里轉生狀態】" : "") + "將全部歸零重新開始！\n確定要執行重置嗎？")) return;

      if (typeof stopChar === "function") stopChar(idx);
      if (c.equip && typeof unequipSlot === "function") {
        Object.keys(c.equip).forEach(function (sl) {
          if (c.equip[sl]) unequipSlot(sl);
        });
      }
      c.job = "novice";
      c.baseLv = 1;
      c.baseExp = 0;
      c.jobLv = 1;
      c.jobExp = 0;
      c.stats = { STR: 1, AGI: 1, VIT: 1, INT: 1, DEX: 1, LUK: 1 };
      if (c.autoStatCfg) c.autoStatCfg.enabled = false;
      c.statPts = 48;
      c.skills = {};
      c.skillPts = 0;
      c.isRebirth = false;
      delete c.rebirthFrom;
      delete c.plagiarizedSkill;
      delete c.plagiarizedSkill2;
      delete c.reproducedSkill;
      c.activeBuffs = {};
      c.skillRules = [];
      c._deadUntil = 0;
      c._deathStreak = 0;
      const st = typeof getStats === "function" ? getStats(c) : c;
      c.hp = st.maxHp || 100;
      c.sp = st.maxSp || 50;
       const win = document.getElementById("ro-classic-mid-win");
      if (win) win.dataset.lastSig = "";
      if (c.autoSkillCfg) c.autoSkillCfg.enabled = false;
      if (typeof addLog === "function") addLog(idx, "🔄 【" + c.name + "】已單獨重置回初心者 Lv.1（裝備已自動卸下至倉庫）！", "log-sys");
      if (typeof saveAll === "function") saveAll(true);
      if (typeof renderUI === "function") renderUI();
      if (typeof window.renderAutoSkillBuilderPanel === "function") window.renderAutoSkillBuilderPanel();
      if (typeof window.renderSkillPreview === "function") window.renderSkillPreview();

    } catch (e) {}

  };

  function getResetWashCost(c) {
    const tier = (c && typeof JOBS !== "undefined" && JOBS[c.job]) ? (JOBS[c.job].tier || 0) : 0;
    let base = 100000;
    if (tier === 2) base = 1000000;
    else if (tier === 3) base = 10000000;
    else if (tier >= 4) base = 50000000;
    const disc = (typeof hasMerchantDiscount === "function" && hasMerchantDiscount()) ? 0.8 : 1.0;
    return Math.floor(base * disc);
  }

  window._resetCharStatsOnly = function () {
    try {
      const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
      const c = state.chars[idx];
      if (!c) return;
      const stats = c.stats || { STR: 1, AGI: 1, VIT: 1, INT: 1, DEX: 1, LUK: 1 };
      let refundPts = 0;
      const cap = typeof window.getMaxStatCap === "function" ? window.getMaxStatCap(c) : 130;
      ["STR", "AGI", "VIT", "INT", "DEX", "LUK"].forEach(function (k) {
        const cur = stats[k] || 1;
        for (let v = 1; v < cur; v++) {
          refundPts += typeof window.getStatCost === "function" ? window.getStatCost(v, cap) : (Math.floor((v - 1) / 10) + 2);
        }
      });
      if (refundPts <= 0) {
        alert("目前所有素質皆為初始值 1，無需重置！");
        return;
      }
      const cost = getResetWashCost(c);
      if ((state.zeny || 0) < cost) {
        alert("Zeny 不足！目前階級點數重置需要 " + cost.toLocaleString() + " Zeny（持有 " + (state.zeny || 0).toLocaleString() + "z）。");
        return;
      }
      if (!confirm("🔄 【點數重置】確認：\n確定花費 " + cost.toLocaleString() + " Zeny 將【" + c.name + "】的所有素質歸 1 嗎？\n（將完整退還 " + refundPts + " 點素質點，並自動暫停「升級依序自動配點」以便重新規劃）")) return;

      state.zeny -= cost;
      c.stats = { STR: 1, AGI: 1, VIT: 1, INT: 1, DEX: 1, LUK: 1 };
      c.statPts = (c.statPts || 0) + refundPts;
      if (c.autoStatCfg) c.autoStatCfg.enabled = false;
      if (typeof window._cancelStats === "function") window._cancelStats();
      const st = typeof getStats === "function" ? getStats(c) : c;
      c.hp = Math.min(c.hp || st.maxHp, st.maxHp || 100);
      c.sp = Math.min(c.sp || st.maxSp, st.maxSp || 50);

      const win = document.getElementById("ro-classic-mid-win");
      if (win) win.dataset.lastSig = "";
      if (typeof addLog === "function") addLog(idx, "🔄 【" + c.name + "】花費 " + cost.toLocaleString() + "z 完成點數重置，退還 " + refundPts + " 點素質點！", "log-sys");
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
    } catch (e) {}
  };

  window._resetCharSkillsOnly = function () {
    try {
      const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
      const c = state.chars[idx];
      if (!c) return;
      const skMap = c.skills || {};
      let refundSk = 0;
      const keepSkills = {};
      Object.keys(skMap).forEach(function (k) {
        const lv = skMap[k] || 0;
        if (lv <= 0) return;
        const skDef = (typeof SKILLS !== "undefined") ? SKILLS[k] : null;
        if (skDef && skDef.isQuest) {
          keepSkills[k] = lv;
        } else if (k !== "plagiarized_cast" && k !== "plagiarized_cast2" && k !== "reproduced_cast") {
          refundSk += lv;
        }
      });
      if (refundSk <= 0) {
        alert("目前沒有已分配的可重置技能點數（任務技不會被重置）！");
        return;
      }
      const cost = getResetWashCost(c);
      if ((state.zeny || 0) < cost) {
        alert("Zeny 不足！目前階級技能重置需要 " + cost.toLocaleString() + " Zeny（持有 " + (state.zeny || 0).toLocaleString() + "z）。");
        return;
      }
      if (!confirm("🔄 【技能重置】確認：\n確定花費 " + cost.toLocaleString() + " Zeny 將【" + c.name + "】的已學技能全部歸零嗎？\n（將完整退還 " + refundSk + " 點技能點，任務習得技能與抄襲記憶會完整保留）")) return;

      state.zeny -= cost;
      c.skills = keepSkills;
      c.skillPts = (c.skillPts || 0) + refundSk;
      c.activeBuffs = {};
      if (typeof window._cancelSkills === "function") window._cancelSkills();
      if (typeof window.checkAutoQuestSkills === "function") window.checkAutoQuestSkills(c, idx, true);

      if (typeof addLog === "function") addLog(idx, "🔄 【" + c.name + "】花費 " + cost.toLocaleString() + "z 完成技能重置，退還 " + refundSk + " 點技能點！", "log-sys");
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      if (typeof window.renderSkillPreview === "function") window.renderSkillPreview();
    } catch (e) {}
  };
   window._changeCharParty = function (newPid) {

    try {
      ensurePartyData();
      const pid = parseInt(newPid, 10);
      const c = state.chars[activeIdx];
      const oldPid = c.partyId;
      c.partyId = pid;

      if (oldPid > 0 && state.partyLeaders[oldPid] === activeIdx) {
        state.partyLeaders[oldPid] = state.chars.findIndex(function (m) { return m.partyId === oldPid; });
      }
      if (pid > 0 && (state.partyLeaders[pid] < 0 || !state.chars[state.partyLeaders[pid]] || state.chars[state.partyLeaders[pid]].partyId !== pid)) {
        state.partyLeaders[pid] = activeIdx;
      }

      if (typeof saveAll === "function") saveAll();
      renderPartyBar();
    } catch (e) {}
  };

  function renderPartyBar() {
    try {
      ensurePartyData();
      if (typeof state === "undefined" || !state.chars || typeof activeIdx === "undefined") return;
      const c = state.chars[activeIdx];
      if (!c) return;

      const mapSel = document.getElementById("c-map");
      if (mapSel && !mapSel.dataset.leaderHooked) {
        mapSel.dataset.leaderHooked = "1";
        mapSel.addEventListener("change", function () {
          setTimeout(function () {
            try {
              const curChar = state.chars[activeIdx];
              const pid = curChar.partyId;
              if (state.autoFollowLeader && pid > 0 && state.partyLeaders[pid] === activeIdx) {
                window._followPartyLeader(pid, false);
              }
            } catch (e) {}
          }, 50);
        });
      }

      const pageCharEl = document.getElementById("ro-page-char");
      const midColEl = pageCharEl ? pageCharEl.children[1] : null;
      const anchorEl = document.getElementById("ro-classic-mid-win") || midColEl;
      if (!anchorEl) return;

      let bar = document.getElementById("ro-multi-party-bar");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "ro-multi-party-bar";
        bar.style.cssText = "margin-top:8px; margin-bottom:8px; padding:8px; background:#161d24; border:1px solid #2c3e50; border-radius:6px; font-size:12px;";
      }
      if (midColEl) {
        const jobBoxEl = document.getElementById("ro-moved-job-box");
        if (jobBoxEl && jobBoxEl.parentNode === midColEl) {
          if (bar.parentNode !== midColEl || bar.nextElementSibling !== jobBoxEl) {
            midColEl.insertBefore(bar, jobBoxEl);
          }
        } else if (bar.parentNode !== midColEl) {
          midColEl.appendChild(bar);
        }
      }


      const nameInpEl = document.getElementById("c-name");
      const charTitleEl = nameInpEl && nameInpEl.parentElement ? nameInpEl.parentElement.previousElementSibling : null;
      if (charTitleEl && !document.getElementById("btn-reset-single-char")) {
        charTitleEl.style.display = "flex";
        charTitleEl.style.justifyContent = "space-between";
        charTitleEl.style.alignItems = "center";
        const rOneBtn = mk("button", "padding:2px 7px;font-size:11px;background:#7f1d1d;border:1px solid #ef4444;color:#fecaca;border-radius:4px;cursor:pointer;font-weight:bold;white-space:nowrap;", "🔄 重置本角色");
        rOneBtn.id = "btn-reset-single-char";
        rOneBtn.title = "單獨將目前角色重置回初心者 Lv.1（裝備自動卸回倉庫）";
        rOneBtn.onclick = window._resetSingleChar;
        charTitleEl.appendChild(rOneBtn);
      }
      const pid = c.partyId || 0;
      const isLeader = pid > 0 && state.partyLeaders[pid] === activeIdx;
      const leaderChar = (pid > 0 && state.partyLeaders[pid] >= 0) ? state.chars[state.partyLeaders[pid]] : null;
      const members = pid > 0 ? state.chars.filter(function (m) { return m.partyId === pid; }) : [c];
      const curDir = (state.partyDirectives && state.partyDirectives[pid]) || "";
      const curSelfMode = (c.botCfg && c.botCfg.combatMode) || c.combatMode || "solo";
      const partySig = [activeIdx, pid, isLeader ? 1 : 0, leaderChar ? leaderChar.name : "", members.length, state.autoFollowLeader ? 1 : 0, curDir, curSelfMode].join("|");
      if (bar.dataset.lastSig === partySig) return;
      bar.dataset.lastSig = partySig;

      const midStatusHtml = pid > 0
        ? ('<span style="font-size:11px; color:#b0bec5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">共' + members.length + '人 | 隊長:<b style="color:#f1c40f;">' + (leaderChar ? leaderChar.name : "無") + '</b></span>' +
           (!isLeader
             ? '<button onclick="window._setAsPartyLeader()" style="padding:1px 5px; font-size:10px; background:#8e44ad; border-color:#9b59b6; white-space:nowrap; flex-shrink:0;">👑設隊長</button>'
             : '<span style="background:#d35400; color:#fff; font-size:10px; padding:1px 5px; border-radius:3px; white-space:nowrap; flex-shrink:0;">👑隊長</span>'))
        : '<span style="font-size:11px; color:#888; white-space:nowrap;">單人練功（不均分經驗）</span>';

      let inner = '<div style="display:flex; justify-content:space-between; align-items:center; gap:5px; margin-bottom:5px;">' +
        '<span style="color:#4fc3f7; font-weight:bold; white-space:nowrap; flex-shrink:0;">🛡️ 隊伍編制</span>' +
        '<div style="display:flex; align-items:center; gap:5px; min-width:0; flex:1; justify-content:center;">' + midStatusHtml + '</div>' +
        '<select onchange="window._changeCharParty(this.value)" style="padding:2px 5px; font-size:11px; background:#252f3a; color:#fff; border:1px solid #455a64; border-radius:4px; flex-shrink:0;">' +
          '<option value="1" ' + (pid === 1 ? "selected" : "") + '>第 1 隊 (主力)</option>' +
          '<option value="2" ' + (pid === 2 ? "selected" : "") + '>第 2 隊 (分隊A)</option>' +
          '<option value="3" ' + (pid === 3 ? "selected" : "") + '>第 3 隊 (分隊B)</option>' +
          '<option value="4" ' + (pid === 4 ? "selected" : "") + '>第 4 隊 (分隊C)</option>' +
          '<option value="0" ' + (pid === 0 ? "selected" : "") + '>單練模式</option>' +
        '</select>' +
      '</div>';

      if (pid > 0) {
        inner += '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">' +
          '<button onclick="window._followPartyLeader(' + pid + ', false)" style="flex:1; padding:3px 6px; font-size:11px; background:#2980b9; border-color:#3498db; font-weight:bold;">🚩 跟隨隊長地圖</button>' +
          '<label style="font-size:11px; color:#ccc; cursor:pointer; display:flex; align-items:center; gap:3px; white-space:nowrap;">' +
            '<input type="checkbox" ' + (state.autoFollowLeader ? "checked" : "") + ' onchange="state.autoFollowLeader = this.checked; if(typeof saveAll===\'function\') saveAll();">' +
            '自動跟隨' +
          '</label>' +
        '</div>';

        inner += '<div style="display:flex; align-items:center; gap:6px; padding-top:5px; border-top:1px dashed #334155;">';
        if (isLeader) {
          inner += '<div style="flex:1; min-width:0; display:flex; align-items:center; gap:4px;">' +
            '<span style="color:#facc15; font-weight:bold; font-size:11px; white-space:nowrap;">👑 方針：</span>' +
            '<select onchange="if(this.value) window._setPartyDirective(this.value);" style="flex:1; min-width:0; padding:2px 4px; font-size:11px; background:#0f172a; color:#facc15; border:1px solid #475569; border-radius:4px; font-weight:bold;">' +
              '<option value="" ' + (curDir === "" ? "selected" : "") + '>-- 一鍵全隊方針 --</option>' +
              '<option value="solo" ' + (curDir === "solo" ? "selected" : "") + '>⚔️ 各自打 (自由)</option>' +
              '<option value="focus" ' + (curDir === "focus" ? "selected" : "") + '>🎯 集中打 (集火)</option>' +
              '<option value="support" ' + (curDir === "support" ? "selected" : "") + '>💚 專心補助</option>' +
            '</select>' +
          '</div>';
        } else {
          const dirNameMap = { solo: "⚔️ 各自打", focus: "🎯 集中打", support: "💚 專心補助" };
          inner += '<div style="flex:1; min-width:0; font-size:11px; color:#94a3b8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' +
            '🧭 方針：<b style="color:#facc15;">' + (dirNameMap[curDir] || "各自微調") + '</b>' +
          '</div>';
        }
        inner += '<div style="flex:1; min-width:0; display:flex; align-items:center; gap:4px;">' +
          '<span style="font-size:11px; color:#38bdf8; font-weight:bold; white-space:nowrap;">⚔️ 個人：</span>' +
          '<select onchange="window._setSingleCharCombatMode(this.value)" style="flex:1; min-width:0; padding:2px 4px; font-size:11px; background:#0f172a; color:#fff; border:1px solid #475569; border-radius:4px;">' +
            '<option value="solo" ' + (curSelfMode === "solo" ? "selected" : "") + '>⚔️ 各打各的 (自由)</option>' +
            '<option value="focus" ' + (curSelfMode === "focus" ? "selected" : "") + '>🎯 集中打 (集火)</option>' +
            '<option value="support" ' + (curSelfMode === "support" ? "selected" : "") + '>💚 不打怪 (補助)</option>' +
          '</select>' +
        '</div></div>';
      } else {
        inner += '<div style="display:flex; align-items:center; gap:8px; padding-top:5px; border-top:1px dashed #2c3e50;">' +
          '<span style="flex:1; color:#888; font-size:11px; white-space:nowrap;">單人練功（不均分經驗）</span>' +
          '<div style="flex:1; min-width:0; display:flex; align-items:center; gap:4px;">' +
            '<span style="font-size:11px; color:#38bdf8; font-weight:bold; white-space:nowrap;">⚔️ 個人：</span>' +
            '<select onchange="window._setSingleCharCombatMode(this.value)" style="flex:1; min-width:0; padding:3px 4px; font-size:11px; background:#0f172a; color:#fff; border:1px solid #475569; border-radius:4px;">' +
              '<option value="solo" ' + (curSelfMode === "solo" ? "selected" : "") + '>⚔️ 各打各的 (自由)</option>' +
              '<option value="focus" ' + (curSelfMode === "focus" ? "selected" : "") + '>🎯 集中打 (集火)</option>' +
              '<option value="support" ' + (curSelfMode === "support" ? "selected" : "") + '>💚 不打怪 (補助)</option>' +
            '</select>' +
          '</div>' +
        '</div>';
      }

      bar.innerHTML = inner;


      const leftPanelNow = document.querySelector("#ro-page-char .left-panel") || document.body;
      const charInfoTitle = Array.from(leftPanelNow.querySelectorAll("h1,h2,h3,h4,div,span")).find(function (el) {
        return el.children.length === 0 && (el.textContent || "").trim() === "角色資訊";
      });
      if (charInfoTitle && !document.getElementById("btn-reset-single-char")) {
        charInfoTitle.style.display = "flex";
        charInfoTitle.style.justifyContent = "space-between";
        charInfoTitle.style.alignItems = "center";
        charInfoTitle.style.width = "100%";
        const rOneBtn = mk("button", "padding:2px 7px;font-size:11px;background:#7f1d1d;border:1px solid #ef4444;color:#fecaca;border-radius:4px;cursor:pointer;font-weight:bold;white-space:nowrap;", "🔄 重置本角色");
        rOneBtn.id = "btn-reset-single-char";
        rOneBtn.title = "單獨將目前角色重置回初心者 Lv.1（裝備自動卸回倉庫）";
        rOneBtn.onclick = window._resetSingleChar;
        charInfoTitle.appendChild(rOneBtn);
      }



    } catch (e) {}
  }

  window._swapCharSlots = function (fromIdx, toIdx) {
    try {
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= state.chars.length || toIdx >= state.chars.length) return;
      ensurePartyData();
      const curActiveChar = state.chars[activeIdx];
      const leaderChars = {};
      [1, 2, 3, 4].forEach(function (p) {
        const lIdx = state.partyLeaders[p];
        if (typeof lIdx === "number" && lIdx >= 0 && state.chars[lIdx]) {
          leaderChars[p] = state.chars[lIdx];
        }
      });

      const wasRunA = !!running[fromIdx];
      const wasRunB = !!running[toIdx];
      if (typeof stopChar === "function") {
        if (wasRunA) stopChar(fromIdx);
        if (wasRunB) stopChar(toIdx);
      }

      const tmpChar = state.chars[fromIdx];
      state.chars[fromIdx] = state.chars[toIdx];
      state.chars[toIdx] = tmpChar;

      if (Array.isArray(mobs)) {
        const tmpMob = mobs[fromIdx];
        mobs[fromIdx] = mobs[toIdx];
        mobs[toIdx] = tmpMob;
      }
      if (Array.isArray(logs)) {
        const tmpLog = logs[fromIdx];
        logs[fromIdx] = logs[toIdx];
        logs[toIdx] = tmpLog;
      }

      [1, 2, 3, 4].forEach(function (p) {
        if (leaderChars[p]) {
          state.partyLeaders[p] = state.chars.indexOf(leaderChars[p]);
        }
      });
      activeIdx = Math.max(0, state.chars.indexOf(curActiveChar));

      if (typeof startChar === "function") {
        if (wasRunA) startChar(toIdx);
        if (wasRunB) startChar(fromIdx);
      }
      const bar = document.getElementById("ro-multi-party-bar");
      if (bar) bar.dataset.lastSig = "";
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      if (typeof renderLog === "function") renderLog();
    } catch (e) {}
  };

  window._sortCharsByParty = function () {
    try {
      ensurePartyData();
      const curActiveChar = state.chars[activeIdx];
      const leaderChars = {};
      [1, 2, 3, 4].forEach(function (p) {
        const lIdx = state.partyLeaders[p];
        if (typeof lIdx === "number" && lIdx >= 0 && state.chars[lIdx]) {
          leaderChars[p] = state.chars[lIdx];
        }
      });

      const packed = state.chars.map(function (c, i) {
        const wasRun = !!running[i];
        if (wasRun && typeof stopChar === "function") stopChar(i);
        return {
          c: c,
          wasRun: wasRun,
          mob: Array.isArray(mobs) ? mobs[i] : null,
          log: Array.isArray(logs) ? logs[i] : [],
          origIdx: i
        };
      });

      packed.sort(function (a, b) {
        const pa = (a.c.partyId || 0) === 0 ? 99 : a.c.partyId;
        const pb = (b.c.partyId || 0) === 0 ? 99 : b.c.partyId;
        if (pa !== pb) return pa - pb;
        const la = leaderChars[pa] === a.c ? 0 : 1;
        const lb = leaderChars[pb] === b.c ? 0 : 1;
        if (la !== lb) return la - lb;
        return a.origIdx - b.origIdx;
      });

      packed.forEach(function (item, newIdx) {
        state.chars[newIdx] = item.c;
        if (Array.isArray(mobs)) mobs[newIdx] = item.mob;
        if (Array.isArray(logs)) logs[newIdx] = item.log;
      });

      [1, 2, 3, 4].forEach(function (p) {
        if (leaderChars[p]) {
          state.partyLeaders[p] = state.chars.indexOf(leaderChars[p]);
        }
      });
      activeIdx = Math.max(0, state.chars.indexOf(curActiveChar));

      packed.forEach(function (item, newIdx) {
        if (item.wasRun && typeof startChar === "function") startChar(newIdx);
      });

      const bar = document.getElementById("ro-multi-party-bar");
      if (bar) bar.dataset.lastSig = "";
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      if (typeof renderLog === "function") renderLog();
      if (typeof addLog === "function") {
        addLog(activeIdx, "⇅ 已依隊伍編制自動整理 18 人名單順序（隊長優先置頂）！", "log-sys");
      }
    } catch (e) {}
  };

  function getVisibleCharIndices() {
    if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
    if (!Array.isArray(state.visibleCharIds) || state.visibleCharIds.length === 0) {
      state.visibleCharIds = Array.of(0, 1, 2, 3, 4, 5);
    }

    const valid = [];
    state.visibleCharIds.forEach(function (id) {
      const n = Number(id);
      if (Number.isInteger(n) && n >= 0 && n < state.chars.length && !valid.includes(n)) {
        valid.push(n);
      }
    });
    if (valid.length === 0) valid.push(0);
    if (valid.length > 6) valid.length = 6;
    state.visibleCharIds = valid;
    return valid;
  }

  window.openCharDisplaySelector = function (isStartup) {
    try {
      if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
      let modal = document.getElementById("ro-char-picker-modal");
      if (modal) modal.remove();

      const curSet = new Set(getVisibleCharIndices());
      modal = document.createElement("div");
      modal.id = "ro-char-picker-modal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:99998;display:flex;align-items:center;justify-content:center;padding:12px;font-family:inherit;";

      const panel = mk("div", "background:#0f172a;border:2px solid #38bdf8;border-radius:8px;width:560px;max-width:96vw;max-height:88vh;display:flex;flex-direction:column;color:#e2e8f0;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.9);");
      const head = mk("div", "background:#0369a1;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#fff;font-size:14px;");
      head.appendChild(mk("span", "", isStartup ? "🚀 啟動輕量模式：選擇前台顯示角色（1～6 位）" : "🎯 調整前台顯示角色（1～6 位）"));
      const cntBadge = mk("span", "background:#0f172a;color:#facc15;padding:2px 8px;border-radius:10px;font-size:12px;", "已選 " + curSet.size + " / 6 人");
      head.appendChild(cntBadge);
      panel.appendChild(head);

      const tip = mk("div", "padding:8px 14px;background:#1e293b;border-bottom:1px solid #334155;font-size:12px;color:#93c5fd;line-height:1.5;", "💡 勾選 1～6 位角色顯示在上方操作列可大幅降低瀏覽器負擔；其餘未勾選的角色仍會在背景持續掛機打怪、吸經驗與掉寶！");
      panel.appendChild(tip);

      const quickBar = mk("div", "padding:8px 14px 0 14px;display:flex;gap:6px;flex-wrap:wrap;");
      const partyPageOffset = {};
      [1, 2, 3, 4].forEach(function (pid) {
        const pMembers = state.chars.map(function (c, i) { return (c && c.partyId === pid) ? i : -1; }).filter(function (i) { return i >= 0; });
        if (pMembers.length === 0) return;
        const isOver6 = pMembers.length > 6;
        const qb = mk("button", "background:#1e3a8a;border:1px solid #60a5fa;color:#dbeafe;padding:3px 8px;font-size:11px;border-radius:4px;cursor:pointer;", "⚡ 選第 " + pid + " 隊 (" + pMembers.length + "人" + (isOver6 ? "·可連點輪切" : "") + ")");
        qb.onclick = function () {
          const offset = partyPageOffset[pid] || 0;
          const slice = pMembers.slice(offset, offset + 6);
          curSet.clear();
          slice.forEach(function (i) { curSet.add(i); });
          partyPageOffset[pid] = (offset + 6 >= pMembers.length) ? 0 : (offset + 6);
          syncChecks();
        };
        quickBar.appendChild(qb);
      });

      const qb1 = mk("button", "background:#334155;border:1px solid #64748b;color:#e2e8f0;padding:3px 8px;font-size:11px;border-radius:4px;cursor:pointer;", "只看當前角色 (1人)");
      qb1.onclick = function () {
        curSet.clear();
        curSet.add(typeof activeIdx !== "undefined" ? activeIdx : 0);
        syncChecks();
      };
      quickBar.appendChild(qb1);
      panel.appendChild(quickBar);

         const grid = mk("div", "padding:10px 14px;overflow-y:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;");
      let chkRefs = [];
      let _pickerDragFrom = -1;

      function rebuildPickerGrid() {
        grid.innerHTML = "";
        chkRefs = [];
        state.chars.forEach(function (ch, idx) {
          if (!ch) return;
          const jName = (typeof JOBS !== "undefined" && JOBS[ch.job]) ? JOBS[ch.job].name : ch.job;
          const card = mk("label", "display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:5px;border:1px solid #334155;background:#1e293b;cursor:grab;font-size:12px;user-select:none;");
          card.draggable = true;
          card.title = "勾選顯示｜按住拖曳可與其他角色互換格子位置";

          card.ondragstart = function (e) {
            _pickerDragFrom = idx;
            card.style.opacity = "0.5";
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(idx));
            }
          };
          card.ondragend = function () {
            card.style.opacity = "1";
            chkRefs.forEach(function (r) { r.card.style.outline = ""; });
          };
          card.ondragover = function (e) {
            e.preventDefault();
            if (_pickerDragFrom !== -1 && _pickerDragFrom !== idx) {
              card.style.outline = "2px dashed #facc15";
            }
          };
          card.ondragleave = function () {
            card.style.outline = "";
          };
          card.ondrop = function (e) {
            e.preventDefault();
            card.style.outline = "";
            const from = _pickerDragFrom;
            _pickerDragFrom = -1;
            if (from >= 0 && from !== idx && typeof window._swapCharSlots === "function") {
              const hadFrom = curSet.has(from);
              const hadTo = curSet.has(idx);
              if (hadFrom !== hadTo) {
                if (hadFrom) { curSet.delete(from); curSet.add(idx); }
                else { curSet.delete(idx); curSet.add(from); }
              }
              window._swapCharSlots(from, idx);
              rebuildPickerGrid();
              syncChecks();
            }
          };

          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.checked = curSet.has(idx);
          cb.onchange = function () {
            if (cb.checked) {
              if (curSet.size >= 6) {
                cb.checked = false;
                alert("⚠️ 前台最多同時顯示 6 位角色，請先取消勾選其他角色（未勾選角色依然會在背景掛機）！");
                return;
              }
              curSet.add(idx);
            } else {
              if (curSet.size <= 1) {
                cb.checked = true;
                alert("⚠️ 至少需保留 1 位前台顯示角色！");
                return;
              }
              curSet.delete(idx);
            }
            syncChecks();
          };
          const info = mk("div", "min-width:0;flex:1;line-height:1.3;");
          const pTag = (ch.partyId || 0) > 0 ? ("[" + ch.partyId + "隊] ") : "[單] ";
          info.appendChild(mk("div", "font-weight:bold;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;", "☰ " + pTag + ch.name));
          info.appendChild(mk("div", "font-size:10px;color:#94a3b8;", "Lv." + (ch.baseLv || 1) + " " + jName + (running[idx] ? " ●掛機中" : "")));
          card.append(cb, info);
          grid.appendChild(card);
          chkRefs.push({ idx: idx, cb: cb, card: card });
        });
      }
      rebuildPickerGrid();
      panel.appendChild(grid);


      function syncChecks() {
        cntBadge.textContent = "已選 " + curSet.size + " / 6 人";
        chkRefs.forEach(function (item) {
          const on = curSet.has(item.idx);
          item.cb.checked = on;
          item.card.style.borderColor = on ? "#38bdf8" : "#334155";
          item.card.style.background = on ? "#172554" : "#1e293b";
        });
      }
      syncChecks();

      const foot = mk("div", "padding:10px 14px;background:#0b1120;border-top:1px solid #334155;display:flex;justify-content:flex-end;gap:8px;");
      const okBtn = mk("button", "background:#16a34a;border:1px solid #4ade80;color:#fff;padding:6px 16px;font-weight:bold;border-radius:5px;cursor:pointer;font-size:13px;", "✔ 確認進入遊戲（其餘角色背景繼續掛）");
      okBtn.onclick = function () {
        const picked = Array.from(curSet).sort(function (a, b) { return a - b; });
        state.visibleCharIds = picked.length > 0 ? picked : Array.of(0);
        if (!state.visibleCharIds.includes(activeIdx)) {
          activeIdx = state.visibleCharIds[0];
        }
        modal.remove();
        if (typeof saveAll === "function") saveAll();
        if (typeof renderUI === "function") renderUI();
        if (typeof renderLog === "function") renderLog();
      };
      foot.appendChild(okBtn);
      panel.appendChild(foot);
      modal.appendChild(panel);
      document.body.appendChild(modal);
    } catch (e) {}
  };

  let _dragCharFromIdx = -1;
if (typeof renderUI === "function" && !renderUI._partyWrapped) {
    const origRenderParty = renderUI;
    renderUI = function () {
      if (typeof window._invalidateStatsCache === "function" && typeof state !== "undefined" && state.chars) {
        window._invalidateStatsCache(state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0]);
      }
      origRenderParty.apply(this, arguments);

      renderPartyBar();
      if (typeof syncRebirthUI === "function") syncRebirthUI();
      if (typeof window.renderAutoSkillBuilderPanel === "function") window.renderAutoSkillBuilderPanel(false);

      try {
        ensurePartyData();
        const visList = getVisibleCharIndices();
        const topBarEl = document.querySelector(".top-bar");
        const wideShellEl = document.getElementById("ro-wide-left-shell");
        if (topBarEl && wideShellEl && topBarEl.parentElement !== wideShellEl) {
          wideShellEl.insertBefore(topBarEl, wideShellEl.firstChild);
          topBarEl.style.marginBottom = "0";
          topBarEl.style.padding = "5px 6px";
          topBarEl.style.flexWrap = "nowrap";
          topBarEl.style.alignItems = "stretch";
          topBarEl.style.gap = "6px";

          const midTownBox = document.createElement("div");
          midTownBox.id = "ro-mid-town-grid";
          midTownBox.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(108px,1fr));gap:4px;align-content:center;padding:0 8px;border-left:1px solid #2c313a;border-right:1px solid #2c313a;flex-shrink:0;";
          topBarEl.insertBefore(midTownBox, topBarEl.children[1]);


          const ctrlCol = topBarEl.lastElementChild;
          if (ctrlCol) {
            ctrlCol.style.flexWrap = "wrap";
            ctrlCol.style.minWidth = "198px";
            ctrlCol.style.maxWidth = "215px";
            ctrlCol.style.gap = "4px";
            const btnStack = ctrlCol.lastElementChild;
            if (btnStack) {
              btnStack.style.display = "grid";
              btnStack.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
              btnStack.style.gap = "4px";
              btnStack.style.width = "100%";
            }
          }
        }

        const midTownBox = document.getElementById("ro-mid-town-grid");
        const oldTownBar = document.getElementById("ro-town-facility-bar");
        if (midTownBox) {
          if (!document.getElementById("btn-open-wiki")) {
            const wBtnNew = document.createElement("button");
            wBtnNew.id = "btn-open-wiki";
            wBtnNew.textContent = "🔍 百科查詢";
            wBtnNew.style.cssText = "background:#2563eb;border-color:#60a5fa;font-weight:bold;padding:4px 8px;font-size:11px;white-space:nowrap;";
            wBtnNew.onclick = function () {
              const wm = document.getElementById("ro-wiki-modal");
              if (!wm) return;
              if (wm.style.display === "none") {
                if (typeof window.renderWikiModal === "function") window.renderWikiModal();
                wm.style.display = "block";
              } else {
                wm.style.display = "none";
              }
            };
            midTownBox.appendChild(wBtnNew);
          }
          ["btn-open-merchant", "btn-open-alchemylab", "btn-open-orecraft", "btn-open-vauction", "btn-open-wiki"].forEach(function (bid) {
            const b = document.getElementById(bid);
            if (b && b.parentElement !== midTownBox) {
              b.style.padding = "4px 8px";
              b.style.fontSize = "11px";
              midTownBox.appendChild(b);
            }
          });
          if (oldTownBar) {
            const statusRight = document.getElementById("ro-town-right-status");
            const threeTabBar = document.getElementById("ro-three-tab-bar");
            if (statusRight && threeTabBar && statusRight.parentElement !== threeTabBar) {
              statusRight.style.padding = "0 6px";
              statusRight.style.fontSize = "11px";
              threeTabBar.appendChild(statusRight);
            }
            oldTownBar.style.display = "none";
          }
        }

        const tabsBox = document.getElementById("char-tabs");
        if (tabsBox) {
          tabsBox.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
          tabsBox.style.alignContent = "center";
          tabsBox.style.minWidth = "190px";
        }

        const tabs = Array.from(document.querySelectorAll("#char-tabs .tab-btn"));

        tabs.forEach(function (tab, idx) {
          if (!visList.includes(idx)) {
            tab.style.display = "none";
            return;
          }
          tab.style.display = "";
          const ch = state.chars[idx];
          if (!ch) return;
          const badge = ch.partyId > 0 ? ("[" + ch.partyId + "隊" + (state.partyLeaders[ch.partyId] === idx ? "👑" : "") + "] ") : "[單] ";
          if (!tab.textContent.startsWith("[")) {
            tab.textContent = badge + tab.textContent;
          }
          tab.draggable = true;
          tab.title = ch.name + " (" + (JOBS[ch.job] ? JOBS[ch.job].name : ch.job) + ")｜按住拖曳可互換格子";
          tab.ondragstart = function (e) {
            _dragCharFromIdx = idx;
            tab.style.opacity = "0.5";
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(idx));
            }
          };
          tab.ondragend = function () {
            tab.style.opacity = "1";
            tabs.forEach(function (t) { t.style.outline = ""; });
          };
          tab.ondragover = function (e) {
            e.preventDefault();
            if (_dragCharFromIdx !== -1 && _dragCharFromIdx !== idx) {
              tab.style.outline = "2px dashed #facc15";
            }
          };
          tab.ondragleave = function () {
            tab.style.outline = "";
          };
          tab.ondrop = function (e) {
            e.preventDefault();
            tab.style.outline = "";
            const from = _dragCharFromIdx;
            _dragCharFromIdx = -1;
            if (from >= 0 && from !== idx) {
              window._swapCharSlots(from, idx);
            }
          };
        });

        const resetAllBtn = document.querySelector("button[onclick='resetAll()']");
        if (resetAllBtn && resetAllBtn.parentElement) {
          const pickTargetBox = document.getElementById("ro-mid-town-grid") || resetAllBtn.parentElement;
          let pickBtn = document.getElementById("btn-pick-visible-chars");
          if (!pickBtn) {
            pickBtn = document.createElement("button");
            pickBtn.id = "btn-pick-visible-chars";
            pickBtn.title = "重新挑選前台顯示的 1～6 位角色（未顯示角色仍會在背景掛機）";
            pickBtn.style.cssText = "padding:4px 8px; font-size:11px; background:#0f766e; border-color:#14b8a6; font-weight:bold; white-space:nowrap;";
            pickBtn.onclick = function () { window.openCharDisplaySelector(false); };
            pickTargetBox.appendChild(pickBtn);
          } else if (pickBtn.parentElement !== pickTargetBox) {
            pickTargetBox.appendChild(pickBtn);
          }
          pickBtn.textContent = "🎯 顯示角色(" + visList.length + "/6)";


          if (!document.getElementById("btn-sort-party-tabs")) {
            const sortBtn = document.createElement("button");
            sortBtn.id = "btn-sort-party-tabs";
            sortBtn.textContent = "⇅ 依隊伍整理";
            sortBtn.title = "自動將第 1 隊、第 2 隊…依序排列整齊（隊長排最前面）";
            sortBtn.style.cssText = "padding:3px 10px; font-size:11px; background:#0369a1; border-color:#38bdf8; white-space:nowrap;";
            sortBtn.onclick = window._sortCharsByParty;
            resetAllBtn.parentElement.appendChild(sortBtn);
            }
            }
            } catch (e) {}
            };
            renderUI._partyWrapped = true;
            }
            setTimeout(function () {
            window.openCharDisplaySelector(true);
            }, 600);

  // ==================== 二、三主分頁 & 經典 Alt+Q / Alt+A 面板 ====================
  const L_SLOTS = [["head_top", "頭上(head)"], ["head_mid", "頭中(head)"], ["r_hand", "右手(R-hand)"], ["garment", "披肩(robe)"], ["acc1", "飾品1(acc)"]];
  const R_SLOTS = [["head_low", "頭下(head)"], ["armor", "鎧甲(body)"], ["l_hand", "左手(L-hand)"], ["shoes", "鞋子(shoes)"], ["acc2", "飾品2(acc)"]];

  let curMainTab = "char";
  let curCharSubTab = "eq";
  let openEqSlotDesc = null;
  let openEqSetBanner = false;
  let curSkillTierFilter = "all";


  const TIER_T1 = ["swordman", "mage", "archer", "thief", "acolyte", "merchant", "taekwon"];
  const TIER_T2 = ["knight", "crusader", "wizard", "sage", "hunter", "bard", "dancer", "assassin", "rogue", "priest", "monk", "blacksmith", "alchemist", "star_gladiator", "soul_linker"];
  const TIER_T3 = ["rune_knight", "royal_guard", "warlock", "sorcerer", "ranger", "minstrel", "wanderer", "guillotine_cross", "shadow_chaser", "arch_bishop", "sura", "mechanic", "genetic", "star_emperor", "soul_reaper"];
  const TIER_T4 = ["dragon_knight", "imperial_guard", "arch_mage", "elemental_master", "windhawk", "troubadour", "trouvere", "shadow_cross", "abyss_chaser", "cardinal", "inquisitor", "meister", "biolo", "sky_emperor", "soul_ascetic"];

  const REBIRTH_SKILL_KEYS = [
    "aura_blade", "parrying", "spiral_pierce", "concentration", "head_crush", "joint_beat", "berserk", "relax",
    "gospel", "martyr_reckoning", "pressure", "shield_chain",
    "soul_drain", "mystical_amp", "napalm_vulcan", "gravitation", "ganbantein",
    "health_conversion", "soul_change", "soul_burn", "double_casting", "wall_of_fog", "spider_web", "memorize",
    "true_sight", "wind_walk", "falcon_assault", "sharp_shooting",
    "arrow_vulcan", "marionette_control", "longing_for_freedom", "hermode_wand", "tarot_card",
    "edp", "meteor_assault_sin", "soul_destroyer", "adv_katar_mastery", "create_deadly_poison",
    "chase_walk", "preserve", "sword_reject", "full_strip",
    "mana_recharge", "basilica", "assumptio", "meditatio",
    "zen_sphere", "palm_push_strike", "tiger_knuckle_fist", "chain_crush_combo",
    "cart_termination", "maximum_overthrust", "cart_boost", "weapon_refine_sk", "meltdown", "full_adrenaline", "refine_ore_mastery", "siege_turret_craft",
    "acid_demonstration", "slim_pitcher", "full_chem_protect", "plant_cultivation", "alchemy_mastery", "potion_synthesis"
  ];

function classifySkillTier(k) {
const sk = (typeof SKILLS !== "undefined" && SKILLS[k]) ? SKILLS[k] : null;
if (!sk || !Array.isArray(sk.jobs)) return "t1";
if (sk.jobs.includes("all")) return "novice";
if (REBIRTH_SKILL_KEYS.includes(k)) return "rebirth";
if (sk.jobs.some(function (j) { return TIER_T1.includes(j); })) return "t1";
if (sk.jobs.some(function (j) { return TIER_T2.includes(j); })) return "t2";
if (sk.jobs.some(function (j) { return TIER_T3.includes(j); })) return "t3";
if (sk.jobs.some(function (j) { return TIER_T4.includes(j); })) return "t4";
return "t1";
}
let isFilteringSkills = false;
function applySkillTierFilter() {
if (isFilteringSkills) return;
isFilteringSkills = true;
try {
const scrollBody = document.getElementById("ro-sk-scroll-body");
const box = document.getElementById("skills-box");
if (!scrollBody || !box) return;
const rows = Array.from(box.querySelectorAll(".row"));
let visibleCount = 0;
rows.forEach(function (rowEl) {
const btn = rowEl.querySelector("button[onclick*='upSkill']");
const oc = btn ? (btn.getAttribute("onclick") || "") : "";
const q1 = oc.indexOf("upSkill('") !== -1 ? oc.indexOf("upSkill('") + 9 : (oc.indexOf('upSkill("') !== -1 ? oc.indexOf('upSkill("') + 9 : -1);
const k = q1 !== -1 ? oc.slice(q1).split(/['"]/)[0] : "";
const tier = classifySkillTier(k);
const show = (curSkillTierFilter === "all" || tier === curSkillTierFilter);
const targetDisp = show ? "" : "none";
if (rowEl.style.display !== targetDisp) rowEl.style.display = targetDisp;
if (!show && k) {
const descEl = document.getElementById("sk-desc-" + k);
if (descEl && descEl.style.display !== "none") descEl.style.display = "none";
}
if (show) visibleCount++;
});
let emptyTip = document.getElementById("ro-sk-empty-tip");
if (visibleCount === 0 && rows.length > 0) {
if (!emptyTip) {
emptyTip = mk("div", "grid-column:1 / -1;text-align:center;color:#94a3b8;font-size:12px;padding:18px 0;");
emptyTip.id = "ro-sk-empty-tip";
emptyTip.textContent = "目前職業在此階級暫無可顯示技能";
box.appendChild(emptyTip);
}
if (emptyTip.style.display !== "block") emptyTip.style.display = "block";
} else if (emptyTip && emptyTip.style.display !== "none") {
emptyTip.style.display = "none";
}
} finally {
isFilteringSkills = false;
}
}
function jobIcon(j) {
if (!j || j === "novice") return "🧑";
if (/soul_linker|soul_reaper|soul_ascetic/.test(j)) return "🔮";
if (/taekwon|star_|sky_emperor/.test(j)) return "🥋";
if (/sword|knight|crusader|guard/.test(j)) return "⚔️";
if (/mage|wizard|sage|warlock|sorcerer|elemental/.test(j)) return "🧙‍♀️";
if (/archer|hunter|bard|dancer|ranger|minstrel|wanderer|windhawk|troubadour|trouvere/.test(j)) return "🏹";
if (/thief|assassin|rogue|guillotine|shadow|abyss/.test(j)) return "🗡️";
if (/acolyte|priest|monk|bishop|sura|cardinal|inquisitor/.test(j)) return "✝️";
return "⚒️";
}
function setupThreePageShell(root, leftCol, midCol, rightCol) {
if (document.getElementById("ro-three-tab-bar")) return;
root.style.display = "flex";
root.style.gap = "10px";
root.style.alignItems = "stretch";
const wideLeft = mk("div", "flex:1.45;min-width:580px;display:flex;flex-direction:column;gap:8px;");
wideLeft.id = "ro-wide-left-shell";
rightCol.style.flex = "1";
rightCol.style.minWidth = "380px";
const tabBar = mk("div", "display:flex;gap:6px;background:#0f172a;padding:5px;border-radius:8px;border:1px solid #3b82f6;");
tabBar.id = "ro-three-tab-bar";
const btn1 = mk("button", "flex:1;padding:7px 4px;border:none;border-radius:5px;font-weight:bold;font-size:13px;cursor:pointer;", "👤 角色");
const btn2 = mk("button", "flex:1;padding:7px 4px;border:none;border-radius:5px;font-weight:bold;font-size:13px;cursor:pointer;", "⚡ 技能頁");
const btn3 = mk("button", "flex:1;padding:7px 4px;border:none;border-radius:5px;font-weight:bold;font-size:13px;cursor:pointer;", "📦 共用倉庫");
tabBar.append(btn1, btn2, btn3);
wideLeft.appendChild(tabBar);
const pageChar = mk("div", "display:flex;gap:8px;align-items:stretch;width:100%;flex:1;min-height:0;overflow:hidden;");
pageChar.id = "ro-page-char";
leftCol.style.flex = "0.85";
leftCol.style.minWidth = "215px";
leftCol.style.overflowY = "auto";
midCol.style.flex = "1.4";
midCol.style.minWidth = "350px";
midCol.style.overflowY = "auto";
midCol.style.paddingBottom = "4px";
pageChar.append(leftCol, midCol);
wideLeft.appendChild(pageChar);
const pageSkill = mk("div", "display:none;flex-direction:column;gap:8px;width:100%;");
pageSkill.id = "ro-page-skill";
const subTabBar = mk("div", "display:flex;gap:6px;background:#0f172a;padding:4px;border-radius:6px;border:1px solid #334155;");
const subBtnTree = mk("button", "flex:1;padding:6px;border:none;border-radius:4px;font-weight:bold;font-size:12px;cursor:pointer;background:#1d4ed8;color:#fff;", "📖 技能樹配點");
const subBtnRule = mk("button", "flex:1;padding:6px;border:none;border-radius:4px;font-weight:bold;font-size:12px;cursor:pointer;background:transparent;color:#94a3b8;", "🤖 自動施放技能");

subTabBar.append(subBtnTree, subBtnRule);
pageSkill.appendChild(subTabBar);
const subViewTree = mk("div", "display:flex;flex-direction:column;gap:8px;width:100%;");
subViewTree.id = "ro-sub-sk-tree";
const skWrap = mk("div", "background:#141920;border:1px solid #2c3e50;border-radius:6px;padding:10px;width:100%;display:flex;flex-direction:column;");
skWrap.id = "ro-sk-wrap";
const topHeaderRow = mk("div", "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;flex-shrink:0;padding-bottom:6px;margin-bottom:8px;border-bottom:1px solid #2c3e50;width:100%;");
const titleLeft = mk("div", "display:flex;align-items:center;gap:8px;flex-wrap:wrap;");
const titleText = mk("span", "font-weight:bold;color:#60a5fa;font-size:13px;");
const allKpts = document.querySelectorAll("#c-kpts");
const ptsSpan = allKpts.length > 0 ? allKpts[allKpts.length - 1] : null;
allKpts.forEach(function (el) {
const h = el.closest("h3");
if (h) h.style.display = "none";
});
if (!ptsSpan) {
const sp = document.createElement("span");
sp.id = "c-kpts";
sp.textContent = "0";
titleText.append("技能樹（剩餘：", sp, "）");
} else {
titleText.append("技能樹（剩餘：", ptsSpan, "）");
}
titleLeft.appendChild(titleText);
const tierSel = mk("select", "background:#1e293b;color:#f1c40f;border:1px solid #475569;border-radius:4px;padding:3px 8px;font-size:12px;font-weight:bold;cursor:pointer;");
tierSel.id = "ro-skill-tier-select";
const tierOpts = [
["all", "📋 全部技能"],
["novice", "🌱 初心者技能"],
["t1", "⚔️ 一轉技能"],
["t2", "🛡️ 二轉技能"],
["rebirth", "🔥 轉生技能"],
["t3", "👑 三轉技能"],
["t4", "🌟 四轉技能"]
];
tierOpts.forEach(function (pair) {
const opt = document.createElement("option");
opt.value = pair[0];
opt.textContent = pair[1];
tierSel.appendChild(opt);
});
curSkillTierFilter = "all";
tierSel.value = "all";
tierSel.onchange = function () {
curSkillTierFilter = tierSel.value;
applySkillTierFilter();
};
titleLeft.appendChild(tierSel);
topHeaderRow.appendChild(titleLeft);
const washSkBtn = mk("button", "background:#7c2d12;border:1px solid #f97316;color:#ffedd5;border-radius:4px;padding:3px 8px;font-size:11px;font-weight:bold;cursor:pointer;margin-left:auto;", "🔄 技能重置");
washSkBtn.title = "花費 Zeny 完整退還所有已分配技能點數（依轉職階級收費）";
washSkBtn.onclick = window._resetCharSkillsOnly;
topHeaderRow.appendChild(washSkBtn);
const topBtnWrap = mk("span", "display:none;gap:6px;align-items:center;");
topBtnWrap.id = "ro-top-sk-btns";

const okSk = mk("button", "background:#27ae60;border:1px solid #2ecc71;color:#fff;border-radius:4px;padding:3px 10px;font-size:12px;font-weight:bold;cursor:pointer;", "✔ 確認配點");
const noSk = mk("button", "background:#c0392b;border:1px solid #e74c3c;color:#fff;border-radius:4px;padding:3px 10px;font-size:12px;cursor:pointer;", "✖ 取消");
okSk.onclick = function () { if (window._confirmSkills) window._confirmSkills(); };
noSk.onclick = function () { if (window._cancelSkills) window._cancelSkills(); };
topBtnWrap.append(okSk, noSk);
topHeaderRow.appendChild(topBtnWrap);
skWrap.appendChild(topHeaderRow);
const scrollBody = mk("div", "width:100%;");
scrollBody.id = "ro-sk-scroll-body";
const listTarget = document.getElementById("skills-box");
if (listTarget) {
scrollBody.appendChild(listTarget);
}
skWrap.appendChild(scrollBody);
const stFix = document.createElement("style");
stFix.textContent =
"#ro-sk-scroll-body { display:block !important; max-height:58vh !important; overflow-y:auto !important; padding-right:4px !important; padding-bottom:24px !important; width:100% !important; }" +
"#ro-sk-scroll-body #skills-box { display:grid !important; grid-template-columns:repeat(3, minmax(0, 1fr)) !important; column-gap:8px !important; row-gap:6px !important; align-items:stretch !important; width:100% !important; }" +
"#ro-sk-scroll-body #skills-box .row { font-size:12px !important; padding:5px 6px !important; min-width:0 !important; align-items:center !important; gap:4px !important; }" +
"#ro-sk-scroll-body #skills-box .row > span { white-space:normal !important; word-break:break-word !important; overflow:visible !important; text-overflow:clip !important; line-height:1.35 !important; flex:1 !important; }" +
"#ro-sk-scroll-body div[id^='sk-desc-'] { grid-column: 1 / -1 !important; white-space:normal !important; word-break:break-word !important; line-height:1.45 !important; }" +
"#ro-sk-scroll-body button[onclick*='_confirmSkills'], #ro-sk-scroll-body button[onclick*='_cancelSkills'] { display:none !important; }";

document.head.appendChild(stFix);
if (typeof window.renderSkillPreview === "function" && !window.renderSkillPreview._tierHooked) {

const _prevRenderSk = window.renderSkillPreview;
window.renderSkillPreview = function () {
const res = _prevRenderSk.apply(this, arguments);
applySkillTierFilter();
return res;
};
window.renderSkillPreview._tierHooked = true;
}
setInterval(function () {
const ptsEl = document.getElementById("c-kpts");
const bar = document.getElementById("ro-top-sk-btns");
const sb = document.getElementById("ro-sk-scroll-body");
const lb = document.getElementById("skills-box");
if (sb && lb && lb.parentElement !== sb) sb.appendChild(lb);
if (typeof state !== "undefined" && state.chars && state.chars[activeIdx]) {
const ch = state.chars[activeIdx];
const realPts = ch.skillPts || 0;
const pend = (typeof pendingSkillCost !== "undefined") ? pendingSkillCost : 0;
const extraKpts = Array.from(document.querySelectorAll("#c-kpts, [id^='c-kpts-old-']"));
extraKpts.forEach(function (el) {
if (!el.closest("#ro-sk-wrap")) {
const oldH3 = el.closest("h3");
const oldSec = oldH3 ? oldH3.parentElement : null;
if (oldH3) oldH3.style.display = "none";
if (oldSec && oldSec.classList.contains("sec")) oldSec.style.display = "none";
if (el.id === "c-kpts") el.id = "c-kpts-old-" + Math.floor(Math.random() * 1000);
}
});
const leftP = document.querySelector("#ro-page-char .left-panel");
if (leftP && !leftP.dataset.compactFixed) {
leftP.dataset.compactFixed = "1";
leftP.style.padding = "7px 8px";
Array.from(leftP.querySelectorAll(".sec")).forEach(function (s) {
if (s.querySelector("#stats-box") || s.querySelector("#skills-box") || s.children.length === 0) {
s.style.display = "none";
} else {
s.style.marginBottom = "6px";
}
});
const pBar = document.getElementById("ro-multi-party-bar");
if (pBar) { pBar.style.marginTop = "4px"; pBar.style.marginBottom = "6px"; pBar.style.padding = "6px"; }
const bBox = document.getElementById("ro-skill-bot-box");
if (bBox) { bBox.style.marginTop = "4px"; bBox.style.padding = "6px"; }
}

const topKpts = document.querySelector("#ro-sk-wrap #c-kpts") || document.getElementById("c-kpts");
const curTxt = topKpts ? (topKpts.textContent || "").trim() : "";
if (topKpts && !curTxt.includes("-")) {
topKpts.textContent = String(realPts);
}
if (bar && topKpts) bar.style.display = (topKpts.textContent || "").includes("-") ? "inline-flex" : "none";const maxJ = (ch.job === "novice" || ch.job === "super_novice") ? 10 : ((ch.isRebirth && ["knight","crusader","wizard","sage","hunter","bard","dancer","assassin","rogue","priest","monk","blacksmith","alchemist","lord_knight","high_wizard","sniper","assassin_cross","high_priest","whitesmith","paladin","professor","clown","gypsy","champion","creator","stalker"].includes(ch.job)) ? 70 : 50);
if ((ch.jobLv || 1) >= maxJ && (ch.jobExp || 0) > 0) ch.jobExp = 0;
}
}, 600);


let autoSkFolded = false;
window.renderAutoSkillBuilderPanel = function (forceRefresh) {
  try {
    if (typeof state === "undefined" || !Array.isArray(state.chars) || typeof window.ensureCharAutoSkillCfg !== "function") return;
    const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
    const c = state.chars[idx];
    if (!c) return;
    const sCfg = window.ensureCharAutoSkillCfg(c);
    let panel = document.getElementById("ro-auto-skill-panel");
    if (!panel) {
      panel = mk("div", "background:#0f172a;border:1px solid #3b82f6;border-radius:6px;padding:7px 9px;font-size:11px;width:100%;box-sizing:border-box;");
      panel.id = "ro-auto-skill-panel";
      subViewTree.insertBefore(panel, skWrap);
    }
    const sig = [
      idx, c.name || "", c.job, c.jobLv, c.skillPts || 0, c.isRebirth ? 1 : 0,
      sCfg.enabled ? 1 : 0, sCfg.preset || "", autoSkFolded ? 1 : 0,
      JSON.stringify(sCfg.steps || []), JSON.stringify(c.skills || {}),
      Object.keys(state.customSkillPresets || {}).join(",")
    ].join("|");
    if (!forceRefresh && panel.dataset.lastSig === sig) return;
    panel.dataset.lastSig = sig;
    panel.innerHTML = "";

    const topBar = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;");
    const ownerTag = mk("span", "background:#1e3a8a;color:#93c5fd;padding:1px 6px;border-radius:4px;font-weight:bold;font-size:11px;", "👤 " + (c.name || ("角色" + (idx + 1))));
    topBar.appendChild(ownerTag);

    const leftGroup = mk("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap;");
    const chkLbl = mk("label", "display:inline-flex;align-items:center;gap:4px;cursor:pointer;color:#4ade80;font-weight:bold;");
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = !!sCfg.enabled;
    chk.onchange = function () {
      sCfg.enabled = chk.checked;
      if (sCfg.enabled && typeof window.runAutoAllocateSkills === "function") {
        window.runAutoAllocateSkills(idx, false);
      }
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      panel.dataset.lastSig = "";
      window.renderAutoSkillBuilderPanel();
    };
    chkLbl.append(chk, mk("span", "", "📘 升級依序自動點技能"));
    leftGroup.appendChild(chkLbl);

    if (!state.customSkillPresets || typeof state.customSkillPresets !== "object") {
      state.customSkillPresets = {};
    }
    const customSkPresets = state.customSkillPresets;
    const builtinSkPresets = window.SKILL_BUILD_PRESETS || {};
    const allSkPresets = Object.assign({}, builtinSkPresets, customSkPresets);

    const pSel = mk("select", "background:#1e293b;color:#facc15;border:1px solid #475569;border-radius:4px;padding:2px 5px;font-size:11px;max-width:195px;cursor:pointer;");
    const optNone = document.createElement("option");
    optNone.value = "";
    optNone.textContent = "-- 選擇內建/自訂技能流派 --";
    pSel.appendChild(optNone);

    if (Object.keys(customSkPresets).length > 0) {
      const grpCustom = document.createElement("optgroup");
      grpCustom.label = "⭐ 我的自訂技能方案 (可跨角複製)";
      Object.keys(customSkPresets).forEach(function (ck) {
        const opt = document.createElement("option");
        opt.value = ck;
        opt.textContent = customSkPresets[ck].name;
        if (sCfg.preset === ck) opt.selected = true;
        grpCustom.appendChild(opt);
      });
      pSel.appendChild(grpCustom);
    }

    const grpBuilt = document.createElement("optgroup");
    grpBuilt.label = "📚 內建職業技能預設";
    Object.keys(builtinSkPresets).forEach(function (pk) {
      const opt = document.createElement("option");
      opt.value = pk;
      opt.textContent = builtinSkPresets[pk].name;
      if (sCfg.preset === pk) opt.selected = true;
      grpBuilt.appendChild(opt);
    });
    pSel.appendChild(grpBuilt);

    pSel.onchange = function () {
      const chosen = allSkPresets[pSel.value];
      sCfg.preset = pSel.value;
      if (chosen && Array.isArray(chosen.steps)) {
        sCfg.steps = chosen.steps.map(function (s) { return { skKey: s.skKey, target: s.target }; });
        if (sCfg.enabled && typeof window.runAutoAllocateSkills === "function") {
          window.runAutoAllocateSkills(idx, false);
        }
        if (typeof addLog === "function") {
          addLog(idx, "📘 已套用技能配點方案：【" + chosen.name + "】！", "log-sys");
        }
      }
      if (typeof saveAll === "function") saveAll();
      if (typeof renderUI === "function") renderUI();
      panel.dataset.lastSig = "";
      window.renderAutoSkillBuilderPanel();
    };
    leftGroup.appendChild(pSel);

    const saveBtn = mk("button", "background:#059669;border:1px solid #34d399;color:#fff;padding:2px 7px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;", "💾 保存方案");
    saveBtn.title = "將目前角色的技能順序存成共用方案，方便複製給同職業角色";
    saveBtn.onclick = function () {
      if (!Array.isArray(sCfg.steps) || sCfg.steps.length === 0) {
        alert("目前技能序列是空的，請先新增至少 1 個目標技能再保存！");
        return;
      }
      const defaultName = (c.name || "自訂") + "技能方案";
      const inputName = prompt("請輸入要保存的技能配點方案名稱（保存後可於所有角色下拉複製套用）：", defaultName);
      if (!inputName || !inputName.trim()) return;
      const cleanName = inputName.trim().slice(0, 18);
      let targetKey = Object.keys(customSkPresets).find(function (k) {
        return customSkPresets[k] && customSkPresets[k].name === ("⭐ " + cleanName);
      });
      if (targetKey && !confirm("已存在同名技能方案【" + cleanName + "】，確定要覆蓋更新嗎？")) return;
      if (!targetKey) targetKey = "sk_custom_" + Date.now();
      customSkPresets[targetKey] = {
        name: "⭐ " + cleanName,
        steps: sCfg.steps.map(function (s) { return { skKey: s.skKey, target: s.target }; })
      };
      sCfg.preset = targetKey;
      if (typeof saveAll === "function") saveAll();
      if (typeof addLog === "function") {
        addLog(idx, "💾 已保存共用技能方案【" + cleanName + "】（共 " + sCfg.steps.length + " 階段），其他角色可直接下拉套用！", "log-sys");
      }
      panel.dataset.lastSig = "";
      window.renderAutoSkillBuilderPanel();
    };
    leftGroup.appendChild(saveBtn);

    if (customSkPresets[sCfg.preset]) {
      const delPresetBtn = mk("button", "background:#991b1b;border:1px solid #ef4444;color:#fff;padding:2px 6px;font-size:11px;border-radius:4px;cursor:pointer;", "🗑️");
      delPresetBtn.title = "刪除目前選取的自訂技能方案";
      delPresetBtn.onclick = function () {
        const target = customSkPresets[sCfg.preset];
        if (!target || !confirm("確定要刪除自訂技能方案【" + target.name + "】嗎？")) return;
        delete customSkPresets[sCfg.preset];
        sCfg.preset = "";
        if (typeof saveAll === "function") saveAll();
        panel.dataset.lastSig = "";
        window.renderAutoSkillBuilderPanel();
      };
      leftGroup.appendChild(delPresetBtn);
    }

    const foldBtn = mk("button", "background:#1e293b;border:1px solid #475569;color:#93c5fd;padding:2px 8px;font-size:11px;border-radius:4px;cursor:pointer;margin-left:auto;", autoSkFolded ? ("▼ 展開序列 (" + sCfg.steps.length + ")") : "▲ 收合序列");
    foldBtn.onclick = function () {
      autoSkFolded = !autoSkFolded;
      panel.dataset.lastSig = "";
      window.renderAutoSkillBuilderPanel();
    };

    topBar.append(leftGroup, foldBtn);
    panel.appendChild(topBar);

    if (autoSkFolded) return;

    const SEALED_SK = new Set(["teleport", "warp_portal", "ice_wall", "abracadabra"]);
    const learnableList = [];
    if (typeof SKILLS !== "undefined") {
      Object.keys(SKILLS).forEach(function (k) {
        const sk = SKILLS[k];
        if (!sk || sk.isQuest || sk.disabledSkill || SEALED_SK.has(k)) return;
        if (!sk.jobs || (!sk.jobs.includes("all") && !sk.jobs.includes(c.job))) return;
        learnableList.push({ key: k, name: sk.name, max: sk.max || 1 });
      });
    }

    const queueBox = mk("div", "display:flex;flex-direction:column;gap:3px;max-height:135px;overflow-y:auto;padding:4px;background:#141b29;border:1px solid #263345;border-radius:4px;margin:6px 0 5px 0;");
    let foundCurStep = false;

    if (!Array.isArray(sCfg.steps) || sCfg.steps.length === 0) {
      queueBox.appendChild(mk("div", "color:#64748b;text-align:center;padding:5px;", "尚未設定技能目標序列，可選擇上方流派預設或點擊下方「➕ 新增目標技能」"));
    } else {
      sCfg.steps.forEach(function (stp, sIdx) {
        const skDef = (typeof SKILLS !== "undefined" && stp.skKey) ? SKILLS[stp.skKey] : null;
        const maxCap = skDef ? (skDef.max || 1) : 10;
        const curLv = (c.skills && c.skills[stp.skKey]) || 0;
        const tarLv = Math.min(maxCap, Math.max(1, parseInt(stp.target, 10) || maxCap));
        const isJobMatch = !skDef || !skDef.jobs || skDef.jobs.includes("all") || skDef.jobs.includes(c.job);
        const isDone = curLv >= tarLv;
        const isCurrent = isJobMatch && !isDone && !foundCurStep;
        if (isCurrent) foundCurStep = true;

        const rowBg = isDone ? "#0f291e" : (isCurrent ? "#1e293b" : "#161d2b");
        const rowBd = isDone ? "#166534" : (isCurrent ? "#3b82f6" : "#26303d");
        const r = mk("div", "display:flex;align-items:center;gap:4px;background:" + rowBg + ";border:1px solid " + rowBd + ";border-radius:3px;padding:2px 5px;opacity:" + (isJobMatch ? "1" : "0.55") + ";");

        const stTag = isDone ? "✅" : (isCurrent ? "▶" : (isJobMatch ? "⏳" : "🔒"));
        r.appendChild(mk("span", "font-size:10px;color:" + (isDone ? "#4ade80" : (isCurrent ? "#60a5fa" : "#94a3b8")) + ";font-weight:bold;min-width:46px;", stTag + " 順序" + (sIdx + 1)));

        const sSel = mk("select", "background:#0f172a;color:#fff;border:1px solid #475569;border-radius:3px;padding:1px 4px;font-size:11px;max-width:165px;");
        if (!isJobMatch && skDef) {
          const lockOpt = document.createElement("option");
          lockOpt.value = stp.skKey;
          lockOpt.textContent = "🔒 " + skDef.name + " (他職/高階技)";
          lockOpt.selected = true;
          sSel.appendChild(lockOpt);
        }
        learnableList.forEach(function (item) {
          const o = document.createElement("option");
          o.value = item.key;
          o.textContent = item.name + " (Max " + item.max + ")";
          if (stp.skKey === item.key) o.selected = true;
          sSel.appendChild(o);

});
sSel.onchange = function () {
stp.skKey = sSel.value;
const nextDef = (typeof SKILLS !== "undefined") ? SKILLS[stp.skKey] : null;
stp.target = nextDef ? (nextDef.max || 1) : 1;
if (sCfg.enabled && typeof window.runAutoAllocateSkills === "function") window.runAutoAllocateSkills(idx, false);
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
const tInp = mk("input", "width:38px;background:#0f172a;color:#facc15;border:1px solid #475569;border-radius:3px;font-size:11px;text-align:center;padding:1px 2px;font-weight:bold;");
tInp.type = "number";
tInp.min = "1";
tInp.max = String(maxCap);
tInp.value = String(tarLv);
tInp.onchange = function () {
let v = parseInt(tInp.value, 10);
if (isNaN(v) || v < 1) v = 1;
if (v > maxCap) v = maxCap;
stp.target = v;
if (sCfg.enabled && typeof window.runAutoAllocateSkills === "function") window.runAutoAllocateSkills(idx, false);
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
const progTxt = mk("span", "font-size:10px;color:" + (isDone ? "#4ade80" : "#cbd5e1") + ";", "(" + curLv + "/" + tarLv + ")");
const btnWrap = mk("div", "margin-left:auto;display:flex;gap:2px;");
const upB = mk("button", "padding:0 4px;font-size:10px;background:#334155;", "↑");
upB.disabled = sIdx === 0;
upB.onclick = function () {
const tmp = sCfg.steps[sIdx - 1];
sCfg.steps[sIdx - 1] = sCfg.steps[sIdx];
sCfg.steps[sIdx] = tmp;
if (typeof saveAll === "function") saveAll();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
const dnB = mk("button", "padding:0 4px;font-size:10px;background:#334155;", "↓");
dnB.disabled = sIdx === sCfg.steps.length - 1;
dnB.onclick = function () {
const tmp = sCfg.steps[sIdx + 1];
sCfg.steps[sIdx + 1] = sCfg.steps[sIdx];
sCfg.steps[sIdx] = tmp;
if (typeof saveAll === "function") saveAll();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
const delB = mk("button", "padding:0 4px;font-size:10px;background:#991b1b;border-color:#ef4444;", "✖");
delB.onclick = function () {
sCfg.steps.splice(sIdx, 1);
if (typeof saveAll === "function") saveAll();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
btnWrap.append(upB, dnB, delB);
r.append(sSel, mk("span", "color:#94a3b8;", "➔ Lv."), tInp, progTxt, btnWrap);
queueBox.appendChild(r);
});
}
panel.appendChild(queueBox);
const footBar = mk("div", "display:flex;gap:6px;align-items:center;");
const addStepBtn = mk("button", "flex:1;background:#0f766e;border:1px solid #14b8a6;color:#fff;padding:3px 6px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;", "➕ 新增下一階段技能（自動補前置）");
addStepBtn.onclick = function () {
if (learnableList.length === 0) return;
const usedSet = new Set(sCfg.steps.map(function (x) { return x.skKey; }));
const pick = learnableList.find(function (x) { return !usedSet.has(x.key); }) || learnableList[0];
sCfg.steps.push({ skKey: pick.key, target: pick.max });
if (sCfg.enabled && typeof window.runAutoAllocateSkills === "function") window.runAutoAllocateSkills(idx, false);
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
const runNowBtn = mk("button", "background:#2563eb;border:1px solid #60a5fa;color:#fff;padding:3px 8px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;", "⚡ 立即依序分配");
runNowBtn.disabled = (c.skillPts || 0) <= 0;
runNowBtn.onclick = function () {
const prevOn = sCfg.enabled;
sCfg.enabled = true;
const spent = typeof window.runAutoAllocateSkills === "function" ? window.runAutoAllocateSkills(idx, false) : 0;
sCfg.enabled = prevOn;
if (spent <= 0) alert("目前沒有可分配的技能點，或序列中目前職業的目標技能皆已達標！");
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
const clearBtn = mk("button", "background:#475569;border:1px solid #64748b;color:#e2e8f0;padding:3px 8px;font-size:11px;border-radius:4px;cursor:pointer;", "清空");
clearBtn.onclick = function () {
sCfg.steps = [];
sCfg.preset = "";
if (typeof saveAll === "function") saveAll();
panel.dataset.lastSig = "";
window.renderAutoSkillBuilderPanel();
};
footBar.append(addStepBtn, runNowBtn, clearBtn);
panel.appendChild(footBar);
} catch (e) {}
};
subViewTree.appendChild(skWrap);
if (typeof window.renderAutoSkillBuilderPanel === "function") window.renderAutoSkillBuilderPanel();
if (typeof window.renderSkillPreview === "function") window.renderSkillPreview();
const subViewRule = mk("div", "display:none;flex-direction:column;gap:8px;width:100%;");subViewRule.id = "ro-sub-sk-rule";
function switchSkillSub(sub) {
const isTree = sub === "tree";
subBtnTree.style.background = isTree ? "#1d4ed8" : "transparent";
subBtnTree.style.color = isTree ? "#fff" : "#94a3b8";
subBtnRule.style.background = isTree ? "transparent" : "#1d4ed8";
subBtnRule.style.color = isTree ? "#94a3b8" : "#fff";
subViewTree.style.display = isTree ? "flex" : "none";
subViewRule.style.display = isTree ? "none" : "flex";
}
subBtnTree.onclick = function () { switchSkillSub("tree"); };
subBtnRule.onclick = function () {
switchSkillSub("rule");
if (typeof syncPage2SkillRulesUI === "function") syncPage2SkillRulesUI(true);
};
pageSkill.append(subViewTree, subViewRule);
wideLeft.appendChild(pageSkill);
const pageBank = mk("div", "display:none;flex-direction:column;gap:8px;width:100%;");
pageBank.id = "ro-page-bank";
const midH3s = Array.from(midCol.querySelectorAll("h3"));
if (midH3s.length >= 2) {
const whBox = mk("div", "background:#141920;border:1px solid #2c3e50;border-radius:6px;padding:10px;max-height:78vh;overflow-y:auto;width:100%;");
whBox.id = "ro-right-wh-box";
let cur = midH3s[1], mv = [];
while (cur) { mv.push(cur); cur = cur.nextElementSibling; }
mv.forEach(function (x) { whBox.appendChild(x); });
midH3s[1].style.marginTop = "0";
pageBank.appendChild(whBox);
}
wideLeft.appendChild(pageBank);
root.insertBefore(wideLeft, rightCol);
const stTag = document.createElement("style");
stTag.textContent =
"#skills-box > div[id^='sk-desc-'] { grid-column: 1 / -1; }" +
"#ro-page-bank [id*='inv'], #ro-page-bank .inv-list { max-height: 64vh !important; }";
document.head.appendChild(stTag);
function applyTab(tab) {
curMainTab = tab;
const list = [
{ k: "char", b: btn1, p: pageChar },
{ k: "skill", b: btn2, p: pageSkill },
{ k: "bank", b: btn3, p: pageBank }
];
list.forEach(function (item) {
const on = item.k === tab;
item.b.style.background = on ? "#2563eb" : "transparent";
item.b.style.color = on ? "#ffffff" : "#94a3b8";
item.p.style.display = on ? "flex" : "none";
});
if (tab === "char") {
const midWin = document.getElementById("ro-classic-mid-win");
if (midWin) midWin.dataset.lastSig = "";
if (typeof renderClassicLayout === "function") renderClassicLayout();
if (typeof syncRebirthUI === "function") syncRebirthUI();
} else if (tab === "skill") {
if (typeof window.renderAutoSkillBuilderPanel === "function") window.renderAutoSkillBuilderPanel();
if (typeof window.renderSkillPreview === "function") window.renderSkillPreview();
applySkillTierFilter();
if (typeof syncPage2SkillRulesUI === "function") syncPage2SkillRulesUI(true);
}

}

btn1.onclick = function () { applyTab("char"); };
btn2.onclick = function () { applyTab("skill"); };
btn3.onclick = function () { applyTab("bank"); };
applyTab("char");
}
function renderClassicLayout() {
try {
const c = state.chars[activeIdx];
const root = document.getElementById("ro-wide-left-shell")
? document.getElementById("ro-wide-left-shell").parentElement
: document.querySelector(".workspace");
if (!c || !root) return;
if (!document.getElementById("ro-three-tab-bar")) {
setupThreePageShell(root, root.children[0], root.children[1], root.children[2]);
}
const midCol = document.getElementById("ro-page-char") ? document.getElementById("ro-page-char").children[1] : root.children[1];
if (!midCol) return;
Array.from(midCol.children).forEach(function (ch) {
if (ch.id !== "ro-classic-mid-win" && ch.id !== "ro-multi-party-bar" && ch.id !== "ro-moved-job-box") ch.style.display = "none";
});

const oldSt = document.getElementById("ro-custom-stat-box"), oldDer = document.getElementById("ro-extra-derived-box");
if (oldSt) oldSt.style.display = "none";
if (oldDer) oldDer.style.display = "none";
const st = getStats(c), eqObj = c.equip || {}, jName = JOBS[c.job] ? JOBS[c.job].name : c.job;
const totPts = c.statPts || 0;
const pMap = {}; let pUsed = 0;
if (oldSt) {
oldSt.querySelectorAll(".stat-row").forEach(function (r) {
const m = r.textContent.match(/(STR|AGI|VIT|INT|DEX|LUK):\s*(\d+)(?:\s*\x2b(\d+))?/);
if (m && m[3]) pMap[m[1]] = parseInt(m[3], 10);
});
const mc = oldSt.textContent.match(/-(\d+)/);
if (mc) pUsed = parseInt(mc[1], 10);
}
let win = document.getElementById("ro-classic-mid-win");
if (!win) { win = mk("div"); win.id = "ro-classic-mid-win"; midCol.appendChild(win); }
const curTabIdx = typeof activeIdx !== "undefined" ? activeIdx : 0;
const c = state.chars[curTabIdx] || state.chars[0];
const eqObj = c.equip || {};
const basicLvSig = (c.skills && c.skills.basic) || 0;
const slotDetailSig = ["head_top","head_mid","head_low","r_hand","l_hand","armor","garment","shoes","acc1","acc2"].map(function(sk){
  const it = eqObj[sk];
  return sk + ":" + (it ? (it.uid + "_" + it.dbId + "_" + (it.refine || 0)) : "empty");
}).join("|");
const renderSig = [curTabIdx, c.name, c.job, c.baseLv, c.jobLv, totPts, pUsed, c.skillPts || 0, basicLvSig, slotDetailSig, JSON.stringify(c.stats || {}), st.atk, st.matk, st.def].join("_");
if (win.dataset.lastSig === renderSig) return;
win.dataset.lastSig = renderSig;
win.innerHTML = "";

}
if (win.innerHTML !== "") {
if (typeof syncRebirthUI === "function") syncRebirthUI();

return;
}
const box = mk("div", "background:#161b22;border:1px solid #3b4d61;border-radius:6px;overflow:hidden;font-size:12px;color:#e6edf3;");
const remPts = totPts - pUsed;

// 子分頁切換列（裝備欄 vs 數值/自動配點）
const subSwitchBar = mk("div", "display:flex;gap:4px;background:#0b1120;padding:5px;border-bottom:1px solid #3b4d61;");
const subEqBtn = mk("button", "flex:1;padding:5px 6px;border-radius:4px;font-weight:bold;font-size:12px;cursor:pointer;border:1px solid " + (curCharSubTab === "eq" ? "#60a5fa" : "#334155") + ";background:" + (curCharSubTab === "eq" ? "#1d4ed8" : "#1e293b") + ";color:" + (curCharSubTab === "eq" ? "#fff" : "#94a3b8") + ";", "🛡️ 裝備欄 (Alt+Q)");
const subStatBtn = mk("button", "flex:1;padding:5px 6px;border-radius:4px;font-weight:bold;font-size:12px;cursor:pointer;border:1px solid " + (curCharSubTab === "stat" ? "#f59e0b" : "#334155") + ";background:" + (curCharSubTab === "stat" ? "#b45309" : "#1e293b") + ";color:" + (curCharSubTab === "stat" ? "#fff" : "#94a3b8") + ";", "📊 數值 / 自動配點" + (remPts > 0 ? " (剩" + remPts + ")" : ""));
subEqBtn.onclick = function () { curCharSubTab = "eq"; win.dataset.lastSig = ""; renderClassicLayout(); };
subStatBtn.onclick = function () { curCharSubTab = "stat"; win.dataset.lastSig = ""; renderClassicLayout(); };
subSwitchBar.append(subEqBtn, subStatBtn);
box.appendChild(subSwitchBar);

// 子分頁 1：裝備欄容器
const eqSubPane = mk("div", "display:" + (curCharSubTab === "eq" ? "block" : "none") + ";");
const t1 = mk("div", "background:linear-gradient(90deg,#1f3a52,#2c5275);padding:5px 8px;font-weight:bold;color:#fff;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #45688a;");
const t1Right = mk("div", "display:flex;align-items:center;gap:6px;");
t1Right.appendChild(mk("small", "color:#a3e4d7;", jName));
const unequipAllBtn = mk("button", "padding:1px 6px;font-size:10px;border-radius:3px;background:#7f1d1d;border:1px solid #ef4444;color:#fecaca;font-weight:bold;cursor:pointer;", "📦 一鍵全卸");
unequipAllBtn.title = "將身上所有穿戴中的裝備安全卸回共用倉庫";
unequipAllBtn.onclick = function () {
  if (!c.equip || typeof unequipSlot !== "function") return;
  const slots = Object.keys(c.equip).filter(function (sl) { return !!c.equip[sl]; });
  if (slots.length === 0) return;
  slots.forEach(function (sl) { unequipSlot(sl, true); });
  win.dataset.lastSig = "";
  if (typeof saveAll === "function") saveAll(true);
  if (typeof renderUI === "function") renderUI();
};
t1Right.appendChild(unequipAllBtn);
t1.append(mk("span", "", "🛡️ 裝備欄 (Alt+Q)"), t1Right);
eqSubPane.appendChild(t1);

if (Array.isArray(st._activeSets) && st._activeSets.length > 0) {
  const setBannerWrap = mk("div", "background:linear-gradient(90deg,#2e1065,#1e1b4b);border-bottom:1px solid #6366f1;padding:5px 8px;font-size:11px;cursor:pointer;user-select:none;");
  const setTopLine = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;");
  const setNamesTxt = st._activeSets.map(function (as) { return as.name; }).join("、");
  const titleSpan = mk("span", "color:#facc15;font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;", "✨ 已啟動套裝 (" + st._activeSets.length + ")：" + setNamesTxt);
  titleSpan.title = setNamesTxt;
  const toggleBadge = mk("span", "background:#312e81;border:1px solid #818cf8;color:#e0e7ff;padding:1px 6px;border-radius:3px;font-size:10px;white-space:nowrap;flex-shrink:0;", openEqSetBanner ? "收起 ▲" : "詳情 ▼");
  setTopLine.append(titleSpan, toggleBadge);
  setBannerWrap.appendChild(setTopLine);

  if (openEqSetBanner) {
    const detailList = mk("div", "margin-top:5px;padding-top:5px;border-top:1px dashed #4f46e5;display:flex;flex-direction:column;gap:4px;line-height:1.45;cursor:default;");
    detailList.onclick = function (e) { e.stopPropagation(); };
    st._activeSets.forEach(function (as) {
      const itemDiv = mk("div", "background:rgba(15,23,42,0.75);border:1px solid #3730a3;border-radius:4px;padding:4px 6px;");
      itemDiv.appendChild(mk("div", "color:#fde047;font-weight:bold;", "★ " + as.name));
      itemDiv.appendChild(mk("div", "color:#c7d2fe;font-size:10px;margin-top:1px;", as.desc));
      detailList.appendChild(itemDiv);
    });
    setBannerWrap.appendChild(detailList);
  }

  setBannerWrap.onclick = function () {
    openEqSetBanner = !openEqSetBanner;
    win.dataset.lastSig = "";
    renderClassicLayout();
  };
  eqSubPane.appendChild(setBannerWrap);
}

const doll = mk("div", "display:grid;grid-template-columns:minmax(0,1fr) 82px minmax(0,1fr);gap:6px;padding:8px;background:#11151a;align-items:center;");

const rHandDb = (eqObj.r_hand && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === eqObj.r_hand.dbId; }) : null;
const rHandCleanName = rHandDb ? rHandDb.name : (eqObj.r_hand ? String(eqObj.r_hand.dbId || "").replace(/^(ex_|norm_|shop_)/, "") : "");
const isRHandBow = !!(eqObj.r_hand && /弓|弩/.test(rHandCleanName));
if (!isRHandBow && c.equippedArrowId) {
  c.equippedArrowId = "";
}
const isRHand2H = !!(eqObj.r_hand && !isRHandBow && ((rHandDb && rHandDb.hand === "2h") || /雙手|巨劍|拳刃|剛尼爾|三叉戟|毀滅之杖|大巫師|龍息|天龍|風鷹|影武|神匠|電子吉他|薔薇軟鞭/.test(rHandCleanName)));
const buildSlots = function (list) {
const d = mk("div");
list.forEach(function (pair) {
const k = pair[0], lbl = pair[1];
if (k === "l_hand" && isRHand2H && eqObj.r_hand) {
  const rIt = eqObj.r_hand;
  const mirrorBtn = mk("div", "background:#161c24;border:1px dashed #475569;border-radius:4px;padding:4px 6px;margin-bottom:4px;cursor:pointer;min-height:32px;display:flex;flex-direction:column;justify-content:center;overflow:hidden;opacity:0.75;");
  mirrorBtn.title = "雙手武器已同時佔用左右手（點擊可卸下）";
  mirrorBtn.onclick = function () {
    if (openEqSlotDesc === "r_hand") openEqSlotDesc = null;
    if (typeof unequipSlot === "function") unequipSlot("r_hand");
  };
  mirrorBtn.appendChild(mk("span", "font-size:9px;color:#64748b;line-height:1.1;", "左手(雙手佔用)"));
  const mRefStr = (rIt.refine > 0) ? ("+" + rIt.refine + " ") : "";
  const mCardStr = (rIt.cards && rIt.cards.length) ? ("[" + rIt.cards.length + "卡]") : "";
  mirrorBtn.appendChild(mk("span", "font-size:11px;color:#94a3b8;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;", mRefStr + rHandCleanName + mCardStr));
  d.appendChild(mirrorBtn);
  return;
}
if (k === "l_hand" && isRHandBow) {

  const arrowBox = mk("div", "background:#1e252e;border:1px solid " + (c.equippedArrowId ? "#38bdf8" : "#ef4444") + ";border-radius:4px;padding:3px 5px;margin-bottom:4px;min-height:32px;display:flex;flex-direction:column;justify-content:center;");
  arrowBox.appendChild(mk("span", "font-size:9px;color:#93c5fd;line-height:1.1;", "🏹 左手箭矢(Arrow)"));
  const aSel = mk("select", "width:100%;background:#0f172a;color:#facc15;border:1px solid #475569;border-radius:3px;padding:1px 2px;font-size:10px;font-weight:bold;margin-top:2px;cursor:pointer;");
  const optNone = document.createElement("option");
  optNone.value = "";
  optNone.textContent = isRHandBow ? "⚠️ 未裝箭矢(無法攻擊)" : "卸下箭矢";
  if (!c.equippedArrowId) optNone.selected = true;
  aSel.appendChild(optNone);
  const arrowStore = (typeof state !== "undefined" && state && state.arrows) ? state.arrows : {};
  (window.ARROW_DB || []).forEach(function (ar) {
    const cnt = Math.max(0, Math.floor(arrowStore[ar.id] || 0));
    if (cnt <= 0 && c.equippedArrowId !== ar.id) return;
    const o = document.createElement("option");
    o.value = ar.id;
    o.textContent = ar.name + " [剩" + cnt + "支]";
    if (c.equippedArrowId === ar.id) o.selected = true;
    aSel.appendChild(o);
  });

  aSel.onchange = function () {
    c.equippedArrowId = aSel.value || "";
    win.dataset.lastSig = "";
    if (typeof saveAll === "function") saveAll();
    if (typeof renderUI === "function") renderUI();
  };
  arrowBox.appendChild(aSel);
  d.appendChild(arrowBox);
  return;
}
const it = eqObj[k];
const btn = mk("div", "background:#1e252e;border:1px solid #303a46;border-radius:4px;padding:4px 6px;margin-bottom:4px;min-height:32px;display:flex;flex-direction:column;justify-content:center;overflow:hidden;");

const dbForSlot = it && typeof EQ_DB !== "undefined" ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
const freeSlotsCnt = (it && dbForSlot) ? Math.max(0, (dbForSlot.slots || 0) - (Array.isArray(it.cards) ? it.cards.length : 0)) : 0;

const topLine = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:3px;");
topLine.appendChild(mk("span", "font-size:9px;color:#7f8c8d;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;", lbl));
const actGrp = mk("div", "display:flex;align-items:center;gap:2px;flex-shrink:0;");
const swapBtn = mk("button", "padding:0 4px;font-size:9px;line-height:1.3;border-radius:3px;background:#0f766e;border:1px solid #14b8a6;color:#fff;font-weight:bold;cursor:pointer;", "🔄更換");
swapBtn.type = "button";
swapBtn.title = "從倉庫挑選符合此部位與當前角色職業/等級限制的裝備直接穿戴或替換";
swapBtn.onclick = function (e) {
  e.preventDefault();
  e.stopPropagation();
  if (typeof window._equipSlotFromBankPicker === "function") window._equipSlotFromBankPicker(k, lbl);
};
actGrp.appendChild(swapBtn);
if (it) {
  if (freeSlotsCnt > 0) {
    const sockBtn = mk("button", "padding:0 4px;font-size:9px;line-height:1.3;border-radius:3px;background:#1d4ed8;border:1px solid #60a5fa;color:#fff;font-weight:bold;cursor:pointer;", "🃏插卡");
    sockBtn.type = "button";
    sockBtn.title = "直接從倉庫挑選符合部位的卡片鑲嵌到此裝備（剩餘空槽：" + freeSlotsCnt + "）";
    sockBtn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window._socketEquippedSlot === "function") window._socketEquippedSlot(k);
    };
    actGrp.appendChild(sockBtn);
  }
  const unequipBtn = mk("button", "padding:0 4px;font-size:9px;line-height:1.3;border-radius:3px;background:#991b1b;border:1px solid #ef4444;color:#fecaca;font-weight:bold;cursor:pointer;", "卸下");
  unequipBtn.type = "button";
  unequipBtn.title = "卸下此部位裝備放回共用倉庫";
  unequipBtn.onclick = function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (openEqSlotDesc === k) openEqSlotDesc = null;
    if (typeof unequipSlot === "function") {
      unequipSlot(k);
    } else if (c && c.equip && c.equip[k]) {
      const removed = Object.assign({}, c.equip[k], { _unequipped: true });
      if (Array.isArray(state.invEq)) {
        const maxU = state.invEq.reduce(function (m, x) { return Math.max(m, Number(x.uid) || 0); }, 0);
        removed.uid = maxU + 1;
        state.invEq.push(removed);
      }
      delete c.equip[k];
      if (typeof saveAll === "function") saveAll(true);
    }
    win.dataset.lastSig = "";
    renderClassicLayout();
    if (typeof renderUI === "function") renderUI();
  };
  actGrp.appendChild(unequipBtn);
  const qBtn = mk("button", "padding:0 4px;font-size:9px;line-height:1.3;border-radius:3px;background:" + (openEqSlotDesc === k ? "#2563eb" : "#334155") + ";border:1px solid #64748b;color:#facc15;cursor:pointer;", openEqSlotDesc === k ? "收起" : "?");
  qBtn.type = "button";
  qBtn.title = "單獨展開／收起此裝備詳細說明";
  qBtn.onclick = function (e) {
    e.preventDefault();
    e.stopPropagation();
    openEqSlotDesc = (openEqSlotDesc === k) ? null : k;
    win.dataset.lastSig = "";
    renderClassicLayout();
  };
  actGrp.appendChild(qBtn);
}
topLine.appendChild(actGrp);

btn.appendChild(topLine);

const db = it && typeof EQ_DB !== "undefined" ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
const cleanEqLabel = it ? (db ? db.name : String(it.dbId || "").replace(/^(ex_|norm_|shop_)/, "")) : "";
const refStr = (it && it.refine > 0) ? ("+" + it.refine + " ") : "";
const cardStr = (it && it.cards && it.cards.length) ? ("[" + it.cards.length + "卡]") : "";
const txt = it ? (refStr + cleanEqLabel + cardStr) : "空";
btn.appendChild(mk("span", "font-size:11px;color:" + (it ? "#4fc3f7" : "#4a5568") + ";font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;", txt));
d.appendChild(btn);

if (it && openEqSlotDesc === k) {
  const descBox = mk("div", "background:#0f172a;border:1px solid #3b82f6;border-radius:4px;padding:5px 6px;margin:-2px 0 5px 0;font-size:10px;line-height:1.45;color:#cbd5e1;");
  const statsArr = [];
  if (db) {
    if (db.atk) statsArr.push("ATK+" + db.atk);
    if (db.matk) statsArr.push("MATK+" + db.matk);
    if (db.def) statsArr.push("DEF+" + db.def);
    statsArr.push("洞數:" + (db.slots || 0));
  }
  if (it.refine > 0) statsArr.push("精煉+" + it.refine);
  descBox.appendChild(mk("div", "color:#4ade80;font-weight:bold;", statsArr.length > 0 ? statsArr.join(" ｜ ") : "基礎裝備"));
  const eqRoSpec = (db && typeof window.getROEquipSpecByName === "function") ? window.getROEquipSpecByName(db.name) : null;
  if (eqRoSpec) {
    descBox.appendChild(mk("div", "color:#93c5fd;margin-top:2px;", "📋 Lv." + (eqRoSpec.reqLv || 1) + (eqRoSpec.reqRebirth ? "·需轉生" : "") + "｜" + eqRoSpec.label));
  }
  const newEqSpec = (typeof window.NEW_EQUIPS !== "undefined" && window.NEW_EQUIPS[cleanEqLabel]) ? window.NEW_EQUIPS[cleanEqLabel] : ((typeof window.NORMAL_EQUIPS !== "undefined" && window.NORMAL_EQUIPS[cleanEqLabel]) ? window.NORMAL_EQUIPS[cleanEqLabel] : null);
  if (newEqSpec && newEqSpec.specialDesc) {
    descBox.appendChild(mk("div", "color:#e879f9;margin-top:2px;font-weight:bold;", "✨ " + newEqSpec.specialDesc));
  } else if (db && db.desc) {
    descBox.appendChild(mk("div", "color:#cbd5e1;margin-top:2px;", "📝 " + db.desc.replace(/^【[^】]+】/, "")));
  }

  if (cleanEqLabel === "古代奧丁神鎧") {
    const odinRow = mk("div", "margin-top:4px;padding-top:4px;border-top:1px dashed #334155;display:flex;align-items:center;justify-content:space-between;gap:4px;");
    if (it.odinAttr) {
      odinRow.appendChild(mk("span", "color:#facc15;font-weight:bold;", "🔒 已附魔神性：【" + it.odinAttr + " 祝福】（永久鎖定）"));
    } else {
      odinRow.appendChild(mk("span", "color:#93c5fd;", "🔮 尚未選擇神性屬性"));
      const odinBtn = mk("button", "padding:1px 6px;font-size:10px;background:#7e22ce;border:1px solid #c084fc;color:#fff;font-weight:bold;border-radius:3px;cursor:pointer;", "✨ 自選屬性(限1次)");
      odinBtn.onclick = function (e) { e.stopPropagation(); window._chooseOdinArmorAttr(k, true); };
      odinRow.appendChild(odinBtn);
    }
    descBox.appendChild(odinRow);
  }

  if (Array.isArray(it.cards) && it.cards.length > 0) {


    it.cards.forEach(function (cid) {
      const cd = typeof resolveCardMeta === "function" ? resolveCardMeta(cid) : { name: cid, desc: "" };
      descBox.appendChild(mk("div", "color:#facc15;margin-top:2px;", "🃏 " + cd.name + "：" + (cd.desc || "")));
    });
  } else {
    descBox.appendChild(mk("div", "color:#64748b;margin-top:1px;", "尚未鑲嵌卡片（點裝備名稱可卸下）"));
  }
  d.appendChild(descBox);
}
});
return d;
};


const midAvatar = mk("div", "text-align:center;");
midAvatar.append(mk("div", "font-size:36px;line-height:1.1;", jobIcon(c.job)), mk("div", "font-size:11px;color:#f1c40f;font-weight:bold;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;", c.name), mk("div", "font-size:9px;color:#7f8c8d;margin-top:2px;", "點裝備卸下"));
doll.append(buildSlots(L_SLOTS), midAvatar, buildSlots(R_SLOTS));
eqSubPane.appendChild(doll);
box.appendChild(eqSubPane);

// 子分頁 2：人物能力屬性狀態欄 + 升級自動配點容器
const statSubPane = mk("div", "display:" + (curCharSubTab === "stat" ? "block" : "none") + ";");
const t2 = mk("div", "background:linear-gradient(90deg,#1f3a52,#2c5275);padding:5px 8px;font-weight:bold;color:#fff;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #45688a;");
const t2Right = mk("div", "display:flex;align-items:center;gap:6px;");
t2Right.appendChild(mk("small", "color:#f1c40f;", "剩餘點數: " + remPts));
const washStatCost = getResetWashCost(c);
const washStatBtn = mk("button", "padding:1px 6px;font-size:10px;background:#7c2d12;border:1px solid #f97316;color:#ffedd5;border-radius:3px;cursor:pointer;font-weight:bold;", "🔄 點數重置(" + (washStatCost >= 10000 ? (washStatCost / 10000) + "萬z" : washStatCost + "z") + ")");
washStatBtn.title = "花費 " + washStatCost.toLocaleString() + " Zeny 完整退還所有素質點數";
washStatBtn.onclick = window._resetCharStatsOnly;
t2Right.appendChild(washStatBtn);
t2.append(mk("span", "", "📊 人物能力屬性狀態欄 (Alt+A)"), t2Right);
statSubPane.appendChild(t2);

const tbl = mk("table", "width:100%;border-collapse:collapse;background:#141920;font-size:11px;table-layout:fixed;");
const hasPend = pMap && Object.keys(pMap).some(function (k) { return (pMap[k] || 0) > 0; });
let pvSt = st;
if (hasPend && typeof getStats === "function") {
  const pvChar = Object.assign({}, c, {
    stats: Object.assign({}, c.stats || {}, {
      STR: ((c.stats && c.stats.STR) || 1) + (pMap.STR || 0),
      AGI: ((c.stats && c.stats.AGI) || 1) + (pMap.AGI || 0),
      VIT: ((c.stats && c.stats.VIT) || 1) + (pMap.VIT || 0),
      INT: ((c.stats && c.stats.INT) || 1) + (pMap.INT || 0),
      DEX: ((c.stats && c.stats.DEX) || 1) + (pMap.DEX || 0),
      LUK: ((c.stats && c.stats.LUK) || 1) + (pMap.LUK || 0)
    })
  });
  pvSt = getStats(pvChar);
}
function pvDiff(v1, v2) {
  if (!hasPend || v1 === v2) return String(v1);
  const d = v2 - v1;
  return v1 + "➔" + v2 + "(" + (d > 0 ? "+" : "") + d + ")";
}
const tb = mk("tbody");
const pflee = Math.max(1, Math.floor(((c.stats && c.stats.LUK) || 1) / 10) + 1);
const pvPflee = Math.max(1, Math.floor((((c.stats && c.stats.LUK) || 1) + (pMap.LUK || 0)) / 10) + 1);
const curFleeStr = (st.flee || 10) + "+" + pflee;
const pvFleeStr = (pvSt.flee || 10) + "+" + pvPflee;
const der = [
  ["Atk", pvDiff(st.atk, pvSt.atk), "Def", pvDiff(st.def, pvSt.def)],
  ["Matk", pvDiff(st.matk, pvSt.matk), "Mdef", pvDiff(st.mdef || 0, pvSt.mdef || 0)],
  ["Hit", pvDiff(st.hit || 10, pvSt.hit || 10), "Flee", (!hasPend || curFleeStr === pvFleeStr) ? curFleeStr : (curFleeStr + "➔" + pvFleeStr)],
  ["Crit", pvDiff(st.crit || 1, pvSt.crit || 1), "Aspd", (!hasPend || st.aspd === pvSt.aspd) ? String(st.aspd) : (st.aspd + "➔" + pvSt.aspd)],
  ["MaxHP", pvDiff(st.maxHp, pvSt.maxHp), "MaxSP", pvDiff(st.maxSp, pvSt.maxSp)],
  ["Pt", remPts, "Base", "Lv." + c.baseLv],
  ["隊伍", c.partyId > 0 ? (c.partyId + "隊") : "單練", "Job", "Lv." + c.jobLv]
];
const curStatCap = typeof window.getMaxStatCap === "function" ? window.getMaxStatCap(c) : 99;
[["STR", "Str"], ["AGI", "Agi"], ["VIT", "Vit"], ["INT", "Int"], ["DEX", "Dex"], ["LUK", "Luk"]].forEach(function (pair, i) {
const k = pair[0], lbl = pair[1];
const base = (c.stats && c.stats[k]) || 1, add = pMap[k] || 0, cur = base + add;
const cost = typeof window.getStatCost === "function" ? window.getStatCost(cur, curStatCap) : 2;
const tr = mk("tr");
const td = function (css, tx) {
  return mk("td", "border:1px solid #26303d;padding:3px 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" + css, tx);
};
const vTd = td("color:#fff;font-weight:bold;text-align:right;width:36px;", String(base));
if (add > 0) vTd.appendChild(mk("span", "color:#2ecc71;", "+" + add));

const bTd = mk("td", "border:1px solid #26303d;padding:2px;width:136px;text-align:center;white-space:nowrap;");
const mkSBtn = function (txt, bg, bd, dis, fn) {
  const b = mk("button", "background:" + bg + ";color:#fff;border:1px solid " + bd + ";border-radius:2px;padding:1px 4px;margin:0 1px;font-size:10px;font-weight:bold;cursor:" + (dis ? "default" : "pointer") + ";opacity:" + (dis ? "0.35" : "1") + ";", txt);
  b.disabled = dis;
  b.onclick = fn;
  return b;
};

const canDec = add > 0;
const canInc = cur < curStatCap && remPts >= cost;

bTd.appendChild(mkSBtn("-10", "#450a0a", "#dc2626", !canDec, function () {
  for (let s = 0; s < 10; s++) {
    if (((pMap && pMap[k]) || 0) <= 0) break;
    if (window._unstageStat) window._unstageStat(k);
  }
}));
bTd.appendChild(mkSBtn("-", "#7f1d1d", "#ef4444", !canDec, function () {
  if (window._unstageStat) window._unstageStat(k);
}));
bTd.appendChild(mkSBtn("+", "#1e3a8a", "#3b82f6", !canInc, function () {
  if (window._stageStat) window._stageStat(k);
}));
bTd.appendChild(mkSBtn("+10", "#1d4ed8", "#60a5fa", !canInc, function () {
  for (let s = 0; s < 10; s++) {
    const nowC = ((c.stats && c.stats[k]) || 1) + ((pMap && pMap[k]) || 0);
    const needC = typeof window.getStatCost === "function" ? window.getStatCost(nowC, curStatCap) : 2;
    const leftP = (c.statPts || 0) - Object.keys(pMap || {}).reduce(function (acc, key) {
      let sum = 0;
      const bV = (c.stats && c.stats[key]) || 1;
      for (let x = 0; x < (pMap[key] || 0); x++) {
        sum += typeof window.getStatCost === "function" ? window.getStatCost(bV + x, curStatCap) : 2;
      }
      return acc + sum;
    }, 0);
    if (nowC >= curStatCap || leftP < needC) break;
    if (window._stageStat) window._stageStat(k);
  }
}));
bTd.appendChild(mkSBtn("Max", "#172554", "#3b82f6", !canInc, function () {
  if (window._stageMaxStat) window._stageMaxStat(k);
}));

const d = der[i] || ["", "", "", ""];
tr.append(
  td("color:#8ab4f8;font-weight:bold;width:28px;", lbl),
  vTd,
  bTd,
  td("color:#95a5a6;font-size:10px;text-align:center;width:20px;", cur >= curStatCap ? "-" : String(cost)),
  td("color:#a3e4d7;font-size:10px;width:40px;", d[0]),
  td(i === 5 ? "color:#f1c40f;font-weight:bold;text-align:right;width:68px;" : "color:#fff;font-weight:bold;text-align:right;width:68px;", String(d[1])),
  td("color:#a3e4d7;font-size:10px;width:42px;", d[2]),
  td("color:#fff;font-weight:bold;text-align:right;width:62px;", String(d[3]))
);
tb.appendChild(tr);
});

if (der[6]) {
  const tr7 = mk("tr");
  const td7 = function (css, tx) {
    return mk("td", "border:1px solid #26303d;padding:3px 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" + css, tx);
  };
  tr7.append(
    td7("color:#8b949e;text-align:center;", ""),
    td7("", ""),
    td7("", ""),
    td7("", ""),
    td7("color:#a3e4d7;font-size:10px;", der[6][0]),
    td7("color:#fff;font-weight:bold;text-align:right;", String(der[6][1])),
    td7("color:#a3e4d7;font-size:10px;", der[6][2]),
    td7("color:#fff;font-weight:bold;text-align:right;", String(der[6][3]))
  );
  tb.appendChild(tr7);
}
tbl.appendChild(tb);
statSubPane.appendChild(tbl);
if (Array.isArray(st._activeSets) && st._activeSets.length > 0) {
const setBox = mk("div", "background:#1e1b4b;border-top:1px solid #4f46e5;padding:5px 8px;font-size:11px;line-height:1.5;");
setBox.appendChild(mk("div", "color:#facc15;font-weight:bold;margin-bottom:2px;", "✨ 已啟動套裝共鳴 (" + st._activeSets.length + " 套)："));
st._activeSets.forEach(function (as) {
setBox.appendChild(mk("div", "color:#a5b4fc;", "• " + as.name + "：" + as.desc));
});
statSubPane.appendChild(setBox);
}

// ==================== 階梯式順序目標自動配點介面 ====================
if (typeof window.ensureCharAutoStatCfg === "function") {
  const aCfg = window.ensureCharAutoStatCfg(c);
  const autoWrap = mk("div", "background:#0f172a;border-top:1px solid #2c3e50;padding:6px 8px;font-size:11px;");

  // 頂部開關與流派預設列
  const topBar = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;");
  const chkLbl = mk("label", "display:inline-flex;align-items:center;gap:4px;cursor:pointer;color:#4ade80;font-weight:bold;");
  const chk = document.createElement("input");
  chk.type = "checkbox";
  chk.checked = !!aCfg.enabled;
  chk.onchange = function () {
    aCfg.enabled = chk.checked;
    if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") {
      window.runAutoAllocateStats(activeIdx, false);
    }
    if (typeof saveAll === "function") saveAll();
    win.dataset.lastSig = "";
    renderClassicLayout();
  };
  chkLbl.append(chk, mk("span", "", "⚙️ 升級依序自動配點"));

  if (typeof state !== "undefined" && (!state.customStatPresets || typeof state.customStatPresets !== "object")) {
    state.customStatPresets = {};
  }
  const customPresets = (typeof state !== "undefined" && state.customStatPresets) ? state.customStatPresets : {};
  const builtinPresets = window.STAT_BUILD_PRESETS || {};
  const allPresets = Object.assign({}, builtinPresets, customPresets);

  const presetWrap = mk("div", "display:flex;align-items:center;gap:4px;flex-wrap:wrap;");
  const pSel = mk("select", "background:#1e293b;color:#facc15;border:1px solid #475569;border-radius:3px;padding:2px 4px;font-size:11px;max-width:155px;");

  if (Object.keys(customPresets).length > 0) {
    const grpCustom = document.createElement("optgroup");
    grpCustom.label = "⭐ 我的自訂保存方案 (可跨角複製)";
    Object.keys(customPresets).forEach(function (ck) {
      const opt = document.createElement("option");
      opt.value = ck;
      opt.textContent = customPresets[ck].name;
      if (aCfg.preset === ck) opt.selected = true;
      grpCustom.appendChild(opt);
    });
    pSel.appendChild(grpCustom);
  }

  const grpBuilt = document.createElement("optgroup");
  grpBuilt.label = "📚 內建流派預設";
  Object.keys(builtinPresets).forEach(function (pk) {
    const opt = document.createElement("option");
    opt.value = pk;
    opt.textContent = builtinPresets[pk].name;
    if (aCfg.preset === pk) opt.selected = true;
    grpBuilt.appendChild(opt);
  });
  pSel.appendChild(grpBuilt);

  pSel.onchange = function () {
    const chosen = allPresets[pSel.value];
    aCfg.preset = pSel.value;
    if (chosen) {
      aCfg.steps = chosen.steps.map(function (s) { return { stat: s.stat, target: s.target }; });
      if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") {
        window.runAutoAllocateStats(activeIdx, false);
      }
      if (typeof addLog === "function") {
        addLog(activeIdx, "📋 已複製套用配點方案：【" + chosen.name + "】！", "log-sys");
      }
    }
    if (typeof saveAll === "function") saveAll();
    win.dataset.lastSig = "";
    renderClassicLayout();
  };

  const applyBtn = mk("button", "background:#2563eb;border:1px solid #60a5fa;color:#fff;padding:2px 6px;font-size:11px;border-radius:3px;font-weight:bold;", "套用");
  applyBtn.title = "將選單中的方案複製覆蓋到目前角色";
  applyBtn.onclick = function () {
    const chosen = allPresets[pSel.value];
    if (!chosen) return;
    aCfg.preset = pSel.value;
    aCfg.steps = chosen.steps.map(function (s) { return { stat: s.stat, target: s.target }; });
    if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") {
      window.runAutoAllocateStats(activeIdx, false);
    }
    if (typeof addLog === "function") {
      addLog(activeIdx, "📋 已套用階梯配點序列：【" + chosen.name + "】！", "log-sys");
    }
    if (typeof saveAll === "function") saveAll();
    win.dataset.lastSig = "";
    renderClassicLayout();
  };

  const savePresetBtn = mk("button", "background:#059669;border:1px solid #34d399;color:#fff;padding:2px 6px;font-size:11px;border-radius:3px;font-weight:bold;", "💾 保存方案");
  savePresetBtn.title = "將目前角色的配點步驟存成共用方案，方便複製給其他角色";
  savePresetBtn.onclick = function () {
    if (!Array.isArray(aCfg.steps) || aCfg.steps.length === 0) {
      alert("目前配點序列是空的，請先新增至少 1 個目標再保存！");
      return;
    }
    const defaultName = (c.name || "自訂") + "配點方案";
    const inputName = prompt("請輸入要保存的配點方案名稱（保存後可於所有角色下拉複製套用）：", defaultName);
    if (!inputName || !inputName.trim()) return;
    const cleanName = inputName.trim().slice(0, 18);
    let targetKey = Object.keys(customPresets).find(function (k) {
      return customPresets[k] && customPresets[k].name === ("⭐ " + cleanName);
    });
    if (targetKey && !confirm("已存在同名方案【" + cleanName + "】，確定要覆蓋更新嗎？")) return;
    if (!targetKey) targetKey = "custom_" + Date.now();
    customPresets[targetKey] = {
      name: "⭐ " + cleanName,
      steps: aCfg.steps.map(function (s) { return { stat: s.stat, target: s.target }; })
    };
    aCfg.preset = targetKey;
    if (typeof saveAll === "function") saveAll();
    if (typeof addLog === "function") {
      addLog(activeIdx, "💾 已保存共用配點方案【" + cleanName + "】（共 " + aCfg.steps.length + " 階段），其他角色可直接下拉選取複製！", "log-sys");
    }
    win.dataset.lastSig = "";
    renderClassicLayout();
  };

  presetWrap.append(pSel, applyBtn, savePresetBtn);

  if (customPresets[pSel.value]) {
    const delPresetBtn = mk("button", "background:#991b1b;border:1px solid #ef4444;color:#fff;padding:2px 5px;font-size:11px;border-radius:3px;", "🗑️");
    delPresetBtn.title = "刪除目前選取的自訂方案";
    delPresetBtn.onclick = function () {
      const target = customPresets[pSel.value];
      if (!target || !confirm("確定要刪除自訂方案【" + target.name + "】嗎？")) return;
      delete customPresets[pSel.value];
      aCfg.preset = "priest_main_heal";
      if (typeof saveAll === "function") saveAll();
      win.dataset.lastSig = "";
      renderClassicLayout();
    };
    presetWrap.appendChild(delPresetBtn);
  }

  topBar.append(chkLbl, presetWrap);
  autoWrap.appendChild(topBar);


  // 階段目標隊列清單
  const queueBox = mk("div", "display:flex;flex-direction:column;gap:3px;max-height:145px;overflow-y:auto;padding:4px;background:#141b29;border:1px solid #263345;border-radius:4px;margin-bottom:5px;");
  let foundCurrentStep = false;

  if (aCfg.steps.length === 0) {
    queueBox.appendChild(mk("div", "color:#64748b;text-align:center;padding:6px;", "尚未設定目標序列，請點擊下方「➕ 新增下一階段目標」"));
  } else {
    aCfg.steps.forEach(function (stp, sIdx) {
      const curVal = (c.stats && c.stats[stp.stat]) || 1;
      const capVal = Math.min(curStatCap, Math.max(1, parseInt(stp.target, 10) || 1));
      const isDone = curVal >= capVal;
      const isCurrent = !isDone && !foundCurrentStep;
      if (isCurrent) foundCurrentStep = true;

      const rowBg = isDone ? "#0f291e" : (isCurrent ? "#1e293b" : "#161d2b");
      const rowBd = isDone ? "#166534" : (isCurrent ? "#3b82f6" : "#26303d");
      const r = mk("div", "display:flex;align-items:center;gap:4px;background:" + rowBg + ";border:1px solid " + rowBd + ";border-radius:3px;padding:2px 5px;");

      const statusTag = isDone ? "✅" : (isCurrent ? "▶️" : "⏳");
      r.appendChild(mk("span", "font-size:10px;color:" + (isDone ? "#4ade80" : (isCurrent ? "#60a5fa" : "#94a3b8")) + ";font-weight:bold;min-width:44px;", statusTag + " 目標" + (sIdx + 1)));

      const sSel = mk("select", "background:#0f172a;color:#fff;border:1px solid #475569;border-radius:2px;padding:1px 3px;font-size:11px;font-weight:bold;");
      ["STR", "AGI", "VIT", "INT", "DEX", "LUK"].forEach(function (k) {
        const o = document.createElement("option");
        o.value = k;
        o.textContent = k;
        if (stp.stat === k) o.selected = true;
        sSel.appendChild(o);
      });
      sSel.onchange = function () {
        stp.stat = sSel.value;
        if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") window.runAutoAllocateStats(activeIdx, false);
        if (typeof saveAll === "function") saveAll();
        win.dataset.lastSig = "";
        renderClassicLayout();
      };

      const tInp = mk("input", "width:42px;background:#0f172a;color:#facc15;border:1px solid #475569;border-radius:2px;font-size:11px;text-align:center;padding:1px 2px;font-weight:bold;");
      tInp.type = "number";
      tInp.min = "1";
      tInp.max = String(curStatCap);
      tInp.value = String(capVal);
      tInp.onchange = function () {
        let v = parseInt(tInp.value, 10);
        if (isNaN(v) || v < 1) v = 1;
        if (v > curStatCap) v = curStatCap;
        stp.target = v;
        if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") window.runAutoAllocateStats(activeIdx, false);
        if (typeof saveAll === "function") saveAll();
        win.dataset.lastSig = "";
        renderClassicLayout();
      };

      const progTxt = mk("span", "font-size:10px;color:" + (isDone ? "#4ade80" : "#cbd5e1") + ";margin-left:2px;", "(" + curVal + "/" + capVal + ")");

      const btnWrap = mk("div", "margin-left:auto;display:flex;gap:2px;");
      const upB = mk("button", "padding:0 4px;font-size:10px;background:#334155;", "↑");
      upB.disabled = sIdx === 0;
      upB.onclick = function () {
        const tmp = aCfg.steps[sIdx - 1];
        aCfg.steps[sIdx - 1] = aCfg.steps[sIdx];
        aCfg.steps[sIdx] = tmp;
        if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") window.runAutoAllocateStats(activeIdx, false);
        if (typeof saveAll === "function") saveAll();
        win.dataset.lastSig = "";
        renderClassicLayout();
      };

      const dnB = mk("button", "padding:0 4px;font-size:10px;background:#334155;", "↓");
      dnB.disabled = sIdx === aCfg.steps.length - 1;
      dnB.onclick = function () {
        const tmp = aCfg.steps[sIdx + 1];
        aCfg.steps[sIdx + 1] = aCfg.steps[sIdx];
        aCfg.steps[sIdx] = tmp;
        if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") window.runAutoAllocateStats(activeIdx, false);
        if (typeof saveAll === "function") saveAll();
        win.dataset.lastSig = "";
        renderClassicLayout();
      };

      const delB = mk("button", "padding:0 4px;font-size:10px;background:#991b1b;border-color:#ef4444;", "✖");
      delB.onclick = function () {
        aCfg.steps.splice(sIdx, 1);
        if (typeof saveAll === "function") saveAll();
        win.dataset.lastSig = "";
        renderClassicLayout();
      };

      btnWrap.append(upB, dnB, delB);
      r.append(sSel, mk("span", "color:#94a3b8;", "➔"), tInp, progTxt, btnWrap);
      queueBox.appendChild(r);
    });
  }
  autoWrap.appendChild(queueBox);

  // 底部新增與清空按鈕列
  const footBar = mk("div", "display:flex;gap:6px;");
  const addStepBtn = mk("button", "flex:1;background:#0f766e;border:1px solid #14b8a6;color:#fff;padding:3px 6px;font-size:11px;border-radius:3px;font-weight:bold;", "➕ 新增下一階段目標");
  addStepBtn.onclick = function () {
    const last = aCfg.steps[aCfg.steps.length - 1];
    const nextStat = last ? last.stat : "AGI";
    const nextTarget = last ? Math.min(99, (parseInt(last.target, 10) || 10) + 10) : 20;
    aCfg.steps.push({ stat: nextStat, target: nextTarget });
    if (aCfg.enabled && typeof window.runAutoAllocateStats === "function") window.runAutoAllocateStats(activeIdx, false);
    if (typeof saveAll === "function") saveAll();
    win.dataset.lastSig = "";
    renderClassicLayout();
  };

  const clearStepsBtn = mk("button", "background:#475569;border:1px solid #64748b;color:#e2e8f0;padding:3px 8px;font-size:11px;border-radius:3px;", "清空序列");
  clearStepsBtn.onclick = function () {
    aCfg.steps = [];
    if (typeof saveAll === "function") saveAll();
    win.dataset.lastSig = "";
    renderClassicLayout();
  };

  footBar.append(addStepBtn, clearStepsBtn);
  autoWrap.appendChild(footBar);
  statSubPane.appendChild(autoWrap);
}
box.appendChild(statSubPane);

if (pUsed > 0) {


const bar = mk("div", "display:flex;gap:6px;padding:6px;background:#1c242e;border-top:1px solid #303a46;");
const b1 = mk("button", "flex:1;background:#27ae60;border-color:#2ecc71;font-weight:bold;padding:4px;font-size:11px;", "✔ 確認配點 (-" + pUsed + ")");
b1.onclick = function () { if (window._confirmStats) window._confirmStats(); };
const b2 = mk("button", "flex:1;background:#c0392b;border-color:#e74c3c;padding:4px;font-size:11px;", "✖ 取消");
b2.onclick = function () { if (window._cancelStats) window._cancelStats(); };
bar.append(b1, b2);
box.appendChild(bar);
}
win.appendChild(box);
const wideShell = document.getElementById("ro-wide-left-shell");
let jobBox = document.getElementById("ro-moved-job-box");
if (!jobBox && wideShell && midCol) {
const jcSec = document.getElementById("jc-box");
if (jcSec) {
jobBox = mk("div", "margin-top:8px;");
jobBox.id = "ro-moved-job-box";
jobBox.appendChild(jcSec);
jcSec.style.display = "block";
midCol.appendChild(jobBox);
}
}
const partyBarEl = document.getElementById("ro-multi-party-bar");
if (partyBarEl && midCol) {
  if (jobBox && jobBox.parentNode === midCol) {
    if (partyBarEl.parentNode !== midCol || partyBarEl.nextElementSibling !== jobBox) {
      midCol.insertBefore(partyBarEl, jobBox);
    }
  } else if (partyBarEl.parentNode !== midCol) {
    midCol.appendChild(partyBarEl);
  }
}

if (jobBox) {
  const canRebNow = typeof window.canCharRebirth === "function" && window.canCharRebirth(c);
  if (canRebNow || c.isRebirth) {
    const basicLv = (c.skills && c.skills.basic) || 0;
    const canShow = canRebNow || (c.job === "novice" && (c.jobLv || 1) >= 10 && basicLv >= 9) || (c.job !== "novice" && (c.jobLv || 1) >= 40);
    jobBox.style.display = canShow ? "" : "none";
    if (typeof syncRebirthUI === "function") syncRebirthUI();
  } else {
    const btns = Array.from(jobBox.querySelectorAll("button")).filter(function (b) {
      const oc = b.getAttribute("onclick") || "";
      return !oc.includes("_doCharRebirth") && b.style.display !== "none" && !b.disabled;
    });
    const basicLv = (c.skills && c.skills.basic) || 0;
    const canNoviceChange = c.job === "novice" && (c.jobLv || 1) >= 10 && basicLv >= 9;
    const canOtherChange = c.job !== "novice" && btns.length > 0 && (c.jobLv || 1) >= 40;
    jobBox.style.display = (canNoviceChange || canOtherChange) ? "" : "none";
  }
}
} catch (e) {}
}
function ensureThreeTabsMounted() {
  const root = document.getElementById("ro-wide-left-shell")
    ? document.getElementById("ro-wide-left-shell").parentElement
    : document.querySelector(".workspace");
  if (root && !document.getElementById("ro-three-tab-bar") && root.children.length >= 3) {
    setupThreePageShell(root, root.children[0], root.children[1], root.children[2]);
  }
  const tabBar = document.getElementById("ro-three-tab-bar");
  const townBar = document.getElementById("ro-town-facility-bar");
  const wideShell = document.getElementById("ro-wide-left-shell");
  if (tabBar && wideShell) {
    tabBar.style.display = "flex";
    if (townBar && tabBar.previousElementSibling !== townBar) {
      wideShell.insertBefore(tabBar, townBar.nextSibling);
    }
  }
  renderClassicLayout();
}
setTimeout(ensureThreeTabsMounted, 100);
const _threeTabTimer = setInterval(function () {
  ensureThreeTabsMounted();
  if (document.getElementById("ro-three-tab-bar") && document.getElementById("ro-classic-mid-win")) {
    clearInterval(_threeTabTimer);
  }
}, 1200);



// ==================== 四、戰報分類過濾 & 戰鬥策略 / 喝水保底 & 自動施放規則器 ====================
let logFilterCfg = {
  combat: true,
  skill: true,
  loot: true,
  grind: true,
  sys: true
};
let logAutoScroll = true;

function classifyLogCategory(txt, cls) {
  if (!txt) return "sys";
  if (txt.includes("飲用【")) {
    return "combat";
  }
  if (
    txt.includes("力竭倒地") || txt.includes("撤退") || txt.includes("待援") || txt.includes("送回儲存點") ||
    txt.includes("Base 升級") || txt.includes("Job 升級") || txt.includes("轉職為") ||
    txt.includes("華爾基里") || txt.includes("完成轉生") || txt.includes("重置回初心者") ||
    txt.includes("領悟任務白金技能") || txt.includes("成功記憶了") || txt.includes("階段自動配點") ||
    txt.includes("階段自動點技能") || txt.includes("點數重置") || txt.includes("技能重置") ||
    txt.includes("精煉成功") || txt.includes("精煉失敗") || txt.includes("批量精煉") ||
    txt.includes("鑲嵌進") || txt.includes("拆回倉庫") ||
      txt.includes("向商人購買") || txt.includes("賣出了") || txt.includes("賣出【") || txt.includes("批量賣出") || txt.includes("賣給虛擬玩家") ||
    txt.includes("自動清包") || txt.includes("黑名單自動賣") || txt.includes("自動賣出名單") ||
    txt.includes("拍賣") || txt.includes("離線 ") ||
    txt.includes("開始自動掛機") || txt.includes("已暫停掛機") || txt.includes("系統就緒") ||
    txt.includes("傳送至：") || txt.includes("跟隨隊長") || txt.includes("隊伍方針") ||
    txt.includes("配點方案") || txt.includes("施放規則")
  ) {
    return "sys";
  }
  if (
    txt.includes("獲得稀有【") || txt.includes("掉落裝備") || txt.includes("專屬神裝") ||
    txt.includes("獲得裝備") || txt.includes("神之金屬") || txt.includes("獲得【鋁】") ||
    txt.includes("獲得精煉礦石") || txt.includes("摸走了") || txt.includes("額外搜出") ||
    txt.includes("額外採集到") || txt.includes("額外發掘出") || cls === "log-drop"
  ) {
    return "loot";
  }
  if (
    txt.includes("施放") || txt.includes("出擊") ||
    txt.includes("恢復") || txt.includes("復活") ||
    txt.includes("加護") || txt.includes("光環") || txt.includes("Buff") ||
    cls === "log-heal" || (cls === "log-skill" && !txt.includes("暴擊！對【"))
  ) {
    return "skill";
  }
  if (
    txt.includes("擊倒") || txt.includes("均分經驗") || txt.includes("遭遇魔物") ||
    txt.includes("怪群補位") || txt.includes("遭遇怪群") || txt.includes("百怪魔物") ||
    txt.includes("集中支援") || txt.includes("集火動態強化") ||
    txt.includes("撿取【") || txt.includes("自動售出") || txt.includes("Base+")
  ) {
    return "grind";
  }
  return "combat";
}

function applyLogFilters() {
  const logBox = document.getElementById("console-log");
  if (!logBox) return;
  Array.from(logBox.children).forEach(function (el) {
    if (el.nodeType !== 1) return;
    let cat = el.dataset.logCat;
    if (!cat) {
      cat = classifyLogCategory(el.textContent || "", el.className || "");
      el.dataset.logCat = cat;
    }
    const show = logFilterCfg[cat] !== false;
    el.style.setProperty("display", show ? "block" : "none", "important");
  });
}

function formatConsoleLogLines() {
  const logBox = document.getElementById("console-log");
  if (!logBox) return;
  Array.from(logBox.childNodes).forEach(function (node) {
    if (node.nodeType === 3 && node.textContent.trim()) {
      const raw = node.textContent.trim();
      const parts = raw.split(/(?=\[\d{2}:\d{2}:\d{2}\])/);
      const frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        const txt = p.trim();
        if (!txt) return;
        const div = document.createElement("div");
        div.style.cssText = "font-size:12px;line-height:1.45;";
        if (txt.includes("恢復")) div.className = "log-heal";
        else if (txt.includes("施放") || txt.includes("暴擊") || txt.includes("出擊")) div.className = "log-skill";
        else if (txt.includes("升級") || txt.includes("拾取") || txt.includes("獲得") || txt.includes("掉落") || txt.includes("領悟") || txt.includes("均分") || txt.includes("系統") || txt.includes("掛機") || txt.includes("擊倒")) div.className = "log-sys";
        else if (txt.includes("失手") || txt.includes("陣亡") || txt.includes("受到") || txt.includes("遭")) div.className = "log-dmg";
        div.dataset.logCat = classifyLogCategory(txt, div.className);
        div.textContent = txt;
        frag.appendChild(div);
      });
      logBox.replaceChild(frag, node);
    }
  });
  const visibleChildren = Array.from(logBox.children).filter(function (el) {
    if (el.nodeType !== 1) return false;
    const cat = el.dataset.logCat || classifyLogCategory(el.textContent || "", el.className || "");
    el.dataset.logCat = cat;
    const show = logFilterCfg[cat] !== false;
    if (!show) el.remove();
    return show;
  });
  while (visibleChildren.length > 120) {
    const oldEl = visibleChildren.shift();
    if (oldEl && oldEl.parentNode) oldEl.remove();
  }
}


const grindMetrics = { startTs: Date.now(), kills: 0, baseExp: 0, jobExp: 0, zeny: 0 };
function updateGrindStatsBar() {
  const bar = document.getElementById("ro-grind-stats-bar");
  if (!bar || !bar.firstElementChild) return;
  const hrs = Math.max(1 / 3600, (Date.now() - grindMetrics.startTs) / 3600000);
  const bHr = Math.floor(grindMetrics.baseExp / hrs).toLocaleString();
  const jHr = Math.floor(grindMetrics.jobExp / hrs).toLocaleString();
  const zHr = Math.floor(grindMetrics.zeny / hrs).toLocaleString();
  bar.firstElementChild.textContent = "📊 時效估算：Base " + bHr + "/時 ｜ Job " + jHr + "/時 ｜ Zeny " + zHr + "/時（累計擊殺 " + grindMetrics.kills + " 隻）";
}
window._resetGrindMetrics = function () {
  grindMetrics.startTs = Date.now();
  grindMetrics.kills = 0;
  grindMetrics.baseExp = 0;
  grindMetrics.jobExp = 0;
  grindMetrics.zeny = 0;
  updateGrindStatsBar();
};

function updateActiveBuffsStrip() {
  const strip = document.getElementById("ro-active-buffs-strip");
  if (!strip || typeof state === "undefined" || !Array.isArray(state.chars)) return;
  const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
  const c = state.chars[idx];
  if (!c) return;
  const now = Date.now();
  const buffs = c.activeBuffs || {};
  const list = [];
  Object.keys(buffs).forEach(function (k) {
    const exp = Number(buffs[k]) || 0;
    if (exp > now) {
      const remSec = Math.ceil((exp - now) / 1000);
      const skName = (typeof SKILLS !== "undefined" && SKILLS[k]) ? SKILLS[k].name : k;
      list.push({ name: skName, sec: remSec });
    }
  });
  const sig = idx + "|" + list.map(function (b) { return b.name + ":" + b.sec; }).join(",");
  if (strip.dataset.lastSig === sig) return;
  strip.dataset.lastSig = sig;
  strip.innerHTML = "";
  const lbl = mk("span", "color:#4ade80;font-weight:bold;white-space:nowrap;", "✨ 【" + c.name + "】身上 Buff (" + list.length + ")：");
  strip.appendChild(lbl);
  if (list.length === 0) {
    strip.appendChild(mk("span", "color:#64748b;", "目前無生效中 Buff"));
  } else {
    list.forEach(function (b) {
      const tag = mk("span", "display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:4px;background:#14532d;border:1px solid #22c55e;color:#dcfce7;font-size:11px;white-space:nowrap;");
      tag.textContent = b.name + " (" + b.sec + "s)";
      strip.appendChild(tag);
    });
  }
}

setInterval(function () {
  updateGrindStatsBar();
  updateActiveBuffsStrip();
}, 1000);


function patchCombatLogAttackerName() {
  if (typeof addLog !== "function" || addLog._namedPatched) return;
  if (!document.getElementById("ro-combat-log-style")) {
    const st = document.createElement("style");
    st.id = "ro-combat-log-style";
    st.textContent =
      "#console-log { display:flex !important; flex-direction:column !important; gap:4px !important; line-height:1.45 !important; }" +
      "#console-log > div, #console-log > p, #console-log > span { padding:4px 8px !important; border-radius:4px !important; background:rgba(15,23,42,0.65) !important; border-bottom:1px solid rgba(51,65,85,0.6) !important; margin:0 !important; word-break:break-word !important; }" +
      "#console-log .log-sys { border-left:3px solid #38bdf8 !important; background:rgba(14,116,144,0.18) !important; }" +
      "#console-log .log-heal { border-left:3px solid #22c55e !important; background:rgba(21,128,61,0.18) !important; }" +
      "#console-log .log-skill { border-left:3px solid #c084fc !important; background:rgba(126,34,206,0.18) !important; }" +
      "#console-log .log-dmg { border-left:3px solid #f87171 !important; }";
    document.head.appendChild(st);
  }
  const prevAddLog = addLog;
  addLog = function (idx, msg, cls) {
    try {
      const attacker = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[idx] : null;
      const cName = attacker && attacker.name ? attacker.name : ("角色" + (idx + 1));
      let taggedMsg = msg;
      if (typeof msg === "string") {
        const cMode = attacker && ((attacker.botCfg && attacker.botCfg.combatMode) || attacker.combatMode);
        const pIdNow = attacker ? (attacker.partyId || 0) : 0;
        const lIdxNow = (pIdNow > 0 && state.partyLeaders) ? state.partyLeaders[pIdNow] : -1;
        const leaderObj = (lIdxNow >= 0 && lIdxNow !== idx && state.chars[lIdxNow]) ? state.chars[lIdxNow] : null;
        if (cMode === "focus" && leaderObj && (msg.includes("攻擊【") || (msg.includes("施放") && msg.includes("造成"))) && !msg.includes("協助隊長")) {
          taggedMsg = "🎯[協助隊長【" + leaderObj.name + "】集火] " + taggedMsg;
        }
        if (!taggedMsg.startsWith("[" + cName + "]")) {
          taggedMsg = "[" + cName + "] " + taggedMsg;
        }
      }

        if (typeof msg === "string" && idx === (typeof activeIdx !== "undefined" ? activeIdx : 0)) {
          if (msg.includes("擊倒")) grindMetrics.kills += 1;
          const mB = msg.match(/Base\s*\+\s*(\d+)/);
          const mJ = msg.match(/Job\s*\+\s*(\d+)/);
          const mZ = msg.match(/Zeny\s*\+\s*(\d+)/);
          if (mB) grindMetrics.baseExp += parseInt(mB[1], 10);
          if (mJ) grindMetrics.jobExp += parseInt(mJ[1], 10);
          if (mZ) grindMetrics.zeny += parseInt(mZ[1], 10);
          if (mB || mJ || mZ || msg.includes("擊倒")) updateGrindStatsBar();
        }
        const isCurChar = idx === (typeof activeIdx !== "undefined" ? activeIdx : 0);
        const msgCat = classifyLogCategory(taggedMsg, cls || "");
        if (isCurChar && logFilterCfg[msgCat] === false) {
          if (typeof logs !== "undefined" && Array.isArray(logs[idx])) {
            const dNow = new Date();
            const ts = [dNow.getHours(), dNow.getMinutes(), dNow.getSeconds()].map(function (n) { return String(n).padStart(2, "0"); }).join(":");
            logs[idx].push("[" + ts + "] " + taggedMsg);
            if (logs[idx].length > 150) logs[idx].shift();
          }
          return;
        }

        const res = prevAddLog(idx, taggedMsg, cls);
      formatConsoleLogLines();
      const logBox = document.getElementById("console-log");
      if (logBox && logAutoScroll) logBox.scrollTop = logBox.scrollHeight;
      return res;


    } catch (e) {
      return prevAddLog(idx, msg, cls);
    }
  };
  addLog._namedPatched = true;
}

function mountLogFilterBar() {
  const oldSquadBtn = document.getElementById("ro-squad-log-btn");
  if (oldSquadBtn) oldSquadBtn.remove();
  if (document.getElementById("ro-log-filter-bar")) return;
  const logBox = document.getElementById("console-log");
  if (!logBox || !logBox.parentElement) return;

  const bar = mk("div", "display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:6px;padding:5px 6px;background:#0f172a;border:1px solid #334155;border-radius:5px;");
  bar.id = "ro-log-filter-bar";

  const defs = [
    { key: "combat", label: "⚔️ 戰鬥", activeBg: "#b45309", activeBd: "#f59e0b" },
    { key: "skill",  label: "✨ 施放", activeBg: "#6d28d9", activeBd: "#a855f7" },
    { key: "loot",   label: "💎 掉落", activeBg: "#be185d", activeBd: "#f472b6" },
    { key: "grind",  label: "📜 經驗", activeBg: "#0369a1", activeBd: "#38bdf8" },
    { key: "sys",    label: "⚙️ 系統", activeBg: "#a16207", activeBd: "#facc15" }
  ];

  const syncFns = [];

  defs.forEach(function (d) {
    const btn = mk("button", "padding:3px 6px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;color:#fff;transition:all 0.15s;");
    const syncBtn = function () {
      const on = logFilterCfg[d.key] !== false;
      btn.textContent = (on ? "✔ " : "✖ ") + d.label;
      btn.style.background = on ? d.activeBg : "#1e293b";
      btn.style.border = "1px solid " + (on ? d.activeBd : "#475569");
      btn.style.opacity = on ? "1" : "0.55";
    };
    syncBtn();
    syncFns.push(syncBtn);
    btn.onclick = function () {
      logFilterCfg[d.key] = !logFilterCfg[d.key];
      syncBtn();
      applyLogFilters();
    };
    bar.appendChild(btn);
  });

   const toggleAllBtn = mk("button", "padding:3px 7px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;color:#e2e8f0;background:#334155;border:1px solid #64748b;");
  const syncToggleAllBtn = function () {
    const anyOn = Object.keys(logFilterCfg).some(function (k) { return logFilterCfg[k] !== false; });
    toggleAllBtn.textContent = anyOn ? "🚫 全關" : "👁️ 全開";
    toggleAllBtn.style.background = anyOn ? "#334155" : "#1d4ed8";
    toggleAllBtn.style.borderColor = anyOn ? "#64748b" : "#60a5fa";
  };
  syncToggleAllBtn();
  syncFns.push(syncToggleAllBtn);
  defs.forEach(function (d, i) {
    const b = bar.children[i];
    if (b) {
      const origClick = b.onclick;
      b.onclick = function () {
        if (origClick) origClick();
        syncToggleAllBtn();
      };
    }
  });
  toggleAllBtn.onclick = function () {
    const anyOn = Object.keys(logFilterCfg).some(function (k) { return logFilterCfg[k] !== false; });
    const nextVal = !anyOn;
    Object.keys(logFilterCfg).forEach(function (k) { logFilterCfg[k] = nextVal; });
    syncFns.forEach(function (fn) { fn(); });
    applyLogFilters();
  };

  const clearLogBtn = mk("button", "padding:3px 6px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;color:#fecaca;background:#7f1d1d;border:1px solid #ef4444;", "🧹清空");
  clearLogBtn.onclick = function () {
    if (typeof logs !== "undefined" && typeof activeIdx !== "undefined" && Array.isArray(logs[activeIdx])) {
      logs[activeIdx] = [];
    }
    logBox.innerHTML = "";
  };

  bar.append(toggleAllBtn, clearLogBtn);


  const rightWrap = mk("div", "margin-left:auto;display:flex;align-items:center;gap:6px;");
  const shareWrap = document.getElementById("party-share-wrap");
  if (shareWrap) {
    rightWrap.appendChild(shareWrap);
  }
  const scrollBtn = mk("button", "padding:3px 7px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;color:#fff;background:#334155;border:1px solid #64748b;");
  scrollBtn.textContent = "⏸️ 暫停捲動";
  scrollBtn.onclick = function () {
    logAutoScroll = !logAutoScroll;
    scrollBtn.textContent = logAutoScroll ? "⏸️ 暫停捲動" : "▶ 恢復捲動";
    scrollBtn.style.background = logAutoScroll ? "#334155" : "#dc2626";
    scrollBtn.style.borderColor = logAutoScroll ? "#64748b" : "#f87171";
    if (logAutoScroll) logBox.scrollTop = logBox.scrollHeight;
  };
  rightWrap.appendChild(scrollBtn);
  bar.appendChild(rightWrap);

  logBox.parentElement.insertBefore(bar, logBox);

  if (!document.getElementById("ro-grind-stats-bar")) {
    const statBar = mk("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding:4px 8px;background:#0b1120;border:1px solid #1e293b;border-radius:5px;font-size:11px;color:#38bdf8;");
    statBar.id = "ro-grind-stats-bar";
    statBar.appendChild(mk("span", "font-weight:bold;", "📊 時效估算：Base 0/時 ｜ Job 0/時 ｜ Zeny 0/時（累計擊殺 0 隻）"));
    const rstBtn = mk("button", "padding:1px 6px;font-size:10px;background:#1e293b;border:1px solid #475569;color:#94a3b8;border-radius:3px;cursor:pointer;", "重置統計");
    rstBtn.onclick = window._resetGrindMetrics;
    statBar.appendChild(rstBtn);
    logBox.parentElement.insertBefore(statBar, logBox);
  }


  if (!document.getElementById("ro-active-buffs-strip")) {
    const buffStrip = mk("div", "display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:6px;padding:5px 8px;background:#071318;border:1px solid #15803d;border-radius:5px;font-size:11px;");
    buffStrip.id = "ro-active-buffs-strip";
    logBox.parentElement.insertBefore(buffStrip, logBox);
    updateActiveBuffsStrip();
  }
}


setTimeout(function () {
  patchCombatLogAttackerName();
  mountLogFilterBar();
  formatConsoleLogLines();
}, 300);
const _logFilterTimer = setInterval(function () {
  patchCombatLogAttackerName();
  mountLogFilterBar();
  if (typeof addLog === "function" && addLog._namedPatched && document.getElementById("ro-log-filter-bar")) {
    clearInterval(_logFilterTimer);
  }
}, 1000);

function getBotGlobal() {
if (typeof state === "undefined" || !state) return { enabled: true, hpPct: 65, spPct: 30, autoBuyPot: true, buyRedType: "red_pot", buyBlueType: "blue_pot", buySpdType: "none" };
if (!state.autoBotCfg) state.autoBotCfg = { enabled: true, hpPct: 65, spPct: 30, autoBuyPot: true, buyRedType: "red_pot", buyBlueType: "blue_pot", buySpdType: "none" };
if (typeof state.autoBotCfg.buyRedType === "undefined") state.autoBotCfg.buyRedType = "red_pot";
if (typeof state.autoBotCfg.buyBlueType === "undefined") state.autoBotCfg.buyBlueType = "blue_pot";
if (typeof state.autoBotCfg.buySpdType === "undefined") state.autoBotCfg.buySpdType = "none";
return state.autoBotCfg;
}

function getCharBot(c) {
if (!c) return { combatMode: "solo", hpPct: 65, spPct: 30, autoBuyPot: true, buyRedType: "red_pot", buyBlueType: "blue_pot", buySpdType: "none" };
const g = getBotGlobal();
if (!c.botCfg) {
const isHeal = ["acolyte", "priest", "arch_bishop", "cardinal"].includes(c.job);
c.botCfg = { combatMode: isHeal ? "support" : "solo" };
}
if (!c.botCfg.combatMode) c.botCfg.combatMode = "solo";
if (c.botCfg.hpPct === undefined) c.botCfg.hpPct = Number(g.hpPct) || 65;
if (c.botCfg.spPct === undefined) c.botCfg.spPct = Number(g.spPct) || 30;
if (c.botCfg.autoBuyPot === undefined) c.botCfg.autoBuyPot = (g.autoBuyPot !== undefined) ? !!g.autoBuyPot : true;
if (c.botCfg.buyRedType === undefined) c.botCfg.buyRedType = g.buyRedType || "red_pot";
if (c.botCfg.buyBlueType === undefined) c.botCfg.buyBlueType = g.buyBlueType || "blue_pot";
if (c.botCfg.buySpdType === undefined) c.botCfg.buySpdType = g.buySpdType || "none";
if (c.botCfg.autoBuyArrow === undefined) c.botCfg.autoBuyArrow = true;
return c.botCfg;
}

function getSquadLeaderIdx(c) {
const pid = c.partyId || 0;
if (pid <= 0 || typeof state === "undefined") return -1;
if (state.partyLeaders && typeof state.partyLeaders[pid] === "number" && state.partyLeaders[pid] >= 0) {
return state.partyLeaders[pid];
}
return state.chars.findIndex(function (m) { return m && m.partyId === pid; });
}
function isSameSquad(a, b) {
return a === b || ((a.partyId || 0) > 0 && a.partyId === b.partyId);
}
function applyCombatModeRules() {
if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
state.chars.forEach(function (c, idx) {
if (!c) return;
const cc = getCharBot(c);
if (cc.combatMode === "support") {
if (typeof running !== "undefined" && running[idx] && typeof stopChar === "function") stopChar(idx);
if (typeof mobs !== "undefined" && Array.isArray(mobs) && mobs[idx]) mobs[idx] = null;
return;
}
if (cc.combatMode === "focus") {
const lIdx = getSquadLeaderIdx(c);
if (lIdx >= 0 && lIdx !== idx && state.chars[lIdx]) {
const leader = state.chars[lIdx];
const leaderMode = (leader.botCfg && leader.botCfg.combatMode) || leader.combatMode || "solo";
if (c.map !== leader.map) c.map = leader.map;
if (typeof running !== "undefined" && running[lIdx] && !running[idx] && typeof startChar === "function") startChar(idx);
if (typeof mobs !== "undefined" && Array.isArray(mobs)) {
if (leaderMode !== "support" && running[lIdx] && mobs[lIdx] && mobs[lIdx].curHp > 0) {
mobs[idx] = mobs[lIdx];
}
}
}
}

});
}
function getMapMobNames(c) {
const names = [];
try {
if (typeof MAPS !== "undefined" && c && c.map && MAPS[c.map]) {
const mList = MAPS[c.map].mobs || [];
mList.forEach(function (m) {
const n = typeof m === "string" ? m : (m && m.name);
if (n && !names.includes(n)) names.push(n);
});
}
} catch (e) {}
return names;
}
function runSkillPageBotTick() {
if (typeof state === "undefined" || !state || !Array.isArray(state.chars)) return;
const g = getBotGlobal();
applyCombatModeRules();
if (!g.enabled) return;
const now = Date.now();
const hasMerc = state.chars.some(function (c) {
return ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"].includes(c.job);
});
if (state.autoUseHomunElixir && (state.homunElixir || 0) > 0 && (state.homunElixirUntil || 0) <= now) {
state.homunElixir -= 1;
state.homunElixirUntil = now + 600000;
if (typeof addLog === "function") {
addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🧪 全隊自動飲用【生命體奧義覺醒藥劑】！10分鐘內全小隊 ATK/MATK +45、MaxHP +1,800、掉礦/掉卡率 +3%（剩餘 " + state.homunElixir + " 瓶）！", "log-heal");
}
}
const discRate = hasMerc ? 0.8 : 1.0;
const RED_POT_SHOP = {

  red_pot:    { cost: 500,  toSlim: false, hpAdd: 65,  hpRatio: 0.25 },
  orange_pot: { cost: 1500, toSlim: false, hpAdd: 130, hpRatio: 0.30 },
  yellow_pot: { cost: 4000, toSlim: false, hpAdd: 220, hpRatio: 0.35 },
  white_pot:  { cost: 9000, toSlim: false, hpAdd: 380, hpRatio: 0.42 },
  slim_white: { cost: 4500, toSlim: true,  hpAdd: 350, hpRatio: 0.25 }
};
let boughtPotThisTick = false;
state.chars.forEach(function (c, idx) {
if (!c || c.hp <= 0 || c._deadUntil) return;

const cb = getCharBot(c);
const st = typeof getStats === "function" ? getStats(c) : c;
const mHp = st.maxHp || 100, mSp = st.maxSp || 50;
if (!boughtPotThisTick && cb.autoBuyPot && cb.buySpdType && cb.buySpdType !== "none" && (state.potions || 0) <= 0 && (state.bluePot || 0) <= 0 && (now - (state._lastAutoPotTs || 0)) >= 3000) {
  const spdCost = Math.floor(3500 * discRate);
  if ((state.zeny || 0) >= spdCost + 2000) {
    state.zeny -= spdCost;
    state.potions = (state.potions || 0) + 10;
    state.bluePot = (state.bluePot || 0) + 5;
    state._lastAutoPotTs = now;
    boughtPotThisTick = true;
  }
}
if ((c.hp / mHp) * 100 < cb.hpPct) {
  const rType = cb.buyRedType || "red_pot";
  const rSpec = RED_POT_SHOP[rType] || RED_POT_SHOP.red_pot;
  if (!boughtPotThisTick && (state.slimWhitePot || 0) <= 0 && (state.potions || 0) <= 0 && cb.autoBuyPot && rType !== "none" && (now - (state._lastAutoPotTs || 0)) >= 3000) {
    const rCost = Math.floor(rSpec.cost * discRate);
    const keepReserve = rCost > 1500 ? 5000 : 0;
    if ((state.zeny || 0) >= rCost + keepReserve) {
      state.zeny -= rCost;
      if (rSpec.toSlim) state.slimWhitePot = (state.slimWhitePot || 0) + 10;
      else state.potions = (state.potions || 0) + 10;
      state._lastAutoPotTs = now;
      boughtPotThisTick = true;
    }
  }
  const bPotMult = (st._basicPotMult || 1) + (st.potHealPct || 0);
  if ((state.slimWhitePot || 0) > 0) {
    state.slimWhitePot -= 1;
    const hGain = Math.floor((Math.floor(mHp * 0.25) + 350) * bPotMult);
    c.hp = Math.min(mHp, c.hp + hGain);
    if (typeof addLog === "function") addLog(idx, "🧪 飲用【白色纖細藥水】恢復 +" + hGain + " HP（剩餘 " + state.slimWhitePot + " 瓶）", "log-heal");
  } else if ((state.potions || 0) > 0) {
    state.potions -= 1;
    const hGain = Math.floor(Math.max(rSpec.hpAdd, Math.floor(mHp * rSpec.hpRatio)) * bPotMult);
    c.hp = Math.min(mHp, c.hp + hGain);
    if (typeof addLog === "function") addLog(idx, "🧪 飲用【紅色藥水】恢復 +" + hGain + " HP（剩餘 " + state.potions + " 瓶）", "log-heal");
  }
}
if ((c.sp / mSp) * 100 < cb.spPct) {
  const bPotMultSp = st._basicPotMult || 1;
  const spPotMult = (1 + ((c.skills && c.skills.sp_recovery) || 0) * 0.10) * bPotMultSp;
  const bType = cb.buyBlueType || "blue_pot";
  if (!boughtPotThisTick && (state.bluePot || 0) <= 0 && cb.autoBuyPot && bType !== "none" && (now - (state._lastAutoPotTs || 0)) >= 3000) {
    const bCost = Math.floor((bType === "blue_pot" ? 6000 : 500) * discRate);
    const keepReserve = bCost > 1500 ? 5000 : 0;
    if ((state.zeny || 0) >= bCost + keepReserve) {
      state.zeny -= bCost;
      if (bType === "blue_pot") state.bluePot = (state.bluePot || 0) + 10;
      else state.potions = (state.potions || 0) + 10;
      state._lastAutoPotTs = now;
      boughtPotThisTick = true;
    }
  }
  if ((state.bluePot || 0) > 0) {
    state.bluePot -= 1;
    const sGain = Math.floor((Math.floor(mSp * 0.35) + 120) * spPotMult);
    c.sp = Math.min(mSp, c.sp + sGain);
    if (typeof addLog === "function") addLog(idx, "💙 飲用【藍色魔力藥水】恢復 +" + sGain + " SP（剩餘 " + state.bluePot + " 瓶）", "log-heal");
  } else if ((state.potions || 0) > 0) {
    state.potions -= 1;
    const sGain = Math.floor(Math.max(30, Math.floor(mSp * 0.35)) * spPotMult);
    c.sp = Math.min(mSp, c.sp + sGain);
    if (typeof addLog === "function") addLog(idx, "🧪 飲用【回復藥水】恢復 +" + sGain + " SP（剩餘 " + state.potions + " 瓶）", "log-heal");
  }
}

});

state.chars.forEach(function (c, idx) {
if (!c || c.hp <= 0 || c._deadUntil) return;
if (c.autoSkillRulesEnabled === false) return;
const cc = getCharBot(c);
const rules = Array.isArray(c.skillRules) ? c.skillRules : [];
if (rules.length === 0) return;
if (c.activeBuffs && (c.activeBuffs.berserk || 0) > Date.now()) return;
for (let r = 0; r < rules.length; r++) {
const rule = rules[r];
if (!rule || !rule.enabled || !rule.skKey) continue;
const skInfo = (typeof SKILLS !== "undefined") ? SKILLS[rule.skKey] : null;
const learnedLv = Math.max(0, Number((c.skills && c.skills[rule.skKey]) || 0));
if (!skInfo || learnedLv <= 0) continue;
const stSelf = typeof getStats === "function" ? getStats(c) : c;
const maxSpSelf = stSelf.maxSp || 50;
const stopSpPct = (rule.stopSpPct !== undefined) ? Number(rule.stopSpPct) : 10;
if (((c.sp || 0) / maxSpSelf) * 100 < stopSpPct) continue;
const castLv = Math.max(1, Math.min(learnedLv, Number(rule.lv) || 1));
const baseSp = skInfo.sp || 15;
const sfySave = (stSelf && stSelf._spCostReducePct) ? stSelf._spCostReducePct : 0;
const manaSaveMult = Math.max(0.25, 1 - ((c.skills && c.skills.mana_recharge) || 0) * 0.04 - sfySave);
const spCost = Math.max(5, Math.floor(baseSp * (0.4 + castLv * 0.08) * manaSaveMult));
if ((c.sp || 0) < spCost) continue;
const isReviveSkill = (rule.skKey === "resurrection" || rule.skKey === "redemptio" || rule.skKey === "epiclesis" || rule.skKey === "valley_of_death");
if (isReviveSkill) {
const tListRev = Array.isArray(rule.targets) ? rule.targets : (rule.target ? [String(rule.target)] : ["SQUAD"]);
const isAllSquadRev = tListRev.includes("SQUAD") || tListRev.includes("squad_lowest") || tListRev.includes("squad_all");
const deadMates = [];
state.chars.forEach(function (t, tIdx) {
if (!t || t === c || !isSameSquad(c, t)) return;
if (!isAllSquadRev && !tListRev.includes(String(tIdx))) return;
if (t._deadUntil && t.hp <= 0) deadMates.push(t);
});
if (deadMates.length > 0) {
const revZCost = rule.skKey === "epiclesis" ? 600 : (rule.skKey === "resurrection" ? 500 : 0);
if (revZCost > 0 && (state.zeny || 0) < revZCost) continue;
if (revZCost > 0) state.zeny -= revZCost;
c.sp -= spCost;
if (rule.skKey === "redemptio") {
const revNames = [];
deadMates.forEach(function (dm) {
const dSt = typeof getStats === "function" ? getStats(dm) : dm;
dm._deadUntil = 0;
dm.hp = Math.max(1, Math.floor((dSt.maxHp || 100) * 0.50));
dm.sp = Math.max(1, Math.floor((dSt.maxSp || 50) * 0.30));
revNames.push(dm.name);
});
if (typeof addLog === "function") {
addLog(idx, "🕊️ 奇蹟降臨！施放《" + skInfo.name + "》將陣亡的【" + revNames.join("、") + "】全數原地復活（恢復 50% HP）！", "log-heal");
}
} else {
const dm = deadMates[0];
const dSt = typeof getStats === "function" ? getStats(dm) : dm;
const revRatio = rule.skKey === "resurrection" ? ([0, 0.10, 0.30, 0.50, 0.80][Math.min(4, castLv)] || 0.50) : 0.45;
dm._deadUntil = 0;
dm.hp = Math.max(1, Math.floor((dSt.maxHp || 100) * revRatio));
dm.sp = Math.max(1, Math.floor((dSt.maxSp || 50) * 0.25));
if (typeof addLog === "function") {
addLog(idx, "✨ 施放 Lv." + castLv + "《" + skInfo.name + "》成功將倒地的【" + dm.name + "】原地復活（恢復 " + Math.round(revRatio * 100) + "% HP）！", "log-heal");
}
}
break;
}
}
if (skInfo.type === "heal") {
const hpLimit = Number(rule.hpPct) || 70;
const isSelfHomunHeal = (rule.skKey === "resurrect_homun");
const tList = isSelfHomunHeal ? [String(idx)] : (Array.isArray(rule.targets) ? rule.targets : (rule.target ? [String(rule.target)] : ["SQUAD"]));
const isAllSquad = !isSelfHomunHeal && (tList.includes("SQUAD") || tList.includes("squad_lowest"));

let targetChar = null;
let minRatio = hpLimit / 100;
state.chars.forEach(function (t, tIdx) {
if (!t || t.hp <= 0 || t._deadUntil || !isSameSquad(c, t)) return;
if (!isAllSquad && !tList.includes(String(tIdx))) return;
const st = typeof getStats === "function" ? getStats(t) : t;
const mHp = st.maxHp || 100;
if (t.hp / mHp < minRatio) { minRatio = t.hp / mHp; targetChar = t; }
});
if (targetChar) {
const healZCost = rule.skKey === "sanctuary" ? 300 : 0;
if (healZCost > 0 && (state.zeny || 0) < healZCost) continue;
if (healZCost > 0) state.zeny -= healZCost;
c.sp -= spCost;
const cInt = (c.stats && c.stats.INT) || 10;


const medMult = 1 + ((c.skills && c.skills.meditatio) || 0) * 0.04;
const offerMult = (c.activeBuffs && (c.activeBuffs.offertorium || 0) > now) ? 1.30 : 1.0;
const ancMult = (c.activeBuffs && (c.activeBuffs.ancilla || 0) > now) ? 1.15 : 1.0;
const eqHealBonus = Math.max(1.0, (stSelf && stSelf.healMult ? stSelf.healMult : 1.0) - ((c.stats && c.stats.VIT) || 1) * 0.02);
const skHealMult = rule.skKey === "highness_heal" ? 2.2 : (rule.skKey === "coluceo_heal" ? 1.5 : (rule.skKey === "dilectio_heal" ? 3.0 : (rule.skKey === "reparatio" ? 3.5 : (rule.skKey === "mediale_votum" ? 2.4 : 1.0))));
const healAmt = Math.max(50, Math.floor(((c.baseLv || 10) + cInt) * (1.1 + castLv * 0.55) * medMult * offerMult * ancMult * skHealMult * eqHealBonus));
const isAoeHealPr = (rule.skKey === "sanctuary" || rule.skKey === "coluceo_heal" || rule.skKey === "dilectio_heal" || rule.skKey === "mediale_votum");

if (isAoeHealPr) {
const healedNames = [];
state.chars.forEach(function (t, tIdx) {
if (!t || t.hp <= 0 || t._deadUntil || !isSameSquad(c, t)) return;
if (!isAllSquad && !tList.includes(String(tIdx))) return;
const stM = typeof getStats === "function" ? getStats(t) : t;
const maxHpM = stM.maxHp || 100;
if (t.hp < maxHpM) {
t.hp = Math.min(maxHpM, t.hp + healAmt);
healedNames.push(t.name);
}
});
if (typeof addLog === "function" && healedNames.length > 0) {
addLog(idx, "💚 施放 Lv." + castLv + "《" + skInfo.name + "》展開聖光陣替【" + healedNames.join("、") + "】各恢復 +" + healAmt + " HP！", "log-heal");
}
} else {
const stT = typeof getStats === "function" ? getStats(targetChar) : targetChar;
const maxHpT = stT.maxHp || 100;
const maxSpT = stT.maxSp || 50;
targetChar.hp = Math.min(maxHpT, targetChar.hp + healAmt);
if (rule.skKey === "full_spirit_inject") {
targetChar.sp = Math.min(maxSpT, (targetChar.sp || 0) + 120);
} else if (rule.skKey === "elemental_cure") {
targetChar.sp = Math.min(maxSpT, (targetChar.sp || 0) + 80);
}
if (typeof addLog === "function") {
const spInjectTag = rule.skKey === "full_spirit_inject" ? " 與 +120 SP" : (rule.skKey === "elemental_cure" ? " 與 +80 SP" : "");
addLog(idx, "💚 施放 Lv." + castLv + "《" + skInfo.name + "》替【" + targetChar.name + "】恢復 +" + healAmt + " HP" + spInjectTag, "log-heal");
}

}
break;
}

}

const ENSEMBLE_SKILLS = new Set([
"loki_veil", "siegfried", "mr_kim", "drum_battle", "ring_nibelungen", "eternal_chaos", "lullaby", "into_the_abyss", "hermode_wand",
"lerad_dew", "mana_song", "dance_with_warg", "song_of_abundance",
"war_cry_beyond", "sinking_melody", "saturday_night_fever", "unlimited_humming_voice"
]);
if (ENSEMBLE_SKILLS.has(rule.skKey)) {
const BARD_JOBS = ["bard", "clown", "minstrel", "troubadour"];
const DANCER_JOBS = ["dancer", "gypsy", "wanderer", "trouvere"];
const mates = state.chars.filter(function (m) { return m && isSameSquad(c, m) && (m.hp || 0) > 0; });
const hasKvasirSolo = mates.some(function (m) { return m.activeBuffs && (m.activeBuffs.kvasir_sonata || 0) > now; });
const hasB = mates.some(function (m) { return BARD_JOBS.includes(m.job); });
const hasD = mates.some(function (m) { return DANCER_JOBS.includes(m.job); });
if (!hasKvasirSolo && (!hasB || !hasD)) continue;
}
const DEBUFF_TO_MOBS = new Set([
"ankle_snare", "electric_shocker", "provoke", "decrease_agi", "signum_crucis", "lex_divina", "lex_aeterna", "oratio", "quagmire",
"divest_weapon", "divest_armor", "divest_shield", "divest_helm", "full_strip", "strip_accessory", "strip_shadow",
"venom_impress", "masquerade_weakness", "ugly_dance", "siren_voice", "deep_sleep_lullaby",
"man_hole", "chaos_panic", "magnetic_field", "shrink", "wink_charm", "pang_voice", "elemental_change",
"dont_forget_me", "loki_veil", "scream", "frost_joke", "dispel", "spider_web", "arrullo", "geffenia_nocturne",
"dragon_howling", "white_imprison", "sienna_execrate", "marsh_of_abyss", "silentium", "analyze", "infrared_scan", "howling_of_mandragora",
"sl_eske", "sl_eska", "sl_eswoo", "sr_evil_curse", "sr_soul_division"
]);

if (skInfo.type === "buff" && DEBUFF_TO_MOBS.has(rule.skKey)) {
if (cc.combatMode === "support" || !running[idx]) continue;
const mob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
if (!mob || mob.curHp <= 0) continue;
const mobList = Array.isArray(rule.mobs) ? rule.mobs : ["ALL"];
if (!mobList.includes("ALL") && !mobList.includes(mob.name)) continue;
if (typeof window.canCastRuleOnMob === "function" && !window.canCastRuleOnMob(idx, rule, r, mob)) continue;
if (!mob._debuffs) mob._debuffs = {};
const renewMs = (Number(rule.renewSec) || 0) * 1000;
const debuffExp = Number(mob._debuffs[rule.skKey]) || 0;
if (now + renewMs >= debuffExp) {
if (rule.skKey === "provoke" && (mob.name || "").includes("MVP")) continue;
c.sp -= spCost;
if (typeof window.recordRuleCastOnMob === "function") window.recordRuleCastOnMob(idx, rule, r, mob);
const durSec = 20 + castLv * 5;
mob._debuffs[rule.skKey] = now + durSec * 1000;
if (rule.skKey === "lex_aeterna") mob.curHp = Math.max(1, Math.floor(mob.curHp * 0.85));
if (typeof addLog === "function") {
addLog(idx, "💢 對【" + mob.name + "】施放 Lv." + castLv + "《" + skInfo.name + "》(" + durSec + "秒)", "log-sys");
}
break;
}
}

if (skInfo.type === "buff" && !DEBUFF_TO_MOBS.has(rule.skKey)) {

const SELF_ONLY_BUFFS = new Set([
"tk_run", "tk_dodge", "tk_warm_wind", "sg_sun_warmth", "sg_moon_warmth", "sg_star_warmth", "sg_sun_comfort", "sg_moon_comfort", "sg_star_comfort", "sg_fusion", "se_sun_stance", "se_moon_stance", "se_star_stance", "se_universe_stance", "se_sun_brightness", "se_moon_brightness", "se_star_brightness", "se_falling_star", "se_book_dimension", "sky_heaven_earth_god",
"improve_conc", "detect", "talkie_box", "true_sight", "fear_breeze", "unlimit", "calamity_gale", "wild_walk", "adaptation", "encore",
"endure", "twohand_quicken", "onehand_quicken", "relax", "twohand_defending", "spear_quicken", "auto_berserk", "aura_blade", "parrying", "concentration", "enchant_blade", "reflect_shield", "defender", "auto_guard", "devotion",
"sight", "sight_blaster", "fire_wall", "safety_wall", "energy_coat", "mystical_amp", "summon_fire_ball", "summon_lightning_ball", "summon_water_ball", "summon_stone", 
"climax", "energy_conversion", "magic_rod", "hindsight", "double_casting", "health_conversion", "memorize", "spell_fist", "summon_agni", "summon_aqua", "summon_ventus", "summon_tera", "elemental_shield", "summon_ardor", "summon_diluvio", "summon_procella", "summon_terremotus", "summon_serpens",
"hiding", "cloaking", "enchant_poison", "edp", "stalk", "chase_walk", "preserve", "graffiti", "deadly_infect", "bloody_lust",
"loud_voice", "maximum_overthrust", "meltdown", "cart_boost", "cart_boost_genetic", "siege_turret_craft", "berserk_pitcher", "wall_of_thorns", "hallucination_drug",
"play_dead", "back_slide", "hallucination_walk", "weapon_blocking", "cloaking_exceed", "poison_react", "poisoning_weapon",
"auto_shadow_spell", "shadow_form_adv", "maelstrom", "invisibility", "enchanting_shadow", "illusion_shadow", "potent_venom", "fatal_shadow_claw", "shadow_exceed", "abyss_slayer", "sword_reject",
"guard_stance", "attack_stance", "rebound_shield", "force_of_vanguard", "inspiration", "kings_grace", "exceed_break", "shield_spell", "prestige", "trample", "zen_sphere", "call_spirits", "fury", "mental_strength", "blade_stop", "snap", "absorb_spirits", "call_homunculus",
"abr_infinity", "abr_dual_cannon", "abr_battle_warrior", "research_report", "shadow_chem_protect", "wooden_warrior", "wooden_fairy", "creeper", "hell_tree_summon",
"faw_turret", "mado_hover_slide", "mado_accel", "neutral_barrier", "stealth_field", "shape_shift", "maximize_power_adv", "weapon_repair",
"energy_manipulation", "activate_attack_dev", "activate_defense_dev",
"death_bound", "recognized_spell", "camouflage", "rising_dragon", "gentle_touch_energy", "gentle_touch_revitalize", "gentle_touch_change", "cursed_circle", "lightning_walk", "crescent_elbow", "power_absorb", "berserk",
"servant_weapon", "charging_pierce", "vigor", "from_the_abyss", "ruwach", "aqua_benedicta", "duple_light", "ancilla",
"sr_soul_reap", "sa_soul_gather"
]);

const SURROUND_DEF_BUFFS = new Set(["endure", "auto_guard", "parrying", "reflect_shield", "rebound_shield", "defender", "energy_coat", "safety_wall", "pneuma", "mental_strength", "kings_grace"]);
if (SURROUND_DEF_BUFFS.has(rule.skKey)) {
  const defaultNeed = (rule.skKey === "endure") ? 3 : 1;
  const needSurround = (rule.minSurroundMobs !== undefined) ? Math.max(1, parseInt(rule.minSurroundMobs, 10) || 1) : defaultNeed;
  if (needSurround > 1) {
    const curMob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
    if (!curMob || curMob.curHp <= 0) continue;
    const packAlive = Array.isArray(curMob._packMobs) ? curMob._packMobs.filter(function (pm) { return pm && pm.curHp > 0; }).length : 0;
    if ((1 + packAlive) < needSurround) continue;
  }
}
const isSelfOnly = SELF_ONLY_BUFFS.has(rule.skKey) || skInfo.target === "self";
const isSingleAllyOnly = rule.skKey === "marionette_control";

let tList = isSelfOnly ? [String(idx)] : (Array.isArray(rule.targets) ? rule.targets : (rule.target ? [String(rule.target)] : ["SQUAD"]));
if (isSingleAllyOnly) {
  tList = tList.filter(function (x) { return x !== "SQUAD" && x !== "squad_all" && x !== String(idx); }).slice(0, 1);
  if (tList.length === 0) {
    const firstMateIdx = state.chars.findIndex(function (m, mIdx) { return m && mIdx !== idx && m.hp > 0 && isSameSquad(c, m); });
    if (firstMateIdx >= 0) tList = [String(firstMateIdx)];
  }
}
const isAllSquad = !isSingleAllyOnly && (tList.includes("SQUAD") || tList.includes("squad_all"));
const targets = state.chars.filter(function (t, tIdx) {
if (!t || t.hp <= 0 || !isSameSquad(c, t)) return false;
if (isSingleAllyOnly && tIdx === idx) return false;
return isAllSquad ? true : tList.includes(String(tIdx));
});
let castedBuff = false;
const renewMs = (Number(rule.renewSec) || 0) * 1000;
targets.forEach(function (t) {
if (!t.activeBuffs || typeof t.activeBuffs !== "object") t.activeBuffs = {};
const buffExp = Number(t.activeBuffs[rule.skKey]) || 0;
if (now + renewMs >= buffExp && (c.sp || 0) >= spCost) {
if (isSingleAllyOnly) {
  state.chars.forEach(function (other) {
    if (other && isSameSquad(c, other) && other.activeBuffs) delete other.activeBuffs.marionette_control;
  });
}
const isChemProtect = ["chem_protect_helm", "chem_protect_shield", "chem_protect_armor", "chem_protect_weapon", "full_chem_protect", "total_chem_protect", "shadow_chem_protect"].includes(rule.skKey);
const synMult = (c.skills && c.skills.potion_synthesis) ? 0.5 : 1.0;
let baseZCost = 0;
if (rule.skKey === "total_chem_protect") baseZCost = castLv * 180;
else if (rule.skKey === "shadow_chem_protect") baseZCost = castLv * 150;
else if (rule.skKey === "full_chem_protect") baseZCost = castLv * 120;
else if (isChemProtect) baseZCost = castLv * 50;
else if (rule.skKey === "wall_of_thorns") baseZCost = castLv * 150;
else if (rule.skKey === "hallucination_drug") baseZCost = 800;
else if (["wooden_warrior", "wooden_fairy", "creeper", "hell_tree_summon"].includes(rule.skKey)) baseZCost = castLv * 150;
else if (rule.skKey === "aqua_benedicta" || rule.skKey === "aspersio") baseZCost = 100;
else if (rule.skKey === "safety_wall" || rule.skKey === "spider_web") baseZCost = 200;
else if (rule.skKey === "ancilla") baseZCost = 300;
else if (rule.skKey === "poisoning_weapon") baseZCost = 400;
else if (rule.skKey === "edp") baseZCost = 600;

const chemZenyCost = baseZCost > 0 ? Math.floor(baseZCost * synMult) : 0;
if (chemZenyCost > 0 && (state.zeny || 0) < chemZenyCost) return;
if (chemZenyCost > 0) state.zeny -= chemZenyCost;
c.sp -= spCost;
if (rule.skKey === "aqua_benedicta") {
  c.sp = Math.min(maxSpSelf, (c.sp || 0) + 45);
} else if (rule.skKey === "ancilla") {
  c.sp = Math.min(maxSpSelf, (c.sp || 0) + 120);
} else if (rule.skKey === "absorb_spirits") {
  c.sp = Math.min(maxSpSelf, (c.sp || 0) + 60);
} else if (rule.skKey === "power_absorb") {
  c.sp = Math.min(maxSpSelf, (c.sp || 0) + 100);
} else if (rule.skKey === "energy_conversion") {
  c.sp = Math.min(maxSpSelf, (c.sp || 0) + (150 + castLv * 50));
} else if (rule.skKey === "health_conversion") {
  const hpDrainHc = Math.floor((c.hp || 1) * 0.10);
  if ((c.hp || 1) > hpDrainHc + 10) c.hp -= hpDrainHc;
  c.sp = Math.min(maxSpSelf, (c.sp || 0) + (120 + castLv * 40));
}

if (rule.skKey === "assumptio") delete t.activeBuffs.kyrie_eleison;
if (rule.skKey === "kyrie_eleison") delete t.activeBuffs.assumptio;
if (rule.skKey === "firm_faith") { delete t.activeBuffs.powerful_faith; delete t.activeBuffs.sincere_faith; }
if (rule.skKey === "powerful_faith") { delete t.activeBuffs.firm_faith; delete t.activeBuffs.sincere_faith; }
if (rule.skKey === "sincere_faith") { delete t.activeBuffs.firm_faith; delete t.activeBuffs.powerful_faith; }
if (rule.skKey === "competentia") {
  const stComp = typeof getStats === "function" ? getStats(t) : t;
  t.hp = stComp.maxHp || t.hp;
  t.sp = stComp.maxSp || t.sp;
}
const prevExpBackup = (t.activeBuffs && t.activeBuffs[rule.skKey]) || 0;
if (t.activeBuffs) delete t.activeBuffs[rule.skKey];
const beforeSt = (typeof getStats === "function") ? getStats(t) : null;
const durSec = 60 + castLv * 18;
t.activeBuffs[rule.skKey] = now + durSec * 1000;
if (!t._buffMeta || typeof t._buffMeta !== "object") t._buffMeta = {};
const cBaseSt = (c && c.stats) || {};
t._buffMeta[rule.skKey] = {
  lv: castLv,
  jobLv: c.jobLv || 1,
  stats: {
    STR: cBaseSt.STR || 1,
    AGI: cBaseSt.AGI || 1,
    VIT: cBaseSt.VIT || 1,
    INT: cBaseSt.INT || 1,
    DEX: cBaseSt.DEX || 1,
    LUK: cBaseSt.LUK || 1
  }
};
castedBuff = true;


let effectTag = "";
try {
  if (beforeSt && typeof getStats === "function") {
    const afterSt = getStats(t);
    const diffs = [];
    if ((afterSt.atk || 0) !== (beforeSt.atk || 0)) {
      const d = (afterSt.atk || 0) - (beforeSt.atk || 0);
      diffs.push("ATK" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.matk || 0) !== (beforeSt.matk || 0)) {
      const d = (afterSt.matk || 0) - (beforeSt.matk || 0);
      diffs.push("MATK" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.def || 0) !== (beforeSt.def || 0)) {
      const d = (afterSt.def || 0) - (beforeSt.def || 0);
      diffs.push("DEF" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.mdef || 0) !== (beforeSt.mdef || 0)) {
      const d = (afterSt.mdef || 0) - (beforeSt.mdef || 0);
      diffs.push("MDEF" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.hit || 0) !== (beforeSt.hit || 0)) {
      const d = (afterSt.hit || 0) - (beforeSt.hit || 0);
      diffs.push("Hit" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.flee || 0) !== (beforeSt.flee || 0)) {
      const d = (afterSt.flee || 0) - (beforeSt.flee || 0);
      diffs.push("Flee" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.crit || 0) !== (beforeSt.crit || 0)) {
      const d = (afterSt.crit || 0) - (beforeSt.crit || 0);
      diffs.push("Crit" + (d > 0 ? "+" : "") + d + "%");
    }
    if ((afterSt.maxHp || 0) !== (beforeSt.maxHp || 0)) {
      const d = (afterSt.maxHp || 0) - (beforeSt.maxHp || 0);
      diffs.push("MaxHP" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.maxSp || 0) !== (beforeSt.maxSp || 0)) {
      const d = (afterSt.maxSp || 0) - (beforeSt.maxSp || 0);
      diffs.push("MaxSP" + (d > 0 ? "+" : "") + d);
    }
    if ((afterSt.spRegen || 0) !== (beforeSt.spRegen || 0)) {
      const d = (afterSt.spRegen || 0) - (beforeSt.spRegen || 0);
      diffs.push("回魔" + (d > 0 ? "+" : "") + d + "/秒");
    }
    const bSpd = parseFloat(beforeSt.aspd || 0);
    const aSpd = parseFloat(afterSt.aspd || 0);
    if (bSpd > 0 && aSpd > 0 && Math.abs(bSpd - aSpd) >= 0.005) {
      const dSpd = +(aSpd - bSpd).toFixed(2);
      diffs.push("攻速間隔" + (dSpd > 0 ? "+" : "") + dSpd + "s");
    }
    const SPECIAL_BUFF_NOTES = {
      pneuma: "受擊減傷20%",
      kyrie_eleison: "近戰格擋結界",
      safety_wall_pri: "近戰格擋結界",
      safety_wall: "近戰格擋80%",
      assumptio: "全傷害減免35%",
      basilica: "全隊減傷15%",
      mental_strength: "全傷害減免60%",
      endure: "霸體減傷15%",
      fire_wall: "火牆反傷擊退",
      energy_coat: "SP動態減傷",
      reflect_shield: "近戰反傷",
      rebound_shield: "減傷20%+反傷",
      auto_guard: "持盾格擋",
      parrying: "雙劍格擋",
      weapon_perfection: "無視體型懲罰",
      enchant_blade: "普攻魔法追擊",
      duple_light: "普攻聖光追擊",
      hindsight: "普攻自動念咒",
      auto_shadow_spell: "普攻暗詠追擊",
      double_casting: "單體魔法雙重齊射",
      weapon_blocking: "格擋並反擊",
      poison_react: "受擊猛毒反擊",
      from_the_abyss: "普攻五連深淵球",
      servant_weapon: "普攻神兵飛射",
      fear_breeze: "弓箭疾風連射",
      kvasir_sonata: "單人可發動合奏",
      mr_kim: "全隊經驗+25%",
      eternal_chaos: "破甲全隊增傷+25%"
    };
    if (SPECIAL_BUFF_NOTES[rule.skKey]) diffs.push(SPECIAL_BUFF_NOTES[rule.skKey]);
    if (diffs.length > 0) effectTag = " [" + diffs.join(", ") + "]";
  }
} catch (e) {}

if (typeof addLog === "function") {
  const zTag = chemZenyCost > 0 ? (" (-" + chemZenyCost + "z)") : "";
  addLog(idx, "✨ 施放 Lv." + castLv + "《" + skInfo.name + "》於【" + t.name + "】(" + durSec + "秒)" + effectTag + zTag, "log-sys");
}

}
});
if (castedBuff) break;
}
if (skInfo.type === "steal" && cc.combatMode !== "support" && running[idx]) {
  const mob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
  if (!mob || mob.curHp <= 0) continue;
  const mobList = Array.isArray(rule.mobs) ? rule.mobs : ["ALL"];
  if (!mobList.includes("ALL") && !mobList.includes(mob.name)) continue;
  if (typeof window.canCastRuleOnMob === "function" && !window.canCastRuleOnMob(idx, rule, r, mob)) continue;
  if (typeof window.recordRuleCastOnMob === "function") window.recordRuleCastOnMob(idx, rule, r, mob);
  c.sp -= spCost;
  if (rule.skKey === "steal_zeny") {
    const cDex = (c.stats && c.stats.DEX) || 10;
    const stealRate = Math.min(85, 25 + castLv * 5 + Math.floor(cDex * 0.25));
    if (Math.random() * 100 < stealRate) {
      const stealZeny = Math.max(15, Math.floor((mob.zeny || 25) * (0.6 + castLv * 0.15)));
      state.zeny = (state.zeny || 0) + stealZeny;
      let itemBonus = "";
      if (mob.drop && Math.random() * 100 < (5 + castLv)) {
        if (mob.drop.includes("卡片") && Array.isArray(state.invCards)) {
          state.invCards.push("card_" + mob.drop.replace(/^card_?/, ""));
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
      if (typeof addLog === "function") {
        addLog(idx, "🤏 施放 Lv." + castLv + "《偷竊》成功！從【" + mob.name + "】偷得 +" + stealZeny + " Zeny" + itemBonus, "log-skill");
      }
    } else if (typeof addLog === "function") {
      addLog(idx, "🤏 施放 Lv." + castLv + "《偷竊》對【" + mob.name + "】失手了...", "log-dmg");
    }
    break;
  }
}
}
});
syncSkillBotPanel();
syncPage2SkillRulesUI();

}
let lastRuleUIIdx = -1;
let lastRuleCount = -1;
function syncPage2SkillRulesUI(forceRebuild) {
const ruleContainer = document.getElementById("ro-sub-sk-rule") || document.getElementById("ro-page-skill");
if (!ruleContainer || typeof state === "undefined" || !Array.isArray(state.chars)) return;
let box = document.getElementById("ro-p2-rule-box");
if (!box) {
box = mk("div", "background:#161e2e;border:1px solid #3b82f6;border-radius:6px;padding:8px 10px;font-size:12px;color:#e6edf3;");
box.id = "ro-p2-rule-box";
ruleContainer.appendChild(box);
}
const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
const c = state.chars[idx];
if (!c) return;
if (!Array.isArray(c.skillRules)) c.skillRules = [];
if (!forceRebuild && lastRuleUIIdx === idx && lastRuleCount === c.skillRules.length) return;
lastRuleUIIdx = idx;
lastRuleCount = c.skillRules.length;
box.innerHTML = "";
const head = mk("div", "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;border-bottom:1px solid #2d3748;padding-bottom:6px;margin-bottom:6px;");
const headLeft = mk("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap;");
const masterRuleLbl = mk("label", "display:inline-flex;align-items:center;gap:4px;cursor:pointer;background:#0f172a;border:1px solid " + (c.autoSkillRulesEnabled !== false ? "#22c55e" : "#64748b") + ";padding:2px 7px;border-radius:4px;font-size:11px;font-weight:bold;color:" + (c.autoSkillRulesEnabled !== false ? "#4ade80" : "#94a3b8") + ";");
const masterRuleChk = document.createElement("input");
masterRuleChk.type = "checkbox";
masterRuleChk.checked = (c.autoSkillRulesEnabled !== false);
masterRuleChk.onchange = function () {
  c.autoSkillRulesEnabled = masterRuleChk.checked;
  if (typeof saveAll === "function") saveAll(true);
  if (typeof addLog === "function") {
    addLog(idx, (c.autoSkillRulesEnabled ? "▶ 已啟用" : "⏸️ 已暫停") + "【" + c.name + "】的技能自動施放規則！", "log-sys");
  }
  syncPage2SkillRulesUI(true);
};
masterRuleLbl.append(masterRuleChk, mk("span", "", c.autoSkillRulesEnabled !== false ? "✅ 已啟用" : "⏸️ 已停用"));
headLeft.appendChild(masterRuleLbl);
headLeft.appendChild(mk("b", "color:#60a5fa;", "⚡ 自動施放技能（【" + c.name + "】）"));
const helpOrderBtn = mk("button", "background:#1e293b;border:1px solid #475569;color:#facc15;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:bold;cursor:pointer;", "❓ 順序說明");
headLeft.appendChild(helpOrderBtn);

head.appendChild(headLeft);
const headBtns = mk("div", "display:flex;align-items:center;gap:5px;flex-wrap:wrap;");

const BUILTIN_RULE_PRESETS = {
  priest_main_heal: {
    name: "✝️ 主坦補祭司規則 (雙輔A·群補＋大光環)",
    rules: [
      { skKey: "redemptio", targets: ["SQUAD"], stopSpPct: 10 },
      { skKey: "resurrection", targets: ["SQUAD"], stopSpPct: 10 },
      { skKey: "dilectio_heal", targets: ["SQUAD"], hpPct: 65, stopSpPct: 10 },
      { skKey: "coluceo_heal", targets: ["SQUAD"], hpPct: 68, stopSpPct: 10 },
      { skKey: "sanctuary", targets: ["SQUAD"], hpPct: 72, stopSpPct: 10 },
      { skKey: "reparatio", targets: ["SQUAD"], hpPct: 45, stopSpPct: 10 },
      { skKey: "highness_heal", targets: ["SQUAD"], hpPct: 50, stopSpPct: 10 },
      { skKey: "heal", targets: ["SQUAD"], hpPct: 75, stopSpPct: 10 },
      { skKey: "mediale_votum", targets: ["SQUAD"], renewSec: 5, stopSpPct: 15 },
      { skKey: "renovatio", targets: ["SQUAD"], renewSec: 5, stopSpPct: 15 },
      { skKey: "competentia", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "clementia", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "blessing", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "canto_candidus", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "inc_agi", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "magnificat", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "angelus", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "gloria", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "offertorium", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "lauda_ramus", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 }
    ]
  },
  priest_fast_sup: {
    name: "⚡ 速詠輔祭司規則 (雙輔B·護盾＋天怒減防)",
    rules: [
      { skKey: "resurrection", targets: ["SQUAD"], stopSpPct: 10 },
      { skKey: "heal", targets: ["SQUAD"], hpPct: 60, stopSpPct: 10 },
      { skKey: "praefatio", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "basilica", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "bs_sacramenti", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "pneuma", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "assumptio", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "kyrie_eleison", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "safety_wall_pri", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "expiatio", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "convenio", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "benedictum", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "argutus_telum", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "argutus_vita", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "presens_acies", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "odin_power", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "sacrament", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "impositio_manus", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "suffragium", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "oratio", mobs: ["ALL"], renewSec: 5, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "lex_aeterna", mobs: ["ALL"], renewSec: 2, maxCastsPerMob: 3, stopSpPct: 15 },
      { skKey: "silentium", mobs: ["ALL"], renewSec: 5, maxCastsPerMob: 1, stopSpPct: 15 }
    ]
  },
  priest_battle_farm: {
    name: "🔨 打寶團戰牧規則 (二道聖光＋全隊光環)",
    rules: [
      { skKey: "highness_heal", targets: ["SQUAD"], hpPct: 60, stopSpPct: 10 },
      { skKey: "heal", targets: ["SQUAD"], hpPct: 65, stopSpPct: 10 },
      { skKey: "duple_light", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "competentia", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "clementia", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "blessing", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "canto_candidus", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "inc_agi", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "magnificat", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "gloria", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "expiatio", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "lauda_ramus", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "impositio_manus", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "odin_power", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "assumptio", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "kyrie_eleison", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "petitio", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "effligo", mobs: ["ALL"], maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "holy_strike", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  sura_combo_burst: {
    name: "👊 修羅連招爆發規則 (潛龍＋虎砲／連招)",
    rules: [
      { skKey: "gentle_touch_cure", targets: [String(idx)], hpPct: 50, stopSpPct: 10 },
      { skKey: "heal", targets: [String(idx)], hpPct: 50, stopSpPct: 10 },
      { skKey: "rising_dragon", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "zen_sphere", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "fury", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "firm_faith", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "gentle_touch_energy", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "gentle_touch_revitalize", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "blessing", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "inc_agi", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "massive_flame_blaster", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 20 },
      { skKey: "tiger_cannon", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 20 },
      { skKey: "sky_net_blow", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "gates_of_hell", mobs: ["ALL"], maxCastsPerMob: 2, stopSpPct: 20 },
      { skKey: "flash_combo", mobs: ["ALL"], maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "chain_crush_combo", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  bard_support: {
    name: "🎵 純唱輔助詩人規則 (布萊奇／蘋果／合奏)",
    rules: [
      { skKey: "encore", targets: [String(idx)], renewSec: 8, stopSpPct: 10 },
      { skKey: "kvasir_sonata", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "mystic_symphony", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "poems_bragi", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "apple_of_idun", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "assassin_cross", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "whistle", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "windmill_rush", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "echo_song", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "harmonize", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "march_of_prontera", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "serenade_of_jawaii", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "nippleheim_rhapsody", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "into_the_abyss", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "mr_kim", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "ring_nibelungen", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "song_of_abundance", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "mana_song", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 }
    ]
  },
  dancer_support: {
    name: "💃 純舞服務舞孃規則 (為您服務／哼唱／合奏)",
    rules: [
      { skKey: "encore", targets: [String(idx)], renewSec: 8, stopSpPct: 10 },
      { skKey: "kvasir_sonata", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "mystic_symphony", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "service_for_you", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "humming", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "kiss_of_fortune", targets: ["SQUAD"], renewSec: 8, stopSpPct: 10 },
      { skKey: "swing_dance", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "moonlight_serenade", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "symphony_of_lover", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "gaia_rhapsody", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "evening_serenade", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "enchanting_dance", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "drum_battle", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "siegfried", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "eternal_chaos", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "lerad_dew", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "dance_with_warg", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 }
    ]
  },
  rogue_farm_loot: {
    name: "🗡️ 打寶尋寶流氓規則 (暗詠＋範圍連斬)",
    rules: [
      { skKey: "abyss_slayer", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "from_the_abyss", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "auto_shadow_spell", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "chase_walk", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "sword_reject", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "deadly_infect", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "graffiti", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "deft_stab", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "abyss_flame", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "abyss_square", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "fatal_menace", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sightless_mind", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "chase_break", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "back_stab", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  smith_farm_axe: {
    name: "⚒️ 戰斧打寶鐵匠規則 (速度激發＋戰斧颶風)",
    rules: [
      { skKey: "energy_manipulation", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "activate_attack_dev", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "abr_infinity", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "abr_dual_cannon", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "abr_battle_warrior", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "faw_turret", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "full_adrenaline", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "adrenaline_rush", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "overthrust", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "weapon_perfection", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "meltdown", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "maximize_power_adv", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "cart_boost", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "loud_voice", targets: [String(idx)], renewSec: 8, stopSpPct: 10 },
      { skKey: "rush_quake", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "axe_stomp", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "axe_tornado", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "hammer_fall", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "mighty_smash", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "power_swing", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  alchemist_farm_pot: {
    name: "🧪 藥水打寶煉金規則 (全體護膜＋手推車砲)",
    rules: [
      { skKey: "call_homunculus", targets: [String(idx)], renewSec: 8, stopSpPct: 10 },
      { skKey: "research_report", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "total_chem_protect", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "full_chem_protect", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "chem_protect_weapon", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "cart_boost_genetic", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "cart_boost", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "dust_explosion", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 20 },
      { skKey: "explosive_powder", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "mayhemic_thorns", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "cart_cannon", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "crazy_weed", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "acid_demonstration", mobs: ["ALL"], maxCastsPerMob: 2, stopSpPct: 20 },
      { skKey: "acid_terror", mobs: ["ALL"], maxCastsPerMob: 2, stopSpPct: 15 }
    ]
  },
  sin_crit_katar: {
    name: "🗡️ 暴擊拳刃流規則 (致命塗毒＋迴旋神力)",
    rules: [
      { skKey: "edp", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "shadow_exceed", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "fatal_shadow_claw", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "enchanting_shadow", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "dark_claw", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "hallucination_walk", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "cloaking_exceed", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "cloaking", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "enchant_poison", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "impact_crater", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "cross_ripper_slasher", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "rolling_cutter", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 3, stopSpPct: 15 },
      { skKey: "dancing_knife", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "grimtooth", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "cross_impact", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sonic_blow", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  sin_dual_dagger: {
    name: "⚔️ 雙刀連斬流規則 (致命塗毒＋雙刀連段)",
    rules: [
      { skKey: "edp", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "shadow_exceed", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "enchanting_shadow", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "fatal_shadow_claw", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "dark_claw", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "weapon_blocking", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "poisoning_weapon", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "enchant_poison", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "venom_dust", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "savage_impact", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "meteor_assault_sin", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "eternal_slash", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "shadow_stab", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "shadow_strike", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "cross_impact", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "poison_buster", mobs: ["ALL"], maxCastsPerMob: 2, stopSpPct: 15 }
    ]
  },
  hunter_adl_falcon: {
    name: "🦅 鷹暴狼擊流規則 (微風恐懼＋災厄風暴狙擊)",
    rules: [
      { skKey: "wind_walk", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "calamity_gale", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "unlimit", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "fear_breeze", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "camouflage", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "wild_walk", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "true_sight", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "improve_conc", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "gale_mark", mobs: ["ALL"], renewSec: 8, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "gale_storm", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "arrow_storm", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "hawk_boomerang", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "sharp_shooting", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "arrow_shower", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "crescive_bolt", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "hawk_rush", mobs: ["ALL"], maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "aimed_bolt", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  hunter_trap_int: {
    name: "🎯 陷阱清怪流規則 (全場元素陷阱連鎖爆破)",
    rules: [
      { skKey: "wind_walk", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "camouflage", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "true_sight", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "improve_conc", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "ankle_snare", mobs: ["ALL"], renewSec: 3, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "electric_shocker", mobs: ["ALL"], renewSec: 3, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "flame_trap", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "swift_trap", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "solid_trap", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "deep_blind_trap", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "cluster_bomb", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "firing_trap", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "icebound_trap", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "detonator", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "claymore_trap", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "blast_mine", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "land_mine", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "falcon_assault", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  rk_dragon_breath: {
    name: "🐉 龍息體魔流規則 (天龍光環＋雙龍息清場)",
    rules: [
      { skKey: "dragonic_aura_master", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "vigor", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "enchant_blade", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "aura_blade", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "concentration", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "endure", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "dragon_howling", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "dragonic_aura", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "dragon_breath", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "dragon_breath_water", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "brandish_spear", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "hundred_spear", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "spiral_pierce", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "pierce", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "bash", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  rk_agi_crit: {
    name: "⚔️ 速暴魔力劍流規則 (雙劍加速＋僕從暴風斬)",
    rules: [
      { skKey: "servant_weapon", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "vigor", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "enchant_blade", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "aura_blade", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "twohand_quicken", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "parrying", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "concentration", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "ignition_break", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "hack_and_slasher", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "wind_cutter", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "bowling_bash", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "magnum_break", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "storm_slash", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sonic_wave", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "bash", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  rg_shield_tank: {
    name: "🛡️ 盾反犧牲流規則 (雙盾反傷＋犧牲守護重盾)",
    rules: [
      { skKey: "cru_heal", targets: ["SQUAD"], hpPct: 55, stopSpPct: 10 },
      { skKey: "ultimate_sacrifice", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "guardian_shield", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "holy_shield", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "gospel", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "devotion", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "guard_stance", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "rebound_shield", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "reflect_shield", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "auto_guard", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "defender", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "kings_grace", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "endure", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "earth_drive", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "shield_shooting", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "shield_press", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "shield_chain", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "shield_boomerang", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "martyr_reckoning", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  rg_holy_spear: {
    name: "🔱 聖矛審判流規則 (長矛加速＋創世聖十字霸權)",
    rules: [
      { skKey: "gospel", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "piety", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "attack_stance", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "inspiration", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "exceed_break", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "spear_quicken", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "endure", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "sovereign_quake", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "judgement_cross", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "cross_rain", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "over_slash", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "genesis_ray", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "overbrand", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "moon_slasher", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "grand_cross", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "imperial_cross", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "radiant_spear", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "holy_cross", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  wz_elem_nuke: {
    name: "☄️ 四象禁咒流規則 (魔力巔峰＋四元素核爆)",
    rules: [
      { skKey: "energy_conversion", targets: [String(idx)], renewSec: 15, stopSpPct: 5 },
      { skKey: "climax", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "recognized_spell", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "mystical_amp", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_fire_ball", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_lightning_ball", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_water_ball", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_stone", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "energy_coat", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "astral_strike", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "tetra_vortex", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "all_bloom", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "destructive_hurricane", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "crystal_impact", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "crimson_rock", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "chain_lightning", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "jack_frost", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "storm_gust", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "lord_of_vermilion", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "meteor_storm", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "jupitel_thunder", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "fire_bolt", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  wz_ghost_prison: {
    name: "👻 白色念力流規則 (白色監獄＋靈魂爆炸重力)",
    rules: [
      { skKey: "drain_life", targets: [String(idx)], hpPct: 55, stopSpPct: 10 },
      { skKey: "energy_conversion", targets: [String(idx)], renewSec: 15, stopSpPct: 5 },
      { skKey: "climax", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "recognized_spell", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "mystical_amp", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "safety_wall", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "energy_coat", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "white_imprison", mobs: ["ALL"], renewSec: 3, maxCastsPerMob: 2, stopSpPct: 15 },
      { skKey: "deadly_projection", mobs: ["ALL"], renewSec: 10, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "mystery_illusion", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "astral_strike", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "soul_expansion", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "gravitation", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "napalm_vulcan", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "soul_vulcan_strike", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "soul_strike", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  sg_spirit_wave: {
    name: "✨ 自然波法流規則 (精靈王齊射＋超自然波)",
    rules: [
      { skKey: "warmer", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "striking", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "spell_enchanting", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "increasing_activity", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "land_protector", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "wall_of_fog", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_ardor", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_diluvio", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_procella", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_terremotus", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_agni", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_aqua", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_ventus", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_tera", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "elemental_shield", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "memorize", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "elemental_buster", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "conflagration", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "diamond_storm", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "psychic_wave", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "diamond_dust", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "earth_grave", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "varetyr_spear", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "fire_bolt", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  sg_spell_fist: {
    name: "👊 魔拳暗詠流規則 (自動念咒＋魔力拳連打)",
    rules: [
      { skKey: "striking", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "spell_enchanting", targets: ["SQUAD"], renewSec: 8, stopSpPct: 15 },
      { skKey: "spell_fist", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "hindsight", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "double_casting", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "elemental_shield", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_ardor", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_procella", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_agni", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "summon_ventus", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "memorize", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "elemental_buster", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "psychic_wave", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "vacuum_extreme", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "activity_burn", mobs: ["ALL"], maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "fire_bolt", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  },
  tk_star_emperor: {
    name: "🥋 跆拳拳聖天帝流規則 (日月星連段＋天機合一)",
    rules: [
      { skKey: "sky_heaven_earth_god", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "se_universe_stance", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "se_book_dimension", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "se_falling_star", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "se_sun_brightness", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "se_star_brightness", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "sg_sun_warmth", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "sg_moon_warmth", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "sg_star_warmth", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "tk_dodge", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "tk_warm_wind", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "tk_run", targets: [String(idx)], renewSec: 8, stopSpPct: 15 },
      { skKey: "sky_god_sun", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sky_god_moon", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sky_star_earth_walk", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sky_sky_sun", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sky_sky_moon", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sky_sky_star", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "sky_all_things", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "se_solar_burst", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "se_emperor_advent", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 1, stopSpPct: 15 },
      { skKey: "se_nova_explosion", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "tk_tornado_kick", mobs: ["ALL"], minMobs: 2, maxCastsPerMob: 0, stopSpPct: 15 },
      { skKey: "tk_counter_kick", mobs: ["ALL"], maxCastsPerMob: 0, stopSpPct: 15 }
    ]
  }
};


if (!state.customRulePresets || typeof state.customRulePresets !== "object") {
  state.customRulePresets = {};
}
const customRulePresets = state.customRulePresets;
const allRulePresets = Object.assign({}, BUILTIN_RULE_PRESETS, customRulePresets);

const rulePresetSel = mk("select", "background:#1e293b;color:#facc15;border:1px solid #475569;border-radius:4px;padding:3px 5px;font-size:11px;max-width:190px;cursor:pointer;");
const optRuleNone = document.createElement("option");
optRuleNone.value = "";
optRuleNone.textContent = "-- 一鍵套用流派施放規則 --";
rulePresetSel.appendChild(optRuleNone);
if (Object.keys(customRulePresets).length > 0) {
const grpCustomR = document.createElement("optgroup");
grpCustomR.label = "⭐ 我的自訂規則方案 (可跨角複製)";
Object.keys(customRulePresets).forEach(function (ck) {
const o = document.createElement("option");
o.value = ck;
o.textContent = customRulePresets[ck].name;
grpCustomR.appendChild(o);
});
rulePresetSel.appendChild(grpCustomR);
}
const grpBuiltR = document.createElement("optgroup");
grpBuiltR.label = "📚 內建職業規則預設";
Object.keys(BUILTIN_RULE_PRESETS).forEach(function (pk) {
const o = document.createElement("option");
o.value = pk;
o.textContent = BUILTIN_RULE_PRESETS[pk].name;
grpBuiltR.appendChild(o);
});
rulePresetSel.appendChild(grpBuiltR);
rulePresetSel.onchange = function () {
const chosen = allRulePresets[rulePresetSel.value];
if (!chosen || !Array.isArray(chosen.rules)) return;
const builtRules = [];
let learnedCnt = 0;
let pendingCnt = 0;
chosen.rules.forEach(function (tpl) {
if (!tpl || !tpl.skKey) return;
const skDef = (typeof SKILLS !== "undefined") ? SKILLS[tpl.skKey] : null;
if (!skDef || skDef.type === "passive") return;
if (typeof window.findSquadSkillOwner === "function" && window.findSquadSkillOwner(c, tpl.skKey)) {
return;
}
const learnedLv = (c.skills && c.skills[tpl.skKey]) || 0;
if (learnedLv > 0) learnedCnt++;
else pendingCnt++;
const copyRule = Object.assign({}, tpl, {
enabled: true,
lv: learnedLv > 0 ? (tpl.lv ? Math.min(learnedLv, tpl.lv) : learnedLv) : (tpl.lv || skDef.max || 1),
_autoMaxLv: !tpl.lv,
_collapsed: true
});
if (Array.isArray(tpl.targets)) copyRule.targets = tpl.targets.slice();
if (Array.isArray(tpl.mobs)) copyRule.mobs = tpl.mobs.slice();
if (Array.isArray(tpl.comboChain)) copyRule.comboChain = tpl.comboChain.map(function (st) { return Object.assign({}, st); });
builtRules.push(copyRule);
});
if (builtRules.length === 0) {
alert("⚠️ 此流派規則目前沒有可載入的技能（或團隊光環皆已由同小隊其他隊友負責）！");
rulePresetSel.value = "";
return;
}
c.skillRules = builtRules;
if (typeof saveAll === "function") saveAll();
if (typeof addLog === "function") {
addLog(idx, "🤖 已為【" + c.name + "】預排套用施放規則：【" + chosen.name + "】（共 " + builtRules.length + " 條：已學 " + learnedCnt + " 條、⏳待習得 " + pendingCnt + " 條，升級點出後自動生效）！", "log-sys");
}
syncPage2SkillRulesUI(true);
};
const saveRulePresetBtn = mk("button", "background:#059669;border:1px solid #34d399;color:#fff;border-radius:4px;padding:3px 7px;font-size:11px;font-weight:bold;cursor:pointer;", "💾 保存規則");
saveRulePresetBtn.title = "將目前角色的施放規則存成共用方案，方便複製給其他角色";
saveRulePresetBtn.onclick = function () {
if (!Array.isArray(c.skillRules) || c.skillRules.length === 0) {
alert("目前施放規則是空的，請先新增至少 1 條規則再保存！");
return;
}
const defaultName = (c.name || "自訂") + "施放規則";
const inputName = prompt("請輸入要保存的自動施放規則方案名稱（保存後可於所有角色下拉複製套用）：", defaultName);
if (!inputName || !inputName.trim()) return;
const cleanName = inputName.trim().slice(0, 18);
let targetKey = Object.keys(customRulePresets).find(function (k) {
return customRulePresets[k] && customRulePresets[k].name === ("⭐ " + cleanName);
});
if (targetKey && !confirm("已存在同名規則方案【" + cleanName + "】，確定要覆蓋更新嗎？")) return;
if (!targetKey) targetKey = "rule_custom_" + Date.now();
customRulePresets[targetKey] = {
name: "⭐ " + cleanName,
rules: c.skillRules.map(function (r) {
const cp = Object.assign({}, r);
if (Array.isArray(r.targets)) cp.targets = r.targets.slice();
if (Array.isArray(r.mobs)) cp.mobs = r.mobs.slice();
if (Array.isArray(r.comboChain)) cp.comboChain = r.comboChain.map(function (st) { return Object.assign({}, st); });
return cp;
})
};
if (typeof saveAll === "function") saveAll();
if (typeof addLog === "function") {
addLog(idx, "💾 已保存共用自動施放規則【" + cleanName + "】（共 " + c.skillRules.length + " 條），其他角色可直接下拉套用！", "log-sys");
}
syncPage2SkillRulesUI(true);
};
const toggleAllFoldBtn = mk("button", "background:#334155;border:1px solid #64748b;color:#e2e8f0;border-radius:4px;padding:3px 8px;font-size:11px;font-weight:bold;cursor:pointer;", "📂 全部收合");
toggleAllFoldBtn.onclick = function () {
const anyExpanded = c.skillRules.some(function (r) { return r && !r._collapsed; });
c.skillRules.forEach(function (r) { if (r) r._collapsed = anyExpanded; });
if (typeof saveAll === "function") saveAll();
syncPage2SkillRulesUI(true);
};
const addBtn = mk("button", "background:#2563eb;border:1px solid #60a5fa;color:#fff;border-radius:4px;padding:3px 9px;font-size:11px;font-weight:bold;cursor:pointer;", "➕ 新增施放規則");
headBtns.append(rulePresetSel, saveRulePresetBtn, toggleAllFoldBtn, addBtn);
head.appendChild(headBtns);
box.appendChild(head);

const orderGuideBox = mk("div", "display:none;background:#0f172a;border:1px solid #3b82f6;border-radius:5px;padding:7px 9px;margin-bottom:8px;font-size:11px;line-height:1.55;color:#cbd5e1;");
orderGuideBox.innerHTML =
  "<b style='color:#facc15;'>📜 技能自動施放順序規則說明：</b><br>" +
  "1️⃣ <b>由上往下依序判斷（#1 ➔ #2 ➔ #3...）</b>：每回合會從 <b>#1</b> 開始往下檢查，施放第一個符合條件的技能。<br>" +
  "2️⃣ <b>建議優先度排法</b>：<b>① 復活/緊急治療</b> ➔ <b>② 自身/團隊常駐 Buff</b> ➔ <b>③ 怪群範圍清怪技（設怪群≥N隻）</b> ➔ <b>④ 單體輸出/控場技（設單怪最多1~2次）</b>。<br>" +
  "3️⃣ <b>調整順序方式</b>：可直接點擊每條規則右側的 <b>▲ / ▼</b> 微調，或按住規則卡片上下拖曳；若把無條件單體攻撃技排在 #1，後面的 Buff 與範圍技會被跳過喔！";
box.appendChild(orderGuideBox);
helpOrderBtn.onclick = function () {
  orderGuideBox.style.display = (orderGuideBox.style.display === "none") ? "block" : "none";
};

const rulesListWrap = mk("div", "height:calc(100vh - 275px);max-height:52vh;min-height:180px;overflow-y:auto;padding-right:6px;padding-bottom:60px;");
box.appendChild(rulesListWrap);

const usableSkills = [];
if (c.skills && typeof SKILLS !== "undefined") {
for (const k in c.skills) {
const lv = c.skills[k] || 0;
const sk = SKILLS[k];
if (lv <= 0 || !sk || sk.type === "passive") continue;
usableSkills.push({ key: k, name: sk.name, type: sk.type, maxLearned: lv });
}
}
addBtn.onclick = function () {
if (usableSkills.length === 0) {
alert("請先切換到「📖 技能樹配點」分頁點出至少 1 個主動攻擊、治療或 Buff 技能！");
return;
}
const first = usableSkills.find(function (u) { return !(typeof window.findSquadSkillOwner === "function" && window.findSquadSkillOwner(c, u.key)); }) || usableSkills[0];
if (typeof window.findSquadSkillOwner === "function" && window.findSquadSkillOwner(c, first.key)) {
  alert("⚠️ 你已學的所有主動/團隊技能目前都已由同小隊其他隊友負責施放了！");
  return;
}
c.skillRules.push({

enabled: true,
skKey: first.key,
targets: ["SQUAD"],
hpPct: 70,
stopSpPct: 10,
renewSec: 5,
maxCastsPerMob: 1,
mobs: ["ALL"],
lv: first.maxLearned
});
if (typeof saveAll === "function") saveAll();
syncPage2SkillRulesUI(true);
};

if (c.skillRules.length === 0) {
rulesListWrap.appendChild(mk("div", "color:#94a3b8;font-size:11px;padding:6px 0;", "尚未設定自動施放規則。點右上角「➕ 新增施放規則」即可指定技能、對象/魔物、血量門檻與施放等級！"));
return;
}
const AOE_RULE_SKILL_NAMES = [
  "迴旋踢", "紅焰腳", "太陽爆炸", "朔月腳", "滿月腳", "流星殞落", "拳皇降臨", "創星之書", "天地一月", "天地萬星", "天命落星", "天晨一陽", "天晨一月", "天陽", "天月", "天星", "天氣神陽", "天氣神月", "天星地行",
  "邪靈爆炸", "艾斯哈", "艾斯核", "死靈淨化", "白虎符", "朱雀符", "玄武符", "四方神符", "四方五行陣",
  "怒爆", "怪物互擊","騎乘攻擊", "聖十字審判", "支配烙印", "創世之光", "大地毀滅", "半月斬", "致命爆裂", "風壓飛刃", "水龍之息", "天龍氣息", "橫劈斬", "聖十字雨", "交錯審判", "末日審判", "霸權震域",
  "心靈爆破", "火球術", "火焰之壁", "火之獵殺", "火柱攻擊", "雷爆術", "崩裂術", "霜凍之術", "暴風雪", "怒雷強擊", "隕石術", "念力連擊", "重力原野", "碧血隕石", "寒冰濃霧", "凍僵術", "毀滅彗星", "連鎖電擊", "大地扭曲", "屬性漩渦", "靈魂爆炸", "魔力凍結", "超自然波", "鑽石星塵", "大地墳場", "聖槍刺擊", "雲殺", "極限真空", "烈焰燎原", "雷霆大地", "鑽石風暴", "大地驅動", "劇毒沼澤", "元素爆裂", "焰火之徑", "豔紅魔矢", "萬紫千紅", "冰晶之雨", "水晶波爆", "龍捲風暴", "毀滅颶風", "地層震動", "震裂術", "神秘幻象", "星際突襲",
  "箭雨", "箭雨風暴", "大暴雨", "冷笑話", "驚聲尖叫", "支配者之舞", "重金屬音樂", "毀滅之聲", "殘響", "殘響(樂師)", "榴霰彈", "雷管", "燃燒陷阱", "冰封陷阱", "定時爆炸陷阱", "地雷陷阱", "銳利射擊", "獵鷹迴旋", "深淵致盲陷阱", "堅固地刺陷阱", "疾風爆裂陷阱", "烈焰焚燒陷阱", "疾風暴風雨", "玫瑰綻放", "金屬狂怒",
  "潛擊", "致命威脅", "虛擊炸彈", "烈火戰車", "人體彩繪", "靈巧刺擊", "深淵方陣", "深淵之焰", "連鎖反應射擊", "終結深淵打擊", "無影之牙", "毒性感染", "黑暗瞬間", "惡靈威脅", "迴旋刀刃", "迴旋十字斬", "毒霧", "野蠻衝擊", "神力撞擊", "影刃旋舞", "舞動血刃",
  "十字驅魔攻擊", "審判", "聖靈鎮魂", "制裁謳歌", "神聖花雨", "驅魔風暴", "虎砲", "羅剎破凰擊", "天羅地網", "地雷震", "爆氣散彈", "旋風腿", "雷光彈", "獅子吼", "聖油洗禮", "爆破衝擊", "焰魔散彈", "第一擊:烙印", "第二擊:信念", "第三擊:懲治", "第二擊:審判", "第三擊:淨化", "第二擊:火焰滅絕", "第三擊:火焰彈", "神聖裁決", "聖靈風暴",
  "手推車攻擊", "大地之擊", "戰斧颶風", "加農砲", "岩漿噴發", "火焰噴射器", "液體冷卻彈", "自我毀滅", "烈火戰車(機甲)", "火煙瓶投擲", "強酸攻擊", "氣泡蟲召喚", "手推車加農砲", "手推車龍捲風", "瘋狂野草", "爆炸孢子", "惡魔火焰", "戰斧踏滅", "衝擊撼動", "閃光衝擊波", "混亂荊棘", "爆裂火藥", "粉塵大爆炸", "神秘粉末", "強酸禁地(地/火/風/水)"
];
function isAoeSkillForRule(skKey) {
  const sk = (typeof SKILLS !== "undefined") ? SKILLS[skKey] : null;
  if (!sk || !sk.name) return false;
  return AOE_RULE_SKILL_NAMES.some(function (n) { return sk.name.includes(n); });
}
window.isSkillRuleMobCountReady = function (c, rule, mob) {
  if (!rule || !isAoeSkillForRule(rule.skKey)) return true;
  const minMobs = Math.max(1, parseInt(rule.minMobs, 10) || 1);
  if (minMobs <= 1) return true;
  if (!mob || mob.curHp <= 0) return false;
  const alivePack = Array.isArray(mob._packMobs) ? mob._packMobs.filter(function (pm) { return pm && pm.curHp > 0; }).length : 0;
  return (1 + alivePack) >= minMobs;
};
window.canCastRuleOnMob = function (charIdx, rule, ruleIdx, mob) {
  if (!rule || !mob) return true;
  const maxC = (rule.maxCastsPerMob !== undefined && rule.maxCastsPerMob !== null) ? Math.max(0, parseInt(rule.maxCastsPerMob, 10) || 0) : 1;
  if (maxC <= 0) return true;
  const rKey = charIdx + "_" + ruleIdx + "_" + (rule.skKey || "");
  const used = (mob._ruleCastCounts && mob._ruleCastCounts[rKey]) || 0;
  return used < maxC;
};
window.recordRuleCastOnMob = function (charIdx, rule, ruleIdx, mob) {
  if (!rule || !mob) return;
  const rKey = charIdx + "_" + ruleIdx + "_" + (rule.skKey || "");
  if (!mob._ruleCastCounts) mob._ruleCastCounts = {};
  mob._ruleCastCounts[rKey] = (mob._ruleCastCounts[rKey] || 0) + 1;
};


const mapMobs = getMapMobNames(c);
if (c.skillRules.length > 0) {
  const anyExp = c.skillRules.some(function (r) { return r && !r._collapsed; });
  toggleAllFoldBtn.textContent = anyExp ? "📁 全部收合" : "📂 全部展開";
}
c.skillRules.forEach(function (rule, rIdx) {
const isCollapsed = !!rule._collapsed;
const skDefRaw = (typeof SKILLS !== "undefined" && rule.skKey) ? SKILLS[rule.skKey] : null;
const learnedNow = (c.skills && c.skills[rule.skKey]) || 0;
const isUnlearned = learnedNow <= 0;
const skMeta = usableSkills.find(function (u) { return u.key === rule.skKey; }) || {
  key: rule.skKey,
  name: skDefRaw ? skDefRaw.name : rule.skKey,
  type: skDefRaw ? skDefRaw.type : "active",
  maxLearned: skDefRaw ? (skDefRaw.max || 1) : 1
};
if (!isUnlearned && rule._autoMaxLv) {
  rule.lv = learnedNow;
}
const showLv = isUnlearned
  ? (skDefRaw ? (skDefRaw.max || 1) : 1)
  : Math.max(1, Math.min(skMeta.maxLearned, Number(rule.lv) || skMeta.maxLearned));

if (isCollapsed) {
  const miniRow = mk("div", "background:" + (isUnlearned ? "#111827" : "#0f172a") + ";border:1px solid " + (isUnlearned ? "#1e293b" : "#334155") + ";border-radius:5px;padding:4px 8px;margin-bottom:4px;display:flex;align-items:center;gap:6px;cursor:grab;opacity:" + (isUnlearned ? "0.65" : "1") + ";");

  miniRow.draggable = true;
  miniRow.title = "按住此列上下拖曳可直接調整施放順序（點擊可展開詳細設定）";
  miniRow.ondragstart = function (e) {
    window._dragRuleFromIdx = rIdx;
    miniRow.style.opacity = "0.5";
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(rIdx));
    }
  };
  miniRow.ondragend = function () {
    miniRow.style.opacity = "1";
    miniRow.style.outline = "";
  };
  miniRow.ondragover = function (e) {
    e.preventDefault();
    if (typeof window._dragRuleFromIdx === "number" && window._dragRuleFromIdx !== rIdx) {
      miniRow.style.outline = "2px dashed #38bdf8";
    }
  };
  miniRow.ondragleave = function () {
    miniRow.style.outline = "";
  };
  miniRow.ondrop = function (e) {
    e.preventDefault();
    miniRow.style.outline = "";
    const fromR = window._dragRuleFromIdx;
    window._dragRuleFromIdx = -1;
    if (typeof fromR === "number" && fromR >= 0 && fromR !== rIdx && Array.isArray(c.skillRules)) {
      const moved = c.skillRules.splice(fromR, 1)[0];
      c.skillRules.splice(rIdx, 0, moved);
      if (typeof saveAll === "function") saveAll();
      syncPage2SkillRulesUI(true);
    }
  };
  const mChk = document.createElement("input");

  mChk.type = "checkbox";
  mChk.checked = rule.enabled !== false;
  mChk.onclick = function (e) { e.stopPropagation(); };
  mChk.onchange = function () { rule.enabled = mChk.checked; if (typeof saveAll === "function") saveAll(); };

  let summaryParts = [];
  if (skMeta.type === "heal" || skMeta.type === "buff") {
    const tArr = Array.isArray(rule.targets) ? rule.targets : ["SQUAD"];
    const tLabel = tArr.includes("SQUAD") ? "同小隊全員" : tArr.map(function (ti) {
      const ch = state.chars[Number(ti)];
      return ch ? ch.name : ("#" + (Number(ti) + 1));
    }).join(",");
    summaryParts.push("對象:" + tLabel);
    if (skMeta.type === "heal") summaryParts.push("HP<" + (rule.hpPct || 70) + "%");
    else summaryParts.push("剩<" + (rule.renewSec !== undefined ? rule.renewSec : 5) + "秒補");
  } else {
    const mArr = Array.isArray(rule.mobs) ? rule.mobs : ["ALL"];
    summaryParts.push("目標:" + (mArr.includes("ALL") ? "全部魔物" : mArr.join(",")));
    const maxC = (rule.maxCastsPerMob !== undefined) ? Number(rule.maxCastsPerMob) : 1;
    summaryParts.push(maxC > 0 ? ("單怪" + maxC + "次") : "不限次");
  }
  const activeChainSummary = (Array.isArray(rule.comboChain) && rule.comboChain.length > 0)
    ? rule.comboChain.filter(function (st) { return st && st.cond && st.cond !== "none" && st.skKey; })
    : ((rule.comboCond && rule.comboCond !== "none" && rule.comboNextSk) ? [{ cond: rule.comboCond, skKey: rule.comboNextSk }] : []);
  if (activeChainSummary.length > 0) {
    const chainNames = activeChainSummary.map(function (st) {
      return (typeof SKILLS !== "undefined" && SKILLS[st.skKey]) ? SKILLS[st.skKey].name : st.skKey;
    });
    summaryParts.push("🔗連技(" + chainNames.length + "段): " + chainNames.join("➔"));
  }


  const titleSpan = mk("span", "font-size:12px;font-weight:bold;color:" + (isUnlearned ? "#94a3b8" : (rule.enabled !== false ? "#f8fafc" : "#64748b")) + ";white-space:nowrap;", "☰ #" + (rIdx + 1) + " " + skMeta.name + (isUnlearned ? " [⏳待習得]" : (" (Lv." + showLv + ")")));
  const sumSpan = mk("span", "font-size:11px;color:#93c5fd;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;", "｜ " + summaryParts.join(" ｜ "));
  const upMiniBtn = mk("button", "background:#334155;border:1px solid #64748b;color:#f8fafc;border-radius:4px;padding:1px 6px;font-size:11px;cursor:pointer;flex-shrink:0;", "▲");
  upMiniBtn.disabled = (rIdx === 0);
  upMiniBtn.style.opacity = (rIdx === 0) ? "0.4" : "1";
  upMiniBtn.onclick = function (e) {
    e.stopPropagation();
    if (rIdx > 0) {
      const tmp = c.skillRules[rIdx - 1]; c.skillRules[rIdx - 1] = c.skillRules[rIdx]; c.skillRules[rIdx] = tmp;
      if (typeof saveAll === "function") saveAll(); syncPage2SkillRulesUI(true);
    }
  };
  const dnMiniBtn = mk("button", "background:#334155;border:1px solid #64748b;color:#f8fafc;border-radius:4px;padding:1px 6px;font-size:11px;cursor:pointer;flex-shrink:0;", "▼");
  dnMiniBtn.disabled = (rIdx === c.skillRules.length - 1);
  dnMiniBtn.style.opacity = (rIdx === c.skillRules.length - 1) ? "0.4" : "1";
  dnMiniBtn.onclick = function (e) {
    e.stopPropagation();
    if (rIdx < c.skillRules.length - 1) {
      const tmp = c.skillRules[rIdx + 1]; c.skillRules[rIdx + 1] = c.skillRules[rIdx]; c.skillRules[rIdx] = tmp;
      if (typeof saveAll === "function") saveAll(); syncPage2SkillRulesUI(true);
    }
  };
  const expBtn = mk("button", "background:#1e3a8a;border:1px solid #3b82f6;color:#93c5fd;border-radius:4px;padding:1px 7px;font-size:11px;cursor:pointer;flex-shrink:0;", "▶ 展開");
  const delMiniBtn = mk("button", "background:#991b1b;border:none;color:#fff;border-radius:4px;padding:1px 6px;font-size:11px;cursor:pointer;flex-shrink:0;", "✖");

  const doExpand = function () { rule._collapsed = false; if (typeof saveAll === "function") saveAll(); syncPage2SkillRulesUI(true); };
  miniRow.onclick = doExpand;
  expBtn.onclick = function (e) { e.stopPropagation(); doExpand(); };
  delMiniBtn.onclick = function (e) {
    e.stopPropagation();
    c.skillRules.splice(rIdx, 1);
    if (typeof saveAll === "function") saveAll();
    syncPage2SkillRulesUI(true);
  };

  miniRow.append(mChk, titleSpan, sumSpan, upMiniBtn, dnMiniBtn, expBtn, delMiniBtn);

  rulesListWrap.appendChild(miniRow);
  return;
}

const card = mk("div", "background:#0f172a;border:1px solid #334155;border-radius:6px;padding:6px 8px;cursor:grab;");
card.draggable = true;
card.title = "按住此規則卡片上下拖曳可調整施放順序";
card.ondragstart = function (e) {
  window._dragRuleFromIdx = rIdx;
  card.style.opacity = "0.5";
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(rIdx));
  }
};
card.ondragend = function () {
  card.style.opacity = "1";
  card.style.outline = "";
};
card.ondragover = function (e) {
  e.preventDefault();
  if (typeof window._dragRuleFromIdx === "number" && window._dragRuleFromIdx !== rIdx) {
    card.style.outline = "2px dashed #38bdf8";
  }
};
card.ondragleave = function () {
  card.style.outline = "";
};
card.ondrop = function (e) {
  e.preventDefault();
  card.style.outline = "";
  const fromR = window._dragRuleFromIdx;
  window._dragRuleFromIdx = -1;
  if (typeof fromR === "number" && fromR >= 0 && fromR !== rIdx && Array.isArray(c.skillRules)) {
    const moved = c.skillRules.splice(fromR, 1)[0];
    c.skillRules.splice(rIdx, 0, moved);
    if (typeof saveAll === "function") saveAll();
    syncPage2SkillRulesUI(true);
  }
};
const row = mk("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap;");
const chk = document.createElement("input");
chk.type = "checkbox";
chk.checked = rule.enabled !== false;
chk.onchange = function () {
  if (chk.checked && typeof window.findSquadSkillOwner === "function") {
    const owner = window.findSquadSkillOwner(c, rule.skKey, rule);
    if (owner) {
      const whoMsg = owner === c ? "本角色已有另一條規則" : ("同小隊的【" + owner.name + "】");
      alert("⚠️ 防呆提示：" + whoMsg + "已經設定自動施放團隊技能《" + skMeta.name + "》了，不可重複啟用！");
      chk.checked = false;
      return;
    }
  }
  rule.enabled = chk.checked;
  if (typeof saveAll === "function") saveAll();
  syncPage2SkillRulesUI(true);
};
row.appendChild(chk);
row.appendChild(mk("span", "color:#fbbf24;font-weight:bold;font-size:11px;", "☰ #" + (rIdx + 1)));
const skSel = mk("select", "background:#1e293b;color:#fff;border:1px solid #475569;border-radius:4px;padding:2px 4px;font-size:11px;");
usableSkills.forEach(function (u) {
const opt = document.createElement("option");
opt.value = u.key;
const owner = (typeof window.findSquadSkillOwner === "function") ? window.findSquadSkillOwner(c, u.key, rule) : null;
if (owner) {
  opt.textContent = owner === c ? ("🔒 " + u.name + " (本人已重複設定)") : ("🔒 " + u.name + " (已由" + owner.name + "負責)");
  if (u.key !== rule.skKey) opt.disabled = true;
} else {
  opt.textContent = u.name + " (已學Lv." + u.maxLearned + ")";
}
skSel.appendChild(opt);
});

if (usableSkills.some(function (u) { return u.key === rule.skKey; })) {
  skSel.value = rule.skKey;
} else if (skDefRaw) {
  const pendingOpt = document.createElement("option");
  pendingOpt.value = rule.skKey;
  pendingOpt.textContent = "⏳ " + skDefRaw.name + " (尚未習得·學到自動生效)";
  pendingOpt.selected = true;
  skSel.insertBefore(pendingOpt, skSel.firstChild);
  skSel.value = rule.skKey;
} else if (usableSkills.length > 0) {
  rule.skKey = usableSkills[0].key;
  skSel.value = rule.skKey;
}

row.appendChild(skSel);
const SELF_ONLY_UI = new Set([
"tk_run", "tk_dodge", "tk_warm_wind", "sg_sun_warmth", "sg_moon_warmth", "sg_star_warmth", "sg_sun_comfort", "sg_moon_comfort", "sg_star_comfort", "sg_fusion", "se_sun_stance", "se_moon_stance", "se_star_stance", "se_universe_stance", "se_sun_brightness", "se_moon_brightness", "se_star_brightness", "se_falling_star", "se_book_dimension", "sky_heaven_earth_god",
"improve_conc", "detect", "talkie_box", "true_sight", "fear_breeze", "unlimit", "calamity_gale", "wild_walk", "adaptation", "encore",
"endure", "twohand_quicken", "onehand_quicken", "relax", "twohand_defending", "spear_quicken", "auto_berserk", "aura_blade", "parrying", "concentration", "enchant_blade", "reflect_shield", "defender", "auto_guard",
"sight", "sight_blaster", "fire_wall", "safety_wall", "energy_coat", "mystical_amp", "summon_fire_ball", "summon_lightning_ball", "summon_water_ball", "summon_stone", 
"climax", "energy_conversion", "spell_enchanting", "magic_rod", "hindsight", "double_casting", "health_conversion", "memorize", "spell_fist", "summon_agni", "summon_aqua", "summon_ventus", "summon_tera", "elemental_shield",
"hiding", "cloaking", "enchant_poison", "edp", "stalk", "chase_walk", "preserve", "graffiti", "deadly_infect", "bloody_lust",
"loud_voice", "maximum_overthrust", "meltdown", "cart_boost", "cart_boost_genetic", "siege_turret_craft", "berserk_pitcher", "wall_of_thorns", "hallucination_drug",
"play_dead", "back_slide", "hallucination_walk", "weapon_blocking", "cloaking_exceed", "poison_react", "poisoning_weapon",
"auto_shadow_spell", "shadow_form_adv", "maelstrom", "invisibility", "enchanting_shadow", "illusion_shadow", "potent_venom", "fatal_shadow_claw", "shadow_exceed", "abyss_slayer", "sword_reject",
"guard_stance", "attack_stance", "rebound_shield", "force_of_vanguard", "inspiration", "kings_grace", "exceed_break", "shield_spell", "prestige", "trample", "zen_sphere", "call_spirits", "fury", "mental_strength", "blade_stop", "snap", "absorb_spirits", "call_homunculus",
"abr_infinity", "abr_dual_cannon", "abr_battle_warrior", "research_report", "shadow_chem_protect", "wooden_warrior", "wooden_fairy", "creeper", "hell_tree_summon",
"faw_turret", "mado_hover_slide", "mado_accel", "neutral_barrier", "stealth_field", "shape_shift", "maximize_power_adv", "weapon_repair",
"energy_manipulation", "activate_attack_dev", "activate_defense_dev",
"death_bound", "recognized_spell", "camouflage", "rising_dragon", "gentle_touch_energy", "gentle_touch_revitalize", "gentle_touch_change", "cursed_circle", "lightning_walk", "crescent_elbow", "power_absorb", "berserk",
"servant_weapon", "charging_pierce", "vigor", "from_the_abyss", "ruwach", "aqua_benedicta", "duple_light", "ancilla",
"firm_faith", "powerful_faith", "sincere_faith", "first_faith_power", "second_faith_power", "third_faith_power",
"sr_soul_reap", "sa_soul_gather"
]);
const SQUAD_ONLY_UI = new Set([
"wind_walk", "assassin_cross", "poems_bragi", "apple_of_idun", "whistle",
"kiss_of_fortune", "humming", "service_for_you",
"loki_veil", "siegfried", "mr_kim", "drum_battle", "ring_nibelungen", "eternal_chaos", "lullaby", "into_the_abyss",
"windmill_rush", "echo_song", "swing_dance", "moonlight_serenade", "symphony_of_lover", "lerad_dew", "mana_song", "dance_with_warg", "song_of_abundance", "war_cry_beyond", "sinking_melody", "saturday_night_fever", "unlimited_humming_voice", "mystic_symphony", "kvasir_sonata", "retrospection", "loki_sonata", "requiem_of_undead", "march_of_prontera", "serenade_of_jawaii", "nippleheim_rhapsody", "evening_serenade", "enchanting_dance", "gaia_rhapsody", "serenade_of_rest",
"pneuma", "angelus", "bs_sacramenti", "basilica", "magnificat", "gloria", "clementia", "lauda_agnus", "lauda_ramus", "canto_candidus", "praefatio", "convenio", "competentia", "mediale_votum", "gospel", "hermode_wand",
"offertorium", "harmonize", "gloomy_day", "guardian_shield", "holy_shield", "ultimate_sacrifice", "dragonic_aura_master",
"adrenaline_rush", "full_adrenaline", "weapon_perfection", "overthrust", "abr_mother_net",
"volcano", "deluge", "violent_gale", "land_protector", "wall_of_fog", "warmer", "striking", "spell_enchanting", "increasing_activity",
"chem_protect_helm", "chem_protect_shield", "chem_protect_armor", "chem_protect_weapon", "full_chem_protect", "total_chem_protect",
"sl_spirit_soullinker", "sl_kaizel", "sl_kaahi", "sl_kaupe", "sl_kaite", "sr_soul_unity", "sr_kaite_sp", "sr_soul_circulation", "sa_totem_tutelary", "sa_talisman_protect", "sa_talisman_warrior", "sa_talisman_magician", "sa_talisman_five_elem", "sa_heaven_earth_deity"
]);


function findSquadSkillOwner(charObj, skKey, excludeRuleObj) {
  if (!charObj || !skKey || !SQUAD_ONLY_UI.has(skKey)) return null;
  if (Array.isArray(charObj.skillRules) && charObj.skillRules.some(function (r) {
    return r && r !== excludeRuleObj && r.enabled !== false && r.skKey === skKey;
  })) {
    return charObj;
  }
  if ((charObj.partyId || 0) <= 0 || typeof state === "undefined" || !Array.isArray(state.chars)) return null;
  for (let i = 0; i < state.chars.length; i++) {
    const mate = state.chars[i];
    if (!mate || mate === charObj || (mate.partyId || 0) !== charObj.partyId) continue;
    if (Array.isArray(mate.skillRules) && mate.skillRules.some(function (r) { return r && r.enabled !== false && r.skKey === skKey; })) {
      return mate;
    }
  }
  return null;
}

window.findSquadSkillOwner = findSquadSkillOwner;

const curSk = usableSkills.find(function (u) { return u.key === rule.skKey; }) || { type: "active", maxLearned: 1 };
const DEBUFF_UI_MOBS = new Set([
"ankle_snare", "electric_shocker", "provoke", "decrease_agi", "signum_crucis", "lex_divina", "lex_aeterna", "oratio", "quagmire",
"divest_weapon", "divest_armor", "divest_shield", "divest_helm", "full_strip", "strip_accessory", "strip_shadow",
"venom_impress", "masquerade_weakness", "ugly_dance", "siren_voice", "deep_sleep_lullaby",
"man_hole", "chaos_panic", "magnetic_field", "shrink", "wink_charm", "pang_voice", "elemental_change",
"dont_forget_me", "loki_veil", "scream", "frost_joke", "dispel", "spider_web", "arrullo", "geffenia_nocturne",
"dragon_howling", "white_imprison", "sienna_execrate", "marsh_of_abyss", "silentium", "analyze", "infrared_scan", "howling_of_mandragora",
"sl_eske", "sl_eska", "sl_eswoo", "sr_evil_curse", "sr_soul_division"
]);

if (curSk.type === "heal" || (curSk.type === "buff" && !DEBUFF_UI_MOBS.has(rule.skKey))) {
if (rule.skKey === "resurrect_homun") {
rule.targets = [String(idx)];
row.appendChild(mk("span", "background:#162032;padding:2px 8px;border-radius:4px;border:1px solid #334155;font-size:11px;color:#fbbf24;", "對象: 僅自己（自身生命體照護/補血）"));
} else if (curSk.type === "buff" && SELF_ONLY_UI.has(rule.skKey)) {
rule.targets = [String(idx)];
row.appendChild(mk("span", "background:#162032;padding:2px 8px;border-radius:4px;border:1px solid #334155;font-size:11px;color:#fbbf24;", "對象: 僅自己（自身Buff消失補）"));
} else if (curSk.type === "buff" && SQUAD_ONLY_UI.has(rule.skKey)) {

rule.targets = ["SQUAD"];
row.appendChild(mk("span", "background:#162032;padding:2px 8px;border-radius:4px;border:1px solid #334155;font-size:11px;color:#6ee7b7;", "對象: 同小隊全員（團隊光環自動補）"));
} else {
if (!Array.isArray(rule.targets)) rule.targets = ["SQUAD"];
const isOneAlly = rule.skKey === "marionette_control";
const isDevotion = rule.skKey === "devotion";
const maxDevTargets = Math.max(1, Math.min(5, Number(rule.lv) || curSk.maxLearned || 1));
const tWrap = mk("div", "display:flex;flex-wrap:wrap;gap:5px;align-items:center;background:#162032;padding:2px 6px;border-radius:4px;border:1px solid #334155;");
tWrap.appendChild(mk("span", "font-size:11px;color:#6ee7b7;", isOneAlly ? "單選對象(限1位隊友):" : (isDevotion ? ("守護對象(最多選" + maxDevTargets + "位隊友):") : "對象:")));
const choices = (isOneAlly || isDevotion) ? [] : [{ val: "SQUAD", label: "同小隊全員" }];
state.chars.forEach(function (ch, cIdx) {
if (ch && isSameSquad(c, ch) && ((!isOneAlly && !isDevotion) || cIdx !== idx)) choices.push({ val: String(cIdx), label: ch.name });
});
if (isOneAlly && choices.length > 0) {
  const validPick = rule.targets.find(function (v) { return choices.some(function (ch) { return ch.val === v; }); });
  rule.targets = [validPick || choices[0].val];
}
const devProtectorByVal = {};
if (isDevotion && (c.partyId || 0) > 0 && Array.isArray(state.chars)) {
  state.chars.forEach(function (mate, mIdx) {
    if (!mate || mIdx === idx || (mate.partyId || 0) !== c.partyId || !Array.isArray(mate.skillRules)) return;
    const mRule = mate.skillRules.find(function (mr) { return mr && mr.enabled !== false && mr.skKey === "devotion"; });
    if (mRule && Array.isArray(mRule.targets)) {
      const mCap = Math.max(1, Math.min(5, Number(mRule.lv) || (mate.skills && mate.skills.devotion) || 1));
      mRule.targets.filter(function (v) { return v !== "SQUAD" && v !== String(mIdx); }).slice(0, mCap).forEach(function (v) {
        if (!devProtectorByVal[String(v)]) devProtectorByVal[String(v)] = mate.name;
      });
    }
  });
}
if (isDevotion && choices.length > 0) {
  let cleanDev = rule.targets.filter(function (v) {
    return choices.some(function (ch) { return ch.val === v; }) && !devProtectorByVal[String(v)];
  });
  if (cleanDev.length === 0) {
    const freeChoices = choices.filter(function (ch) { return !devProtectorByVal[String(ch.val)]; });
    cleanDev = (freeChoices.length > 0 ? freeChoices : choices).slice(0, maxDevTargets).map(function (ch) { return ch.val; });
  }
  if (cleanDev.length > maxDevTargets) cleanDev = cleanDev.slice(0, maxDevTargets);
  rule.targets = cleanDev;
}
choices.forEach(function (item) {
const lockedByGuard = isDevotion ? devProtectorByVal[String(item.val)] : null;
const lbl = mk("label", "display:flex;align-items:center;gap:2px;font-size:11px;cursor:" + (lockedByGuard ? "not-allowed" : "pointer") + ";opacity:" + (lockedByGuard ? "0.55" : "1") + ";");
const tChk = document.createElement("input");
tChk.type = isOneAlly ? "radio" : "checkbox";
if (isOneAlly) tChk.name = "ro-mc-target-" + idx + "-" + rIdx;
tChk.checked = !lockedByGuard && rule.targets.includes(item.val);
if (lockedByGuard) tChk.disabled = true;
tChk.onchange = function () {
if (isOneAlly) {
  rule.targets = [item.val];
} else if (isDevotion) {
  if (tChk.checked) {
    if (lockedByGuard) {
      tChk.checked = false;
      alert("⚠️ 防呆提示：隊友【" + item.label + "】已由【" + lockedByGuard + "】的《犧牲》守護中，不可重複保護！");
      return;
    }
    if (rule.targets.length >= maxDevTargets) {
      tChk.checked = false;
      alert("⚠️ 當前《犧牲》施放等級為 Lv." + maxDevTargets + "，最多只能同時守護 " + maxDevTargets + " 位隊友！");
      return;
    }
    if (!rule.targets.includes(item.val)) rule.targets.push(item.val);
  } else {
    if (rule.targets.length <= 1) {
      tChk.checked = true;
      alert("⚠️ 至少需保留 1 位《犧牲》守護對象！");
      return;
    }
    rule.targets = rule.targets.filter(function (x) { return x !== item.val; });
  }
} else if (tChk.checked) {

if (item.val === "SQUAD") rule.targets = ["SQUAD"];
else {
rule.targets = rule.targets.filter(function (x) { return x !== "SQUAD"; });
if (!rule.targets.includes(item.val)) rule.targets.push(item.val);
}
} else {
rule.targets = rule.targets.filter(function (x) { return x !== item.val; });
if (rule.targets.length === 0) rule.targets = ["SQUAD"];
}
if (typeof saveAll === "function") saveAll();
syncPage2SkillRulesUI(true);
};
lbl.append(tChk, mk("span", "", lockedByGuard ? ("🔒" + item.label + "(" + lockedByGuard + "守護)") : item.label));
tWrap.appendChild(lbl);
});

row.appendChild(tWrap);
}
if (curSk.type === "heal") {
row.appendChild(mk("span", "font-size:11px;", "HP <"));
const hpInp = mk("input", "width:42px;background:#1e293b;color:#34d399;border:1px solid #475569;border-radius:4px;padding:1px 3px;font-size:11px;text-align:center;");
hpInp.type = "number"; hpInp.min = 1; hpInp.max = 99; hpInp.value = rule.hpPct || 70;
hpInp.onchange = function () { rule.hpPct = Math.max(1, Math.min(99, Math.floor(Number(hpInp.value) || 70))); hpInp.value = rule.hpPct; if (typeof saveAll === "function") saveAll(); };
row.append(hpInp, mk("span", "font-size:11px;", "%"));
} else {
const SURROUND_UI_BUFFS = new Set(["endure", "auto_guard", "parrying", "reflect_shield", "rebound_shield", "defender", "energy_coat", "safety_wall", "pneuma", "mental_strength", "kings_grace"]);
if (SURROUND_UI_BUFFS.has(rule.skKey)) {
  if (rule.minSurroundMobs === undefined) rule.minSurroundMobs = (rule.skKey === "endure") ? 3 : 1;
  row.appendChild(mk("span", "color:#fb923c;font-size:11px;font-weight:bold;", "被圍攻 ≥"));
  const surInp = mk("input", "width:38px;background:#1e293b;color:#fb923c;border:1px solid #f97316;border-radius:4px;padding:1px 3px;font-size:11px;text-align:center;font-weight:bold;");
  surInp.type = "number"; surInp.min = 1; surInp.max = 88;
  surInp.value = Math.max(1, parseInt(rule.minSurroundMobs, 10) || 1);
  surInp.title = "場上同時圍攻你的魔物達幾隻以上才施放（霸體預設 3 隻，設 1 為平時自動補）";
  surInp.onchange = function () {
    rule.minSurroundMobs = Math.max(1, Math.min(88, Math.floor(Number(surInp.value) || 1)));
    surInp.value = rule.minSurroundMobs;
    if (typeof saveAll === "function") saveAll();
  };
  row.append(surInp, mk("span", "color:#fb923c;font-size:11px;", "隻放"));
}
row.appendChild(mk("span", "color:#93c5fd;font-size:11px;", "剩 <"));
const renInp = mk("input", "width:40px;background:#1e293b;color:#fbbf24;border:1px solid #475569;border-radius:4px;padding:1px 3px;font-size:11px;text-align:center;");
renInp.type = "number"; renInp.min = 0; renInp.max = 300;
renInp.value = (rule.renewSec !== undefined) ? rule.renewSec : 5;
renInp.onchange = function () { rule.renewSec = Math.max(0, Math.min(300, Math.floor(Number(renInp.value) || 0))); renInp.value = rule.renewSec; if (typeof saveAll === "function") saveAll(); };
row.append(renInp, mk("span", "color:#93c5fd;font-size:11px;", "秒補"));
}

} else {
if (!Array.isArray(rule.mobs)) rule.mobs = ["ALL"];
const mobWrap = mk("div", "display:flex;flex-wrap:wrap;gap:5px;align-items:center;background:#162032;padding:2px 6px;border-radius:4px;border:1px solid #334155;");
mobWrap.appendChild(mk("span", "font-size:11px;color:#fca5a5;", "目標魔物:"));
const allChoices = ["ALL"].concat(mapMobs);
allChoices.forEach(function (mName) {
const lbl = mk("label", "display:flex;align-items:center;gap:2px;font-size:11px;cursor:pointer;");
const mChk = document.createElement("input");
mChk.type = "checkbox";
mChk.checked = rule.mobs.includes(mName);
mChk.onchange = function () {
if (mChk.checked) {
if (mName === "ALL") rule.mobs = ["ALL"];
else {
rule.mobs = rule.mobs.filter(function (x) { return x !== "ALL"; });
if (!rule.mobs.includes(mName)) rule.mobs.push(mName);
}
} else {
rule.mobs = rule.mobs.filter(function (x) { return x !== mName; });
if (rule.mobs.length === 0) rule.mobs = ["ALL"];
}
if (typeof saveAll === "function") saveAll();
syncPage2SkillRulesUI(true);
};
lbl.append(mChk, mk("span", "", mName === "ALL" ? "全部魔物" : mName));
mobWrap.appendChild(lbl);
});
row.appendChild(mobWrap);
if (isAoeSkillForRule(rule.skKey)) {
  row.appendChild(mk("span", "color:#fbbf24;font-size:11px;font-weight:bold;", "怪群 ≥"));
  const minMobInp = mk("input", "width:38px;background:#1e293b;color:#fbbf24;border:1px solid #f59e0b;border-radius:4px;padding:1px 3px;font-size:11px;text-align:center;font-weight:bold;");
  minMobInp.type = "number";
  minMobInp.min = 1;
  minMobInp.max = 88;
  minMobInp.value = Math.max(1, parseInt(rule.minMobs, 10) || 1);
  minMobInp.title = "設定場上至少有幾隻魔物時才施放此範圍技（設 1 為不限制）";
  minMobInp.onchange = function () {
    rule.minMobs = Math.max(1, Math.min(88, Math.floor(Number(minMobInp.value) || 1)));
    minMobInp.value = rule.minMobs;
    if (typeof saveAll === "function") saveAll();
  };
  row.append(minMobInp, mk("span", "color:#fbbf24;font-size:11px;", "隻放"));
}
if (DEBUFF_UI_MOBS.has(rule.skKey)) {

row.appendChild(mk("span", "color:#93c5fd;font-size:11px;", "剩 <"));
const debRenInp = mk("input", "width:40px;background:#1e293b;color:#fbbf24;border:1px solid #475569;border-radius:4px;padding:1px 3px;font-size:11px;text-align:center;");
debRenInp.type = "number"; debRenInp.min = 0; debRenInp.max = 300;
debRenInp.value = (rule.renewSec !== undefined) ? rule.renewSec : 5;
debRenInp.onchange = function () { rule.renewSec = Math.max(0, Math.min(300, Math.floor(Number(debRenInp.value) || 0))); debRenInp.value = rule.renewSec; if (typeof saveAll === "function") saveAll(); };
row.append(debRenInp, mk("span", "color:#93c5fd;font-size:11px;", "秒補"));
}
if (rule.maxCastsPerMob === undefined) rule.maxCastsPerMob = 1;
row.appendChild(mk("span", "color:#34d399;font-size:11px;font-weight:bold;", "單怪最多"));
const maxCastInp = mk("input", "width:38px;background:#1e293b;color:#34d399;border:1px solid #10b981;border-radius:4px;padding:1px 3px;font-size:11px;text-align:center;font-weight:bold;");
maxCastInp.type = "number";
maxCastInp.min = 0;
maxCastInp.max = 99;
maxCastInp.value = Math.max(0, parseInt(rule.maxCastsPerMob, 10) || 0);
maxCastInp.title = "對同一隻魔物最多施放幾次（預設 1 次，設 0 代表不限制次數）";
maxCastInp.onchange = function () {
  const v = Math.floor(Number(maxCastInp.value));
  rule.maxCastsPerMob = isNaN(v) ? 1 : Math.max(0, Math.min(99, v));
  maxCastInp.value = rule.maxCastsPerMob;
  if (typeof saveAll === "function") saveAll();
};
row.append(maxCastInp, mk("span", "color:#34d399;font-size:11px;", "次"));
}

row.appendChild(mk("span", "font-size:11px;", "施放:"));
const lvSel = mk("select", "background:#1e293b;color:#38bdf8;font-weight:bold;border:1px solid #475569;border-radius:4px;padding:2px 4px;font-size:11px;");
for (let lv = 1; lv <= curSk.maxLearned; lv++) {
const o = document.createElement("option");
o.value = String(lv);
o.textContent = "Lv." + lv;
lvSel.appendChild(o);
}
const clampedLv = Math.max(1, Math.min(curSk.maxLearned, Number(rule.lv) || curSk.maxLearned));
rule.lv = clampedLv;
lvSel.value = String(clampedLv);
lvSel.onchange = function () { rule.lv = Number(lvSel.value); if (typeof saveAll === "function") saveAll(); };
row.appendChild(lvSel);

row.appendChild(mk("span", "font-size:11px;color:#93c5fd;", "SP <"));
const spStopInp = mk("input", "width:42px;background:#1e293b;color:#38bdf8;border:1px solid #475569;border-radius:4px;padding:1px 3px;font-size:11px;text-align:center;");
spStopInp.type = "number";
spStopInp.min = 0;
spStopInp.max = 99;
spStopInp.step = 1;
spStopInp.value = (rule.stopSpPct !== undefined) ? rule.stopSpPct : 10;
spStopInp.onchange = function () {
  const v = Math.floor(Number(spStopInp.value));
  rule.stopSpPct = isNaN(v) ? 10 : Math.max(0, Math.min(99, v));
  spStopInp.value = rule.stopSpPct;
  if (typeof saveAll === "function") saveAll();
};
row.append(spStopInp, mk("span", "font-size:11px;color:#93c5fd;", "%停放"));
skSel.onchange = function () {
rule.skKey = skSel.value;
const nextSk = usableSkills.find(function (u) { return u.key === rule.skKey; }) || { type: "active", maxLearned: 1 };
rule.targets = ["SQUAD"];
rule.mobs = ["ALL"];
rule.lv = nextSk.maxLearned;
if (typeof saveAll === "function") saveAll();
syncPage2SkillRulesUI(true);
};
const rightCtrlWrap = mk("div", "margin-left:auto;display:flex;align-items:center;gap:4px;");
const upBtn = mk("button", "background:#334155;border:1px solid #64748b;color:#f8fafc;border-radius:4px;padding:2px 6px;font-size:11px;cursor:pointer;", "▲");
upBtn.title = "上移一格（提高施放優先度）";
upBtn.disabled = (rIdx === 0);
upBtn.style.opacity = (rIdx === 0) ? "0.4" : "1";
upBtn.onclick = function () {
  if (rIdx > 0) {
    const tmp = c.skillRules[rIdx - 1]; c.skillRules[rIdx - 1] = c.skillRules[rIdx]; c.skillRules[rIdx] = tmp;
    if (typeof saveAll === "function") saveAll(); syncPage2SkillRulesUI(true);
  }
};
const downBtn = mk("button", "background:#334155;border:1px solid #64748b;color:#f8fafc;border-radius:4px;padding:2px 6px;font-size:11px;cursor:pointer;", "▼");
downBtn.title = "下移一格（降低施放優先度）";
downBtn.disabled = (rIdx === c.skillRules.length - 1);
downBtn.style.opacity = (rIdx === c.skillRules.length - 1) ? "0.4" : "1";
downBtn.onclick = function () {
  if (rIdx < c.skillRules.length - 1) {
    const tmp = c.skillRules[rIdx + 1]; c.skillRules[rIdx + 1] = c.skillRules[rIdx]; c.skillRules[rIdx] = tmp;
    if (typeof saveAll === "function") saveAll(); syncPage2SkillRulesUI(true);
  }
};
const foldBtn = mk("button", "background:#334155;border:1px solid #64748b;color:#e2e8f0;border-radius:4px;padding:2px 7px;font-size:11px;cursor:pointer;", "▲ 收合");
foldBtn.title = "收合此條規則為單行摘要";
foldBtn.onclick = function () {
  rule._collapsed = true;
  if (typeof saveAll === "function") saveAll();
  syncPage2SkillRulesUI(true);
};
const delBtn = mk("button", "background:#991b1b;border:none;color:#fff;border-radius:4px;padding:2px 6px;font-size:11px;cursor:pointer;", "✖");
delBtn.onclick = function () {
c.skillRules.splice(rIdx, 1);
if (typeof saveAll === "function") saveAll();
syncPage2SkillRulesUI(true);
};
rightCtrlWrap.append(upBtn, downBtn, foldBtn, delBtn);

row.appendChild(rightCtrlWrap);


// 🔗 多段條件連續技設定列（支援無限段串接：如 六合 ➔ 連環 ➔ 猛龍 ➔ 阿修羅）
if (!Array.isArray(rule.comboChain)) {
  if (rule.comboCond && rule.comboCond !== "none" && rule.comboNextSk) {
    rule.comboChain = [{ cond: rule.comboCond, skKey: rule.comboNextSk, repeat: !!rule.comboRepeatWhileCond }];
  } else {
    rule.comboChain = [];
  }
}

const COMBO_COND_OPTS = [
  ["none", "（不接連續技）"],
  ["always", "無條件（放完直接接）"],
  ["petrified", "目標處於【石化】狀態"],
  ["frozen", "目標處於【冰凍/冰結】狀態"],
  ["stunned", "目標處於【暈眩/定身/沉默】狀態"],
  ["blinded", "目標處於【黑暗致盲】狀態"],
  ["poisoned", "目標處於【中毒】狀態"],
  ["bleeding", "目標處於【灼燒/出血】狀態"],
  ["lex_aeterna", "目標帶有【天使之怒(雙倍)】狀態"],
  ["white_imprison", "目標被關入【白色監獄】狀態"],
  ["spider_web", "目標被【蜘蛛絲】束縛狀態"],
  ["debuffed", "目標帶有【破防/烙印/任意異常】狀態"],
  ["mob_low_hp", "目標 HP 低於 50%"],
  ["self_low_hp", "自身 HP 低於 60%"]
];

const comboWrap = mk("div", "width:100%;display:flex;flex-direction:column;gap:4px;padding-top:5px;margin-top:2px;border-top:1px dashed #334155;");
const displaySteps = rule.comboChain.length > 0 ? rule.comboChain : [{ cond: "none", skKey: "", repeat: false }];

displaySteps.forEach(function (stepObj, sIdx) {
  const stepRow = mk("div", "display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding-left:" + (sIdx * 10) + "px;");
  const badgeTxt = sIdx === 0 ? "🔗 連續技：放完後若" : ("↳ 第 " + (sIdx + 1) + " 段連招：若");
  stepRow.appendChild(mk("span", "color:#e879f9;font-weight:bold;font-size:11px;", badgeTxt));

  const condSel = mk("select", "background:#1e1b4b;color:#facc15;border:1px solid #818cf8;border-radius:4px;padding:2px 5px;font-size:11px;font-weight:bold;cursor:pointer;");
  COMBO_COND_OPTS.forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[0];
    o.textContent = pair[1];
    if ((stepObj.cond || "none") === pair[0]) o.selected = true;
    condSel.appendChild(o);
  });

  const isActive = stepObj.cond && stepObj.cond !== "none";
  const thenTxt = mk("span", "color:#e879f9;font-size:11px;display:" + (isActive ? "inline" : "none") + ";", "➔ 緊接著施放：");

  const nextSkSel = mk("select", "background:#1e1b4b;color:#38bdf8;border:1px solid #818cf8;border-radius:4px;padding:2px 5px;font-size:11px;font-weight:bold;cursor:pointer;display:" + (isActive ? "inline-block" : "none") + ";");
  const optEmptyNext = document.createElement("option");
  optEmptyNext.value = "";
  optEmptyNext.textContent = "-- 選擇接續施放技能 --";
  nextSkSel.appendChild(optEmptyNext);

  const usedInChain = new Set([rule.skKey]);
  for (let prevI = 0; prevI < sIdx; prevI++) {
    if (rule.comboChain[prevI] && rule.comboChain[prevI].skKey) usedInChain.add(rule.comboChain[prevI].skKey);
  }
  usableSkills.forEach(function (u) {
    const o = document.createElement("option");
    o.value = u.key;
    o.textContent = u.name + " (Lv." + u.maxLearned + ")";
    if ((stepObj.skKey || "") === u.key) o.selected = true;
    nextSkSel.appendChild(o);
  });

  const showRepInit = isActive && stepObj.cond !== "always";
  const repeatLbl = mk("label", "display:" + (showRepInit ? "inline-flex" : "none") + ";align-items:center;gap:3px;font-size:11px;color:#4ade80;cursor:pointer;font-weight:bold;background:#0f291e;padding:2px 6px;border-radius:4px;border:1px solid #166534;");
  const repeatChk = document.createElement("input");
  repeatChk.type = "checkbox";
  repeatChk.checked = !!stepObj.repeat;
  repeatChk.onchange = function () {
    stepObj.repeat = repeatChk.checked;
    if (sIdx === 0) rule.comboRepeatWhileCond = stepObj.repeat;
    if (typeof saveAll === "function") saveAll();
  };
  repeatLbl.append(repeatChk, mk("span", "", "🔁 狀態未除持續連放"));

  condSel.onchange = function () {
    const val = condSel.value;
    if (val === "none") {
      if (rule.comboChain.length > 0) {
        rule.comboChain.splice(sIdx, 1);
      }
      if (rule.comboChain.length === 0) {
        rule.comboCond = "none";
        rule.comboNextSk = "";
        rule.comboRepeatWhileCond = false;
      }
      if (typeof saveAll === "function") saveAll();
      syncPage2SkillRulesUI(true);
      return;
    }
    if (rule.comboChain.length === 0) {
      rule.comboChain.push(stepObj);
    }
    stepObj.cond = val;
    if (!stepObj.skKey && usableSkills.length > 0) {
      const autoPick = usableSkills.find(function (u) { return !usedInChain.has(u.key); }) || usableSkills[0];
      stepObj.skKey = autoPick.key;
    }
    if (val === "always") stepObj.repeat = false;
    if (sIdx === 0) {
      rule.comboCond = stepObj.cond;
      rule.comboNextSk = stepObj.skKey;
      rule.comboRepeatWhileCond = !!stepObj.repeat;
    }
    if (typeof saveAll === "function") saveAll();
    syncPage2SkillRulesUI(true);
  };

  nextSkSel.onchange = function () {
    stepObj.skKey = nextSkSel.value;
    if (sIdx === 0) rule.comboNextSk = stepObj.skKey;
    if (typeof saveAll === "function") saveAll();
  };

  stepRow.append(condSel, thenTxt, nextSkSel, repeatLbl);

  if (sIdx > 0) {
    const delStepBtn = mk("button", "background:#7f1d1d;border:1px solid #ef4444;color:#fecaca;border-radius:4px;padding:1px 6px;font-size:10px;cursor:pointer;", "✖ 刪除此段");
    delStepBtn.onclick = function () {
      rule.comboChain.splice(sIdx, 1);
      if (typeof saveAll === "function") saveAll();
      syncPage2SkillRulesUI(true);
    };
    stepRow.appendChild(delStepBtn);
  }

  if (isActive && sIdx === rule.comboChain.length - 1 && rule.comboChain.length < 8) {
    const addNextBtn = mk("button", "background:#312e81;border:1px solid #818cf8;color:#e0e7ff;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:bold;cursor:pointer;", "➕ 串接下一招");
    addNextBtn.onclick = function () {
      const nextUsed = new Set(usedInChain);
      if (stepObj.skKey) nextUsed.add(stepObj.skKey);
      const nextAuto = usableSkills.find(function (u) { return !nextUsed.has(u.key); }) || usableSkills[0];
      rule.comboChain.push({
        cond: "always",
        skKey: nextAuto ? nextAuto.key : "",
        repeat: false
      });
      if (typeof saveAll === "function") saveAll();
      syncPage2SkillRulesUI(true);
    };
    stepRow.appendChild(addNextBtn);
  }

  comboWrap.appendChild(stepRow);
});
row.appendChild(comboWrap);



rulesListWrap.appendChild(row);
});
}

let lastBotPanelIdx = -1;
let stagedBotDraft = null;
function makeBotDraft(c) {
const cc = getCharBot(c);
return {
combatMode: cc.combatMode || "solo",
hpPct: Number(cc.hpPct) || 65,
spPct: Number(cc.spPct) || 30,
autoBuyPot: !!cc.autoBuyPot,
autoBuyArrow: cc.autoBuyArrow !== false,
buyRedType: cc.buyRedType || "red_pot",
buyBlueType: cc.buyBlueType || "blue_pot",
buySpdType: cc.buySpdType || "none",
deathRetreatCount: c.deathRetreatCount === undefined ? 3 : Number(c.deathRetreatCount),
deathRetreatMap: c.deathRetreatMap || "prt_fild08"
};
}
function isBotDraftDirty(c) {
if (!c || !stagedBotDraft) return false;
const cc = getCharBot(c);
return stagedBotDraft.combatMode !== (cc.combatMode || "solo") ||
stagedBotDraft.hpPct !== (Number(cc.hpPct) || 65) ||
stagedBotDraft.spPct !== (Number(cc.spPct) || 30) ||
stagedBotDraft.autoBuyPot !== !!cc.autoBuyPot ||
stagedBotDraft.autoBuyArrow !== (cc.autoBuyArrow !== false) ||
stagedBotDraft.buyRedType !== (cc.buyRedType || "red_pot") ||
stagedBotDraft.buyBlueType !== (cc.buyBlueType || "blue_pot") ||
stagedBotDraft.buySpdType !== (cc.buySpdType || "none") ||
stagedBotDraft.deathRetreatCount !== (c.deathRetreatCount === undefined ? 3 : Number(c.deathRetreatCount)) ||
stagedBotDraft.deathRetreatMap !== (c.deathRetreatMap || "prt_fild08");
}

function renderBotControlsFromDraft() {
if (!stagedBotDraft) return;
const mEl = document.getElementById("ro-sb-mode");
const hpEl = document.getElementById("ro-sb-hp");
const hplEl = document.getElementById("ro-sb-hpl");
const spEl = document.getElementById("ro-sb-sp");
const splEl = document.getElementById("ro-sb-spl");
const buyEl = document.getElementById("ro-sb-buy");
const buyArwEl = document.getElementById("ro-sb-buyarrow");
const redEl = document.getElementById("ro-sb-buyred");
const blueEl = document.getElementById("ro-sb-buyblue");
const spdEl = document.getElementById("ro-sb-buyspd");
const drCntEl = document.getElementById("ro-sb-drcnt");
const drMapEl = document.getElementById("ro-sb-drmap");
if (mEl) mEl.value = stagedBotDraft.combatMode;
if (hpEl) hpEl.value = stagedBotDraft.hpPct;
if (hplEl) hplEl.textContent = "HP喝水線:" + stagedBotDraft.hpPct + "%";
if (spEl) spEl.value = stagedBotDraft.spPct;
if (splEl) splEl.textContent = "SP補魔線:" + stagedBotDraft.spPct + "%";
if (buyEl) buyEl.checked = stagedBotDraft.autoBuyPot;
if (buyArwEl) buyArwEl.checked = stagedBotDraft.autoBuyArrow;
if (redEl) redEl.value = stagedBotDraft.buyRedType;
if (blueEl) blueEl.value = stagedBotDraft.buyBlueType;
if (spdEl) spdEl.value = stagedBotDraft.buySpdType;
if (drCntEl) drCntEl.value = String(stagedBotDraft.deathRetreatCount);
if (drMapEl) drMapEl.value = stagedBotDraft.deathRetreatMap;
}
function updateBotActionBar(c) {
const bar = document.getElementById("ro-sb-action-bar");
if (bar) bar.style.display = isBotDraftDirty(c) ? "flex" : "none";
}
function syncSkillBotPanel() {
const pageChar = document.getElementById("ro-page-char");
const leftCol = pageChar ? pageChar.children[0] : null;
if (!leftCol || typeof state === "undefined" || !Array.isArray(state.chars)) return;
if (!document.getElementById("ro-skill-bot-box")) {
const g = getBotGlobal();
const panel = mk("div", "background:#161e2e;border:1px solid #3b82f6;border-radius:6px;padding:8px;margin-top:8px;font-size:12px;color:#e6edf3;");
panel.id = "ro-skill-bot-box";
const topBar = mk("div", "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #2d3748;padding-bottom:4px;margin-bottom:6px;font-weight:bold;color:#60a5fa;");
topBar.appendChild(mk("span", "", "🧪 喝水保底"));
const tog = mk("button", "border:none;border-radius:4px;padding:2px 7px;color:#fff;cursor:pointer;font-size:11px;");
tog.id = "ro-sb-tog";
topBar.appendChild(tog);
panel.appendChild(topBar);
const statusDiv = mk("div", "background:#0f172a;border-radius:4px;padding:3px 6px;margin-bottom:6px;color:#fbbf24;font-weight:bold;text-align:center;font-size:11px;");
statusDiv.id = "ro-sb-status";
panel.appendChild(statusDiv);

function addPctRow(prefix, lblId, rngId, initVal, min, max) {
const r = mk("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;");
const l = mk("span", "font-size:11px;", prefix + ":" + initVal + "%");
l.id = lblId;
const inp = mk("input", "width:95px;");
inp.id = rngId; inp.type = "range"; inp.min = min; inp.max = max; inp.value = initVal;
r.append(l, inp);
panel.appendChild(r);
}
addPctRow("HP喝水線", "ro-sb-hpl", "ro-sb-hp", g.hpPct, 10, 95);
addPctRow("SP補魔線", "ro-sb-spl", "ro-sb-sp", g.spPct, 5, 90);
const buyRow = mk("label", "display:flex;align-items:center;gap:5px;margin-top:4px;cursor:pointer;font-size:11px;");
const buyChk = document.createElement("input");
buyChk.id = "ro-sb-buy"; buyChk.type = "checkbox"; buyChk.checked = !!g.autoBuyPot;
buyRow.append(buyChk, mk("span", "", "沒水自動扣 Zeny 買水（可選三格）"));
panel.appendChild(buyRow);

const buyArwRow = mk("label", "display:flex;align-items:center;gap:5px;margin-top:3px;cursor:pointer;font-size:11px;color:#fde047;");
const buyArwChk = document.createElement("input");
buyArwChk.id = "ro-sb-buyarrow"; buyArwChk.type = "checkbox"; buyArwChk.checked = true;
buyArwRow.append(buyArwChk, mk("span", "", "🏹 沒箭自動扣 Zeny 補買箭矢筒(500支)"));
panel.appendChild(buyArwRow);

const potPickBox = mk("div", "margin-top:5px;padding:5px;background:#0f172a;border:1px solid #334155;border-radius:4px;display:flex;flex-direction:column;gap:4px;");
function addPotSelectRow(lblTxt, lblColor, selId, opts, initVal) {
  const r = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:4px;");
  r.appendChild(mk("span", "font-size:11px;color:" + lblColor + ";white-space:nowrap;", lblTxt));
  const s = mk("select", "background:#1e293b;color:#fff;border:1px solid #475569;border-radius:3px;padding:1px 4px;width:128px;font-size:11px;");
  s.id = selId;
  opts.forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[0];
    o.textContent = pair[1];
    if (pair[0] === initVal) o.selected = true;
    s.appendChild(o);
  });
  r.appendChild(s);
  potPickBox.appendChild(r);
}
addPotSelectRow("❤️ 補血：", "#fca5a5", "ro-sb-buyred", [
  ["none", "不自動買"],
  ["red_pot", "紅色藥水 (500z)"],
  ["orange_pot", "橙色藥水 (1500z)"],
  ["yellow_pot", "黃色藥水 (4000z)"],
  ["white_pot", "白色藥水 (9000z)"],
  ["slim_white", "白纖藥水 (4500z)"]
], g.buyRedType);
addPotSelectRow("💙 補魔：", "#93c5fd", "ro-sb-buyblue", [
  ["none", "不自動買"],
  ["blue_pot", "藍色藥水 (6000z)"],
  ["red_pot", "一般藥水 (500z)"]
], g.buyBlueType);
addPotSelectRow("⚡ 加速：", "#fde047", "ro-sb-buyspd", [
  ["none", "不自動買"],
  ["awake_pack", "覺醒/菠色克組 (3500z)"]
], g.buySpdType);
panel.appendChild(potPickBox);

const drBox = mk("div", "margin-top:6px;padding-top:6px;border-top:1px dashed #334155;display:flex;flex-direction:column;gap:4px;");
const drRow1 = mk("div", "display:flex;justify-content:space-between;align-items:center;");
drRow1.appendChild(mk("span", "font-size:11px;color:#fca5a5;", "💀 連死轉移門檻："));
const drCntSel = mk("select", "background:#0f172a;color:#fff;border:1px solid #475569;border-radius:4px;padding:1px 4px;width:110px;font-size:11px;");
drCntSel.id = "ro-sb-drcnt";
[[0, "關閉 (不轉移)"], [1, "連續死 1 次"], [2, "連續死 2 次"], [3, "連續死 3 次"], [5, "連續死 5 次"], [10, "連續死 10 次"]].forEach(function (pair) {
const opt = document.createElement("option"); opt.value = String(pair[0]); opt.textContent = pair[1]; drCntSel.appendChild(opt);
});
drRow1.appendChild(drCntSel);
drBox.appendChild(drRow1);

const drRow2 = mk("div", "display:flex;justify-content:space-between;align-items:center;");
drRow2.appendChild(mk("span", "font-size:11px;color:#93c5fd;", "🏠 轉移練功地圖："));
const drMapSel = mk("select", "background:#0f172a;color:#fff;border:1px solid #475569;border-radius:4px;padding:1px 4px;width:110px;font-size:11px;");
drMapSel.id = "ro-sb-drmap";
if (typeof MAPS !== "undefined") {
Object.keys(MAPS).forEach(function (mKey) {
const opt = document.createElement("option");
opt.value = mKey;
opt.textContent = (MAPS[mKey] && MAPS[mKey].name) ? MAPS[mKey].name : mKey;
drMapSel.appendChild(opt);
});
}
drRow2.appendChild(drMapSel);
drBox.appendChild(drRow2);
panel.appendChild(drBox);

const actBar = mk("div", "display:none;gap:6px;margin-top:8px;padding-top:6px;border-top:1px solid #2d3748;");
actBar.id = "ro-sb-action-bar";
const okBtn = mk("button", "flex:1;background:#27ae60;border:1px solid #2ecc71;color:#fff;border-radius:4px;font-weight:bold;padding:4px;font-size:11px;cursor:pointer;", "✔ 確認套用");
const noBtn = mk("button", "flex:1;background:#c0392b;border:1px solid #e74c3c;color:#fff;border-radius:4px;font-weight:bold;padding:4px;font-size:11px;cursor:pointer;", "✖ 取消");
actBar.append(okBtn, noBtn);
panel.appendChild(actBar);
leftCol.appendChild(panel);
const updTog = function () { tog.textContent = g.enabled ? "運行中" : "已暫停"; tog.style.background = g.enabled ? "#16a34a" : "#64748b"; };
updTog();
tog.onclick = function () { g.enabled = !g.enabled; updTog(); };
function getCurChar() {
const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
return state.chars[idx];
}
document.getElementById("ro-sb-hp").oninput = function (e) { if (stagedBotDraft) { stagedBotDraft.hpPct = Number(e.target.value); document.getElementById("ro-sb-hpl").textContent = "HP喝水線:" + stagedBotDraft.hpPct + "%"; updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-sp").oninput = function (e) { if (stagedBotDraft) { stagedBotDraft.spPct = Number(e.target.value); document.getElementById("ro-sb-spl").textContent = "SP補魔線:" + stagedBotDraft.spPct + "%"; updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-buy").onchange = function (e) { if (stagedBotDraft) { stagedBotDraft.autoBuyPot = e.target.checked; updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-buyarrow").onchange = function (e) { if (stagedBotDraft) { stagedBotDraft.autoBuyArrow = e.target.checked; updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-buyred").onchange = function (e) { if (stagedBotDraft) { stagedBotDraft.buyRedType = e.target.value; updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-buyblue").onchange = function (e) { if (stagedBotDraft) { stagedBotDraft.buyBlueType = e.target.value; updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-buyspd").onchange = function (e) { if (stagedBotDraft) { stagedBotDraft.buySpdType = e.target.value; updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-drcnt").onchange = function (e) { if (stagedBotDraft) { stagedBotDraft.deathRetreatCount = Number(e.target.value); updateBotActionBar(getCurChar()); } };
document.getElementById("ro-sb-drmap").onchange = function (e) { if (stagedBotDraft) { stagedBotDraft.deathRetreatMap = e.target.value; updateBotActionBar(getCurChar()); } };
okBtn.onclick = function () {
const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
const ch = getCurChar();
if (!ch || !stagedBotDraft) return;
const cc = getCharBot(ch);
cc.hpPct = stagedBotDraft.hpPct;
cc.spPct = stagedBotDraft.spPct;
cc.autoBuyPot = stagedBotDraft.autoBuyPot;
cc.autoBuyArrow = stagedBotDraft.autoBuyArrow;
cc.buyRedType = stagedBotDraft.buyRedType;
cc.buyBlueType = stagedBotDraft.buyBlueType;
cc.buySpdType = stagedBotDraft.buySpdType;
ch.deathRetreatCount = stagedBotDraft.deathRetreatCount;
ch.deathRetreatMap = stagedBotDraft.deathRetreatMap;
try {
if (cc.combatMode === "support" && typeof stopChar === "function") stopChar(idx);
if (cc.combatMode === "focus" && typeof startChar === "function") startChar(idx);
applyCombatModeRules();
} catch (e) {}
stagedBotDraft = makeBotDraft(ch);
updateBotActionBar(ch);
try { if (typeof saveAll === "function") saveAll(); } catch (e) {}
try { if (typeof renderUI === "function") renderUI(); } catch (e) {}
};
noBtn.onclick = function () {
const ch = getCurChar();
if (!ch) return;
stagedBotDraft = makeBotDraft(ch);
renderBotControlsFromDraft();
updateBotActionBar(ch);
};
}
const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
const c = state.chars[idx];
if (!c) return;
const stEl = document.getElementById("ro-sb-status");
if (stEl) {
if (c._deadUntil && c.hp <= 0) {
const leftSec = Math.max(0, Math.ceil((c._deadUntil - Date.now()) / 1000));
stEl.style.color = "#f87171";
stEl.textContent = "💀 【" + c.name + "】待援倒數中（剩 " + leftSec + " 秒）";
} else {
stEl.style.color = "#fbbf24";
const bCnt = c.activeBuffs ? Object.values(c.activeBuffs).filter(function (exp) { return exp > Date.now(); }).length : 0;
const dStrk = c._deathStreak || 0;
stEl.textContent = "【" + c.name + "】Buff:" + bCnt + " | 藥水:" + (state.potions || 0) + (dStrk > 0 ? (" | 連死:" + dStrk) : "");
}
}

if (lastBotPanelIdx !== idx || !stagedBotDraft) {
lastBotPanelIdx = idx;
stagedBotDraft = makeBotDraft(c);
renderBotControlsFromDraft();
updateBotActionBar(c);
}
}
setTimeout(function () {
syncSkillBotPanel();
syncPage2SkillRulesUI(true);
setInterval(runSkillPageBotTick, 1000);
}, 500);
// ==================== 五、華爾基里聖殿轉生系統 ====================
const REBIRTH_JOB_TREE = {
knight:     { t1: "swordman", t2: "knight",     advName: "騎士領主" },
crusader:   { t1: "swordman", t2: "crusader",   advName: "聖殿十字軍" },
wizard:     { t1: "mage",     t2: "wizard",     advName: "超魔導師" },
sage:       { t1: "mage",     t2: "sage",       advName: "智者" },
hunter:     { t1: "archer",   t2: "hunter",     advName: "神射手" },
bard:       { t1: "archer",   t2: "bard",       advName: "搞笑藝人" },
dancer:     { t1: "archer",   t2: "dancer",     advName: "冷豔舞姬" },
assassin:   { t1: "thief",    t2: "assassin",   advName: "十字刺客" },
rogue:      { t1: "thief",    t2: "rogue",      advName: "神行太保" },
priest:     { t1: "acolyte",  t2: "priest",     advName: "神官" },
monk:       { t1: "acolyte",  t2: "monk",       advName: "武術宗師" },
blacksmith: { t1: "merchant", t2: "blacksmith", advName: "神工匠" },
alchemist:  { t1: "merchant", t2: "alchemist",  advName: "創造者" }
};
window.canCharRebirth = function (c) {
if (!c || c.isRebirth) return false;
if (!REBIRTH_JOB_TREE[c.job]) return false;
return (c.baseLv || 1) >= 99 && (c.jobLv || 1) >= 50;
};
window._doCharRebirth = function () {
try {
const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
const c = state.chars[idx];
if (!window.canCharRebirth(c)) return;
const info = REBIRTH_JOB_TREE[c.job];
const ok = confirm(
"🔥 確定要讓【" + c.name + "】進行華爾基里轉生嗎？\n\n" +
"✦ 轉生後福利：\n" +
"1. 獲得永久「轉生體質」（MaxHP / MaxSP +25%）。\n" +
"2. 六大素質重置為 1，並直接獲得【100 點】初始素質點！\n" +
"3. 解鎖【" + info.advName + "】專屬轉生技能池！\n" +
"4. Base Lv 與 Job Lv 歸 1 重新修煉（裝備與倉庫完整保留）。"
);
if (!ok) return;
c.isRebirth = true;
c.rebirthFrom = c.job;
c.job = "novice";
c.baseLv = 1;
c.baseExp = 0;
c.jobLv = 1;
c.jobExp = 0;
c.stats = { STR: 1, AGI: 1, VIT: 1, INT: 1, DEX: 1, LUK: 1 };
if (c.autoStatCfg) c.autoStatCfg.enabled = false;
c.statPts = 100;
c.skills = {};
c.skillPts = 0;
c.equippedArrowId = "";

// 自動檢查並安全卸下轉生後初心者／Lv.1 無法穿戴的裝備（含 _unequipped 防誤賣保護）
const strippedNames = [];
if (c.equip && typeof window.checkCharCanEquip === "function") {
  Object.keys(c.equip).forEach(function (sl) {
    const eqIt = c.equip[sl];
    if (!eqIt) return;
    const chk = window.checkCharCanEquip(c, eqIt.dbId);
    if (!chk.ok) {
      const dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === eqIt.dbId; }) : null;
      strippedNames.push((eqIt.refine > 0 ? "+" + eqIt.refine + " " : "") + (dbObj ? dbObj.name : eqIt.dbId));
      if (Array.isArray(state.invEq)) {
        const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
        state.invEq.push({
          uid: newUid,
          dbId: eqIt.dbId,
          refine: eqIt.refine || 0,
          cards: Array.isArray(eqIt.cards) ? eqIt.cards.slice() : [],
          _unequipped: true
        });
      }
      delete c.equip[sl];
    }
  });
}

const st = typeof getStats === "function" ? getStats(c) : c;
c.hp = st.maxHp || 100;
c.sp = st.maxSp || 50;
const win = document.getElementById("ro-classic-mid-win");
if (win) win.dataset.lastSig = "";
if (typeof addLog === "function") {
  const stripNote = strippedNames.length > 0 ? ("；已自動卸下不符初心者限制的裝備：【" + strippedNames.join("、") + "】放回共用倉庫") : "";
  addLog(idx, "🔥 奇蹟降臨！【" + c.name + "】在華爾基里神殿完成轉生（獲得 +100 素質點與 25% HP/SP 加成）" + stripNote + "！", "log-sys");
}

if (typeof saveAll === "function") saveAll(true);
if (typeof renderUI === "function") renderUI();
if (typeof window.renderSkillPreview === "function") window.renderSkillPreview();

} catch (e) {}
};
function syncRebirthUI() {
try {
if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
const c = state.chars[idx];
if (!c) return;
const win = document.getElementById("ro-classic-mid-win");
if (win && c.isRebirth) {
const jSmall = win.querySelector("small");
const tree = REBIRTH_JOB_TREE[c.job] || REBIRTH_JOB_TREE[c.rebirthFrom];
if (jSmall && !jSmall.textContent.startsWith("★")) {
if (c.job === "novice") {
jSmall.textContent = "★進階初心者 (" + (tree ? tree.advName : "") + "路線)";
} else if (REBIRTH_JOB_TREE[c.job]) {
jSmall.textContent = "★" + REBIRTH_JOB_TREE[c.job].advName;
} else {
jSmall.textContent = "★" + jSmall.textContent;
}
jSmall.style.color = "#fbbf24";
}
}
const jobBox = document.getElementById("ro-moved-job-box");
if (!jobBox) return;
let rebPanel = document.getElementById("ro-rebirth-action-panel");
if (!rebPanel) {
rebPanel = mk("div", "margin-top:6px;padding:8px;background:linear-gradient(135deg,#2e1065,#4c1d95);border:1px solid #a855f7;border-radius:6px;text-align:center;");
rebPanel.id = "ro-rebirth-action-panel";
jobBox.appendChild(rebPanel);
}
const remSkPts = c.skillPts || 0;
const canReb = window.canCharRebirth(c);
if (canReb) {
const info = REBIRTH_JOB_TREE[c.job];
if (rebPanel.style.display !== "block") rebPanel.style.display = "block";
const rebSig = activeIdx + "|" + c.job + "|" + remSkPts;
if (rebPanel.dataset.rebSig !== rebSig) {
rebPanel.dataset.rebSig = rebSig;
if (remSkPts > 0) {
rebPanel.innerHTML =
'<div style="color:#fca5a5;font-size:12px;font-weight:bold;">⚠️ 尚有 ' + remSkPts + ' 點技能點數未分配，請先至「⚡ 技能頁」點完再進行轉生！</div>';
} else {
rebPanel.innerHTML =
'<div style="color:#f3e8ff;font-size:12px;margin-bottom:6px;">✨ 已達 Base Lv.99 / Job Lv.50 轉生巔峰！</div>' +
'<button onclick="window._doCharRebirth()" style="width:100%;padding:6px;background:#9333ea;border:1px solid #d8b4fe;color:#fff;font-weight:bold;border-radius:4px;cursor:pointer;">' +
'🔥 華爾基里轉生 → 進階【' + info.advName + '】路線 (+100素質點)</button>';
}
}
if (jobBox.style.display === "none") jobBox.style.display = "";
} else {
if (rebPanel.style.display !== "none") rebPanel.style.display = "none";
rebPanel.dataset.rebSig = "";
}
const allBtns = Array.from(jobBox.querySelectorAll("button")).filter(function (b) {
  const oc = b.getAttribute("onclick") || "";
  return !oc.includes("_doCharRebirth");
});

const isT2Job = !!REBIRTH_JOB_TREE[c.job];
const nearT2Cap = ((c.baseLv || 1) >= 99 && (c.jobLv || 1) >= 50);
let rebLockWarnEl = document.getElementById("ro-t3-rebirth-lock-warn");
if (isT2Job && !c.isRebirth) {
  allBtns.forEach(function (b) { b.style.display = "none"; });
  if (rebLockWarnEl) rebLockWarnEl.style.display = "none";
  if (!canReb && jobBox.style.display !== "none") jobBox.style.display = "none";
} else if (isT2Job && c.isRebirth && !nearT2Cap) {
  allBtns.forEach(function (b) { b.style.display = "none"; });
  if (rebLockWarnEl) rebLockWarnEl.style.display = "none";
  if (jobBox.style.display !== "none") jobBox.style.display = "none";
} else {
  if (rebLockWarnEl) rebLockWarnEl.style.display = "none";
  if (isT2Job && c.isRebirth && nearT2Cap && jobBox.style.display === "none") {
    jobBox.style.display = "";
  }
}

let ptsWarnEl = document.getElementById("ro-job-skpts-warn");
const visibleBtns = allBtns.filter(function (b) { return b.style.display !== "none"; });
if (remSkPts > 0 && visibleBtns.length > 0) {
  if (!ptsWarnEl) {
    ptsWarnEl = mk("div", "margin-top:6px;padding:6px 8px;background:#450a0a;border:1px solid #ef4444;border-radius:5px;color:#fca5a5;font-size:11px;font-weight:bold;text-align:center;");
    ptsWarnEl.id = "ro-job-skpts-warn";
    jobBox.appendChild(ptsWarnEl);
  }
  ptsWarnEl.textContent = "⚠️ 尚有 " + remSkPts + " 點剩餘技能點數，依 RO 規則須先點完才可轉職！";
  ptsWarnEl.style.display = "block";
  visibleBtns.forEach(function (b) { b.disabled = true; b.style.opacity = "0.45"; });
} else {
  if (ptsWarnEl) ptsWarnEl.style.display = "none";
  visibleBtns.forEach(function (b) { b.disabled = false; b.style.opacity = "1"; });
}

if (c.isRebirth && c.rebirthFrom && REBIRTH_JOB_TREE[c.rebirthFrom]) {
  const tree = REBIRTH_JOB_TREE[c.rebirthFrom];
  if (c.job === "novice" && typeof JOBS !== "undefined" && JOBS[tree.t1]) {
    const targetT1Name = JOBS[tree.t1].name;
    allBtns.forEach(function (b) {
      if (!b.textContent.includes(targetT1Name)) b.style.display = "none";
    });
  } else if (c.job === tree.t1 && typeof JOBS !== "undefined" && JOBS[tree.t2]) {
    const targetT2Name = JOBS[tree.t2].name;
    allBtns.forEach(function (b) {
      if (!b.textContent.includes(targetT2Name)) b.style.display = "none";
    });
  }
}
} catch (e) {}
}
if (typeof renderUI === "function" && !renderUI._outerRebirthHooked) {
  const outerOrigRenderUI = renderUI;
  renderUI = function () {
    const res = outerOrigRenderUI.apply(this, arguments);
    syncRebirthUI();
    return res;
  };
  renderUI._outerRebirthHooked = true;
}
if (typeof doJob === "function" && !doJob._rebirthGuardWrapped) {
  const origDoJobGuard = doJob;
  doJob = function (nj) {
    try {
      const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
      const c = state.chars[idx];
      if (c && REBIRTH_JOB_TREE[c.job] && !c.isRebirth) {
        alert("⚠️ 依正版 RO 規則：二轉須先完成「華爾基里轉生」，才可進行三轉！");
        syncRebirthUI();
        return;
      }
      if (c && c.isRebirth && c.rebirthFrom && REBIRTH_JOB_TREE[c.rebirthFrom]) {
        const tree = REBIRTH_JOB_TREE[c.rebirthFrom];
        const allowed = c.job === "novice" ? tree.t1 : (c.job === tree.t1 ? tree.t2 : null);
        if (allowed && nj !== allowed) {
          const rightName = (typeof JOBS !== "undefined" && JOBS[allowed]) ? JOBS[allowed].name : allowed;
          alert("⚠️ 轉生路線鎖定：此角色必須轉職為【" + rightName + "】！");
          syncRebirthUI();
          return;
        }
      }
    } catch (e) {}
    return origDoJobGuard.apply(this, arguments);
  };
  doJob._rebirthGuardWrapped = true;
}
setInterval(function () {
  const pChar = document.getElementById("ro-page-char");
  if (pChar && pChar.style.display === "none") return;
  syncRebirthUI();
}, 1000);

// ==================== 六、道具商人、單件賣出與自動清白裝 ====================
const SHOP_CATALOG = [
  // 1. 消耗品 (consume)
  { cat: "consume", type: "pot10", name: "紅色藥水 (10瓶)", price: 500, desc: "消耗品｜自動補血每瓶恢復約 45~65 HP（掛機基礎使用）" },
  { cat: "consume", type: "pot10", name: "橙色藥水 (10瓶)", price: 1500, desc: "消耗品｜中階補血藥水，每瓶恢復約 105~145 HP" },
  { cat: "consume", type: "pot10", name: "黃色藥水 (10瓶)", price: 4000, reqTier: 2, desc: "【需二轉】消耗品｜高階補血藥水，每瓶恢復約 175~235 HP" },
  { cat: "consume", type: "pot10", name: "白色藥水 (10瓶)", price: 9000, reqTier: 2, desc: "【需二轉】消耗品｜頂級補血藥水，每瓶恢復約 325~405 HP" },
  { cat: "consume", type: "slim10", name: "白色纖細藥水 (10瓶)", price: 4500, reqTier: 2, desc: "【需二轉】特調消耗品｜直接補充倉庫白色纖細藥水 ×10（每瓶恢復 25% MaxHP + 350 HP）" },
  { cat: "consume", type: "blue10", name: "藍色魔力藥水 (10瓶)", price: 6000, reqTier: 2, desc: "【需二轉】特調消耗品｜直接補充倉庫藍色魔力藥水 ×10（每瓶恢復 35% MaxSP + 120 SP）" },
  { cat: "consume", type: "awake", name: "覺醒/菠色克藥水組 (10瓶)", price: 3500, reqTier: 2, desc: "【需二轉】消耗品｜軍用高濃度活力藥水包（補充紅水 ×10 與藍水 ×5）" },
  { cat: "consume", type: "pot10", name: "冒險者綜合回復箱 (10瓶)", price: 900, desc: "消耗品｜新手冒險者緊急補給箱（直接補充回復藥水 ×10）" },

   // 2. 武器 (weapon) — 一轉入門 ➔ 二轉中階 ➔ 轉生進階全武器（嚴格對齊 STRICT_EQ_SPECS）
  { cat: "weapon", eqName: "短劍", name: "短劍 [4]", price: 2000, desc: "入門單手短劍｜ATK +17 ｜ 4 洞（初心者/劍/法/弓/盜/商）" },
  { cat: "weapon", eqName: "長柄短劍", name: "長柄短劍 [3]", price: 8500, desc: "入門單手短劍｜ATK +39 ｜ 3 洞（初心者/劍/法/弓/盜/商）" },
  { cat: "weapon", eqName: "長劍", name: "長劍 [3]", price: 9500, desc: "入門單手劍｜ATK +49 ｜ 3 洞（劍士/盜賊/商人系）" },
  { cat: "weapon", eqName: "長矛", name: "長矛 [3]", price: 10500, desc: "入門長矛｜ATK +44 ｜ 3 洞（劍士/騎士/十字軍系）" },
  { cat: "weapon", eqName: "手杖", name: "手杖 [3]", price: 9000, desc: "入門單手法杖｜ATK +15, MATK +30 ｜ 3 洞（初心者/魔法師/服事系）" },
  { cat: "weapon", eqName: "長杖", name: "長杖 [2]", price: 14000, desc: "入門單手法杖｜ATK +40, MATK +70 ｜ 2 洞（魔法師/服事系）" },
  { cat: "weapon", eqName: "弓", name: "弓 [4]", price: 7500, desc: "入門雙手弓｜ATK +15, HIT +8 ｜ 4 洞（弓箭手/盜賊系）" },
  { cat: "weapon", eqName: "短弓", name: "短弓 [2]", price: 9500, desc: "入門雙手弓｜ATK +30, HIT +8 ｜ 2 洞（弓箭手/盜賊系）" },
  { cat: "weapon", eqName: "十字弓", name: "十字弓 [3]", price: 12000, desc: "入門雙手弓｜ATK +65, HIT +12 ｜ 3 洞（弓箭手/盜賊系）" },
  { cat: "weapon", eqName: "鐵錘", name: "鐵錘 [3]", price: 9500, desc: "入門單手鈍器｜ATK +59 ｜ 3 洞（初心者/劍士/服事/商人系）" },
  { cat: "weapon", eqName: "戰斧", name: "戰斧 [3]", price: 11000, desc: "入門單手斧｜ATK +75 ｜ 3 洞（初心者/劍士/商人系）" },
  {  cat: "weapon", eqName: "雙手巨劍", name: "雙手巨劍 [2]", price: 25000, desc: "【Lv.33】中階雙手劍｜ATK +160 ｜ 2 洞（劍士/騎士/十字軍系）" },
  {  cat: "weapon", eqName: "三叉戟", name: "三叉戟 [3]", price: 32000, desc: "【Lv.33】中階雙手長矛｜ATK +150, HIT +10 ｜ 3 洞（劍士/騎士/十字軍系）" },
  {  cat: "weapon", eqName: "大馬士革短劍", name: "大馬士革短劍 [2]", price: 28000, desc: "【Lv.24】中階單手短劍｜ATK +118 ｜ 2 洞（初心者/劍/法/弓/盜/商）" },
  {  cat: "weapon", eqName: "雙手斧", name: "雙手斧 [2]", price: 38000, desc: "【Lv.44】中階雙手巨斧｜ATK +185 ｜ 2 洞（劍士/商人系）" },
  { cat: "weapon", eqName: "彎刀", name: "彎刀 [2]", price: 18000, reqTier: 2, desc: "【需二轉】中階單手劍｜ATK +85 ｜ 2 洞（劍士/盜賊/商人系）" },
  { cat: "weapon", eqName: "魯特琴", name: "魯特琴 [2]", price: 30000, reqTier: 2, desc: "【需二轉】中階樂器｜ATK +105, MATK +80 ｜ 2 洞（詩人/藝人/宮廷/吟遊）" },
  { cat: "weapon", eqName: "虎爪拳套", name: "虎爪拳套 [2]", price: 34000, reqTier: 2, desc: "【需二轉】中階拳套｜ATK +115, CRIT +10 ｜ 2 洞（武道家/宗師/修羅/聖裁者）" },
  { cat: "weapon", eqName: "連擊拳套", name: "連擊拳套 [3]", price: 46000, reqTier: 2, desc: "【需二轉】中階攻速拳套｜ATK +30, HIT +15, ASPD +5% ｜ 3 洞（武道家/宗師/修羅/聖裁者）" },
  { cat: "weapon", eqName: "騎士長矛", name: "騎士長矛 [1]", price: 42000, reqTier: 2, desc: "【需二轉】中階單手長矛｜ATK +165, DEF +5 ｜ 1 洞（騎士/十字軍系）" },
  { cat: "weapon", eqName: "破甲短錐", name: "破甲短錐 [1]", price: 62000, reqTier: 2, desc: "【需二轉】無視防禦短劍｜ATK +80, CRIT +15 ｜ 1 洞（劍士/盜賊/商人系）" },
  { cat: "weapon", eqName: "拳刃", name: "拳刃 [2]", price: 26000, reqTier: 2, desc: "【需二轉】中階雙手拳刃｜ATK +148, CRIT +12 ｜ 2 洞（刺客/十字刺客/斬首/影武）" },
  { cat: "weapon", eqName: "血淚拳刃", name: "血淚拳刃 [2]", price: 48000, reqTier: 2, desc: "【需二轉】出血雙手拳刃｜ATK +120, CRIT +12 ｜ 2 洞（刺客/十字刺客/斬首/影武）" },
  { cat: "weapon", eqName: "刺殺拳刃", name: "刺殺拳刃 [1]", price: 68000, reqTier: 2, desc: "【需二轉】人形特攻拳刃｜ATK +140, CRIT +18 ｜ 1 洞（刺客/十字刺客/斬首/影武）" },
  { cat: "weapon", eqName: "獵人之弓", name: "獵人之弓 [1]", price: 36000, reqTier: 2, desc: "【需二轉】中階雙手弓｜ATK +125, CRIT +12 ｜ 1 洞（獵人/神射手/遊俠/風鷹師）" },
  { cat: "weapon", eqName: "紅蓮劍", name: "紅蓮劍 [2]", price: 54000, reqTier: 2, desc: "【需二轉】火屬性單手魔劍｜ATK +150, MATK +100 ｜ 2 洞（劍士/盜賊/商人系）" },
  { cat: "weapon", eqName: "緋紅戰劍", name: "緋紅戰劍 [2]", price: 64000, reqTier: 2, desc: "【需二轉】高攻單手戰劍｜ATK +165, MATK +40 ｜ 2 洞（劍士/盜賊/商人系）" },
   {  cat: "weapon", eqName: "聖言之書", name: "聖言之書 [2]", price: 44000, reqTier: 2, desc: "【需二轉】中階魔導書｜ATK +90, MATK +145 ｜ 2 洞（賢者/祭司/拳聖進階系）" },
   {  cat: "weapon", eqName: "賢者日記", name: "賢者日記 [2]", price: 56000, reqTier: 2, desc: "【需二轉】攻速念咒魔書｜ATK +100, MATK +120, ASPD +5% ｜ 2 洞（賢者/妖術/拳聖/拳皇/天帝）" },
  { cat: "weapon", eqName: "毀滅之斧", name: "毀滅之斧 [2]", price: 48000, reqTier: 2, desc: "【需二轉】重型雙手斧｜ATK +195, HIT +10 ｜ 2 洞（鐵匠/鍊金/機匠/基因系）" },
  { cat: "weapon", eqName: "緋紅戰斧", name: "緋紅戰斧 [2]", price: 62000, reqTier: 2, desc: "【需二轉】高暴單手戰斧｜ATK +190, CRIT +12 ｜ 2 洞（劍士/商人二轉以上）" },
  { cat: "weapon", eqName: "亞爾特劍", name: "亞爾特劍 [2]", price: 68000, reqTier: 2, desc: "【需二轉】中階雙手劍｜ATK +170, CRIT +10 ｜ 2 洞（騎士/十字軍系）" },
  { cat: "weapon", eqName: "剛尼爾長矛", name: "剛尼爾長矛 [2]", price: 75000, reqTier: 2, desc: "【需二轉】風屬性雙手長矛｜ATK +120, HIT +30 ｜ 2 洞（騎士/十字軍系）" },
   { cat: "weapon", eqName: "大駒短劍", name: "大駒短劍 [2]", price: 82000, reqRebirth: true, desc: "【需轉生·Lv.70】魔法技能+12%｜ATK +150, MATK +80 ｜ 2 洞（轉生全職業·初心者除外）" },
  { cat: "weapon", eqName: "紫電雙手劍", name: "紫電雙手劍 [2]", price: 88000, reqRebirth: true, desc: "【需轉生·Lv.80】風屬性·水屬傷+15%｜ATK +220, CRIT +15 ｜ 2 洞（轉生劍士系）" },
  { cat: "weapon", eqName: "長角之矛", name: "長角之矛 [2]", price: 78000, reqRebirth: true, desc: "【需轉生·Lv.65】聖屬性·惡魔/不死+15%｜ATK +150, HIT +15 ｜ 2 洞（轉生劍士系）" },
  { cat: "weapon", eqName: "恰克蘭拳刃", name: "恰克蘭拳刃 [2]", price: 86000, reqRebirth: true, desc: "【需轉生·Lv.50】暴擊傷害+20%｜ATK +130, CRIT +25 ｜ 2 洞（十字刺客/斬首者/影武）" },
  { cat: "weapon", eqName: "精靈弓", name: "精靈弓 [1]", price: 72000, reqRebirth: true, desc: "【需轉生·Lv.50】遠距離物傷+15%｜ATK +160, HIT +20 ｜ 1 洞（神射手/遊俠/風鷹師）" },
  { cat: "weapon", eqName: "電子吉他", name: "電子吉他 [1]", price: 76000, reqRebirth: true, desc: "【需轉生·Lv.70】遠距/音波傷+12%｜ATK +110, MATK +95, ASPD +6% ｜ 1 洞（搞笑藝人/宮廷/吟遊）" },
  { cat: "weapon", eqName: "女王的鞭子", name: "女王的鞭子 [2]", price: 68000, reqRebirth: true, desc: "【需轉生·Lv.65】遠距/舞蹈傷+8%｜ATK +150, MATK +85 ｜ 2 洞（冷豔舞姬/浪跡/絢麗舞者）" },
  { cat: "weapon", eqName: "薔薇軟鞭", name: "薔薇軟鞭 [1]", price: 76000, reqRebirth: true, desc: "【需轉生·Lv.65】遠距/舞蹈傷+12%｜ATK +130, MATK +105, CRIT +12 ｜ 1 洞（冷豔舞姬/浪跡/絢麗舞者）" },
  { cat: "weapon", eqName: "巫師之杖", name: "巫師之杖 [2]", price: 72000, reqRebirth: true, desc: "【需轉生·Lv.90】進階單手法杖｜ATK +120, MATK +200 ｜ 2 洞（超魔導師/咒術/大魔導士）" },
  { cat: "weapon", eqName: "大巫師之杖", name: "大巫師之杖 [1]", price: 84000, reqRebirth: true, desc: "【需轉生·Lv.70】全魔法傷害+18%｜ATK +110, MATK +215 ｜ 1 洞（超魔導師/咒術/大魔導士）" },
  { cat: "weapon", eqName: "毀滅之杖", name: "毀滅之杖 [2]", price: 92000, reqRebirth: true, desc: "【需轉生·Lv.80】魔法技能+15%｜ATK +60, MATK +210 ｜ 2 洞（超魔導師/咒術/大魔導士）" },
  { cat: "weapon", eqName: "元素魔杖", name: "元素魔杖 [2]", price: 78000, reqRebirth: true, desc: "【需轉生·Lv.70】四元素魔傷+12%｜ATK +60, MATK +180 ｜ 2 洞（智者/妖術師/元素支配者）" },
  { cat: "weapon", eqName: "大主教聖杖", name: "大主教聖杖 [2]", price: 76000, reqRebirth: true, desc: "【需轉生·Lv.80】治癒/聖光治療+20%｜ATK +80, MATK +185, HP +500 ｜ 2 洞（神官/大主教/樞機主教）" },
  { cat: "weapon", eqName: "狂暴颶風斧", name: "狂暴颶風斧 [1]", price: 85000, reqRebirth: true, desc: "【需轉生·Lv.80】物理技能+15%｜ATK +332, ASPD +8% ｜ 1 洞（轉生劍士/轉生商人系）" },

  // 3. 盾牌 (shield)
  { cat: "shield", eqName: "木盾", name: "木盾 [1]", price: 2500, desc: "入門防禦盾牌｜DEF +10 ｜ 1 洞（全職業通用·含初心者）" },
  { cat: "shield", eqName: "圓盾", name: "圓盾 [1]", price: 6000, desc: "入門防禦盾牌｜DEF +20, HP +120 ｜ 1 洞（除初心者外全職業）" },
  { cat: "shield", eqName: "鐵盾", name: "鐵盾 [1]", price: 14000, desc: "入門重型盾牌｜DEF +30, HP +200 ｜ 1 洞（劍士/商人系）" },
  {  cat: "shield", eqName: "鋼盾", name: "鋼盾 [1]", price: 28000, desc: "中階防禦盾牌｜DEF +40, MDEF +5 ｜ 1 洞（Lv.22 劍士/盜賊/商人系）" },
  { cat: "shield", eqName: "薔薇鋼盾", name: "薔薇鋼盾 [1]", price: 56000, reqRebirth: true, desc: "【需轉生·Lv.65】BOSS減傷+10%｜DEF +55, HP +600 ｜ 1 洞（轉生全職業·初心者除外）" },
  { cat: "shield", eqName: "巴基力亞鋼盾", name: "巴基力亞鋼盾 [1]", price: 65000, reqTier: 2, desc: "【需二轉·Lv.65】重型神聖鋼盾｜DEF +80 ｜ 1 洞（除初心者外全職業）" },
  { cat: "shield", eqName: "白銀神盾", name: "白銀神盾 [1]", price: 78000, reqRebirth: true, desc: "【需轉生·Lv.80】全屬性減傷+10%｜DEF +60, HP +1200 ｜ 1 洞（轉生劍士/服事/商人系）" },

  // 4. 頭飾 (head)
  { cat: "head", eqName: "無邊帽", name: "無邊帽 [1]", price: 8000, desc: "入門頭上防具｜DEF +4, MDEF +2 ｜ 1 洞（全職業通用·含初心者）" },
  {  cat: "head", eqName: "海盜頭巾", name: "海盜頭巾 [1]", price: 9500, desc: "入門頭上防具｜STR +1, DEF +4, ATK +8 ｜ 1 洞 (除初心者外全職業)" },
  {  cat: "head", eqName: "安全帽", name: "安全帽 [1]", price: 11000, desc: "入門高防頭上｜DEF +10, HP +150 ｜ 1 洞 (除初心者外全職業)" },
  { cat: "head", eqName: "聖誕帽", name: "聖誕帽 [1]", price: 12000, desc: "入門暴擊頭上｜LUK +1, MDEF +5, DEF +8, CRIT +6 ｜ 1 洞 (全職業通用·含初心者)" },
  {  cat: "head", eqName: "防風鏡", name: "防風鏡 [1]", price: 15000, desc: "入門頭中防具｜DEF +2, HIT +8 ｜ 1 洞（弓箭手/盜賊/商人系）" },
  { cat: "head", eqName: "蘋果頭飾", name: "蘋果頭飾 [1]", price: 22000, desc: "入門神級頭上｜DEX +3, DEF +3, HIT +5 ｜ 1 洞 (全職業通用·含初心者)" },
  { cat: "head", eqName: "鐵釘口罩", name: "鐵釘口罩", price: 26000, reqTier: 2, desc: "【需二轉·Lv.50】中階頭下防具｜DEF +1, ATK +8（除初心者外全職業）" },
  { cat: "head", eqName: "幸運草咬花", name: "幸運草咬花", price: 32000, reqTier: 2, desc: "【需二轉·Lv.50】中階暴擊頭下｜ATK +10, CRIT +8（除初心者外全職業）" },
  { cat: "head", eqName: "忍者卷軸", name: "忍者卷軸", price: 36000, reqTier: 2, desc: "【需二轉·Lv.60】中階魔攻頭下｜MATK +15, HIT +10（法師/服事/盜賊系）" },
  {  cat: "head", eqName: "望遠鏡", name: "望遠鏡", price: 38000, desc: "進階頭中防具｜DEF +2, ATK +10, HIT +15（弓箭手/盜賊/商人系）" },
  {  cat: "head", eqName: "太陽神頭盔", name: "太陽神頭盔 [1]", price: 68000, reqTier: 2, desc: "【需二轉·Lv.70】進階雙攻頭上｜STR +3, INT +2, DEF +15, ATK +25, MATK +25 ｜ 1 洞 (劍士/商人系)" },
  {  cat: "head", eqName: "天使羽翼耳飾", name: "天使羽翼耳飾 [1]", price: 64000, reqTier: 2, desc: "【需二轉·Lv.70】進階雙攻頭中｜STR +1, ATK +12, MATK +12, FLEE +10 ｜ 1 洞 (除初心者外全職業)" },
  {  cat: "head", eqName: "惡魔小翅膀", name: "惡魔小翅膀 [1]", price: 66000, reqTier: 2, desc: "【需二轉·Lv.70】進階物攻頭中｜STR +1, ATK +18, CRIT +5 ｜ 1 洞 (除初心者外全職業)" },

  // 5. 鎧甲 (armor)
  { cat: "armor", eqName: "棉襯衣", name: "棉襯衣 [1]", price: 3000, desc: "入門身體鎧甲｜DEF +10, HP +80 ｜ 1 洞（全職業通用·含初心者）" },
  { cat: "armor", eqName: "絲質外袍", name: "絲質外袍 [1]", price: 8500, desc: "入門魔防外袍｜DEF +20, MATK +18, HP +180 ｜ 1 洞（除初心者外全職業）" },
  { cat: "armor", eqName: "聖職之衣", name: "聖職之衣 [1]", price: 11000, desc: "入門服事鎧甲｜DEF +40, MATK +15, HP +280 ｜ 1 洞（服事/祭司/武道家系）" },
  {  cat: "armor", eqName: "鎖子甲", name: "鎖子甲 [1]", price: 15000, desc: "中階身體鎧甲｜DEF +55, HP +220 ｜ 1 洞（劍士/盜賊/商人系）" },
  {  cat: "armor", eqName: "秘銀鎖子甲", name: "秘銀鎖子甲 [1]", price: 36000, desc: "【Lv.40】中階重型鎧甲｜DEF +62, MDEF +8 ｜ 1 洞（劍士/盜賊/商人系）" },
  { cat: "armor", eqName: "奔跑鎧甲", name: "奔跑鎧甲 [1]", price: 58000, reqRebirth: true, desc: "【需轉生·Lv.70】進階身體鎧甲｜DEF +68, ATK +10, MATK +10 ｜ 1 洞（轉生全職業·初心者除外）" },
  { cat: "armor", eqName: "巴基力鎧甲", name: "巴基力鎧甲 [1]", price: 78000, reqRebirth: true, desc: "【需轉生】全屬性減傷+8%·套裝雙攻+80｜DEF +55, ATK +25, HP +1500 ｜ 1 洞（轉生全職業·初心者除外）" },
  { cat: "armor", eqName: "魔王的外袍", name: "魔王的外袍 [1]", price: 82000, reqRebirth: true, desc: "【需轉生·Lv.80】魔傷+8%·套裝全傷+20%｜DEF +57, MATK +25, HP +1200 ｜ 1 洞（轉生全職業·初心者除外）" },

  // 6. 披肩 (garment)
  { cat: "garment", eqName: "披肩", name: "披肩 [1]", price: 9000, desc: "入門披肩防具｜DEF +7, FLEE(迴避) +6 ｜ 1 洞（全職業通用·含初心者）" },
  {  cat: "garment", eqName: "斗篷", name: "斗篷 [1]", price: 22000, desc: "中階披肩防具｜DEF +13, FLEE +12 ｜ 1 洞（除初心者外全職業）" },
  { cat: "garment", eqName: "羊毛圍巾", name: "羊毛圍巾 [1]", price: 42000, reqRebirth: true, desc: "【需轉生·Lv.55】進階披肩防具｜DEF +11 ｜ 1 洞（轉生全職業·初心者除外）" },
  { cat: "garment", eqName: "代批之斗篷", name: "代批之斗篷 [1]", price: 68000, reqRebirth: true, desc: "【需轉生】無屬性減傷+10%｜DEF +16, FLEE +20, HP +500 ｜ 1 洞（轉生全職業·初心者除外）" },

  // 7. 鞋子 (shoes)
  { cat: "shoes", eqName: "涼鞋", name: "涼鞋 [1]", price: 4500, desc: "入門輕便鞋子｜DEF +5, HP +50 ｜ 1 洞（全職業通用·含初心者/法師/服事）" },
  { cat: "shoes", eqName: "長靴", name: "長靴 [1]", price: 11000, desc: "入門鞋子防具｜DEF +16, HP +60 ｜ 1 洞（劍士/弓箭手/盜賊/商人系）" },
  {  cat: "shoes", eqName: "戰士長靴", name: "戰士長靴 [1]", price: 25000, desc: "【Lv.40】中階鞋子防具｜DEF +20, HP +250 ｜ 1 洞（劍士/盜賊/商人系）" },
  { cat: "shoes", eqName: "潮汐戰靴", name: "潮汐戰靴 [1]", price: 45000, reqRebirth: true, desc: "【需轉生·Lv.55】進階鞋子防具｜DEF +13 ｜ 1 洞（轉生全職業·初心者除外）" },
  { cat: "shoes", eqName: "變形長靴", name: "變形長靴 [1]", price: 74000, reqRebirth: true, desc: "【需轉生·Lv.85】MaxHP/MaxSP+10%｜DEF +13, HP +800, FLEE +10 ｜ 1 洞（轉生全職業·初心者除外）" },

  // 8. 飾品 (acc)
  {  cat: "acc", eqName: "髮夾", name: "髮夾 [1]", price: 14000, desc: "入門飾品｜MaxSP +10, ATK +5, MATK +5 ｜ 1 洞（全職業通用·含初心者）" },
  {  cat: "acc", eqName: "防禦戒指", name: "防禦戒指 [1]", price: 24000, desc: "【Lv.20】中階生存飾品｜VIT +1, DEF +6, HP +150 ｜ 1 洞（除初心者外全職業）" },
  {  cat: "acc", eqName: "敏銳別針", name: "敏銳別針 [1]", price: 32000, desc: "【Lv.20】中階飾品｜AGI +2, ATK +6, FLEE +8, CRIT +5 ｜ 1 洞（除初心者外全職業）" },
  {  cat: "acc", eqName: "力量戒指", name: "力量戒指 [1]", price: 48000, desc: "【Lv.20】進階飾品｜STR +2, ATK +15, HIT +5 ｜ 1 洞（除初心者外全職業）" },
  { cat: "acc", eqName: "魔王的戒指", name: "魔王的戒指 [1]", price: 76000, reqRebirth: true, desc: "【需轉生·Lv.80】物/魔傷+6%·套裝全傷+20%｜ATK +22, MATK +22, CRIT +5 ｜ 1 洞（轉生全職業·初心者除外）" },
  { cat: "acc", eqName: "專家戒指", name: "專家戒指 [1]", price: 78000, reqRebirth: true, desc: "【需轉生·Lv.85】技能傷害+6%｜ATK +18, MATK +18, HIT +15 ｜ 1 洞（轉生全職業·初心者除外）" },

  // 9. 箭矢 (arrow) — 每筒補充 500 支箭矢（射箭真實消耗支數，可重複購買囤積）
  { cat: "arrow", arrowId: "arrow_normal", packQty: 500, name: "箭矢筒 (500支/無屬性)", price: 500, desc: "基礎無屬性箭矢 +500 支｜ATK +25（攻擊消耗支數，可開啟沒箭自動買）" },
  { cat: "arrow", arrowId: "arrow_iron",   packQty: 500, name: "鐵箭矢筒 (500支/無屬性)", price: 1000, desc: "精製無屬性箭矢 +500 支｜ATK +30（弓系日常高性價比箭矢）" },
  { cat: "arrow", arrowId: "arrow_silver", packQty: 500, name: "銀箭矢筒 (500支/聖屬性)", price: 1500, desc: "聖屬性箭矢 +500 支｜ATK +30（對不死／惡魔／暗屬性魔物傷害 +35%！）" },
  { cat: "arrow", arrowId: "arrow_fire",   packQty: 500, name: "火箭矢筒 (500支/火屬性)", price: 1500, desc: "火屬性箭矢 +500 支｜ATK +30（對地／不死／植物系魔物傷害 +30%！）" },
  { cat: "arrow", arrowId: "arrow_water",  packQty: 500, name: "水晶箭矢筒 (500支/水屬性)", price: 1500, desc: "水屬性箭矢 +500 支｜ATK +30（對火屬性魔物傷害 +30%！）" },
  { cat: "arrow", arrowId: "arrow_wind",   packQty: 500, name: "風靈箭矢筒 (500支/風屬性)", price: 1500, desc: "風屬性箭矢 +500 支｜ATK +30（對水屬性魔物傷害 +30%！）" },
  { cat: "arrow", arrowId: "arrow_earth",  packQty: 500, name: "岩石箭矢筒 (500支/地屬性)", price: 1500, desc: "地屬性箭矢 +500 支｜ATK +30（對風屬性魔物傷害 +30%！）" },
  { cat: "arrow", arrowId: "arrow_steel",  packQty: 500, name: "鋼鐵箭矢筒 (500支/無屬性)", price: 2500, reqTier: 2, desc: "【需二轉】重型鋼製無屬性箭矢 +500 支｜ATK +40" },
  { cat: "arrow", arrowId: "arrow_immat",  packQty: 500, name: "無形箭矢筒 (500支/念屬性)", price: 4000, reqTier: 2, desc: "【需二轉】念屬性箭矢 +500 支｜ATK +30（對念／幽靈／不死系傷害 +35%！）" },

  // 10. 礦石 (ore)
  { cat: "ore", type: "ori1", name: "神之金屬", price: 75000, reqTier: 2, desc: "【需二轉】精煉材料（每日限購100顆）｜用於精煉強化「武器」等級" },
  { cat: "ore", type: "elu1", name: "鋁", price: 60000, reqTier: 2, desc: "【需二轉】精煉材料（每日限購100顆）｜用於精煉強化「防具」等級" },
  { cat: "ore", type: "ori10", name: "神之金屬禮包 (10顆)", price: 675000, reqRebirth: true, desc: "【需轉生】精煉材料批量包（計入每日100顆限購）｜一次獲得 10 顆神之金屬（9折）" },
  { cat: "ore", type: "elu10", name: "鋁礦石禮包 (10顆)", price: 540000, reqRebirth: true, desc: "【需轉生】精煉材料批量包（計入每日100顆限購）｜一次獲得 10 顆鋁（9折）" }
];


const SHOP_PRICES = SHOP_CATALOG.map(function (x) { return x.price; });
const SHOP_NAMES = SHOP_CATALOG.map(function (x) { return x.name; });


function getDailyShopOreState() {
  if (typeof state === "undefined") return { date: "", ori: 0, elu: 0 };
  const d = new Date();
  const todayStr = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  if (!state.shopOreDaily || state.shopOreDaily.date !== todayStr) {
    state.shopOreDaily = { date: todayStr, ori: 0, elu: 0 };
  }
  return state.shopOreDaily;
}

function hasMerchantDiscount() {
try {
return Array.isArray(state.chars) && state.chars.some(function (c) {
return ["merchant", "blacksmith", "alchemist", "mechanic", "genetic", "meister", "biolo"].includes(c.job);
});
} catch (e) {
return false;
}
}
function calcEquipSellPrice(it) {
const db = (typeof EQ_DB !== "undefined" && it) ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
const power = db ? ((db.atk || 0) + (db.matk || 0) + (db.def || 0) * 2) : 30;
const baseVal = Math.max(250, Math.floor(power * 4.5) + (it.refine || 0) * 600);
const sellMult = (window.RO_ECONOMY && window.RO_ECONOMY.merchantSellRate) || 1.24;
return hasMerchantDiscount() ? Math.floor(baseVal * sellMult) : baseVal;
}

function ensureAllShopEquipsInDB() {
  if (typeof EQ_DB === "undefined" || !Array.isArray(EQ_DB) || !Array.isArray(SHOP_CATALOG)) return;
  SHOP_CATALOG.forEach(function (item) {
    if (!item || !item.eqName) return;
    const eqName = item.eqName;
    const descStr = item.desc || "";
    const mSlot = descStr.match(/(\d+)\s*洞/);
    const shopSlots = mSlot ? parseInt(mSlot[1], 10) : 1;
    const existing = EQ_DB.find(function (e) { return e.name === eqName || e.id === ("shop_" + eqName); });
    if (existing) {
      if (shopSlots > (existing.slots || 0)) existing.slots = shopSlots;
      return;
    }

    const mAtk = descStr.match(/(?:^|[^M])ATK\s*\+\s*(\d+)/i);
    const mMatk = descStr.match(/MATK\s*\+\s*(\d+)/i);
    const mDef = descStr.match(/(?:^|[^M])DEF\s*\+\s*(\d+)/i);
    const mMdef = descStr.match(/MDEF\s*\+\s*(\d+)/i);
    const mHit = descStr.match(/HIT\s*\+\s*(\d+)/i);
    const mFlee = descStr.match(/FLEE(?:\([^)]*\))?\s*\+\s*(\d+)/i);
    const mCrit = descStr.match(/CRIT\s*\+\s*(\d+)/i);
    const mHp = descStr.match(/HP\s*\+\s*(\d+)/i);
    const mSp = descStr.match(/SP\s*\+\s*(\d+)/i);

    let slotType = "weapon";

    if (item.cat === "shield") slotType = "shield";
    else if (item.cat === "armor") slotType = "armor";
    else if (item.cat === "garment") slotType = "garment";
    else if (item.cat === "shoes") slotType = "shoes";
    else if (item.cat === "acc") slotType = "acc";
    else if (item.cat === "head") {
      slotType = descStr.includes("頭中") ? "head_mid" : (descStr.includes("頭下") ? "head_low" : "head_top");
    }
    const is2h = descStr.includes("雙手");
    const roSp = (typeof window.getROEquipSpecByName === "function") ? window.getROEquipSpecByName(eqName) : null;
    EQ_DB.push({
      id: "shop_" + eqName,
      name: eqName,
      slot: slotType,
      hand: is2h ? "2h" : "1h",
      atk: (roSp && typeof roSp.atk === "number") ? roSp.atk : (mAtk ? parseInt(mAtk[1], 10) : 0),
      matk: (roSp && typeof roSp.matk === "number") ? roSp.matk : (mMatk ? parseInt(mMatk[1], 10) : 0),
      def: (roSp && typeof roSp.def === "number") ? roSp.def : (mDef ? parseInt(mDef[1], 10) : 0),
      mdef: mMdef ? parseInt(mMdef[1], 10) : 0,
      hit: mHit ? parseInt(mHit[1], 10) : 0,
      flee: mFlee ? parseInt(mFlee[1], 10) : 0,
      crit: mCrit ? parseInt(mCrit[1], 10) : 0,
      hp: mHp ? parseInt(mHp[1], 10) : 0,
      sp: mSp ? parseInt(mSp[1], 10) : 0,
      desc: descStr,
      slots: mSlot ? parseInt(mSlot[1], 10) : 1
    });

  });
}

function cleanInvalidInvEq() {
  ensureAllShopEquipsInDB();
  if (typeof state === "undefined" || !Array.isArray(state.invEq)) return;
  if (typeof EQ_DB === "undefined" || !Array.isArray(EQ_DB)) return;
  // 統一將所有角色身上與倉庫內超過 +20 的舊版裝備精煉值校準為 +20（保留裝備與卡片）
  let cappedAny = false;
  if (Array.isArray(state.chars)) {
    state.chars.forEach(function (ch) {
      if (!ch || !ch.equip) return;
      Object.keys(ch.equip).forEach(function (sl) {
        if (ch.equip[sl] && (ch.equip[sl].refine || 0) > 20) {
          ch.equip[sl].refine = 20;
          cappedAny = true;
        }
      });
    });
  }
  state.invEq.forEach(function (it) {
    if (it && (it.refine || 0) > 20) {
      it.refine = 20;
      cappedAny = true;
    }
  });
  if (cappedAny && typeof saveAll === "function") saveAll(true);

  const usedUids = new Set();
  const fixedList = [];
  state.invEq.forEach(function (it) {
    if (!it || !it.dbId) return;
    if (!it.uid || typeof it.uid === "string" || usedUids.has(String(it.uid))) {
      window._roEqUidSeq = (window._roEqUidSeq || 0) + 1;
      it.uid = Date.now() * 1000 + (window._roEqUidSeq % 1000);
    }

    usedUids.add(String(it.uid));

    const matchedDb = EQ_DB.find(function (e) { return e.id === it.dbId; });
    if (matchedDb) {
      const canonical = EQ_DB.find(function (e) { return String(e.name || "").trim() === String(matchedDb.name || "").trim(); });
      if (canonical) it.dbId = canonical.id;
      fixedList.push(it);
      return;
    }


    const rawParts = String(it.dbId).split(",");
    rawParts.forEach(function (part) {
      const cleanName = part.trim().replace(/^(ex_|norm_|shop_)/, "");
      if (!cleanName) return;
      let found = EQ_DB.find(function (e) { return e.name === cleanName || e.id === cleanName; });
      if (!found) {
        const roSp = (typeof window.getROEquipSpecByName === "function") ? window.getROEquipSpecByName(cleanName) : null;
        const guessSlot = /盾/.test(cleanName) ? "shield" : (/甲|袍|襯衣|衣/.test(cleanName) ? "armor" : (/披|斗篷|圍巾/.test(cleanName) ? "garment" : (/靴/.test(cleanName) ? "shoes" : (/戒|髮夾|別針|徽章/.test(cleanName) ? "acc" : (/帽|頭|冠|鏡|罩|耳飾|翅膀|卷軸|咬花/.test(cleanName) ? "head_top" : "weapon")))));
        found = {
          id: it.dbId,
          name: cleanName || "未知裝備",
          slot: guessSlot,
          hand: /雙手|巨劍|拳刃|弓|剛尼爾|三叉戟|毀滅之杖|大巫師|龍息|天龍|風鷹|影武|神匠|吉他|軟鞭/.test(cleanName) ? "2h" : "1h",
          atk: (roSp && roSp.atk) || 20,
          matk: (roSp && roSp.matk) || 0,
          def: (roSp && roSp.def) || 0,
          slots: 1
        };
        EQ_DB.push(found);
      }

      fixedList.push({
        uid: it.uid || (Date.now() * 1000 + Math.floor(Math.random() * 999)),
        dbId: found.id,
        refine: it.refine || 0,
        cards: Array.isArray(it.cards) ? it.cards.slice() : [],
        _fromShop: !!it._fromShop,
        _unequipped: !!it._unequipped
      });

    });
  });
  state.invEq = fixedList;
}


window.toggleShopModal = function () {
const modal = document.getElementById("ro-merchant-modal");
if (!modal) return;
if (modal.style.display === "none") {
renderShopModal();
modal.style.display = "block";
} else {
modal.style.display = "none";
}
};
let curShopCat = "all";
const SHOP_CAT_DEFS = [
  { key: "all", label: "全部" },
  { key: "consume", label: "消耗" },
  { key: "weapon", label: "武器" },
  { key: "arrow", label: "🏹箭矢" },
  { key: "shield", label: "盾牌" },
  { key: "head", label: "頭飾" },
  { key: "armor", label: "鎧甲" },
  { key: "garment", label: "披肩" },
  { key: "shoes", label: "鞋" },
  { key: "acc", label: "飾品" },
  { key: "ore", label: "礦石" }
];


function renderShopModal() {
  const modal = document.getElementById("ro-merchant-modal");
  if (!modal) return;
  const disc = hasMerchantDiscount();
  const rate = disc ? 0.8 : 1.0;
  const curZeny = (typeof state !== "undefined" && state.zeny) ? state.zeny : 0;

  modal.innerHTML = "";

  const head = mk("div", "display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #444; padding-bottom:8px; margin-bottom:10px;");
  head.appendChild(mk("h3", "margin:0; color:#f39c12;", "🛒 普隆德拉一般道具商人"));
  const closeBtn = mk("button", "background:#c0392b;", "✖ 關閉");
  closeBtn.onclick = window.toggleShopModal;
  head.appendChild(closeBtn);
  modal.appendChild(head);

  const infoRow = mk("div", "font-size:13px; margin-bottom:10px; color:#ccc; display:flex; justify-content:space-between;");
  const zSpan = mk("span", "", "持有 Zeny: ");
  zSpan.appendChild(mk("b", "color:#f1c40f;", String(curZeny)));
  const dSpan = disc ? mk("b", "color:#2ecc71;", "★ 商人低價買進生效 (-20%)") : mk("span", "", "隊伍含商人可享8折");
  infoRow.append(zSpan, dSpan);
  modal.appendChild(infoRow);

  const dailyOreInfo = getDailyShopOreState();
  const limitRow = mk("div", "font-size:11px; margin-bottom:8px; padding:5px 8px; background:#262626; border:1px solid #444; border-radius:4px; color:#93c5fd; display:flex; justify-content:space-between;");
  limitRow.appendChild(mk("span", "", "💎 今日神金可購：" + Math.max(0, 100 - dailyOreInfo.ori) + " / 100 顆"));
  limitRow.appendChild(mk("span", "", "🔷 今日鋁礦可購：" + Math.max(0, 100 - dailyOreInfo.elu) + " / 100 顆"));
  modal.appendChild(limitRow);

  const sellWrap = mk("div", "margin-bottom:8px;");
  const sellBtn = mk("button", "width:100%; background:#2980b9; border-color:#3498db; padding:6px;", "💰 一鍵賣出倉庫多餘白裝與雜物換取 Zeny");
  sellBtn.onclick = window._sellJunkItems;
  sellWrap.appendChild(sellBtn);
  modal.appendChild(sellWrap);

  const catBar = mk("div", "display:flex; flex-wrap:wrap; gap:4px; margin-bottom:10px; padding:5px; background:#111827; border:1px solid #374151; border-radius:5px;");
  SHOP_CAT_DEFS.forEach(function (cObj) {
    const active = curShopCat === cObj.key;
    const b = mk("button", "padding:3px 7px; font-size:11px; border-radius:4px; font-weight:bold; cursor:pointer; background:" + (active ? "#d97706" : "#1f2937") + "; border:1px solid " + (active ? "#fbbf24" : "#4b5563") + "; color:" + (active ? "#fff" : "#d1d5db") + ";", cObj.label);
    b.onclick = function () {
      curShopCat = cObj.key;
      renderShopModal();
    };
    catBar.appendChild(b);
  });
  modal.appendChild(catBar);

  const charsList = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars : [];
  const hasTier2 = charsList.some(function (c) {
    const t = (c && typeof JOBS !== "undefined" && JOBS[c.job]) ? JOBS[c.job].tier : 0;
    return t >= 2 || !!c.isRebirth;
  });
  const hasRebirth = charsList.some(function (c) { return c && !!c.isRebirth; });

  let shownCnt = 0;

  SHOP_CATALOG.forEach(function (item, idx) {
    if (curShopCat !== "all" && item.cat !== curShopCat) return;
    shownCnt++;
    const finalPrice = Math.floor(item.price * rate);
    const lockRebirth = !!item.reqRebirth && !hasRebirth;
    const lockTier2 = !lockRebirth && (item.reqTier >= 2) && !hasTier2;
    const isLocked = lockRebirth || lockTier2;

    const roSpec = (item.eqName && typeof window.getROEquipSpecByName === "function") ? window.getROEquipSpecByName(item.eqName) : null;
    const reqLvVal = (roSpec && roSpec.reqLv) ? roSpec.reqLv : 1;
    const curActiveChar = charsList[typeof activeIdx !== "undefined" ? activeIdx : 0];
    const curCharLv = curActiveChar ? (curActiveChar.baseLv || 1) : 1;

    const row = mk("div", "display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid #2c2c2c; font-size:13px; opacity:" + (isLocked ? "0.65" : "1") + ";");
    const left = mk("div");
    const titleLine = mk("div", "display:flex; align-items:center; gap:5px; flex-wrap:wrap;");
    titleLine.appendChild(mk("b", "color:" + (item.reqRebirth ? "#e879f9" : (item.reqTier >= 2 ? "#60a5fa" : "#f8fafc")) + ";", item.name));
    if (item.eqName) {
      const lvEnough = curCharLv >= reqLvVal;
      titleLine.appendChild(mk("span", "font-size:10px; padding:1px 5px; border-radius:3px; background:" + (lvEnough ? "#064e3b" : "#7f1d1d") + "; color:" + (lvEnough ? "#6ee7b7" : "#fecaca") + "; border:1px solid " + (lvEnough ? "#10b981" : "#ef4444") + "; font-weight:bold;", "Lv." + reqLvVal));
    }
    if (item.reqRebirth) {
      titleLine.appendChild(mk("span", "font-size:10px; padding:1px 4px; border-radius:3px; background:#581c87; color:#f3e8ff; border:1px solid #a855f7;", "轉生限定"));
    } else if (item.reqTier >= 2) {
      titleLine.appendChild(mk("span", "font-size:10px; padding:1px 4px; border-radius:3px; background:#1e3a8a; color:#dbeafe; border:1px solid #3b82f6;", "二轉限定"));
    }
    left.appendChild(titleLine);
    left.appendChild(mk("div", "font-size:11px; color:#93c5fd; margin-top:2px;", item.desc));
    if (roSpec) {
      left.appendChild(mk("div", "font-size:10px; color:#fbbf24; margin-top:2px;", "📋 穿戴限制：Base Lv." + reqLvVal + (roSpec.reqRebirth ? " ＋ 華爾基里轉生" : (roSpec.reqTier ? (" ＋ " + roSpec.reqTier + "轉") : "")) + " ｜ 適用：" + roSpec.label));
    }


    const btnGroup = mk("div", "display:flex;align-items:center;gap:4px;flex-shrink:0;");
    const buyBtn = mk("button", "background:" + (isLocked ? "#475569" : "#27ae60") + "; min-width:86px; font-size:12px;", lockRebirth ? "🔒 需轉生" : (lockTier2 ? "🔒 需二轉" : (finalPrice + " z")));
    if (isLocked || curZeny < finalPrice) buyBtn.disabled = true;
    buyBtn.onclick = function () { window._buyShopItem(idx, 1); };
    btnGroup.appendChild(buyBtn);

    if (item.cat === "ore" && !isLocked) {
      const isOri = item.type === "ori1" || item.type === "ori10";
      const packSize = (item.type === "ori10" || item.type === "elu10") ? 10 : 1;
      const remQuota = Math.max(0, 100 - (isOri ? dailyOreInfo.ori : dailyOreInfo.elu));
      const maxByQuota = Math.floor(remQuota / packSize);
      const maxByZeny = finalPrice > 0 ? Math.floor(curZeny / finalPrice) : 0;
      const maxTimes = Math.min(maxByQuota, maxByZeny);
      if (maxByQuota <= 0) buyBtn.disabled = true;
      const allBtn = mk("button", "background:" + (maxTimes > 0 ? "#0284c7" : "#334155") + ";border-color:" + (maxTimes > 0 ? "#38bdf8" : "#475569") + ";color:" + (maxTimes > 0 ? "#fff" : "#94a3b8") + ";font-size:11px;font-weight:bold;padding:3px 7px;white-space:nowrap;", "全買(" + (maxTimes * packSize) + ")");
      allBtn.title = "依今日剩餘限購額度與持有 Zeny 一次全部買滿";
      allBtn.disabled = maxTimes <= 0;
      allBtn.onclick = function () { window._buyShopItem(idx, maxTimes); };
      btnGroup.appendChild(allBtn);
    }

    row.append(left, btnGroup);

    modal.appendChild(row);
  });
  if (shownCnt === 0) {
    modal.appendChild(mk("div", "text-align:center; color:#888; padding:18px 0; font-size:12px;", "此分類目前沒有販售商品"));
  }
}

window._buyShopItem = function (idx, times) {
if (typeof state === "undefined" || !state) return;
const item = SHOP_CATALOG[idx];
if (!item) return;
const buyCnt = Math.max(1, Math.floor(Number(times) || 1));
const charsList = Array.isArray(state.chars) ? state.chars : [];
const hasTier2 = charsList.some(function (c) {
  const t = (c && typeof JOBS !== "undefined" && JOBS[c.job]) ? JOBS[c.job].tier : 0;
  return t >= 2 || !!c.isRebirth;
});
const hasRebirth = charsList.some(function (c) { return c && !!c.isRebirth; });
if (item.reqRebirth && !hasRebirth) { alert("🔒 購買限制：隊伍中必須有已完成「華爾基里轉生」的角色才可購買此轉生進階物品！"); return; }
if (item.reqTier >= 2 && !hasTier2) { alert("🔒 購買限制：隊伍中必須有達成「二轉」以上的角色才可購買此中階物品！"); return; }

const dailyOre = getDailyShopOreState();
if (item.type === "ori1" && dailyOre.ori + buyCnt > 100) { alert("今日神之金屬剩餘額度不足（剩餘 " + (100 - dailyOre.ori) + " 顆）！"); return; }
if (item.type === "ori10" && dailyOre.ori + 10 * buyCnt > 100) { alert("今日神之金屬剩餘額度不足（剩餘 " + (100 - dailyOre.ori) + " 顆）！"); return; }
if (item.type === "elu1" && dailyOre.elu + buyCnt > 100) { alert("今日鋁礦石剩餘額度不足（剩餘 " + (100 - dailyOre.elu) + " 顆）！"); return; }
if (item.type === "elu10" && dailyOre.elu + 10 * buyCnt > 100) { alert("今日鋁礦石剩餘額度不足（剩餘 " + (100 - dailyOre.elu) + " 顆）！"); return; }
const rate = hasMerchantDiscount() ? 0.8 : 1.0;
const unitPrice = Math.floor((item.price || 0) * rate);
const finalPrice = unitPrice * buyCnt;
if ((state.zeny || 0) < finalPrice) { alert("Zeny 不足！需要 " + finalPrice.toLocaleString() + " Zeny。"); return; }
state.zeny -= finalPrice;
if (item.type === "pot10") {
  state.potions = (state.potions || 0) + 10 * buyCnt;
} else if (item.type === "slim10") {
  state.slimWhitePot = (state.slimWhitePot || 0) + 10 * buyCnt;
} else if (item.type === "blue10") {
  state.bluePot = (state.bluePot || 0) + 10 * buyCnt;
} else if (item.type === "awake") {
  state.potions = (state.potions || 0) + 10 * buyCnt;
  state.bluePot = (state.bluePot || 0) + 5 * buyCnt;
} else if (item.type === "ori1") {
  state.ori = (state.ori || 0) + buyCnt;
  dailyOre.ori += buyCnt;
} else if (item.type === "elu1") {
  state.elu = (state.elu || 0) + buyCnt;
  dailyOre.elu += buyCnt;
} else if (item.type === "ori10") {
  state.ori = (state.ori || 0) + 10 * buyCnt;
  dailyOre.ori += 10 * buyCnt;
} else if (item.type === "elu10") {
  state.elu = (state.elu || 0) + 10 * buyCnt;
  dailyOre.elu += 10 * buyCnt;
} else if (item.arrowId) {

  if (!state.arrows || typeof state.arrows !== "object") state.arrows = {};
  state.arrows[item.arrowId] = (state.arrows[item.arrowId] || 0) + (item.packQty || 500);
  const curChar = state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0];
  if (curChar) {
    if (!curChar.equippedArrowId) curChar.equippedArrowId = item.arrowId;
    const win = document.getElementById("ro-classic-mid-win");
    if (win) win.dataset.lastSig = "";
  }
} else if (item.eqName) {
  if (!Array.isArray(state.invEq)) state.invEq = [];
  const eqName = item.eqName;
  let dbId = "";
  if (typeof EQ_DB !== "undefined" && Array.isArray(EQ_DB)) {
    if (EQ_DB.some(function (e) { return e.id === "norm_" + eqName; })) {
      dbId = "norm_" + eqName;
    } else {
      const found = EQ_DB.find(function (e) { return e.name === eqName; });
      if (found) {
        dbId = found.id;
      } else {
        const descStr = item.desc || "";
        const mAtk = descStr.match(/ATK\s*\+\s*(\d+)/i);
        const mMatk = descStr.match(/MATK\s*\+\s*(\d+)/i);
        const mDef = descStr.match(/DEF\s*\+\s*(\d+)/i);
        const mSlot = descStr.match(/(\d+)\s*洞/);
        let slotType = "weapon";
        if (item.cat === "shield") slotType = "shield";
        else if (item.cat === "armor") slotType = "armor";
        else if (item.cat === "garment") slotType = "garment";
        else if (item.cat === "shoes") slotType = "shoes";
        else if (item.cat === "acc") slotType = "acc";
        else if (item.cat === "head") {
          slotType = descStr.includes("頭中") ? "head_mid" : (descStr.includes("頭下") ? "head_low" : "head_top");
        }
        const is2h = descStr.includes("雙手");
        dbId = "shop_" + eqName;
        EQ_DB.push({
          id: dbId,
          name: eqName,
          slot: slotType,
          hand: is2h ? "2h" : "1h",
          atk: mAtk ? parseInt(mAtk[1], 10) : 0,
          matk: mMatk ? parseInt(mMatk[1], 10) : 0,
          def: mDef ? parseInt(mDef[1], 10) : 0,
          slots: mSlot ? parseInt(mSlot[1], 10) : 1
        });
      }
    }
  }
  if (dbId) {
    const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
    state.invEq.push({ uid: newUid, dbId: dbId, refine: 0, cards: [], _fromShop: true });
  }
}
cleanInvalidInvEq();
if (typeof addLog === "function") {
  addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🛒 向商人購買了【" + item.name + "】" + (buyCnt > 1 ? ("×" + buyCnt + " ") : "") + "(-" + finalPrice.toLocaleString() + "z)", "log-sys");
}

if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
renderShopModal();
};

window._sellJunkItems = function () {
if (!Array.isArray(state.invEq)) return;
let soldCount = 0;
let totalGain = 0;
for (let i = state.invEq.length - 1; i >= 0; i--) {
const it = state.invEq[i];
if ((it.refine || 0) === 0 && (!it.cards || it.cards.length === 0)) {
totalGain += calcEquipSellPrice(it);
state.invEq.splice(i, 1);
soldCount++;
}
}
if (soldCount > 0) {
state.zeny = (state.zeny || 0) + totalGain;
if (typeof addLog === "function") {
addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💰 賣出了 " + soldCount + " 件未強化白裝，獲得 +" + totalGain + " Zeny！", "log-sys");
}
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
renderShopModal();
} else {
alert("倉庫中沒有可賣出的未強化白裝（已精煉或已插卡的裝備會自動保留）。");
}
};
window._sellSingleEquip = function (uid) {
try {
if (typeof state === "undefined" || !Array.isArray(state.invEq)) return;
const idx = state.invEq.findIndex(function (x) { return String(x.uid) === String(uid); });
if (idx === -1) return;
const it = state.invEq[idx];
const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
const eqName = (it.refine > 0 ? "+" + it.refine + " " : "") + (db ? db.name : it.dbId);
if ((it.refine || 0) > 0 || (it.cards && it.cards.length > 0)) {
if (!confirm("確定要賣出已強化或已插卡的【" + eqName + "】嗎？")) return;
}
const gain = calcEquipSellPrice(it);
state.invEq.splice(idx, 1);
state.zeny = (state.zeny || 0) + gain;
if (typeof addLog === "function") {
addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💰 賣出【" + eqName + "】獲得 +" + gain + " Zeny！", "log-sys");
}
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
} catch (e) {}
};
function injectSingleSellButtons() {
const invBox = document.getElementById("inv-list");
if (!invBox) return;
const btns = Array.from(invBox.querySelectorAll("button[onclick^='refineEq(']"));
btns.forEach(function (refBtn) {
const parent = refBtn.parentElement;
if (!parent || parent.querySelector(".ro-sell-one-btn")) return;
const m = (refBtn.getAttribute("onclick") || "").match(/refineEq\(['"]?([^'")]+)['"]?\)/);
if (!m) return;
const uid = m[1];
const itObj = (typeof state !== "undefined" && Array.isArray(state.invEq)) ? state.invEq.find(function (x) { return String(x.uid) === String(uid); }) : null;

if (itObj && Array.isArray(itObj.cards) && itObj.cards.length > 0 && !parent.querySelector(".ro-uncard-btn")) {
const uBtn = document.createElement("button");
uBtn.className = "ro-uncard-btn";
uBtn.textContent = "💎拔卡(1億z)";
uBtn.style.cssText = "margin-left:4px;background:#7e22ce;border-color:#c084fc;color:#fff;";
uBtn.onclick = function () { window._unsocketCards(uid); };
parent.appendChild(uBtn);
}
const sBtn = document.createElement("button");
sBtn.className = "ro-sell-one-btn";
sBtn.textContent = "賣出";
sBtn.style.cssText = "margin-left:4px;background:#b91c1c;border-color:#ef4444;color:#fff;";
sBtn.onclick = function () { window._sellSingleEquip(uid); };
parent.appendChild(sBtn);

if (itObj && !parent.querySelector(".ro-block-sell-btn")) {
  const bBtn = document.createElement("button");
  bBtn.className = "ro-block-sell-btn";
  bBtn.textContent = "🚫自動賣";
  bBtn.title = "加入黑名單：立刻賣出所有同名未強化裝備，且以後打到直接自動賣掉換 Zeny！";
  bBtn.style.cssText = "margin-left:4px;background:#78350f;border-color:#f59e0b;color:#fde68a;font-size:11px;white-space:nowrap;";
  bBtn.onclick = function () { window._addEquipAutoSellBlocklist(itObj.dbId); };
  parent.appendChild(bBtn);
}
});
}

window._addEquipAutoSellBlocklist = function (dbId) {
  try {
    if (!dbId || typeof state === "undefined") return;
    const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === dbId; }) : null;
    const eqName = db ? db.name : String(dbId).replace(/^(ex_|norm_)/, "");
    if (!confirm("🚫 加入【自動賣出黑名單】確認：\n確定要把【" + eqName + "】設為以後打到直接自動賣掉嗎？\n（會同時賣出倉庫內所有未強化、未插卡的同名裝備；可在「其他」分頁隨時解除）")) return;

    if (!Array.isArray(state.autoSellBlocklist)) state.autoSellBlocklist = [];
    if (!state.autoSellBlocklist.includes(eqName)) state.autoSellBlocklist.push(eqName);

    let soldCnt = 0, totalGain = 0;
    if (Array.isArray(state.invEq)) {
      for (let i = state.invEq.length - 1; i >= 0; i--) {
        const it = state.invEq[i];
        const itDb = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
        const itName = itDb ? itDb.name : String(it.dbId || "").replace(/^(ex_|norm_)/, "");
        if (itName === eqName && (it.refine || 0) === 0 && (!it.cards || it.cards.length === 0)) {
          totalGain += calcEquipSellPrice(it);
          state.invEq.splice(i, 1);
          soldCnt++;
        }
      }
    }
    if (totalGain > 0) state.zeny = (state.zeny || 0) + totalGain;
    if (typeof addLog === "function") {
      addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🚫 已將【" + eqName + "】加入自動賣出名單" + (soldCnt > 0 ? ("，並順手清出 " + soldCnt + " 件獲得 +" + totalGain.toLocaleString() + " Zeny") : "") + "！", "log-sys");
    }
    if (typeof saveAll === "function") saveAll();
    if (typeof renderUI === "function") renderUI();
  } catch (e) {}
};

window._removeEquipAutoSellBlocklist = function (eqName) {
  if (typeof state === "undefined" || !Array.isArray(state.autoSellBlocklist)) return;
  state.autoSellBlocklist = state.autoSellBlocklist.filter(function (n) { return n !== eqName; });
  if (typeof saveAll === "function") saveAll();
  if (typeof window.renderBankWith12Cats === "function") window.renderBankWith12Cats();
};

const ORE_TIERS = [
{ tier: 1, wKey: "concOri1", aKey: "concElu1", wPrev: "ori", aPrev: "elu", wName: "1階 濃縮神之金屬", aName: "1階 濃縮鋁", prevLabel: "一般礦石", baseReq: 4, minReq: 2, zenyCost: 50000, baseRate: 0.90, refBonus: 0.10, breakRate: 0.35, downRate: 0.40, keepRate: 0.25 },
{ tier: 2, wKey: "concOri2", aKey: "concElu2", wPrev: "concOri1", aPrev: "concElu1", wName: "2階 濃縮強神之金屬", aName: "2階 濃縮強鋁", prevLabel: "1階濃縮", baseReq: 4, minReq: 2, zenyCost: 200000, baseRate: 0.80, refBonus: 0.20, breakRate: 0.20, downRate: 0.45, keepRate: 0.35 },
{ tier: 3, wKey: "concOri3", aKey: "concElu3", wPrev: "concOri2", aPrev: "concElu2", wName: "3階 濃縮神之金屬", aName: "3階 濃縮鋁", prevLabel: "2階濃縮", baseReq: 4, minReq: 2, zenyCost: 800000, baseRate: 0.70, refBonus: 0.30, breakRate: 0.00, downRate: 0.55, keepRate: 0.45 },
{ tier: 4, wKey: "concOri4", aKey: "concElu4", wPrev: "concOri3", aPrev: "concElu3", wName: "4階 濃縮神之金屬", aName: "4階 濃縮鋁", prevLabel: "3階濃縮", baseReq: 5, minReq: 3, zenyCost: 3000000, baseRate: 0.60, refBonus: 0.40, breakRate: 0.00, downRate: 0.35, keepRate: 0.65 },
{ tier: 5, wKey: "concOri5", aKey: "concElu5", wPrev: "concOri4", aPrev: "concElu4", wName: "5階 濃縮神之金屬", aName: "5階 濃縮鋁", prevLabel: "4階濃縮", baseReq: 6, minReq: 3, zenyCost: 10000000, baseRate: 0.50, refBonus: 0.50, breakRate: 0.00, downRate: 0.15, keepRate: 0.85 }
];
function getMaxMetalCraftLv() {
if (typeof state === "undefined" || !Array.isArray(state.chars)) return 0;
let maxLv = 0;
state.chars.forEach(function (c) {
if (c && c.skills && (c.skills.refine_ore_mastery || 0) > maxLv) maxLv = c.skills.refine_ore_mastery;
});
return maxLv;
}
function getOreCraftSpec(tObj) {
const mcLv = getMaxMetalCraftLv();
const reduce = tObj.tier === 5 ? Math.floor((mcLv + 1) / 2) : Math.floor(mcLv * 0.4);
const reqQty = Math.max(tObj.minReq, tObj.baseReq - reduce);
const succRate = Math.min(0.98, tObj.baseRate + mcLv * 0.03);
return { reqQty: reqQty, succRate: succRate, mcLv: mcLv };
}
window.toggleOreCraftModal = function () {
const modal = document.getElementById("ro-orecraft-modal");
if (!modal) return;
if (modal.style.display === "none") {
renderOreCraftModal();
modal.style.display = "block";
} else {
modal.style.display = "none";
}
};
window._doCraftConcOre = function (tierIdx, kind, times) {
const tObj = ORE_TIERS[tierIdx];
if (!tObj || typeof state === "undefined") return;
const spec = getOreCraftSpec(tObj);
const isW = kind === "ori";
const prevKey = isW ? tObj.wPrev : tObj.aPrev;
const outKey = isW ? tObj.wKey : tObj.aKey;
const outName = isW ? tObj.wName : tObj.aName;
const totalMat = spec.reqQty * times;
const totalZ = tObj.zenyCost * times;
if ((state[prevKey] || 0) < totalMat || (state.zeny || 0) < totalZ) {
alert("材料或 Zeny 不足！");
return;
}
state[prevKey] -= totalMat;
state.zeny -= totalZ;
let okCnt = 0;
for (let i = 0; i < times; i++) {
if (Math.random() < spec.succRate) okCnt++;
}
if (okCnt > 0) state[outKey] = (state[outKey] || 0) + okCnt;
if (typeof addLog === "function") {
addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💎 提純【" + outName + "】" + times + " 次：成功 " + okCnt + " 顆、失敗 " + (times - okCnt) + " 顆（消耗 " + totalMat + " 顆" + tObj.prevLabel + " 與 " + totalZ.toLocaleString() + "z）！", "log-sys");
}
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
renderOreCraftModal();
};
function renderOreCraftModal() {
const modal = document.getElementById("ro-orecraft-modal");
if (!modal || typeof state === "undefined") return;
modal.innerHTML = "";
const head = mk("div", "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #0284c7;padding-bottom:8px;margin-bottom:10px;");
head.appendChild(mk("h3", "margin:0;color:#38bdf8;", "💎 1～5 階濃縮神金／濃縮鋁提純工坊"));
const closeBtn = mk("button", "background:#c0392b;", "✖ 關閉");
closeBtn.onclick = window.toggleOreCraftModal;
head.appendChild(closeBtn);
modal.appendChild(head);
const mcLv = getMaxMetalCraftLv();
const topInfo = mk("div", "display:flex;justify-content:space-between;font-size:12px;background:#1e293b;padding:6px 8px;border-radius:5px;margin-bottom:8px;");
topInfo.appendChild(mk("span", "color:#facc15;font-weight:bold;", "持有 Zeny: " + (state.zeny || 0).toLocaleString() + " z"));
topInfo.appendChild(mk("span", mcLv > 0 ? "color:#4ade80;font-weight:bold;" : "color:#94a3b8;", mcLv > 0 ? ("★ 神工匠《金屬塊製造》Lv." + mcLv + " 生效（減材料 + 成功率+" + (mcLv * 3) + "%）") : "神工匠習得《金屬塊製造》可減材料與提升合成成功率"));
modal.appendChild(topInfo);
const invBox = mk("div", "background:#090d16;border:1px solid #334155;border-radius:5px;padding:7px;margin-bottom:10px;font-size:11px;line-height:1.6;");
invBox.appendChild(mk("div", "color:#fca5a5;", "⚔️ 神金系：一般[" + (state.ori || 0) + "] ｜ 1階[" + (state.concOri1 || 0) + "] ｜ 2階[" + (state.concOri2 || 0) + "] ｜ 3階[" + (state.concOri3 || 0) + "] ｜ 4階[" + (state.concOri4 || 0) + "] ｜ 5階[" + (state.concOri5 || 0) + "]"));
invBox.appendChild(mk("div", "color:#93c5fd;", "🛡️ 鋁礦系：一般[" + (state.elu || 0) + "] ｜ 1階[" + (state.concElu1 || 0) + "] ｜ 2階[" + (state.concElu2 || 0) + "] ｜ 3階[" + (state.concElu3 || 0) + "] ｜ 4階[" + (state.concElu4 || 0) + "] ｜ 5階[" + (state.concElu5 || 0) + "]"));
modal.appendChild(invBox);
ORE_TIERS.forEach(function (tObj, idx) {
const spec = getOreCraftSpec(tObj);
const ratePct = Math.round(spec.succRate * 100);
const breakTxt = tObj.breakRate === 0 ? "失敗裝備永不碎裂" : ("失敗碎裂率降至 " + Math.round(tObj.breakRate * 100) + "%");
const card = mk("div", "background:#1e293b;border:1px solid #334155;border-radius:5px;padding:8px;margin-bottom:7px;");
const r1 = mk("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;");
r1.appendChild(mk("b", "color:#f8fafc;font-size:12px;", "第 " + tObj.tier + " 階（精煉 +" + Math.round(tObj.refBonus * 100) + "%｜" + breakTxt + "）"));
r1.appendChild(mk("span", "color:#34d399;font-size:11px;font-weight:bold;", "合成成功率：" + ratePct + "%"));
card.appendChild(r1);
card.appendChild(mk("div", "font-size:11px;color:#cbd5e1;margin-bottom:6px;", "單次配方：" + spec.reqQty + " 顆" + tObj.prevLabel + " ＋ " + tObj.zenyCost.toLocaleString() + " Zeny（第5階最低保底 3 顆四階）"));
const btns = mk("div", "display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;");
const canW1 = (state[tObj.wPrev] || 0) >= spec.reqQty && (state.zeny || 0) >= tObj.zenyCost;
const canW5 = (state[tObj.wPrev] || 0) >= spec.reqQty * 5 && (state.zeny || 0) >= tObj.zenyCost * 5;
const canA1 = (state[tObj.aPrev] || 0) >= spec.reqQty && (state.zeny || 0) >= tObj.zenyCost;
const canA5 = (state[tObj.aPrev] || 0) >= spec.reqQty * 5 && (state.zeny || 0) >= tObj.zenyCost * 5;
const bw1 = mk("button", "background:#b91c1c;border-color:#f87171;font-size:11px;", "合神金×1"); bw1.disabled = !canW1; bw1.onclick = function () { window._doCraftConcOre(idx, "ori", 1); };
const bw5 = mk("button", "background:#991b1b;border-color:#fca5a5;font-size:11px;", "神金×5"); bw5.disabled = !canW5; bw5.onclick = function () { window._doCraftConcOre(idx, "ori", 5); };
const ba1 = mk("button", "background:#1d4ed8;border-color:#60a5fa;font-size:11px;", "合鋁×1"); ba1.disabled = !canA1; ba1.onclick = function () { window._doCraftConcOre(idx, "elu", 1); };
const ba5 = mk("button", "background:#1e3a8a;border-color:#93c5fd;font-size:11px;", "鋁×5"); ba5.disabled = !canA5; ba5.onclick = function () { window._doCraftConcOre(idx, "elu", 5); };
btns.append(bw1, bw5, ba1, ba5);
card.appendChild(btns);
modal.appendChild(card);
});
}
function getBaseRefineRate(curRef) {
const nextLv = curRef + 1;

if (nextLv <= 4) return 1.00;   // +1 ~ +4 安定值 100%
if (nextLv <= 7) return 0.80;   // +5 ~ +7：一般80%（搭配1~2階濃縮可達100%）
if (nextLv <= 10) return 0.55;  // +8 ~ +10：一般55%（搭配3~5階濃縮可達85%~100%且不碎）
if (nextLv <= 13) return 0.35;  // +11 ~ +13：一般35%（搭配4~5階濃縮可達75%~85%）
if (nextLv <= 16) return 0.20;  // +14 ~ +16：一般20%（搭配5階濃縮可達70%）
return 0.10;                    // +17 ~ +20：一般10%（搭配5階濃縮+神工匠最高75%）
}

function getSmithRefineBonus() {
if (typeof state === "undefined" || !Array.isArray(state.chars)) return { lv: 0, bonus: 0 };
let maxLv = 0;
state.chars.forEach(function (c) {
if (c && c.skills && (c.skills.weapon_refine_sk || 0) > maxLv) maxLv = c.skills.weapon_refine_sk;
});
return { lv: maxLv, bonus: maxLv * 0.015 };
}
let refineBatchState = {
  mode: "single",
  strategy: "even",
  count: 1,
  targetRef: 10,
  saveOreBelow10: true,
  showHelp: false
};

function getSameStackEquipList(baseItem) {
  if (!baseItem || typeof state === "undefined" || !Array.isArray(state.invEq)) return [];
  const baseDb = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === baseItem.dbId; }) : null;
  const baseName = baseDb ? baseDb.name : String(baseItem.dbId || "");
  const baseRef = baseItem.refine || 0;
  const baseCards = Array.isArray(baseItem.cards) ? baseItem.cards.join(",") : "";
  const matched = state.invEq.filter(function (it) {
    if (!it) return false;
    const d = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === it.dbId; }) : null;
    const nm = d ? d.name : String(it.dbId || "");
    const cs = Array.isArray(it.cards) ? it.cards.join(",") : "";
    return nm === baseName && (it.refine || 0) === baseRef && cs === baseCards;
  });
  matched.sort(function (a, b) {
    if (String(a.uid) === String(baseItem.uid)) return -1;
    if (String(b.uid) === String(baseItem.uid)) return 1;
    return 0;
  });
  return matched;
}

window._openRefineWorkshopModal = function (uid) {
const modal = document.getElementById("ro-refine-modal");
if (!modal || typeof state === "undefined") return;
const item = state.invEq.find(function (x) { return String(x.uid) === String(uid); });
if (!item) return;
const MAX_REFINE_LV = 20;
const curRef = item.refine || 0;
if (curRef >= MAX_REFINE_LV) { alert("此裝備已達正版精煉上限 +" + MAX_REFINE_LV + "！"); return; }
const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === item.dbId; }) : null;
const isWep = db && db.slot === "weapon";
const cleanName = db ? db.name : item.dbId;
const eqName = "+" + curRef + " " + cleanName;
const stackList = getSameStackEquipList(item);
const maxStack = Math.max(1, stackList.length);

if (refineBatchState.count > maxStack) refineBatchState.count = maxStack;
if (refineBatchState.count < 1) refineBatchState.count = 1;
if (refineBatchState.targetRef <= curRef || refineBatchState.targetRef > MAX_REFINE_LV) refineBatchState.targetRef = Math.min(MAX_REFINE_LV, curRef + 1);

const baseRate = getBaseRefineRate(curRef);
const smith = getSmithRefineBonus();
const zCost = (curRef + 1) * 500;
const hasCards = Array.isArray(item.cards) && item.cards.length > 0;
modal.innerHTML = "";

const head = mk("div", "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #d97706;padding-bottom:8px;margin-bottom:10px;");
head.appendChild(mk("h3", "margin:0;color:#fbbf24;", "🔨 鐵匠精煉工坊（支援批次 / 齊頭平推）"));
const headRight = mk("div", "display:flex;align-items:center;gap:6px;");
const helpBtn = mk("button", "background:#1e3a8a;border:1px solid #60a5fa;color:#dbeafe;font-size:11px;font-weight:bold;padding:3px 8px;", refineBatchState.showHelp ? "▲ 收起說明" : "❓ 規則說明");
helpBtn.onclick = function () {
  refineBatchState.showHelp = !refineBatchState.showHelp;
  window._openRefineWorkshopModal(uid);
};
const cBtn = mk("button", "background:#c0392b;", "✖ 關閉");
cBtn.onclick = function () { modal.style.display = "none"; };
headRight.append(helpBtn, cBtn);
head.appendChild(headRight);
modal.appendChild(head);

if (refineBatchState.showHelp) {
  const helpBox = mk("div", "background:#0f172a;border:1px solid #38bdf8;border-radius:6px;padding:8px 10px;margin-bottom:8px;font-size:11px;line-height:1.6;color:#cbd5e1;");
  helpBox.innerHTML =
    "<b style='color:#38bdf8;font-size:12px;'>📖 鐵匠批量精煉模式與策略說明：</b><br>" +
    "1️⃣ <b>單件精煉（敲 1 下）</b>：只針對目前這 1 件裝備進行單次精煉（+1 嘗試）。<br>" +
    "2️⃣ <b>模式 A：批量衝刺（N 件一起衝到 +XX）</b>：從倉庫同規格堆疊中取出 <b>N 件</b>，全部衝到目標 <b>+XX</b>（或碎裂 / 礦石與 Zeny 用盡）為止。<br>" +
    "3️⃣ <b>模式 B：保底停手（不管幾件，出 1 件 +XX 就停）</b>：投入最多 <b>N 件</b> 作為備品，只要場上<b>有任意 1 件率先成功衝上 +XX</b>，立刻停手並保留剩餘未爆的裝備與礦石！<br>" +
    "4️⃣ <b>推進順序策略（批次時可選）</b>：<br>" +
    "　• <b>⚖️ 齊頭式平推（最低先衝，推薦）</b>：系統永遠挑場上目前<b>精煉值最低</b>的那一件先敲（例如先把整批都拉到 +4 安定值，接著拿第一把 +4 點 +5；若成功變 +5 就改點下一把 +4，若失敗掉級也會優先補回同起跑線，全體站上 +5 後才統一往 +6 推進，最高至 +20）。<br>" +
    "　• <b>🎯 單件死磕到底</b>：專心只敲第 1 件直到達標 +XX 或爆掉，才換下一件。<br>" +
    "5️⃣ <b>省礦策略</b>：因 +0 ➔ +4 安定值基礎成功率本來就是 100%，勾選後在 +4 前會自動優先消耗一般神金／鋁，達 +4 以上才動用你點擊的高階濃縮礦石。";

  modal.appendChild(helpBox);
}

const info = mk("div", "background:#1f2937;padding:8px;border-radius:5px;margin-bottom:8px;font-size:12px;line-height:1.55;");
const topLine = mk("div", "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;");
topLine.appendChild(mk("span", "color:#f8fafc;font-weight:bold;", "目標裝備：" + eqName));
topLine.appendChild(mk("span", "background:#0f766e;color:#ccfbf1;padding:1px 7px;border-radius:10px;font-size:11px;font-weight:bold;", "倉庫同規格庫存：" + maxStack + " 件"));
info.appendChild(topLine);
info.appendChild(mk("div", "color:#93c5fd;", "當前單次機率：" + Math.round(baseRate * 100) + "% ｜ 鐵匠《武器精煉》加成：+" + (smith.bonus * 100).toFixed(1) + "% (Lv." + smith.lv + ")"));
info.appendChild(mk("div", "color:#facc15;", "持有 Zeny：" + (state.zeny || 0).toLocaleString() + " z（當前單次費：" + zCost.toLocaleString() + " z）"));
if (hasCards) {
info.appendChild(mk("div", "color:#f87171;font-weight:bold;", "⚠️ 警告：此裝備已鑲嵌卡片，若失敗碎裂卡片將一併消失！"));
}
modal.appendChild(info);

// 批次精煉設定面板
const batchBox = mk("div", "background:#172033;border:1px solid #3b82f6;border-radius:6px;padding:8px;margin-bottom:8px;font-size:12px;display:flex;flex-direction:column;gap:6px;");
const modeRow = mk("div", "display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;");
modeRow.appendChild(mk("span", "color:#93c5fd;font-weight:bold;", "🎯 精煉模式："));
const modeSel = mk("select", "flex:1;min-width:190px;background:#0f172a;color:#facc15;border:1px solid #60a5fa;border-radius:4px;padding:3px 6px;font-size:12px;font-weight:bold;cursor:pointer;");
[
  ["single", "單件精煉（敲 1 下 ➔ +" + (curRef + 1) + "）"],
  ["batch_all", "模式A：N 件一起衝到 +XX"],
  ["stop_one", "模式B：不管幾件，衝出 1 件 +XX 就停"]
].forEach(function (pair) {
  const o = document.createElement("option");
  o.value = pair[0];
  o.textContent = pair[1];
  if (refineBatchState.mode === pair[0]) o.selected = true;
  modeSel.appendChild(o);
});
modeSel.onchange = function () {
  refineBatchState.mode = modeSel.value;
  if (refineBatchState.mode !== "single" && refineBatchState.count === 1 && maxStack > 1) {
    refineBatchState.count = maxStack;
  }
  window._openRefineWorkshopModal(uid);
};
modeRow.appendChild(modeSel);
batchBox.appendChild(modeRow);

if (refineBatchState.mode !== "single") {
  const paramRow = mk("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap;");
  paramRow.appendChild(mk("span", "color:#e2e8f0;", refineBatchState.mode === "stop_one" ? "投入備品上限：" : "投入件數 N："));
  const cntInp = mk("input", "width:54px;background:#0f172a;color:#4ade80;border:1px solid #475569;border-radius:4px;padding:2px 4px;text-align:center;font-weight:bold;");
  cntInp.type = "number";
  cntInp.min = 1;
  cntInp.max = maxStack;
  cntInp.value = refineBatchState.count;
  cntInp.onchange = function () {
    refineBatchState.count = Math.max(1, Math.min(maxStack, Math.floor(Number(cntInp.value) || 1)));
    cntInp.value = refineBatchState.count;
  };
  const allCntBtn = mk("button", "background:#0f766e;border-color:#14b8a6;font-size:11px;padding:2px 6px;", "全部(" + maxStack + ")");
  allCntBtn.onclick = function () {
    refineBatchState.count = maxStack;
    cntInp.value = maxStack;
  };

    paramRow.append(cntInp, allCntBtn, mk("span", "color:#e2e8f0;margin-left:4px;", "目標精煉：+"));
  const tarInp = mk("input", "width:50px;background:#0f172a;color:#fbbf24;border:1px solid #f59e0b;border-radius:4px;padding:2px 4px;text-align:center;font-weight:bold;");
  tarInp.type = "number";
  tarInp.min = curRef + 1;
  tarInp.max = MAX_REFINE_LV;
  tarInp.value = refineBatchState.targetRef;
  tarInp.onchange = function () {
    refineBatchState.targetRef = Math.max(curRef + 1, Math.min(MAX_REFINE_LV, Math.floor(Number(tarInp.value) || (curRef + 1))));
    tarInp.value = refineBatchState.targetRef;
  };
  paramRow.appendChild(tarInp);
  batchBox.appendChild(paramRow);

  const stratRow = mk("div", "display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;");
  stratRow.appendChild(mk("span", "color:#93c5fd;font-weight:bold;", "⚖️ 推進策略："));
  const stratSel = mk("select", "flex:1;min-width:190px;background:#0f172a;color:#38bdf8;border:1px solid #475569;border-radius:4px;padding:3px 6px;font-size:11px;font-weight:bold;cursor:pointer;");
  [
    ["even", "⚖️ 齊頭式平推（最低先衝，全部升完再衝下一級）"],
    ["seq", "🎯 單件死磕到底（1件衝到頂或爆掉再換下1件）"]
  ].forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[0];
    o.textContent = pair[1];
    if (refineBatchState.strategy === pair[0]) o.selected = true;
    stratSel.appendChild(o);
  });
  stratSel.onchange = function () {
    refineBatchState.strategy = stratSel.value;
  };
  stratRow.appendChild(stratSel);
  batchBox.appendChild(stratRow);

  const saveOreLbl = mk("label", "display:flex;align-items:center;gap:5px;font-size:11px;color:#a7f3d0;cursor:pointer;");
  const saveOreChk = document.createElement("input");
  saveOreChk.type = "checkbox";
  saveOreChk.checked = !!refineBatchState.saveOreBelow10;
  saveOreChk.onchange = function () {
    refineBatchState.saveOreBelow10 = saveOreChk.checked;
  };
  saveOreLbl.append(saveOreChk, mk("span", "", "💡 安定值 +4 前自動優先使用一般礦石（100%必過不浪費濃縮礦）"));
  batchBox.appendChild(saveOreLbl);
}
modal.appendChild(batchBox);

const oreChoices = [
{ tier: 0, key: isWep ? "ori" : "elu", name: isWep ? "一般神之金屬" : "一般鋁", bonus: 0, brk: 0.50, dwn: 0.30, kep: 0.20 }
].concat(ORE_TIERS.map(function (t) {
return { tier: t.tier, key: isWep ? t.wKey : t.aKey, name: isWep ? t.wName : t.aName, bonus: t.refBonus, brk: t.breakRate, dwn: t.downRate, kep: t.keepRate };
}));

oreChoices.forEach(function (oc) {
const finalRate = Math.min(1.0, baseRate + smith.bonus + oc.bonus);
const stock = state[oc.key] || 0;
const row = mk("div", "background:#1e293b;border:1px solid #334155;border-radius:5px;padding:7px 8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;");
const left = mk("div", "font-size:11px;line-height:1.5;");
left.appendChild(mk("b", "color:#f8fafc;font-size:12px;", oc.name + "（庫存: " + stock + "）"));
const failDesc = oc.brk > 0
? ("失敗：" + Math.round(oc.brk * 100) + "%碎裂 / " + Math.round(oc.dwn * 100) + "%扣1~3級 / " + Math.round(oc.kep * 100) + "%保持")
: ("失敗：0%碎裂(不碎) / " + Math.round(oc.dwn * 100) + "%扣1~3級 / " + Math.round(oc.kep * 100) + "%保持");
left.appendChild(mk("div", "color:#94a3b8;", failDesc));
const isBatch = refineBatchState.mode !== "single";
const canUseBaseBelow10 = isBatch && refineBatchState.saveOreBelow10 && curRef < 4 && (state[isWep ? "ori" : "elu"] || 0) > 0;

const noStock = stock <= 0 && !canUseBaseBelow10;
const noZeny = (state.zeny || 0) < zCost;
const isDisabled = noStock || noZeny;
const btnLabel = isBatch
? (refineBatchState.mode === "stop_one" ? ("出1件+" + refineBatchState.targetRef + "停") : ("批量衝+" + refineBatchState.targetRef))
: ("精煉 (" + Math.round(finalRate * 100) + "%)");
const goBtn = mk("button", isDisabled
? "background:#334155;border-color:#475569;color:#94a3b8;font-weight:bold;min-width:96px;"
: (finalRate >= 1 ? "background:#15803d;border-color:#22c55e;color:#fff;font-weight:bold;min-width:96px;" : "background:#b45309;border-color:#f59e0b;color:#fff;font-weight:bold;min-width:96px;"),
btnLabel);
goBtn.disabled = isDisabled;
goBtn.onclick = function () {
if (refineBatchState.mode === "single") {
window._execRefineWithOre(uid, oc.tier);
} else {
window._execBatchRefine(uid, oc.tier);
}
};
row.append(left, goBtn);
modal.appendChild(row);
});
modal.style.display = "block";
};
window._execBatchRefine = function (uid, tier) {
const baseItem = state.invEq.find(function (x) { return String(x.uid) === String(uid); });
if (!baseItem) return;
const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === baseItem.dbId; }) : null;
const isWep = db && db.slot === "weapon";
const cleanName = db ? db.name : baseItem.dbId;
const startRef = baseItem.refine || 0;
const targetRef = Math.max(startRef + 1, Math.min(20, refineBatchState.targetRef));
const stackAll = getSameStackEquipList(baseItem);
const takeN = Math.max(1, Math.min(stackAll.length, refineBatchState.count));
let candidates = stackAll.slice(0, takeN);
const tObj = tier === 0 ? null : ORE_TIERS[tier - 1];
const mainOreKey = tier === 0 ? (isWep ? "ori" : "elu") : (isWep ? tObj.wKey : tObj.aKey);
const mainOreName = tier === 0 ? (isWep ? "一般神之金屬" : "一般鋁") : (isWep ? tObj.wName : tObj.aName);
const baseOreKey = isWep ? "ori" : "elu";
if (Array.isArray(baseItem.cards) && baseItem.cards.length > 0) {
if (!confirm("⚠️ 批量防誤爆確認：\n這批【" + cleanName + "】已鑲嵌卡片，若精煉失敗碎裂卡片將一併消失！\n確定要執行批量精煉嗎？")) return;
}
const smith = getSmithRefineBonus();
let totalTries = 0;
let brokenCnt = 0;
let reachedCnt = 0;
let spentZeny = 0;
const spentOres = {};
let stopReason = "";
const MAX_SAFETY_STEPS = 20000;
while (totalTries < MAX_SAFETY_STEPS) {
const aliveUnfinished = candidates.filter(function (it) {
return state.invEq.includes(it) && (it.refine || 0) < targetRef;
});
if (aliveUnfinished.length === 0) {
stopReason = "投入的備品已全數達標或碎裂";
break;
}
if (refineBatchState.strategy === "even") {
aliveUnfinished.sort(function (a, b) { return (a.refine || 0) - (b.refine || 0); });
}
const curIt = aliveUnfinished[0];
const curLv = curIt.refine || 0;
const zCost = (curLv + 1) * 500;
if ((state.zeny || 0) < zCost) {
stopReason = "Zeny 不足，自動停手";
break;
}
let useTier = tier;
let useKey = mainOreKey;
let useName = mainOreName;
if (refineBatchState.saveOreBelow10 && curLv < 4 && tier > 0 && (state[baseOreKey] || 0) > 0) {
useTier = 0;
useKey = baseOreKey;
useName = isWep ? "一般神之金屬" : "一般鋁";
}
if ((state[useKey] || 0) <= 0) {
stopReason = "【" + useName + "】已耗盡，自動停手";
break;
}
const useTObj = useTier === 0 ? null : ORE_TIERS[useTier - 1];
const refBonus = useTier === 0 ? 0 : useTObj.refBonus;
const brkRate = useTier === 0 ? 0.50 : useTObj.breakRate;
const dwnRate = useTier === 0 ? 0.30 : useTObj.downRate;
const finalRate = Math.min(1.0, getBaseRefineRate(curLv) + smith.bonus + refBonus);
state[useKey] -= 1;
state.zeny -= zCost;
spentZeny += zCost;
spentOres[useName] = (spentOres[useName] || 0) + 1;
totalTries++;
if (Math.random() < finalRate) {
curIt.refine = curLv + 1;
if (curIt.refine >= targetRef) {
reachedCnt++;
if (refineBatchState.mode === "stop_one") {
stopReason = "🎯 已成功衝出第 1 件 +" + targetRef + "，保底停手";
break;
}
}
} else {
const fRoll = Math.random();
if (fRoll < brkRate) {
const rmIdx = state.invEq.indexOf(curIt);
if (rmIdx !== -1) state.invEq.splice(rmIdx, 1);
brokenCnt++;
} else if (fRoll < brkRate + dwnRate) {
const dropLv = 1 + Math.floor(Math.random() * 3);
curIt.refine = Math.max(0, curLv - dropLv);
}
}
}
let bestRef = 0;
candidates.forEach(function (it) {
if (state.invEq.includes(it) && (it.refine || 0) > bestRef) bestRef = it.refine || 0;
});
const oreSummary = Object.keys(spentOres).map(function (k) { return k + "×" + spentOres[k]; }).join("、") || "無";
const stratTag = refineBatchState.strategy === "even" ? "齊頭式平推" : "單件死磕";
if (typeof addLog === "function") {
addLog(
activeIdx,
"🔨 【批量精煉：" + cleanName + "】(" + stratTag + "｜目標 +" + targetRef + ") 共敲 " + totalTries + " 錘：達標 +" + targetRef + " 共 " + reachedCnt + " 件、碎裂 " + brokenCnt + " 件（場上最高 +" + bestRef + "）｜消耗 " + oreSummary + " 與 " + spentZeny.toLocaleString() + "z（" + stopReason + "）",
reachedCnt > 0 ? "log-sys" : "log-dmg"
);
}
saveAll();
renderUI();
const nextAlive = candidates.find(function (it) { return state.invEq.includes(it) && (it.refine || 0) < 20; }) ||
state.invEq.find(function (it) {
const d = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === it.dbId; }) : null;
return (d ? d.name : it.dbId) === cleanName && (it.refine || 0) < 20;
});
if (nextAlive) {
window._openRefineWorkshopModal(nextAlive.uid);
} else {
const modal = document.getElementById("ro-refine-modal");
if (modal) modal.style.display = "none";
}
};
window._execRefineWithOre = function (uid, tier) {
const item = state.invEq.find(function (x) { return String(x.uid) === String(uid); });
if (!item || (item.refine || 0) >= 20) return;

const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === item.dbId; }) : null;
const isWep = db && db.slot === "weapon";
const tObj = tier === 0 ? null : ORE_TIERS[tier - 1];
const oreKey = tier === 0 ? (isWep ? "ori" : "elu") : (isWep ? tObj.wKey : tObj.aKey);
const oreName = tier === 0 ? (isWep ? "一般神之金屬" : "一般鋁") : (isWep ? tObj.wName : tObj.aName);
const refBonus = tier === 0 ? 0 : tObj.refBonus;
const brkRate = tier === 0 ? 0.50 : tObj.breakRate;
const dwnRate = tier === 0 ? 0.30 : tObj.downRate;
const zCost = ((item.refine || 0) + 1) * 500;
if ((state[oreKey] || 0) <= 0 || (state.zeny || 0) < zCost) { alert("礦石或 Zeny 不足！"); return; }
const baseRate = getBaseRefineRate(item.refine || 0);
const smith = getSmithRefineBonus();
const finalRate = Math.min(1.0, baseRate + smith.bonus + refBonus);
const eqLabel = "+" + (item.refine || 0) + " " + (db ? db.name : item.dbId);
if (Array.isArray(item.cards) && item.cards.length > 0 && finalRate < 1.0) {
if (!confirm("⚠️ 防誤爆二次確認：\n【" + eqLabel + "】已鑲嵌卡片，目前成功率為 " + Math.round(finalRate * 100) + "%！\n確定要使用【" + oreName + "】進行有風險精煉嗎？")) return;
}
state[oreKey] -= 1;
state.zeny -= zCost;
if (Math.random() < finalRate) {
item.refine = (item.refine || 0) + 1;
if (typeof addLog === "function") addLog(activeIdx, "🔨 使用【" + oreName + "】精煉成功！【" + (db ? db.name : item.dbId) + "】強化至 +" + item.refine + "！", "log-sys");
} else {
const fRoll = Math.random();
if (fRoll < brkRate) {
state.invEq = state.invEq.filter(function (x) { return String(x.uid) !== String(uid); });
if (typeof addLog === "function") addLog(activeIdx, "💥 精煉失敗！【" + eqLabel + "】碎裂消失了...", "log-dmg");
const modal = document.getElementById("ro-refine-modal");
if (modal) modal.style.display = "none";
saveAll(); renderUI();
return;
} else if (fRoll < brkRate + dwnRate) {
const dropLv = 1 + Math.floor(Math.random() * 3);
item.refine = Math.max(0, (item.refine || 0) - dropLv);
if (typeof addLog === "function") addLog(activeIdx, "📉 精煉失敗！【" + (db ? db.name : item.dbId) + "】精煉值下降 " + dropLv + " 級，變為 +" + item.refine + "！", "log-dmg");
} else {
if (typeof addLog === "function") addLog(activeIdx, "🛡️ 精煉失敗！【" + (db ? db.name : item.dbId) + "】受礦石保護維持 +" + (item.refine || 0) + " 不變！", "log-sys");
}
}
saveAll(); renderUI();
window._openRefineWorkshopModal(uid);
};
window._safeSocketCardPicker = function (cardIdx) {

  const cid = state.invCards[cardIdx];
  const cd = typeof resolveCardMeta === "function" ? resolveCardMeta(cid) : null;
  if (!cd) return;
  const candidates = (Array.isArray(state.invEq) ? state.invEq : []).filter(function (item) {
    const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === item.dbId; }) : null;
    if (!db || (db.slots || 0) <= 0) return false;
    const isHeadSlot = (db.slot === "head_top" || db.slot === "head_mid" || db.slot === "head_low");
    const matchType = (cd.target === db.slot) || (cd.target === "head_top" && isHeadSlot);
    return matchType && (item.cards || []).length < db.slots;
  });

  if (candidates.length === 0) {
    alert("⚠️ 倉庫中沒有適合【" + cd.name + "】(" + (cd.desc || "") + ") 且還有空插槽的裝備！\n\n💡 請先切換到「👤 角色」分頁，點擊身上的裝備「卸下」放回共用倉庫後再進行鑲嵌。");
    return;
  }

  // 將同名稱、同精煉、同插卡的裝備合併分組，避免重複白裝洗版擠掉後面的裝備
  const groupedCands = [];
  const grpMap = new Map();
  candidates.forEach(function (it) {
    const db = EQ_DB.find(function (x) { return x.id === it.dbId; });
    const eName = db ? db.name : it.dbId;
    const cSig = Array.isArray(it.cards) ? it.cards.join(",") : "";
    const gKey = eName + "|" + (it.refine || 0) + "|" + cSig;
    if (!grpMap.has(gKey)) {
      const entry = { rep: it, db: db, count: 1 };
      grpMap.set(gKey, entry);
      groupedCands.push(entry);
    } else {
      grpMap.get(gKey).count++;
    }
  });

  let targetEq = groupedCands[0].rep;
  if (groupedCands.length > 1) {
    const optLines = groupedCands.map(function (g, i) {
      const it = g.rep, db = g.db;
      const usedC = (it.cards || []).length;
      const cNames = usedC > 0 ? (" [已插:" + it.cards.map(function (c) { return resolveCardMeta(c).name; }).join(",") + "]") : "";
      const cntTag = g.count > 1 ? (" × " + g.count + " 件") : "";
      return (i + 1) + ". +" + (it.refine || 0) + " " + (db ? db.name : it.dbId) + " (空槽 " + (db.slots - usedC) + "/" + db.slots + ")" + cNames + cntTag;
    });
    const pickRaw = prompt("🃏 請選擇要鑲嵌【" + cd.name + "】的目標裝備（輸入編號 1 ~ " + groupedCands.length + "）：\n\n" + optLines.join("\n"), "1");
    if (pickRaw === null) return;
    const pickIdx = Math.floor(Number(pickRaw)) - 1;
    if (!Number.isInteger(pickIdx) || pickIdx < 0 || pickIdx >= groupedCands.length) {
      alert("⚠️ 輸入編號無效！");
      return;
    }
    targetEq = groupedCands[pickIdx].rep;
  }


  const eqName = EQ_DB.find(function (x) { return x.id === targetEq.dbId; }).name;
  if (!confirm("🃏 第一次確認：確定要將【" + cd.name + "】鑲嵌進【+" + (targetEq.refine || 0) + " " + eqName + "】嗎？")) return;
  if (!confirm("⚠️ 第二次防呆確認：卡片一旦鑲嵌後，未來拔卡（拆卡）需花費 1 億 Zeny（100,000,000z）！\n確定執行鑲嵌嗎？")) return;
  if (!Array.isArray(targetEq.cards)) targetEq.cards = [];
  targetEq.cards.push(cid);
  state.invCards.splice(cardIdx, 1);
  if (typeof addLog === "function") addLog(activeIdx, "🃏 成功將【" + cd.name + "】鑲嵌進【" + eqName + "】！", "log-drop");
  saveAll();
  renderUI();
};
window._safeSocketCard = window._safeSocketCardPicker;
window._equipSlotFromBankPicker = function (slotKey, slotLabel) {
  try {
    if (typeof state === "undefined" || !Array.isArray(state.chars) || typeof EQ_DB === "undefined") return;
    const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
    const c = state.chars[idx];
    if (!c) return;
    const invEq = Array.isArray(state.invEq) ? state.invEq : [];

    const matchBankSlot = function (dbSlot) {
      if (slotKey === "r_hand") return dbSlot === "weapon";
      if (slotKey === "l_hand") return dbSlot === "shield" || dbSlot === "weapon";
      if (slotKey === "acc1" || slotKey === "acc2") return dbSlot === "acc";
      return dbSlot === slotKey;
    };

    const validList = invEq.filter(function (it) {
      if (!it || !it.dbId) return false;
      const db = EQ_DB.find(function (x) { return x.id === it.dbId; });
      if (!db || !matchBankSlot(db.slot)) return false;
      if (slotKey === "l_hand" && db.slot === "weapon") {
        const is2h = db.hand === "2h" || /雙手|巨劍|拳刃|弓|剛尼爾|三叉戟|毀滅之杖|大巫師|龍息|天龍|風鷹|影武|神匠|電子吉他|薔薇軟鞭/.test(db.name || "");
        if (is2h) return false;
      }
      if (typeof window.checkCharCanEquip === "function") {
        return window.checkCharCanEquip(c, it.dbId).ok;
      }
      return true;
    });

    if (validList.length === 0) {
      alert("⚠️ 共用倉庫中目前沒有符合【" + (slotLabel || slotKey) + "】且【" + c.name + "】可穿戴的裝備！");
      return;
    }

    const grouped = [];
    const grpMap = new Map();
    validList.forEach(function (it) {
      const db = EQ_DB.find(function (x) { return x.id === it.dbId; });
      const eName = db ? db.name : it.dbId;
      const cSig = Array.isArray(it.cards) ? it.cards.join(",") : "";
      const gKey = eName + "|" + (it.refine || 0) + "|" + cSig;
      if (!grpMap.has(gKey)) {
        const entry = { rep: it, db: db, count: 1 };
        grpMap.set(gKey, entry);
        grouped.push(entry);
      } else {
        grpMap.get(gKey).count++;
      }
    });

    const optLines = grouped.map(function (g, i) {
      const it = g.rep, db = g.db;
      const exMeta = (typeof window.NEW_EQUIPS !== "undefined" && window.NEW_EQUIPS[db.name]) || (typeof NORMAL_EQUIPS !== "undefined" && NORMAL_EQUIPS[db.name]) || db;
      const statsArr = [];
      if (db.atk) statsArr.push("ATK+" + db.atk);
      if (db.matk) statsArr.push("MATK+" + db.matk);
      if (db.def) statsArr.push("DEF+" + db.def);
      if (exMeta.hp) statsArr.push("HP+" + exMeta.hp);
      if (exMeta.hit) statsArr.push("HIT+" + exMeta.hit);
      if (exMeta.flee) statsArr.push("FLEE+" + exMeta.flee);
      if (exMeta.crit) statsArr.push("CRIT+" + exMeta.crit);
      statsArr.push("洞:" + (db.slots || 0));

      const cNames = (Array.isArray(it.cards) && it.cards.length > 0)
        ? (" [插卡:" + it.cards.map(function (cid) { return typeof resolveCardMeta === "function" ? resolveCardMeta(cid).name : cid; }).join(",") + "]")
        : "";
      const cntTag = g.count > 1 ? (" × " + g.count + " 件") : "";
      return (i + 1) + ". +" + (it.refine || 0) + " " + db.name + " (" + statsArr.join(" ") + ")" + cNames + cntTag;
    });

    const pickRaw = prompt("🔄 請選擇【" + c.name + "】要穿戴在【" + (slotLabel || slotKey) + "】的合規裝備（輸入編號 1 ~ " + grouped.length + "）：\n\n" + optLines.join("\n"), "1");
    if (pickRaw === null) return;
    const pickIdx = Math.floor(Number(pickRaw)) - 1;
    if (!Number.isInteger(pickIdx) || pickIdx < 0 || pickIdx >= grouped.length) {
      alert("⚠️ 輸入編號無效！");
      return;
    }

    const chosenItem = grouped[pickIdx].rep;
    if (c.equip && c.equip[slotKey] && typeof unequipSlot === "function") {
      unequipSlot(slotKey, true);
    }
    if (typeof equipItem === "function") {
      equipItem(chosenItem.uid);
    }
    const win = document.getElementById("ro-classic-mid-win");
    if (win) win.dataset.lastSig = "";
    if (typeof saveAll === "function") saveAll(true);
    if (typeof renderUI === "function") renderUI();
  } catch (e) {}
};
window._socketEquippedSlot = function (slotKey) {

  try {
    if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
    const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
    const c = state.chars[idx];
    if (!c || !c.equip || !c.equip[slotKey]) return;
    const targetEq = c.equip[slotKey];
    const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === targetEq.dbId; }) : null;
    if (!db || (db.slots || 0) <= 0) {
      alert("⚠️ 此裝備沒有卡片插槽！");
      return;
    }
    if (!Array.isArray(targetEq.cards)) targetEq.cards = [];
    if (targetEq.cards.length >= db.slots) {
      alert("⚠️ 此裝備的卡片插槽已滿（" + targetEq.cards.length + "/" + db.slots + "）！");
      return;
    }

    const invCards = Array.isArray(state.invCards) ? state.invCards : [];
    const groupedCards = [];
    const cardGrpMap = new Map();
    const isHeadSlot = (db.slot === "head_top" || db.slot === "head_mid" || db.slot === "head_low");

    invCards.forEach(function (cid, cIdx) {
      const cd = typeof resolveCardMeta === "function" ? resolveCardMeta(cid) : null;
      if (!cd) return;
      const matchType = (cd.target === db.slot) || (cd.target === "head_top" && isHeadSlot);
      if (!matchType) return;
      const cKey = cd.name || cid;
      if (!cardGrpMap.has(cKey)) {
        const entry = { cid: cid, cd: cd, firstIdx: cIdx, count: 1 };
        cardGrpMap.set(cKey, entry);
        groupedCards.push(entry);
      } else {
        cardGrpMap.get(cKey).count++;
      }
    });

    if (groupedCards.length === 0) {
      alert("⚠️ 共用倉庫中目前沒有適合【" + db.name + "】部位的卡片！");
      return;
    }

    const eqLabel = "+" + (targetEq.refine || 0) + " " + db.name + " (空槽 " + (db.slots - targetEq.cards.length) + "/" + db.slots + ")";
    const optLines = groupedCards.map(function (g, i) {
      const cntTag = g.count > 1 ? (" × " + g.count + " 張") : "";
      return (i + 1) + ". " + g.cd.name + cntTag + " — " + (g.cd.desc || "");
    });
    const pickRaw = prompt("🃏 請選擇要直接鑲嵌進身上【" + eqLabel + "】的卡片（輸入編號 1 ~ " + groupedCards.length + "）：\n\n" + optLines.join("\n"), "1");
    if (pickRaw === null) return;
    const pickIdx = Math.floor(Number(pickRaw)) - 1;
    if (!Number.isInteger(pickIdx) || pickIdx < 0 || pickIdx >= groupedCards.length) {
      alert("⚠️ 輸入編號無效！");
      return;
    }

    const chosen = groupedCards[pickIdx];
    if (!confirm("🃏 第一次確認：確定要將【" + chosen.cd.name + "】直接鑲嵌進【" + c.name + "】穿戴中的【" + eqLabel + "】嗎？")) return;
    if (!confirm("⚠️ 第二次防呆確認：卡片一旦鑲嵌後，未來拔卡（拆卡）需花費 1 億 Zeny（100,000,000z）！\n確定執行鑲嵌嗎？")) return;

    targetEq.cards.push(chosen.cid);
    state.invCards.splice(chosen.firstIdx, 1);
    const win = document.getElementById("ro-classic-mid-win");
    if (win) win.dataset.lastSig = "";
    if (typeof addLog === "function") {
      addLog(idx, "🃏 【" + c.name + "】直接將【" + chosen.cd.name + "】鑲嵌進穿戴中的【" + db.name + "】！", "log-drop");
    }
    if (typeof saveAll === "function") saveAll(true);
    if (typeof renderUI === "function") renderUI();
  } catch (e) {}
};
window._unsocketCards = function (uid) {

const item = state.invEq.find(function (x) { return String(x.uid) === String(uid); });
if (!item || !Array.isArray(item.cards) || item.cards.length === 0) return;
const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === item.dbId; }) : null;
const eqName = "+" + (item.refine || 0) + " " + (db ? db.name : item.dbId);
const fee = 100000000;
if ((state.zeny || 0) < fee) { alert("拔卡費用不足！需要 1 億 Zeny（100,000,000z）。"); return; }
if (!confirm("💎 拔卡（拆卡）確認：\n確定要花費 1 億 Zeny（100,000,000z）將【" + eqName + "】上的 " + item.cards.length + " 張卡片完整拆回倉庫嗎？")) return;
state.zeny -= fee;
item.cards.forEach(function (cid) { state.invCards.push(cid); });
const removedCnt = item.cards.length;
item.cards = [];
if (typeof addLog === "function") addLog(activeIdx, "💎 花費 1 億 Zeny 成功將【" + eqName + "】上的 " + removedCnt + " 張卡片完整拆回倉庫！", "log-sys");
saveAll(); renderUI();
};
window._chooseOdinArmorAttr = function (uidOrSlot, isEquipped) {
  try {
    const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
    const c = state.chars[idx];
    const target = isEquipped ? (c && c.equip && c.equip[uidOrSlot]) : (Array.isArray(state.invEq) ? state.invEq.find(function (x) { return String(x.uid) === String(uidOrSlot); }) : null);
    if (!target) return;
    if (target.odinAttr) { alert("🔒 此件《古代奧丁神鎧》已完成【" + target.odinAttr + " 祝福】附魔，每件僅限選擇一次，無法更改！"); return; }
    const pick = prompt(
      "🏛️ 【古代奧丁神鎧 — 永久神性附魔】\n⚠️ 警告：每件神鎧「只能選擇一次」，確認後將永久鎖定不可更改！\n\n" +
      "請輸入編號 1 ~ 6 選擇要賦予的單一神性屬性：\n" +
      "1. 力量 (STR)：單件 ATK+45/物理技能+6%｜四件套額外 ATK+120/物理技能+12%\n" +
      "2. 敏捷 (AGI)：單件 FLEE+25/攻速-0.05s｜四件套額外 FLEE+45/攻速-0.10s\n" +
      "3. 體質 (VIT)：單件 MaxHP+3500/DEF+20｜四件套額外 MaxHP+12000/DEF+35\n" +
      "4. 智慧 (INT)：單件 MATK+45/魔法技能+6%｜四件套額外 MATK+120/魔法技能+12%\n" +
      "5. 靈巧 (DEX)：單件 HIT+25/遠距+6%｜四件套額外 HIT+45/全傷+12%\n" +
      "6. 幸運 (LUK)：單件 CRIT+12%/暴傷+12%｜四件套額外 CRIT+20%/全傷+12%",
      "1"
    );
    if (pick === null) return;
    const mapIdx = { "1": "STR", "2": "AGI", "3": "VIT", "4": "INT", "5": "DEX", "6": "LUK" };
    const chosenAttr = mapIdx[String(pick).trim()];
    if (!chosenAttr) { alert("⚠️ 請輸入 1 ~ 6 之間的有效數字！"); return; }
    if (!confirm("🔒 最終確認：確定要永久賦予此件《古代奧丁神鎧》【" + chosenAttr + " 祝福】嗎？（確認後不可反悔或重置）")) return;
    target.odinAttr = chosenAttr;
    const win = document.getElementById("ro-classic-mid-win");
    if (win) win.dataset.lastSig = "";
    if (typeof addLog === "function") addLog(idx, "🏛️ 【古代奧丁神鎧】成功覺醒【" + chosenAttr + " 祝福】永久神性屬性！", "log-sys");
    saveAll(true); renderUI();
  } catch (e) {}
};

function getAuthenticCardSetMap() {
  const map = new Map();
  if (typeof window !== "undefined" && Array.isArray(window.RO_SET_DEFS)) {
    window.RO_SET_DEFS.forEach(function (sd) {
      if (!sd || sd.kind !== "card" || !Array.isArray(sd.members)) return;
      sd.members.forEach(function (cn) {
        if (!map.has(cn)) map.set(cn, []);
        map.get(cn).push(sd);
      });
    });
  }
  return map;
}

const SET_CORE_CARDS = new Set([
  "海葵卡片", "邪骸礦工卡片", "米洛斯卡片", "幽靈劍士卡片", "深淵騎士卡片", "虎蜥人卡片", "邪骸浪人卡片",
  "鐘怪卡片", "古鐘魔卡片", "鐘塔守護者卡片", "闇神官卡片", "飛行魔書卡片", "獸人戰士長卡片", "吸血蝙蝠卡片",
  "邪骸弓箭手卡片", "鴞裊男爵卡片", "鴞裊首領卡片", "犬妖弓箭手卡片", "石像怪卡片", "豹貓卡片", "巡禮者卡片",
  "邪骸戰俘卡片", "狂暴殭屍卡片", "瑞比歐卡片", "黑狐卡片", "單眼蟲卡片", "狂暴邪骸士兵卡片",
  "黑蛇卡片", "白幽靈卡片", "邪骸士兵卡片", "忍蜥卡片", "小丑卡片",
  "拉鍊熊卡片", "甜餅人卡片", "邪惡禮盒卡片", "小惡魔卡片", "三頭龍卡片",
  "艾勒梅斯卡片", "迪文卡片", "凱特莉娜卡片", "瑪嘉雷特卡片", "哈沃得卡片",
  "果樹龜卡片", "銀月魔女卡片", "苗娃佩瑞絲卡片", "米雅畢卡片", "血蝴蝶卡片",
  "刺尾蜻蜓卡片", "鱷魚人卡片", "猴桃木卡片", "紙妖卡片", "狂暴野貓卡片",
  "火忍西怒畢卡片", "小花豹卡片", "奈吉鳥卡片", "兔斯拉卡片", "阿克坦卡片",
  "廢鐵暖爐卡片", "希爾隊長卡片", "赤焰小惡魔卡片", "七彩大嘴鳥卡片", "萬聖魔卡片", "南瓜魂卡片"
]);

function getNpcEquipBasePrice(db) {
  if (!db) return 5000;
  const idxInShop = SHOP_NAMES.findIndex(function (n) { return n.startsWith(db.name); });
  if (idxInShop >= 0 && SHOP_PRICES[idxInShop]) return SHOP_PRICES[idxInShop];
  const roSp = (typeof window.getROEquipSpecByName === "function") ? window.getROEquipSpecByName(db.name) : null;
  const reqLv = (roSp && roSp.reqLv) || db.reqLv || 1;
  const power = (db.atk || 0) + (db.matk || 0) + (db.def || 0) * 3 + (db.slots || 0) * 15;
  if (reqLv >= 140 || /天龍|龍息|帝國|星辰|元素支配|風鷹|天籟|幻夢|影武|深淵|樞機|聖裁|神匠|生物賢者|奧丁|戰死者|墮落天使|古代奧丁|尼芙菲姆|次元裂縫|亡者之主|達納托斯|混沌巴風特/.test(db.name || "")) {
    return Math.max(8500000, power * 28000);
  }
  if (reqLv >= 95 || /盧恩頭冠|熾天使花冠|暴徒領巾|時光|赤焰小惡魔|紫電|恰克蘭/.test(db.name || "")) {
    return Math.max(1800000, power * 9500);
  }
  if ((roSp && roSp.reqRebirth) || reqLv >= 65) {
    return Math.max(180000, power * 1800);
  }
  return Math.max(6000, power * 450);
}

function calcCumulativeRefineCost(baseEqPrice, refLv) {
  let total = baseEqPrice;
  const unitCosts = new Array(75000, 350000, 1600000, 7200000, 39000000, 244000000);
  const expTries = new Array(1.0, 1.25, 1.67, 3.2, 4.5, 12.0);


  for (let lv = 1; lv <= refLv; lv++) {
    const fee = lv * 500;
    let tierIdx = 0;
    if (lv <= 10) tierIdx = 0;
    else if (lv <= 15) tierIdx = 1;
    else if (lv <= 20) tierIdx = 2;
    else if (lv <= 25) tierIdx = 3;
    else if (lv <= 30) tierIdx = 4;
    else tierIdx = 5;
    total += fee + unitCosts[tierIdx] * expTries[tierIdx];
  }
  return Math.floor(total);
}
function rollAuctionRefineLv() {
  const r = Math.random() * 100;
  if (r < 45) return 0;
  if (r < 75) return 1 + Math.floor(Math.random() * 4);   // +1 ~ +4 安定精煉
  if (r < 90) return 5 + Math.floor(Math.random() * 6);   // +5 ~ +10 中高精煉
  if (r < 97) return 11 + Math.floor(Math.random() * 5);  // +11 ~ +15 高階濃縮精煉
  return 16 + Math.floor(Math.random() * 5);              // +16 ~ +20 頂級神裝精煉
}

function generateVAuctionItems() {
  const items = [];
  const eqPool = (typeof EQ_DB !== "undefined" && Array.isArray(EQ_DB)) ? EQ_DB : [];
  const cardPool = (typeof CARD_DB !== "undefined" && Array.isArray(CARD_DB)) ? CARD_DB : [];
  const normalCards = [], setCards = [], mvpCards = [];
  cardPool.forEach(function (cd) {
    const sumStat = (cd.atk || 0) + (cd.matk || 0) + (cd.def || 0) * 2;
    if (cd.name.includes("MVP") || sumStat >= 160 || ["黃金蟲卡片", "巴風特卡片", "海盜之王卡片", "蟻后卡片", "俄塞里斯卡片", "法老王卡片", "卡崙卡片", "德古拉男爵卡片", "血腥騎士卡片", "迷幻之王卡片", "迪塔勒泰晤勒卡片", "伊夫利特卡片", "月夜貓卡片", "獸人英雄卡片", "獸人酋長卡片", "阿蒙拉卡片", "黑暗之王卡片", "雙子星-S58卡片", "黑蛇王卡片", "怨靈武士卡片", "死靈騎士卡片", "白素貞卡片", "RSX-0806卡片", "貝思波卡片", "冰暴騎士卡片", "齊爾-D-01卡片", "別西卜卡片", "絕望之神夢羅克卡片", "波伊塔塔卡片", "博依塔塔卡片", "失落之龍卡片", "女王甲蟲卡片", "星界之王納格法爾卡片", "烏龜將軍卡片", "憤怒月夜貓卡片", "覺醒冰暴騎士卡片", "毀滅夢羅克幼體卡片", "閃亮泰迪熊卡片", "德古拉伯爵卡片", "耶夢加得卡片"].includes(cd.name)) {

      mvpCards.push(cd);
    } else if (SET_CORE_CARDS.has(cd.name) || sumStat >= 55) {
      setCards.push(cd);
    } else {
      normalCards.push(cd);
    }
  });
  const oreDefs = [
    { key: "ori", name: "神之金屬", baseUnit: 75000, w: 23 },
    { key: "elu", name: "鋁", baseUnit: 60000, w: 22 },
    { key: "concOri1", name: "1階 濃縮神之金屬", baseUnit: 350000, w: 10 },
    { key: "concElu1", name: "1階 濃縮鋁", baseUnit: 290000, w: 10 },
    { key: "concOri2", name: "2階 濃縮強神之金屬", baseUnit: 1600000, w: 8 },
    { key: "concElu2", name: "2階 濃縮強鋁", baseUnit: 1360000, w: 7 },
    { key: "concOri3", name: "3階 濃縮神之金屬", baseUnit: 7200000, w: 5 },
    { key: "concElu3", name: "3階 濃縮鋁", baseUnit: 6240000, w: 5 },
    { key: "concOri4", name: "4階 濃縮神之金屬", baseUnit: 39000000, w: 3 },
    { key: "concElu4", name: "4階 濃縮鋁", baseUnit: 34200000, w: 3 },
    { key: "concOri5", name: "5階 濃縮神之金屬", baseUnit: 244000000, w: 2 },
    { key: "concElu5", name: "5階 濃縮鋁", baseUnit: 215200000, w: 2 }
  ];
  for (let i = 0; i < 300; i++) {
    const uid = "auc_" + Date.now() + "_" + i + "_" + Math.floor(Math.random() * 9999);
    if (i < 150 && eqPool.length > 0) {
      const eq = eqPool[Math.floor(Math.random() * eqPool.length)];
      const ref = rollAuctionRefineLv();
      const baseP = getNpcEquipBasePrice(eq);
   
      let price = 0;
      if (ref === 0) {
        const discMult = 0.50 + Math.random() * 0.40;
        price = Math.max(250, Math.floor(baseP * discMult * 0.5));
      } else {
        const buildCost = calcCumulativeRefineCost(baseP, ref);
        const rareMult = +(3.0 + Math.random() * 7.0).toFixed(2);
        price = Math.floor(buildCost * rareMult * 0.5);
      }

      items.push({ id: uid, kind: "eq", dbId: eq.id, name: "+" + ref + " " + eq.name, refine: ref, qty: 1, unitPrice: price, desc: "ATK:" + (eq.atk || 0) + " MATK:" + (eq.matk || 0) + " DEF:" + (eq.def || 0) + " 洞:" + (eq.slots || 0) });
    } else if (i < 225 && cardPool.length > 0) {
      const rc = Math.random() * 100;
      let poolPick = normalCards;
      let tierTag = "一般卡";
      let minP = 100000, maxP = 600000;
      if (rc >= 95 && mvpCards.length > 0) { poolPick = mvpCards; tierTag = "👑MVP神卡"; minP = 30000000; maxP = 150000000; }
      else if (rc >= 68 && setCards.length > 0) { poolPick = setCards; tierTag = "🔥高階進階卡"; minP = 2500000; maxP = 18000000; }
      if (poolPick.length === 0) poolPick = cardPool;
      const cd = poolPick[Math.floor(Math.random() * poolPick.length)];
      const authSetMap = getAuthenticCardSetMap();
      if (tierTag !== "👑MVP神卡" && (authSetMap.has(cd.name) || (cd.desc && cd.desc.includes("正版套裝")))) {
        tierTag = "✨正版套卡";
      }
      const price = Math.floor((minP + Math.random() * (maxP - minP)) * 0.5);
      items.push({ id: uid, kind: "card", cardId: cd.id, name: cd.name, tierTag: tierTag, qty: 1, unitPrice: price, desc: cd.desc || "卡片" });

    } else {
      let rW = Math.random() * 100, chosen = oreDefs[0];
      for (let j = 0; j < oreDefs.length; j++) {
        if (rW < oreDefs[j].w) { chosen = oreDefs[j]; break; }
        rW -= oreDefs[j].w;
      }
      const qty = 1 + Math.floor(Math.random() * 100);
      const mult = 0.70 + Math.random() * 0.60;
      const uPrice = Math.max(500, Math.floor(chosen.baseUnit * mult * 0.5));


      const pctDiff = Math.round((mult - 1) * 100);
      const tag = pctDiff <= 0 ? ("比基準便宜 " + Math.abs(pctDiff) + "%") : ("市場搶手 +" + pctDiff + "%");
      items.push({ id: uid, kind: "ore", oreKey: chosen.key, name: chosen.name, qty: qty, unitPrice: uPrice, desc: "單顆價格波動：" + tag + "（支援單買 1 顆或全包）" });
    }
  }
  return items;
}

function ensureVAuctionState() {
  if (typeof state === "undefined") return;
  const now = Date.now();
  const d = new Date(now);
  const todayStr = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  if (!state.vAuction || state.vAuction.dateStr !== todayStr || !Array.isArray(state.vAuction.items)) {
    state.vAuction = { dateStr: todayStr, lastDecayTs: now, items: generateVAuctionItems() };
    if (typeof saveAll === "function") saveAll();
  } else {
    state.vAuction.items.forEach(function (it) {
      if (it && it.kind === "card" && typeof CARD_DB !== "undefined") {
        const latestCd = CARD_DB.find(function (x) { return x.id === it.cardId || x.name === it.name; });
        if (latestCd && latestCd.desc) it.desc = latestCd.desc;
      }
    });
    const elapsedHrs = Math.floor((now - (state.vAuction.lastDecayTs || now)) / 3600000);

    if (elapsedHrs >= 1 && state.vAuction.items.length > 0) {
      let totalRemove = 0;
      for (let h = 0; h < elapsedHrs; h++) {
        totalRemove += 8 + Math.floor(Math.random() * 8);
      }
      const removeCnt = Math.min(state.vAuction.items.length, totalRemove);
      for (let k = 0; k < removeCnt; k++) {
        state.vAuction.items.splice(Math.floor(Math.random() * state.vAuction.items.length), 1);
      }
      state.vAuction.lastDecayTs = (state.vAuction.lastDecayTs || now) + elapsedHrs * 3600000;
      if (typeof saveAll === "function") saveAll();
    }
  }

}

let curAucTab = "buy", curAucFilter = "all", curAucSlotFilter = "all", curAucJobFilter = "all", curAucCardSlotFilter = "all";
let curAucOnlyWearable = false, curAucSort = "none", curAucKw = "", aucComposing = false;

const CARD_SLOT_FILTER_DEFS = [
  ["all", "全部位"],
  ["weapon", "⚔️ 武器卡"],
  ["shield", "🛡️ 盾牌卡"],
  ["head_top", "🎩 頭飾卡"],
  ["armor", "👕 鎧甲卡"],
  ["garment", "🧣 披肩卡"],
  ["shoes", "👢 鞋子卡"],
  ["acc", "💍 飾品卡"],
  ["set", "✨ 套卡"]
];


const WEAPON_TYPE_FILTER_DEFS = [
  ["all", "全武器"],
  ["dagger", "短劍"],
  ["sword1", "單手劍"],
  ["sword2", "雙手劍"],
  ["spear", "長矛"],
  ["axe", "斧頭"],
  ["mace", "鈍器"],
  ["staff", "法杖"],
  ["book", "魔導書"],
  ["bow", "弓"],
  ["katar", "拳刃"],
  ["knuckle", "拳套"],
  ["music", "樂器/鞭"]
];

function getCardTargetSlotKey(cd) {
  if (!cd) return "weapon";
  if (cd.target) return cd.target === "head" ? "head_top" : cd.target;
  const d = String(cd.desc || "");
  if (d.startsWith("盾牌")) return "shield";
  if (d.startsWith("頭飾") || d.startsWith("頭上")) return "head_top";
  if (d.startsWith("鎧甲")) return "armor";
  if (d.startsWith("披肩")) return "garment";
  if (d.startsWith("鞋子")) return "shoes";
  if (d.startsWith("飾品")) return "acc";
  return "weapon";
}

function getWeaponSubTypeKey(db) {
  if (!db) return "all";
  const n = String(db.name || "");
  const is2h = db.hand === "2h";
  if (/拳刃|卡塔/.test(n)) return "katar";
  if (/拳套|指虎|虎爪/.test(n)) return "knuckle";
  if (/短劍|短錐|匕首/.test(n)) return "dagger";
  if (/矛|槍|戟|三叉戟/.test(n)) return "spear";
  if (/斧/.test(n)) return "axe";
  if (/弓|弩/.test(n)) return "bow";
  if (/杖/.test(n)) return "staff";
  if (/日記|書|法典/.test(n)) return "book";
  if (/琴|吉他|鞭/.test(n)) return "music";
  if (/錘|鎚|棒|權杖/.test(n) && !/聖杖/.test(n)) return "mace";
  if (/劍|刀/.test(n)) return is2h ? "sword2" : "sword1";
  return "mace";
}


window.toggleVAuctionModal = function () {
  const modal = document.getElementById("ro-vauction-modal");
  if (!modal) return;
  if (modal.style.display === "none") { ensureVAuctionState(); renderVAuctionModal(false); modal.style.display = "block"; }
  else { modal.style.display = "none"; }
};

window._manualRefreshVAuction = function () {
  if (typeof state === "undefined") return;
  if ((state.zeny || 0) < 100000) { alert("手動刷新拍賣場需要 100,000 Zeny！"); return; }
  state.zeny -= 100000;
  const now = Date.now(), d = new Date(now);
  state.vAuction = { dateStr: d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(), lastDecayTs: now, items: generateVAuctionItems() };
  if (typeof addLog === "function") addLog(activeIdx, "🏛️ 花費 100,000z 手動刷新了【虛擬拍賣場】300 項新商品！", "log-sys");
  if (typeof saveAll === "function") saveAll();
  renderVAuctionModal(false);

};

window._buyVAuctionItem = function (itemId, buyQty) {
  ensureVAuctionState();
  const list = state.vAuction.items, idx = list.findIndex(function (x) { return x.id === itemId; });
  if (idx === -1) return;
  const it = list[idx], actualQty = Math.min(it.qty, buyQty), totalCost = it.unitPrice * actualQty;
  if ((state.zeny || 0) < totalCost) { alert("Zeny 不足！需要 " + totalCost.toLocaleString() + " Zeny。"); return; }
  state.zeny -= totalCost;
  if (it.kind === "eq") {
    const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
    state.invEq.push({ uid: newUid, dbId: it.dbId, refine: it.refine, cards: [] });
  } else if (it.kind === "card") state.invCards.push(it.cardId);
  else if (it.kind === "ore") state[it.oreKey] = (state[it.oreKey] || 0) + actualQty;
  it.qty -= actualQty;
  if (it.qty <= 0) list.splice(idx, 1);
  if (typeof addLog === "function") addLog(activeIdx, "🏛️ 從虛擬拍賣場購得【" + it.name + "】×" + actualQty + "（-" + totalCost.toLocaleString() + "z）！", "log-drop");
  if (typeof saveAll === "function") saveAll();
  if (typeof renderUI === "function") renderUI();
  renderVAuctionModal(true);
};
function getBuyingStoreBonusInfo() {
  if (typeof state === "undefined" || !Array.isArray(state.chars)) return { hasStore: false, smithLv: 0, mult: 1.0 };
  const hasStore = state.chars.some(function (c) { return c && c.skills && (c.skills.buying_store || 0) > 0; });
  let smithLv = 0;
  state.chars.forEach(function (c) { if (c && c.skills && (c.skills.smith_forging || 0) > smithLv) smithLv = c.skills.smith_forging; });
  return { hasStore: hasStore, smithLv: smithLv, mult: 1.25 + (hasStore ? 0.25 : 0) + smithLv * 0.05 };
}

function getDailyBuyingItemFluct(itemKey) {
  const dateSeed = (typeof state !== "undefined" && state.vAuction && state.vAuction.dateStr) ? state.vAuction.dateStr : new Date().toDateString();
  const refreshSeed = (typeof state !== "undefined" && state.vAuction && state.vAuction.lastDecayTs) ? String(state.vAuction.lastDecayTs) : "0";
  const str = dateSeed + "|" + refreshSeed + "|" + String(itemKey || "");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u = (h >>> 0) / 4294967296;
  const mult = +(0.75 + u * 0.60).toFixed(2);
  const diffPct = Math.round((mult - 1) * 100);
  let tag = "⚖️ 平盤 0%";
  let color = "#93c5fd";
  if (diffPct >= 15) {
    tag = "🔥 高價搶購 +" + diffPct + "%";
    color = "#f472b6";
  } else if (diffPct > 0) {
    tag = "📈 小幅上漲 +" + diffPct + "%";
    color = "#4ade80";
  } else if (diffPct < 0) {
    tag = "📉 今日偏低 " + diffPct + "%";
    color = "#94a3b8";
  }
  return { mult: mult, diffPct: diffPct, tag: tag, color: color };
}

window._sellToVirtualPlayer = function (kind, keyOrUid, qty) {
  const info = getBuyingStoreBonusInfo();
  if (!info.hasStore) { alert("隊伍中必須有習得商人技能《開設採購商店》的角色，才能高價賣給虛擬玩家！"); return; }
  if (kind === "eq") {
    const idx = state.invEq.findIndex(function (x) { return String(x.uid) === String(keyOrUid); });
    if (idx === -1) return;
    const it = state.invEq[idx], db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
    const rawName = db ? db.name : String(it.dbId || "").replace(/^(ex_|norm_|shop_)/, "");
    const baseP = getNpcEquipBasePrice(db);
    const fluct = getDailyBuyingItemFluct("eq|" + rawName + "|" + (it.refine || 0));
    const sellPrice = Math.floor(((it.refine || 0) > 0 ? calcCumulativeRefineCost(baseP, it.refine) : baseP) * info.mult * fluct.mult);
    const eqName = "+" + (it.refine || 0) + " " + rawName;
    if (!confirm("💰 確定要將【" + eqName + "】以今日行情 " + sellPrice.toLocaleString() + " Zeny（" + fluct.tag + "）賣給虛擬玩家嗎？")) return;
    state.invEq.splice(idx, 1); state.zeny = (state.zeny || 0) + sellPrice;
    if (typeof addLog === "function") addLog(activeIdx, "💰 透過《開設採購商店》將【" + eqName + "】賣給虛擬玩家（" + fluct.tag + "），獲得 +" + sellPrice.toLocaleString() + " Zeny！", "log-drop");
  } else if (kind === "card") {
    const cIdx = Number(keyOrUid), cd = resolveCardMeta(state.invCards[cIdx]);
    if (!cd) return;
    const sumStat = (cd.atk || 0) + (cd.matk || 0) + (cd.def || 0) * 2;
    const baseCardVal = cd.name.includes("MVP") || sumStat >= 160 ? 25000000 : (SET_CORE_CARDS.has(cd.name) || sumStat >= 55 ? 3500000 : 250000);
    const fluct = getDailyBuyingItemFluct("card|" + cd.name);
    const sellPrice = Math.floor(baseCardVal * (1.25 + (info.hasStore ? 0.25 : 0)) * fluct.mult);
    if (!confirm("🃏 確定要將【" + cd.name + "】以今日行情 " + sellPrice.toLocaleString() + " Zeny（" + fluct.tag + "）賣給虛擬玩家嗎？")) return;
    state.invCards.splice(cIdx, 1); state.zeny = (state.zeny || 0) + sellPrice;
    if (typeof addLog === "function") addLog(activeIdx, "🃏 將稀有【" + cd.name + "】賣給虛擬玩家（" + fluct.tag + "），獲得 +" + sellPrice.toLocaleString() + " Zeny！", "log-drop");
  } else if (kind === "ore") {
    const oreMap = { ori: { name: "神之金屬", base: 75000 }, elu: { name: "鋁", base: 60000 }, concOri1: { name: "1階 濃縮神之金屬", base: 350000 }, concElu1: { name: "1階 濃縮鋁", base: 290000 }, concOri2: { name: "2階 濃縮強神之金屬", base: 1600000 }, concElu2: { name: "2階 濃縮強鋁", base: 1360000 }, concOri3: { name: "3階 濃縮神之金屬", base: 7200000 }, concElu3: { name: "3階 濃縮鋁", base: 6240000 }, concOri4: { name: "4階 濃縮神之金屬", base: 39000000 }, concElu4: { name: "4階 濃縮鋁", base: 34200000 }, concOri5: { name: "5階 濃縮神之金屬", base: 244000000 }, concElu5: { name: "5階 濃縮鋁", base: 215200000 } };
    const om = oreMap[keyOrUid];
    if (!om || (state[keyOrUid] || 0) < qty) return;
    const fluct = getDailyBuyingItemFluct("ore|" + keyOrUid);
    const unitSell = Math.floor(om.base * 1.45 * fluct.mult);
    const sellPrice = unitSell * qty;
    state[keyOrUid] -= qty; state.zeny = (state.zeny || 0) + sellPrice;
    if (typeof addLog === "function") addLog(activeIdx, "💎 將【" + om.name + "】×" + qty + " 賣給虛擬玩家（" + fluct.tag + "），獲得 +" + sellPrice.toLocaleString() + " Zeny！", "log-drop");
  }
  if (typeof saveAll === "function") saveAll();
  if (typeof renderUI === "function") renderUI();
  renderVAuctionModal(true);
};

function getAucEquipFullMeta(dbId, rawItemName) {
  const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === dbId; }) : null;
  const rawName = (db && db.name) || String(rawItemName || "").replace(/^\+\d+\s*/, "").replace(/^(ex_|norm_|shop_)/, "");
  let slotKey = (db && db.slot) || "";
  if (!slotKey) {
    if (/盾/.test(rawName)) slotKey = "shield";
    else if (/頭冠|帽|頭飾|頭巾|頭盔|角冠/.test(rawName)) slotKey = "head_top";
    else if (/花冠|耳飾|翅膀|防風鏡|望遠鏡/.test(rawName)) slotKey = "head_mid";
    else if (/領巾|面罩|口罩|卷軸|咬花/.test(rawName)) slotKey = "head_low";
    else if (/甲|外袍|襯衣|聖職之衣/.test(rawName)) slotKey = "armor";
    else if (/披肩|斗篷|圍巾|披風/.test(rawName)) slotKey = "garment";
    else if (/靴/.test(rawName)) slotKey = "shoes";
    else if (/戒|髮夾|別針|徽章/.test(rawName)) slotKey = "acc";
    else slotKey = "weapon";
  }
  const slotMap = { weapon: "武器", shield: "盾牌", head_top: "頭上", head_mid: "頭中", head_low: "頭下", armor: "鎧甲", garment: "披肩", shoes: "鞋子", acc: "飾品" };
  const is2h = (db && db.hand === "2h") || /雙手|巨劍|拳刃|剛尼爾|三叉戟|毀滅之杖|大巫師|龍息|天龍|風鷹|影武|神匠|電子吉他|薔薇軟鞭/.test(rawName);
  const slotTxt = (slotMap[slotKey] || slotKey) + (slotKey === "weapon" ? (is2h ? "·雙手" : "·單手") : "");
  const roSpec = (typeof window.getROEquipSpecByName === "function") ? window.getROEquipSpecByName(rawName) : null;
  const jobTxt = roSpec ? roSpec.label : "全職業通用";
  const reqTxt = roSpec ? ("需 Base Lv." + (roSpec.reqLv || 1) + (roSpec.reqRebirth ? " ＋ 華爾基里轉生" : (roSpec.reqTier ? (" ＋ " + roSpec.reqTier + "轉") : ""))) : "無特殊限制";
  return { db: db, rawName: rawName, slotKey: slotKey, roSpec: roSpec, line: "部位：" + slotTxt + " ｜ 適用職業：" + jobTxt + " ｜ 限制：" + reqTxt };
}
function matchAucSlotFilter(slotKey, filterKey) {
  if (filterKey === "all") return true;
  if (filterKey === "head") return slotKey === "head_top" || slotKey === "head_mid" || slotKey === "head_low";
  return slotKey === filterKey;
}

function matchAucJobFam(meta, famKey) {
  if (famKey === "all" || !meta.roSpec) return true;
  const sp = meta.roSpec;
  if (Array.isArray(sp.fams)) return sp.fams.includes(famKey);
  if (Array.isArray(sp.jobs)) {
    const famPrefixes = {
      novice: ["novice", "super_novice", "hyper_novice"],
      sword: ["swordman", "knight", "crusader", "lord_knight", "paladin", "rune_knight", "royal_guard", "dragon_knight", "imperial_guard"],
      mage: ["mage", "wizard", "sage", "high_wizard", "professor", "warlock", "sorcerer", "arch_mage", "elemental_master"],
      archer: ["archer", "hunter", "bard", "dancer", "sniper", "clown", "gypsy", "ranger", "minstrel", "wanderer", "windhawk", "troubadour", "trouvere"],
      acolyte: ["acolyte", "priest", "monk", "high_priest", "champion", "arch_bishop", "sura", "cardinal", "inquisitor"],
      thief: ["thief", "assassin", "rogue", "assassin_cross", "stalker", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"],
      merchant: ["merchant", "blacksmith", "alchemist", "whitesmith", "creator", "mechanic", "genetic", "meister", "biolo"]
    };
    return sp.jobs.some(function (j) { return (famPrefixes[famKey] || []).includes(j); });
  }
  return true;
}

function renderVAuctionModal(onlyBody) {
  const modal = document.getElementById("ro-vauction-modal");
  if (!modal || typeof state === "undefined") return;
  ensureVAuctionState();

  if (!onlyBody || !document.getElementById("ro-auc-body-wrap")) {
    modal.innerHTML = "";
    const head = mk("div", "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #d97706;padding-bottom:8px;margin-bottom:8px;");
    head.appendChild(mk("h3", "margin:0;color:#fbbf24;", "🏛️ 虛擬拍賣場（每日 00:00 統一重置｜每小時隨機售出 8~15 項）"));
    const closeBtn = mk("button", "background:#c0392b;", "✖ 關閉");
    closeBtn.onclick = window.toggleVAuctionModal;
    head.appendChild(closeBtn);
    modal.appendChild(head);

    const topBar = mk("div", "display:flex;justify-content:space-between;align-items:center;background:#1f2937;padding:6px 8px;border-radius:5px;margin-bottom:8px;font-size:12px;");
    topBar.appendChild(mk("span", "color:#facc15;font-weight:bold;", "持有 Zeny: " + (state.zeny || 0).toLocaleString() + " z ｜ 場上剩餘：" + state.vAuction.items.length + " 項"));
    const refBtn = mk("button", "background:#2563eb;border-color:#60a5fa;font-size:11px;", "🔄 手動刷新 (100,000z)");
    refBtn.onclick = window._manualRefreshVAuction;
    topBar.appendChild(refBtn);
    modal.appendChild(topBar);

    const modeBar = mk("div", "display:flex;gap:6px;margin-bottom:8px;");
    const bBuy = mk("button", "flex:1;padding:6px;font-weight:bold;background:" + (curAucTab === "buy" ? "#d97706" : "#374151") + ";", "🛒 瀏覽競標區（購買虛擬玩家上架物）");
    const bSell = mk("button", "flex:1;padding:6px;font-weight:bold;background:" + (curAucTab === "sell" ? "#059669" : "#374151") + ";", "💰 採購收購區（高價賣給虛擬玩家）");
    bBuy.onclick = function () { curAucTab = "buy"; renderVAuctionModal(false); };
    bSell.onclick = function () { curAucTab = "sell"; renderVAuctionModal(false); };
    modeBar.append(bBuy, bSell);
    modal.appendChild(modeBar);

    const fBar = mk("div", "display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;align-items:center;");
    [["all", "全部"], ["eq", "⚔️ 武器/防具"], ["card", "🃏 卡片"], ["ore", "💎 精煉礦石"]].forEach(function (pair) {
      const fb = mk("button", "font-size:11px;padding:3px 8px;font-weight:bold;background:" + (curAucFilter === pair[0] ? "#2563eb" : "#1e293b") + ";border:1px solid " + (curAucFilter === pair[0] ? "#60a5fa" : "#475569") + ";", pair[1]);
      fb.onclick = function () {
        curAucFilter = pair[0];
        if (curAucFilter !== "card") curAucCardSlotFilter = "all";
        if (curAucFilter === "card" || curAucFilter === "ore") {
          curAucSlotFilter = "all";
          curAucJobFilter = "all";
          curAucOnlyWearable = false;
        }
        renderVAuctionModal(false);
      };

      fBar.appendChild(fb);
    });


    const sortSel = mk("select", "margin-left:auto;padding:3px 6px;font-size:11px;border-radius:4px;font-weight:bold;background:#0f172a;border:1px solid #f59e0b;color:#facc15;cursor:pointer;");
    [["none", "🔃 預設順序"], ["price_asc", "🪙 價格低 ➔ 高"], ["price_desc", "💎 價格高 ➔ 低"], ["ref_desc", "🔥 精煉高 ➔ 低"]].forEach(function (sp) {
      const o = document.createElement("option"); o.value = sp[0]; o.textContent = sp[1];
      if (curAucSort === sp[0]) o.selected = true;
      sortSel.appendChild(o);
    });
    sortSel.onchange = function () { curAucSort = sortSel.value; renderVAuctionModal(true); };
    fBar.appendChild(sortSel);
    modal.appendChild(fBar);
    if (curAucFilter === "all" || curAucFilter === "eq") {
      const subBar = mk("div", "display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;padding:5px;background:#0f172a;border:1px solid #334155;border-radius:5px;align-items:center;");
      [["all", "全部位"], ["weapon", "武器"], ["shield", "盾牌"], ["head", "頭飾"], ["armor", "鎧甲"], ["garment", "披肩"], ["shoes", "鞋子"], ["acc", "飾品"]].forEach(function (sp) {
        const active = curAucSlotFilter === sp[0];
        const sb = mk("button", "font-size:10px;padding:2px 6px;border-radius:3px;background:" + (active ? "#0284c7" : "#1e293b") + ";border:1px solid " + (active ? "#38bdf8" : "#334155") + ";color:" + (active ? "#fff" : "#cbd5e1") + ";", sp[1]);
        sb.onclick = function () { curAucSlotFilter = sp[0]; renderVAuctionModal(false); };
        subBar.appendChild(sb);
      });

      const jobSel = mk("select", "margin-left:auto;padding:2px 5px;font-size:11px;border-radius:4px;background:#1e293b;border:1px solid #475569;color:#93c5fd;");
      [["all", "👥 全部職業系"], ["sword", "⚔️ 劍士/騎士/十字軍"], ["mage", "🧙 魔法師/巫師/賢者"], ["archer", "🏹 弓箭手/獵人/詩舞"], ["acolyte", "✝️ 服事/祭司/武道家"], ["thief", "🗡️ 盜賊/刺客/流氓"], ["merchant", "⚒️ 商人/鐵匠/鍊金"], ["novice", "🌱 初心者系"]].forEach(function (jp) {
        const o = document.createElement("option"); o.value = jp[0]; o.textContent = jp[1];
        if (curAucJobFilter === jp[0]) o.selected = true;
        jobSel.appendChild(o);
      });
      jobSel.onchange = function () { curAucJobFilter = jobSel.value; renderVAuctionModal(true); };
      subBar.appendChild(jobSel);

      const wearLbl = mk("label", "display:inline-flex;align-items:center;gap:3px;font-size:11px;color:#4ade80;cursor:pointer;margin-left:4px;");
      const wearChk = document.createElement("input"); wearChk.type = "checkbox"; wearChk.checked = !!curAucOnlyWearable;
      wearChk.onchange = function () { curAucOnlyWearable = wearChk.checked; renderVAuctionModal(true); };
      wearLbl.append(wearChk, mk("span", "", "只看當前角色可穿"));
      subBar.appendChild(wearLbl);
      modal.appendChild(subBar);
    }

    if (curAucFilter === "card") {
      const cardSubBar = mk("div", "display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;padding:5px;background:#0f172a;border:1px solid #334155;border-radius:5px;align-items:center;");
      CARD_SLOT_FILTER_DEFS.forEach(function (cp) {
        const active = curAucCardSlotFilter === cp[0];
        const cb = mk("button", "font-size:10px;padding:2px 7px;border-radius:3px;font-weight:bold;background:" + (active ? "#b45309" : "#1e293b") + ";border:1px solid " + (active ? "#fbbf24" : "#334155") + ";color:" + (active ? "#fff" : "#cbd5e1") + ";", cp[1]);
        cb.onclick = function () { curAucCardSlotFilter = cp[0]; renderVAuctionModal(false); };
        cardSubBar.appendChild(cb);
      });
      modal.appendChild(cardSubBar);
    }

    const sBar = mk("div", "display:flex;gap:6px;margin-bottom:8px;");

    const sInp = mk("input", "flex:1;padding:5px 8px;background:#1e293b;border:1px solid #475569;color:#fff;border-radius:4px;font-size:12px;");
    sInp.type = "text"; sInp.value = curAucKw; sInp.placeholder = "🔍 輸入裝備名、卡片名、礦石、職業或屬性搜尋...";
    sInp.addEventListener("compositionstart", function () { aucComposing = true; });
    sInp.addEventListener("compositionend", function () { aucComposing = false; curAucKw = sInp.value; renderVAuctionModal(true); });
    sInp.addEventListener("input", function () { if (!aucComposing) { curAucKw = sInp.value; renderVAuctionModal(true); } });
    const clrB = mk("button", "background:#475569;font-size:11px;", "清除");
    clrB.onclick = function () { curAucKw = ""; sInp.value = ""; renderVAuctionModal(true); sInp.focus(); };
    sBar.append(sInp, clrB);
    modal.appendChild(sBar);

    const bodyWrap = mk("div"); bodyWrap.id = "ro-auc-body-wrap";
    modal.appendChild(bodyWrap);
  }

  const body = document.getElementById("ro-auc-body-wrap");
  if (!body) return;
  body.innerHTML = "";
  const kw = (curAucKw || "").trim().toLowerCase();
  const curChar = Array.isArray(state.chars) ? state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0] : null;

  if (curAucTab === "buy") {
    let list = state.vAuction.items.filter(function (it) {
      if (curAucFilter !== "all" && it.kind !== curAucFilter) return false;
      if (it.kind === "eq") {
        const meta = getAucEquipFullMeta(it.dbId, it.name);
        if (!matchAucSlotFilter(meta.slotKey, curAucSlotFilter) || !matchAucJobFam(meta, curAucJobFilter)) return false;
        if (curAucOnlyWearable && curChar && typeof window.checkCharCanEquip === "function" && !window.checkCharCanEquip(curChar, it.dbId).ok) return false;
        if (kw && !(it.name + " " + meta.line + " " + (it.desc || "")).toLowerCase().includes(kw)) return false;
      } else if (it.kind === "card") {
        if (curAucFilter === "all" && (curAucSlotFilter !== "all" || curAucJobFilter !== "all" || curAucOnlyWearable)) return false;
        const cdMeta = typeof resolveCardMeta === "function" ? resolveCardMeta(it.cardId || it.name) : null;
        if (curAucFilter === "card" && curAucCardSlotFilter !== "all") {
          if (curAucCardSlotFilter === "set") {
            const authSetMap = getAuthenticCardSetMap();
            const cName = (cdMeta && cdMeta.name) || it.name || "";
            const cDesc = (cdMeta && cdMeta.desc) || it.desc || "";
            if (!authSetMap.has(cName) && !cDesc.includes("正版套裝")) return false;
          } else if (getCardTargetSlotKey(cdMeta) !== curAucCardSlotFilter) {
            return false;
          }
        }
        if (kw && !(it.name + " " + (it.tierTag || "") + " " + (it.desc || "")).toLowerCase().includes(kw)) return false;
      } else {

        if (curAucFilter === "all" && (curAucSlotFilter !== "all" || curAucJobFilter !== "all" || curAucOnlyWearable)) return false;
        if (kw && !(it.name + " " + (it.tierTag || "") + " " + (it.desc || "")).toLowerCase().includes(kw)) return false;
      }

      return true;
    });
    if (curAucSort === "price_asc") list.sort(function (a, b) { return a.unitPrice - b.unitPrice; });
    else if (curAucSort === "price_desc") list.sort(function (a, b) { return b.unitPrice - a.unitPrice; });
    else if (curAucSort === "ref_desc") list.sort(function (a, b) { return (b.refine || 0) - (a.refine || 0); });
    if (list.length === 0) { body.appendChild(mk("div", "text-align:center;color:#9ca3af;padding:20px;", "找不到符合篩選條件的商品！")); return; }

    list.forEach(function (it) {
      const row = mk("div", "background:#1e293b;border:1px solid #334155;border-radius:5px;padding:7px 8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;");
      const left = mk("div", "font-size:11px;line-height:1.5;");
      let dynTierTag = it.tierTag || "";
      let setBadgeEl = null;
      if (it.kind === "card") {
        const authSetMap = getAuthenticCardSetMap();
        const setsForCard = authSetMap.get(it.name);
        if (setsForCard && setsForCard.length > 0) {
          dynTierTag = "✨正版套卡";
          const ownedCnt = (Array.isArray(state.invCards) ? state.invCards : []).filter(function (cid) {
            const cm = typeof resolveCardMeta === "function" ? resolveCardMeta(cid) : null;
            return cm && cm.name === it.name;
          }).length;
          const setNameStr = setsForCard.map(function (s) { return s.name; }).join(" / ");
          if (ownedCnt === 0) {
            setBadgeEl = mk("span", "background:#701a75;color:#f5d0fe;border:1px solid #d946ef;font-size:10px;font-weight:bold;padding:0 5px;border-radius:4px;margin-left:5px;", "🆕 缺卡！可補齊【" + setNameStr + "】");
          } else {
            setBadgeEl = mk("span", "background:#064e3b;color:#6ee7b7;border:1px solid #10b981;font-size:10px;font-weight:bold;padding:0 5px;border-radius:4px;margin-left:5px;", "✅ 倉庫已有 ×" + ownedCnt + " 張");
          }
        } else if (dynTierTag === "⭐套裝/核心卡") {
          dynTierTag = "🔥高階進階卡";
        }
      }
      const nameColor = it.kind === "card" ? (dynTierTag.includes("MVP") ? "#f472b6" : "#facc15") : (it.refine >= 21 ? "#fb923c" : "#f8fafc");
      const titleLine = mk("div", "display:flex;align-items:center;flex-wrap:wrap;");
      titleLine.appendChild(mk("b", "color:" + nameColor + ";font-size:12px;", it.name + (dynTierTag ? (" [" + dynTierTag + "]") : "") + (it.qty > 1 ? (" ×" + it.qty + "顆") : "")));
      if (setBadgeEl) titleLine.appendChild(setBadgeEl);
      left.appendChild(titleLine);

      let showDesc = it.desc || "";
      if (it.kind === "eq") {
        const meta = getAucEquipFullMeta(it.dbId, it.name);
        left.appendChild(mk("div", "color:#93c5fd;font-size:11px;margin-top:1px;", meta.line));
        if (meta.db) {
          const extraParts = ["ATK:" + (meta.db.atk || 0), "MATK:" + (meta.db.matk || 0), "DEF:" + (meta.db.def || 0)];
          if (meta.db.mdef) extraParts.push("MDEF:+" + meta.db.mdef);
          if (meta.db.hit) extraParts.push("HIT:+" + meta.db.hit);
          if (meta.db.flee) extraParts.push("FLEE:+" + meta.db.flee);
          if (meta.db.crit) extraParts.push("CRIT:+" + meta.db.crit + "%");
          if (meta.db.hp) extraParts.push("MaxHP:+" + meta.db.hp);
          if (meta.db.sp) extraParts.push("MaxSP:+" + meta.db.sp);
          extraParts.push("洞:" + (meta.db.slots || 0));
          showDesc = extraParts.join(" ");
          const newEqSpec = (typeof window.NEW_EQUIPS !== "undefined" && window.NEW_EQUIPS[meta.rawName]) ? window.NEW_EQUIPS[meta.rawName] : null;
          if (newEqSpec && newEqSpec.specialDesc) {
            showDesc += " ｜ " + newEqSpec.specialDesc;
          } else if (meta.db.desc) {
            showDesc += " ｜ " + meta.db.desc.replace(/^【[^】]+】/, "");
          }
        }
      }

      left.appendChild(mk("div", "color:#94a3b8;", showDesc));

      left.appendChild(mk("div", "color:#34d399;font-weight:bold;", "單價：" + it.unitPrice.toLocaleString() + " Zeny"));
      const right = mk("div", "display:flex;gap:4px;flex-shrink:0;");
           if (it.kind === "ore" && it.qty > 1) {
        const maxAfford = it.unitPrice > 0 ? Math.min(it.qty, Math.floor((state.zeny || 0) / it.unitPrice)) : it.qty;
        const bOne = mk("button", "background:#0284c7;font-size:11px;", "買1顆"); bOne.disabled = maxAfford < 1; bOne.onclick = function () { window._buyVAuctionItem(it.id, 1); };
        const bCustom = mk("button", "background:#6d28d9;border-color:#a855f7;font-size:11px;", "買N顆");
        bCustom.title = "自填購買數量（目前最多可買 " + maxAfford + " 顆）";
        bCustom.disabled = maxAfford < 1;
        bCustom.onclick = function () {
          const curMax = it.unitPrice > 0 ? Math.min(it.qty, Math.floor((state.zeny || 0) / it.unitPrice)) : it.qty;
          if (curMax < 1) { alert("Zeny 不足，連 1 顆都買不起！"); return; }
          const raw = prompt("請輸入要購買的【" + it.name + "】顆數（庫存 " + it.qty + " 顆｜目前資金最多可買 " + curMax + " 顆）：", String(curMax));
          if (raw === null) return;
          const n = Math.floor(Number(raw));
          if (!Number.isInteger(n) || n < 1 || n > it.qty) { alert("⚠️ 請輸入 1 到 " + it.qty + " 之間的有效整數！"); return; }
          window._buyVAuctionItem(it.id, n);
        };
        const bAll = mk("button", "background:#15803d;font-size:11px;", "全包(" + it.qty + ")"); bAll.disabled = (state.zeny || 0) < it.unitPrice * it.qty; bAll.onclick = function () { window._buyVAuctionItem(it.id, it.qty); };
        right.append(bOne, bCustom, bAll);
      } else {

        const bOne = mk("button", "background:#15803d;font-size:11px;", "立即購買"); bOne.disabled = (state.zeny || 0) < it.unitPrice; bOne.onclick = function () { window._buyVAuctionItem(it.id, 1); };
        right.appendChild(bOne);
      }
      row.append(left, right); body.appendChild(row);
    });
   } else {
    const info = getBuyingStoreBonusInfo();
    const banner = mk("div", "background:#064e3b;border:1px solid #10b981;border-radius:5px;padding:7px 8px;margin-bottom:8px;font-size:11px;line-height:1.5;color:#d1fae5;");
    banner.textContent = info.hasStore
      ? ("✔《開設採購商店》已啟動！裝備基準倍率：造價 ×" + info.mult.toFixed(2) + " 倍（含鐵匠《武器製作》Lv." + info.smithLv + " 加成 +" + (info.smithLv * 5) + "%）｜📊 每日 00:00 每件商品獨立波動 75%～135%（藥水類禁止上架）。")
      : "🔒 需隊伍中任一商人系角色習得《開設採購商店》，才可將高精煉武器、卡片與稀有礦石高價賣給虛擬玩家！";
    body.appendChild(banner);
    if (!info.hasStore) return;

    let sellEntries = [];
    if (curAucFilter === "all" || curAucFilter === "eq") {
      const eqGrpMap = new Map();
      (Array.isArray(state.invEq) ? state.invEq : []).forEach(function (it) {
        const meta = getAucEquipFullMeta(it.dbId, "");
        if (!matchAucSlotFilter(meta.slotKey, curAucSlotFilter) || !matchAucJobFam(meta, curAucJobFilter)) return;
        if (curAucOnlyWearable && curChar && typeof window.checkCharCanEquip === "function" && !window.checkCharCanEquip(curChar, it.dbId).ok) return;
        const baseP = getNpcEquipBasePrice(meta.db);
        const fluct = getDailyBuyingItemFluct("eq|" + meta.rawName + "|" + (it.refine || 0));
        const sellP = Math.floor(((it.refine || 0) > 0 ? calcCumulativeRefineCost(baseP, it.refine) : baseP) * info.mult * fluct.mult);
        const cardSig = Array.isArray(it.cards) ? it.cards.join(",") : "";
        const title = "+" + (it.refine || 0) + " " + meta.rawName + (cardSig ? " [已插卡]" : "");
        if (kw && !(title + " " + meta.line).toLowerCase().includes(kw)) return;
        const gKey = meta.rawName + "|" + (it.refine || 0) + "|" + cardSig;
        if (!eqGrpMap.has(gKey)) {
          const ent = { kind: "eq", uids: [it.uid], hasCards: cardSig.length > 0, refine: it.refine || 0, price: sellP, fluct: fluct, title: title, sub: meta.line, badge: "⚔️ 裝備", count: 1 };
          eqGrpMap.set(gKey, ent);
          sellEntries.push(ent);
        } else {
          const exist = eqGrpMap.get(gKey);
          exist.uids.push(it.uid);
          exist.count++;
        }
      });
    }
    if (curAucFilter === "card" || (curAucFilter === "all" && curAucSlotFilter === "all" && curAucJobFilter === "all" && !curAucOnlyWearable)) {

      const cardGrpMap = new Map();
      (Array.isArray(state.invCards) ? state.invCards : []).forEach(function (cid, cIdx) {
        const cd = typeof resolveCardMeta === "function" ? resolveCardMeta(cid) : null;
        if (!cd) return;
        if (curAucFilter === "card" && curAucCardSlotFilter !== "all") {
          if (curAucCardSlotFilter === "set") {
            const authSetMap = getAuthenticCardSetMap();
            if (!authSetMap.has(cd.name) && !(cd.desc && cd.desc.includes("正版套裝"))) return;
          } else if (getCardTargetSlotKey(cd) !== curAucCardSlotFilter) {
            return;
          }
        }

        const sumStat = (cd.atk || 0) + (cd.matk || 0) + (cd.def || 0) * 2;
        const baseCardVal = cd.name.includes("MVP") || sumStat >= 160 ? 25000000 : (SET_CORE_CARDS.has(cd.name) || sumStat >= 55 ? 3500000 : 250000);
        const fluct = getDailyBuyingItemFluct("card|" + cd.name);
        const sellP = Math.floor(baseCardVal * (1.25 + (info.hasStore ? 0.25 : 0)) * fluct.mult);
        if (kw && !(cd.name + " " + (cd.desc || "")).toLowerCase().includes(kw)) return;
        const cKey = cd.name;
        if (!cardGrpMap.has(cKey)) {
          const ent = { kind: "card", cIdxs: [cIdx], cardName: cd.name, refine: 0, price: sellP, fluct: fluct, title: cd.name, sub: cd.desc || "卡片", badge: "🃏 卡片", count: 1 };
          cardGrpMap.set(cKey, ent);
          sellEntries.push(ent);
        } else {
          const exist = cardGrpMap.get(cKey);
          exist.cIdxs.push(cIdx);
          exist.count++;
        }
      });
    }
    if (curAucFilter === "ore" || (curAucFilter === "all" && curAucSlotFilter === "all" && curAucJobFilter === "all" && !curAucOnlyWearable)) {

      [{ k: "ori", n: "神之金屬", b: 75000 }, { k: "elu", n: "鋁", b: 60000 }, { k: "concOri1", n: "1階 濃縮神之金屬", b: 350000 }, { k: "concElu1", n: "1階 濃縮鋁", b: 290000 }, { k: "concOri2", n: "2階 濃縮強神之金屬", b: 1600000 }, { k: "concElu2", n: "2階 濃縮強鋁", b: 1360000 }, { k: "concOri3", n: "3階 濃縮神之金屬", b: 7200000 }, { k: "concElu3", n: "3階 濃縮鋁", b: 6240000 }, { k: "concOri4", n: "4階 濃縮神之金屬", b: 39000000 }, { k: "concElu4", n: "4階 濃縮鋁", b: 34200000 }, { k: "concOri5", n: "5階 濃縮神之金屬", b: 244000000 }, { k: "concElu5", n: "5階 濃縮鋁", b: 215200000 }].forEach(function (om) {
        const cnt = state[om.k] || 0;
        if (cnt <= 0 || (kw && !om.n.toLowerCase().includes(kw))) return;
        const fluct = getDailyBuyingItemFluct("ore|" + om.k);
        sellEntries.push({ kind: "ore", oreKey: om.k, oreName: om.n, refine: 0, price: Math.floor(om.b * 1.45 * fluct.mult), fluct: fluct, title: om.n, sub: "稀有礦石每日波動收購（基準溢價 +45% × 今日行情）", badge: "💎 礦石", count: cnt });
      });
    }

    if (curAucSort === "price_asc") sellEntries.sort(function (a, b) { return a.price - b.price; });
    else if (curAucSort === "price_desc") sellEntries.sort(function (a, b) { return b.price - a.price; });
    else if (curAucSort === "ref_desc") sellEntries.sort(function (a, b) { return b.refine - a.refine; });
    if (sellEntries.length === 0) { body.appendChild(mk("div", "text-align:center;color:#9ca3af;padding:20px;", "倉庫中沒有符合條件的可收購物品！")); return; }

    sellEntries.forEach(function (ent) {
      const r = mk("div", "background:#1e293b;border:1px solid #334155;padding:6px 8px;border-radius:5px;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px;");
      const left = mk("div", "line-height:1.45;min-width:0;flex:1;");
      const tLine = mk("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap;");
      tLine.appendChild(mk("b", "color:#f8fafc;font-size:12px;", "[" + ent.badge + "] " + ent.title));
      if (ent.count > 1) {
        const unitLabel = ent.kind === "eq" ? "件" : (ent.kind === "card" ? "張" : "顆");
        tLine.appendChild(mk("span", "background:#0f766e;color:#ccfbf1;border:1px solid #14b8a6;font-size:11px;font-weight:bold;padding:0 6px;border-radius:10px;", "× " + ent.count + " " + unitLabel));
      }
      if (ent.fluct) {
        tLine.appendChild(mk("span", "background:#0f172a;color:" + ent.fluct.color + ";border:1px solid " + ent.fluct.color + ";font-size:10px;font-weight:bold;padding:0 5px;border-radius:4px;", ent.fluct.tag));
      }
      left.appendChild(tLine);

      left.appendChild(mk("div", "color:#93c5fd;", ent.sub));
      left.appendChild(mk("div", "color:#34d399;font-weight:bold;", "單件收購價：" + ent.price.toLocaleString() + " Zeny" + (ent.count > 1 ? ("（全賣總計：" + (ent.price * ent.count).toLocaleString() + " Zeny）") : "")));

      const execBatchSellAuc = function (sellNum) {
        const totGain = ent.price * sellNum;
        if (!confirm("💰 確定要將 " + sellNum + " 個【" + ent.title + "】賣給虛擬玩家，換取 " + totGain.toLocaleString() + " Zeny 嗎？")) return;
        if (ent.kind === "eq") {
          const uidSet = new Set(ent.uids.slice(0, sellNum).map(String));
          for (let i = state.invEq.length - 1; i >= 0; i--) {
            if (uidSet.has(String(state.invEq[i].uid))) state.invEq.splice(i, 1);
          }
        } else if (ent.kind === "card") {
          const sortedIdxs = ent.cIdxs.slice(0, sellNum).sort(function (a, b) { return b - a; });
          sortedIdxs.forEach(function (ci) { state.invCards.splice(ci, 1); });
        } else if (ent.kind === "ore") {
          state[ent.oreKey] = Math.max(0, (state[ent.oreKey] || 0) - sellNum);
        }
        state.zeny = (state.zeny || 0) + totGain;
        if (typeof addLog === "function") addLog(activeIdx, "💰 透過《開設採購商店》批量將【" + ent.title + " ×" + sellNum + "】高價賣給虛擬玩家，獲得 +" + totGain.toLocaleString() + " Zeny！", "log-drop");
        if (typeof saveAll === "function") saveAll();
        if (typeof renderUI === "function") renderUI();
        renderVAuctionModal(true);
      };

      const btnWrap = mk("div", "display:flex;align-items:center;gap:4px;flex-shrink:0;");
      if (ent.count > 1 && !ent.hasCards) {
        const sbCustom = mk("button", "background:#0369a1;border-color:#38bdf8;color:#fff;font-size:11px;font-weight:bold;white-space:nowrap;", "賣N個");
        sbCustom.title = "自填要賣給虛擬玩家的數量（1 ~ " + ent.count + "）";
        sbCustom.onclick = function () {
          const raw = prompt("請輸入要賣給虛擬玩家的【" + ent.title + "】數量（1 ~ " + ent.count + "，單價 " + ent.price.toLocaleString() + "z）：", String(ent.count - 1));
          if (raw === null) return;
          const n = Math.floor(Number(raw));
          if (!Number.isInteger(n) || n < 1 || n > ent.count) { alert("⚠️ 請輸入 1 到 " + ent.count + " 之間的有效整數！"); return; }
          execBatchSellAuc(n);
        };
        const sbAll = mk("button", "background:#b45309;border-color:#f59e0b;color:#fff;font-size:11px;font-weight:bold;white-space:nowrap;", "全賣(" + ent.count + ")");
        sbAll.onclick = function () { execBatchSellAuc(ent.count); };
        btnWrap.append(sbCustom, sbAll);
      }


      const sb = mk("button", "background:#059669;font-size:11px;white-space:nowrap;", ent.kind === "ore" ? "賣1顆" : "賣給玩家");
      sb.onclick = function () {
        if (ent.kind === "eq") window._sellToVirtualPlayer("eq", ent.uids[0], 1);
        else if (ent.kind === "card") window._sellToVirtualPlayer("card", ent.cIdxs[0], 1);
        else if (ent.kind === "ore") window._sellToVirtualPlayer("ore", ent.oreKey, 1);
      };
      btnWrap.appendChild(sb);
      r.append(left, btnWrap); body.appendChild(r);
    });

  }
}

function updateAutoSellBtnStyle(btn) {
const onStr = (typeof state !== "undefined" && state.autoSellJunk) ? "1" : "0";
if (btn.dataset.lastState === onStr) return;
btn.dataset.lastState = onStr;
const on = onStr === "1";
btn.textContent = on ? "🤖 自動清白裝: 開" : "🤖 自動清白裝: 關";
btn.style.background = on ? "#15803d" : "#475569";
btn.style.borderColor = on ? "#22c55e" : "#64748b";
}

function injectShopAndAutoSellUI() {
    const tabBarAnchor = document.getElementById("ro-three-tab-bar");
    let townBar = document.getElementById("ro-town-facility-bar");
    if (!townBar && tabBarAnchor && tabBarAnchor.parentNode) {
    townBar = mk("div", "display:flex;flex-wrap:wrap;gap:5px;background:#0b1120;padding:5px 6px;border-radius:7px;border:1px solid #1e293b;align-items:center;");
    townBar.id = "ro-town-facility-bar";
    tabBarAnchor.parentNode.insertBefore(townBar, tabBarAnchor);
    }
    if (!document.getElementById("btn-open-merchant")) {
    const potBtn = Array.from(document.querySelectorAll("button")).find(function (b) { return b.textContent.includes("買紅水"); });
    const targetParent = townBar || (potBtn && potBtn.parentNode);
    if (targetParent) {
    const shopBtn = document.createElement("button");
    shopBtn.id = "btn-open-merchant";
    shopBtn.innerText = "🛒 道具商人";
    shopBtn.style.cssText = "background:#d35400;border-color:#e67e22;font-weight:bold;padding:4px 8px;white-space:nowrap;";
    shopBtn.onclick = window.toggleShopModal;
    targetParent.appendChild(shopBtn);
    }
    }

if (!document.getElementById("ro-merchant-modal")) {
const modal = document.createElement("div");
modal.id = "ro-merchant-modal";
modal.style.cssText = "display:none; position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); width:460px; max-height:80vh; background:#1a1a1a; border:2px solid #e67e22; border-radius:8px; padding:15px; z-index:9999; overflow-y:auto; box-shadow:0 0 25px rgba(0,0,0,0.85); color:#eee; font-family:inherit;";
document.body.appendChild(modal);
}

const potBtnForAuto = Array.from(document.querySelectorAll("button")).find(function (b) { return b.textContent.includes("買紅水"); });
let autoBtn = document.getElementById("btn-auto-sell-junk");
if (!autoBtn && potBtnForAuto && potBtnForAuto.parentNode) {
autoBtn = document.createElement("button");
autoBtn.id = "btn-auto-sell-junk";
autoBtn.style.cssText = "margin-left:5px;font-weight:bold;white-space:nowrap;";
autoBtn.onclick = function () {
if (typeof state !== "undefined") {
state.autoSellJunk = !state.autoSellJunk;
if (typeof saveAll === "function") saveAll();
updateAutoSellBtnStyle(autoBtn);
}
};
potBtnForAuto.parentNode.insertBefore(autoBtn, potBtnForAuto.nextSibling);
}
if (autoBtn) updateAutoSellBtnStyle(autoBtn);

const facilityParent = document.getElementById("ro-mid-town-grid") || townBar || (potBtnForAuto && potBtnForAuto.parentNode);

const guideBtn = document.getElementById("btn-open-dropguide");
if (guideBtn && facilityParent && guideBtn.parentElement !== facilityParent) {
guideBtn.style.cssText = "background:#16a085;border-color:#1abc9c;font-weight:bold;padding:4px 8px;white-space:nowrap;";
facilityParent.appendChild(guideBtn);
}
if (facilityParent && !document.getElementById("btn-open-alchemylab")) {
const labBtn = document.createElement("button");
labBtn.id = "btn-open-alchemylab";
labBtn.textContent = "🧪 鍊金實驗室";
labBtn.style.cssText = "background:#6d28d9;border-color:#a855f7;font-weight:bold;padding:4px 8px;white-space:nowrap;";
labBtn.onclick = window.toggleAlchemyLabModal;
facilityParent.appendChild(labBtn);
}
if (facilityParent && !document.getElementById("btn-open-orecraft")) {
const oreBtn = document.createElement("button");
oreBtn.id = "btn-open-orecraft";
oreBtn.textContent = "💎 濃縮礦石合成";
oreBtn.style.cssText = "background:#0369a1;border-color:#38bdf8;font-weight:bold;padding:4px 8px;white-space:nowrap;";
oreBtn.onclick = window.toggleOreCraftModal;
facilityParent.appendChild(oreBtn);
}
if (facilityParent && !document.getElementById("btn-open-vauction")) {
const aucBtn = document.createElement("button");
aucBtn.id = "btn-open-vauction";
aucBtn.textContent = "🏛️ 虛擬拍賣場";
aucBtn.style.cssText = "background:#b45309;border-color:#f59e0b;font-weight:bold;padding:4px 8px;white-space:nowrap;";
aucBtn.onclick = window.toggleVAuctionModal;
facilityParent.appendChild(aucBtn);
}
let wikiBtn = document.getElementById("btn-open-wiki");
if (!wikiBtn && facilityParent) {
  wikiBtn = document.createElement("button");
  wikiBtn.id = "btn-open-wiki";
  wikiBtn.textContent = "🔍 百科查詢";
  wikiBtn.onclick = function () {
    const wm = document.getElementById("ro-wiki-modal");
    if (!wm) return;
    if (wm.style.display === "none") {
      if (typeof window.renderWikiModal === "function") window.renderWikiModal();
      wm.style.display = "block";
    } else {
      wm.style.display = "none";
    }
  };
}
if (wikiBtn && facilityParent) {
  wikiBtn.style.cssText = "background:#2563eb;border-color:#60a5fa;font-weight:bold;padding:4px 8px;font-size:11px;white-space:nowrap;";
  if (wikiBtn.parentElement !== facilityParent) facilityParent.appendChild(wikiBtn);
  const pBtn = document.getElementById("btn-pick-visible-chars");
  if (pBtn && pBtn.parentElement === facilityParent) facilityParent.appendChild(pBtn);
}

if (townBar && typeof state !== "undefined") {
let statusRight = document.getElementById("ro-town-right-status");
if (!statusRight) {
statusRight = mk("div", "margin-left:auto;display:flex;align-items:center;gap:10px;font-size:12px;white-space:nowrap;padding-right:4px;");
statusRight.id = "ro-town-right-status";
townBar.appendChild(statusRight);
}
if (statusRight.parentElement.lastElementChild !== statusRight) {
townBar.appendChild(statusRight);
}
const nowTs = Date.now();
const elxRem = (state.homunElixirUntil || 0) > nowTs ? Math.ceil((state.homunElixirUntil - nowTs) / 1000) : 0;
const elxStock = state.homunElixir || 0;
const elxTxt = elxRem > 0 ? ("🧬 覺醒藥劑: " + elxRem + "s") : ("🧬 覺醒藥劑: " + elxStock + "瓶");
const elxColor = elxRem > 0 ? "#4ade80" : "#94a3b8";
const zenyTxt = "💰 " + (state.zeny || 0).toLocaleString() + " z";
const sig = zenyTxt + "|" + elxTxt;
if (statusRight.dataset.lastSig !== sig) {
statusRight.dataset.lastSig = sig;
statusRight.innerHTML = "";
statusRight.appendChild(mk("span", "color:" + elxColor + ";font-weight:bold;", elxTxt));
statusRight.appendChild(mk("span", "color:#facc15;font-weight:bold;", zenyTxt));
}
}


if (!document.getElementById("ro-vauction-modal")) {
const aucModal = document.createElement("div");
aucModal.id = "ro-vauction-modal";
aucModal.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:620px;max-width:96vw;max-height:86vh;background:#111827;border:2px solid #f59e0b;border-radius:8px;padding:15px;z-index:9999;overflow-y:auto;box-shadow:0 0 32px rgba(0,0,0,0.95);color:#eee;";
document.body.appendChild(aucModal);
}
if (!document.getElementById("ro-orecraft-modal")) {
const oreModal = document.createElement("div");
oreModal.id = "ro-orecraft-modal";
oreModal.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:540px;max-width:95vw;max-height:85vh;background:#0f172a;border:2px solid #38bdf8;border-radius:8px;padding:15px;z-index:9999;overflow-y:auto;box-shadow:0 0 28px rgba(0,0,0,0.92);color:#eee;";
document.body.appendChild(oreModal);
}
if (!document.getElementById("ro-refine-modal")) {
const refModal = document.createElement("div");
refModal.id = "ro-refine-modal";
refModal.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:500px;max-width:95vw;max-height:85vh;background:#111827;border:2px solid #f59e0b;border-radius:8px;padding:15px;z-index:9999;overflow-y:auto;box-shadow:0 0 28px rgba(0,0,0,0.92);color:#eee;";
document.body.appendChild(refModal);
}
if (!document.getElementById("ro-alchemylab-modal")) {
const labModal = document.createElement("div");
labModal.id = "ro-alchemylab-modal";
labModal.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:520px;max-width:95vw;max-height:84vh;background:#161324;border:2px solid #a855f7;border-radius:8px;padding:15px;z-index:9999;overflow-y:auto;box-shadow:0 0 28px rgba(0,0,0,0.9);color:#eee;";
document.body.appendChild(labModal);
}
if (!document.getElementById("btn-reset-single-char")) {
const nameInp = document.getElementById("char-name");
if (nameInp && nameInp.parentNode) {
nameInp.style.width = "82px";
const rOneBtn = mk("button", "margin-left:4px;padding:2px 6px;font-size:11px;background:#7f1d1d;border:1px solid #ef4444;color:#fecaca;border-radius:4px;cursor:pointer;font-weight:bold;white-space:nowrap;", "🔄 重置");
rOneBtn.id = "btn-reset-single-char";
rOneBtn.title = "單獨將目前角色重置回初心者 Lv.1（裝備自動卸回倉庫，雙重防呆確認）";
rOneBtn.onclick = window._resetSingleChar;
nameInp.parentNode.insertBefore(rOneBtn, nameInp.nextSibling);
}
}

if (autoBtn) updateAutoSellBtnStyle(autoBtn);
}


const ALCHEMY_RECIPES = [
{ id: "slim_1", reqSk: "prepare_potion", name: "《配藥》白色纖細藥水 × 5 瓶", baseCost: 1500, outKey: "slimWhitePot", outQty: 5, desc: "掛機 HP 不足優先自動飲用，每瓶恢復 25% MaxHP + 350 HP。" },
{ id: "slim_2", reqSk: "slim_prepare_123", name: "《寬廣配藥 1~3》白色纖細藥水 × 25 瓶", baseCost: 6000, outKey: "slimWhitePot", outQty: 25, desc: "高階批量煉成白色纖細藥水，省時高效（每瓶恢復 25% MaxHP + 350 HP）。" },
{ id: "blue_1", reqSk: "potion_synthesis", name: "《藥水合成》藍色魔力藥水 × 5 瓶", baseCost: 3000, outKey: "bluePot", outQty: 5, desc: "掛機 SP 不足優先自動飲用，每瓶恢復 35% MaxSP + 120 SP（同時享有消耗 Zeny 減半 -50% 被動）。" },
{ id: "acid_1", reqSk: "change_material", name: "《素材變化 & 炸彈製作》濃縮火煙強酸瓶組 × 5 組", baseCost: 4000, outKey: "acidBombSet", outQty: 5, desc: "鍊金系投擲技能（火煙瓶／強酸攻擊／強酸火煙瓶／手推車加農砲／地獄植物）優先扣除瓶組免扣 Zeny 且威力 +20%！" },
{ id: "homun_1", reqSk: "bionic_pharmacy", name: "《仿生配藥》生命體奧義覺醒藥劑 × 3 瓶", baseCost: 12000, outKey: "homunElixir", outQty: 3, desc: "飲用後全小隊 10 分鐘 ATK/MATK +45、MaxHP +1,800、掉礦／掉卡率 +3%（可勾選自動續飲）。" }
];
function getAlchemyBrewer(reqSk) {
if (typeof state === "undefined" || !Array.isArray(state.chars)) return null;
return state.chars.find(function (c) { return c && c.skills && (c.skills[reqSk] || 0) > 0; }) || null;
}
window.toggleAlchemyLabModal = function () {
const modal = document.getElementById("ro-alchemylab-modal");
if (!modal) return;
if (modal.style.display === "none") {
renderAlchemyLabModal();
modal.style.display = "block";
} else {
modal.style.display = "none";
}
};
window._craftAlchemyRecipe = function (rIdx, times) {
const rec = ALCHEMY_RECIPES[rIdx];
if (!rec || typeof state === "undefined") return;
const brewer = getAlchemyBrewer(rec.reqSk);
if (!brewer) {
alert("隊伍中尚無習得對應技能的鍊金師！請先讓鍊金／創造者／基因／生物學家點出該技能。");
return;
}
const hasSyn = state.chars.some(function (c) { return c && c.skills && (c.skills.potion_synthesis || 0) > 0; });
const unitCost = Math.floor(rec.baseCost * (hasSyn ? 0.5 : 1.0));
const totalCost = unitCost * times;
if ((state.zeny || 0) < totalCost) {
alert("Zeny 不足！需要 " + totalCost.toLocaleString() + " Zeny。");
return;
}
state.zeny -= totalCost;
state[rec.outKey] = (state[rec.outKey] || 0) + rec.outQty * times;
if (typeof addLog === "function") {
addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🧪 【" + brewer.name + "】調配了 " + rec.name + " ×" + times + " 次（-" + totalCost.toLocaleString() + "z）！", "log-sys");
}
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
renderAlchemyLabModal();
};
window._drinkHomunElixirNow = function () {
if (typeof state === "undefined" || (state.homunElixir || 0) <= 0) return;
state.homunElixir -= 1;
state.homunElixirUntil = Date.now() + 600000;
if (typeof addLog === "function") {
addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🧪 全隊立即飲用【生命體奧義覺醒藥劑】！10分鐘內全小隊 ATK/MATK +45、MaxHP +1,800、掉礦/掉卡率 +3%！", "log-heal");
}
if (typeof saveAll === "function") saveAll();
renderAlchemyLabModal();
};
function renderAlchemyLabModal() {
const modal = document.getElementById("ro-alchemylab-modal");
if (!modal || typeof state === "undefined") return;
modal.innerHTML = "";
const head = mk("div", "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #4c1d95;padding-bottom:8px;margin-bottom:10px;");
head.appendChild(mk("h3", "margin:0;color:#d8b4fe;", "🧪 鍊金實驗室（全隊自用特調消耗品）"));
const closeBtn = mk("button", "background:#c0392b;", "✖ 關閉");
closeBtn.onclick = window.toggleAlchemyLabModal;
head.appendChild(closeBtn);
modal.appendChild(head);
const hasSyn = Array.isArray(state.chars) && state.chars.some(function (c) { return c && c.skills && (c.skills.potion_synthesis || 0) > 0; });
const subBar = mk("div", "font-size:12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;background:#1e1b4b;padding:6px 8px;border-radius:5px;");
subBar.appendChild(mk("span", "color:#facc15;font-weight:bold;", "持有 Zeny: " + (state.zeny || 0).toLocaleString() + " z"));
subBar.appendChild(mk("span", hasSyn ? "color:#4ade80;font-weight:bold;" : "color:#94a3b8;", hasSyn ? "★《藥水合成》材料費半價 -50% 生效中" : "創造者習得《藥水合成》可享材料費半價"));
modal.appendChild(subBar);
const invBar = mk("div", "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:10px;background:#0f172a;padding:8px;border-radius:5px;border:1px solid #334155;font-size:12px;");
invBar.appendChild(mk("div", "color:#f8fafc;", "🤍 白色纖細藥水：" + (state.slimWhitePot || 0) + " 瓶"));
invBar.appendChild(mk("div", "color:#38bdf8;", "💙 藍色魔力藥水：" + (state.bluePot || 0) + " 瓶"));
invBar.appendChild(mk("div", "color:#fb923c;", "💣 濃縮火煙強酸瓶組：" + (state.acidBombSet || 0) + " 組"));
invBar.appendChild(mk("div", "color:#c084fc;", "🧬 生命體奧義覺醒藥劑：" + (state.homunElixir || 0) + " 瓶"));
modal.appendChild(invBar);
const buffActive = (state.homunElixirUntil || 0) > Date.now();
const remSec = buffActive ? Math.ceil((state.homunElixirUntil - Date.now()) / 1000) : 0;
const elxRow = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;padding:6px 8px;background:#2e1065;border:1px solid #7e22ce;border-radius:5px;font-size:12px;");
elxRow.appendChild(mk("span", buffActive ? "color:#4ade80;font-weight:bold;" : "color:#cbd5e1;", buffActive ? ("✨ 覺醒藥劑生效中（剩 " + remSec + " 秒）") : "💤 覺醒藥劑未啟動"));
const rightElx = mk("div", "display:flex;align-items:center;gap:6px;");
const autoLbl = mk("label", "display:flex;align-items:center;gap:3px;cursor:pointer;font-size:11px;color:#fde047;");
const autoChk = document.createElement("input");
autoChk.type = "checkbox";
autoChk.checked = !!state.autoUseHomunElixir;
autoChk.onchange = function () { state.autoUseHomunElixir = autoChk.checked; if (typeof saveAll === "function") saveAll(); };
autoLbl.append(autoChk, mk("span", "", "自動續飲"));
const drinkBtn = mk("button", "background:#7c3aed;border-color:#c084fc;font-size:11px;padding:3px 7px;", "立即飲用1瓶");
drinkBtn.disabled = (state.homunElixir || 0) <= 0;
drinkBtn.onclick = window._drinkHomunElixirNow;
rightElx.append(autoLbl, drinkBtn);
elxRow.appendChild(rightElx);
modal.appendChild(elxRow);
ALCHEMY_RECIPES.forEach(function (rec, idx) {
const brewer = getAlchemyBrewer(rec.reqSk);
const unitCost = Math.floor(rec.baseCost * (hasSyn ? 0.5 : 1.0));
const card = mk("div", "background:#1e1b2e;border:1px solid #3b3355;border-radius:5px;padding:8px;margin-bottom:7px;");
const top = mk("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;");
top.appendChild(mk("b", "color:#f3e8ff;font-size:13px;", rec.name));
top.appendChild(mk("span", brewer ? "color:#4ade80;font-size:11px;" : "color:#f87171;font-size:11px;", brewer ? ("✔ 調配師：" + brewer.name) : "🔒 需隊友習得技能"));
card.appendChild(top);
card.appendChild(mk("div", "font-size:11px;color:#cbd5e1;margin-bottom:6px;line-height:1.4;", rec.desc));
const btnBar = mk("div", "display:flex;gap:6px;justify-content:flex-end;");
const b1 = mk("button", "background:#2563eb;border-color:#60a5fa;font-size:11px;", "調配 1 次 (" + unitCost.toLocaleString() + "z)");
b1.disabled = !brewer || (state.zeny || 0) < unitCost;
b1.onclick = function () { window._craftAlchemyRecipe(idx, 1); };
const b10 = mk("button", "background:#059669;border-color:#34d399;font-size:11px;", "批量 10 次 (" + (unitCost * 10).toLocaleString() + "z)");
b10.disabled = !brewer || (state.zeny || 0) < unitCost * 10;
b10.onclick = function () { window._craftAlchemyRecipe(idx, 10); };
btnBar.append(b1, b10);
card.appendChild(btnBar);
modal.appendChild(card);
});
}

let curBankCat = "all";
let curBankSubCat = "all";
let curBankSort = "none";

function getBankEqSortScore(item) {
  if (!item) return 0;
  const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === item.dbId; }) : null;
  const baseScore = db ? ((db.atk || 0) * 10 + (db.matk || 0) * 10 + (db.def || 0) * 15 + (db.slots || 0) * 500) : 100;
  const refScore = (item.refine || 0) * 2000;
  const cardScore = Array.isArray(item.cards) ? item.cards.length * 5000 : 0;
  return baseScore + refScore + cardScore;
}
function resolveCardMeta(cid) {
  const raw = String(cid || "");
  const cleanName = raw.replace(/^card_?/, "");
  if (typeof CARD_DB !== "undefined" && Array.isArray(CARD_DB)) {
    const found = CARD_DB.find(function (x) {
      return x.id === raw || x.name === raw || x.name === cleanName || x.id === ("card_" + cleanName);
    });
    if (found) return found;
  }
  return { id: raw, name: cleanName || raw, desc: "全部位通用卡片" };
}
function getBankCardSortScore(cid) {
  const cd = resolveCardMeta(cid);
  if (!cd) return 100;
  const statSum = (cd.atk || 0) + (cd.matk || 0) + (cd.def || 0) * 2;
  if ((cd.name || "").includes("MVP") || statSum >= 160) return 1000000 + statSum;
  if (typeof SET_CORE_CARDS !== "undefined" && SET_CORE_CARDS.has(cd.name)) return 100000 + statSum;
  return 1000 + statSum;
}

const BANK_CATS = [
  { key: "all", label: "全部" },
  { key: "consume", label: "消耗" },
  { key: "material", label: "材料" },
  { key: "weapon", label: "武器" },
  { key: "shield", label: "盾牌" },
  { key: "head", label: "頭飾" },
  { key: "armor", label: "鎧甲" },
  { key: "garment", label: "披肩" },
  { key: "shoes", label: "鞋" },
  { key: "acc", label: "飾品" },
  { key: "card", label: "卡片" },
  { key: "other", label: "其他" }
];

function matchBankEqCategory(db, cat) {
  if (!db) return false;
  const s = db.slot || "";
  if (cat === "weapon") return s === "weapon";
  if (cat === "shield") return s === "shield";
  if (cat === "head") return s === "head_top" || s === "head_mid" || s === "head_low";
  if (cat === "armor") return s === "armor";
  if (cat === "garment") return s === "garment";
  if (cat === "shoes") return s === "shoes";
  if (cat === "acc") return s === "acc";
  return false;
}
window.renderBankWith12Cats = function () {
  const invBox = document.getElementById("inv-list");
  if (!invBox || typeof state === "undefined") return;
  const oldTabRow = document.getElementById("itab-eq") ? document.getElementById("itab-eq").parentElement : null;
  if (oldTabRow) oldTabRow.style.display = "none";
  let catBar = document.getElementById("ro-bank-12cat-bar");
  if (!catBar && invBox.parentElement) {
    catBar = mk("div", "display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;padding:6px;background:#0f172a;border:1px solid #334155;border-radius:5px;");
    catBar.id = "ro-bank-12cat-bar";
    invBox.parentElement.insertBefore(catBar, invBox);
  }
  const activeEl = document.activeElement;
  const isInteractingSelect = !!(catBar && activeEl && activeEl.tagName === "SELECT" && catBar.contains(activeEl));
  const barSig = curBankCat + "|" + curBankSubCat + "|" + curBankSort;
  if (catBar && !isInteractingSelect && catBar.dataset.lastSig !== barSig) {
    catBar.dataset.lastSig = barSig;
    catBar.innerHTML = "";
    BANK_CATS.forEach(function (cObj) {
      const active = curBankCat === cObj.key;
      const b = mk("button", "padding:3px 7px;font-size:11px;border-radius:4px;font-weight:bold;background:" + (active ? "#2563eb" : "#1e293b") + ";border:1px solid " + (active ? "#60a5fa" : "#475569") + ";color:" + (active ? "#fff" : "#cbd5e1") + ";", cObj.label);
      b.onclick = function () {
        b.blur();
        curBankCat = cObj.key;
        curBankSubCat = "all";
        window.renderBankWith12Cats();
      };
      catBar.appendChild(b);
    });

    if (curBankCat === "weapon" || curBankCat === "card") {
      const subDefs = curBankCat === "weapon" ? WEAPON_TYPE_FILTER_DEFS : CARD_SLOT_FILTER_DEFS;
      const subRow = mk("div", "width:100%;display:flex;flex-wrap:wrap;gap:4px;padding-top:5px;margin-top:3px;border-top:1px dashed #334155;");
      subDefs.forEach(function (sp) {
        const subAct = curBankSubCat === sp[0];
        const sb = mk("button", "padding:2px 6px;font-size:10px;border-radius:3px;font-weight:bold;background:" + (subAct ? "#0f766e" : "#1e293b") + ";border:1px solid " + (subAct ? "#14b8a6" : "#334155") + ";color:" + (subAct ? "#fff" : "#cbd5e1") + ";", sp[1]);
        sb.onclick = function () {
          sb.blur();
          curBankSubCat = sp[0];
          window.renderBankWith12Cats();
        };
        subRow.appendChild(sb);
      });
      catBar.appendChild(subRow);
    }


    const sortSel = mk("select", "margin-left:auto;padding:3px 6px;font-size:11px;border-radius:4px;font-weight:bold;background:#0f172a;border:1px solid #f59e0b;color:#facc15;cursor:pointer;");
    [
      ["none", "🔃 預設排序"],
      ["desc", "💎 高價值在前"],
      ["asc", "🪙 低價值在前"]
    ].forEach(function (optPair) {
      const o = document.createElement("option");
      o.value = optPair[0];
      o.textContent = optPair[1];
      if (curBankSort === optPair[0]) o.selected = true;
      sortSel.appendChild(o);
    });
    sortSel.onchange = function () {
      curBankSort = sortSel.value;
      sortSel.blur();
      window.renderBankWith12Cats();
    };
    catBar.appendChild(sortSel);
  }
  if (isInteractingSelect) return;
  invBox.innerHTML = "";


  let renderedCnt = 0;
  if (curBankCat === "all" || curBankCat === "consume") {
    const consList = [
      { name: "紅色/一般回復藥水", qty: state.potions || 0, desc: "掛機預設補血與回魔藥水" },
      { name: "🤍 白色纖細藥水", qty: state.slimWhitePot || 0, desc: "鍊金特調｜掛機 HP 不足優先自動飲用（恢復 25% MaxHP + 350 HP）" },
      { name: "💙 藍色魔力藥水", qty: state.bluePot || 0, desc: "鍊金特調｜掛機 SP 不足優先自動飲用（恢復 35% MaxSP + 120 SP）" },
      { name: "🧬 生命體奧義覺醒藥劑", qty: state.homunElixir || 0, desc: "仿生配藥｜全隊 10 分鐘 ATK/MATK+45、MaxHP+1,800、掉礦/掉卡+3%" }
    ];
    consList.forEach(function (ci) {
      if (ci.qty <= 0 && curBankCat === "all") return;
      renderedCnt++;
      const row = mk("div", "inv-item");
      const top = mk("div", "row");
      top.append(mk("b", "color:#4ade80;", ci.name + " × " + ci.qty + " 瓶"), mk("span", "font-size:11px;color:#94a3b8;", "[消耗品]"));
      row.append(top, mk("div", "font-size:11px;color:#aaa;", ci.desc));
      invBox.appendChild(row);
    });
  }
  if (curBankCat === "all" || curBankCat === "material") {
    const matList = [
      { name: "💎 神之金屬", qty: state.ori || 0, desc: "武器精煉基礎礦石 / 提純 1 階濃縮神金原料" },
      { name: "🔷 鋁", qty: state.elu || 0, desc: "防具精煉基礎礦石 / 提純 1 階濃縮鋁原料" },
      { name: "💣 濃縮火煙強酸瓶組", qty: state.acidBombSet || 0, desc: "鍊金投擲技能優先消耗免扣 Zeny 且威力 +20%" },
      { name: "1階 濃縮神之金屬", qty: state.concOri1 || 0, desc: "武器精煉成功率 +10%" },
      { name: "1階 濃縮鋁", qty: state.concElu1 || 0, desc: "防具精煉成功率 +10%" },
      { name: "2階 濃縮強神之金屬", qty: state.concOri2 || 0, desc: "武器精煉成功率 +20%" },
      { name: "2階 濃縮強鋁", qty: state.concElu2 || 0, desc: "防具精煉成功率 +20%" },
      { name: "3階 濃縮神之金屬", qty: state.concOri3 || 0, desc: "武器精煉成功率 +30%（失敗武器永不碎裂）" },
      { name: "3階 濃縮鋁", qty: state.concElu3 || 0, desc: "防具精煉成功率 +30%（失敗防具永不碎裂）" },
      { name: "4階 濃縮神之金屬", qty: state.concOri4 || 0, desc: "武器精煉成功率 +40%（失敗武器永不碎裂）" },
      { name: "4階 濃縮鋁", qty: state.concElu4 || 0, desc: "防具精煉成功率 +40%（失敗防具永不碎裂）" },
      { name: "5階 濃縮神之金屬", qty: state.concOri5 || 0, desc: "武器精煉成功率 +50%（失敗武器永不碎裂）" },
      { name: "5階 濃縮鋁", qty: state.concElu5 || 0, desc: "防具精煉成功率 +50%（失敗防具永不碎裂）" }
    ];
    matList.forEach(function (mi) {
      if (mi.qty <= 0 && curBankCat === "all") return;
      renderedCnt++;
      const row = mk("div", "inv-item");
      const top = mk("div", "row");
      top.append(mk("b", "color:#38bdf8;", mi.name + " × " + mi.qty), mk("span", "font-size:11px;color:#94a3b8;", "[材料/礦石]"));
      row.append(top, mk("div", "font-size:11px;color:#aaa;", mi.desc));
      invBox.appendChild(row);
    });
  }
  const eqCats = ["all", "weapon", "shield", "head", "armor", "garment", "shoes", "acc"];
  if (eqCats.includes(curBankCat) && Array.isArray(state.invEq)) {
    cleanInvalidInvEq();
    let eqDisplayList = state.invEq.slice();
    if (curBankSort === "desc") {
      eqDisplayList.sort(function (a, b) { return getBankEqSortScore(b) - getBankEqSortScore(a); });
    } else if (curBankSort === "asc") {
      eqDisplayList.sort(function (a, b) { return getBankEqSortScore(a) - getBankEqSortScore(b); });
    }
    const eqGroups = [];
    const eqGroupMap = new Map();
    eqDisplayList.forEach(function (item) {
      if (!item || !item.dbId) return;
      const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.id === item.dbId; }) : null;
      if (!db || !db.name) return;
      if (curBankCat !== "all" && !matchBankEqCategory(db, curBankCat)) return;
      if (curBankCat === "weapon" && curBankSubCat !== "all" && getWeaponSubTypeKey(db) !== curBankSubCat) return;

        const cleanDbName = String(db.name || "").trim();
      const cardSig = Array.isArray(item.cards) ? item.cards.join(",") : "";
      const gKey = cleanDbName + "|" + (item.refine || 0) + "|" + cardSig;
      if (!eqGroupMap.has(gKey)) {
        const grp = { rep: item, db: db, cleanName: cleanDbName, items: [item] };
        eqGroupMap.set(gKey, grp);
        eqGroups.push(grp);
      } else {
        eqGroupMap.get(gKey).items.push(item);
      }
    });

    eqGroups.forEach(function (grp) {
      const item = grp.rep;
      const db = grp.db;
      const cleanName = grp.cleanName;
      const stackCnt = grp.items.length;
      renderedCnt++;
      const cNames = (item.cards || []).map(function (cid) {
        const cd = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid; }) : null;
        return cd ? cd.name : cid;
      }).join(",");
      const row = mk("div", "inv-item", "");
      row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;margin-bottom:5px;background:#1e293b;border:1px solid #334155;border-radius:5px;";
      const leftInfo = mk("div", "min-width:0;flex:1;");
      const roSpec = typeof window.getROEquipSpecByName === "function" ? window.getROEquipSpecByName(cleanName) : null;
      const slotCnt = db.slots || 0;
      const titleLine = mk("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap;");
      titleLine.appendChild(mk("b", "color:#f8fafc;font-size:12px;", "+" + (item.refine || 0) + " " + cleanName));
      titleLine.appendChild(mk("span", "background:" + (slotCnt > 0 ? "#1e3a8a" : "#334155") + ";color:" + (slotCnt > 0 ? "#93c5fd" : "#94a3b8") + ";border:1px solid " + (slotCnt > 0 ? "#3b82f6" : "#475569") + ";font-size:10px;font-weight:bold;padding:0 5px;border-radius:4px;", "[" + slotCnt + "洞]"));
      if (stackCnt > 1) {
        titleLine.appendChild(mk("span", "background:#0f766e;color:#ccfbf1;border:1px solid #14b8a6;font-size:11px;font-weight:bold;padding:0 6px;border-radius:10px;", "× " + stackCnt + " 件"));
      }
      leftInfo.appendChild(titleLine);
      leftInfo.appendChild(mk("div", "font-size:11px;color:#94a3b8;margin-top:2px;", "ATK:" + (db.atk || 0) + " MATK:" + (db.matk || 0) + " DEF:" + (db.def || 0) + " 洞:" + slotCnt + (cNames ? " | 插卡:" + cNames : "")));

      const newEqSpec = (typeof window.NEW_EQUIPS !== "undefined" && window.NEW_EQUIPS[cleanName]) ? window.NEW_EQUIPS[cleanName] : null;
      if (newEqSpec && newEqSpec.specialDesc) {
        leftInfo.appendChild(mk("div", "font-size:10px;color:#e879f9;margin-top:2px;font-weight:bold;", "✨ " + newEqSpec.specialDesc));
      }
      if (roSpec) {
        leftInfo.appendChild(mk("div", "font-size:10px;color:#93c5fd;margin-top:2px;", "📋 Lv." + (roSpec.reqLv || 1) + (roSpec.reqRebirth ? "·需轉生" : "") + "｜" + roSpec.label));
      }

      const btns = mk("div", "display:flex;align-items:center;gap:4px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end;");
      const bEq = mk("button", "white-space:nowrap;", "裝備");
      bEq.onclick = function () {
        const curC = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0] : null;
        if (curC && typeof window.checkCharCanEquip === "function") {
          const chk = window.checkCharCanEquip(curC, item.dbId);
          if (!chk.ok) {
            alert(chk.msg);
            return;
          }
        }
        if (typeof equipItem === "function") equipItem(item.uid);
      };
      const bRef = mk("button", "white-space:nowrap;", "精煉");
      bRef.setAttribute("onclick", "refineEq('" + item.uid + "')");
      btns.append(bEq, bRef);
      if (cleanName === "古代奧丁神鎧") {
        if (item.odinAttr) {
          leftInfo.appendChild(mk("div", "font-size:10px;color:#facc15;margin-top:2px;font-weight:bold;", "🔒 已附魔神性：【" + item.odinAttr + " 祝福】（永久不可更改）"));
        } else {
          const bOdin = mk("button", "white-space:nowrap;background:#7e22ce;border-color:#c084fc;color:#fff;font-size:11px;font-weight:bold;", "🔮自選神性(限1次)");
          bOdin.onclick = function () { window._chooseOdinArmorAttr(item.uid, false); };
          btns.appendChild(bOdin);
        }
      }
      if (Array.isArray(item.cards) && item.cards.length > 0) {
        const bUncard = mk("button", "white-space:nowrap;background:#7e22ce;border-color:#c084fc;color:#fff;font-size:11px;", "💎拔卡(1億z)");
        bUncard.className = "ro-uncard-btn";
        bUncard.onclick = function () { window._unsocketCards(item.uid); };
        btns.appendChild(bUncard);
      }


      if (stackCnt > 1 && (!item.cards || item.cards.length === 0)) {
        const isRefinedStack = (item.refine || 0) > 0;
        const execSellEqStack = function (sellNum) {
          if (isRefinedStack && !confirm("⚠️ 確定要賣出 " + sellNum + " 件【+" + item.refine + " " + cleanName + "】嗎？")) return;
          let gain = 0;
          const uidSet = new Set(grp.items.slice(0, sellNum).map(function (x) { return String(x.uid); }));
          for (let i = state.invEq.length - 1; i >= 0; i--) {
            if (uidSet.has(String(state.invEq[i].uid))) {
              gain += calcEquipSellPrice(state.invEq[i]);
              state.invEq.splice(i, 1);
            }
          }
          state.zeny = (state.zeny || 0) + gain;
          if (typeof addLog === "function") addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💰 批量賣出【+" + (item.refine || 0) + " " + cleanName + " ×" + sellNum + "】獲得 +" + gain.toLocaleString() + " Zeny！", "log-sys");
          if (typeof saveAll === "function") saveAll(true);
          if (typeof renderUI === "function") renderUI();
        };
        const bSellCustom = mk("button", "white-space:nowrap;background:#0369a1;border-color:#38bdf8;color:#fff;font-size:11px;", "賣N件");
        bSellCustom.title = "自填要賣出的裝備件數（1 ~ " + stackCnt + "）";
        bSellCustom.onclick = function () {
          const raw = prompt("請輸入要賣出的【+" + (item.refine || 0) + " " + cleanName + "】件數（1 ~ " + stackCnt + "）：", String(stackCnt - 1));
          if (raw === null) return;
          const n = Math.floor(Number(raw));
          if (!Number.isInteger(n) || n < 1 || n > stackCnt) { alert("⚠️ 請輸入 1 到 " + stackCnt + " 之間的有效整數！"); return; }
          execSellEqStack(n);
        };
        const bSellAll = mk("button", "white-space:nowrap;background:#991b1b;border-color:#f87171;color:#fecaca;font-size:11px;", "全賣(" + stackCnt + ")");
        bSellAll.title = "一鍵賣出這堆全部 " + stackCnt + " 件裝備";
        bSellAll.onclick = function () { execSellEqStack(stackCnt); };
        btns.append(bSellCustom, bSellAll);
      }

      const bSellOne = mk("button", "white-space:nowrap;background:#b91c1c;border-color:#ef4444;color:#fff;font-size:11px;", "賣出");
      bSellOne.className = "ro-sell-one-btn";
      bSellOne.onclick = function () { window._sellSingleEquip(item.uid); };
      btns.appendChild(bSellOne);

      const bAutoSell = mk("button", "white-space:nowrap;background:#78350f;border-color:#f59e0b;color:#fde68a;font-size:11px;", "🚫自動賣");
      bAutoSell.className = "ro-block-sell-btn";
      bAutoSell.title = "加入黑名單：立刻賣出所有同名未強化裝備，且以後打到直接自動賣掉換 Zeny！";
      bAutoSell.onclick = function () { window._addEquipAutoSellBlocklist(item.dbId); };
      btns.appendChild(bAutoSell);

      row.append(leftInfo, btns);

      invBox.appendChild(row);
    });
  }

  if (curBankCat === "card" && curBankSubCat === "set" && Array.isArray(state.invCards)) {
    if (typeof window._bankCardSetOnlyOwned === "undefined") window._bankCardSetOnlyOwned = false;
    if (!(window._bankCollapsedCardSets instanceof Set)) window._bankCollapsedCardSets = new Set();

    const setDefs = (typeof window !== "undefined" && Array.isArray(window.RO_SET_DEFS))
      ? window.RO_SET_DEFS.filter(function (s) { return s && s.kind === "card" && Array.isArray(s.members); })
      : [];

    const optBar = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 8px;margin-bottom:6px;background:#2e1065;border:1px solid #7c3aed;border-radius:5px;font-size:11px;color:#e9d5ff;");
    optBar.appendChild(mk("span", "", "📚 正版職業套卡集郵冊（點擊套裝標題列可收合／展開）"));
    const ctrlRight = mk("div", "display:flex;align-items:center;gap:8px;");

    const allCollapsed = setDefs.length > 0 && setDefs.every(function (sd) { return window._bankCollapsedCardSets.has(sd.id || sd.name); });
    const foldAllBtn = mk("button", "background:#4c1d95;border:1px solid #a855f7;color:#f3e8ff;padding:2px 8px;font-size:11px;border-radius:4px;font-weight:bold;cursor:pointer;", allCollapsed ? "📂 全部展開" : "📁 全部收合");
    foldAllBtn.onclick = function () {
      if (allCollapsed) {
        window._bankCollapsedCardSets.clear();
      } else {
        setDefs.forEach(function (sd) { window._bankCollapsedCardSets.add(sd.id || sd.name); });
      }
      window.renderBankWith12Cats();
    };

    const onlyLbl = mk("label", "display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-weight:bold;color:#fde047;");
    const onlyChk = document.createElement("input");
    onlyChk.type = "checkbox";
    onlyChk.checked = !!window._bankCardSetOnlyOwned;
    onlyChk.onchange = function () { window._bankCardSetOnlyOwned = !!onlyChk.checked; window.renderBankWith12Cats(); };
    onlyLbl.append(onlyChk, mk("span", "", "僅顯示有進度套卡"));
    ctrlRight.append(foldAllBtn, onlyLbl);
    optBar.appendChild(ctrlRight);
    invBox.appendChild(optBar);


    const ownedByName = new Map();
    state.invCards.forEach(function (cid, idx) {
      const cd = resolveCardMeta(cid);
      if (!cd) return;
      const cName = cd.name || cid;
      if (!ownedByName.has(cName)) ownedByName.set(cName, { cd: cd, idxs: [], count: 0 });
      const g = ownedByName.get(cName);
      g.idxs.push(idx);
      g.count++;
    });

    const calcCardNpcSellPrice = function (cd) {
      const sumStat = (cd.atk || 0) + (cd.matk || 0) + (cd.def || 0) * 2;
      const baseVal = (cd.name || "").includes("MVP") || sumStat >= 160 ? 2500000 : ((typeof SET_CORE_CARDS !== "undefined" && SET_CORE_CARDS.has(cd.name)) || sumStat >= 55 ? 250000 : 15000);
      return hasMerchantDiscount() ? Math.floor(baseVal * 1.24) : baseVal;
    };

    let shownSets = 0;
    setDefs.forEach(function (sd) {
      let ownedKinds = 0;
      sd.members.forEach(function (cn) { if (ownedByName.has(cn)) ownedKinds++; });
      if (window._bankCardSetOnlyOwned && ownedKinds === 0) return;
      shownSets++;
      renderedCnt++;

      const setKey = sd.id || sd.name;
      const isCollapsed = window._bankCollapsedCardSets.has(setKey);
      const isComplete = ownedKinds >= sd.members.length;

      const setBox = mk("div", "background:#0f172a;border:1px solid " + (isComplete ? "#f59e0b" : "#5b21b6") + ";border-radius:6px;padding:" + (isCollapsed ? "6px 8px" : "8px") + ";margin-bottom:6px;");
      const setHdr = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;cursor:pointer;user-select:none;" + (isCollapsed ? "" : "padding-bottom:5px;margin-bottom:6px;border-bottom:1px solid #1e293b;"));
      setHdr.title = "點擊收合或展開此套卡明細";
      setHdr.onclick = function () {
        if (window._bankCollapsedCardSets.has(setKey)) window._bankCollapsedCardSets.delete(setKey);
        else window._bankCollapsedCardSets.add(setKey);
        window.renderBankWith12Cats();
      };

      setHdr.appendChild(mk("b", "font-size:12px;color:" + (isComplete ? "#fde047" : "#c084fc") + ";", (isCollapsed ? "▶ " : "▼ ") + sd.name));
      const hdrRight = mk("div", "display:flex;align-items:center;gap:6px;");
      hdrRight.appendChild(mk("span", "font-size:11px;font-weight:bold;padding:1px 8px;border-radius:10px;" + (isComplete ? "background:#78350f;color:#fde047;border:1px solid #f59e0b;" : "background:#1e1b4b;color:#a5b4fc;border:1px solid #4338ca;"), (isComplete ? "👑 已集齊 " : "集齊進度：") + ownedKinds + " / " + sd.members.length + " 張"));
      hdrRight.appendChild(mk("span", "background:#1e293b;border:1px solid #475569;color:#cbd5e1;font-size:10px;padding:1px 6px;border-radius:4px;", isCollapsed ? "展開" : "收合"));
      setHdr.appendChild(hdrRight);
      setBox.appendChild(setHdr);

      if (sd.desc) {
        setBox.appendChild(mk("div", "font-size:11px;color:#38bdf8;" + (isCollapsed ? "margin-top:3px;" : "margin-bottom:6px;") + "line-height:1.4;", "【套裝共鳴效果】" + sd.desc));
      }

      if (isCollapsed) {
        invBox.appendChild(setBox);
        return;
      }

      sd.members.forEach(function (cn) {

        const grp = ownedByName.get(cn);
        const isOwned = !!grp && grp.count > 0;
        const cd = isOwned ? grp.cd : resolveCardMeta(cn);
        const row = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 7px;margin-bottom:4px;border-radius:4px;" + (isOwned ? "background:#1e293b;border:1px solid #10b981;" : "background:#090d16;border:1px dashed #334155;opacity:0.65;"));
        const rLeft = mk("div", "min-width:0;flex:1;");
        const rTop = mk("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap;");
        rTop.appendChild(mk("span", "font-size:12px;font-weight:bold;color:" + (isOwned ? "#4ade80" : "#94a3b8") + ";", (isOwned ? "✅ " : "⬜ ") + cn));
        if (isOwned) {
          rTop.appendChild(mk("span", "background:#065f46;color:#a7f3d0;border:1px solid #10b981;font-size:10px;font-weight:bold;padding:0 6px;border-radius:10px;", "已擁有 ×" + grp.count + " 張"));
        } else {
          rTop.appendChild(mk("span", "background:#1e293b;color:#64748b;font-size:10px;padding:0 5px;border-radius:4px;", "未持有"));
        }
        rLeft.appendChild(rTop);
        rLeft.appendChild(mk("div", "font-size:11px;color:" + (isOwned ? "#93c5fd" : "#64748b") + ";margin-top:2px;", cd.desc || "職業套卡組件"));
        row.appendChild(rLeft);

        if (isOwned) {
          const idx = grp.idxs[0];
          const unitSell = calcCardNpcSellPrice(cd);
          const btnWrap = mk("div", "display:flex;align-items:center;gap:4px;flex-shrink:0;");
          const bSock = mk("button", "white-space:nowrap;background:#1d4ed8;border-color:#60a5fa;color:#fff;font-weight:bold;font-size:11px;", "鑲嵌");
          bSock.onclick = function () {
            if (typeof window._safeSocketCardPicker === "function") window._safeSocketCardPicker(idx);
            else if (typeof window._safeSocketCard === "function") window._safeSocketCard(idx);
          };
          btnWrap.appendChild(bSock);

          if (grp.count > 1) {
            const execSellCardStack = function (sellNum) {
              const totalGain = unitSell * sellNum;
              if (!confirm("🃏 確定要賣出 " + sellNum + " 張【" + cn + "】換取 " + totalGain.toLocaleString() + " Zeny 嗎？")) return;
              const sortedIdxs = grp.idxs.slice(0, sellNum).sort(function (a, b) { return b - a; });
              sortedIdxs.forEach(function (ci) { state.invCards.splice(ci, 1); });
              state.zeny = (state.zeny || 0) + totalGain;
              if (typeof addLog === "function") addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💰 批量賣出【" + cn + " ×" + sellNum + "】獲得 +" + totalGain.toLocaleString() + " Zeny！", "log-sys");
              if (typeof saveAll === "function") saveAll();
              if (typeof renderUI === "function") renderUI();
            };
            const bSellCustomCard = mk("button", "white-space:nowrap;background:#0369a1;border-color:#38bdf8;color:#fff;font-size:11px;", "賣N張");
            bSellCustomCard.onclick = function () {
              const raw = prompt("請輸入要賣出的【" + cn + "】張數（1 ~ " + grp.count + "，單張 " + unitSell.toLocaleString() + "z）：", String(grp.count - 1));
              if (raw === null) return;
              const n = Math.floor(Number(raw));
              if (!Number.isInteger(n) || n < 1 || n > grp.count) { alert("⚠️ 請輸入 1 到 " + grp.count + " 之間的有效整數！"); return; }
              execSellCardStack(n);
            };
            const bSellAllCard = mk("button", "white-space:nowrap;background:#991b1b;border-color:#f87171;color:#fecaca;font-size:11px;", "全賣(" + grp.count + ")");
            bSellAllCard.onclick = function () { execSellCardStack(grp.count); };
            btnWrap.append(bSellCustomCard, bSellAllCard);
          }

          const bSellCard = mk("button", "white-space:nowrap;background:#b91c1c;border-color:#ef4444;color:#fff;font-size:11px;", "賣出");
          bSellCard.onclick = function () {
            if (!confirm("🃏 確定要賣出 1 張【" + cn + "】換取 " + unitSell.toLocaleString() + " Zeny 嗎？")) return;
            state.invCards.splice(idx, 1);
            state.zeny = (state.zeny || 0) + unitSell;
            if (typeof addLog === "function") addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💰 賣出【" + cn + "】獲得 +" + unitSell.toLocaleString() + " Zeny！", "log-sys");
            if (typeof saveAll === "function") saveAll();
            if (typeof renderUI === "function") renderUI();
          };
          btnWrap.appendChild(bSellCard);
          row.appendChild(btnWrap);
        }
        setBox.appendChild(row);
      });
      invBox.appendChild(setBox);
    });
    if (shownSets === 0) {
      invBox.appendChild(mk("div", "color:#94a3b8;padding:12px;text-align:center;", "目前倉庫尚未持有任何職業套卡（取消勾選「僅顯示有進度套卡」可查看完整 10 大職業套卡圖鑑）。"));
    }
    injectSingleSellButtons();
    return;
  }

  if ((curBankCat === "all" || curBankCat === "card") && Array.isArray(state.invCards)) {
    let cardDisplayList = state.invCards.map(function (cid, origIdx) { return { cid: cid, idx: origIdx }; });
    if (curBankSort === "desc") {
      cardDisplayList.sort(function (a, b) { return getBankCardSortScore(b.cid) - getBankCardSortScore(a.cid); });
    } else if (curBankSort === "asc") {
      cardDisplayList.sort(function (a, b) { return getBankCardSortScore(a.cid) - getBankCardSortScore(b.cid); });
    }
       const cardGroups = [];

    const cardGroupMap = new Map();
    cardDisplayList.forEach(function (entry) {
      const cd = resolveCardMeta(entry.cid);
      if (curBankCat === "card" && curBankSubCat !== "all" && getCardTargetSlotKey(cd) !== curBankSubCat) return;
      const cKey = cd.name || entry.cid;

      if (!cardGroupMap.has(cKey)) {
        const cg = { cd: cd, firstIdx: entry.idx, idxs: [entry.idx], count: 1 };
        cardGroupMap.set(cKey, cg);
        cardGroups.push(cg);
      } else {
        const existCg = cardGroupMap.get(cKey);
        existCg.idxs.push(entry.idx);
        existCg.count++;
      }
    });
    const calcCardNpcSellPrice = function (cd) {
      const sumStat = (cd.atk || 0) + (cd.matk || 0) + (cd.def || 0) * 2;
      const baseVal = (cd.name || "").includes("MVP") || sumStat >= 160 ? 2500000 : ((typeof SET_CORE_CARDS !== "undefined" && SET_CORE_CARDS.has(cd.name)) || sumStat >= 55 ? 250000 : 15000);
      return hasMerchantDiscount() ? Math.floor(baseVal * 1.24) : baseVal;
    };
    cardGroups.forEach(function (cg) {
      const cd = cg.cd, idx = cg.firstIdx;
      const unitSell = calcCardNpcSellPrice(cd);
      renderedCnt++;
      const row = mk("div", "", "");
      row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;margin-bottom:5px;background:#1e293b;border:1px solid #334155;border-radius:5px;";
      const left = mk("div", "min-width:0;flex:1;");
      const cTitle = mk("div", "display:flex;align-items:center;gap:6px;");
      cTitle.appendChild(mk("b", "color:#facc15;font-size:12px;", cd.name));
      if (cg.count > 1) {
        cTitle.appendChild(mk("span", "background:#713f12;color:#fef08a;border:1px solid #eab308;font-size:11px;font-weight:bold;padding:0 6px;border-radius:10px;", "× " + cg.count + " 張"));
      }
      left.appendChild(cTitle);
      left.appendChild(mk("div", "font-size:11px;color:#93c5fd;margin-top:2px;", cd.desc || "全部位通用卡片"));

      const btnWrap = mk("div", "display:flex;align-items:center;gap:4px;flex-shrink:0;");
      const bSock = mk("button", "white-space:nowrap;background:#1d4ed8;border-color:#60a5fa;color:#fff;font-weight:bold;", "鑲嵌");
      bSock.onclick = function () {
        if (typeof window._safeSocketCardPicker === "function") window._safeSocketCardPicker(idx);
        else if (typeof window._safeSocketCard === "function") window._safeSocketCard(idx);
      };
      btnWrap.appendChild(bSock);


      if (cg.count > 1) {
        const execSellCardStack = function (sellNum) {
          const totalGain = unitSell * sellNum;
          if (!confirm("🃏 確定要賣出 " + sellNum + " 張【" + cd.name + "】換取 " + totalGain.toLocaleString() + " Zeny 嗎？")) return;
          const sortedIdxs = cg.idxs.slice(0, sellNum).sort(function (a, b) { return b - a; });
          sortedIdxs.forEach(function (ci) { state.invCards.splice(ci, 1); });
          state.zeny = (state.zeny || 0) + totalGain;
          if (typeof addLog === "function") addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💰 批量賣出【" + cd.name + " ×" + sellNum + "】獲得 +" + totalGain.toLocaleString() + " Zeny！", "log-sys");
          if (typeof saveAll === "function") saveAll();
          if (typeof renderUI === "function") renderUI();
        };
        const bSellCustomCard = mk("button", "white-space:nowrap;background:#0369a1;border-color:#38bdf8;color:#fff;font-size:11px;", "賣N張");
        bSellCustomCard.title = "自填要賣出的卡片張數（1 ~ " + cg.count + "）";
        bSellCustomCard.onclick = function () {
          const raw = prompt("請輸入要賣出的【" + cd.name + "】張數（1 ~ " + cg.count + "，單張 " + unitSell.toLocaleString() + "z）：", String(cg.count - 1));
          if (raw === null) return;
          const n = Math.floor(Number(raw));
          if (!Number.isInteger(n) || n < 1 || n > cg.count) { alert("⚠️ 請輸入 1 到 " + cg.count + " 之間的有效整數！"); return; }
          execSellCardStack(n);
        };
        const bSellAllCard = mk("button", "white-space:nowrap;background:#991b1b;border-color:#f87171;color:#fecaca;font-size:11px;", "全賣(" + cg.count + ")");
        bSellAllCard.title = "一鍵賣出全部 " + cg.count + " 張【" + cd.name + "】換取 " + (unitSell * cg.count).toLocaleString() + " Zeny";
        bSellAllCard.onclick = function () { execSellCardStack(cg.count); };
        btnWrap.append(bSellCustomCard, bSellAllCard);
      }


      const bSellCard = mk("button", "white-space:nowrap;background:#b91c1c;border-color:#ef4444;color:#fff;", "賣出");
      bSellCard.title = "賣出 1 張【" + cd.name + "】換取 " + unitSell.toLocaleString() + " Zeny";
      bSellCard.onclick = function () {
        if (!confirm("🃏 確定要賣出 1 張【" + cd.name + "】換取 " + unitSell.toLocaleString() + " Zeny 嗎？")) return;
        state.invCards.splice(idx, 1);
        state.zeny = (state.zeny || 0) + unitSell;
        if (typeof addLog === "function") addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "💰 賣出【" + cd.name + "】獲得 +" + unitSell.toLocaleString() + " Zeny！", "log-sys");
        if (typeof saveAll === "function") saveAll();
        if (typeof renderUI === "function") renderUI();
      };
      btnWrap.appendChild(bSellCard);

      row.append(left, btnWrap);
      invBox.appendChild(row);
    });

  }


  if (curBankCat === "other") {
    renderedCnt++;
    const infoCard = mk("div", "inv-item");
    infoCard.appendChild(mk("b", "color:#facc15;", "📦 戰利品雜物與未強化白裝（NPC 變現專區）"));
    infoCard.appendChild(mk("div", "font-size:11px;color:#cbd5e1;margin:5px 0;", "一般怪物雜物（傑勒比結晶、三葉幸運草、蝙蝠牙等）打怪拾取時已自動折算為 Zeny 入帳；若倉庫中有打怪掉落的未強化白裝，可直接點擊下方按鈕一鍵賣給 NPC 道具商人換取 Zeny！"));
    const sellBtn = mk("button", "width:100%;background:#2980b9;border-color:#3498db;padding:6px;font-weight:bold;", "💰 一鍵將倉庫未強化白裝賣給 NPC 換取 Zeny");
    sellBtn.onclick = window._sellJunkItems;
    infoCard.appendChild(sellBtn);
    invBox.appendChild(infoCard);

    const blCard = mk("div", "inv-item", "");
    blCard.style.marginTop = "8px";
    blCard.appendChild(mk("b", "color:#fbbf24;", "🚫 自動賣出裝備黑名單（打到直接換 Zeny）"));
    const blList = Array.isArray(state.autoSellBlocklist) ? state.autoSellBlocklist : [];
    if (blList.length === 0) {
      blCard.appendChild(mk("div", "font-size:11px;color:#94a3b8;margin-top:4px;", "目前尚未設定任何自動賣出裝備（在裝備列點「🚫自動賣」即可加入）。"));
    } else {
      const tagWrap = mk("div", "display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;");
      blList.forEach(function (eqName) {
        const chip = mk("span", "display:inline-flex;align-items:center;gap:5px;background:#1e293b;border:1px solid #f59e0b;color:#fde68a;padding:3px 7px;border-radius:4px;font-size:11px;");
        chip.appendChild(mk("span", "", eqName));
        const delB = mk("button", "background:#991b1b;border:none;color:#fff;padding:1px 5px;font-size:10px;border-radius:3px;cursor:pointer;", "✖解除");
        delB.onclick = function () { window._removeEquipAutoSellBlocklist(eqName); };
        chip.appendChild(delB);
        tagWrap.appendChild(chip);
      });
      blCard.appendChild(tagWrap);
    }
    invBox.appendChild(blCard);
  }

  if (renderedCnt === 0) {
    invBox.appendChild(mk("div", "color:#666;padding:12px;text-align:center;", "此分類目前沒有道具"));
  }
  injectSingleSellButtons();
};
if (typeof renderUI === "function" && !renderUI._bank12Wrapped) {
  const origRenderBank12 = renderUI;
  renderUI = function () {
    const res = origRenderBank12.apply(this, arguments);
    if (typeof window.renderBankWith12Cats === "function") window.renderBankWith12Cats();
    return res;
  };
  renderUI._bank12Wrapped = true;
}
setInterval(function () {
  const invBox = document.getElementById("inv-list");
  if (!invBox || invBox.offsetParent === null) return;
  const firstTxt = invBox.firstElementChild ? invBox.firstElementChild.textContent : "";
  if (firstTxt.includes("norm_") || firstTxt.includes("ex_") || firstTxt.includes("shop_")) {
    if (typeof window.renderBankWith12Cats === "function") window.renderBankWith12Cats();
  }
}, 1000);

function runAutoSellJunkTick() {
try {
if (typeof state === "undefined" || !Array.isArray(state.invEq)) return;

// 1. 優先自動賣出「🚫自動賣黑名單」內的未強化裝備（不受 15 件門檻限制，打到立刻變現）
const blList = Array.isArray(state.autoSellBlocklist) ? state.autoSellBlocklist : [];
if (blList.length > 0) {
  let blSold = 0, blGain = 0;
  for (let i = state.invEq.length - 1; i >= 0; i--) {
    const it = state.invEq[i];
    if ((it.refine || 0) === 0 && (!it.cards || it.cards.length === 0)) {
      const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
      const eName = db ? db.name : String(it.dbId || "").replace(/^(ex_|norm_)/, "");
      if (blList.includes(eName)) {
        blGain += calcEquipSellPrice(it);
        state.invEq.splice(i, 1);
        blSold++;
      }
    }
  }
  if (blSold > 0) {
    state.zeny = (state.zeny || 0) + blGain;
    if (typeof addLog === "function") {
      addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🚫 [黑名單自動賣] 售出 " + blSold + " 件指定裝備，獲得 +" + blGain.toLocaleString() + " Zeny！", "log-sys");
    }
    if (typeof saveAll === "function") saveAll();
    if (typeof renderUI === "function") renderUI();
  }
}

// 2. 原有「🤖 自動清白裝」滿包清理機制（嚴格保護商人購買裝備、神裝與角色卸下裝備不被誤賣）
if (!state.autoSellJunk || state.invEq.length <= 50) return;

let soldCount = 0;
let totalGain = 0;
for (let i = state.invEq.length - 1; i >= 0; i--) {
if (state.invEq.length <= 35) break;
const it = state.invEq[i];
const idStr = String(it.dbId || "");
if ((it.refine || 0) === 0 && (!it.cards || it.cards.length === 0) && !idStr.startsWith("ex_") && !idStr.startsWith("shop_") && !it._fromShop && !it._unequipped) {
totalGain += calcEquipSellPrice(it);
state.invEq.splice(i, 1);
soldCount++;
}
}


if (soldCount > 0) {
state.zeny = (state.zeny || 0) + totalGain;
if (typeof addLog === "function") {
addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🤖 自動清包賣出 " + soldCount + " 件多餘白裝，獲得 +" + totalGain + " Zeny！", "log-sys");
}
if (typeof saveAll === "function") saveAll();
if (typeof renderUI === "function") renderUI();
}
} catch (e) {}
}
function attachNoFlickerObserver() {
  if (window._wpnObserverAttached) return;
  window._wpnObserverAttached = true;
  setInterval(function () {
    try {
      injectShopAndAutoSellUI();
      const invBox = document.getElementById("inv-list");
      if (invBox && invBox.offsetParent !== null) injectSingleSellButtons();
    } catch (e) {}
  }, 1000);
}

(function installModalEscAndSticky() {
  const MODAL_IDS = [
    "ro-refine-modal",
    "ro-orecraft-modal",
    "ro-alchemylab-modal",
    "ro-vauction-modal",
    "ro-merchant-modal",
    "ro-wiki-modal",
    "ro-dropguide-modal"
  ];
  const st = document.createElement("style");
  st.textContent = MODAL_IDS.map(function (id) {
    return "#" + id + " > div:first-child { position: sticky !important; top: -15px !important; z-index: 20 !important; background: inherit !important; padding-top: 10px !important; margin-top: -10px !important; cursor: move !important; user-select: none !important; }";
  }).join("\n");
  document.head.appendChild(st);

  let dragModal = null, dragOffX = 0, dragOffY = 0;
  document.addEventListener("mousedown", function (e) {
    if (e.target && e.target.closest && e.target.closest("button, input, select, label")) return;
    for (let i = 0; i < MODAL_IDS.length; i++) {
      const m = document.getElementById(MODAL_IDS[i]);
      if (m && m.style.display !== "none" && m.firstElementChild && m.firstElementChild.contains(e.target)) {
        const rect = m.getBoundingClientRect();
        m.style.transform = "none";
        m.style.left = rect.left + "px";
        m.style.top = rect.top + "px";
        dragModal = m;
        dragOffX = e.clientX - rect.left;
        dragOffY = e.clientY - rect.top;
        e.preventDefault();
        break;
      }
    }
  });
  document.addEventListener("mousemove", function (e) {
    if (!dragModal) return;
    const maxL = Math.max(0, window.innerWidth - 120);
    const maxT = Math.max(0, window.innerHeight - 60);
    dragModal.style.left = Math.min(maxL, Math.max(0, e.clientX - dragOffX)) + "px";
    dragModal.style.top = Math.min(maxT, Math.max(0, e.clientY - dragOffY)) + "px";
  });
  document.addEventListener("mouseup", function () {
    dragModal = null;
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.keyCode === 27) {
      for (let i = 0; i < MODAL_IDS.length; i++) {
        const m = document.getElementById(MODAL_IDS[i]);
        if (m && m.style.display !== "none") {
          m.style.display = "none";
          e.preventDefault();
          break;
        }
      }
    }
  });

  document.addEventListener("mousedown", function (e) {
    if (e.target && e.target.closest && e.target.closest("button, input, select, label")) return;
    for (let i = 0; i < MODAL_IDS.length; i++) {
      const m = document.getElementById(MODAL_IDS[i]);
      if (m && m.style.display !== "none" && !m.contains(e.target)) {
        m.style.display = "none";
        break;
      }
    }
  });
})();

// ==================== 條件連續技自動執行引擎 ====================
  const COND_LABELS = {
    always: "無條件連擊",
    petrified: "目標石化中",
    frozen: "目標冰凍/冰結中",
    stunned: "目標暈眩/定身/沉默中",
    blinded: "目標黑暗致盲中",
    poisoned: "目標中毒中",
    bleeding: "目標灼燒/出血中",
    lex_aeterna: "目標天使之怒(雙倍)中",
    white_imprison: "目標白色監獄中",
    spider_web: "目標蜘蛛絲束縛中",
    debuffed: "目標帶有異常/烙印",
    mob_low_hp: "目標HP低於50%",
    self_low_hp: "自身HP低於60%"
  };

  function checkComboConditionMet(cond, c, st, mob) {
    const now = Date.now();
    if (!cond || cond === "none") return false;
    if (cond === "always") return true;
    if (cond === "self_low_hp") {
      return (c.hp || 0) > 0 && (c.hp / Math.max(1, st.maxHp || 100)) < 0.60;
    }
    if (!mob || mob.curHp <= 0) return false;
    if (cond === "petrified") return (mob._petrifiedUntil || 0) > now;
    if (cond === "frozen") return (mob._frozenUntil || 0) > now || (mob._frostMistyUntil || 0) > now;
    if (cond === "stunned") {
      return (mob._stunUntil || 0) > now || (mob._stasisUntil || 0) > now || (mob._quietPointUntil || 0) > now ||
        (mob._debuffs && ((mob._debuffs.lex_divina || 0) > now || (mob._debuffs.silentium || 0) > now || (mob._debuffs.loki_veil || 0) > now || (mob._debuffs.man_hole || 0) > now || (mob._debuffs.siren_voice || 0) > now || (mob._debuffs.deep_sleep_lullaby || 0) > now));
    }
    if (cond === "blinded") {
      return (mob._blindUntil || 0) > now || (mob._debuffs && ((mob._debuffs.chaos_panic || 0) > now || (mob._debuffs.wink_charm || 0) > now || (mob._debuffs.pang_voice || 0) > now));
    }
    if (cond === "poisoned") return (mob._poisonUntil || 0) > now;
    if (cond === "bleeding") return (mob._bleedUntil || 0) > now;
    if (cond === "lex_aeterna") return !!(mob._debuffs && (mob._debuffs.lex_aeterna || 0) > now);
    if (cond === "white_imprison") return (mob._whiteImprisonUntil || 0) > now;
    if (cond === "spider_web") return (mob._spiderWebUntil || 0) > now;
    if (cond === "mob_low_hp") return (mob.maxHp || 0) > 0 && (mob.curHp / mob.maxHp) < 0.50;
    if (cond === "debuffed") {
      const hasTimed = (mob._petrifiedUntil || 0) > now || (mob._frozenUntil || 0) > now || (mob._frostMistyUntil || 0) > now ||
        (mob._stunUntil || 0) > now || (mob._blindUntil || 0) > now || (mob._poisonUntil || 0) > now ||
        (mob._bleedUntil || 0) > now || (mob._spiderWebUntil || 0) > now || (mob._oleoOilUntil || 0) > now ||
        (mob._inqBrandUntil || 0) > now || (mob._inqJudgeBrandUntil || 0) > now || (mob._galeMarkUntil || 0) > now ||
        (mob._soundBlendUntil || 0) > now || (mob._reverbFieldUntil || 0) > now || (mob._acidZoneUntil || 0) > now ||
        (mob._armorDestroyedUntil || 0) > now || (mob._meltdownUntil || 0) > now || (mob._whiteImprisonUntil || 0) > now ||
        (mob._weaponBrokenUntil || 0) > now || (mob._cometVulnUntil || 0) > now || (mob._deadlyProjUntil || 0) > now ||
        (mob._arrulloUntil || 0) > now || (mob._pressureUntil || 0) > now || (mob._tarotWeakAtkUntil || 0) > now ||
        (mob._tarotVulnUntil || 0) > now || (mob._unluckyUntil || 0) > now || (mob._stasisUntil || 0) > now || (mob._quietPointUntil || 0) > now;
      const hasDebuffObj = mob._debuffs && Object.keys(mob._debuffs).some(function (dk) { return (mob._debuffs[dk] || 0) > now; });
      return hasTimed || !!hasDebuffObj;
    }
    return false;
  }

  function executeFollowupComboSkill(idx, c, mob, cond, nextSkKey) {
    if (!c || c.hp <= 0 || c._deadUntil || !nextSkKey || typeof SKILLS === "undefined") return;
    const sk = SKILLS[nextSkKey];
    const learnedLv = (c.skills && c.skills[nextSkKey]) || 0;
    if (!sk || learnedLv <= 0) return;
    if (c.activeBuffs && (c.activeBuffs.berserk || 0) > Date.now()) return;

    const st = typeof getStats === "function" ? getStats(c) : c;
    const manaSaveMult = 1 - ((c.skills && c.skills.mana_recharge) || 0) * 0.04;
    const spNeed = Math.max(5, Math.floor((sk.sp || 15) * (0.4 + learnedLv * 0.08) * manaSaveMult));
    if ((c.sp || 0) < spNeed) return;

    const condLabel = COND_LABELS[cond] || cond;

    if (sk.type === "heal") {
      c.sp -= spNeed;
      const cInt = (c.stats && c.stats.INT) || 10;
      const healAmt = Math.max(50, Math.floor(((c.baseLv || 10) + cInt) * (1.2 + learnedLv * 0.55)));
      c.hp = Math.min(st.maxHp || 100, c.hp + healAmt);
      addLog(idx, "🔗【條件連續技】(" + condLabel + ") ➔ 緊接著施放《" + sk.name + " Lv." + learnedLv + "》恢復 +" + healAmt + " HP！", "log-heal");
      return;
    }

    if (sk.type === "buff") {
      c.sp -= spNeed;
      if (!c.activeBuffs) c.activeBuffs = {};
      const durSec = 60 + learnedLv * 18;
      c.activeBuffs[nextSkKey] = Date.now() + durSec * 1000;
      addLog(idx, "🔗【條件連續技】(" + condLabel + ") ➔ 緊接著施放《" + sk.name + " Lv." + learnedLv + "》(" + durSec + "秒)！", "log-sys");
      return;
    }

    if (!mob || mob.curHp <= 0) return;
    c.sp -= spNeed;
    const dmg = Math.floor((sk.type === "magic" ? st.matk : st.atk) * ((sk.mult || 2.0) + learnedLv * 0.25));
    mob.curHp -= dmg;
    addLog(idx, "🔗【條件連續技】(" + condLabel + ") ➔ 緊接著施放《" + sk.name + " Lv." + learnedLv + "》對【" + mob.name + "】造成 " + dmg + " 傷害！", "log-skill");
  }

  function hookComboOnAddLog() {
    if (typeof addLog !== "function" || addLog._comboHooked) return;
    const prevLog = addLog;
    addLog = function (idx, msg, cls) {
      const res = prevLog.apply(this, arguments);
      try {
        if (typeof msg === "string" && msg.includes("施放") && msg.includes("《") && !msg.includes("🔗【條件連續技】")) {
          const c = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[idx] : null;
          const mob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
           if (c && Array.isArray(c.skillRules) && typeof SKILLS !== "undefined") {
            const matchedRule = c.skillRules.find(function (r) {
              if (!r || !r.enabled || !r.skKey) return false;
              const hasChain = (Array.isArray(r.comboChain) && r.comboChain.some(function (st) { return st && st.cond && st.cond !== "none" && st.skKey; })) ||
                (r.comboCond && r.comboCond !== "none" && r.comboNextSk);
              if (!hasChain) return false;
              const skObj = SKILLS[r.skKey];
              return skObj && msg.includes("《" + skObj.name);
            });
            if (matchedRule && !c._inComboChain) {
              const chainList = (Array.isArray(matchedRule.comboChain) && matchedRule.comboChain.length > 0)
                ? matchedRule.comboChain
                : [{ cond: matchedRule.comboCond, skKey: matchedRule.comboNextSk, repeat: !!matchedRule.comboRepeatWhileCond }];
              const stNow = typeof getStats === "function" ? getStats(c) : c;
              const stopSpPct = (matchedRule.stopSpPct !== undefined) ? Number(matchedRule.stopSpPct) : 10;
              c._inComboChain = true;
              try {
                for (let cIdx = 0; cIdx < chainList.length; cIdx++) {
                  const stepCfg = chainList[cIdx];
                  if (!stepCfg || !stepCfg.cond || stepCfg.cond === "none" || !stepCfg.skKey) break;
                  if (((c.sp || 0) / Math.max(1, stNow.maxSp || 50)) * 100 < stopSpPct) break;
                  if (!checkComboConditionMet(stepCfg.cond, c, stNow, mob)) break;
                  const maxRepeat = (stepCfg.repeat && stepCfg.cond !== "always") ? 5 : 1;
                  for (let rep = 0; rep < maxRepeat; rep++) {
                    if (rep > 0) {
                      if (!checkComboConditionMet(stepCfg.cond, c, stNow, mob)) break;
                      if (((c.sp || 0) / Math.max(1, stNow.maxSp || 50)) * 100 < stopSpPct) break;
                    }
                    executeFollowupComboSkill(idx, c, mob, stepCfg.cond, stepCfg.skKey);
                    if (mob && mob.curHp <= 0) break;
                  }
                  if (mob && mob.curHp <= 0) break;
                }
              } finally {
                c._inComboChain = false;
              }
            }
          }
        }
      } catch (e) {}
      return res;
    };

    addLog._comboHooked = true;
  }

  const _comboHookTimer = setInterval(function () {
    hookComboOnAddLog();
    if (typeof addLog === "function" && addLog._comboHooked) clearInterval(_comboHookTimer);
  }, 300);

try { ensureAllShopEquipsInDB(); } catch (e) {}
setTimeout(function () {
cleanInvalidInvEq();
attachNoFlickerObserver();
injectSingleSellButtons();
injectShopAndAutoSellUI();
renderPartyBar();
if (typeof renderUI === "function") renderUI();
setInterval(runAutoSellJunkTick, 3000);
}, 400);


})();
// === 真實當前地圖 5 種生態魔物離線結算系統 ===
(function () {
  var lastActiveTs = Date.now();
  var offlineSettled = false;

  function settleRealOfflineProgress(offlineSec) {
    if (typeof state === "undefined" || !state || !Array.isArray(state.chars)) return;
    if (offlineSec < 15) return;
    var cappedSec = Math.min(offlineSec, 172800); // 最高補算 48 小時
    var seg1Sec = Math.min(cappedSec, 43200); // 0~12h：100% 經驗 / 100% 掉落
    var seg2Sec = Math.max(0, Math.min(cappedSec - 43200, 43200)); // 12~24h：80% 經驗 / 70% 掉落
    var seg3Sec = Math.max(0, cappedSec - 86400); // 24~48h：40% 經驗 / 40% 掉落
    var effExpSec = seg1Sec * 1.0 + seg2Sec * 0.8 + seg3Sec * 0.4;
    var effDropSec = seg1Sec * 1.0 + seg2Sec * 0.7 + seg3Sec * 0.4;
    var tierNotice = seg3Sec > 0 ? "[三段衰減:前12h 100%/12~24h 經80%掉70%/24~48h 40%]" : (seg2Sec > 0 ? "[二段衰減:前12h 100%/12~24h 經80%掉70%]" : "[前12h全額100%]");

    var isShareOn = (state.partyShare !== false);
    var perCharRes = [];

    state.chars.forEach(function (c, idx) {
      if (!c) { perCharRes.push(null); return; }
      var cMode = (c.botCfg && c.botCfg.combatMode) || c.combatMode || "solo";
      var mapData = (typeof MAPS !== "undefined" && MAPS[c.map]) ? MAPS[c.map] : (typeof MAPS !== "undefined" ? MAPS["prt_fild08"] : null);
      if (!mapData || !Array.isArray(mapData.mobs) || mapData.mobs.length === 0) { perCharRes.push(null); return; }

      // 離線掛機僅計算一般魔物（排除 MVP Boss）
      var normalMobs = mapData.mobs.filter(function (mb) { return mb && (mb.name || "").indexOf("MVP") === -1; });
      if (normalMobs.length === 0) normalMobs = mapData.mobs;

      var st = (typeof getStats === "function") ? getStats(c) : { atk: 30, matk: 30, def: 0, maxHp: 100, aspd: "1.0" };
      var power = Math.max(st.atk || 10, st.matk || 10);
      var avgHp = 0, avgMobAtk = 0;
      normalMobs.forEach(function (mb) {
        avgHp += (mb.hp || 50) * 3; // 對齊單人基礎 3 倍血量
        avgMobAtk += (mb.atk || 10) * 1.2;
      });
      avgHp = Math.max(30, avgHp / normalMobs.length);
      avgMobAtk = Math.max(5, avgMobAtk / normalMobs.length);

      // 檢查地圖建議最低等級與角色攻防存活能力（避免 1 等初心者離線屠殺高階地圖）
      var lvMatchOff = (mapData.name || "").match(/Lv\.(\d+)/);
      var mapMinLv = lvMatchOff ? parseInt(lvMatchOff[1], 10) : 1;
      var curBaseLv = c.baseLv || 1;
      var netDamageTaken = Math.max(1, avgMobAtk - (st.def || 0));
      var tooWeakForMap = (curBaseLv + 20 < mapMinLv) || (netDamageTaken > (st.maxHp || 100) * 0.45) || (power * 25 < avgHp);

      var secPerKill = Math.max(6.5, Math.min(25.0, (avgHp / Math.max(15, power)) * 3.5));
      var expKills = (cMode === "support" || tooWeakForMap) ? 0 : Math.max(1, Math.floor(effExpSec / secPerKill));
      var dropKills = (cMode === "support" || tooWeakForMap) ? 0 : Math.max(1, Math.floor(effDropSec / secPerKill));

      var killCounts = new Array(normalMobs.length).fill(0);
      var sumBase = 0;
      var sumJob = 0;
      var sumZeny = 0;
      var lootNames = [];

      for (var k = 0; k < expKills; k++) {
        var mIdx = k % normalMobs.length;
        var mb = normalMobs[mIdx];
        killCounts[mIdx]++;
        sumBase += (mb.exp || 15);
        sumJob += (mb.jexp || 10);
      }

      for (var d = 0; d < dropKills; d++) {
        var dIdx = d % normalMobs.length;
        var dMb = normalMobs[dIdx];
        sumZeny += typeof window.calcMobZenyDrop === "function" ? window.calcMobZenyDrop(dMb.zeny) : Math.floor((dMb.zeny || 10) * 2.0);
        if (dMb.eq && Math.random() < 0.008 && Array.isArray(state.invEq)) {
          var offEqPick = Array.isArray(dMb.eq) ? dMb.eq[Math.floor(Math.random() * dMb.eq.length)] : dMb.eq;
          var eqObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (x) { return x.name === offEqPick || x.id === offEqPick; }) : null;
          if (eqObj) {
            state.invEq.push({ uid: Date.now() + Math.random(), dbId: eqObj.id, refine: 0, cards: [] });
            if (lootNames.indexOf(eqObj.name) === -1) lootNames.push(eqObj.name);
          }
        }
        var offCardProb = typeof window.calcCardDropPct === "function"
          ? window.calcCardDropPct(c.map, dMb.card, false) / 100
          : 0.0004;
        if (dMb.card && Math.random() < offCardProb && Array.isArray(state.invCards)) {
          var cdObj = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.name === dMb.card || x.id === dMb.card; }) : null;
          if (cdObj) {
            state.invCards.push(cdObj.id);
            if (lootNames.indexOf(cdObj.name) === -1) lootNames.push(cdObj.name);
          }
        }
      }

      state.zeny = (state.zeny || 0) + sumZeny;
      var detailParts = [];
      for (var j = 0; j < normalMobs.length; j++) {
        if (killCounts[j] > 0) detailParts.push(normalMobs[j].name + "×" + killCounts[j]);
      }
      perCharRes.push({
        idx: idx,
        c: c,
        mapName: mapData.name,
        kills: expKills,
        tooWeak: tooWeakForMap,
        sumBase: sumBase,
        sumJob: sumJob,
        sumZeny: sumZeny,
        detailParts: detailParts,
        lootNames: lootNames
      });
    });

    // 結算經驗（勾選「組隊均分」時，同小隊同地圖且 Base 等級差 15 級以內成員平分總經驗）
    perCharRes.forEach(function (item) {
      if (!item) return;
      var c = item.c;
      var finalBase = item.sumBase;
      var finalJob = item.sumJob;
      var shareTag = "";

      if (isShareOn && (c.partyId || 0) > 0 && !item.tooWeak) {
        var mates = perCharRes.filter(function (m) {
          return m && !m.tooWeak && (m.c.partyId || 0) === c.partyId && m.c.map === c.map;
        });
        if (mates.length > 1) {
          var totB = 0, totJ = 0, maxDiff = 0;
          mates.forEach(function (m) {
            totB += m.sumBase;
            totJ += m.sumJob;
            var d = Math.abs((m.c.baseLv || 1) - (c.baseLv || 1));
            if (d > maxDiff) maxDiff = d;
          });
          var penaltyMult = maxDiff <= 15 ? 1.0 : Math.max(0.10, 1.0 - (maxDiff - 15) * 0.02);
          finalBase = Math.max(1, Math.floor((totB / mates.length) * penaltyMult));
          finalJob = Math.max(1, Math.floor((totJ / mates.length) * penaltyMult));
          shareTag = "（同圖" + mates.length + "人均分" + (penaltyMult < 1.0 ? ("·等差懲罰" + Math.round(penaltyMult * 100) + "%") : "") + "）";
        }
      }


      if (typeof giveExp === "function" && (finalBase > 0 || finalJob > 0)) {
        giveExp(item.idx, finalBase, finalJob);
      }

      var lootStr = item.lootNames.length > 0 ? ("，掉落戰利品：【" + item.lootNames.slice(0, 3).join("、") + "】") : "";
      var killStr = item.tooWeak
        ? "⚠️ 戰力/等級不足無法在該高危地圖獨立離線掛機（已自動避戰），"
        : (item.kills > 0 ? ("折算擊殺 " + item.kills + " 隻（" + item.detailParts.join("、") + "），") : "專心補助隨隊，");
      var logMsg = "★ 離線 " + cappedSec + " 秒 " + tierNotice + "（" + item.mapName + "），" + killStr + shareTag + "Base+" + finalBase.toLocaleString() + "、Job+" + finalJob.toLocaleString() + "、Zeny+" + item.sumZeny.toLocaleString() + lootStr + "！";

      if (typeof addLog === "function") {
        addLog(item.idx, logMsg, "log-sys");
      }
    });

    if (cappedSec >= 14400 && !state.autoSellJunk) {
      state.autoSellJunk = true;
      var autoBtnEl = document.getElementById("btn-auto-sell-junk");
      if (autoBtnEl && typeof updateAutoSellBtnStyle === "function") {
        updateAutoSellBtnStyle(autoBtnEl);
      }
      if (typeof addLog === "function") {
        addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🤖 偵測到離線超過 4 小時，已自動開啟「自動清白裝」防止倉庫爆滿（神裝與購買裝皆受保護）！", "log-sys");
      }
    }
    if (state.autoSellJunk && typeof runAutoSellJunkTick === "function") {
      runAutoSellJunkTick();
    }

    if (typeof saveAll === "function") saveAll(true);
    if (typeof renderUI === "function") renderUI();
  }

  // 頁面重新開啟時結算（等 3_world_db.js 與 1_core_ui.js 初始化完成）
  setTimeout(function () {
    if (!offlineSettled && typeof state !== "undefined" && state && state.lastSave) {
      var offSec = Math.floor((Date.now() - state.lastSave) / 1000);
      if (offSec > 15) {
        offlineSettled = true;
        settleRealOfflineProgress(offSec);
      }
    }
  }, 500);

  // 瀏覽器切換分頁休眠回來時也自動補算
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      lastActiveTs = Date.now();
    } else {
      var hiddenSec = Math.floor((Date.now() - lastActiveTs) / 1000);
      if (hiddenSec > 20) {
        settleRealOfflineProgress(hiddenSec);
      }
      lastActiveTs = Date.now();
    }
  });
})();
// ==================== 流氓「抄襲」與魅影「繁殖」三記憶槽選擇器 UI ====================
function renderPlagiarismSelector() {
  if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
  const c = state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0];
  if (!c) return;
  const pLv = (c.skills && c.skills.plagiarism) || 0;
  const repLv = (c.skills && c.skills.reproduce) || 0;
  const hasPreserve = (c.skills && c.skills.preserve) > 0;
  const oldBox = document.getElementById("ro-plagiarism-box");

  // 隱藏技能樹列表中虛擬的 plagiarized_cast、plagiarized_cast2 與 reproduced_cast 條目
  const skBox = document.getElementById("skills-box");
  if (skBox) {
    Array.from(skBox.querySelectorAll("button[onclick*='plagiarized_cast'], button[onclick*='reproduced_cast']")).forEach(function (btn) {
      const row = btn.closest(".row");
      if (row) row.style.display = "none";
    });
  }

  if (pLv <= 0 && repLv <= 0) {
    if (oldBox) oldBox.remove();
    return;
  }

  const scrollBody = document.getElementById("ro-sk-scroll-body") || skBox;
  if (!scrollBody || !scrollBody.parentElement) return;

  let box = oldBox;
  if (!box) {
    box = document.createElement("div");
    box.id = "ro-plagiarism-box";
    box.style.cssText = "margin:0 0 8px 0;padding:8px 10px;background:linear-gradient(90deg,#1e1b4b,#312e81);border:1px solid #818cf8;border-radius:6px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;";
    scrollBody.parentElement.insertBefore(box, scrollBody);
  }

  const curPick1 = c.plagiarizedSkill || "";
  const curPick2 = c.plagiarizedSkill2 || "";
  const curRep = c.reproducedSkill || "";
  const stateSig = curPick1 + "|" + curPick2 + "|" + curRep + "|" + pLv + "|" + repLv + "|" + (hasPreserve ? 1 : 0) + "|" + activeIdx;
  if (box.dataset.sig === stateSig) return;
  box.dataset.sig = stateSig;
  box.innerHTML = "";

  const title = document.createElement("div");
  title.style.cssText = "font-size:12px;font-weight:bold;color:#e0e7ff;";
  title.textContent = repLv > 0
    ? ("📋 抄襲(上限Lv." + pLv + ") & 繁殖三轉技(上限Lv." + repLv + ")：")
    : (hasPreserve ? ("📋 抄襲記憶技 [雙重抄襲已解鎖] (上限 Lv." + pLv + ")：") : ("📋 流氓抄襲記憶技 (上限 Lv." + pLv + ")："));
  box.appendChild(title);

   const selWrap = document.createElement("div");
  selWrap.style.cssText = "display:flex;flex-wrap:nowrap;gap:6px;align-items:center;width:100%;";
  const pool = window.PLAGIARISM_POOL || {};

  function buildSlotSelect(slotNum, curVal, otherVal) {
    const sel = document.createElement("select");
    sel.style.cssText = "flex:1;min-width:0;background:#0f172a;color:" + (slotNum === 1 ? "#facc15" : "#4ade80") + ";border:1px solid " + (slotNum === 1 ? "#6366f1" : "#22c55e") + ";border-radius:4px;padding:4px 6px;font-size:11px;font-weight:bold;cursor:pointer;text-overflow:ellipsis;";
    Object.keys(pool).forEach(function (k) {
      const opt = document.createElement("option");
      opt.value = k;
      const typeTxt = pool[k].type === "magic" ? "魔法" : (pool[k].type === "passive" ? "普攻被動" : (pool[k].type === "heal" ? "治癒" : "物理"));
      const prefix = slotNum === 1 ? "[抄襲] " : "[雙抄] ";
      const cleanName = (pool[k].name || "").replace(/^抄襲：/, "");
      const isDup = k && otherVal && k === otherVal;
      opt.textContent = k ? (prefix + cleanName + " (Lv." + pLv + " / " + typeTxt + ")" + (isDup ? " [已記憶]" : "")) : (prefix + cleanName);
      if (k === curVal) opt.selected = true;
      if (isDup && k !== curVal) opt.disabled = true;
      sel.appendChild(opt);
    });
    sel.onchange = function () {
      if (slotNum === 1) c.plagiarizedSkill = sel.value;
      else c.plagiarizedSkill2 = sel.value;
      if (typeof syncPlagiarismSkillMeta === "function") syncPlagiarismSkillMeta(c);
      if (typeof saveAll === "function") saveAll();
      if (typeof addLog === "function" && sel.value && pool[sel.value]) {
        const tag = slotNum === 1 ? "【抄襲】" : "【雙抄】";
        addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "📋 成功記憶了" + tag + "【" + pool[sel.value].name.replace(/^抄襲：/, "") + " Lv." + pLv + "】！", "log-sys");
      }
      box.dataset.sig = "";
      renderPlagiarismSelector();
    };
    return sel;
  }

  if (pLv > 0) {
    selWrap.appendChild(buildSlotSelect(1, curPick1, curPick2));
    if (hasPreserve) {
      selWrap.appendChild(buildSlotSelect(2, curPick2, curPick1));
    }
  }

  if (repLv > 0) {
    const repPool = window.REPRODUCE_POOL || {};
    const repSel = document.createElement("select");
    repSel.style.cssText = "flex:1;min-width:0;background:#0f172a;color:#f472b6;border:1px solid #ec4899;border-radius:4px;padding:4px 6px;font-size:11px;font-weight:bold;cursor:pointer;text-overflow:ellipsis;";
    Object.keys(repPool).forEach(function (k) {
      const opt = document.createElement("option");
      opt.value = k;
      const typeTxt = repPool[k].type === "magic" ? "魔法" : (repPool[k].type === "heal" ? "治癒" : "物理");
      const cleanRepName = (repPool[k].name || "").replace(/^繁殖：/, "");
      opt.textContent = k ? ("[繁殖] " + cleanRepName + " (Lv." + repLv + " / " + typeTxt + ")") : ("[繁殖] " + cleanRepName);
      if (k === curRep) opt.selected = true;
      repSel.appendChild(opt);
    });

    repSel.onchange = function () {
      c.reproducedSkill = repSel.value;
      if (typeof syncPlagiarismSkillMeta === "function") syncPlagiarismSkillMeta(c);
      if (typeof saveAll === "function") saveAll();
      if (typeof addLog === "function" && repSel.value && repPool[repSel.value]) {
        addLog(typeof activeIdx !== "undefined" ? activeIdx : 0, "🧬 成功透過《繁殖》記憶了三轉技能【" + repPool[repSel.value].name + " Lv." + repLv + "】！", "log-sys");
      }
      box.dataset.sig = "";
      renderPlagiarismSelector();
    };
    selWrap.appendChild(repSel);
  }

  box.appendChild(selWrap);
}

setInterval(function () {
  const pSk = document.getElementById("ro-page-skill");
  if (pSk && pSk.style.display === "none") return;
  renderPlagiarismSelector();
}, 800);

// ==================== 角色改名輸入框防跳動保護 ====================
(function installSafeCharRename() {
  function bindNameInputGuard() {
    const inp = document.getElementById("c-name") || document.getElementById("char-name");
    if (!inp || inp.dataset.renameGuarded) return;
    inp.dataset.renameGuarded = "1";

    inp.addEventListener("focus", function () {
      inp.dataset.editing = "1";
    });

    inp.addEventListener("input", function () {
      inp.dataset.editing = "1";
    });

    function commitRename() {
      inp.dataset.editing = "";
      try {
        if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
        const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
        const c = state.chars[idx];
        if (!c) return;
        const newName = (inp.value || "").trim();
        if (newName && newName !== c.name) {
          c.name = newName;
          const bar = document.getElementById("ro-multi-party-bar");
          if (bar) bar.dataset.lastSig = "";
          const win = document.getElementById("ro-classic-mid-win");
          if (win) win.dataset.lastSig = "";
          if (typeof saveAll === "function") saveAll();
          if (typeof renderUI === "function") renderUI();
        }
      } catch (e) {}
    }

    inp.addEventListener("blur", commitRename);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.keyCode === 13) {
        e.preventDefault();
        inp.blur();
      }
    });
  }

  if (typeof renderUI === "function" && !renderUI._renameSafeWrapped) {
    const origRenderRename = renderUI;
    renderUI = function () {
      const inp = document.getElementById("c-name") || document.getElementById("char-name");
      const isEditing = inp && (document.activeElement === inp || inp.dataset.editing === "1");
      const savedDraft = isEditing ? inp.value : null;
      const savedSelStart = isEditing ? inp.selectionStart : null;
      const savedSelEnd = isEditing ? inp.selectionEnd : null;

      const res = origRenderRename.apply(this, arguments);
      bindNameInputGuard();

      if (isEditing) {
        const curInp = document.getElementById("c-name") || document.getElementById("char-name");
        if (curInp && savedDraft !== null) {
          curInp.value = savedDraft;
          if (document.activeElement !== curInp) curInp.focus();
          if (savedSelStart !== null && savedSelEnd !== null) {
            try { curInp.setSelectionRange(savedSelStart, savedSelEnd); } catch (e) {}
          }
        }
      }
      return res;
    };
    renderUI._renameSafeWrapped = true;
  }

  setInterval(function () {
    bindNameInputGuard();
    document.querySelectorAll("body > div").forEach(function (el) {
      const txt = el.textContent || "";
      if (txt.includes("確定") && txt.includes("取消") && el.querySelector("input")) {
        const st = window.getComputedStyle(el);
        if (st.position === "fixed" || st.position === "absolute") {
          el.style.zIndex = "999999";
          el.style.top = "50%";
          el.style.left = "50%";
          el.style.transform = "translate(-50%, -50%)";
          el.style.maxHeight = "88vh";
          el.style.overflowY = "auto";
        }
      }
    });
  }, 1000);

})();

// ==================== 全域裝備穿戴嚴格守門員（攔截所有 equipItem 呼叫） ====================
(function installGlobalEquipGatekeeper() {
  function isolateAllCharEquips() {
    try {
      if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
      const seenObjs = new Set();
      const seenItems = new Set();
      state.chars.forEach(function (ch) {
        if (!ch) return;
        if (!ch.equip || typeof ch.equip !== "object" || seenObjs.has(ch.equip)) {
          const src = (ch.equip && typeof ch.equip === "object") ? ch.equip : {};
          const cloned = {};
          Object.keys(src).forEach(function (sl) {
            const it = src[sl];
            cloned[sl] = it ? Object.assign({}, it, { cards: Array.isArray(it.cards) ? it.cards.slice() : [] }) : null;
          });
          ch.equip = cloned;
        }
        Object.keys(ch.equip).forEach(function (sl) {
          const it = ch.equip[sl];
          if (it && typeof it === "object") {
            if (seenItems.has(it)) {
              ch.equip[sl] = Object.assign({}, it, { cards: Array.isArray(it.cards) ? it.cards.slice() : [] });
            }
            seenItems.add(ch.equip[sl]);
          }
        });
        seenObjs.add(ch.equip);
      });
    } catch (e) {}
  }
  setInterval(isolateAllCharEquips, 500);


    function wrapEquipItem() {
    const targetFn = window.equipItem || (typeof equipItem === "function" ? equipItem : null);
    if (!targetFn || targetFn._strictRoWrapped) return;
    const newEquipFn = function (uid) {

      try {
        isolateAllCharEquips();
        if (typeof state === "undefined" || !Array.isArray(state.chars) || !Array.isArray(state.invEq)) return;
        const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
        const c = state.chars[idx];
        const invIdx = state.invEq.findIndex(function (x) { return x && String(x.uid) === String(uid); });
        if (!c || invIdx === -1) return;
        const it = state.invEq[invIdx];
        if (typeof window.checkCharCanEquip === "function") {
          const chk = window.checkCharCanEquip(c, it.dbId);
          if (!chk.ok) { alert(chk.msg); return; }
        }
        const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
        const rawName = db ? db.name : String(it.dbId || "").replace(/^(ex_|norm_|shop_)/, "");
        let targetSlot = (db && db.slot) || "r_hand";
        if (targetSlot === "weapon") {
          targetSlot = "r_hand";
        } else if (targetSlot === "shield") {
          targetSlot = "l_hand";
        } else if (targetSlot === "acc") {
          targetSlot = !c.equip.acc1 ? "acc1" : (!c.equip.acc2 ? "acc2" : "acc1");
        }
        const is2H = (targetSlot === "r_hand") && !/弓|弩/.test(rawName) && ((db && db.hand === "2h") || /雙手|巨劍|拳刃|剛尼爾|三叉戟|毀滅之杖|大巫師|龍息|天龍|風鷹|影武|神匠|電子吉他|薔薇軟鞭/.test(rawName));
        if (c.equip[targetSlot]) {
          unequipSlot(targetSlot, true);
        }
        if (is2H && c.equip.l_hand) {
          unequipSlot("l_hand", true);
        }
        const equippedCopy = {
          uid: Number(it.uid) || (Date.now() * 1000 + Math.floor(Math.random() * 999)),
          dbId: it.dbId,
          refine: it.refine || 0,
          cards: Array.isArray(it.cards) ? it.cards.slice() : []
        };
        if (it.odinAttr) equippedCopy.odinAttr = it.odinAttr;
        c.equip[targetSlot] = equippedCopy;
        state.invEq.splice(invIdx, 1);

        const slotZh = { head_top: "頭上", head_mid: "頭中", head_low: "頭下", armor: "鎧甲", r_hand: "右手", l_hand: "左手", garment: "披肩", shoes: "鞋子", acc1: "飾品1", acc2: "飾品2" };
        if (typeof addLog === "function") {
          addLog(idx, "🛡️ [" + c.name + "] 裝備了 [+" + equippedCopy.refine + " " + rawName + "] 於 [" + (slotZh[targetSlot] || targetSlot) + "]", "log-sys");
        }
        const wWin = document.getElementById("ro-classic-mid-win");
        if (wWin) wWin.dataset.lastSig = "";
        if (typeof window._invalidateStatsCache === "function") window._invalidateStatsCache(c);
        if (typeof saveAll === "function") saveAll(true);
        if (typeof renderUI === "function") renderUI();
        if (typeof window.renderBankWith12Cats === "function") window.renderBankWith12Cats();
      } catch (e) {}
    };
    newEquipFn._strictRoWrapped = true;
    window.equipItem = newEquipFn;
    try { equipItem = newEquipFn; } catch (e) {}
  }
  function wrapUnequipSlot() {
    const targetUnFn = window.unequipSlot || (typeof unequipSlot === "function" ? unequipSlot : null);
    if (!targetUnFn || targetUnFn._protectWrapped) return;
    const newUnequipFn = function (slotKey, silent) {

      try {
        isolateAllCharEquips();
        if (typeof state === "undefined" || !Array.isArray(state.chars)) return;
        const idx = typeof activeIdx !== "undefined" ? activeIdx : 0;
        const c = state.chars[idx];
        if (!c || !c.equip || !c.equip[slotKey]) return;
        const oldEq = c.equip[slotKey];
        if (Array.isArray(state.invEq)) {
          const maxUid = state.invEq.reduce(function (m, x) { return Math.max(m, Number(x && x.uid) || 0); }, 0);
          const backItem = {
            uid: maxUid + 1,
            dbId: oldEq.dbId,
            refine: oldEq.refine || 0,
            cards: Array.isArray(oldEq.cards) ? oldEq.cards.slice() : [],
            _unequipped: true
          };
          if (oldEq.odinAttr) backItem.odinAttr = oldEq.odinAttr;
          state.invEq.push(backItem);
        }
        delete c.equip[slotKey];
        if (!silent && typeof addLog === "function") {
          const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === oldEq.dbId; }) : null;
          const rawName = db ? db.name : String(oldEq.dbId || "");
          addLog(idx, "📦 [" + c.name + "] 卸下了 [+" + (oldEq.refine || 0) + " " + rawName + "] 放回共用倉庫", "log-sys");
        }
        const wWin = document.getElementById("ro-classic-mid-win");
        if (wWin) wWin.dataset.lastSig = "";
        if (typeof window._invalidateStatsCache === "function") window._invalidateStatsCache(c);
        if (!silent) {
          if (typeof saveAll === "function") saveAll(true);
          if (typeof renderUI === "function") renderUI();
          if (typeof window.renderBankWith12Cats === "function") window.renderBankWith12Cats();
        }
      } catch (e) {}
    };
    newUnequipFn._protectWrapped = true;
    window.unequipSlot = newUnequipFn;
    try { unequipSlot = newUnequipFn; } catch (e) {}
  }


  function auditAllCharsEquipCompliance() {
    try {
      if (typeof state === "undefined" || !Array.isArray(state.chars) || typeof window.checkCharCanEquip !== "function") return;
      let anyStripped = false;
      state.chars.forEach(function (c, cIdx) {
        if (!c || !c.equip) return;
        const stripped = [];
        Object.keys(c.equip).forEach(function (sl) {
          const eqIt = c.equip[sl];
          if (!eqIt) return;
          const chk = window.checkCharCanEquip(c, eqIt.dbId);
          if (!chk.ok) {
            const dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === eqIt.dbId; }) : null;
            stripped.push((eqIt.refine > 0 ? "+" + eqIt.refine + " " : "") + (dbObj ? dbObj.name : eqIt.dbId));
            if (Array.isArray(state.invEq)) {
              const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
              state.invEq.push({
                uid: newUid,
                dbId: eqIt.dbId,
                refine: eqIt.refine || 0,
                cards: Array.isArray(eqIt.cards) ? eqIt.cards.slice() : [],
                _unequipped: true
              });
            }
            delete c.equip[sl];
            anyStripped = true;
          }
        });
        if (stripped.length > 0 && typeof addLog === "function") {
          addLog(cIdx, "🛡️ 【裝備合規巡檢】已自動將【" + c.name + "】不符合目前職業／等級條件的裝備：【" + stripped.join("、") + "】卸回共用倉庫！", "log-sys");
        }
      });
      if (anyStripped) {
        const win = document.getElementById("ro-classic-mid-win");
        if (win) win.dataset.lastSig = "";
        if (typeof saveAll === "function") saveAll(true);
        if (typeof renderUI === "function") renderUI();
      }
    } catch (e) {}
  }
  window.auditAllCharsEquipCompliance = auditAllCharsEquipCompliance;

  isolateAllCharEquips();
  wrapEquipItem();
  wrapUnequipSlot();
  setTimeout(function () {
    isolateAllCharEquips();
    auditAllCharsEquipCompliance();
  }, 700);

  const _eqGateTimer = setInterval(function () {
    wrapEquipItem();
    wrapUnequipSlot();
    if (typeof equipItem === "function" && equipItem._strictRoWrapped && typeof unequipSlot === "function" && unequipSlot._protectWrapped) {
      clearInterval(_eqGateTimer);
    }
  }, 500);

})();



