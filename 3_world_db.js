/**
 * 3_world_db.js - 全等級地圖庫、神裝/過渡裝/卡片屬性註冊、掉落率判定與掉寶圖鑑彈窗
 */
(function () {
  'use strict';

  // ==================== 零、全遊戲統一經濟與掉落倍率設定中心（以後只改這裡） ====================
  window.RO_ECONOMY = {
    zenyDropMult: 2.0,      // 魔物直接掉落 Zeny 倍率（線上主目標 / 怪群清怪 / 離線掛機共用）
    junkSellMult: 2.0,      // 多樣材料與雜物自動變現倍率
    merchantBuyRate: 0.8,   // 隊伍含商人時向 NPC 買東西折扣（0.8 = 8折）
    merchantSellRate: 1.24  // 隊伍含商人時賣東西給 NPC 加成（1.24 = +24%）
  };
  window.calcMobZenyDrop = function (baseZeny) {
    return Math.max(1, Math.floor((baseZeny || 10) * (window.RO_ECONOMY.zenyDropMult || 1)));
  };
  window.calcJunkZenyValue = function (estLv, focusDropMult) {
    const mult = (window.RO_ECONOMY.junkSellMult || 1) * (focusDropMult || 1);
    return Math.max(30, Math.floor((15 + (estLv || 1) * 2.5) * mult * (0.8 + Math.random() * 0.5)));
  };

  // ==================== 一、全等級地圖與魔物庫 ====================

  
const fullMaps = {
   
      prt_fild08: { name: "普隆德拉南門 (Lv.1~10)", mobs: [
      { name: "波利", size: "中", hp: 55, atk: 6, exp: 16, jexp: 12, zeny: 15, drop: "傑勒比結晶", card: "波利卡片", eq: ["蘋果頭飾"] },
      { name: "小波利", size: "小", hp: 40, atk: 4, exp: 12, jexp: 9, zeny: 12, drop: "傑勒比結晶", card: "小波利卡片", eq: [] },
      { name: "小雞", size: "小", hp: 60, atk: 7, exp: 18, jexp: 14, zeny: 18, drop: "鳥嘴", card: "小雞卡片", eq: [] },
      { name: "瘋兔", size: "小", hp: 65, atk: 8, exp: 20, jexp: 15, zeny: 20, drop: "三葉幸運草", card: "瘋兔卡片", eq: ["棉襯衫"] },
      { name: "綠棉蟲", size: "小", hp: 78, atk: 10, exp: 24, jexp: 18, zeny: 22, drop: "綠葉", card: "綠棉蟲卡片", eq: ["短劍", "木盾"] },
      { name: "蟲蛹", size: "小", hp: 85, atk: 6, exp: 25, jexp: 19, zeny: 24, drop: "蟲蛹殼", card: "蟲蛹卡片", eq: [] },
      { name: "土波利", size: "中", hp: 95, atk: 11, exp: 31, jexp: 24, zeny: 29, drop: "傑勒比結晶", card: "土波利卡片", eq: ["蘋果頭飾"] },
      { name: "首領波利", size: "中", hp: 280, atk: 18, exp: 95, jexp: 72, zeny: 85, drop: "蘋果", card: "波利卡片", eq: ["蘋果頭飾"] },
      { name: "狂暴波利", size: "中", hp: 260, atk: 20, exp: 90, jexp: 68, zeny: 80, drop: "空瓶", card: "波利卡片", eq: ["短劍"] },
      { name: "幻影波利", size: "中", hp: 250, atk: 17, exp: 88, jexp: 66, zeny: 78, drop: "傑勒比結晶", card: "波利卡片", eq: ["披肩"] },
      { name: "疾風波利", size: "中", hp: 240, atk: 19, exp: 86, jexp: 64, zeny: 76, drop: "綠葉", card: "波利卡片", eq: ["長靴"] },
      { name: "堅固瘋兔", size: "小", hp: 320, atk: 22, exp: 115, jexp: 88, zeny: 100, drop: "四葉幸運草", card: "瘋兔卡片", eq: ["棉襯衫", "髮夾"] }
      ] },

      prt_fild07: { name: "普隆德拉西門 (Lv.5~18)", mobs: [
      { name: "蝗蟲", size: "中", hp: 135, atk: 15, exp: 42, jexp: 31, zeny: 36, drop: "蝗蟲後腿", card: "蝗蟲卡片", eq: ["短劍", "皮製外套"] },
      { name: "小野豬", size: "小", hp: 120, atk: 14, exp: 38, jexp: 28, zeny: 32, drop: "野豬毛", card: "小野豬卡片", eq: ["棉襯衫", "皮製腰帶"] },
      { name: "小雞", size: "小", hp: 85, atk: 11, exp: 28, jexp: 21, zeny: 25, drop: "鳥嘴", card: "小雞卡片", eq: ["冒險衣"] },
      { name: "魔菇", size: "小", hp: 115, atk: 13, exp: 36, jexp: 28, zeny: 32, drop: "魔菇芽孢", card: "魔菇卡片", eq: ["無邊帽"] },
      { name: "大嘴鳥", size: "大", hp: 165, atk: 18, exp: 56, jexp: 42, zeny: 48, drop: "鳥嘴", card: "大嘴鳥卡片", eq: ["長靴", "鐵製鎧甲"] },
      { name: "野豬", size: "中", hp: 185, atk: 20, exp: 64, jexp: 48, zeny: 55, drop: "野豬毛", card: "野豬卡片", eq: ["披肩", "過度的改變"] },
      { name: "搖滾蝗蟲", size: "小", hp: 245, atk: 25, exp: 88, jexp: 66, zeny: 75, drop: "蝗蟲後腿", card: "搖滾蝗蟲卡片", eq: ["長柄短劍"] },
      { name: "幻影蝗蟲", size: "中", hp: 480, atk: 32, exp: 165, jexp: 125, zeny: 140, drop: "蝗蟲後腿", card: "蝗蟲卡片", eq: ["長柄短劍"] },
      { name: "龐德(聲波)", size: "中", hp: 1650, atk: 68, exp: 620, jexp: 460, zeny: 480, drop: "歌唱之草", card: "蝗蟲卡片", eq: ["魯特琴"] }
      ] },

      prt_fild06: { name: "普隆德拉東門 (Lv.5~16)", mobs: [
      { name: "綠棉蟲", size: "小", hp: 85, atk: 10, exp: 26, jexp: 20, zeny: 25, drop: "黏稠液體", card: "綠棉蟲卡片", eq: ["木盾"] },
      { name: "波利", size: "中", hp: 55, atk: 6, exp: 16, jexp: 12, zeny: 15, drop: "傑勒比結晶", card: "波利卡片", eq: ["蘋果頭飾"] },
      { name: "瘋兔", size: "小", hp: 65, atk: 8, exp: 20, jexp: 15, zeny: 20, drop: "三葉幸運草", card: "瘋兔卡片", eq: ["棉襯衫"] },
      { name: "土波利", size: "中", hp: 95, atk: 11, exp: 31, jexp: 24, zeny: 29, drop: "傑勒比結晶", card: "土波利卡片", eq: [] },
      { name: "蒼蠅", size: "小", hp: 110, atk: 15, exp: 38, jexp: 28, zeny: 35, drop: "蒼蠅翅膀", card: "蒼蠅卡片", eq: [] },
      { name: "蜂兵", size: "小", hp: 135, atk: 18, exp: 46, jexp: 35, zeny: 42, drop: "蜂蜜", card: "蜂兵卡片", eq: ["髮夾"] },
      { name: "羅達蛙", size: "中", hp: 145, atk: 16, exp: 50, jexp: 38, zeny: 45, drop: "青蛙蛋", card: "羅達蛙卡片", eq: ["圓盾"] },
      { name: "克瑞米", size: "小", hp: 165, atk: 19, exp: 58, jexp: 44, zeny: 50, drop: "蝴蝶翅膀", card: "克瑞米卡片", eq: [] },
      { name: "堅固綠棉蟲", size: "小", hp: 340, atk: 24, exp: 120, jexp: 90, zeny: 105, drop: "三葉幸運草", card: "綠棉蟲卡片", eq: ["長柄短劍", "木盾"] }
      ] },

      prt_fild01: { name: "普隆德拉北門 (Lv.10~22)", mobs: [
      { name: "瘋兔", size: "小", hp: 65, atk: 8, exp: 20, jexp: 15, zeny: 20, drop: "三葉幸運草", card: "瘋兔卡片", eq: ["棉襯衫"] },
      { name: "波利", size: "中", hp: 55, atk: 6, exp: 16, jexp: 12, zeny: 15, drop: "傑勒比結晶", card: "波利卡片", eq: ["蘋果頭飾"] },
      { name: "綠棉蟲", size: "小", hp: 85, atk: 10, exp: 26, jexp: 20, zeny: 25, drop: "綠葉", card: "綠棉蟲卡片", eq: ["木盾"] },
      { name: "狼", size: "中", hp: 180, atk: 22, exp: 65, jexp: 48, zeny: 55, drop: "狼皮", card: "狼卡片", eq: ["長靴"] },
      { name: "克瑞米", size: "小", hp: 195, atk: 21, exp: 70, jexp: 52, zeny: 60, drop: "蝴蝶翅膀", card: "克瑞米卡片", eq: [] },
      { name: "彩蝶精靈", size: "小", hp: 215, atk: 23, exp: 76, jexp: 58, zeny: 66, drop: "蝴蝶翅膀", card: "彩蝶精靈卡片", eq: ["披肩"] },
      { name: "波波利", size: "中", hp: 240, atk: 25, exp: 85, jexp: 65, zeny: 75, drop: "綠草", card: "波波利卡片", eq: ["蘋果頭飾"] },
      { name: "獵蠅", size: "小", hp: 260, atk: 28, exp: 95, jexp: 72, zeny: 80, drop: "鋼鐵", card: "獵蠅卡片", eq: ["長柄短劍"] },
      { name: "首領瘋兔", size: "小", hp: 310, atk: 22, exp: 112, jexp: 85, zeny: 98, drop: "四葉幸運草", card: "瘋兔卡片", eq: ["棉襯衫", "髮夾"] }
      ] },

      pay_fild01: { name: "斐揚森林南邊 (Lv.10~25)", mobs: [
      { name: "波波利", size: "中", hp: 165, atk: 18, exp: 58, jexp: 44, zeny: 50, drop: "綠草", card: "波波利卡片", eq: ["蘋果頭飾"] },
      { name: "綠棉蟲", size: "小", hp: 145, atk: 16, exp: 50, jexp: 38, zeny: 44, drop: "黏稠液體", card: "綠棉蟲卡片", eq: ["木盾"] },
      { name: "青蛇", size: "小", hp: 175, atk: 19, exp: 62, jexp: 46, zeny: 52, drop: "蛇鱗", card: "青蛇卡片", eq: ["短劍"] },
      { name: "樹精", size: "中", hp: 190, atk: 20, exp: 68, jexp: 52, zeny: 58, drop: "木塊", card: "樹精卡片", eq: ["長杖"] },
      { name: "森靈", size: "中", hp: 205, atk: 21, exp: 72, jexp: 55, zeny: 62, drop: "植物梗", card: "森靈卡片", eq: ["絲質外袍"] },
      { name: "溜溜猴", size: "中", hp: 220, atk: 23, exp: 78, jexp: 60, zeny: 66, drop: "香蕉", card: "溜溜猴卡片", eq: [] },
      { name: "毒魔菇", size: "小", hp: 235, atk: 24, exp: 84, jexp: 64, zeny: 72, drop: "毒魔菇芽孢", card: "毒魔菇卡片", eq: ["防禦戒指"] },
      { name: "艾吉歐蜈蚣", size: "中", hp: 250, atk: 26, exp: 90, jexp: 68, zeny: 76, drop: "毒牙", card: "艾吉歐蜈蚣卡片", eq: [] },
      { name: "長老樹精", size: "大", hp: 310, atk: 31, exp: 115, jexp: 88, zeny: 95, drop: "木塊", card: "長老樹精卡片", eq: ["無邊帽"] },
      { name: "幻影樹精", size: "中", hp: 580, atk: 42, exp: 215, jexp: 162, zeny: 175, drop: "木塊", card: "樹精卡片", eq: ["長杖", "無邊帽"] }
      ] },

      moc_fild07: { name: "夢羅克沙漠 (Lv.15~32)", mobs: [
      { name: "小雞", size: "小", hp: 210, atk: 22, exp: 75, jexp: 56, zeny: 64, drop: "鳥嘴", card: "小雞卡片", eq: [] },
      { name: "土波利", size: "中", hp: 225, atk: 24, exp: 80, jexp: 60, zeny: 68, drop: "傑勒比結晶", card: "土波利卡片", eq: ["蘋果頭飾"] },
      { name: "沙漠幼狼", size: "小", hp: 240, atk: 25, exp: 86, jexp: 65, zeny: 72, drop: "動物外皮", card: "沙漠幼狼卡片", eq: [] },
      { name: "禿鷹", size: "中", hp: 340, atk: 33, exp: 120, jexp: 90, zeny: 100, drop: "鳥嘴", card: "禿鷹卡片", eq: ["短弓"] },
      { name: "摩卡", size: "中", hp: 360, atk: 34, exp: 128, jexp: 96, zeny: 108, drop: "仙人掌刺", card: "摩卡卡片", eq: ["鎖子甲"] },
      { name: "黑蟻", size: "小", hp: 380, atk: 36, exp: 135, jexp: 102, zeny: 115, drop: "鋁原石", card: "黑蟻卡片", eq: ["髮夾"] },
      { name: "沙漠之狼", size: "中", hp: 420, atk: 38, exp: 150, jexp: 115, zeny: 125, drop: "狼皮", card: "沙漠之狼卡片", eq: ["短劍", "戰士長靴"] },
      { name: "兵蟻", size: "小", hp: 440, atk: 40, exp: 158, jexp: 118, zeny: 130, drop: "神之金屬原石", card: "兵蟻卡片", eq: ["彎刀"] },
      { name: "狂暴摩卡", size: "中", hp: 920, atk: 58, exp: 340, jexp: 255, zeny: 280, drop: "仙人掌刺", card: "摩卡卡片", eq: ["鎖子甲"] },
      { name: "蟻后(MVP)", size: "大", hp: 3800, atk: 125, exp: 1550, jexp: 1180, zeny: 1300, drop: "神之金屬", card: "蟻后卡片", eq: ["天使羽翼耳飾", "太陽神頭盔"] }
      ] },

      prt_sewb1: { name: "普隆德拉地下水道 1F (Lv.10~18)", mobs: [
      { name: "盜蟲卵", size: "小", hp: 110, atk: 8, exp: 38, jexp: 30, zeny: 35, drop: "傑勒比結晶", card: "盜蟲卵卡片", eq: [] },
      { name: "盜蟲", size: "小", hp: 130, atk: 16, exp: 45, jexp: 35, zeny: 40, drop: "蟲皮", card: "盜蟲卡片", eq: ["長柄短劍"] },
      { name: "白鼠", size: "小", hp: 150, atk: 19, exp: 52, jexp: 40, zeny: 45, drop: "老鼠尾巴", card: "白鼠卡片", eq: ["披肩"] },
      { name: "綠蝙蝠", size: "小", hp: 165, atk: 20, exp: 58, jexp: 44, zeny: 50, drop: "蝙蝠牙", card: "綠蝙蝠卡片", eq: [] },
      { name: "浮勒盜蟲", size: "小", hp: 180, atk: 22, exp: 64, jexp: 48, zeny: 55, drop: "蝦鉗", card: "浮勒盜蟲卡片", eq: ["短弓"] },
      { name: "毒魔菇", size: "小", hp: 195, atk: 23, exp: 68, jexp: 52, zeny: 58, drop: "毒魔菇芽孢", card: "毒魔菇卡片", eq: [] },
      { name: "黑蘑菇", size: "小", hp: 175, atk: 21, exp: 61, jexp: 46, zeny: 52, drop: "黑色魔菇芽孢", card: "毒魔菇卡片", eq: [] },
      { name: "首領白鼠", size: "小", hp: 460, atk: 35, exp: 165, jexp: 124, zeny: 135, drop: "老鼠尾巴", card: "白鼠卡片", eq: ["披肩", "髮夾"] }
      ] },

       prt_sewb2: { name: "普隆德拉地下水道 2F (Lv.15~25)", mobs: [
      { name: "盜蟲卵", size: "小", hp: 150, atk: 12, exp: 52, jexp: 40, zeny: 45, drop: "傑勒比結晶", card: "盜蟲卵卡片", eq: [] },
      { name: "盜蟲", size: "小", hp: 175, atk: 19, exp: 62, jexp: 46, zeny: 52, drop: "蟲皮", card: "盜蟲卡片", eq: ["長柄短劍"] },
      { name: "白鼠", size: "小", hp: 200, atk: 23, exp: 72, jexp: 54, zeny: 62, drop: "老鼠尾巴", card: "白鼠卡片", eq: ["披肩"] },
      { name: "紅蝙蝠", size: "小", hp: 210, atk: 24, exp: 75, jexp: 55, zeny: 65, drop: "蝙蝠牙", card: "紅蝙蝠卡片", eq: ["髮夾"] },
      { name: "毒魔菇", size: "小", hp: 230, atk: 26, exp: 82, jexp: 60, zeny: 70, drop: "毒魔菇芽孢", card: "毒魔菇卡片", eq: ["防禦戒指"] },
      { name: "浮勒盜蟲", size: "小", hp: 245, atk: 27, exp: 88, jexp: 66, zeny: 74, drop: "蝦鉗", card: "浮勒盜蟲卡片", eq: ["短弓"] },
      { name: "母盜蟲", size: "小", hp: 260, atk: 29, exp: 94, jexp: 70, zeny: 80, drop: "蟲皮", card: "母盜蟲卡片", eq: ["圓盾"] },
      { name: "吸血蝙蝠", size: "小", hp: 285, atk: 31, exp: 102, jexp: 76, zeny: 88, drop: "蝙蝠牙", card: "吸血蝙蝠卡片", eq: [] },
      { name: "狂暴母盜蟲", size: "小", hp: 640, atk: 46, exp: 235, jexp: 176, zeny: 185, drop: "蟲皮", card: "母盜蟲卡片", eq: ["圓盾", "髮夾"] }
      ] },

      prt_sewb3: { name: "普隆德拉地下水道 3F (Lv.22~32)", mobs: [
      { name: "紅蝙蝠", size: "小", hp: 330, atk: 32, exp: 118, jexp: 88, zeny: 96, drop: "蝙蝠牙", card: "紅蝙蝠卡片", eq: [] },
      { name: "黑蘑菇", size: "小", hp: 350, atk: 33, exp: 125, jexp: 94, zeny: 102, drop: "黑色魔菇芽孢", card: "毒魔菇卡片", eq: [] },
      { name: "母盜蟲", size: "小", hp: 365, atk: 35, exp: 130, jexp: 98, zeny: 106, drop: "蟲皮", card: "母盜蟲卡片", eq: ["圓盾"] },
      { name: "邪骸海盜", size: "中", hp: 380, atk: 36, exp: 135, jexp: 100, zeny: 110, drop: "海盜頭巾", card: "邪骸海盜卡片", eq: ["海盜頭巾", "彎刀"] },
      { name: "大盜蟲", size: "小", hp: 420, atk: 40, exp: 150, jexp: 115, zeny: 125, drop: "鋁原石", card: "大盜蟲卡片", eq: ["圓盾"] },
      { name: "邪骸戰士", size: "中", hp: 450, atk: 42, exp: 162, jexp: 122, zeny: 132, drop: "死人遺骨", card: "邪骸戰士卡片", eq: ["彎刀"] },
      { name: "公盜蟲", size: "小", hp: 480, atk: 44, exp: 172, jexp: 130, zeny: 140, drop: "神之金屬原石", card: "公盜蟲卡片", eq: [] },
      { name: "首領大盜蟲", size: "小", hp: 1050, atk: 65, exp: 390, jexp: 292, zeny: 305, drop: "鋁原石", card: "大盜蟲卡片", eq: ["圓盾", "彎刀"] }
      ] },

      prt_sewb4: { name: "普隆德拉地下水道 4F (Lv.30~45)", mobs: [
      { name: "黑蘑菇", size: "小", hp: 520, atk: 44, exp: 182, jexp: 136, zeny: 148, drop: "黑色魔菇芽孢", card: "毒魔菇卡片", eq: [] },
      { name: "邪骸海盜", size: "中", hp: 580, atk: 48, exp: 200, jexp: 150, zeny: 165, drop: "死人遺骨", card: "邪骸海盜卡片", eq: ["海盜頭巾"] },
      { name: "公盜蟲", size: "小", hp: 620, atk: 50, exp: 215, jexp: 162, zeny: 175, drop: "鋁原石", card: "公盜蟲卡片", eq: [] },
      { name: "大盜蟲", size: "小", hp: 650, atk: 52, exp: 228, jexp: 170, zeny: 182, drop: "鋁原石", card: "大盜蟲卡片", eq: ["圓盾"] },
      { name: "捲甲蟲", size: "小", hp: 680, atk: 55, exp: 240, jexp: 180, zeny: 190, drop: "神之金屬原石", card: "捲甲蟲卡片", eq: ["鎖子甲"] },
      { name: "首領公盜蟲", size: "小", hp: 1450, atk: 82, exp: 540, jexp: 405, zeny: 410, drop: "神之金屬原石", card: "公盜蟲卡片", eq: ["鎖子甲"] },
      { name: "幽靈波利", size: "中", hp: 1800, atk: 95, exp: 680, jexp: 510, zeny: 520, drop: "神之金屬", card: "幽靈波利卡片", eq: ["天使羽翼耳飾"] },
      { name: "黃金蟲(MVP)", size: "大", hp: 4500, atk: 140, exp: 1800, jexp: 1400, zeny: 1500, drop: "神之金屬", card: "黃金蟲卡片", eq: ["薔薇鋼盾", "太陽神頭盔"] }
      ] },

      iz_dun00: { name: "依斯魯得海底洞穴 1F (Lv.15~25)", mobs: [
      { name: "浮勒盜蟲", size: "小", hp: 280, atk: 24, exp: 88, jexp: 66, zeny: 75, drop: "蝦鉗", card: "浮勒盜蟲卡片", eq: ["短弓"] },
      { name: "水母", size: "小", hp: 295, atk: 25, exp: 92, jexp: 69, zeny: 78, drop: "觸角", card: "水母卡片", eq: [] },
      { name: "庫克雷", size: "小", hp: 310, atk: 26, exp: 96, jexp: 72, zeny: 80, drop: "蝸牛殼", card: "庫克雷卡片", eq: [] },
      { name: "海星", size: "小", hp: 325, atk: 27, exp: 100, jexp: 75, zeny: 84, drop: "星星的角", card: "海星卡片", eq: [] },
      { name: "海葵", size: "小", hp: 340, atk: 28, exp: 105, jexp: 78, zeny: 88, drop: "海葵觸手", card: "海葵卡片", eq: [] },
      { name: "螃蟹", size: "小", hp: 360, atk: 30, exp: 112, jexp: 84, zeny: 94, drop: "螃蟹外殼", card: "螃蟹卡片", eq: ["鐵盾"] },
      { name: "貝殼魔靈", size: "小", hp: 375, atk: 31, exp: 118, jexp: 88, zeny: 98, drop: "貝殼", card: "貝殼魔靈卡片", eq: ["圓盾"] },
      { name: "首領海葵", size: "小", hp: 820, atk: 52, exp: 295, jexp: 220, zeny: 235, drop: "海葵觸手", card: "海葵卡片", eq: ["圓盾"] }
      ] },

      iz_dun01: { name: "依斯魯得海底洞穴 2F (Lv.25~35)", mobs: [
      { name: "水母", size: "小", hp: 450, atk: 36, exp: 150, jexp: 112, zeny: 122, drop: "觸角", card: "水母卡片", eq: [] },
      { name: "庫克雷", size: "小", hp: 460, atk: 37, exp: 154, jexp: 115, zeny: 126, drop: "蝸牛殼", card: "庫克雷卡片", eq: [] },
      { name: "螃蟹", size: "小", hp: 480, atk: 38, exp: 160, jexp: 120, zeny: 130, drop: "螃蟹外殼", card: "螃蟹卡片", eq: ["鐵盾"] },
      { name: "海星", size: "小", hp: 500, atk: 40, exp: 168, jexp: 125, zeny: 138, drop: "星星的角", card: "海星卡片", eq: [] },
      { name: "海葵", size: "小", hp: 520, atk: 42, exp: 175, jexp: 130, zeny: 145, drop: "海葵觸手", card: "海葵卡片", eq: [] },
      { name: "貝殼魔靈", size: "小", hp: 550, atk: 44, exp: 185, jexp: 138, zeny: 152, drop: "貝殼", card: "貝殼魔靈卡片", eq: ["圓盾"] },
      { name: "烏賊", size: "小", hp: 590, atk: 46, exp: 198, jexp: 148, zeny: 162, drop: "墨汁", card: "烏賊卡片", eq: [] },
      { name: "狂暴螃蟹", size: "小", hp: 1250, atk: 74, exp: 450, jexp: 338, zeny: 350, drop: "螃蟹外殼", card: "螃蟹卡片", eq: ["鐵盾"] }
      ] },

      iz_dun02: { name: "依斯魯得海底洞穴 3F (Lv.35~48)", mobs: [
      { name: "螃蟹", size: "小", hp: 780, atk: 55, exp: 265, jexp: 200, zeny: 210, drop: "螃蟹外殼", card: "螃蟹卡片", eq: ["鐵盾"] },
      { name: "海葵", size: "小", hp: 800, atk: 56, exp: 272, jexp: 205, zeny: 215, drop: "海葵觸手", card: "海葵卡片", eq: [] },
      { name: "烏賊", size: "小", hp: 820, atk: 58, exp: 280, jexp: 210, zeny: 220, drop: "墨汁", card: "烏賊卡片", eq: [] },
      { name: "貝殼魔靈", size: "小", hp: 860, atk: 60, exp: 295, jexp: 222, zeny: 232, drop: "貝殼", card: "貝殼魔靈卡片", eq: ["圓盾"] },
      { name: "人魚", size: "中", hp: 920, atk: 64, exp: 315, jexp: 240, zeny: 250, drop: "人魚之心", card: "人魚卡片", eq: ["絲質外袍"] },
      { name: "大嘴烏賊", size: "大", hp: 980, atk: 68, exp: 340, jexp: 255, zeny: 268, drop: "鋁原石", card: "大嘴烏賊卡片", eq: ["三叉戟"] },
      { name: "劍魚", size: "小", hp: 1050, atk: 72, exp: 365, jexp: 275, zeny: 285, drop: "神之金屬原石", card: "劍魚卡片", eq: [] },
      { name: "首領人魚", size: "中", hp: 2100, atk: 108, exp: 760, jexp: 570, zeny: 560, drop: "人魚之心", card: "人魚卡片", eq: ["絲質外袍", "三叉戟"] }
      ] },

      iz_dun03: { name: "依斯魯得海底洞穴 4F (Lv.48~62)", mobs: [
      { name: "人魚", size: "中", hp: 1380, atk: 84, exp: 480, jexp: 360, zeny: 370, drop: "人魚之心", card: "人魚卡片", eq: ["絲質外袍"] },
      { name: "大嘴烏賊", size: "大", hp: 1420, atk: 86, exp: 495, jexp: 372, zeny: 380, drop: "鋁原石", card: "大嘴烏賊卡片", eq: ["三叉戟"] },
      { name: "劍魚", size: "小", hp: 1450, atk: 88, exp: 510, jexp: 380, zeny: 390, drop: "鋁", card: "劍魚卡片", eq: [] },
      { name: "水靈龜", size: "大", hp: 1540, atk: 91, exp: 535, jexp: 400, zeny: 410, drop: "神之金屬原石", card: "水靈龜卡片", eq: [] },
      { name: "馬克", size: "中", hp: 1600, atk: 94, exp: 560, jexp: 420, zeny: 430, drop: "鰓", card: "馬克卡片", eq: ["聖職之衣"] },
      { name: "異變魚", size: "大", hp: 1680, atk: 98, exp: 585, jexp: 440, zeny: 445, drop: "鋁", card: "異變魚卡片", eq: ["三叉戟", "羊毛圍巾"] },
      { name: "人魚士兵", size: "中", hp: 1750, atk: 102, exp: 615, jexp: 460, zeny: 468, drop: "神之金屬", card: "人魚士兵卡片", eq: ["長角之矛", "潮汐戰靴"] },
      { name: "狂暴劍魚", size: "小", hp: 3100, atk: 148, exp: 1120, jexp: 840, zeny: 780, drop: "鋁", card: "劍魚卡片", eq: ["三叉戟"] }
      ] },

      iz_dun04: { name: "依斯魯得海底洞穴 5F (Lv.62~78)", mobs: [
      { name: "劍魚", size: "小", hp: 2150, atk: 118, exp: 750, jexp: 565, zeny: 540, drop: "鋁", card: "劍魚卡片", eq: [] },
      { name: "馬克", size: "中", hp: 2220, atk: 120, exp: 780, jexp: 585, zeny: 560, drop: "鋁", card: "馬克卡片", eq: [] },
      { name: "異變魚", size: "大", hp: 2300, atk: 125, exp: 810, jexp: 610, zeny: 580, drop: "神之金屬", card: "異變魚卡片", eq: [] },
      { name: "水靈龜", size: "大", hp: 2380, atk: 128, exp: 835, jexp: 625, zeny: 598, drop: "神之金屬", card: "水靈龜卡片", eq: [] },
      { name: "人魚士兵", size: "中", hp: 2450, atk: 130, exp: 860, jexp: 645, zeny: 615, drop: "鋁", card: "人魚士兵卡片", eq: ["長角之矛"] },
      { name: "海神", size: "大", hp: 2600, atk: 135, exp: 920, jexp: 690, zeny: 650, drop: "神之金屬", card: "海神卡片", eq: ["三叉戟", "長角之矛"] },
      { name: "深海狂暴人魚士兵", size: "中", hp: 4600, atk: 195, exp: 1680, jexp: 1260, zeny: 1120, drop: "神之金屬", card: "人魚士兵卡片", eq: ["長角之矛", "薔薇鋼盾"] },
      { name: "海盜之王(MVP)", size: "大", hp: 13500, atk: 295, exp: 5400, jexp: 4050, zeny: 3800, drop: "神之金屬", card: "海盜之王卡片", eq: ["薔薇鋼盾", "海盜頭巾", "破甲短錐"] }
      ] },

      pay_dun00: { name: "斐揚洞穴 1F (Lv.15~28)", mobs: [
      { name: "綠蝙蝠", size: "小", hp: 310, atk: 24, exp: 88, jexp: 66, zeny: 58, drop: "蝙蝠牙", card: "綠蝙蝠卡片", eq: [] },
      { name: "波波利", size: "中", hp: 330, atk: 26, exp: 92, jexp: 68, zeny: 64, drop: "綠草", card: "波波利卡片", eq: ["蘋果頭飾"] },
      { name: "黑蘑菇", size: "小", hp: 320, atk: 25, exp: 90, jexp: 67, zeny: 60, drop: "黑色魔菇芽孢", card: "毒魔菇卡片", eq: [] },
      { name: "殭屍", size: "中", hp: 350, atk: 25, exp: 95, jexp: 70, zeny: 60, drop: "腐爛繃帶", card: "殭屍卡片", eq: ["無邊帽"] },
      { name: "腐屍", size: "中", hp: 380, atk: 28, exp: 108, jexp: 80, zeny: 72, drop: "腐爛繃帶", card: "腐屍卡片", eq: [] },
      { name: "吸血蝙蝠", size: "小", hp: 395, atk: 30, exp: 112, jexp: 84, zeny: 76, drop: "蝙蝠牙", card: "吸血蝙蝠卡片", eq: [] },
      { name: "邪骸戰士", size: "中", hp: 420, atk: 32, exp: 120, jexp: 90, zeny: 85, drop: "死人遺骨", card: "邪骸戰士卡片", eq: ["彎刀"] },
      { name: "首領殭屍", size: "中", hp: 920, atk: 55, exp: 340, jexp: 255, zeny: 230, drop: "腐爛繃帶", card: "殭屍卡片", eq: ["無邊帽", "彎刀"] }
      ] },

      pay_dun01: { name: "斐揚洞穴 2F (Lv.28~40)", mobs: [
      { name: "紅蝙蝠", size: "小", hp: 540, atk: 40, exp: 172, jexp: 130, zeny: 135, drop: "蝙蝠牙", card: "紅蝙蝠卡片", eq: [] },
      { name: "毒魔菇", size: "小", hp: 560, atk: 41, exp: 178, jexp: 134, zeny: 140, drop: "毒魔菇芽孢", card: "毒魔菇卡片", eq: ["防禦戒指"] },
      { name: "轉轉蛋", size: "小", hp: 580, atk: 42, exp: 185, jexp: 140, zeny: 145, drop: "蛋殼", card: "轉轉蛋卡片", eq: ["毛皮領"] },
      { name: "邪骸士兵", size: "中", hp: 620, atk: 46, exp: 198, jexp: 150, zeny: 152, drop: "死人遺骨", card: "邪骸士兵卡片", eq: ["彎刀"] },
      { name: "邪骸弓箭手", size: "中", hp: 650, atk: 48, exp: 210, jexp: 160, zeny: 160, drop: "死人遺骨", card: "邪骸弓箭手卡片", eq: ["十字弓"] },
      { name: "土人", size: "中", hp: 680, atk: 50, exp: 220, jexp: 166, zeny: 168, drop: "鋁原石", card: "土人卡片", eq: [] },
      { name: "大腳熊", size: "大", hp: 710, atk: 52, exp: 230, jexp: 175, zeny: 175, drop: "熊掌", card: "大腳熊卡片", eq: ["戰士長靴"] },
      { name: "狂暴邪骸弓箭手", size: "中", hp: 1580, atk: 84, exp: 580, jexp: 435, zeny: 420, drop: "死人遺骨", card: "邪骸弓箭手卡片", eq: ["十字弓", "獵人之弓"] }
      ] },

      pay_dun02: { name: "斐揚洞穴 3F (Lv.40~52)", mobs: [
      { name: "邪骸弓箭手", size: "中", hp: 880, atk: 62, exp: 300, jexp: 228, zeny: 235, drop: "死人遺骨", card: "邪骸弓箭手卡片", eq: ["十字弓"] },
      { name: "鬼火", size: "小", hp: 920, atk: 64, exp: 315, jexp: 240, zeny: 245, drop: "火焰之心", card: "鬼火卡片", eq: [] },
      { name: "土人", size: "中", hp: 950, atk: 66, exp: 328, jexp: 250, zeny: 252, drop: "鋁", card: "土人卡片", eq: [] },
      { name: "妖道", size: "中", hp: 980, atk: 68, exp: 340, jexp: 260, zeny: 260, drop: "道符", card: "妖道卡片", eq: ["長杖"] },
      { name: "木乃伊", size: "中", hp: 1050, atk: 71, exp: 365, jexp: 275, zeny: 280, drop: "腐爛繃帶", card: "木乃伊卡片", eq: ["聖職之衣"] },
      { name: "殭屍龍", size: "大", hp: 1150, atk: 75, exp: 400, jexp: 300, zeny: 300, drop: "神之金屬", card: "殭屍龍卡片", eq: ["雙手巨劍"] },
      { name: "狂暴妖道", size: "中", hp: 2300, atk: 115, exp: 840, jexp: 630, zeny: 590, drop: "道符", card: "妖道卡片", eq: ["長杖", "巫杖魂咬"] }
      ] },

      pay_dun03: { name: "斐揚洞穴 4F (Lv.52~68)", mobs: [
      { name: "妖道", size: "中", hp: 1480, atk: 88, exp: 515, jexp: 390, zeny: 380, drop: "道符", card: "妖道卡片", eq: [] },
      { name: "土人", size: "中", hp: 1580, atk: 92, exp: 550, jexp: 415, zeny: 405, drop: "神之金屬原石", card: "土人卡片", eq: [] },
      { name: "鬼女", size: "中", hp: 1650, atk: 95, exp: 580, jexp: 440, zeny: 420, drop: "長髮", card: "鬼女卡片", eq: ["絲質外袍"] },
      { name: "黑狐", size: "中", hp: 1720, atk: 98, exp: 600, jexp: 452, zeny: 435, drop: "黑狐尾巴", card: "黑狐卡片", eq: ["變形長靴"] },
      { name: "畢帝特飛龍", size: "大", hp: 1780, atk: 102, exp: 625, jexp: 470, zeny: 450, drop: "鋁", card: "畢帝特飛龍卡片", eq: ["長角之矛"] },
      { name: "殭屍龍", size: "大", hp: 1850, atk: 106, exp: 650, jexp: 490, zeny: 465, drop: "神之金屬", card: "殭屍龍卡片", eq: ["紅蓮劍"] },
      { name: "九尾狐", size: "大", hp: 1900, atk: 110, exp: 680, jexp: 510, zeny: 480, drop: "狐狸尾巴", card: "九尾狐卡片", eq: ["代批之斗篷"] },
      { name: "狂暴九尾狐", size: "大", hp: 3800, atk: 168, exp: 1420, jexp: 1065, zeny: 950, drop: "狐狸尾巴", card: "九尾狐卡片", eq: ["代批之斗篷", "天使羽翼耳飾"] }
      ] },

      pay_dun04: { name: "斐揚洞穴 5F (Lv.65~80)", mobs: [
      { name: "鬼火", size: "小", hp: 2100, atk: 115, exp: 730, jexp: 550, zeny: 530, drop: "火焰之心", card: "鬼火卡片", eq: [] },
      { name: "鬼女", size: "中", hp: 2250, atk: 122, exp: 785, jexp: 590, zeny: 565, drop: "長髮", card: "鬼女卡片", eq: [] },
      { name: "九尾狐", size: "大", hp: 2400, atk: 128, exp: 840, jexp: 630, zeny: 600, drop: "狐狸尾巴", card: "九尾狐卡片", eq: ["代批之斗篷"] },
      { name: "古鐘魔", size: "大", hp: 2800, atk: 145, exp: 980, jexp: 740, zeny: 680, drop: "鋁", card: "古鐘魔卡片", eq: ["賢者日記"] },
      { name: "虎蜥人", size: "大", hp: 2950, atk: 150, exp: 1040, jexp: 780, zeny: 715, drop: "神之金屬", card: "虎蜥人卡片", eq: ["獵人之弓"] },
      { name: "小巴風特", size: "大", hp: 3100, atk: 158, exp: 1100, jexp: 825, zeny: 750, drop: "神之金屬", card: "巴風特.Jr卡片", eq: ["血淚拳刃"] },
      { name: "狂暴鬼女", size: "中", hp: 4800, atk: 205, exp: 1750, jexp: 1310, zeny: 1150, drop: "長髮", card: "鬼女卡片", eq: ["絲質外袍", "元素魔杖"] },
      { name: "月夜貓(MVP)", size: "大", hp: 12000, atk: 280, exp: 4800, jexp: 3600, zeny: 3500, drop: "神之金屬", card: "月夜貓卡片", eq: ["天使羽翼耳飾", "幸運草咬花", "變形長靴"] }
      ] },

      gef_fild10: { name: "獸人村落 (Lv.32~48)", mobs: [
      { name: "獸人嬰兒", size: "小", hp: 650, atk: 46, exp: 220, jexp: 165, zeny: 175, drop: "奶瓶", card: "獸人嬰兒卡片", eq: [] },
      { name: "獸人戰士", size: "中", hp: 780, atk: 54, exp: 265, jexp: 200, zeny: 210, drop: "獸人戰士之證", card: "獸人戰士卡片", eq: ["雙手斧"] },
      { name: "獸人女戰士", size: "中", hp: 820, atk: 57, exp: 280, jexp: 212, zeny: 220, drop: "獸人戰士之證", card: "獸人女戰士卡片", eq: ["鎖子甲", "鏈甲"] },
      { name: "獸人弓箭手", size: "中", hp: 920, atk: 63, exp: 315, jexp: 238, zeny: 245, drop: "鋁原石", card: "獸人弓箭手卡片", eq: ["十字弓"] },
      { name: "獸人戰士長", size: "大", hp: 1250, atk: 80, exp: 435, jexp: 330, zeny: 335, drop: "神之金屬原石", card: "獸人戰士長卡片", eq: ["毀滅之斧"] },
      { name: "狂暴獸人戰士長", size: "大", hp: 2450, atk: 125, exp: 890, jexp: 668, zeny: 625, drop: "神之金屬原石", card: "獸人戰士長卡片", eq: ["毀滅之斧", "緋紅戰斧"] },
      { name: "獸人英雄(MVP)", size: "大", hp: 9500, atk: 240, exp: 3800, jexp: 2850, zeny: 2800, drop: "神之金屬", card: "獸人英雄卡片", eq: ["太陽神頭盔", "狂暴颶風斧"] }
      ] },

      orcsdun01: { name: "獸人地下洞穴 1F (Lv.38~52)", mobs: [
      { name: "紅蝙蝠", size: "小", hp: 850, atk: 58, exp: 292, jexp: 220, zeny: 228, drop: "蝙蝠牙", card: "紅蝙蝠卡片", eq: [] },
      { name: "獸人腐屍", size: "中", hp: 950, atk: 65, exp: 328, jexp: 248, zeny: 255, drop: "腐爛繃帶", card: "獸人腐屍卡片", eq: ["聖職之衣"] },
      { name: "吸魂怪", size: "小", hp: 1020, atk: 68, exp: 352, jexp: 265, zeny: 272, drop: "鋁原石", card: "吸魂怪卡片", eq: [] },
      { name: "邪骸獸人", size: "中", hp: 1080, atk: 72, exp: 375, jexp: 282, zeny: 288, drop: "死人遺骨", card: "邪骸獸人卡片", eq: ["彎刀"] },
      { name: "獸人弓箭手", size: "中", hp: 1150, atk: 76, exp: 400, jexp: 300, zeny: 308, drop: "鋁原石", card: "獸人弓箭手卡片", eq: ["獵人之弓"] },
      { name: "獸人戰士長", size: "大", hp: 1450, atk: 88, exp: 510, jexp: 385, zeny: 390, drop: "神之金屬", card: "獸人戰士長卡片", eq: ["緋紅戰斧"] },
      { name: "狂暴獸人腐屍", size: "中", hp: 2200, atk: 114, exp: 810, jexp: 608, zeny: 580, drop: "腐爛繃帶", card: "獸人腐屍卡片", eq: ["聖職之衣", "紅蓮劍"] }
      ] },

      orcsdun02: { name: "獸人地下洞穴 2F (Lv.48~64)", mobs: [
      { name: "獸人腐屍", size: "中", hp: 1280, atk: 80, exp: 448, jexp: 338, zeny: 345, drop: "鋁", card: "獸人腐屍卡片", eq: [] },
      { name: "吸魂怪", size: "小", hp: 1330, atk: 82, exp: 465, jexp: 350, zeny: 358, drop: "鋁", card: "吸魂怪卡片", eq: [] },
      { name: "邪骸獸人", size: "中", hp: 1380, atk: 85, exp: 485, jexp: 365, zeny: 372, drop: "死人遺骨", card: "邪骸獸人卡片", eq: ["紅蓮劍"] },
      { name: "獸人弓箭手", size: "中", hp: 1450, atk: 88, exp: 510, jexp: 385, zeny: 390, drop: "鋁", card: "獸人弓箭手卡片", eq: ["獵人之弓"] },
      { name: "土人", size: "中", hp: 1520, atk: 91, exp: 535, jexp: 402, zeny: 408, drop: "神之金屬原石", card: "土人卡片", eq: [] },
      { name: "獸人戰士長", size: "大", hp: 1750, atk: 102, exp: 615, jexp: 462, zeny: 468, drop: "神之金屬", card: "獸人戰士長卡片", eq: ["毀滅之斧"] },
      { name: "狂暴邪骸獸人", size: "中", hp: 3100, atk: 148, exp: 1120, jexp: 840, zeny: 780, drop: "死人遺骨", card: "邪骸獸人卡片", eq: ["紅蓮劍", "紫電雙手劍"] },
      { name: "獸人酋長(MVP)", size: "大", hp: 12800, atk: 285, exp: 5100, jexp: 3850, zeny: 3600, drop: "神之金屬", card: "獸人酋長卡片", eq: ["巴基力鎧甲", "狂暴颶風斧"] }
      ] },

      mjo_dun01: { name: "妙勒尼廢棄礦場 1F (Lv.32~45)", mobs: [
      { name: "紅蝙蝠", size: "小", hp: 610, atk: 45, exp: 205, jexp: 155, zeny: 170, drop: "蝙蝠牙", card: "紅蝙蝠卡片", eq: [] },
      { name: "三葉蟲", size: "小", hp: 650, atk: 48, exp: 220, jexp: 165, zeny: 180, drop: "鋁原石", card: "三葉蟲卡片", eq: ["鋼鐵手鐲"] },
      { name: "黑蟻", size: "小", hp: 670, atk: 49, exp: 230, jexp: 172, zeny: 185, drop: "鋁原石", card: "黑蟻卡片", eq: [] },
      { name: "魔鍋蛋", size: "小", hp: 690, atk: 50, exp: 238, jexp: 178, zeny: 192, drop: "煤炭", card: "魔鍋蛋卡片", eq: ["大馬士革短劍"] },
      { name: "馬丁", size: "小", hp: 720, atk: 52, exp: 250, jexp: 190, zeny: 200, drop: "安全帽", card: "馬丁卡片", eq: ["安全帽", "雙手斧"] },
      { name: "噬人花", size: "中", hp: 760, atk: 55, exp: 265, jexp: 200, zeny: 212, drop: "食人花根", card: "噬人花卡片", eq: ["長杖"] },
      { name: "首領馬丁", size: "小", hp: 1650, atk: 88, exp: 610, jexp: 458, zeny: 440, drop: "安全帽", card: "馬丁卡片", eq: ["安全帽", "雙手斧"] }
      ] },

      mjo_dun02: { name: "妙勒尼廢棄礦場 2F (Lv.42~55)", mobs: [
      { name: "馬丁", size: "小", hp: 980, atk: 66, exp: 340, jexp: 255, zeny: 265, drop: "安全帽", card: "馬丁卡片", eq: ["安全帽"] },
      { name: "黑蟻", size: "小", hp: 1020, atk: 68, exp: 352, jexp: 265, zeny: 272, drop: "鋁原石", card: "黑蟻卡片", eq: [] },
      { name: "基爾瑟", size: "小", hp: 1050, atk: 70, exp: 365, jexp: 275, zeny: 280, drop: "神之金屬原石", card: "基爾瑟卡片", eq: ["緋紅戰斧"] },
      { name: "噬人花", size: "中", hp: 1080, atk: 72, exp: 375, jexp: 282, zeny: 288, drop: "神之金屬原石", card: "噬人花卡片", eq: [] },
      { name: "兵蟻", size: "小", hp: 1120, atk: 74, exp: 388, jexp: 292, zeny: 295, drop: "鋁原石", card: "兵蟻卡片", eq: ["雙手斧"] },
      { name: "礦工魔", size: "大", hp: 1180, atk: 76, exp: 410, jexp: 310, zeny: 310, drop: "煤炭", card: "礦工魔卡片", eq: ["戰士長靴"] },
      { name: "狂暴礦工魔", size: "大", hp: 2550, atk: 128, exp: 920, jexp: 690, zeny: 645, drop: "煤炭", card: "礦工魔卡片", eq: ["戰士長靴", "緋紅戰斧"] }
      ] },

      mjo_dun03: { name: "妙勒尼廢棄礦場 3F (Lv.50~65)", mobs: [
      { name: "兵蟻", size: "小", hp: 1320, atk: 80, exp: 460, jexp: 345, zeny: 350, drop: "神之金屬原石", card: "兵蟻卡片", eq: [] },
      { name: "基爾瑟", size: "小", hp: 1380, atk: 83, exp: 480, jexp: 360, zeny: 370, drop: "鋁", card: "基爾瑟卡片", eq: [] },
      { name: "礦工魔", size: "大", hp: 1420, atk: 85, exp: 495, jexp: 372, zeny: 380, drop: "煤炭", card: "礦工魔卡片", eq: ["戰士長靴"] },
      { name: "霧林女妖", size: "中", hp: 1480, atk: 88, exp: 515, jexp: 390, zeny: 395, drop: "神之金屬", card: "霧林女妖卡片", eq: ["元素魔杖"] },
      { name: "邪骸礦工", size: "中", hp: 1550, atk: 92, exp: 540, jexp: 410, zeny: 410, drop: "神之金屬", card: "邪骸礦工卡片", eq: ["緋紅戰斧", "戰士長靴"] },
      { name: "邪骸工人", size: "中", hp: 1650, atk: 96, exp: 575, jexp: 432, zeny: 430, drop: "鋁", card: "邪骸礦工卡片", eq: ["毀滅之斧"] },
      { name: "狂暴邪骸礦工", size: "中", hp: 3400, atk: 155, exp: 1240, jexp: 930, zeny: 850, drop: "神之金屬", card: "邪骸礦工卡片", eq: ["緋紅戰斧", "毀滅之斧"] }
      ] },

      moc_pryd01: { name: "夢羅克金字塔 1F (Lv.35~48)", mobs: [
      { name: "白鼠", size: "小", hp: 780, atk: 55, exp: 265, jexp: 200, zeny: 210, drop: "老鼠尾巴", card: "白鼠卡片", eq: [] },
      { name: "吸血蝙蝠", size: "小", hp: 810, atk: 57, exp: 278, jexp: 208, zeny: 218, drop: "蝙蝠牙", card: "吸血蝙蝠卡片", eq: [] },
      { name: "黑蛇", size: "小", hp: 850, atk: 60, exp: 295, jexp: 220, zeny: 230, drop: "蛇鱗", card: "黑蛇卡片", eq: ["拳刃"] },
      { name: "邪骸士兵", size: "中", hp: 910, atk: 63, exp: 312, jexp: 235, zeny: 245, drop: "死人遺骨", card: "邪骸士兵卡片", eq: ["彎刀"] },
      { name: "木乃伊", size: "中", hp: 960, atk: 66, exp: 330, jexp: 250, zeny: 260, drop: "腐爛繃帶", card: "木乃伊卡片", eq: ["聖職之衣"] },
      { name: "邪骸弓箭手", size: "中", hp: 980, atk: 68, exp: 340, jexp: 255, zeny: 265, drop: "鋁原石", card: "邪骸弓箭手卡片", eq: ["十字弓"] },
      { name: "狂暴黑蛇", size: "小", hp: 1950, atk: 102, exp: 710, jexp: 532, zeny: 510, drop: "蛇鱗", card: "黑蛇卡片", eq: ["拳刃", "血淚拳刃"] }
      ] },

      moc_pryd02: { name: "夢羅克金字塔 2F (Lv.45~58)", mobs: [
      { name: "黑蛇", size: "小", hp: 1150, atk: 74, exp: 400, jexp: 300, zeny: 308, drop: "蛇鱗", card: "黑蛇卡片", eq: ["拳刃"] },
      { name: "木乃伊", size: "中", hp: 1180, atk: 76, exp: 410, jexp: 310, zeny: 315, drop: "腐爛繃帶", card: "木乃伊卡片", eq: ["聖職之衣"] },
      { name: "邪骸士兵", size: "中", hp: 1250, atk: 80, exp: 435, jexp: 330, zeny: 335, drop: "死人遺骨", card: "邪骸士兵卡片", eq: ["紅蓮劍"] },
      { name: "邪骸弓箭手", size: "中", hp: 1320, atk: 83, exp: 458, jexp: 345, zeny: 352, drop: "鋁", card: "邪骸弓箭手卡片", eq: ["獵人之弓", "緊身便衣"] },
      { name: "蛇女伊絲", size: "中", hp: 1380, atk: 86, exp: 480, jexp: 360, zeny: 370, drop: "蛇鱗", card: "蛇女伊絲卡片", eq: ["女王的鞭子"] },
      { name: "白幽靈", size: "中", hp: 1420, atk: 88, exp: 495, jexp: 372, zeny: 380, drop: "神之金屬原石", card: "白幽靈卡片", eq: ["斗篷"] },
      { name: "狂暴蛇女伊絲", size: "中", hp: 2850, atk: 138, exp: 1050, jexp: 788, zeny: 730, drop: "蛇鱗", card: "蛇女伊絲卡片", eq: ["女王的鞭子", "薔薇軟鞭"] }
      ] },

      moc_pryd03: { name: "夢羅克金字塔 3F (Lv.55~68)", mobs: [
      { name: "邪骸士兵", size: "中", hp: 1620, atk: 95, exp: 565, jexp: 425, zeny: 415, drop: "死人遺骨", card: "邪骸士兵卡片", eq: [] },
      { name: "蛇女伊絲", size: "中", hp: 1680, atk: 98, exp: 585, jexp: 440, zeny: 430, drop: "蛇鱗", card: "蛇女伊絲卡片", eq: ["女王的鞭子"] },
      { name: "白幽靈", size: "中", hp: 1720, atk: 100, exp: 600, jexp: 450, zeny: 438, drop: "鋁", card: "白幽靈卡片", eq: ["代批之斗篷"] },
      { name: "犬妖弓箭手", size: "中", hp: 1750, atk: 102, exp: 610, jexp: 460, zeny: 445, drop: "鋁", card: "犬妖弓箭手卡片", eq: ["精靈弓"] },
      { name: "狂暴木乃伊", size: "大", hp: 1850, atk: 108, exp: 650, jexp: 490, zeny: 470, drop: "神之金屬", card: "狂暴木乃伊卡片", eq: ["魔王的外袍"] },
      { name: "米洛斯", size: "大", hp: 1920, atk: 112, exp: 675, jexp: 505, zeny: 485, drop: "神之金屬", card: "米洛斯卡片", eq: ["毀滅之斧"] },
      { name: "首領狂暴木乃伊", size: "大", hp: 3900, atk: 172, exp: 1450, jexp: 1088, zeny: 980, drop: "神之金屬", card: "狂暴木乃伊卡片", eq: ["魔王的外袍"] }
      ] },

      moc_pryd04: { name: "夢羅克金字塔 4F (Lv.68~82)", mobs: [
      { name: "蛇女伊絲", size: "中", hp: 2450, atk: 130, exp: 860, jexp: 645, zeny: 615, drop: "蛇鱗", card: "蛇女伊絲卡片", eq: ["薔薇軟鞭"] },
      { name: "犬妖弓箭手", size: "中", hp: 2550, atk: 134, exp: 895, jexp: 670, zeny: 635, drop: "鋁", card: "犬妖弓箭手卡片", eq: ["精靈弓"] },
      { name: "狂暴木乃伊", size: "大", hp: 2650, atk: 138, exp: 930, jexp: 695, zeny: 655, drop: "鋁", card: "狂暴木乃伊卡片", eq: ["魔王的外袍"] },
      { name: "闇神官", size: "中", hp: 2950, atk: 152, exp: 1040, jexp: 780, zeny: 715, drop: "神之金屬", card: "闇神官卡片", eq: ["元素魔杖"] },
      { name: "阿努比斯", size: "大", hp: 3200, atk: 165, exp: 1150, jexp: 860, zeny: 780, drop: "神之金屬", card: "阿努比斯卡片", eq: ["大主教聖杖"] },
      { name: "狂暴阿努比斯", size: "大", hp: 6200, atk: 245, exp: 2300, jexp: 1725, zeny: 1480, drop: "神之金屬", card: "阿努比斯卡片", eq: ["大主教聖杖", "魔王的外袍"] },
      { name: "俄塞里斯(MVP)", size: "大", hp: 15000, atk: 320, exp: 6000, jexp: 4500, zeny: 4200, drop: "神之金屬", card: "俄塞里斯卡片", eq: ["長角之矛", "忍者卷軸", "魔王的戒指"] }
      ] },

      moc_prydb1: { name: "夢羅克金字塔 B1 (Lv.48~60)", mobs: [
      { name: "黑蛇", size: "小", hp: 1280, atk: 80, exp: 445, jexp: 335, zeny: 340, drop: "蛇鱗", card: "黑蛇卡片", eq: ["拳刃"] },
      { name: "邪骸弓箭手", size: "中", hp: 1320, atk: 84, exp: 460, jexp: 345, zeny: 350, drop: "死人遺骨", card: "邪骸弓箭手卡片", eq: ["獵人之弓"] },
      { name: "木乃伊", size: "中", hp: 1400, atk: 86, exp: 488, jexp: 366, zeny: 372, drop: "腐爛繃帶", card: "木乃伊卡片", eq: ["聖職之衣"] },
      { name: "邪骸士兵", size: "中", hp: 1480, atk: 90, exp: 515, jexp: 388, zeny: 392, drop: "死人遺骨", card: "邪骸士兵卡片", eq: ["紅蓮劍"] },
      { name: "邪骸礦工", size: "中", hp: 1550, atk: 93, exp: 540, jexp: 405, zeny: 410, drop: "鋁", card: "邪骸礦工卡片", eq: ["緋紅戰斧"] },
      { name: "米洛斯", size: "大", hp: 1680, atk: 98, exp: 590, jexp: 445, zeny: 435, drop: "神之金屬原石", card: "米洛斯卡片", eq: ["毀滅之斧"] },
      { name: "首領米洛斯", size: "大", hp: 3600, atk: 162, exp: 1320, jexp: 990, zeny: 890, drop: "神之金屬", card: "米洛斯卡片", eq: ["毀滅之斧", "虎爪拳套"] }
      ] },

      moc_prydb2: { name: "夢羅克金字塔 B2 (Lv.60~75)", mobs: [
      { name: "邪骸弓箭手", size: "中", hp: 2050, atk: 114, exp: 715, jexp: 538, zeny: 518, drop: "鋁", card: "邪骸弓箭手卡片", eq: ["精靈弓"] },
      { name: "米洛斯", size: "大", hp: 2150, atk: 118, exp: 750, jexp: 565, zeny: 540, drop: "神之金屬", card: "米洛斯卡片", eq: ["毀滅之斧"] },
      { name: "狂暴木乃伊", size: "大", hp: 2300, atk: 124, exp: 805, jexp: 605, zeny: 575, drop: "鋁", card: "狂暴木乃伊卡片", eq: ["魔王的外袍"] },
      { name: "狂暴米洛斯", size: "大", hp: 2450, atk: 130, exp: 860, jexp: 645, zeny: 610, drop: "神之金屬", card: "狂暴米洛斯卡片", eq: ["虎爪拳套", "毀滅之斧"] },
      { name: "闇神官", size: "中", hp: 2700, atk: 140, exp: 950, jexp: 710, zeny: 670, drop: "鋁", card: "闇神官卡片", eq: ["元素魔杖"] },
      { name: "首領狂暴米洛斯", size: "大", hp: 5100, atk: 215, exp: 1850, jexp: 1388, zeny: 1220, drop: "神之金屬", card: "狂暴米洛斯卡片", eq: ["虎爪拳套"] },
      { name: "阿蒙拉(MVP)", size: "大", hp: 16500, atk: 340, exp: 6600, jexp: 4950, zeny: 4600, drop: "神之金屬", card: "阿蒙拉卡片", eq: ["毀滅之杖", "天使羽翼耳飾", "專家戒指"] }
      ] },

      in_sphinx1: { name: "斯芬克斯地下 1F (Lv.45~58)", mobs: [
      { name: "吸血蝙蝠", size: "小", hp: 1100, atk: 72, exp: 382, jexp: 288, zeny: 298, drop: "蝙蝠牙", card: "吸血蝙蝠卡片", eq: [] },
      { name: "海豹寶寶", size: "小", hp: 1150, atk: 74, exp: 400, jexp: 300, zeny: 310, drop: "海豹皮", card: "海豹寶寶卡片", eq: ["斗篷"] },
      { name: "黑蛇", size: "小", hp: 1180, atk: 76, exp: 410, jexp: 310, zeny: 315, drop: "蛇鱗", card: "黑蛇卡片", eq: ["拳刃"] },
      { name: "傑洛米", size: "中", hp: 1220, atk: 78, exp: 425, jexp: 320, zeny: 325, drop: "木乃伊繃帶", card: "傑洛米卡片", eq: ["大馬士革短劍"] },
      { name: "邪骸戰士", size: "中", hp: 1260, atk: 80, exp: 440, jexp: 330, zeny: 338, drop: "死人遺骨", card: "邪骸戰士卡片", eq: ["彎刀"] },
      { name: "木乃伊", size: "中", hp: 1320, atk: 83, exp: 460, jexp: 345, zeny: 350, drop: "腐爛繃帶", card: "木乃伊卡片", eq: ["聖職之衣"] },
      { name: "首領傑洛米", size: "中", hp: 2650, atk: 130, exp: 960, jexp: 720, zeny: 680, drop: "木乃伊繃帶", card: "傑洛米卡片", eq: ["大馬士革短劍"] }
      ] },

      in_sphinx2: { name: "斯芬克斯地下 2F (Lv.55~68)", mobs: [
      { name: "傑洛米", size: "中", hp: 1580, atk: 92, exp: 550, jexp: 415, zeny: 405, drop: "鋁原石", card: "傑洛米卡片", eq: ["大馬士革短劍"] },
      { name: "木乃伊", size: "中", hp: 1620, atk: 94, exp: 565, jexp: 425, zeny: 415, drop: "腐爛繃帶", card: "木乃伊卡片", eq: [] },
      { name: "吸血蝙蝠", size: "小", hp: 1650, atk: 96, exp: 575, jexp: 430, zeny: 425, drop: "鋁", card: "吸血蝙蝠卡片", eq: [] },
      { name: "邪骸士兵", size: "中", hp: 1680, atk: 98, exp: 585, jexp: 440, zeny: 430, drop: "死人遺骨", card: "邪骸士兵卡片", eq: [] },
      { name: "黑狐", size: "中", hp: 1720, atk: 100, exp: 600, jexp: 450, zeny: 438, drop: "黑狐尾巴", card: "黑狐卡片", eq: ["變形長靴"] },
      { name: "馬爾杜克", size: "大", hp: 1800, atk: 105, exp: 630, jexp: 470, zeny: 460, drop: "燃燒心臟", card: "馬爾杜克卡片", eq: ["巫杖魂咬"] },
      { name: "狂暴黑狐", size: "中", hp: 3650, atk: 162, exp: 1350, jexp: 1012, zeny: 910, drop: "黑狐尾巴", card: "黑狐卡片", eq: ["變形長靴"] }
      ] },
      
      in_sphinx3: { name: "斯芬克斯地下 3F (Lv.65~78)", mobs: [
      { name: "黑狐", size: "中", hp: 2150, atk: 118, exp: 750, jexp: 565, zeny: 540, drop: "黑狐尾巴", card: "黑狐卡片", eq: ["變形長靴"] },
      { name: "馬爾杜克", size: "大", hp: 2250, atk: 122, exp: 785, jexp: 590, zeny: 565, drop: "鋁", card: "馬爾杜克卡片", eq: ["元素魔杖"] },
      { name: "蛇女伊絲", size: "中", hp: 2300, atk: 124, exp: 805, jexp: 605, zeny: 575, drop: "蛇鱗", card: "蛇女伊絲卡片", eq: ["女王的鞭子"] },
      { name: "米洛斯", size: "大", hp: 2350, atk: 126, exp: 820, jexp: 615, zeny: 590, drop: "神之金屬", card: "米洛斯卡片", eq: ["毀滅之斧"] },
      { name: "狂暴木乃伊", size: "大", hp: 2450, atk: 130, exp: 860, jexp: 645, zeny: 615, drop: "鋁", card: "狂暴木乃伊卡片", eq: [] },
      { name: "帕莎納", size: "中", hp: 2550, atk: 134, exp: 890, jexp: 670, zeny: 635, drop: "燃燒心臟", card: "帕莎納卡片", eq: ["魔王的外袍"] },
      { name: "狂暴馬爾杜克", size: "大", hp: 4850, atk: 208, exp: 1780, jexp: 1335, zeny: 1180, drop: "燃燒心臟", card: "馬爾杜克卡片", eq: ["元素魔杖", "巫杖魂咬"] }
      ] },

      in_sphinx4: { name: "斯芬克斯地下 4F (Lv.72~85)", mobs: [
      { name: "黑狐", size: "中", hp: 2500, atk: 132, exp: 875, jexp: 655, zeny: 620, drop: "黑狐尾巴", card: "黑狐卡片", eq: ["變形長靴"] },
      { name: "馬爾杜克", size: "大", hp: 2600, atk: 136, exp: 910, jexp: 685, zeny: 640, drop: "鋁", card: "馬爾杜克卡片", eq: ["奔跑指環"] },
      { name: "米洛斯", size: "大", hp: 2700, atk: 142, exp: 950, jexp: 710, zeny: 660, drop: "神之金屬", card: "米洛斯卡片", eq: ["毀滅之斧"] },
      { name: "帕莎納", size: "中", hp: 2850, atk: 148, exp: 1000, jexp: 750, zeny: 690, drop: "燃燒心臟", card: "帕莎納卡片", eq: ["奔跑鎧甲"] },
      { name: "帕莎納精英", size: "中", hp: 3100, atk: 160, exp: 1100, jexp: 825, zeny: 750, drop: "鋁", card: "帕莎納卡片", eq: ["魔王的外袍"] },
      { name: "阿努比斯", size: "大", hp: 3300, atk: 168, exp: 1180, jexp: 885, zeny: 800, drop: "神之金屬", card: "阿努比斯卡片", eq: ["大主教聖杖", "奔跑長靴"] },
      { name: "狂暴帕莎納", size: "中", hp: 5800, atk: 238, exp: 2150, jexp: 1612, zeny: 1380, drop: "燃燒心臟", card: "帕莎納卡片", eq: ["魔王的外袍"] }
      ] },

      in_sphinx5: { name: "斯芬克斯地下 5F (Lv.80~95)", mobs: [
      { name: "馬爾杜克", size: "大", hp: 3250, atk: 162, exp: 1140, jexp: 855, zeny: 775, drop: "鋁", card: "馬爾杜克卡片", eq: [] },
      { name: "狂暴米洛斯", size: "大", hp: 3400, atk: 168, exp: 1200, jexp: 900, zeny: 810, drop: "神之金屬", card: "狂暴米洛斯卡片", eq: ["虎爪拳套"] },
      { name: "帕莎納精英", size: "中", hp: 3550, atk: 174, exp: 1250, jexp: 940, zeny: 845, drop: "鋁", card: "帕莎納卡片", eq: ["魔王的外袍"] },
      { name: "阿努比斯", size: "大", hp: 3750, atk: 182, exp: 1330, jexp: 995, zeny: 890, drop: "神之金屬", card: "阿努比斯卡片", eq: [] },
      { name: "阿努比斯首領", size: "大", hp: 4100, atk: 195, exp: 1450, jexp: 1080, zeny: 950, drop: "神之金屬", card: "阿努比斯卡片", eq: ["大主教聖杖", "巴基力鎧甲"] },
      { name: "狂暴黑狐", size: "中", hp: 3900, atk: 188, exp: 1390, jexp: 1040, zeny: 920, drop: "黑狐尾巴", card: "黑狐卡片", eq: ["變形長靴"] },
      { name: "法老王(MVP)", size: "大", hp: 22000, atk: 410, exp: 8800, jexp: 6600, zeny: 6000, drop: "神之金屬", card: "法老王卡片", eq: ["大巫師之杖", "太陽神頭盔", "魔王的戒指"] }
      ] },

      xmas_dun01: { name: "薑餅城玩具工廠 1F (Lv.42~55)", mobs: [
      { name: "薑餅人", size: "小", hp: 1080, atk: 72, exp: 375, jexp: 280, zeny: 290, drop: "拐杖糖", card: "薑餅人卡片", eq: ["聖誕帽"] },
      { name: "禮物箱", size: "小", hp: 1120, atk: 74, exp: 388, jexp: 292, zeny: 300, drop: "禮物盒", card: "禮物箱卡片", eq: ["髮夾"] },
      { name: "冰波利", size: "小", hp: 1150, atk: 75, exp: 398, jexp: 298, zeny: 305, drop: "冰塊", card: "冰波利卡片", eq: [] },
      { name: "玩具士兵", size: "中", hp: 1180, atk: 76, exp: 410, jexp: 310, zeny: 315, drop: "零件", card: "玩具士兵卡片", eq: ["十字弓"] },
      { name: "波利之王", size: "小", hp: 1240, atk: 79, exp: 430, jexp: 325, zeny: 330, drop: "鋁原石", card: "波利之王卡片", eq: ["蘋果頭飾"] },
      { name: "雪熊", size: "大", hp: 1300, atk: 82, exp: 450, jexp: 340, zeny: 345, drop: "熊掌", card: "雪熊卡片", eq: ["戰士長靴"] },
      { name: "安東尼", size: "小", hp: 1450, atk: 85, exp: 520, jexp: 390, zeny: 400, drop: "禮物盒", card: "安東尼卡片", eq: ["聖誕帽"] }
      ] },

      xmas_dun02: { name: "薑餅城玩具工廠 2F (Lv.52~66)", mobs: [
      { name: "冰波利", size: "小", hp: 1480, atk: 88, exp: 515, jexp: 388, zeny: 380, drop: "鋁", card: "冰波利卡片", eq: [] },
      { name: "玩具士兵", size: "中", hp: 1520, atk: 90, exp: 530, jexp: 398, zeny: 390, drop: "鋁", card: "玩具士兵卡片", eq: ["獵人之弓"] },
      { name: "雪熊", size: "大", hp: 1580, atk: 92, exp: 550, jexp: 415, zeny: 405, drop: "神之金屬原石", card: "雪熊卡片", eq: [] },
      { name: "甜餅人", size: "小", hp: 1620, atk: 95, exp: 565, jexp: 425, zeny: 415, drop: "拐杖糖", card: "甜餅人卡片", eq: ["聖誕帽"] },
      { name: "邪惡禮盒", size: "小", hp: 1680, atk: 98, exp: 585, jexp: 440, zeny: 430, drop: "禮物盒", card: "邪惡禮盒卡片", eq: ["專家戒指"] },
      { name: "狂暴玩具士兵", size: "中", hp: 3200, atk: 152, exp: 1180, jexp: 885, zeny: 810, drop: "零件", card: "玩具士兵卡片", eq: ["獵人之弓"] },
      { name: "卡崙(MVP)", size: "大", hp: 14000, atk: 300, exp: 5600, jexp: 4200, zeny: 3900, drop: "神之金屬", card: "卡崙卡片", eq: ["薔薇鋼盾", "惡魔小翅膀", "大駒短劍"] }
      ] },

      gef_dun00: { name: "吉芬地下 1F (Lv.32~45)", mobs: [
      { name: "蒼蠅", size: "小", hp: 620, atk: 45, exp: 215, jexp: 160, zeny: 172, drop: "鋼鐵", card: "蒼蠅卡片", eq: [] },
      { name: "紅蝙蝠", size: "小", hp: 640, atk: 46, exp: 222, jexp: 166, zeny: 178, drop: "蝙蝠牙", card: "紅蝙蝠卡片", eq: [] },
      { name: "黑蘑菇", size: "小", hp: 660, atk: 48, exp: 230, jexp: 172, zeny: 185, drop: "黑色魔菇芽孢", card: "毒魔菇卡片", eq: [] },
      { name: "波波利", size: "中", hp: 680, atk: 49, exp: 238, jexp: 178, zeny: 190, drop: "綠草", card: "波波利卡片", eq: [] },
      { name: "毒魔菇", size: "小", hp: 700, atk: 50, exp: 245, jexp: 185, zeny: 195, drop: "毒魔菇芽孢", card: "毒魔菇卡片", eq: ["防禦戒指"] },
      { name: "南瓜魂", size: "中", hp: 720, atk: 51, exp: 252, jexp: 190, zeny: 200, drop: "南瓜頭", card: "南瓜魂卡片", eq: ["毛皮大衣"] },
      { name: "萬聖魔", size: "中", hp: 745, atk: 53, exp: 260, jexp: 196, zeny: 208, drop: "透明之布", card: "萬聖魔卡片", eq: ["毛皮領"] },
      { name: "白幽靈", size: "中", hp: 780, atk: 55, exp: 270, jexp: 205, zeny: 215, drop: "透明之布", card: "白幽靈卡片", eq: ["斗篷"] },
      { name: "首領白幽靈", size: "中", hp: 1750, atk: 92, exp: 650, jexp: 488, zeny: 465, drop: "透明之布", card: "白幽靈卡片", eq: ["斗篷"] }
      ] },

      gef_dun01: { name: "吉芬地下 2F (Lv.48~62)", mobs: [
      { name: "邪骸戰士", size: "中", hp: 1400, atk: 84, exp: 488, jexp: 366, zeny: 362, drop: "死人遺骨", card: "邪骸戰士卡片", eq: ["彎刀"] },
      { name: "黑蛇", size: "小", hp: 1420, atk: 85, exp: 495, jexp: 372, zeny: 368, drop: "蛇鱗", card: "黑蛇卡片", eq: ["拳刃"] },
      { name: "白幽靈", size: "中", hp: 1450, atk: 86, exp: 505, jexp: 380, zeny: 375, drop: "透明之布", card: "白幽靈卡片", eq: ["斗篷"] },
      { name: "吸血蝙蝠", size: "小", hp: 1500, atk: 89, exp: 522, jexp: 392, zeny: 388, drop: "鋁", card: "吸血蝙蝠卡片", eq: [] },
      { name: "夢魘", size: "大", hp: 1580, atk: 93, exp: 550, jexp: 415, zeny: 405, drop: "馬蹄", card: "夢魘卡片", eq: ["大馬士革短劍"] },
      { name: "傀儡娃娃", size: "中", hp: 1680, atk: 98, exp: 585, jexp: 440, zeny: 430, drop: "金髮", card: "傀儡娃娃卡片", eq: ["巫杖魂咬"] },
      { name: "狂暴傀儡娃娃", size: "中", hp: 3450, atk: 158, exp: 1280, jexp: 960, zeny: 870, drop: "金髮", card: "傀儡娃娃卡片", eq: ["巫杖魂咬"] }
      ] },

      gef_dun02: { name: "吉芬地下 3F (Lv.65~80)", mobs: [
      { name: "夢魘", size: "大", hp: 2350, atk: 126, exp: 820, jexp: 615, zeny: 590, drop: "馬蹄", card: "夢魘卡片", eq: ["大馬士革短劍"] },
      { name: "傀儡娃娃", size: "中", hp: 2450, atk: 130, exp: 860, jexp: 645, zeny: 615, drop: "金髮", card: "傀儡娃娃卡片", eq: ["元素魔杖"] },
      { name: "闇神官", size: "中", hp: 2650, atk: 138, exp: 930, jexp: 695, zeny: 655, drop: "神之金屬", card: "闇神官卡片", eq: ["大主教聖杖"] },
      { name: "邪骸浪人", size: "中", hp: 2750, atk: 144, exp: 965, jexp: 725, zeny: 675, drop: "鋁", card: "邪骸浪人卡片", eq: ["刺殺拳刃"] },
      { name: "死靈", size: "中", hp: 2950, atk: 152, exp: 1040, jexp: 780, zeny: 715, drop: "神之金屬", card: "死靈卡片", eq: ["紅蓮劍", "紫電雙手劍"] },
      { name: "狂暴夢魘", size: "大", hp: 4800, atk: 205, exp: 1750, jexp: 1310, zeny: 1150, drop: "馬蹄", card: "夢魘卡片", eq: ["大馬士革短劍", "紅蓮劍"] },
      { name: "德古拉男爵(MVP)", size: "大", hp: 18000, atk: 360, exp: 7200, jexp: 5400, zeny: 5000, drop: "神之金屬", card: "德古拉男爵卡片", eq: ["破甲短錐", "魔王的外袍", "魔王的戒指"] }
      ] },

      c_tower1: { name: "艾爾帕蘭鐘塔 地上 1F (Lv.55~68)", mobs: [
      { name: "綠棉蟲", size: "小", hp: 1580, atk: 92, exp: 550, jexp: 415, zeny: 405, drop: "鋁", card: "綠棉蟲卡片", eq: [] },
      { name: "狂暴野貓", size: "小", hp: 1615, atk: 94, exp: 562, jexp: 422, zeny: 415, drop: "野貓尾巴", card: "狂暴野貓卡片", eq: ["變形長靴"] },
      { name: "白幽靈", size: "中", hp: 1650, atk: 96, exp: 575, jexp: 430, zeny: 425, drop: "透明之布", card: "白幽靈卡片", eq: ["斗篷"] },
      { name: "飛行魔書", size: "中", hp: 1750, atk: 102, exp: 610, jexp: 455, zeny: 445, drop: "舊書頁", card: "飛行魔書卡片", eq: ["賢者日記"] },
      { name: "龐德", size: "中", hp: 1820, atk: 106, exp: 635, jexp: 475, zeny: 465, drop: "鐘塔鑰匙", card: "龐德卡片", eq: ["大馬士革短劍"] },
      { name: "鐘怪", size: "大", hp: 1920, atk: 110, exp: 670, jexp: 500, zeny: 488, drop: "時鐘指針", card: "鐘怪卡片", eq: ["薔薇鋼盾"] },
      { name: "古鐘魔", size: "大", hp: 1980, atk: 114, exp: 695, jexp: 520, zeny: 505, drop: "鋁", card: "古鐘魔卡片", eq: [] },
      { name: "首領龐德", size: "中", hp: 3750, atk: 168, exp: 1380, jexp: 1035, zeny: 920, drop: "鐘塔鑰匙", card: "龐德卡片", eq: ["大馬士革短劍"] }
      ] },

      c_tower2: { name: "艾爾帕蘭鐘塔 地上 2F (Lv.62~75)", mobs: [
      { name: "飛行魔書", size: "中", hp: 2180, atk: 118, exp: 760, jexp: 570, zeny: 548, drop: "舊書頁", card: "飛行魔書卡片", eq: ["賢者日記"] },
      { name: "龐德", size: "中", hp: 2250, atk: 122, exp: 785, jexp: 590, zeny: 565, drop: "鐘塔鑰匙", card: "龐德卡片", eq: [] },
      { name: "鐘怪", size: "大", hp: 2400, atk: 128, exp: 840, jexp: 630, zeny: 600, drop: "時鐘指針", card: "鐘怪卡片", eq: ["薔薇鋼盾"] },
      { name: "米洛斯", size: "大", hp: 2480, atk: 131, exp: 865, jexp: 648, zeny: 618, drop: "神之金屬", card: "米洛斯卡片", eq: ["毀滅之斧"] },
      { name: "古鐘魔", size: "大", hp: 2550, atk: 134, exp: 890, jexp: 665, zeny: 635, drop: "鋁", card: "古鐘魔卡片", eq: ["元素魔杖"] },
      { name: "鐘塔守護者", size: "大", hp: 2650, atk: 138, exp: 930, jexp: 695, zeny: 655, drop: "神之金屬", card: "鐘塔守護者卡片", eq: ["大主教聖杖"] },
      { name: "狂暴鐘怪", size: "大", hp: 4650, atk: 198, exp: 1700, jexp: 1275, zeny: 1120, drop: "時鐘指針", card: "鐘怪卡片", eq: ["薔薇鋼盾"] }
      ] },

      c_tower3: { name: "艾爾帕蘭鐘塔 地上 3F (Lv.68~82)", mobs: [
      { name: "飛行魔書", size: "中", hp: 2680, atk: 140, exp: 940, jexp: 705, zeny: 658, drop: "舊書頁", card: "飛行魔書卡片", eq: ["賢者日記"] },
      { name: "鐘怪", size: "大", hp: 2750, atk: 144, exp: 965, jexp: 725, zeny: 675, drop: "時鐘指針", card: "鐘怪卡片", eq: [] },
      { name: "古鐘魔", size: "大", hp: 2850, atk: 148, exp: 1000, jexp: 750, zeny: 690, drop: "鋁", card: "古鐘魔卡片", eq: [] },
      { name: "古鐘魔精英", size: "大", hp: 2950, atk: 152, exp: 1040, jexp: 780, zeny: 715, drop: "鋁", card: "古鐘魔卡片", eq: ["元素魔杖"] },
      { name: "鐘塔守護者", size: "大", hp: 3150, atk: 162, exp: 1120, jexp: 840, zeny: 760, drop: "神之金屬", card: "鐘塔守護者卡片", eq: ["大主教聖杖"] },
      { name: "鴞裊男爵", size: "大", hp: 3300, atk: 168, exp: 1180, jexp: 885, zeny: 800, drop: "神之金屬", card: "鴞裊男爵卡片", eq: ["魔王的外袍"] },
      { name: "狂暴鐘塔守護者", size: "大", hp: 5900, atk: 240, exp: 2200, jexp: 1650, zeny: 1420, drop: "神之金屬", card: "鐘塔守護者卡片", eq: ["大主教聖杖"] }
      ] },

      c_tower4: { name: "艾爾帕蘭鐘塔 地上 4F (Lv.75~88)", mobs: [
      { name: "古鐘魔精英", size: "大", hp: 3300, atk: 166, exp: 1165, jexp: 875, zeny: 790, drop: "鋁", card: "古鐘魔卡片", eq: [] },
      { name: "鐘塔守護者", size: "大", hp: 3400, atk: 170, exp: 1200, jexp: 900, zeny: 815, drop: "鋁", card: "鐘塔守護者卡片", eq: ["大主教聖杖"] },
      { name: "鴞裊男爵", size: "大", hp: 3500, atk: 175, exp: 1240, jexp: 930, zeny: 840, drop: "神之金屬", card: "鴞裊男爵卡片", eq: ["魔王的外袍"] },
      { name: "愛麗絲女僕", size: "中", hp: 3650, atk: 180, exp: 1295, jexp: 970, zeny: 870, drop: "女僕圍裙", card: "愛麗絲女僕卡片", eq: ["白銀神盾", "天使羽翼耳飾"] },
      { name: "鴞裊首領", size: "大", hp: 3800, atk: 185, exp: 1350, jexp: 1010, zeny: 900, drop: "神之金屬", card: "鴞裊首領卡片", eq: ["毀滅之杖", "專家戒指"] },
      { name: "裘卡", size: "中", hp: 3900, atk: 190, exp: 1390, jexp: 1040, zeny: 925, drop: "神之金屬", card: "裘卡卡片", eq: ["魯特琴"] },
      { name: "狂暴鴞裊首領", size: "大", hp: 7200, atk: 275, exp: 2750, jexp: 2060, zeny: 1750, drop: "神之金屬", card: "鴞裊首領卡片", eq: ["毀滅之杖", "專家戒指"] }
      ] },

      alde_dun01: { name: "艾爾帕蘭鐘塔 地下 1F (Lv.58~70)", mobs: [
      { name: "黑蘑菇", size: "小", hp: 1750, atk: 102, exp: 610, jexp: 455, zeny: 445, drop: "黑色魔菇芽孢", card: "毒魔菇卡片", eq: [] },
      { name: "吸血蝙蝠", size: "小", hp: 1820, atk: 106, exp: 635, jexp: 475, zeny: 465, drop: "鋁", card: "吸血蝙蝠卡片", eq: [] },
      { name: "單眼蟲", size: "小", hp: 1950, atk: 112, exp: 680, jexp: 510, zeny: 495, drop: "鋁", card: "單眼蟲卡片", eq: ["巫杖魂咬"] },
      { name: "邪骸礦工", size: "中", hp: 2020, atk: 115, exp: 705, jexp: 528, zeny: 512, drop: "神之金屬", card: "邪骸礦工卡片", eq: ["緋紅戰斧"] },
      { name: "巫婆", size: "中", hp: 2100, atk: 118, exp: 735, jexp: 550, zeny: 530, drop: "魔女之星沙", card: "巫婆卡片", eq: ["絲質外袍"] },
      { name: "虎蜥人", size: "大", hp: 2200, atk: 122, exp: 770, jexp: 575, zeny: 555, drop: "神之金屬", card: "虎蜥人卡片", eq: ["獵人之弓"] },
      { name: "狂暴巫婆", size: "中", hp: 4300, atk: 188, exp: 1580, jexp: 1185, zeny: 1050, drop: "魔女之星沙", card: "巫婆卡片", eq: ["絲質外袍", "巫杖魂咬"] }
      ] },

      alde_dun02: { name: "艾爾帕蘭鐘塔 地下 2F (Lv.65~78)", mobs: [
      { name: "單眼蟲", size: "小", hp: 2250, atk: 122, exp: 785, jexp: 590, zeny: 565, drop: "鋁", card: "單眼蟲卡片", eq: ["巫杖魂咬"] },
      { name: "巫婆", size: "中", hp: 2350, atk: 126, exp: 820, jexp: 615, zeny: 590, drop: "魔女之星沙", card: "巫婆卡片", eq: [] },
      { name: "獸人弓箭手", size: "中", hp: 2500, atk: 132, exp: 875, jexp: 655, zeny: 625, drop: "鋁", card: "獸人弓箭手卡片", eq: ["精靈弓"] },
      { name: "虎蜥人", size: "大", hp: 2750, atk: 142, exp: 960, jexp: 720, zeny: 680, drop: "神之金屬", card: "虎蜥人卡片", eq: ["獵人之弓"] },
      { name: "獸人戰士長", size: "大", hp: 2880, atk: 148, exp: 1010, jexp: 755, zeny: 710, drop: "神之金屬", card: "獸人戰士長卡片", eq: ["毀滅之斧"] },
      { name: "畢帝特地龍", size: "大", hp: 2950, atk: 152, exp: 1040, jexp: 780, zeny: 725, drop: "神之金屬", card: "畢帝特地龍卡片", eq: ["長角之矛"] },
      { name: "狂暴虎蜥人", size: "大", hp: 5400, atk: 225, exp: 2020, jexp: 1515, zeny: 1310, drop: "神之金屬", card: "虎蜥人卡片", eq: ["精靈弓"] }
      ] },

      alde_dun03: { name: "艾爾帕蘭鐘塔 地下 3F (Lv.72~85)", mobs: [
      { name: "虎蜥人", size: "大", hp: 2950, atk: 152, exp: 1040, jexp: 780, zeny: 715, drop: "鋁", card: "虎蜥人卡片", eq: ["精靈弓"] },
      { name: "異變蜈蚣", size: "中", hp: 3100, atk: 160, exp: 1100, jexp: 825, zeny: 750, drop: "鋁", card: "艾吉歐蜈蚣卡片", eq: ["破甲短錐"] },
      { name: "石像怪", size: "大", hp: 3180, atk: 163, exp: 1125, jexp: 842, zeny: 768, drop: "神之金屬", card: "石像怪卡片", eq: ["精靈弓"] },
      { name: "畢帝特地龍", size: "大", hp: 3250, atk: 166, exp: 1150, jexp: 860, zeny: 785, drop: "神之金屬", card: "畢帝特地龍卡片", eq: ["長角之矛"] },
      { name: "史汀", size: "大", hp: 3400, atk: 172, exp: 1200, jexp: 900, zeny: 815, drop: "泥塊", card: "史汀卡片", eq: ["巴基力鎧甲"] },
      { name: "巴風特.Jr", size: "大", hp: 3500, atk: 176, exp: 1240, jexp: 930, zeny: 840, drop: "神之金屬", card: "巴風特.Jr卡片", eq: ["血淚拳刃"] },
      { name: "狂暴史汀", size: "大", hp: 6400, atk: 255, exp: 2420, jexp: 1815, zeny: 1550, drop: "泥塊", card: "史汀卡片", eq: ["巴基力鎧甲"] }
      ] },

      alde_dun04: { name: "艾爾帕蘭鐘塔 地下 4F (Lv.78~92)", mobs: [
      { name: "巫婆", size: "中", hp: 3550, atk: 175, exp: 1255, jexp: 940, zeny: 845, drop: "魔女之星沙", card: "巫婆卡片", eq: [] },
      { name: "史汀", size: "大", hp: 3700, atk: 180, exp: 1310, jexp: 980, zeny: 880, drop: "鋁", card: "史汀卡片", eq: ["巴基力鎧甲"] },
      { name: "暗黑祭司", size: "中", hp: 3800, atk: 185, exp: 1350, jexp: 1010, zeny: 900, drop: "神之金屬", card: "黑暗祭司卡片", eq: ["大主教聖杖"] },
      { name: "巴風特.Jr", size: "大", hp: 3950, atk: 190, exp: 1400, jexp: 1050, zeny: 930, drop: "神之金屬", card: "巴風特.Jr卡片", eq: ["血淚拳刃", "刺殺拳刃"] },
      { name: "裘卡", size: "中", hp: 4200, atk: 200, exp: 1490, jexp: 1115, zeny: 985, drop: "鋁", card: "裘卡卡片", eq: ["魯特琴", "電子吉他"] },
      { name: "狂暴巴風特.Jr", size: "大", hp: 7800, atk: 295, exp: 2980, jexp: 2235, zeny: 1880, drop: "神之金屬", card: "巴風特.Jr卡片", eq: ["刺殺拳刃"] },
      { name: "巴風特(MVP)", size: "大", hp: 24000, atk: 450, exp: 9600, jexp: 7200, zeny: 6500, drop: "神之金屬", card: "巴風特卡片", eq: ["狂擊之劍", "惡魔小翅膀", "巴基力斗篷"] }
      ] },

      gl_church: { name: "克雷斯特漢姆古城 修道院 (Lv.75~88)", mobs: [
      { name: "腐屍", size: "中", hp: 3000, atk: 155, exp: 1060, jexp: 795, zeny: 725, drop: "鋁", card: "腐屍卡片", eq: [] },
      { name: "惡靈", size: "中", hp: 3150, atk: 162, exp: 1120, jexp: 840, zeny: 760, drop: "透明之布", card: "惡靈卡片", eq: [] },
      { name: "血蝴蝶", size: "小", hp: 3200, atk: 164, exp: 1140, jexp: 855, zeny: 775, drop: "蝴蝶翅膀", card: "血蝴蝶卡片", eq: ["專家戒指"] },
      { name: "米雅畢", size: "中", hp: 3260, atk: 166, exp: 1160, jexp: 870, zeny: 790, drop: "鋁", card: "米雅畢卡片", eq: ["變形長靴"] },
      { name: "闇神官", size: "中", hp: 3300, atk: 168, exp: 1180, jexp: 885, zeny: 800, drop: "神之金屬", card: "闇神官卡片", eq: ["大主教聖杖"] },
      { name: "苗娃佩瑞絲", size: "中", hp: 3420, atk: 173, exp: 1225, jexp: 920, zeny: 830, drop: "鋁", card: "苗娃佩瑞絲卡片", eq: ["魔王的外袍"] },
      { name: "銀月魔女", size: "中", hp: 3500, atk: 176, exp: 1260, jexp: 945, zeny: 855, drop: "神之金屬", card: "銀月魔女卡片", eq: ["白銀神盾"] },
      { name: "邪骸浪人", size: "中", hp: 3600, atk: 180, exp: 1300, jexp: 980, zeny: 880, drop: "死人遺骨", card: "邪骸浪人卡片", eq: ["刺殺拳刃"] },
      { name: "黑暗祭司", size: "中", hp: 3750, atk: 186, exp: 1340, jexp: 1005, zeny: 895, drop: "神之金屬", card: "黑暗祭司卡片", eq: ["大主教聖杖"] },
      { name: "狂暴黑暗祭司", size: "中", hp: 6900, atk: 268, exp: 2620, jexp: 1965, zeny: 1680, drop: "神之金屬", card: "黑暗祭司卡片", eq: ["大主教聖杖", "魔王的外袍"] }
      ] },

      gl_prison: { name: "克雷斯特漢姆古城 監獄 1F (Lv.80~92)", mobs: [
      { name: "腐屍戰俘", size: "中", hp: 4100, atk: 195, exp: 1460, jexp: 1100, zeny: 960, drop: "鋁", card: "腐屍卡片", eq: [] },
      { name: "蒼蠅王", size: "小", hp: 4200, atk: 200, exp: 1490, jexp: 1115, zeny: 985, drop: "神之金屬", card: "獵蠅卡片", eq: [] },
      { name: "邪骸戰俘", size: "中", hp: 4300, atk: 205, exp: 1550, jexp: 1160, zeny: 1020, drop: "手銬", card: "邪骸戰俘卡片", eq: [] },
      { name: "狂暴殭屍", size: "中", hp: 4450, atk: 212, exp: 1600, jexp: 1200, zeny: 1050, drop: "腐爛繃帶", card: "狂暴殭屍卡片", eq: ["魔王的外袍"] },
      { name: "瑞比歐", size: "中", hp: 4650, atk: 220, exp: 1680, jexp: 1260, zeny: 1100, drop: "神之金屬", card: "瑞比歐卡片", eq: ["連擊拳套"] },
      { name: "首領瑞比歐", size: "中", hp: 8800, atk: 325, exp: 3400, jexp: 2550, zeny: 2100, drop: "神之金屬", card: "瑞比歐卡片", eq: ["連擊拳套"] }
      ] },

      gl_prison1: { name: "克雷斯特漢姆古城 監獄 2F (Lv.85~98)", mobs: [
      { name: "腐屍戰俘", size: "中", hp: 4700, atk: 216, exp: 1720, jexp: 1290, zeny: 1120, drop: "鋁", card: "腐屍卡片", eq: [] },
      { name: "邪骸戰俘", size: "中", hp: 4850, atk: 222, exp: 1780, jexp: 1335, zeny: 1160, drop: "手銬", card: "邪骸戰俘卡片", eq: [] },
      { name: "瑞比歐", size: "中", hp: 5200, atk: 235, exp: 1920, jexp: 1440, zeny: 1250, drop: "神之金屬", card: "瑞比歐卡片", eq: ["連擊拳套"] },
      { name: "阿修羅狂戰士", size: "中", hp: 5500, atk: 250, exp: 2050, jexp: 1540, zeny: 1320, drop: "神之金屬", card: "狂暴殭屍卡片", eq: ["狂擊之劍"] },
      { name: "狂暴阿修羅狂戰士", size: "中", hp: 10200, atk: 365, exp: 4050, jexp: 3035, zeny: 2450, drop: "神之金屬", card: "瑞比歐卡片", eq: ["連擊拳套", "狂擊之劍"] },
      { name: "黑暗之王(MVP)", size: "大", hp: 26000, atk: 490, exp: 10600, jexp: 7950, zeny: 7000, drop: "神之金屬", card: "黑暗之王卡片", eq: ["大巫師之杖", "魔王的外袍"] }
      ] },

      gl_knt01: { name: "克雷斯特漢姆古城 騎士團 1F (Lv.88~102)", mobs: [
      { name: "愛麗絲女僕", size: "中", hp: 5400, atk: 240, exp: 2020, jexp: 1515, zeny: 1300, drop: "女僕圍裙", card: "愛麗絲女僕卡片", eq: ["白銀神盾"] },
      { name: "邪骸浪人", size: "中", hp: 5600, atk: 248, exp: 2100, jexp: 1575, zeny: 1350, drop: "鋁", card: "邪骸浪人卡片", eq: ["刺殺拳刃"] },
      { name: "希爾隊長", size: "中", hp: 5750, atk: 254, exp: 2160, jexp: 1620, zeny: 1385, drop: "鋁", card: "希爾隊長卡片", eq: ["變形長靴"] },
      { name: "阿克坦", size: "大", hp: 5820, atk: 257, exp: 2190, jexp: 1642, zeny: 1400, drop: "神之金屬", card: "阿克坦卡片", eq: ["紅蓮劍"] },
      { name: "幽靈弓箭手", size: "中", hp: 5900, atk: 260, exp: 2220, jexp: 1665, zeny: 1420, drop: "神之金屬", card: "幽靈弓箭手卡片", eq: ["精靈弓"] },
      { name: "幽靈劍士", size: "中", hp: 6200, atk: 275, exp: 2350, jexp: 1760, zeny: 1500, drop: "神之金屬", card: "幽靈劍士卡片", eq: ["紅蓮劍"] },
      { name: "深淵騎士", size: "大", hp: 6800, atk: 295, exp: 2600, jexp: 1950, zeny: 1650, drop: "神之金屬", card: "深淵騎士卡片", eq: ["剛尼爾長矛", "巴基力鎧甲"] },
      { name: "首領幽靈劍士", size: "中", hp: 11800, atk: 395, exp: 4700, jexp: 3525, zeny: 2800, drop: "神之金屬", card: "幽靈劍士卡片", eq: ["紅蓮劍", "紫電雙手劍"] }
      ] },

      gl_knt02: { name: "克雷斯特漢姆古城 騎士團 2F (Lv.92~108)", mobs: [
      { name: "幽靈弓箭手", size: "中", hp: 6800, atk: 292, exp: 2620, jexp: 1965, zeny: 1670, drop: "鋁", card: "幽靈弓箭手卡片", eq: ["精靈弓"] },
      { name: "幽靈劍士", size: "中", hp: 7100, atk: 305, exp: 2750, jexp: 2060, zeny: 1750, drop: "神之金屬", card: "幽靈劍士卡片", eq: ["紅蓮劍"] },
      { name: "卡利斯格", size: "大", hp: 7450, atk: 318, exp: 2920, jexp: 2190, zeny: 1850, drop: "神之金屬", card: "卡利斯格卡片", eq: ["白銀神盾"] },
      { name: "深淵騎士", size: "大", hp: 7800, atk: 330, exp: 3100, jexp: 2320, zeny: 1950, drop: "神之金屬", card: "深淵騎士卡片", eq: ["剛尼爾長矛", "巴基力鎧甲"] },
      { name: "狂暴深淵騎士", size: "大", hp: 14500, atk: 445, exp: 5900, jexp: 4425, zeny: 3450, drop: "神之金屬", card: "深淵騎士卡片", eq: ["剛尼爾長矛", "巴基力鎧甲"] },
      { name: "血腥騎士(MVP)", size: "大", hp: 28000, atk: 520, exp: 11500, jexp: 8600, zeny: 7500, drop: "神之金屬", card: "血腥騎士卡片", eq: ["狂擊之劍", "太陽神頭盔"] }
      ] },

      gl_chyard: { name: "克雷斯特漢姆古城 地下公墓 (Lv.85~99)", mobs: [
      { name: "腐屍", size: "中", hp: 4800, atk: 218, exp: 1760, jexp: 1320, zeny: 1140, drop: "鋁", card: "腐屍卡片", eq: [] },
      { name: "惡靈", size: "中", hp: 4950, atk: 225, exp: 1820, jexp: 1365, zeny: 1180, drop: "透明之布", card: "惡靈卡片", eq: [] },
      { name: "闇神官", size: "中", hp: 5100, atk: 232, exp: 1880, jexp: 1410, zeny: 1220, drop: "神之金屬", card: "闇神官卡片", eq: ["元素魔杖"] },
      { name: "黑暗祭司", size: "中", hp: 5400, atk: 245, exp: 2000, jexp: 1500, zeny: 1300, drop: "神之金屬", card: "黑暗祭司卡片", eq: ["大主教聖杖"] },
      { name: "狂暴惡靈", size: "中", hp: 9600, atk: 348, exp: 3750, jexp: 2810, zeny: 2280, drop: "神之金屬", card: "惡靈卡片", eq: ["毀滅之杖"] },
      { name: "迷幻之王(MVP)", size: "大", hp: 25000, atk: 480, exp: 10200, jexp: 7650, zeny: 6800, drop: "神之金屬", card: "迷幻之王卡片", eq: ["毀滅之杖", "代批之斗篷"] }
      ] },

      mag_dun01: { name: "諾可羅德 熔岩洞穴 1F (Lv.95~110)", mobs: [
      { name: "七彩大嘴鳥", size: "大", hp: 8000, atk: 340, exp: 3250, jexp: 2435, zeny: 2050, drop: "鋁", card: "七彩大嘴鳥卡片", eq: ["代批之斗篷"] },
      { name: "廢鐵暖爐", size: "中", hp: 8100, atk: 344, exp: 3300, jexp: 2475, zeny: 2085, drop: "煤炭", card: "廢鐵暖爐卡片", eq: ["魔王的外袍"] },
      { name: "卡浩", size: "中", hp: 8200, atk: 348, exp: 3350, jexp: 2510, zeny: 2120, drop: "神之金屬", card: "卡浩卡片", eq: [] },
      { name: "赤焰小惡魔", size: "小", hp: 8350, atk: 354, exp: 3425, jexp: 2568, zeny: 2160, drop: "小惡魔角", card: "赤焰小惡魔卡片", eq: ["太陽神頭盔", "赤焰小惡魔魔戒"] },
      { name: "爆鑽傘蜥", size: "中", hp: 8500, atk: 360, exp: 3500, jexp: 2620, zeny: 2200, drop: "神之金屬", card: "卡浩卡片", eq: ["緋紅戰斧"] },
      { name: "熔岩巨石怪", size: "大", hp: 8800, atk: 370, exp: 3650, jexp: 2735, zeny: 2300, drop: "神之金屬", card: "熔岩巨石怪卡片", eq: ["白銀神盾"] },
      { name: "烈焰魔", size: "大", hp: 9200, atk: 385, exp: 3850, jexp: 2880, zeny: 2400, drop: "神之金屬", card: "烈焰魔卡片", eq: ["電子吉他"] },
      { name: "首領烈焰魔", size: "大", hp: 16800, atk: 510, exp: 7100, jexp: 5325, zeny: 4150, drop: "神之金屬", card: "烈焰魔卡片", eq: ["電子吉他", "魔王戰甲"] }
      ] },

      mag_dun02: { name: "諾可羅德 熔岩洞穴 2F (Lv.102~118)", mobs: [
      { name: "烈焰魔", size: "大", hp: 10500, atk: 410, exp: 4400, jexp: 3300, zeny: 2750, drop: "神之金屬", card: "烈焰魔卡片", eq: ["電子吉他"] },
      { name: "七彩飛龍", size: "大", hp: 10800, atk: 418, exp: 4550, jexp: 3410, zeny: 2840, drop: "神之金屬", card: "七彩地龍卡片", eq: ["剛尼爾長矛"] },
      { name: "七彩地龍", size: "大", hp: 11000, atk: 425, exp: 4650, jexp: 3485, zeny: 2900, drop: "神之金屬", card: "七彩地龍卡片", eq: ["巴基力鎧甲"] },
      { name: "夢魘狂暴者", size: "大", hp: 11500, atk: 440, exp: 4900, jexp: 3670, zeny: 3050, drop: "鋁", card: "夢魘卡片", eq: ["薔薇軟鞭"] },
      { name: "狂暴七彩地龍", size: "大", hp: 20500, atk: 580, exp: 8900, jexp: 6675, zeny: 5100, drop: "神之金屬", card: "七彩地龍卡片", eq: ["剛尼爾長矛", "巴基力鎧甲"] },
      { name: "迪塔勒泰晤勒(MVP)", size: "大", hp: 42000, atk: 680, exp: 18000, jexp: 13500, zeny: 11000, drop: "神之金屬", card: "迪塔勒泰晤勒卡片", eq: ["大巫師之杖", "變形長靴"] }
      ] },

      thor_v01: { name: "托爾火山洞穴 1F (Lv.105~120)", mobs: [
      { name: "熔岩巨石怪", size: "大", hp: 12000, atk: 455, exp: 5150, jexp: 3860, zeny: 3200, drop: "鋁", card: "熔岩巨石怪卡片", eq: [] },
      { name: "卡浩", size: "中", hp: 12500, atk: 470, exp: 5400, jexp: 4050, zeny: 3350, drop: "神之金屬", card: "卡浩卡片", eq: [] },
      { name: "火焰龜", size: "大", hp: 13200, atk: 490, exp: 5750, jexp: 4310, zeny: 3550, drop: "神之金屬", card: "火焰龜卡片", eq: ["白銀神盾"] },
      { name: "小精靈", size: "小", hp: 13800, atk: 505, exp: 6050, jexp: 4535, zeny: 3720, drop: "神之金屬", card: "小精靈卡片", eq: ["大巫師之杖"] },
      { name: "弓箭手監護人", size: "大", hp: 14500, atk: 520, exp: 6400, jexp: 4800, zeny: 3920, drop: "神之金屬", card: "弓箭手監護人卡片", eq: ["熾天使之弓"] },
      { name: "首領火焰龜", size: "大", hp: 25500, atk: 660, exp: 11400, jexp: 8550, zeny: 6400, drop: "神之金屬", card: "火焰龜卡片", eq: ["白銀神盾", "魔王戰甲"] }
      ] },

      thor_v02: { name: "托爾火山洞穴 2F (Lv.112~128)", mobs: [
      { name: "卡浩", size: "中", hp: 14800, atk: 525, exp: 6500, jexp: 4875, zeny: 3980, drop: "神之金屬", card: "卡浩卡片", eq: [] },
      { name: "小精靈", size: "小", hp: 15000, atk: 530, exp: 6600, jexp: 4950, zeny: 4050, drop: "鋁", card: "小精靈卡片", eq: [] },
      { name: "火焰龜", size: "大", hp: 15600, atk: 545, exp: 6880, jexp: 5160, zeny: 4200, drop: "神之金屬", card: "火焰龜卡片", eq: ["白銀神盾"] },
      { name: "狂暴小惡魔", size: "小", hp: 16200, atk: 562, exp: 7150, jexp: 5360, zeny: 4350, drop: "神之金屬", card: "小精靈卡片", eq: ["赤焰小惡魔魔戒"] },
      { name: "火蜥蜴", size: "大", hp: 16800, atk: 580, exp: 7400, jexp: 5550, zeny: 4500, drop: "神之金屬", card: "火蜥蜴卡片", eq: ["狂暴颶風斧"] },
      { name: "狂暴火蜥蜴", size: "大", hp: 31000, atk: 740, exp: 14200, jexp: 10650, zeny: 7800, drop: "神之金屬", card: "火蜥蜴卡片", eq: ["狂暴颶風斧"] }
      ] },

      thor_v03: { name: "托爾火山洞穴 3F (Lv.118~135)", mobs: [
      { name: "火蜥蜴", size: "大", hp: 18500, atk: 605, exp: 8250, jexp: 6185, zeny: 4920, drop: "神之金屬", card: "火蜥蜴卡片", eq: ["狂暴颶風斧"] },
      { name: "狂暴小惡魔", size: "小", hp: 19200, atk: 620, exp: 8600, jexp: 6450, zeny: 5120, drop: "神之金屬", card: "小精靈卡片", eq: ["赤焰小惡魔魔戒"] },
      { name: "弓箭手監護人", size: "大", hp: 19800, atk: 635, exp: 8900, jexp: 6675, zeny: 5280, drop: "神之金屬", card: "弓箭手監護人卡片", eq: ["熾天使之弓"] },
      { name: "劍士監護人", size: "大", hp: 21000, atk: 660, exp: 9500, jexp: 7120, zeny: 5600, drop: "神之金屬", card: "劍士監護人卡片", eq: ["紫電雙手劍"] },
      { name: "狂暴劍士監護人", size: "大", hp: 38500, atk: 820, exp: 17800, jexp: 13350, zeny: 9600, drop: "神之金屬", card: "劍士監護人卡片", eq: ["紫電雙手劍", "魔王戰甲"] },
      { name: "伊夫利特(MVP)", size: "大", hp: 65000, atk: 920, exp: 28000, jexp: 21000, zeny: 16500, drop: "神之金屬", card: "伊夫利特卡片", eq: ["熾天使之弓", "熾天使花冠", "魔王的戒指"] }
      ] },

      lhz_dun01: { name: "生體試驗研究所 1F (Lv.110~125)", mobs: [
      { name: "闇●魔法師 凱特莉娜(幼)", size: "中", hp: 14800, atk: 520, exp: 6450, jexp: 4835, zeny: 3940, drop: "鋁", card: "凱特莉娜卡片", eq: [] },
      { name: "闇●服事 瑪嘉雷特(幼)", size: "中", hp: 15000, atk: 525, exp: 6550, jexp: 4910, zeny: 4000, drop: "神之金屬", card: "瑪嘉雷特卡片", eq: [] },
      { name: "闇●商人 哈沃得(幼)", size: "中", hp: 15200, atk: 532, exp: 6650, jexp: 4985, zeny: 4060, drop: "鋁", card: "哈沃得卡片", eq: [] },
      { name: "闇●盜賊 艾勒梅斯(幼)", size: "中", hp: 15300, atk: 536, exp: 6720, jexp: 5040, zeny: 4100, drop: "鋁", card: "艾勒梅斯卡片", eq: [] },
      { name: "闇●弓箭手 迪文(幼)", size: "中", hp: 15400, atk: 538, exp: 6760, jexp: 5070, zeny: 4120, drop: "神之金屬", card: "迪文卡片", eq: [] },
      { name: "闇●劍士 賽依連(幼)", size: "中", hp: 15500, atk: 540, exp: 6800, jexp: 5100, zeny: 4150, drop: "神之金屬", card: "深淵騎士卡片", eq: ["紅蓮劍"] }
      ] },

      lhz_dun02: { name: "生體試驗研究所 2F (Lv.120~135)", mobs: [
      { name: "闇●劍士 賽依連(幼)", size: "中", hp: 21000, atk: 660, exp: 9400, jexp: 7050, zeny: 5620, drop: "神之金屬", card: "深淵騎士卡片", eq: ["紅蓮劍"] },
      { name: "闇●魔法師 凱特莉娜(幼)", size: "中", hp: 21500, atk: 670, exp: 9650, jexp: 7235, zeny: 5760, drop: "鋁", card: "凱特莉娜卡片", eq: ["元素魔杖"] },
      { name: "闇●盜賊 艾勒梅斯(幼)", size: "中", hp: 22000, atk: 680, exp: 9900, jexp: 7420, zeny: 5900, drop: "神之金屬", card: "艾勒梅斯卡片", eq: ["刺殺拳刃"] },
      { name: "闇●服事 瑪嘉雷特(幼)", size: "中", hp: 22500, atk: 690, exp: 10150, jexp: 7610, zeny: 6040, drop: "鋁", card: "瑪嘉雷特卡片", eq: ["大主教聖杖"] },
      { name: "闇●商人 哈沃得(幼)", size: "中", hp: 23000, atk: 700, exp: 10380, jexp: 7785, zeny: 6180, drop: "神之金屬", card: "哈沃得卡片", eq: ["毀滅之斧"] },
      { name: "闇●弓箭手 迪文(幼)", size: "中", hp: 23500, atk: 710, exp: 10600, jexp: 7950, zeny: 6300, drop: "鋁", card: "迪文卡片", eq: ["精靈弓"] },
      { name: "雙子星-S58(MVP)", size: "大", hp: 58000, atk: 880, exp: 25000, jexp: 18750, zeny: 14800, drop: "神之金屬", card: "雙子星-S58卡片", eq: ["電子吉他", "專家戒指"] }
      ] },

      lhz_dun03: { name: "生體試驗研究所 3F (Lv.130~145)", mobs: [
      { name: "闇●十字刺客 艾勒梅斯", size: "中", hp: 32000, atk: 880, exp: 15000, jexp: 11250, zeny: 8800, drop: "神之金屬", card: "艾勒梅斯卡片", eq: ["恰克蘭拳刃", "暴徒領巾"] },
      { name: "闇●超魔導師 凱特莉娜", size: "中", hp: 32500, atk: 888, exp: 15250, jexp: 11435, zeny: 8950, drop: "鋁", card: "凱特莉娜卡片", eq: ["盧恩頭冠"] },
      { name: "闇●神官 瑪嘉雷特", size: "中", hp: 33000, atk: 895, exp: 15500, jexp: 11625, zeny: 9100, drop: "神之金屬", card: "瑪嘉雷特卡片", eq: ["大主教聖杖"] },
      { name: "闇●神射手 迪文", size: "中", hp: 34000, atk: 910, exp: 16000, jexp: 12000, zeny: 9400, drop: "鋁", card: "迪文卡片", eq: ["時光靈巧靴"] },
      { name: "闇●神工匠 哈沃得", size: "中", hp: 35000, atk: 930, exp: 16500, jexp: 12375, zeny: 9700, drop: "神之金屬", card: "哈沃得卡片", eq: ["狂暴颶風斧"] },
      { name: "闇●騎士領主 賽依連", size: "中", hp: 36500, atk: 955, exp: 17200, jexp: 12900, zeny: 10100, drop: "神之金屬", card: "深淵騎士卡片", eq: ["紫電雙手劍", "魔王戰甲"] }
      ] },

      lhz_dun04: { name: "生體試驗研究所 4F (Lv.138~150)", mobs: [
      { name: "闇●咒術士 凱特莉娜", size: "中", hp: 45000, atk: 1080, exp: 21500, jexp: 16120, zeny: 12500, drop: "神之金屬", card: "凱特莉娜卡片", eq: ["盧恩頭冠", "專家戒指"] },
      { name: "闇●遊俠 迪文", size: "中", hp: 46500, atk: 1100, exp: 22200, jexp: 16650, zeny: 12900, drop: "鋁", card: "迪文卡片", eq: ["時光靈巧靴"] },
      { name: "闇●大主教 瑪嘉雷特", size: "中", hp: 47000, atk: 1110, exp: 22600, jexp: 16950, zeny: 13150, drop: "神之金屬", card: "瑪嘉雷特卡片", eq: ["大主教聖杖", "白銀神盾"] },
      { name: "闇●十字斬首者 艾勒梅斯", size: "中", hp: 48000, atk: 1120, exp: 23000, jexp: 17250, zeny: 13400, drop: "神之金屬", card: "艾勒梅斯卡片", eq: ["恰克蘭拳刃", "暴徒領巾"] },
      { name: "闇●機械工匠 哈沃得", size: "中", hp: 49500, atk: 1140, exp: 23800, jexp: 17850, zeny: 13800, drop: "神之金屬", card: "哈沃得卡片", eq: ["狂暴颶風斧", "巴基力斗篷"] },
  { name: "闇●盧恩騎士 賽依連(MVP)", size: "大", hp: 95000, atk: 1250, exp: 42000, jexp: 31500, zeny: 24000, drop: "神之金屬", card: "賽依連MVP卡片", eq: ["魔王戰甲", "白銀神盾", "巴基力斗篷", "時光幸運靴", "赤焰小惡魔魔戒"] }
      ] },

      odin_tem03: { name: "奧丁神殿 3F (Lv.140~158)", mobs: [
      { name: "惡魔之眼", size: "中", hp: 52000, atk: 1180, exp: 25500, jexp: 19120, zeny: 14500, drop: "鋁", card: "惡魔之眼卡片", eq: [] },
      { name: "監視者", size: "大", hp: 55000, atk: 1230, exp: 27000, jexp: 20250, zeny: 15200, drop: "神之金屬", card: "監視者卡片", eq: ["白銀神盾"] },
      { name: "慰勞者", size: "中", hp: 56500, atk: 1260, exp: 27800, jexp: 20850, zeny: 15600, drop: "神之金屬", card: "慰勞者卡片", eq: ["熾天使花冠"] },
      { name: "執行者", size: "大", hp: 58500, atk: 1300, exp: 28800, jexp: 21600, zeny: 16200, drop: "神之金屬", card: "執行者卡片", eq: ["紫電雙手劍"] },
      { name: "天怒天使", size: "大", hp: 61000, atk: 1350, exp: 30200, jexp: 22650, zeny: 16900, drop: "神之金屬", card: "天怒天使卡片", eq: ["魔王戰甲"] },
      { name: "蘭特克力斯(MVP)", size: "大", hp: 135000, atk: 1650, exp: 62000, jexp: 46500, zeny: 34000, drop: "神之金屬", card: "蘭特克力斯卡片", eq: ["巴基力頭具", "巴基力長靴", "巴基力斗篷", "魔王戰甲", "赤焰小惡魔魔戒"] }

      ] },

      tha_t12: { name: "達納托斯之塔頂層 (Lv.148~165)", mobs: [
      { name: "悲哀的阿爾基奧佩", size: "中", hp: 64000, atk: 1380, exp: 32000, jexp: 24000, zeny: 17800, drop: "鋁", card: "悲哀的阿爾基奧佩卡片", eq: ["大主教聖杖"] },
      { name: "絕望的阿爾基奧佩", size: "中", hp: 66000, atk: 1410, exp: 33200, jexp: 24900, zeny: 18400, drop: "神之金屬", card: "絕望的阿爾基奧佩卡片", eq: ["恰克蘭拳刃"] },
      { name: "苦惱的阿爾基奧佩", size: "中", hp: 68000, atk: 1440, exp: 34500, jexp: 25870, zeny: 19000, drop: "鋁", card: "苦惱的阿爾基奧佩卡片", eq: ["盧恩頭冠"] },
      { name: "憎恨的阿爾基奧佩", size: "大", hp: 70500, atk: 1480, exp: 35800, jexp: 26850, zeny: 19700, drop: "神之金屬", card: "憎恨的阿爾基奧佩卡片", eq: ["紫電雙手劍"] },
      { name: "首領憎恨天使", size: "大", hp: 92000, atk: 1680, exp: 48000, jexp: 36000, zeny: 26000, drop: "神之金屬", card: "憎恨的阿爾基奧佩卡片", eq: ["魔王戰甲"] },
      { name: "魔劍士 達納托斯的記憶(MVP)", size: "大", hp: 165000, atk: 1880, exp: 78000, jexp: 58500, zeny: 42000, drop: "神之金屬", card: "達納托斯的記憶卡片", eq: ["紫電雙手劍", "盧恩頭冠", "赤焰小惡魔魔戒"] }
      ] },

      abbey02: { name: "無名島修道院 2F (Lv.152~170)", mobs: [
      { name: "殭屍屠夫", size: "中", hp: 74000, atk: 1520, exp: 38000, jexp: 28500, zeny: 20800, drop: "神之金屬", card: "殭屍屠夫卡片", eq: ["狂暴颶風斧"] },
      { name: "狂暴邪骸浪人", size: "中", hp: 76500, atk: 1560, exp: 39500, jexp: 29620, zeny: 21500, drop: "神之金屬", card: "邪骸浪人卡片", eq: ["恰克蘭拳刃"] },
      { name: "女妖", size: "中", hp: 78000, atk: 1590, exp: 40500, jexp: 30370, zeny: 22000, drop: "鋁", card: "女妖卡片", eq: ["電子吉他"] },
      { name: "死靈法師", size: "中", hp: 81000, atk: 1640, exp: 42200, jexp: 31650, zeny: 22900, drop: "神之金屬", card: "死靈法師卡片", eq: ["大巫師之杖"] },
      { name: "狂暴死靈法師", size: "中", hp: 108000, atk: 1850, exp: 58000, jexp: 43500, zeny: 31000, drop: "神之金屬", card: "死靈法師卡片", eq: ["大巫師之杖", "暴徒領巾"] },
      { name: "墮落大神官 悉潘(MVP)", size: "中", hp: 195000, atk: 2100, exp: 92000, jexp: 69000, zeny: 49000, drop: "神之金屬", card: "墮落大神官卡片", eq: ["大主教聖杖", "熾天使花冠", "時光靈巧靴"] }
      ] },

      moc_fild22: { name: "夢羅克次元裂縫 (Lv.160~178)", mobs: [
      { name: "次元的物質型", size: "大", hp: 88000, atk: 1720, exp: 46500, jexp: 34870, zeny: 25000, drop: "神之金屬", card: "次元的物質型卡片", eq: ["白銀神盾"] },
      { name: "次元的精神型", size: "中", hp: 91000, atk: 1760, exp: 48200, jexp: 36150, zeny: 25900, drop: "鋁", card: "次元的精神型卡片", eq: ["大巫師之杖"] },
      { name: "次元的人間型", size: "中", hp: 94000, atk: 1810, exp: 50000, jexp: 37500, zeny: 26800, drop: "神之金屬", card: "次元的人間型卡片", eq: ["暴徒領巾"] },
      { name: "次元的天使型", size: "大", hp: 98000, atk: 1860, exp: 52500, jexp: 39370, zeny: 28000, drop: "神之金屬", card: "次元的天使型卡片", eq: ["熾天使之弓"] },
      { name: "狂暴次元的天使型", size: "大", hp: 128000, atk: 2120, exp: 70000, jexp: 52500, zeny: 37000, drop: "神之金屬", card: "次元的天使型卡片", eq: ["魔王戰甲"] },
      { name: "傷痕累累的夢羅克(MVP)", size: "大", hp: 235000, atk: 2380, exp: 112000, jexp: 84000, zeny: 59000, drop: "神之金屬", card: "魔王夢羅克卡片", eq: ["魔王的外袍", "魔王戰甲", "魔王的斗篷", "魔王的長靴", "赤焰小惡魔魔戒"] }

      ] },

      tur_d04_i: { name: "幻影龜島 秘穴 (Lv.168~185)", mobs: [
      { name: "幻影岩石龜", size: "大", hp: 108000, atk: 1960, exp: 58000, jexp: 43500, zeny: 30800, drop: "神之金屬", card: "幻影岩石龜卡片", eq: ["白銀神盾"] },
      { name: "幻影風靈龜", size: "大", hp: 112000, atk: 2010, exp: 60500, jexp: 45370, zeny: 32000, drop: "鋁", card: "幻影風靈龜卡片", eq: ["時光幸運靴"] },
      { name: "幻影水靈龜", size: "大", hp: 115000, atk: 2050, exp: 62500, jexp: 46870, zeny: 33000, drop: "鋁", card: "幻影水靈龜卡片", eq: ["時光靈巧靴"] },
      { name: "幻影火焰龜", size: "大", hp: 119000, atk: 2100, exp: 65000, jexp: 48750, zeny: 34200, drop: "神之金屬", card: "幻影火焰龜卡片", eq: ["魔王戰甲"] },
      { name: "首領幻影火焰龜", size: "大", hp: 155000, atk: 2380, exp: 86000, jexp: 64500, zeny: 45000, drop: "神之金屬", card: "幻影火焰龜卡片", eq: ["魔王戰甲", "巴基力斗篷"] },
      { name: "幻影烏龜將軍(MVP)", size: "大", hp: 280000, atk: 2680, exp: 135000, jexp: 101250, zeny: 71000, drop: "神之金屬", card: "幻影烏龜將軍卡片", eq: ["紫電雙手劍", "狂暴颶風斧", "赤焰小惡魔魔戒"] }
      ] },

      prt_mz03_i: { name: "幻影迷宮 試煉場 (Lv.180~198)", mobs: [
      { name: "幻影獵蠅", size: "小", hp: 132000, atk: 2250, exp: 74000, jexp: 55500, zeny: 38500, drop: "鋁", card: "幻影獵蠅卡片", eq: ["巴基力斗篷"] },
      { name: "幻影螳螂", size: "中", hp: 138000, atk: 2320, exp: 77500, jexp: 58120, zeny: 40200, drop: "神之金屬", card: "幻影螳螂卡片", eq: ["恰克蘭拳刃"] },
      { name: "幻影狂暴野豬", size: "大", hp: 145000, atk: 2400, exp: 81500, jexp: 61120, zeny: 42000, drop: "神之金屬", card: "幻影狂暴野豬卡片", eq: ["魔王戰甲"] },
      { name: "幻影小巴風特", size: "大", hp: 152000, atk: 2480, exp: 85500, jexp: 64120, zeny: 44000, drop: "神之金屬", card: "幻影小巴風特卡片", eq: ["暴徒領巾"] },
      { name: "首領幻影小巴風特", size: "大", hp: 198000, atk: 2780, exp: 112000, jexp: 84000, zeny: 57000, drop: "神之金屬", card: "幻影小巴風特卡片", eq: ["暴徒領巾", "時光幸運靴"] },
      { name: "混沌巴風特(MVP)", size: "大", hp: 350000, atk: 3100, exp: 168000, jexp: 126000, zeny: 86000, drop: "神之金屬", card: "混沌巴風特卡片", eq: ["紫電雙手劍", "魔王戰甲", "赤焰小惡魔魔戒"] }
      ] },

      lhz_dun_n: { name: "生體研究所 戰死者之墓 (Lv.195~215)", mobs: [
      { name: "戰死者的闇●神官", size: "中", hp: 175000, atk: 2680, exp: 98000, jexp: 73500, zeny: 50000, drop: "神之金屬", card: "戰死者神官卡片", eq: ["大主教聖杖", "熾天使花冠"] },
      { name: "戰死者的闇●超魔導師", size: "中", hp: 180000, atk: 2740, exp: 101000, jexp: 75750, zeny: 51500, drop: "鋁", card: "戰死者超魔導卡片", eq: ["大巫師之杖", "盧恩頭冠"] },
      { name: "戰死者的闇●神射手", size: "中", hp: 185000, atk: 2800, exp: 104000, jexp: 78000, zeny: 53000, drop: "鋁", card: "戰死者神射手卡片", eq: ["熾天使之弓", "時光靈巧靴"] },
      { name: "戰死者的闇●十字刺客", size: "中", hp: 192000, atk: 2880, exp: 108000, jexp: 81000, zeny: 55000, drop: "神之金屬", card: "戰死者十字刺客卡片", eq: ["恰克蘭拳刃", "暴徒領巾"] },
      { name: "戰死者的闇●騎士領主", size: "中", hp: 200000, atk: 2960, exp: 112500, jexp: 84370, zeny: 57200, drop: "神之金屬", card: "戰死者騎士領主卡片", eq: ["紫電雙手劍", "魔王戰甲"] },
      { name: "無名劍士 賽依連(MVP)", size: "大", hp: 440000, atk: 3550, exp: 215000, jexp: 161250, zeny: 108000, drop: "神之金屬", card: "無名劍士賽依連卡片", eq: ["紫電雙手劍", "白銀神盾", "時光幸運靴"] }
      ] },

      odin_past: { name: "古代奧丁神殿 (Lv.210~228)", mobs: [
      { name: "古代監視者", size: "大", hp: 225000, atk: 3180, exp: 128000, jexp: 96000, zeny: 65000, drop: "神之金屬", card: "古代監視者卡片", eq: ["白銀神盾"] },
      { name: "古代慰勞者", size: "中", hp: 232000, atk: 3250, exp: 132000, jexp: 99000, zeny: 67000, drop: "鋁", card: "古代慰勞者卡片", eq: ["熾天使花冠"] },
      { name: "古代執行者", size: "大", hp: 240000, atk: 3340, exp: 137000, jexp: 102750, zeny: 69500, drop: "神之金屬", card: "古代執行者卡片", eq: ["紫電雙手劍"] },
      { name: "古代天怒天使", size: "大", hp: 250000, atk: 3420, exp: 143000, jexp: 107250, zeny: 72500, drop: "神之金屬", card: "古代天怒天使卡片", eq: ["魔王戰甲"] },
      { name: "狂暴古代天怒天使", size: "大", hp: 320000, atk: 3820, exp: 185000, jexp: 138750, zeny: 92000, drop: "神之金屬", card: "古代天怒天使卡片", eq: ["古代奧丁斗篷", "古代奧丁戰靴", "魔王戰甲", "巴基力斗篷"] },
      { name: "墮落天使 蘭特克力斯(MVP)", size: "大", hp: 550000, atk: 4150, exp: 270000, jexp: 202500, zeny: 135000, drop: "神之金屬", card: "墮落蘭特克力斯卡片", eq: ["古代奧丁斗篷", "古代奧丁戰靴", "熾天使花冠", "魔王戰甲", "赤焰小惡魔魔戒"] }

      ] },

      gl_cas01_: { name: "深淵古城 騎士團 (Lv.225~240)", mobs: [
      { name: "汚染的幽靈弓箭手", size: "中", hp: 275000, atk: 3650, exp: 158000, jexp: 118500, zeny: 79500, drop: "鋁", card: "汚染幽靈弓箭手卡片", eq: ["熾天使之弓"] },
      { name: "深淵幽靈劍士", size: "中", hp: 285000, atk: 3750, exp: 164000, jexp: 123000, zeny: 82500, drop: "神之金屬", card: "深淵幽靈劍士卡片", eq: ["紫電雙手劍"] },
      { name: "深淵卡利斯格", size: "大", hp: 295000, atk: 3850, exp: 170000, jexp: 127500, zeny: 85500, drop: "神之金屬", card: "深淵卡利斯格卡片", eq: ["白銀神盾"] },
      { name: "汚染的深淵騎士", size: "大", hp: 310000, atk: 3980, exp: 179000, jexp: 134250, zeny: 89800, drop: "神之金屬", card: "汚染深淵騎士卡片", eq: ["剛尼爾長矛", "魔王戰甲"] },
      { name: "首領汚染深淵騎士", size: "大", hp: 395000, atk: 4400, exp: 230000, jexp: 172500, zeny: 115000, drop: "神之金屬", card: "汚染深淵騎士卡片", eq: ["魔王戰甲", "時光幸運靴"] },
      { name: "汚染的黑暗之王(MVP)", size: "大", hp: 680000, atk: 4800, exp: 335000, jexp: 251250, zeny: 168000, drop: "神之金屬", card: "汚染黑暗之王卡片", eq: ["大巫師之杖", "魔王戰甲", "赤焰小惡魔魔戒"] }
      ] },

      nif_dun02: { name: "尼芙菲姆 亡者宴會廳 (Lv.238~250)", mobs: [
      { name: "亡靈演奏家", size: "中", hp: 335000, atk: 4220, exp: 195000, jexp: 146250, zeny: 98000, drop: "鋁", card: "亡靈演奏家卡片", eq: ["電子吉他"] },
      { name: "慘叫的妖精", size: "小", hp: 345000, atk: 4320, exp: 202000, jexp: 151500, zeny: 101500, drop: "鋁", card: "慘叫的妖精卡片", eq: ["薔薇軟鞭"] },
      { name: "血腥暗殺者", size: "中", hp: 360000, atk: 4450, exp: 212000, jexp: 159000, zeny: 106000, drop: "神之金屬", card: "血腥暗殺者卡片", eq: ["恰克蘭拳刃", "暴徒領巾"] },
      { name: "死神之影", size: "大", hp: 380000, atk: 4620, exp: 225000, jexp: 168750, zeny: 112500, drop: "神之金屬", card: "死神之影卡片", eq: ["魔王戰甲", "巴基力斗篷"] },
      { name: "狂暴死神之影", size: "大", hp: 485000, atk: 5100, exp: 288000, jexp: 216000, zeny: 144000, drop: "神之金屬", card: "死神之影卡片", eq: ["魔王戰甲", "赤焰小惡魔魔戒"] },
      { name: "亡者之主 迪斯(MVP)", size: "大", hp: 880000, atk: 5600, exp: 440000, jexp: 330000, zeny: 220000, drop: "神之金屬", card: "亡者之主迪斯卡片", eq: ["紫電雙手劍", "大巫師之杖", "盧恩頭冠", "赤焰小惡魔魔戒"] }
      ] },     
      
      beach_dun: { name: "克魔島 西邊海洞 (Lv.45~62)", mobs: [
      { name: "水母", size: "小", hp: 1120, atk: 74, exp: 390, jexp: 292, zeny: 300, drop: "觸角", card: "水母卡片", eq: [] },
      { name: "刺尾蜻蜓", size: "小", hp: 1200, atk: 78, exp: 420, jexp: 315, zeny: 322, drop: "蜻蜓翅膀", card: "刺尾蜻蜓卡片", eq: ["代批之斗篷", "敏銳別針"] },
      { name: "梅納海葵", size: "中", hp: 1280, atk: 82, exp: 448, jexp: 336, zeny: 345, drop: "海葵觸手", card: "梅納海葵卡片", eq: ["三叉戟"] },
      { name: "鱷魚人", size: "中", hp: 1380, atk: 86, exp: 484, jexp: 363, zeny: 370, drop: "鱷魚皮", card: "鱷魚人卡片", eq: ["獵人之弓", "緊身便衣"] },
      { name: "三頭龍", size: "大", hp: 1480, atk: 90, exp: 520, jexp: 390, zeny: 395, drop: "鋁", card: "三頭龍卡片", eq: ["薔薇鋼盾"] },
      { name: "狂暴三頭龍", size: "大", hp: 3100, atk: 148, exp: 1120, jexp: 840, zeny: 780, drop: "神之金屬", card: "三頭龍卡片", eq: ["薔薇鋼盾", "三叉戟"] },
      { name: "海神(Mini)", size: "大", hp: 4200, atk: 185, exp: 1550, jexp: 1160, zeny: 1050, drop: "神之金屬", card: "海神卡片", eq: ["長角之矛"] }
      ] },

      beach_dun2: { name: "克魔島 北邊洞穴 (Lv.58~75)", mobs: [
      { name: "豹貓", size: "小", hp: 1850, atk: 106, exp: 650, jexp: 488, zeny: 470, drop: "豹紋外皮", card: "豹貓卡片", eq: ["變形長靴"] },
      { name: "巡禮者", size: "中", hp: 2050, atk: 115, exp: 720, jexp: 540, zeny: 515, drop: "鋁", card: "巡禮者卡片", eq: ["精靈弓"] },
      { name: "邪骸浪人", size: "中", hp: 2250, atk: 122, exp: 790, jexp: 592, zeny: 565, drop: "死人遺骨", card: "邪骸浪人卡片", eq: ["刺殺拳刃"] },
      { name: "鐘乳石巨石怪", size: "大", hp: 2480, atk: 132, exp: 875, jexp: 655, zeny: 620, drop: "神之金屬", card: "鐘乳石巨石怪卡片", eq: ["白銀神盾"] },
      { name: "狂暴鐘乳石巨石怪", size: "大", hp: 4850, atk: 208, exp: 1780, jexp: 1335, zeny: 1180, drop: "神之金屬", card: "鐘乳石巨石怪卡片", eq: ["白銀神盾", "巴基力鎧甲"] }
      ] },

      gon_dun01: { name: "崑崙 仙境秘穴 (Lv.65~85)", mobs: [
      { name: "香煙鬼", size: "中", hp: 2450, atk: 130, exp: 860, jexp: 645, zeny: 615, drop: "鋁", card: "鬼火卡片", eq: [] },
      { name: "小花豹", size: "小", hp: 2520, atk: 133, exp: 885, jexp: 664, zeny: 630, drop: "動物外皮", card: "小花豹卡片", eq: ["鎖子甲"] },
      { name: "奈吉鳥", size: "小", hp: 2580, atk: 136, exp: 910, jexp: 682, zeny: 645, drop: "鳥嘴", card: "奈吉鳥卡片", eq: ["代批之斗篷"] },
      { name: "兔斯拉", size: "中", hp: 2640, atk: 138, exp: 930, jexp: 698, zeny: 658, drop: "四葉幸運草", card: "兔斯拉卡片", eq: ["變形長靴"] },
      { name: "妖仙女", size: "中", hp: 2700, atk: 140, exp: 950, jexp: 712, zeny: 670, drop: "長髮", card: "妖仙女卡片", eq: ["大巫師之杖"] },
      { name: "猴桃木", size: "大", hp: 2820, atk: 146, exp: 995, jexp: 746, zeny: 698, drop: "木塊", card: "猴桃木卡片", eq: ["薔薇鋼盾"] },
      { name: "拉鍊熊", size: "大", hp: 2950, atk: 152, exp: 1040, jexp: 780, zeny: 725, drop: "熊掌", card: "拉鍊熊卡片", eq: ["狂暴颶風斧"] },
      { name: "舞獅", size: "大", hp: 3250, atk: 164, exp: 1150, jexp: 862, zeny: 790, drop: "神之金屬", card: "舞獅卡片", eq: ["魔王的外袍"] },
      { name: "狂暴拉鍊熊", size: "大", hp: 5800, atk: 238, exp: 2150, jexp: 1612, zeny: 1380, drop: "神之金屬", card: "拉鍊熊卡片", eq: ["狂暴颶風斧"] },
      { name: "黑蛇王(MVP)", size: "大", hp: 19500, atk: 380, exp: 7800, jexp: 5850, zeny: 5400, drop: "神之金屬", card: "黑蛇王卡片", eq: ["大駒短劍", "魔王的外袍", "魔王的戒指"] }
      ] },

      ama_dun01: { name: "天津町 榻榻米迷宮 (Lv.72~90)", mobs: [
      { name: "紙妖", size: "中", hp: 3100, atk: 158, exp: 1100, jexp: 825, zeny: 750, drop: "舊書頁", card: "紙妖卡片", eq: ["賢者日記"] },
      { name: "忍蜥", size: "中", hp: 3350, atk: 168, exp: 1190, jexp: 892, zeny: 810, drop: "忍者服碎片", card: "忍蜥卡片", eq: ["刺殺拳刃", "忍服血櫻"] },
      { name: "火忍西怒畢", size: "中", hp: 3450, atk: 172, exp: 1225, jexp: 918, zeny: 832, drop: "忍者卷軸", card: "火忍西怒畢卡片", eq: ["忍者卷軸", "恰克蘭拳刃", "火忍西怒畢的腰帶"] },
      { name: "邪骸浪人", size: "中", hp: 3550, atk: 176, exp: 1260, jexp: 945, zeny: 855, drop: "鋁", card: "邪骸浪人卡片", eq: ["紅蓮劍"] },
      { name: "武士火槍兵", size: "中", hp: 3850, atk: 188, exp: 1380, jexp: 1035, zeny: 925, drop: "神之金屬", card: "武士火槍兵卡片", eq: ["紫電雙手劍"] },
      { name: "首領武士火槍兵", size: "中", hp: 7400, atk: 280, exp: 2800, jexp: 2100, zeny: 1780, drop: "神之金屬", card: "武士火槍兵卡片", eq: ["紫電雙手劍"] },
      { name: "怨靈武士(MVP)", size: "大", hp: 23500, atk: 440, exp: 9400, jexp: 7050, zeny: 6400, drop: "神之金屬", card: "怨靈武士卡片", eq: ["紫電雙手劍", "盧恩頭冠", "魔王的戒指"] }
      ] },

      nif_fild01: { name: "尼芙菲姆 死靈原野 (Lv.88~108)", mobs: [
      { name: "小惡魔", size: "小", hp: 5200, atk: 235, exp: 1920, jexp: 1440, zeny: 1250, drop: "小惡魔角", card: "小惡魔卡片", eq: ["赤焰小惡魔魔戒"] },
      { name: "狂暴邪骸士兵", size: "中", hp: 5600, atk: 248, exp: 2080, jexp: 1560, zeny: 1340, drop: "死人遺骨", card: "狂暴邪骸士兵卡片", eq: ["紅蓮劍"] },
      { name: "小丑", size: "中", hp: 5950, atk: 262, exp: 2220, jexp: 1665, zeny: 1420, drop: "撲克牌", card: "小丑卡片", eq: ["電子吉他"] },
      { name: "假面鬼", size: "中", hp: 6300, atk: 278, exp: 2380, jexp: 1785, zeny: 1510, drop: "鋁", card: "假面鬼卡片", eq: ["暴徒領巾"] },
      { name: "無頭騎士", size: "大", hp: 6850, atk: 298, exp: 2620, jexp: 1965, zeny: 1660, drop: "神之金屬", card: "無頭騎士卡片", eq: ["狂擊之劍", "巴基力鎧甲"] },
      { name: "死靈騎士(MVP)", size: "大", hp: 29500, atk: 540, exp: 12200, jexp: 9150, zeny: 7900, drop: "神之金屬", card: "死靈騎士卡片", eq: ["狂擊之劍", "巴基力鎧甲", "巴基力斗篷"] }
      ] },

      lou_dun01: { name: "龍之城 王陵秘穴 (Lv.68~86)", mobs: [
      { name: "吸血蝙蝠", size: "小", hp: 2550, atk: 134, exp: 895, jexp: 670, zeny: 635, drop: "蝙蝠牙", card: "吸血蝙蝠卡片", eq: [] },
      { name: "土精", size: "中", hp: 2800, atk: 145, exp: 985, jexp: 738, zeny: 690, drop: "泥塊", card: "土精卡片", eq: ["賢者日記"] },
      { name: "舞獅", size: "大", hp: 3100, atk: 158, exp: 1100, jexp: 825, zeny: 755, drop: "鋁", card: "舞獅卡片", eq: ["魔王的外袍"] },
      { name: "虎人", size: "大", hp: 3450, atk: 172, exp: 1230, jexp: 922, zeny: 830, drop: "神之金屬", card: "虎人卡片", eq: ["連擊拳套"] },
      { name: "狂暴虎人", size: "大", hp: 6600, atk: 258, exp: 2480, jexp: 1860, zeny: 1580, drop: "神之金屬", card: "虎人卡片", eq: ["連擊拳套", "魔王的外袍"] },
      { name: "白素貞(MVP)", size: "大", hp: 21000, atk: 400, exp: 8400, jexp: 6300, zeny: 5800, drop: "神之金屬", card: "白素貞卡片", eq: ["大主教聖杖", "天使羽翼耳飾", "魔王的外袍"] }
      ] },

      yuno_fild03: { name: "朱諾 艾爾梅斯高原 (Lv.76~94)", mobs: [
      { name: "狂暴大腳熊", size: "大", hp: 3650, atk: 180, exp: 1310, jexp: 982, zeny: 880, drop: "熊掌", card: "大腳熊卡片", eq: ["變形長靴"] },
      { name: "邪惡向日葵", size: "中", hp: 3900, atk: 190, exp: 1400, jexp: 1050, zeny: 935, drop: "植物梗", card: "邪惡向日葵卡片", eq: ["元素魔杖"] },
      { name: "羊羹", size: "中", hp: 4150, atk: 200, exp: 1490, jexp: 1118, zeny: 990, drop: "鋁", card: "羊羹卡片", eq: ["精靈弓"] },
      { name: "鳥人哈比", size: "中", hp: 4450, atk: 212, exp: 1610, jexp: 1208, zeny: 1060, drop: "神之金屬", card: "鳥人哈比卡片", eq: ["熾天使之弓"] },
      { name: "狂暴鳥人哈比", size: "中", hp: 8400, atk: 310, exp: 3200, jexp: 2400, zeny: 1980, drop: "神之金屬", card: "鳥人哈比卡片", eq: ["熾天使之弓", "巴基力斗篷"] },
      { name: "獅鷲獸(Mini)", size: "大", hp: 14500, atk: 360, exp: 5800, jexp: 4350, zeny: 3750, drop: "神之金屬", card: "獅鷲獸卡片", eq: ["巴基力斗篷", "太陽神頭盔"] }
      ] },

      ein_dun02: { name: "艾音布羅克 礦山洞穴 2F (Lv.92~112)", mobs: [
      { name: "廢氣魔", size: "中", hp: 7200, atk: 310, exp: 2820, jexp: 2115, zeny: 1790, drop: "煤炭", card: "廢氣魔卡片", eq: [] },
      { name: "黃諾博斯", size: "中", hp: 7600, atk: 325, exp: 2980, jexp: 2235, zeny: 1880, drop: "鋁", card: "諾博斯卡片", eq: ["緋紅戰斧"] },
      { name: "紅諾博斯", size: "中", hp: 8000, atk: 340, exp: 3150, jexp: 2360, zeny: 1980, drop: "神之金屬", card: "諾博斯卡片", eq: ["狂暴颶風斧"] },
      { name: "溫古力安特", size: "大", hp: 8600, atk: 362, exp: 3420, jexp: 2565, zeny: 2140, drop: "神之金屬", card: "溫古力安特卡片", eq: ["白銀神盾"] },
      { name: "狂暴溫古力安特", size: "大", hp: 16200, atk: 495, exp: 6800, jexp: 5100, zeny: 3980, drop: "神之金屬", card: "溫古力安特卡片", eq: ["白銀神盾", "時光幸運靴"] },
      { name: "RSX-0806(MVP)", size: "大", hp: 38000, atk: 640, exp: 16200, jexp: 12150, zeny: 9800, drop: "神之金屬", card: "RSX-0806卡片", eq: ["狂暴颶風斧", "白銀神盾", "時光幸運靴"] }
      ] },

      jupe_core: { name: "優配擂斯 廢墟中心部 (Lv.115~138)", mobs: [
      { name: "迪靡克(地)", size: "中", hp: 16500, atk: 560, exp: 7300, jexp: 5475, zeny: 4450, drop: "鋁", card: "迪靡克卡片", eq: ["白銀神盾"] },
      { name: "迪靡克(水)", size: "中", hp: 17000, atk: 575, exp: 7550, jexp: 5660, zeny: 4600, drop: "鋁", card: "迪靡克卡片", eq: ["時光靈巧靴"] },
      { name: "迪靡克(風)", size: "中", hp: 17500, atk: 590, exp: 7800, jexp: 5850, zeny: 4750, drop: "神之金屬", card: "迪靡克卡片", eq: ["盧恩頭冠"] },
      { name: "迪靡克(火)", size: "中", hp: 18200, atk: 610, exp: 8150, jexp: 6110, zeny: 4950, drop: "神之金屬", card: "迪靡克卡片", eq: ["熾天使花冠"] },
      { name: "狂暴迪靡克", size: "中", hp: 33000, atk: 770, exp: 15200, jexp: 11400, zeny: 8600, drop: "神之金屬", card: "迪靡克卡片", eq: ["盧恩頭冠", "專家戒指"] },
      { name: "貝思波(MVP)", size: "大", hp: 72000, atk: 1020, exp: 32000, jexp: 24000, zeny: 18500, drop: "神之金屬", card: "貝思波卡片", eq: ["熾天使花冠", "盧恩頭冠", "專家戒指", "赤焰小惡魔魔戒"] }
      ] },

      ice_dun03: { name: "拉赫 冰洞穴 3F (Lv.75~95)", mobs: [
      { name: "小雪獸", size: "小", hp: 3500, atk: 175, exp: 1250, jexp: 938, zeny: 845, drop: "冰塊", card: "小雪獸卡片", eq: [] },
      { name: "雪怪", size: "大", hp: 4100, atk: 198, exp: 1480, jexp: 1110, zeny: 980, drop: "鋁", card: "雪怪卡片", eq: ["大巫師之杖"] },
      { name: "冰泰坦", size: "大", hp: 4650, atk: 218, exp: 1680, jexp: 1260, zeny: 1100, drop: "神之金屬", card: "冰泰坦卡片", eq: ["白銀神盾"] },
      { name: "狂暴冰泰坦", size: "大", hp: 8900, atk: 325, exp: 3450, jexp: 2588, zeny: 2120, drop: "神之金屬", card: "冰泰坦卡片", eq: ["白銀神盾", "巴基力斗篷"] },
      { name: "冰暴騎士(MVP)", size: "大", hp: 22500, atk: 420, exp: 9000, jexp: 6750, zeny: 6100, drop: "神之金屬", card: "冰暴騎士卡片", eq: ["大巫師之杖", "巴基力斗篷", "太陽神頭盔"] }
      ] },

      ra_san05: { name: "阿盧納貝茲 神殿聖域 5F (Lv.95~118)", mobs: [
      { name: "凡貝爾克", size: "中", hp: 8400, atk: 355, exp: 3420, jexp: 2565, zeny: 2150, drop: "鋁", card: "凡貝爾克卡片", eq: ["盧恩頭冠"] },
      { name: "伊希拉", size: "中", hp: 8600, atk: 365, exp: 3520, jexp: 2640, zeny: 2210, drop: "鋁", card: "伊希拉卡片", eq: ["熾天使花冠"] },
      { name: "霍德雷姆林", size: "中", hp: 9200, atk: 385, exp: 3800, jexp: 2850, zeny: 2380, drop: "神之金屬", card: "霍德雷姆林卡片", eq: ["大主教聖杖"] },
      { name: "狂暴霍德雷姆林", size: "中", hp: 17500, atk: 525, exp: 7450, jexp: 5588, zeny: 4350, drop: "神之金屬", card: "霍德雷姆林卡片", eq: ["大主教聖杖", "白銀神盾"] },
      { name: "齊爾-D-01(MVP)", size: "中", hp: 46000, atk: 720, exp: 19800, jexp: 14850, zeny: 11800, drop: "神之金屬", card: "齊爾-D-01卡片", eq: ["熾天使花冠", "專家戒指", "魔王戰甲"] }
      ] },

      abyss_03: { name: "毀葛 深淵湖水洞穴 3F (Lv.108~130)", mobs: [
      { name: "綠色龍蛋", size: "小", hp: 12200, atk: 460, exp: 5250, jexp: 3938, zeny: 3250, drop: "鋁", card: "七彩地龍卡片", eq: [] },
      { name: "黃色貝勒斯", size: "大", hp: 13500, atk: 500, exp: 5880, jexp: 4410, zeny: 3620, drop: "神之金屬", card: "貝勒斯卡片", eq: ["剛尼爾長矛"] },
      { name: "紅色貝勒斯", size: "大", hp: 14200, atk: 520, exp: 6220, jexp: 4665, zeny: 3820, drop: "神之金屬", card: "貝勒斯卡片", eq: ["龍息長矛"] },
      { name: "黃金貝勒斯", size: "大", hp: 15500, atk: 555, exp: 6850, jexp: 5138, zeny: 4180, drop: "神之金屬", card: "黃金貝勒斯卡片", eq: ["龍息長矛", "魔王戰甲"] },
      { name: "首領黃金貝勒斯", size: "大", hp: 28500, atk: 710, exp: 12900, jexp: 9675, zeny: 7200, drop: "神之金屬", card: "黃金貝勒斯卡片", eq: ["龍息長矛", "天龍巨劍"] }
      ] },

      abbey03: { name: "無名島 修道院 3F 最深處 (Lv.165~188)", mobs: [
      { name: "地獄貴賓犬", size: "中", hp: 98000, atk: 1880, exp: 52500, jexp: 39375, zeny: 28000, drop: "神之金屬", card: "地獄貴賓犬卡片", eq: ["深淵幻影短劍"] },
      { name: "闇黑屠夫", size: "中", hp: 104000, atk: 1940, exp: 56000, jexp: 42000, zeny: 29800, drop: "神之金屬", card: "殭屍屠夫卡片", eq: ["神匠動力戰斧"] },
      { name: "狂暴死靈法師", size: "中", hp: 112000, atk: 2020, exp: 60500, jexp: 45375, zeny: 32000, drop: "神之金屬", card: "死靈法師卡片", eq: ["星辰賢者魔杖"] },
      { name: "別西卜(MVP)", size: "大", hp: 265000, atk: 2580, exp: 128000, jexp: 96000, zeny: 67000, drop: "神之金屬", card: "別西卜卡片", eq: ["亡者之主冥戒", "墮落天使羽翼耳飾", "深淵幻影短劍"] }
      ] },

       hero_in4: { name: "次元裂縫 魔神殿 (Lv.235~250)", mobs: [
      { name: "再生半龍人", size: "大", hp: 325000, atk: 4150, exp: 190000, jexp: 142500, zeny: 95000, drop: "神之金屬", card: "魔神使徒卡片", eq: ["天龍巨劍"] },
      { name: "再生阿哈特", size: "大", hp: 345000, atk: 4320, exp: 202000, jexp: 151500, zeny: 101500, drop: "神之金屬", card: "魔神使徒卡片", eq: ["深淵支配者戰甲"] },
      { name: "再生希奈梅", size: "中", hp: 360000, atk: 4450, exp: 212000, jexp: 159000, zeny: 106000, drop: "神之金屬", card: "魔神使徒卡片", eq: ["星辰賢者魔杖"] },
      { name: "狂暴魔神使徒", size: "大", hp: 465000, atk: 4980, exp: 275000, jexp: 206250, zeny: 138000, drop: "神之金屬", card: "魔神使徒卡片", eq: ["深淵支配者戰甲", "混沌巴風特角冠"] },
      { name: "絕望之神 夢羅克(MVP)", size: "大", hp: 960000, atk: 5950, exp: 485000, jexp: 363750, zeny: 245000, drop: "神之金屬", card: "絕望之神夢羅克卡片", eq: ["天龍巨劍", "星辰賢者魔杖", "混沌巴風特角冠", "亡者之主冥戒"] }
      ] },

      mosk_dun03: { name: "莫斯科比亞 幽暗森林深處 (Lv.82~102)", mobs: [
      { name: "妖君", size: "中", hp: 4550, atk: 215, exp: 1650, jexp: 1238, zeny: 1080, drop: "道符", card: "妖道卡片", eq: ["元素魔杖"] },
      { name: "芭芭雅卡", size: "中", hp: 4900, atk: 228, exp: 1790, jexp: 1342, zeny: 1165, drop: "鋁", card: "芭芭雅卡卡片", eq: ["大巫師之杖"] },
      { name: "烏賊魔", size: "大", hp: 5350, atk: 245, exp: 1980, jexp: 1485, zeny: 1280, drop: "神之金屬", card: "烏賊魔卡片", eq: ["巴基力鎧甲"] },
      { name: "狂暴烏賊魔", size: "大", hp: 10200, atk: 365, exp: 3980, jexp: 2985, zeny: 2420, drop: "神之金屬", card: "烏賊魔卡片", eq: ["巴基力鎧甲", "魔王的戒指"] },
      { name: "波伊塔塔(MVP)", size: "大", hp: 27500, atk: 510, exp: 11200, jexp: 8400, zeny: 7350, drop: "神之金屬", card: "波伊塔塔卡片", eq: ["大巫師之杖", "巴基力鎧甲", "魔王的戒指"] }
      ] },

      bra_dun02: { name: "巴西利亞 瀑布洞穴 2F (Lv.96~118)", mobs: [
      { name: "食人魚", size: "小", hp: 8500, atk: 360, exp: 3480, jexp: 2610, zeny: 2180, drop: "鋁", card: "食人魚卡片", eq: [] },
      { name: "無頭騾", size: "中", hp: 9100, atk: 382, exp: 3750, jexp: 2812, zeny: 2350, drop: "鋁", card: "無頭騾卡片", eq: ["變形長靴"] },
      { name: "庫拉卡", size: "大", hp: 9800, atk: 405, exp: 4080, jexp: 3060, zeny: 2540, drop: "神之金屬", card: "庫拉卡卡片", eq: ["熾天使之弓"] },
      { name: "狂暴無頭騾", size: "中", hp: 18500, atk: 545, exp: 7900, jexp: 5925, zeny: 4600, drop: "神之金屬", card: "無頭騾卡片", eq: ["變形長靴", "專家戒指"] },
      { name: "博依塔塔(MVP)", size: "大", hp: 44000, atk: 700, exp: 18800, jexp: 14100, zeny: 11400, drop: "神之金屬", card: "博依塔塔卡片", eq: ["熾天使之弓", "變形長靴", "專家戒指"] }
      ] },

      "1@mist": { name: "霧林迷宮 幻境 (Lv.128~148)", mobs: [
      { name: "小花園蟲", size: "小", hp: 28500, atk: 810, exp: 13200, jexp: 9900, zeny: 7800, drop: "鋁", card: "小花園蟲卡片", eq: ["暴徒領巾"] },
      { name: "安格拉螳螂", size: "中", hp: 31000, atk: 860, exp: 14500, jexp: 10875, zeny: 8500, drop: "神之金屬", card: "安格拉螳螂卡片", eq: ["恰克蘭拳刃"] },
      { name: "帕邁", size: "中", hp: 33500, atk: 905, exp: 15800, jexp: 11850, zeny: 9200, drop: "神之金屬", card: "安格拉螳螂卡片", eq: ["盧恩頭冠"] },
      { name: "狂暴安格拉螳螂", size: "中", hp: 56000, atk: 1180, exp: 27500, jexp: 20625, zeny: 15200, drop: "神之金屬", card: "安格拉螳螂卡片", eq: ["恰克蘭拳刃", "暴徒領巾"] },
      { name: "失落之龍(MVP)", size: "大", hp: 88000, atk: 1320, exp: 39500, jexp: 29625, zeny: 22500, drop: "神之金屬", card: "失落之龍卡片", eq: ["盧恩頭冠", "暴徒領巾", "魔王戰甲"] }
      ] },

      dic_dun02: { name: "艾爾迪卡斯特 斯卡勒伯蟲洞 2F (Lv.145~168)", mobs: [
      { name: "獨角甲蟲", size: "大", hp: 58000, atk: 1290, exp: 28500, jexp: 21375, zeny: 16000, drop: "鋁", card: "獨角甲蟲卡片", eq: ["帝國聖盾"] },
      { name: "雙角甲蟲", size: "大", hp: 62000, atk: 1350, exp: 30800, jexp: 23100, zeny: 17200, drop: "神之金屬", card: "獨角甲蟲卡片", eq: ["神匠動力戰斧"] },
      { name: "鹿角甲蟲", size: "大", hp: 66500, atk: 1420, exp: 33500, jexp: 25125, zeny: 18600, drop: "神之金屬", card: "鹿角甲蟲卡片", eq: ["時光幸運靴"] },
      { name: "狂暴鹿角甲蟲", size: "大", hp: 98000, atk: 1750, exp: 51500, jexp: 38625, zeny: 27800, drop: "神之金屬", card: "鹿角甲蟲卡片", eq: ["神匠動力戰斧", "帝國聖盾"] },
      { name: "女王甲蟲 斯卡勒伯(MVP)", size: "大", hp: 178000, atk: 1980, exp: 84000, jexp: 63000, zeny: 45000, drop: "神之金屬", card: "女王甲蟲卡片", eq: ["神匠動力戰斧", "帝國聖盾", "時光幸運靴"] }
      ] },

       "1@ctower": { name: "次元裂縫 星座之塔頂層 (Lv.242~250)", mobs: [
      { name: "星辰監視者", size: "大", hp: 365000, atk: 4520, exp: 216000, jexp: 162000, zeny: 108000, drop: "神之金屬", card: "星界魔導士卡片", eq: ["星辰賢者魔杖"] },
      { name: "星界魔導士", size: "中", hp: 385000, atk: 4680, exp: 228000, jexp: 171000, zeny: 114000, drop: "鋁", card: "星界魔導士卡片", eq: ["元素支配者法典"] },
      { name: "星界劍士", size: "中", hp: 405000, atk: 4850, exp: 242000, jexp: 181500, zeny: 121000, drop: "神之金屬", card: "星界劍士卡片", eq: ["天龍巨劍"] },
      { name: "狂暴星界執行者", size: "大", hp: 520000, atk: 5450, exp: 312000, jexp: 234000, zeny: 156000, drop: "神之金屬", card: "星界劍士卡片", eq: ["深淵支配者戰甲", "戰死者榮耀頭盔"] },
      { name: "星界之王 納格法爾(MVP)", size: "大", hp: 1100000, atk: 6500, exp: 560000, jexp: 420000, zeny: 280000, drop: "神之金屬", card: "星界之王納格法爾卡片", eq: ["天龍巨劍", "星辰賢者魔杖", "深淵支配者戰甲", "亡者之主冥戒"] }
      ] },

      ein_fild08: { name: "艾音布羅克 原野 (Lv.40~55)", mobs: [
      { name: "金屬波利", size: "中", hp: 920, atk: 64, exp: 318, jexp: 240, zeny: 248, drop: "鐵礦石", card: "金屬波利卡片", eq: [] },
      { name: "狸貓", size: "小", hp: 980, atk: 68, exp: 340, jexp: 255, zeny: 262, drop: "狸貓葉", card: "狸貓卡片", eq: ["斗篷"] },
      { name: "魔羌", size: "中", hp: 1050, atk: 72, exp: 365, jexp: 275, zeny: 280, drop: "鋁原石", card: "魔羌卡片", eq: ["戰士長靴"] },
      { name: "波利之王", size: "小", hp: 1180, atk: 78, exp: 415, jexp: 312, zeny: 318, drop: "神之金屬原石", card: "波利之王卡片", eq: ["蘋果頭飾"] }
      ] },

      lhz_fild01: { name: "里希塔樂鎮 雷根修蘆原野 (Lv.55~70)", mobs: [
      { name: "金屬波利", size: "中", hp: 1620, atk: 95, exp: 565, jexp: 425, zeny: 415, drop: "鋁", card: "金屬波利卡片", eq: [] },
      { name: "微風", size: "小", hp: 1750, atk: 102, exp: 610, jexp: 458, zeny: 445, drop: "風靈原石", card: "微風卡片", eq: ["精靈弓"] },
      { name: "畢帝特地龍", size: "大", hp: 1880, atk: 108, exp: 660, jexp: 495, zeny: 478, drop: "神之金屬", card: "畢帝特地龍卡片", eq: ["長角之矛"] },
      { name: "狂暴微風", size: "小", hp: 3500, atk: 160, exp: 1290, jexp: 968, zeny: 875, drop: "神之金屬", card: "微風卡片", eq: ["精靈弓", "代批之斗篷"] }
      ] },

      tur_dun02: { name: "烏龜島 秘穴中心 (Lv.62~78)", mobs: [
      { name: "岩石龜", size: "大", hp: 2200, atk: 120, exp: 770, jexp: 578, zeny: 555, drop: "鋁", card: "岩石龜卡片", eq: ["白銀神盾"] },
      { name: "果樹龜", size: "大", hp: 2250, atk: 122, exp: 790, jexp: 592, zeny: 568, drop: "鋁", card: "果樹龜卡片", eq: ["代批之斗篷"] },
      { name: "風靈龜", size: "大", hp: 2300, atk: 125, exp: 810, jexp: 608, zeny: 580, drop: "鋁", card: "風靈龜卡片", eq: ["變形長靴"] },
      { name: "水靈龜", size: "大", hp: 2380, atk: 128, exp: 835, jexp: 625, zeny: 598, drop: "神之金屬", card: "水靈龜卡片", eq: [] },
      { name: "火焰龜", size: "大", hp: 2480, atk: 132, exp: 875, jexp: 655, zeny: 620, drop: "神之金屬", card: "火焰龜卡片", eq: ["狂擊之劍"] },
      { name: "烏龜將軍(MVP)", size: "大", hp: 15500, atk: 330, exp: 6200, jexp: 4650, zeny: 4300, drop: "神之金屬", card: "烏龜將軍卡片", eq: ["紫電雙手劍", "狂擊之劍", "魔王的戒指"] }
      ] },

      pay_d03_i: { name: "幻影斐揚 扭曲月夜 (Lv.158~175)", mobs: [
      { name: "憤怒的妖道", size: "中", hp: 82000, atk: 1660, exp: 43000, jexp: 32250, zeny: 23200, drop: "鋁", card: "憤怒妖道卡片", eq: ["元素支配者法典"] },
      { name: "憤怒的鬼女", size: "中", hp: 85000, atk: 1700, exp: 44800, jexp: 33600, zeny: 24100, drop: "神之金屬", card: "憤怒鬼女卡片", eq: ["墮落天使斗篷"] },
      { name: "憤怒的九尾狐", size: "大", hp: 89000, atk: 1750, exp: 47000, jexp: 35250, zeny: 25200, drop: "神之金屬", card: "憤怒九尾狐卡片", eq: ["幻影極限戰靴"] },
      { name: "憤怒的月夜貓(MVP)", size: "大", hp: 220000, atk: 2280, exp: 105000, jexp: 78750, zeny: 55000, drop: "神之金屬", card: "憤怒月夜貓卡片", eq: ["墮落天使斗篷", "幻影極限戰靴", "墮落天使羽翼耳飾"] }
      ] },

      ice_d03_i: { name: "幻影冰洞 永凍深淵 (Lv.172~190)", mobs: [
      { name: "憤怒的雪怪", size: "大", hp: 115000, atk: 2050, exp: 62500, jexp: 46875, zeny: 33000, drop: "鋁", card: "憤怒雪怪卡片", eq: ["星辰賢者魔杖"] },
      { name: "憤怒的冰泰坦", size: "大", hp: 122000, atk: 2140, exp: 66800, jexp: 50100, zeny: 35200, drop: "神之金屬", card: "憤怒冰泰坦卡片", eq: ["幻影守護神盾"] },
      { name: "首領憤怒冰泰坦", size: "大", hp: 162000, atk: 2450, exp: 90000, jexp: 67500, zeny: 47000, drop: "神之金屬", card: "憤怒冰泰坦卡片", eq: ["星辰賢者魔杖", "元素支配者法典"] },
      { name: "覺醒冰暴騎士(MVP)", size: "大", hp: 310000, atk: 2880, exp: 150000, jexp: 112500, zeny: 78000, drop: "神之金屬", card: "覺醒冰暴騎士卡片", eq: ["星辰賢者魔杖", "元素支配者法典", "次元裂縫魔戒"] }
      ] },

      "1@lab": { name: "中央實驗室 毀滅邊緣 (Lv.215~235)", mobs: [
      { name: "暴走實驗體", size: "中", hp: 245000, atk: 3380, exp: 140000, jexp: 105000, zeny: 71000, drop: "鋁", card: "戰死者超魔導卡片", eq: ["戰死者榮耀頭盔"] },
      { name: "魔神化艾勒梅斯", size: "中", hp: 255000, atk: 3480, exp: 146000, jexp: 109500, zeny: 74000, drop: "神之金屬", card: "戰死者十字刺客卡片", eq: ["影武雙刃拳刃"] },
      { name: "魔神化賽依連", size: "中", hp: 268000, atk: 3600, exp: 154000, jexp: 115500, zeny: 78000, drop: "神之金屬", card: "戰死者騎士領主卡片", eq: ["戰死者霸王戰靴"] },
      { name: "毀滅之神 夢羅克幼體(MVP)", size: "大", hp: 620000, atk: 4550, exp: 305000, jexp: 228750, zeny: 152000, drop: "神之金屬", card: "毀滅夢羅克幼體卡片", eq: ["戰死者榮耀頭盔", "戰死者霸王戰靴", "深淵支配者戰甲"] }
      ] },

      yuno_fild04: { name: "朱諾 諾可羅德山麓 (Lv.48~62)", mobs: [
      { name: "噬人花", size: "中", hp: 1320, atk: 82, exp: 460, jexp: 345, zeny: 350, drop: "食人花根", card: "噬人花卡片", eq: ["元素魔杖"] },
      { name: "妖道", size: "中", hp: 1420, atk: 86, exp: 495, jexp: 372, zeny: 375, drop: "道符", card: "妖道卡片", eq: ["長杖"] },
      { name: "魔羌", size: "中", hp: 1500, atk: 90, exp: 525, jexp: 394, zeny: 395, drop: "鋁原石", card: "魔羌卡片", eq: ["戰士長靴"] },
      { name: "首領魔羌", size: "中", hp: 3150, atk: 150, exp: 1150, jexp: 862, zeny: 795, drop: "神之金屬原石", card: "魔羌卡片", eq: ["戰士長靴", "獵人之弓"] }
      ] },

      um_fild02: { name: "汶巴拉 烏坦族雨林 (Lv.52~68)", mobs: [
      { name: "長老樹精", size: "大", hp: 1580, atk: 93, exp: 550, jexp: 412, zeny: 410, drop: "木塊", card: "長老樹精卡片", eq: ["巫杖魂咬"] },
      { name: "伍坦彈弓手", size: "中", hp: 1680, atk: 98, exp: 588, jexp: 440, zeny: 435, drop: "鋁", card: "伍坦彈弓手卡片", eq: ["精靈弓"] },
      { name: "伍坦戰士", size: "中", hp: 1780, atk: 104, exp: 625, jexp: 468, zeny: 460, drop: "神之金屬原石", card: "伍坦戰士卡片", eq: ["緋紅戰斧"] },
      { name: "森林妖精", size: "小", hp: 1850, atk: 108, exp: 650, jexp: 488, zeny: 475, drop: "鋁", card: "森林妖精卡片", eq: ["變形長靴"] }
      ] },

      lhz_fild03: { name: "里希塔樂鎮 機械人原野 (Lv.85~102)", mobs: [
      { name: "畢帝特飛龍", size: "大", hp: 4850, atk: 222, exp: 1780, jexp: 1335, zeny: 1160, drop: "鋁", card: "畢帝特飛龍卡片", eq: ["長角之矛"] },
      { name: "維納斯機械人", size: "大", hp: 5250, atk: 240, exp: 1940, jexp: 1455, zeny: 1260, drop: "神之金屬", card: "機械人卡片", eq: ["白銀神盾"] },
      { name: "阿修羅機械人", size: "大", hp: 5650, atk: 256, exp: 2100, jexp: 1575, zeny: 1350, drop: "神之金屬", card: "機械人卡片", eq: ["狂暴颶風斧"] },
      { name: "狂暴阿修羅機械人", size: "大", hp: 10800, atk: 380, exp: 4250, jexp: 3188, zeny: 2580, drop: "神之金屬", card: "機械人卡片", eq: ["狂暴颶風斧", "白銀神盾"] }
      ] },

      ein_d02_i: { name: "幻影泰迪熊 艾因貝赫礦山 (Lv.162~180)", mobs: [
      { name: "勞動型泰迪熊", size: "小", hp: 92000, atk: 1780, exp: 49000, jexp: 36750, zeny: 26200, drop: "鋁", card: "邪惡泰迪熊卡片", eq: ["幻影極限戰靴"] },
      { name: "邪惡泰迪熊", size: "小", hp: 96000, atk: 1840, exp: 51500, jexp: 38625, zeny: 27400, drop: "神之金屬", card: "邪惡泰迪熊卡片", eq: ["戰死者榮耀頭盔"] },
      { name: "精神崩潰泰迪熊", size: "中", hp: 102000, atk: 1920, exp: 55000, jexp: 41250, zeny: 29200, drop: "神之金屬", card: "邪惡泰迪熊卡片", eq: ["神匠動力戰斧"] },
      { name: "閃亮泰迪熊(MVP)", size: "大", hp: 245000, atk: 2460, exp: 118000, jexp: 88500, zeny: 61500, drop: "神之金屬", card: "閃亮泰迪熊卡片", eq: ["戰死者榮耀頭盔", "幻影極限戰靴", "達納托斯記憶徽章"] }
      ] },

      gef_d01_i: { name: "幻影吸血鬼 吉芬地下 (Lv.175~195)", mobs: [
      { name: "甜美夢魘", size: "大", hp: 120000, atk: 2120, exp: 65500, jexp: 49125, zeny: 34500, drop: "鋁", card: "甜美夢魘卡片", eq: ["星辰賢者魔杖"] },
      { name: "狂暴傀儡娃娃", size: "中", hp: 126000, atk: 2190, exp: 69500, jexp: 52125, zeny: 36400, drop: "神之金屬", card: "甜美夢魘卡片", eq: ["亡者之主冥戒"] },
      { name: "無頭騎士領主", size: "大", hp: 134000, atk: 2280, exp: 74500, jexp: 55875, zeny: 38800, drop: "神之金屬", card: "無頭騎士卡片", eq: ["天龍巨劍"] },
      { name: "德古拉伯爵(MVP)", size: "大", hp: 330000, atk: 2980, exp: 160000, jexp: 120000, zeny: 82000, drop: "神之金屬", card: "德古拉伯爵卡片", eq: ["亡者之主冥戒", "星辰賢者魔杖", "深淵暗影面罩"] }
      ] },

      jor_nest: { name: "伊斯加爾特 蛇神之溫床 (Lv.245~250)", mobs: [
      { name: "冰霜蛇妖", size: "大", hp: 390000, atk: 4750, exp: 232000, jexp: 174000, zeny: 116000, drop: "鋁", card: "深淵蛇神衛士卡片", eq: ["星辰賢者魔杖"] },
      { name: "深淵蛇神衛士", size: "大", hp: 415000, atk: 4950, exp: 248000, jexp: 186000, zeny: 124000, drop: "神之金屬", card: "深淵蛇神衛士卡片", eq: ["天龍巨劍"] },
      { name: "狂暴深淵蛇神衛士", size: "大", hp: 540000, atk: 5580, exp: 325000, jexp: 243750, zeny: 162000, drop: "神之金屬", card: "深淵蛇神衛士卡片", eq: ["深淵支配者戰甲", "混沌巴風特角冠"] },
      { name: "原初之蛇 耶夢加得(MVP)", size: "大", hp: 1250000, atk: 6850, exp: 640000, jexp: 480000, zeny: 320000, drop: "神之金屬", card: "耶夢加得卡片", eq: ["天龍巨劍", "深淵支配者戰甲", "混沌巴風特角冠", "亡者之主冥戒"] }
      ] }
      };

      try {
      if (typeof MAPS !== "undefined") {
      Object.assign(MAPS, fullMaps);
      }
      } catch (e) {}
      const GROUPS = [
      { label: "【普隆德拉周邊與下水道】", keys: ["prt_fild08", "prt_fild07", "prt_fild06", "prt_fild01", "prt_sewb1", "prt_sewb2", "prt_sewb3", "prt_sewb4"] },
      { label: "【斐揚森林與斐揚洞穴 1~5F】", keys: ["pay_fild01", "pay_dun00", "pay_dun01", "pay_dun02", "pay_dun03", "pay_dun04"] },
      { label: "【依斯魯得海底洞穴 1~5F】", keys: ["iz_dun00", "iz_dun01", "iz_dun02", "iz_dun03", "iz_dun04"] },
      { label: "【妙勒尼礦場與吉芬地下 1~3F】", keys: ["mjo_dun01", "mjo_dun02", "mjo_dun03", "gef_dun00", "gef_dun01", "gef_dun02"] },
      { label: "【夢羅克金字塔與斯芬克斯全層】", keys: ["moc_pryd01", "moc_pryd02", "moc_pryd03", "moc_pryd04", "moc_prydb1", "moc_prydb2", "in_sphinx1", "in_sphinx2", "in_sphinx3", "in_sphinx4", "in_sphinx5"] },
      { label: "【薑餅城與艾爾帕蘭鐘塔地上/地下】", keys: ["xmas_dun01", "xmas_dun02", "c_tower1", "c_tower2", "c_tower3", "c_tower4", "alde_dun01", "alde_dun02", "alde_dun03", "alde_dun04"] },
      { label: "【克雷斯特漢姆古城全區】", keys: ["gl_church", "gl_prison", "gl_prison1", "gl_knt01", "gl_knt02", "gl_chyard"] },
      { label: "【經典副地圖：原野、雨林、烏龜島、克魔島、崑崙、天津町與異國】", keys: ["ein_fild08", "yuno_fild04", "um_fild02", "lhz_fild01", "tur_dun02", "beach_dun", "beach_dun2", "gon_dun01", "ama_dun01", "lou_dun01", "yuno_fild03", "mosk_dun03", "lhz_fild03", "bra_dun02", "nif_fild01"] },
      { label: "【聖域、冰洞與古代遺跡：拉赫、艾音布羅克、深淵湖水與優配擂斯】", keys: ["ice_dun03", "ein_dun02", "ra_san05", "abyss_03", "jupe_core"] },
      { label: "【諾可羅德、托爾火山與生體研究所 1~4F】", keys: ["mag_dun01", "mag_dun02", "thor_v01", "thor_v02", "thor_v03", "lhz_dun01", "lhz_dun02", "lhz_dun03", "lhz_dun04"] },
      { label: "【四轉進階：霧林迷宮、蟲洞、奧丁、達納托斯、無名島與幻影副本】", keys: ["1@mist", "odin_tem03", "dic_dun02", "tha_t12", "abbey02", "pay_d03_i", "moc_fild22", "ein_d02_i", "abbey03", "tur_d04_i", "ice_d03_i", "gef_d01_i"] },
      { label: "【四轉終極：幻影迷宮、戰死者、古代奧丁、中央實驗室、魔神殿與蛇神溫床】", keys: ["prt_mz03_i", "lhz_dun_n", "odin_past", "1@lab", "gl_cas01_", "nif_dun02", "hero_in4", "1@ctower", "jor_nest"] }
      ];



      function syncFullMaps() {
      let targetMaps = fullMaps;
      try { if (typeof MAPS !== "undefined") targetMaps = MAPS; } catch (e) {}
      const sel = document.getElementById("c-map");
      if (!sel) return;
      if (sel.getAttribute("data-sorted") !== "1") {
      let cur = sel.value;
      try { if (typeof state !== "undefined" && state.chars) cur = state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0].map; } catch (e) {}
      const lt = String.fromCharCode(60);
      const gt = String.fromCharCode(62);
      sel.innerHTML = GROUPS.map(function (g) {
      const opts = g.keys.filter(function (k) { return targetMaps[k]; }).map(function (k) {
      return lt + "option value=\"" + k + "\"" + gt + targetMaps[k].name + lt + "/option" + gt;
      }).join("");
      return lt + "optgroup label=\"" + g.label + "\"" + gt + opts + lt + "/optgroup" + gt;
      }).join("");
      sel.setAttribute("data-sorted", "1");
      if (targetMaps[cur]) sel.value = cur;
      }
      }
      syncFullMaps();
      setInterval(syncFullMaps, 500);

  // ==================== 二、神裝、一般過渡裝與 40+ 張卡片資料庫 ====================
  const NORMAL_EQUIPS = {
    "棉襯衫": { slot: "armor", twoHand: false, def: 4, hp: 80, slots: 1 },
    "短劍": { slot: "rHand", twoHand: false, atk: 28, slots: 3 },
    "木盾": { slot: "lHand", twoHand: false, def: 6, hp: 30, slots: 1 },
    "長靴": { slot: "shoes", twoHand: false, def: 5, hp: 60, slots: 1 },
    "蘋果頭飾": { slot: "headTop", twoHand: false, def: 3, dex: 3, hit: 5, slots: 1, specialDesc: "【原版功效】DEX+3｜【本版強化】DEF+3、HIT+5、1洞全職業頭飾" },
    "長柄短劍": { slot: "rHand", twoHand: false, atk: 52, slots: 3 },
    "披肩": { slot: "garment", twoHand: false, def: 4, flee: 6, slots: 1 },
    "髮夾": { slot: "acc", twoHand: false, atk: 5, matk: 5, sp: 10, slots: 1, specialDesc: "【原版功效】MaxSP+10｜【本版強化】1洞初期飾品、雙攻+5" },
    "無邊帽": { slot: "headTop", twoHand: false, def: 6, matk: 8, slots: 1 },
    "彎刀": { slot: "rHand", twoHand: false, atk: 68, slots: 2 },
    "短弓": { slot: "rHand", twoHand: true, atk: 48, hit: 8, slots: 2 },
    "圓盾": { slot: "lHand", twoHand: false, def: 14, hp: 120, slots: 1 },
    "鎖子甲": { slot: "armor", twoHand: false, def: 55, hp: 220, slots: 1, specialDesc: "【原版功效】DEF+55｜【本版強化】MaxHP+220（劍/盜/商一轉高CP重甲）" },
    "十字弓": { slot: "rHand", twoHand: true, atk: 78, hit: 12, slots: 3 },
    "長杖": { slot: "rHand", twoHand: false, atk: 30, matk: 75, slots: 2 },
    "雙手巨劍": { slot: "rHand", twoHand: true, atk: 125, slots: 2 },
    "鐵盾": { slot: "lHand", twoHand: false, def: 20, hp: 200, slots: 1 },
    "絲質外袍": { slot: "armor", twoHand: false, def: 12, mdef: 10, matk: 18, hp: 180, slots: 1, specialDesc: "【原版功效】MDEF+10｜【本版強化】MATK+18、MaxHP+180" },
    "雙手斧": { slot: "rHand", twoHand: true, atk: 118, slots: 2 },
    "戰士長靴": { slot: "shoes", twoHand: false, def: 11, hp: 250, slots: 1 },
    "防禦戒指": { slot: "acc", twoHand: false, def: 6, hp: 150, vit: 1, slots: 1, specialDesc: "【原版功效】DEF+3、VIT+1｜【本版強化】DEF+6、MaxHP+150" },
    "斗篷": { slot: "garment", twoHand: false, def: 9, flee: 14, slots: 1 },
    "拳刃": { slot: "rHand", twoHand: true, atk: 98, crit: 10, slots: 2 },
    "聖職之衣": { slot: "armor", twoHand: false, def: 50, mdef: 5, matk: 15, hp: 280, slots: 1, specialDesc: "【原版功效】DEF+50、MDEF+5 輕量神甲｜【本版強化】MATK+15、MaxHP+280" },
    "聖誕帽": { slot: "headTop", twoHand: false, def: 8, mdef: 5, luk: 1, crit: 6, slots: 1, specialDesc: "【原版功效】LUK+1、MDEF+5｜【本版強化】DEF+8、CRIT+6" },
    "大馬士革短劍": { slot: "rHand", twoHand: false, atk: 112, crit: 5, slots: 2 }
  };
  window.NORMAL_EQUIPS = NORMAL_EQUIPS;

  const NEW_EQUIPS = {

    "海盜頭巾": { type: "equip", slot: "headTop", atk: 8, def: 4, str: 1, slots: 1, specialDesc: "【原版功效】STR+1、DEF+4｜【本版強化】ATK+8（前期開荒頭飾）" },
    "安全帽": { type: "equip", slot: "headTop", def: 10, hp: 150, resNeutral: 0.10, slots: 1, specialDesc: "【原版功效】對無屬性攻擊耐性+10%、DEF+10｜【本版強化】MaxHP+150" },
    "太陽神頭盔": { type: "equip", slot: "headTop", atk: 25, matk: 25, def: 15, str: 3, int: 2, resFire: 0.10, slots: 1, specialDesc: "【原版功效】STR+3、INT+2、火屬性耐性+10%｜【本版強化】雙攻+25、DEF+15" },
    "天使羽翼耳飾": { type: "equip", slot: "headMid", atk: 12, matk: 12, flee: 10, str: 1, slots: 1, specialDesc: "【原版功效】STR+1｜【本版強化】1洞頭中神飾、雙攻+12、FLEE+10" },
    "惡魔小翅膀": { type: "equip", slot: "headMid", atk: 18, crit: 5, str: 1, slots: 1, specialDesc: "【原版功效】STR+1｜【本版強化】1洞頭中神飾、ATK+18、CRIT+5" },
    "忍者卷軸": { type: "equip", slot: "headLow", matk: 15, hit: 10, magicPct: 0.03, slots: 0, specialDesc: "【原版功效】MATK+1%｜【本版強化】MATK+15、HIT+10、魔法傷害+3%" },
    "幸運草咬花": { type: "equip", slot: "headLow", atk: 10, crit: 8, racePlant: 0.08, slots: 0, specialDesc: "【原版功效】對植物系增傷｜【本版強化】ATK+10、CRIT+8、植物系傷害+8%" },
    "鐵釘口罩": { type: "equip", slot: "headLow", def: 1, raceDemiHuman: 0.03, resDemiHuman: 0.03, slots: 0, specialDesc: "【原版功效】對人形系攻防+1%｜【本版強化】對人形系增傷/減傷+3%" },
    "亞爾特劍": { type: "equip", slot: "rHand", twoHand: true, atk: 170, crit: 8, str: 2, critDmgPct: 0.10, slots: 2, specialDesc: "【原版功效】STR+2、暴擊傷害提升｜【本版強化】ATK+170、CRIT+8、暴傷+10%" },
    "騎士長矛": { type: "equip", slot: "rHand", twoHand: true, atk: 165, hit: 12, physPct: 0.08, slots: 2, specialDesc: "【原版功效】HIT+10、長矛系技能強化｜【本版強化】ATK+165、物理技能+8%" },
    "秘銀鎖子甲": { type: "equip", slot: "armor", def: 63, mdef: 5, hp: 350, slots: 1, specialDesc: "【原版功效】DEF+63、MDEF+3、永不損壞｜【本版強化】MaxHP+350、MDEF+5" },
    "敏銳別針": { type: "equip", slot: "acc", atk: 6, flee: 8, crit: 5, agi: 2, aspd: 0.02, slots: 1, specialDesc: "【原版功效】AGI+2、CRIT+4｜【本版強化】搭緊身便衣啟動【連身敏系兩件套】" },
    "力量戒指": { type: "equip", slot: "acc", atk: 15, hit: 5, str: 2, slots: 1, specialDesc: "【原版功效】STR+2｜【本版強化】ATK+15、HIT+5" },
    "皮製外套": { type: "equip", slot: "armor", def: 14, hp: 120, slots: 1, specialDesc: "【原版功效】DEF+14｜【本版強化】搭皮製腰帶啟動【皮衣過渡兩件套】" },
    "皮製腰帶": { type: "equip", slot: "acc", hp: 80, flee: 3, slots: 1, specialDesc: "【原版功效】1洞初期飾品｜【本版強化】MaxHP+80、FLEE+3，搭皮製外套啟動【皮衣過渡兩件套】" },
    "冒險衣": { type: "equip", slot: "armor", def: 20, hp: 200, sp: 50, slots: 1, specialDesc: "【原版功效】DEF+20、全職業通用輕甲｜【本版強化】MaxHP+200、MaxSP+50" },
    "鐵製鎧甲": { type: "equip", slot: "armor", def: 35, hp: 250, slots: 1, specialDesc: "【原版功效】DEF+35｜【本版強化】搭過度的改變啟動【鐵製過渡兩件套】" },
    "過度的改變": { type: "equip", slot: "acc", def: 1, hp: 50, atk: 8, hit: 5, slots: 1, specialDesc: "【原版功效】DEF+1、MaxHP+50｜【本版強化】搭鐵製鎧甲啟動【鐵製過渡兩件套】" },
    "毛皮大衣": { type: "equip", slot: "armor", def: 30, mdef: 4, sp: 100, slots: 1, specialDesc: "【原版功效】DEF+30｜【本版強化】搭毛皮領啟動【毛皮法系兩件套】" },
    "毛皮領": { type: "equip", slot: "acc", matk: 12, mdef: 3, sp: 80, slots: 1, specialDesc: "【原版功效】法系經典飾品｜【本版強化】搭毛皮大衣啟動【毛皮法系兩件套】" },
    "鏈甲": { type: "equip", slot: "armor", def: 48, hp: 380, slots: 1, specialDesc: "【原版功效】DEF+48｜【本版強化】搭鋼鐵手鐲啟動【鏈甲重裝兩件套】" },
    "鋼鐵手鐲": { type: "equip", slot: "acc", def: 3, atk: 12, hp: 150, slots: 1, specialDesc: "【原版功效】近戰重裝飾品｜【本版強化】搭鏈甲啟動【鏈甲重裝兩件套】" },
    "緊身便衣": { type: "equip", slot: "armor", def: 27, atk: 10, flee: 6, dex: 1, slots: 1, specialDesc: "【原版功效】DEF+27、DEX+1｜【本版強化】搭敏銳別針啟動【連身敏系兩件套】" },
    "忍服血櫻": { type: "equip", slot: "armor", def: 58, mdef: 3, flee: 10, atk: 18, agi: 1, slots: 1, specialDesc: "【原版功效】DEF+58、AGI+1、MDEF+3｜【本版強化】搭火忍西怒畢的腰帶啟動【忍者血櫻兩件套】" },
    "火忍西怒畢的腰帶": { type: "equip", slot: "acc", def: 1, mdef: 1, atk: 14, flee: 8, str: 1, agi: 1, slots: 1, specialDesc: "【原版功效】DEF+1、STR+1、AGI+1、MDEF+1｜【本版強化】搭忍服血櫻啟動【忍者血櫻兩件套】" },
    "潮汐戰靴": { type: "equip", slot: "shoes", def: 13, hp: 600, resWater: 0.05, slots: 1, specialDesc: "【原版功效】DEF+13、水屬性耐性+5%｜【本版強化】搭羊毛圍巾啟動【潮汐羊毛轉生兩件套】" },
    "羊毛圍巾": { type: "equip", slot: "garment", def: 11, mdef: 4, flee: 12, slots: 1, specialDesc: "【原版功效】DEF+11、MDEF+4｜【本版強化】搭潮汐戰靴啟動【潮汐羊毛轉生兩件套】" },
    "奔跑鎧甲": { type: "equip", slot: "armor", def: 68, hp: 1200, vit: 1, hpRegen: 10, healPct: 0.03, slots: 1, specialDesc: "【原版功效】VIT+1、HP恢復+5%、補品恢復+3%｜【本版強化】搭奔跑長靴＋奔跑指環啟動【奔跑衝刺三件套】" },
    "奔跑長靴": { type: "equip", slot: "shoes", def: 16, flee: 10, agi: 1, aspd: 0.03, spRegen: 5, slots: 1, specialDesc: "【原版功效】AGI+1、SP恢復+5%｜【本版強化】搭奔跑鎧甲＋奔跑指環啟動【奔跑衝刺三件套】" },
    "奔跑指環": { type: "equip", slot: "acc", atk: 25, matk: 25, hit: 12, slots: 1, specialDesc: "【原版功效】變動詠唱-10%｜【本版強化】搭奔跑鎧甲＋奔跑長靴啟動【奔跑衝刺三件套】" },
    "三叉戟": { type: "equip", slot: "rHand", twoHand: true, atk: 115, hit: 10, slots: 3, specialDesc: "【正版詞條】3洞高汎用長矛，適合插滿種族/屬性特攻卡" },
    "狂擊之劍": { type: "equip", slot: "rHand", twoHand: true, atk: 185, crit: 10, physPct: 0.10, slots: 2, specialDesc: "【正版詞條】物理技能傷害+10%，無屬性高攻雙手劍" },
    "破甲短錐": { type: "equip", slot: "rHand", twoHand: false, atk: 135, crit: 15, ignoreDefPct: 0.25, slots: 1, specialDesc: "【正版詞條】無視目標防禦力追加 25% 破甲穿透傷害" },
    "大駒短劍": { type: "equip", slot: "rHand", twoHand: false, atk: 145, matk: 80, magicPct: 0.12, slots: 2, specialDesc: "【正版詞條】MATK+80，全魔法技能傷害+12%" },
    "熾天使之弓": { type: "equip", slot: "rHand", twoHand: true, atk: 175, hit: 20, rangedPct: 0.15, slots: 2, specialDesc: "【正版詞條】遠距離物理傷害+15%" },
    "毀滅之杖": { type: "equip", slot: "rHand", twoHand: true, atk: 60, matk: 210, magicPct: 0.15, slots: 2, specialDesc: "【正版詞條】魔法技能傷害+15%" },
    "薔薇鋼盾": { type: "equip", slot: "lHand", def: 28, hp: 600, resBoss: 0.10, slots: 1, specialDesc: "【正版詞條】BOSS級魔物減傷+10%，MaxHP+600" },
    "魔王的外袍": { type: "equip", slot: "armor", def: 28, sp: 150, mdef: 5, healPct: 0.06, slots: 1, specialDesc: "【正版詞條】MSP+150、MDEF+5、治癒術+6%｜搭赤焰小惡魔魔戒物傷/MATK+3%｜四件套全傷+15%" },
    "魔王的斗篷": { type: "equip", slot: "garment", def: 20, flee: 15, resNeutral: 0.05, slots: 1, specialDesc: "【正版詞條】無屬性減傷+5%｜搭魔王的長靴MaxHP+6%｜四件套全傷+15%" },
    "魔王的長靴": { type: "equip", slot: "shoes", def: 18, hpPerLv: 10, slots: 1, specialDesc: "【正版詞條】MaxHP+(BaseLv×10)｜搭魔王的斗篷MaxHP+6%｜四件套全傷+15%" },
    "魔王戰甲": { type: "equip", slot: "armor", def: 45, hp: 150, str: 2, dex: 1, slots: 1, specialDesc: "【正版詞條】STR+2、DEX+1、MHP+150、暈眩石化抗性+5%｜搭赤焰小惡魔魔戒物傷/MATK+3%｜四件套全傷+15%" },

    "巴基力頭具": { type: "equip", slot: "headTop", def: 12, mdef: 5, atk: 15, matk: 15, slots: 1, specialDesc: "【正版詞條】MDEF+5，永不損壞，搭配巴基力五件套裝雙攻+120" },
    "巴基力鎧甲": { type: "equip", slot: "armor", def: 38, hp: 1500, atk: 25, resAll: 0.08, slots: 1, specialDesc: "【正版詞條】永不損壞，全屬性減傷+8%，搭配巴基力五件套裝雙攻+120" },
    "巴基力長靴": { type: "equip", slot: "shoes", def: 18, hp: 1200, sp: 150, hpPct: 0.10, spPct: 0.10, slots: 1, specialDesc: "【正版詞條】永不損壞，MaxHP/MaxSP+10%，搭配巴基力五件套裝雙攻+120" },
    "巴基力斗篷": { type: "equip", slot: "garment", def: 24, flee: 30, crit: 10, critDmgPct: 0.12, slots: 1, specialDesc: "【正版詞條】永不損壞，暴擊傷害+12%，FLEE+30，搭配巴基力五件套裝雙攻+120" },
    "代批之斗篷": { type: "equip", slot: "garment", def: 18, flee: 20, hp: 500, resNeutral: 0.10, slots: 1, specialDesc: "【正版詞條】無屬性減傷+10%，FLEE+20" },
    "變形長靴": { type: "equip", slot: "shoes", def: 16, hp: 800, hpPct: 0.20, spPct: 0.20, flee: 10, slots: 1, specialDesc: "【原版功效】MaxHP+20%、MaxSP+20%｜【本版強化】DEF+16、FLEE+10（轉生獨立畢業神靴）" },
    "魔王的戒指": { type: "equip", slot: "acc", atk: 22, matk: 22, crit: 5, allDmgPct: 0.06, slots: 1, specialDesc: "【原版功效】物理/魔法傷害+6%｜【本版強化】搭魔王夢羅克/絕望之神/魔神使徒卡片全傷+15%、雙攻+80" }, 
    "專家戒指": { type: "equip", slot: "acc", atk: 18, matk: 18, hit: 15, aspd: 0.03, physPct: 0.06, magicPct: 0.06, slots: 1, specialDesc: "【原版功效】技能後延遲-5%、SP消耗-5%｜【本版強化】全技能傷害+6%、HIT+15、攻速+3%" },
    "血淚拳刃": { type: "equip", slot: "rHand", twoHand: true, atk: 145, crit: 12, statusProc: "bleed", slots: 2, specialDesc: "【正版詞條】攻擊時高機率使敵人陷入出血狀態" },
    "刺殺拳刃": { type: "equip", slot: "rHand", twoHand: true, atk: 175, crit: 18, raceDemiHuman: 0.25, slots: 1, specialDesc: "【正版詞條】對人形系魔物物理傷害+25%，CRIT+18" },
    "恰克蘭拳刃": { type: "equip", slot: "rHand", twoHand: true, atk: 215, crit: 25, critDmgPct: 0.20, slots: 2, specialDesc: "【正版詞條】暴擊傷害+20%，CRIT+25" },
    "長角之矛": { type: "equip", slot: "rHand", twoHand: false, atk: 155, hit: 15, raceDemon: 0.15, raceUndead: 0.15, slots: 2, specialDesc: "【正版詞條】聖屬性長矛，對惡魔/不死系傷害+15%" },
    "剛尼爾長矛": { type: "equip", slot: "rHand", twoHand: true, atk: 195, hit: 30, elemWater: 0.15, slots: 2, specialDesc: "【正版詞條】風屬性必中長矛，HIT+30，對水屬性傷害+15%" },
    "紅蓮劍": { type: "equip", slot: "rHand", twoHand: false, atk: 180, matk: 80, elemEarth: 0.15, raceUndead: 0.15, slots: 2, specialDesc: "【正版詞條】火屬性魔劍，對地/不死系傷害+15%，MATK+80" },
    "紫電雙手劍": { type: "equip", slot: "rHand", twoHand: true, atk: 245, crit: 15, elemWater: 0.15, aspd: 0.04, slots: 2, specialDesc: "【正版詞條】風屬性巨劍，攻速提升，對水屬性傷害+15%" },
    "巫杖魂咬": { type: "equip", slot: "rHand", twoHand: false, atk: 50, matk: 175, magicPct: 0.10, slots: 2, specialDesc: "【正版詞條】單手高魔攻魔杖，魔法技能傷害+10%" },
    "大巫師之杖": { type: "equip", slot: "rHand", twoHand: true, atk: 70, matk: 265, magicPct: 0.18, slots: 1, specialDesc: "【正版詞條】全魔法傷害+18%" },
    "賢者日記": { type: "equip", slot: "rHand", twoHand: false, atk: 110, matk: 165, aspd: 0.05, magicPct: 0.08, slots: 2, specialDesc: "【正版詞條】攻速提升，魔法傷害+8%（自動念咒專武）" },
    "元素魔杖": { type: "equip", slot: "rHand", twoHand: false, atk: 65, matk: 210, magicPct: 0.12, slots: 2, specialDesc: "【正版詞條】四元素魔法傷害+12%" },
    "獵人之弓": { type: "equip", slot: "rHand", twoHand: true, atk: 145, crit: 10, rangedPct: 0.10, slots: 1, specialDesc: "【正版詞條】遠距離物理傷害+10%，CRIT+10" },
    "精靈弓": { type: "equip", slot: "rHand", twoHand: true, atk: 210, hit: 20, rangedPct: 0.15, slots: 1, specialDesc: "【正版詞條】遠距離物理傷害+15%" },
    "魯特琴": { type: "equip", slot: "rHand", twoHand: false, atk: 135, matk: 110, rangedPct: 0.08, slots: 2, specialDesc: "【正版詞條】遠距離/音波技能傷害+8%" },
    "電子吉他": { type: "equip", slot: "rHand", twoHand: true, atk: 195, matk: 155, aspd: 0.06, rangedPct: 0.12, slots: 1, specialDesc: "【正版詞條】攻速大幅提升，遠距離/音波傷害+12%" },
    "女王的鞭子": { type: "equip", slot: "rHand", twoHand: false, atk: 140, matk: 115, rangedPct: 0.08, slots: 2, specialDesc: "【正版詞條】遠距離/舞蹈技能傷害+8%" },
    "薔薇軟鞭": { type: "equip", slot: "rHand", twoHand: true, atk: 200, matk: 160, crit: 12, rangedPct: 0.12, slots: 1, specialDesc: "【正版詞條】暴擊與遠距離/舞蹈技能傷害+12%" },
    "大主教聖杖": { type: "equip", slot: "rHand", twoHand: false, atk: 80, matk: 195, hp: 500, healPct: 0.20, slots: 2, specialDesc: "【正版詞條】治癒術與聖光治療量+20%，MaxHP+500" },
    "虎爪拳套": { type: "equip", slot: "rHand", twoHand: false, atk: 155, crit: 10, physPct: 0.10, slots: 2, specialDesc: "【正版詞條】連招/物理技能傷害+10%" },
    "連擊拳套": { type: "equip", slot: "rHand", twoHand: false, atk: 195, hit: 15, aspd: 0.05, physPct: 0.12, slots: 3, specialDesc: "【正版詞條】3洞攻速拳套，物理技能傷害+12%" },
    "毀滅之斧": { type: "equip", slot: "rHand", twoHand: true, atk: 220, hit: 10, physPct: 0.10, slots: 2, specialDesc: "【正版詞條】重型雙手斧，物理技能傷害+10%" },
    "狂暴颶風斧": { type: "equip", slot: "rHand", twoHand: true, atk: 265, aspd: 0.08, physPct: 0.15, slots: 1, specialDesc: "【正版詞條】風屬性颶風戰斧，攻速大幅提升，物理技能+15%" },
    "緋紅戰斧": { type: "equip", slot: "rHand", twoHand: false, atk: 190, crit: 12, physPct: 0.08, slots: 2, specialDesc: "【正版詞條】單手高攻戰斧，物理技能+8%，CRIT+12" },
    "盧恩頭冠": { type: "equip", slot: "headTop", atk: 35, matk: 35, def: 18, hp: 800, allDmgPct: 0.08, slots: 1, specialDesc: "【正版詞條】物理/魔法傷害+8%，MaxHP+800" },
    "熾天使花冠": { type: "equip", slot: "headMid", atk: 40, matk: 40, hit: 15, intToAtk: true, slots: 0, specialDesc: "【正版詞條】依基礎 INT 每 8 點額外提升 +25 ATK" },
    "暴徒領巾": { type: "equip", slot: "headLow", atk: 30, matk: 30, crit: 12, critDmgPct: 0.20, slots: 0, specialDesc: "【正版詞條】暴擊傷害+20%，ATK/MATK+30" },
    "白銀神盾": { type: "equip", slot: "lHand", def: 38, hp: 1200, resAll: 0.10, slots: 1, specialDesc: "【正版詞條】全屬性/種族減傷+10%，MaxHP+1200" },
    "時光幸運靴": { type: "equip", slot: "shoes", def: 22, hp: 1500, crit: 15, atk: 25, critDmgPct: 0.25, slots: 1, specialDesc: "【正版詞條】暴擊傷害+25%，CRIT+15，MaxHP+1500" },
    "時光靈巧靴": { type: "equip", slot: "shoes", def: 22, hp: 1500, hit: 25, matk: 25, rangedPct: 0.10, magicPct: 0.10, slots: 1, specialDesc: "【正版詞條】遠距離物傷+10%，魔法技能+10%，HIT+25" },
"赤焰小惡魔魔戒": { type: "equip", slot: "acc", hp: 100, sp: 100, healPct: 0.05, slots: 1, specialDesc: "【正版詞條】MHP+100、MSP+100、治癒量+5%｜搭魔王外袍/戰甲物傷/MATK+3%｜四件套全傷+15%" }, 
    "天龍巨劍": { type: "equip", slot: "rHand", twoHand: true, atk: 340, crit: 22, hit: 25, physPct: 0.22, critDmgPct: 0.20, slots: 2, specialDesc: "【原版功效】龍息/致命爆裂系專武，暴擊傷害+20%｜【本版強化】物理技能傷害+22%、CRIT+22" },
    "龍息長矛": { type: "equip", slot: "rHand", twoHand: true, atk: 330, hit: 35, hp: 2000, hpPct: 0.15, physPct: 0.20, slots: 2, specialDesc: "【原版功效】MaxHP+15%、HIT+35（強化龍息威力）｜【本版強化】物理技能傷害+20%、MaxHP+2000" },
    "帝國聖槍": { type: "equip", slot: "rHand", twoHand: false, atk: 295, matk: 180, def: 15, allDmgPct: 0.18, slots: 2, specialDesc: "【原版功效】聖屬性攻擊強化、MATK+180｜【本版強化】物理/魔法全傷害+18%、DEF+15" },
    "帝國聖盾": { type: "equip", slot: "lHand", def: 58, hp: 3500, atk: 30, matk: 30, resBoss: 0.20, resAll: 0.12, slots: 1, specialDesc: "【原版功效】聖/暗屬性與BOSS減傷+20%｜【本版強化】全屬性減傷+12%、MaxHP+3500、雙攻+30" },
    "星辰賢者魔杖": { type: "equip", slot: "rHand", twoHand: true, atk: 90, matk: 385, hit: 25, magicPct: 0.25, slots: 2, specialDesc: "【原版功效】全屬性魔法傷害+25%、無視部分魔防｜【本版強化】MATK+385、HIT+25" },
    "元素支配者法典": { type: "equip", slot: "rHand", twoHand: false, atk: 140, matk: 340, aspd: 0.08, magicPct: 0.20, slots: 2, specialDesc: "【原版功效】四元素魔法傷害+20%、攻速+8%｜【本版強化】雙攻高加成（自動念咒專武）" },
    "風鷹神弓": { type: "equip", slot: "rHand", twoHand: true, atk: 335, crit: 28, hit: 35, rangedPct: 0.25, critDmgPct: 0.20, slots: 2, specialDesc: "【原版功效】遠距離物傷+25%、暴擊傷害+20%｜【本版強化】CRIT+28、HIT+35" },
    "天籟豎琴": { type: "equip", slot: "rHand", twoHand: false, atk: 270, matk: 260, aspd: 0.08, rangedPct: 0.20, slots: 2, specialDesc: "【原版功效】音波/演奏技能傷害+20%、攻速+8%｜【本版強化】雙攻+260~270（可搭盾牌）" },
    "幻夢彩帶鞭": { type: "equip", slot: "rHand", twoHand: false, atk: 275, matk: 265, crit: 18, rangedPct: 0.20, slots: 2, specialDesc: "【原版功效】舞蹈/箭雨技能傷害+20%、CRIT+18｜【本版強化】雙攻+265~275（可搭盾牌）" },
    "影武雙刃拳刃": { type: "equip", slot: "rHand", twoHand: true, atk: 325, crit: 35, flee: 20, critDmgPct: 0.30, slots: 2, specialDesc: "【原版功效】暴擊率翻倍、暴擊傷害+30%｜【本版強化】CRIT+35、FLEE+20、ATK+325" },
    "深淵幻影短劍": { type: "equip", slot: "rHand", twoHand: false, atk: 285, matk: 265, crit: 20, ignoreDefPct: 0.25, allDmgPct: 0.18, slots: 2, specialDesc: "【原版功效】無視目標防禦力 25% 破甲穿透｜【本版強化】物理/魔法全傷害+18%、雙攻+265~285" },
    "樞機聖典權杖": { type: "equip", slot: "rHand", twoHand: false, atk: 150, matk: 350, hp: 2500, healPct: 0.35, magicPct: 0.18, slots: 2, specialDesc: "【原版功效】治癒術與聖光治療量+35%｜【本版強化】聖屬性與全魔法傷害+18%、MaxHP+2500" },
    "聖裁破魔拳套": { type: "equip", slot: "rHand", twoHand: false, atk: 310, crit: 22, aspd: 0.1, physPct: 0.22, bossDmgPct: 0.20, slots: 3, specialDesc: "【原版功效】連招/物理技能+22%、攻速+10%｜【本版強化】3洞神兵、對BOSS傷害+20%" },
    "神匠動力戰斧": { type: "equip", slot: "rHand", twoHand: true, atk: 360, hit: 25, def: 15, physPct: 0.24, ignoreDefPct: 0.20, slots: 2, specialDesc: "【原版功效】永不損壞、無視防禦20%、物理技能+24%｜【本版強化】ATK+360、DEF+15" },
    "生物賢者巨錘": { type: "equip", slot: "rHand", twoHand: false, atk: 295, matk: 280, hit: 20, allDmgPct: 0.22, slots: 2, specialDesc: "【原版功效】永不損壞、雙攻高加成（強酸/植物專武）｜【本版強化】全技能傷害+22%、HIT+20" },
    "奧丁神殿王冠": { type: "equip", slot: "headTop", atk: 65, matk: 65, def: 28, hp: 2200, slots: 1, specialDesc: "【原版功效】雙攻+65、MaxHP+2200｜【本版強化】搭配古代奧丁四件套觸發自選神性共鳴" },
    "戰死者榮耀頭盔": { type: "equip", slot: "headTop", atk: 75, matk: 75, crit: 15, def: 30, allDmgPct: 0.12, slots: 1, specialDesc: "【原版功效】戰死者系列頭冠，搭戰死者霸王戰靴觸發雙寶共鳴｜【本版強化】全傷害+12%、CRIT+15" },
    "墮落天使羽翼耳飾": { type: "equip", slot: "headMid", atk: 58, matk: 58, flee: 25, crit: 10, aspd: 0.05, slots: 1, specialDesc: "【原版功效】FLEE+25、攻速+5%｜【本版強化】1洞中段神飾、雙攻+58、CRIT+10" },
    "深淵暗影面罩": { type: "equip", slot: "headLow", atk: 48, matk: 48, hit: 20, crit: 12, critDmgPct: 0.15, slots: 0, specialDesc: "【原版功效】HIT+20、CRIT+12｜【本版強化】暴擊傷害+15%、雙攻+48" },
    "幻影守護神盾": { type: "equip", slot: "lHand", def: 65, hp: 4200, matk: 25, resAll: 0.15, resNeutral: 0.15, slots: 1, specialDesc: "【原版功效】無屬性減傷+15%、DEF+65｜【本版強化】全屬性減傷+15%、MaxHP+4200" },
    "古代奧丁神鎧": { type: "equip", slot: "armor", def: 72, hp: 5000, atk: 68, matk: 68, slots: 1, specialDesc: "【原版功效】DEF+72、MaxHP+5000｜【本版強化】可永久自選神性屬性(限1次)＋古代奧丁四件套共鳴" },
    "古代奧丁斗篷": { type: "equip", slot: "garment", def: 34, flee: 38, hp: 1800, resAll: 0.10, slots: 1, specialDesc: "【原版功效】全屬性減傷+10%、FLEE+38｜【本版強化】搭配古代奧丁四件套觸發終極共鳴" },
    "古代奧丁戰靴": { type: "equip", slot: "shoes", def: 32, hp: 3200, sp: 350, hpPct: 0.15, spPct: 0.15, slots: 1, specialDesc: "【原版功效】MaxHP/MaxSP+15%｜【本版強化】搭配古代奧丁四件套觸發終極共鳴" },
    "深淵支配者戰甲": { type: "equip", slot: "armor", def: 78, hp: 5800, atk: 75, matk: 75, hpPct: 0.15, allDmgPct: 0.12, slots: 1, specialDesc: "【原版功效】永不損壞、MaxHP+15%、DEF+78｜【本版強化】全傷害+12%、雙攻+75" },
    "墮落天使斗篷": { type: "equip", slot: "garment", def: 38, flee: 45, crit: 18, hp: 2000, resNeutral: 0.15, critDmgPct: 0.15, slots: 1, specialDesc: "【原版功效】暴擊傷害+15%、FLEE+45｜【本版強化】無屬性減傷+15%、MaxHP+2000" },
    "尼芙菲姆幽冥披風": { type: "equip", slot: "garment", def: 42, flee: 50, atk: 45, matk: 45, resNeutral: 0.18, slots: 1, specialDesc: "【原版功效】不死/暗/無屬性減傷+18%、FLEE+50｜【本版強化】雙攻+45、DEF+42" },
    "幻影極限戰靴": { type: "equip", slot: "shoes", def: 36, hp: 3800, atk: 55, matk: 55, aspd: 0.08, hpPct: 0.15, spPct: 0.15, slots: 1, specialDesc: "【原版功效】MaxHP/SP+15%、攻速+8%｜【本版強化】雙攻+55、MaxHP+3800" },
    "戰死者霸王戰靴": { type: "equip", slot: "shoes", def: 40, hp: 4500, crit: 22, hit: 30, hpPct: 0.18, critDmgPct: 0.20, slots: 1, specialDesc: "【原版功效】搭戰死者榮耀頭盔觸發雙寶共鳴｜【本版強化】MaxHP+18%、暴擊傷害+20%、HIT+30" },
    "次元裂縫魔戒": { type: "equip", slot: "acc", atk: 62, matk: 62, crit: 15, hit: 20, allDmgPct: 0.10, bossDmgPct: 0.10, slots: 1, specialDesc: "【原版功效】全傷害+10%、CRIT+15、HIT+20｜【本版強化】對BOSS階級傷害+10%、雙攻+62" },
    "亡者之主冥戒": { type: "equip", slot: "acc", atk: 72, matk: 72, crit: 18, hp: 2000, allDmgPct: 0.12, critDmgPct: 0.15, slots: 1, specialDesc: "【原版功效】全傷害+12%、暴擊傷害+15%｜【本版強化】雙攻+72、MaxHP+2000" },
    "達納托斯記憶徽章": { type: "equip", slot: "acc", atk: 68, matk: 68, aspd: 0.06, flee: 18, physPct: 0.10, magicPct: 0.10, slots: 1, specialDesc: "【原版功效】攻速+6%、FLEE+18、搭魔劍士卡片BOSS傷+25%｜【本版強化】全技能傷害+10%、雙攻+68" },
    "混沌巴風特角冠": { type: "equip", slot: "headTop", atk: 85, matk: 85, crit: 20, hp: 3000, critDmgPct: 0.22, bossDmgPct: 0.15, slots: 1, specialDesc: "【原版功效】暴擊傷害+22%、對BOSS傷害+15%｜【本版強化】雙攻+85、MaxHP+3000" },
    "大百科全書": { type: "equip", slot: "rHand", twoHand: false, atk: 125, matk: 100, int: 3, dex: 2, luk: 2, crit: 20, slots: 2, specialDesc: "【原版功效】INT+3、DEX+2、LUK+2、CRIT+20｜【本版強化】單手物理暴擊名書（可搭盾牌）" },
    "死神的名簿": { type: "equip", slot: "rHand", twoHand: false, atk: 165, matk: 100, str: 3, int: 3, crit: 15, critDmgPct: 0.15, slots: 2, specialDesc: "【原版功效】STR+3、INT+3、暴擊流死神魔典｜【本版強化】CRIT+15、暴擊傷害+15%" },
    "次元天帝魔典": { type: "equip", slot: "rHand", twoHand: false, atk: 325, matk: 240, crit: 25, hit: 25, physPct: 0.22, critDmgPct: 0.20, slots: 2, specialDesc: "【原版功效】四轉天帝專屬天體魔典｜【本版強化】物理技能+22%、暴擊傷害+20%、可搭盾牌" },
    "拳皇鎧甲": { type: "equip", slot: "armor", def: 58, hp: 3200, atk: 45, str: 3, dex: 2, physPct: 0.08, slots: 1, specialDesc: "【原版功效】STR+3、DEX+2、拳皇/天帝專屬戰甲｜【本版強化】搭跆拳神盾＋拳皇戰靴＋太陽護手啟動【拳皇日月星四件套】" },
    "跆拳神盾": { type: "equip", slot: "lHand", def: 45, mdef: 15, hp: 1800, atk: 25, resAll: 0.10, slots: 1, specialDesc: "【原版功效】拳聖/拳皇/天帝專屬神盾、全屬性減傷+10%｜【本版強化】搭拳皇三件啟動【拳皇日月星四件套】" },
    "拳皇戰靴": { type: "equip", slot: "shoes", def: 26, hp: 2200, sp: 250, atk: 35, crit: 12, hpPct: 0.12, spPct: 0.12, slots: 1, specialDesc: "【原版功效】MaxHP/SP+12%、拳皇/天帝專屬戰靴｜【本版強化】搭拳皇鎧甲＋跆拳神盾＋太陽護手啟動【拳皇日月星四件套】" },
    "太陽護手": { type: "equip", slot: "acc", atk: 48, hit: 18, crit: 10, aspd: 0.05, physPct: 0.08, slots: 1, specialDesc: "【原版功效】太陽連段強化神飾、攻速+5%｜【本版強化】搭拳皇鎧甲＋跆拳神盾＋拳皇戰靴啟動【拳皇日月星四件套】" }
  };
  window.NEW_EQUIPS = NEW_EQUIPS;

  const NEW_CARDS = {
    "溜溜猴卡片": { type: "card", flee: 5, crit: 2 },
    "搖滾蝗蟲卡片": { type: "card", atk: 8, hit: 3 },
    "庫克雷卡片": { type: "card", flee: 6, aspd: 0.02 },
    "海葵卡片": { type: "card", atk: 18 },
    "烏賊卡片": { type: "card", hit: 10, flee: 5 },
    "劍魚卡片": { type: "card", matk: 15, hit: 5 },
    "馬克卡片": { type: "card", def: 8, hp: 250 },
    "邪骸弓箭手卡片": { type: "card", atk: 16, hit: 8 },
    "鬼女卡片": { type: "card", matk: 18, hp: 200 },
    "沙漠之狼卡片": { type: "card", atk: 18, sizeSmall: 0.15, desc: "武器卡: ATK+18, 對小型魔物物理傷害+15%" },
    "邪骸礦工卡片": { type: "card", atk: 22, sizeMed: 0.15, desc: "武器卡: ATK+22, 對中型魔物物理傷害+15%" },
    "黑蛇卡片": { type: "card", atk: 12, crit: 5 },
    "邪骸士兵卡片": { type: "card", crit: 9 },
    "米洛斯卡片": { type: "card", atk: 24, hp: 150, sizeLarge: 0.15, desc: "武器卡: ATK+24, MaxHP+150, 對大型魔物物理傷害+15%" },

    "阿努比斯卡片": { type: "card", def: 12, hp: 400 },
    "傑洛米卡片": { type: "card", hit: 12, atk: 8 },
    "馬爾杜克卡片": { type: "card", matk: 20 },
    "帕莎納卡片": { type: "card", def: 10, hp: 300 },
    "玩具士兵卡片": { type: "card", atk: 18, crit: 4 },
    "甜餅人卡片": { type: "card", matk: 18, crit: 4 },
    "毒魔菇卡片": { type: "card", atk: 10, flee: 5 },
    "白幽靈卡片": { type: "card", flee: 20 },
    "夢魘卡片": { type: "card", flee: 10, aspd: 0.03 },
    "傀儡娃娃卡片": { type: "card", matk: 16, flee: 6 },
    "飛行魔書卡片": { type: "card", matk: 22, crit: 3 },
    "鐘怪卡片": { type: "card", def: 12, hp: 350 },
    "鴞裊首領卡片": { type: "card", matk: 28, hit: 8 },
    "單眼蟲卡片": { type: "card", hit: 15, crit: 3 },
    "巫婆卡片": { type: "card", matk: 20, def: 6 },
    "畢帝特地龍卡片": { type: "card", hp: 500, def: 8 },
    "巴風特.Jr卡片": { type: "card", flee: 15, crit: 6 },
    "裘卡卡片": { type: "card", atk: 20, matk: 20, flee: 10 },
    "邪骸浪人卡片": { type: "card", atk: 28, flee: 12 },
    "瑞比歐卡片": { type: "card", atk: 30, hit: 10 },
    "幽靈劍士卡片": { type: "card", atk: 35 },
    "幽靈弓箭手卡片": { type: "card", atk: 32, hit: 15 },
    "深淵騎士卡片": { type: "card", atk: 55 },
    "黑暗祭司卡片": { type: "card", matk: 38, hp: 300 },
    "烈焰魔卡片": { type: "card", matk: 45 },
    "卡浩卡片": { type: "card", atk: 42 },
    "火蜥蜴卡片": { type: "card", matk: 52, atk: 30 },
    "劍士監護人卡片": { type: "card", atk: 65, crit: 10 },
    "艾勒梅斯卡片": { type: "card", atk: 60, crit: 18, flee: 15 },
    "迪文卡片": { type: "card", atk: 65, hit: 25 },
    "凱特莉娜卡片": { type: "card", matk: 75, hit: 15 },
    "黃金蟲卡片": { type: "card", def: 30, hp: 2000, matk: 40 },
"月夜貓卡片": { type: "card", flee: 35, aspd: 0.08, hp: 1200 },
"俄塞里斯卡片": { type: "card", atk: 50, matk: 50, hp: 1500 },
"法老王卡片": { type: "card", matk: 65, hp: 1800, hit: 20 },
"卡崙卡片": { type: "card", atk: 55, def: 20, hp: 1600 },
"德古拉男爵卡片": { type: "card", atk: 60, matk: 60, hp: 1500 },
"血腥騎士卡片": { type: "card", atk: 85, crit: 15, hp: 2000 },
"迷幻之王卡片": { type: "card", matk: 90, flee: 25, hp: 1800 },
"迪塔勒泰晤勒卡片": { type: "card", matk: 110, def: 25, hp: 2500 },
"伊夫利特卡片": { type: "card", atk: 120, crit: 20, hit: 30, hp: 3000 },
 "賽依連MVP卡片": { type: "card", atk: 150, def: 35, hp: 4500 },
    "小波利卡片": { type: "card", flee: 3, hp: 60 },
    "蟲蛹卡片": { type: "card", hp: 150 },
    "大嘴鳥卡片": { type: "card", hp: 220 },

    "土波利卡片": { type: "card", flee: 4, hit: 4 },
    "羅達蛙卡片": { type: "card", hp: 180 },
    "克瑞米卡片": { type: "card", flee: 6 },
    "長老樹精卡片": { type: "card", matk: 12 },
    "白鼠卡片": { type: "card", crit: 4 },
    "吸血蝙蝠卡片": { type: "card", atk: 10, flee: 4 },
    "紅蝙蝠卡片": { type: "card", flee: 6 },
    "公盜蟲卡片": { type: "card", aspd: 0.03 },
    "邪骸海盜卡片": { type: "card", atk: 14, crit: 3 },
    "幽靈波利卡片": { type: "card", def: 15, hp: 800, flee: 15 },
    "腐屍卡片": { type: "card", atk: 10, hp: 120 },
    "大腳熊卡片": { type: "card", atk: 15, def: 4 },
    "鬼火卡片": { type: "card", matk: 14, flee: 5 },
    "妖道卡片": { type: "card", matk: 16, crit: 3 },
    "土人卡片": { type: "card", atk: 16, hp: 180 },
    "九尾狐卡片": { type: "card", flee: 15, crit: 5 },
    "水母卡片": { type: "card", matk: 10, hp: 120 },
    "貝殼魔靈卡片": { type: "card", def: 6, hp: 180 },
    "螃蟹卡片": { type: "card", atk: 14, def: 4 },
    "人魚卡片": { type: "card", matk: 18, flee: 6 },
    "海盜之王卡片": { type: "card", atk: 55, flee: 25, hp: 1400 },
    "魔鍋蛋卡片": { type: "card", crit: 6, hit: 5 },
    "噬人花卡片": { type: "card", atk: 16, hit: 6 },
    "馬丁卡片": { type: "card", atk: 14, def: 5 },
    "黑蟻卡片": { type: "card", matk: 15, hp: 150 },
    "礦工魔卡片": { type: "card", atk: 18, def: 6 },
    "基爾瑟卡片": { type: "card", atk: 17, hit: 6 },
    "木乃伊卡片": { type: "card", hit: 20 },
    "蛇女伊絲卡片": { type: "card", matk: 18, flee: 8 },
    "狂暴木乃伊卡片": { type: "card", hit: 25, atk: 15 },
    "阿蒙拉卡片": { type: "card", atk: 55, matk: 55, def: 20, hp: 1800 },
    "黑狐卡片": { type: "card", flee: 12, hp: 300 },
    "禮物箱卡片": { type: "card", crit: 6, hit: 8 },
    "雪熊卡片": { type: "card", atk: 18, hp: 220 },
    "邪惡禮盒卡片": { type: "card", matk: 20, crit: 5 },
    "死靈卡片": { type: "card", atk: 25, aspd: 0.05 },
    "龐德卡片": { type: "card", atk: 20, hit: 8 },
    "鐘塔守護者卡片": { type: "card", def: 15, hp: 450 },
    "古鐘魔卡片": { type: "card", matk: 24, def: 8 },
    "愛麗絲女僕卡片": { type: "card", def: 18, hp: 500 },
    "獸人戰士長卡片": { type: "card", atk: 26, def: 8 },
    "虎蜥人卡片": { type: "card", atk: 25, crit: 6 },
    "史汀卡片": { type: "card", def: 16, hp: 480 },
    "巴風特卡片": { type: "card", atk: 80, hit: 30, crit: 12, hp: 2200 },
    "惡靈卡片": { type: "card", matk: 26, flee: 10 },
    "狂暴殭屍卡片": { type: "card", atk: 32, hp: 400 },
    "邪骸戰俘卡片": { type: "card", atk: 34, crit: 8 },
    "黑暗之王卡片": { type: "card", matk: 95, def: 22, hp: 2400 },
    "卡利斯格卡片": { type: "card", atk: 42, def: 12 },
    "熔岩巨石怪卡片": { type: "card", def: 24, hp: 700 },
    "七彩地龍卡片": { type: "card", atk: 48, hp: 600 },
    "小精靈卡片": { type: "card", matk: 55, flee: 18 },
    "弓箭手監護人卡片": { type: "card", atk: 60, hit: 25 },
    "火焰龜卡片": { type: "card", def: 28, hp: 850 },
    "雙子星-S58卡片": { type: "card", atk: 90, matk: 90, aspd: 0.1, hp: 2800 },
    "瑪嘉雷特卡片": { type: "card", matk: 70, def: 25, hp: 1200 },
    "哈沃得卡片": { type: "card", atk: 75, hit: 25 },
    "小野豬卡片": { type: "card", hp: 140, atk: 5 },
    "蝗蟲卡片": { type: "card", atk: 6, hit: 3 },
    "小雞卡片": { type: "card", crit: 4, hit: 2 },
    "魔菇卡片": { type: "card", def: 4, hp: 120 },
    "野豬卡片": { type: "card", atk: 10, hp: 160 },
    "蒼蠅卡片": { type: "card", flee: 5 },
    "蜂兵卡片": { type: "card", atk: 8, hit: 4 },
    "狼卡片": { type: "card", atk: 12, crit: 3 },
    "彩蝶精靈卡片": { type: "card", matk: 10, flee: 5 },
    "獵蠅卡片": { type: "card", flee: 12, hit: 5 },
    "樹精卡片": { type: "card", matk: 9, hp: 120 },
    "森靈卡片": { type: "card", matk: 11, def: 3 },
    "艾吉歐蜈蚣卡片": { type: "card", atk: 11, def: 4 },
    "青蛇卡片": { type: "card", atk: 9, hit: 5 },
    "摩卡卡片": { type: "card", def: 6, hp: 200 },
    "禿鷹卡片": { type: "card", hit: 10, flee: 4 },
    "蟻后卡片": { type: "card", matk: 45, def: 18, hp: 1200 },
    "盜蟲卡片": { type: "card", flee: 4, aspd: 0.02 },
    "盜蟲卵卡片": { type: "card", hp: 160 },
    "母盜蟲卡片": { type: "card", atk: 10, flee: 5 },
    "大盜蟲卡片": { type: "card", aspd: 0.03, flee: 6 },
    "捲甲蟲卡片": { type: "card", def: 9, hp: 220 },
    "海星卡片": { type: "card", hp: 180, def: 4 },
    "大嘴烏賊卡片": { type: "card", atk: 16, hit: 8 },
    "異變魚卡片": { type: "card", atk: 18, crit: 4 },
    "水靈龜卡片": { type: "card", def: 10, hp: 280 },
    "人魚士兵卡片": { type: "card", target: "shoes", hpRegen: 12, spRegen: 6, desc: "鞋子卡: HP自然恢復力+10%, SP自然恢復力+10% (原版人魚士兵卡)" },
    "海神卡片": { type: "card", atk: 28, matk: 28, hp: 450 },
    "殭屍卡片": { type: "card", hp: 200, def: 4 },
    "邪骸戰士卡片": { type: "card", atk: 12, hit: 6 },
    "轉轉蛋卡片": { type: "card", flee: 8, hp: 160 },
    "殭屍龍卡片": { type: "card", atk: 22, hp: 320 },
    "畢帝特飛龍卡片": { type: "card", aspd: 0.04, flee: 8 },
    "獸人戰士卡片": { type: "card", atk: 16, def: 4 },
    "獸人女戰士卡片": { type: "card", atk: 18, hit: 5 },
    "獸人嬰兒卡片": { type: "card", flee: 7, hp: 160 },
    "獸人弓箭手卡片": { type: "card", atk: 19, hit: 10 },
    "獸人英雄卡片": { type: "card", atk: 52, hit: 20, hp: 1400 },
    "獸人腐屍卡片": { type: "card", atk: 18, hp: 240 },
    "邪骸獸人卡片": { type: "card", atk: 20, crit: 4 },
    "吸魂怪卡片": { type: "card", matk: 18, hit: 6 },
    "獸人酋長卡片": { type: "card", atk: 58, def: 18, hp: 1600 },
    "三葉蟲卡片": { type: "card", def: 6, hp: 180 },
    "霧林女妖卡片": { type: "card", matk: 20, flee: 7 },
    "犬妖弓箭手卡片": { type: "card", crit: 10, atk: 18 },
    "狂暴米洛斯卡片": { type: "card", atk: 32, hp: 350 },
    "闇神官卡片": { type: "card", matk: 28, hp: 280 },
    "海豹寶寶卡片": { type: "card", hit: 12, flee: 6 },
    "波利之王卡片": { type: "card", atk: 15, matk: 15, hp: 250 },
    "冰波利卡片": { type: "card", matk: 16, def: 5 },
    "安東尼卡片": { type: "card", flee: 18, crit: 8 },
    "鴞裊男爵卡片": { type: "card", matk: 26, crit: 6 },
    "石像怪卡片": { type: "card", atk: 24, hit: 12 },
    "惡魔之眼卡片": { type: "card", hit: 25, matk: 55 },
    "監視者卡片": { type: "card", def: 28, hp: 1200, matk: 50 },
    "慰勞者卡片": { type: "card", matk: 68, hp: 1000 },
    "執行者卡片": { type: "card", atk: 75, crit: 12 },
    "天怒天使卡片": { type: "card", atk: 80, matk: 80, hp: 1500 },
    "蘭特克力斯卡片": { type: "card", atk: 140, matk: 140, aspd: 0.1, hp: 4500 },
    "悲哀的阿爾基奧佩卡片": { type: "card", matk: 72, def: 20 },
    "絕望的阿爾基奧佩卡片": { type: "card", atk: 78, flee: 20 },
    "苦惱的阿爾基奧佩卡片": { type: "card", matk: 76, hit: 22 },
    "憎恨的阿爾基奧佩卡片": { type: "card", atk: 85, crit: 14 },
    "達納托斯的記憶卡片": { type: "card", atk: 165, crit: 22, hp: 5000 },
    "殭屍屠夫卡片": { type: "card", atk: 88, hp: 1800 },
    "女妖卡片": { type: "card", matk: 92, flee: 22 },
    "死靈法師卡片": { type: "card", matk: 105, hit: 25 },
    "墮落大神官卡片": { type: "card", matk: 185, hp: 5200 },
    "次元的物質型卡片": { type: "card", def: 35, hp: 2200 },
    "次元的精神型卡片": { type: "card", matk: 112, hit: 28 },
    "次元的人間型卡片": { type: "card", atk: 108, crit: 18 },
    "次元的天使型卡片": { type: "card", atk: 115, matk: 115, hp: 2000 },
    "魔王夢羅克卡片": { type: "card", atk: 195, matk: 195, crit: 25, hp: 6000 },
    "幻影岩石龜卡片": { type: "card", def: 40, hp: 2600 },
    "幻影風靈龜卡片": { type: "card", flee: 35, aspd: 0.08 },
    "幻影水靈龜卡片": { type: "card", matk: 120, def: 30 },
    "幻影火焰龜卡片": { type: "card", atk: 125, hp: 2500 },
    "幻影烏龜將軍卡片": { type: "card", atk: 215, crit: 25, hit: 35, hp: 6800 },
    "幻影獵蠅卡片": { type: "card", flee: 40, hit: 30 },
    "幻影螳螂卡片": { type: "card", atk: 135, crit: 18 },
    "幻影狂暴野豬卡片": { type: "card", atk: 140, hp: 3000 },
    "幻影小巴風特卡片": { type: "card", atk: 145, crit: 22, flee: 30 },
    "混沌巴風特卡片": { type: "card", atk: 240, crit: 30, hit: 40, hp: 7500 },
    "戰死者神官卡片": { type: "card", matk: 155, def: 38, hp: 3200 },
    "戰死者超魔導卡片": { type: "card", matk: 168, hit: 35 },
    "戰死者神射手卡片": { type: "card", atk: 162, crit: 26, hit: 38 },
    "戰死者十字刺客卡片": { type: "card", atk: 168, crit: 32, flee: 35 },
    "戰死者騎士領主卡片": { type: "card", atk: 175, hp: 3800 },
    "無名劍士賽依連卡片": { type: "card", atk: 265, def: 48, crit: 28, hp: 8500 },
    "古代監視者卡片": { type: "card", def: 45, hp: 3800, matk: 150 },
    "古代慰勞者卡片": { type: "card", matk: 180, hp: 3500 },
    "古代執行者卡片": { type: "card", atk: 188, crit: 25 },
    "古代天怒天使卡片": { type: "card", atk: 195, matk: 195, hp: 4000 },
    "墮落蘭特克力斯卡片": { type: "card", atk: 290, matk: 290, aspd: 0.14, hp: 9500 },
    "汚染幽靈弓箭手卡片": { type: "card", atk: 205, hit: 45 },
    "深淵幽靈劍士卡片": { type: "card", atk: 215, crit: 26 },
    "深淵卡利斯格卡片": { type: "card", def: 52, hp: 4500 },
    "汚染深淵騎士卡片": { type: "card", atk: 230, hp: 4800 },
    "汚染黑暗之王卡片": { type: "card", matk: 320, def: 55, hp: 11000 },
    "亡靈演奏家卡片": { type: "card", atk: 235, matk: 235, aspd: 0.12 },
    "慘叫的妖精卡片": { type: "card", matk: 245, flee: 45 },
    "血腥暗殺者卡片": { type: "card", atk: 255, crit: 35 },
    "死神之影卡片": { type: "card", atk: 265, matk: 265, hp: 5500 },
    "亡者之主迪斯卡片": { type: "card", atk: 360, matk: 360, crit: 35, hp: 14000 },
    "梅納海葵卡片": { type: "card", atk: 18, hit: 8 },
    "三頭龍卡片": { type: "card", def: 15, hp: 550 },
    "豹貓卡片": { type: "card", atk: 22, crit: 8 },
    "巡禮者卡片": { type: "card", atk: 20, hit: 14 },
    "鐘乳石巨石怪卡片": { type: "card", def: 16, hp: 600 },
    "妖仙女卡片": { type: "card", matk: 26, flee: 10 },
    "拉鍊熊卡片": { type: "card", atk: 35, hp: 400 },
    "舞獅卡片": { type: "card", atk: 28, def: 10 },
    "黑蛇王卡片": { type: "card", matk: 75, hit: 25, hp: 2000 },
    "忍蜥卡片": { type: "card", atk: 26, flee: 12 },
    "武士火槍兵卡片": { type: "card", atk: 34, hit: 15 },
    "怨靈武士卡片": { type: "card", atk: 95, crit: 20, hp: 2600 },
    "小惡魔卡片": { type: "card", atk: 28, matk: 28, crit: 6 },
    "狂暴邪骸士兵卡片": { type: "card", crit: 16, atk: 24 },
    "小丑卡片": { type: "card", atk: 32, matk: 32, flee: 14 },
    "假面鬼卡片": { type: "card", matk: 36, crit: 8 },
    "無頭騎士卡片": { type: "card", atk: 44, def: 14 },
    "死靈騎士卡片": { type: "card", atk: 110, def: 28, hp: 3200 },
    "土精卡片": { type: "card", def: 14, hp: 480 },
    "虎人卡片": { type: "card", atk: 32, crit: 10 },
    "白素貞卡片": { type: "card", matk: 95, hp: 2800 },
    "邪惡向日葵卡片": { type: "card", matk: 28, hit: 12 },
    "羊羹卡片": { type: "card", def: 16, hp: 650 },
    "鳥人哈比卡片": { type: "card", matk: 36, flee: 12 },
    "獅鷲獸卡片": { type: "card", atk: 58, crit: 14, flee: 18 },
    "廢氣魔卡片": { type: "card", def: 20, hp: 700 },
    "諾博斯卡片": { type: "card", atk: 45, crit: 10 },
    "溫古力安特卡片": { type: "card", atk: 52, def: 18 },
    "RSX-0806卡片": { type: "card", atk: 125, def: 32, hp: 4200 },
    "迪靡克卡片": { type: "card", atk: 68, matk: 68, hit: 20 },
    "貝思波卡片": { type: "card", matk: 165, crit: 25, hit: 35, hp: 5500 },
    "小雪獸卡片": { type: "card", matk: 26, hit: 10 },
    "雪怪卡片": { type: "card", def: 18, hp: 750 },
    "冰泰坦卡片": { type: "card", def: 22, hp: 900 },
    "冰暴騎士卡片": { type: "card", atk: 90, matk: 90, crit: 18, hp: 3200 },
    "凡貝爾克卡片": { type: "card", atk: 48, crit: 12 },
    "伊希拉卡片": { type: "card", matk: 52, crit: 12 },
    "霍德雷姆林卡片": { type: "card", atk: 45, matk: 45, def: 15 },
    "齊爾-D-01卡片": { type: "card", atk: 135, matk: 135, aspd: 0.12, hp: 4800 },
    "貝勒斯卡片": { type: "card", atk: 58, hp: 1400 },
    "黃金貝勒斯卡片": { type: "card", atk: 75, crit: 15, hp: 2000 },
    "地獄貴賓犬卡片": { type: "card", atk: 118, crit: 20 },
    "別西卜卡片": { type: "card", matk: 225, aspd: 0.15, hp: 7200 },
    "魔神使徒卡片": { type: "card", atk: 245, matk: 245, hp: 5000 },
    "絕望之神夢羅克卡片": { type: "card", atk: 390, matk: 390, crit: 40, hp: 16000 },
    "芭芭雅卡卡片": { type: "card", matk: 38, def: 10 },
    "烏賊魔卡片": { type: "card", atk: 42, hp: 850 },
    "波伊塔塔卡片": { type: "card", atk: 115, matk: 115, hp: 3800 },
    "食人魚卡片": { type: "card", atk: 44, crit: 12 },
    "無頭騾卡片": { type: "card", matk: 48, flee: 15 },
    "庫拉卡卡片": { type: "card", atk: 55, hit: 20 },
    "博依塔塔卡片": { type: "card", atk: 145, crit: 20, hp: 4500 },
    "小花園蟲卡片": { type: "card", atk: 88, crit: 18 },
    "安格拉螳螂卡片": { type: "card", atk: 96, crit: 22 },
    "失落之龍卡片": { type: "card", atk: 180, matk: 180, crit: 25, hp: 6200 },
    "獨角甲蟲卡片": { type: "card", def: 32, hp: 2000 },
    "鹿角甲蟲卡片": { type: "card", atk: 112, def: 28 },
    "女王甲蟲卡片": { type: "card", atk: 210, def: 45, hp: 7800 },
    "星界魔導士卡片": { type: "card", matk: 270, hit: 45 },
    "星界劍士卡片": { type: "card", atk: 275, crit: 35 },
    "星界之王納格法爾卡片": { type: "card", atk: 420, matk: 420, crit: 45, hp: 18000 },
    "金屬波利卡片": { type: "card", def: 12, hp: 350 },
    "狸貓卡片": { type: "card", flee: 15, crit: 5 },
    "魔羌卡片": { type: "card", atk: 16, flee: 8 },
    "微風卡片": { type: "card", atk: 22, flee: 12 },
    "岩石龜卡片": { type: "card", def: 16, hp: 500 },
    "風靈龜卡片": { type: "card", flee: 14, crit: 6 },
    "烏龜將軍卡片": { type: "card", atk: 68, crit: 15, hit: 20, hp: 2000 },
    "憤怒妖道卡片": { type: "card", matk: 108, crit: 16 },
    "憤怒鬼女卡片": { type: "card", matk: 112, hp: 2200 },
    "憤怒九尾狐卡片": { type: "card", flee: 35, crit: 20 },
    "憤怒月夜貓卡片": { type: "card", flee: 50, aspd: 0.14, hp: 6500 },
    "憤怒雪怪卡片": { type: "card", def: 42, hp: 2800 },
    "憤怒冰泰坦卡片": { type: "card", def: 48, hp: 3200 },
    "覺醒冰暴騎士卡片": { type: "card", atk: 235, matk: 235, crit: 28, hp: 8200 },
    "毀滅夢羅克幼體卡片": { type: "card", atk: 310, matk: 310, crit: 32, hp: 10500 },
    "伍坦彈弓手卡片": { type: "card", atk: 18, hit: 10 },
    "伍坦戰士卡片": { type: "card", atk: 22, def: 6 },
    "森林妖精卡片": { type: "card", matk: 22, flee: 10 },
    "機械人卡片": { type: "card", atk: 44, def: 14 },
    "邪惡泰迪熊卡片": { type: "card", atk: 115, crit: 18 },
    "閃亮泰迪熊卡片": { type: "card", atk: 225, crit: 28, hp: 7600 },
    "甜美夢魘卡片": { type: "card", matk: 135, flee: 30 },
    "德古拉伯爵卡片": { type: "card", atk: 245, matk: 245, hp: 8800 },
    "深淵蛇神衛士卡片": { type: "card", atk: 295, def: 58, hp: 6200 },
    "耶夢加得卡片": { type: "card", atk: 460, matk: 460, crit: 48, hp: 20000 }
    };



    try {
    const slotMap = { rHand: "weapon", lHand: "shield", headTop: "head_top", headMid: "head_mid", headLow: "head_low", armor: "armor", garment: "garment", shoes: "shoes", acc: "acc" };
    if (typeof EQ_DB !== "undefined") {
    for (const name in NEW_EQUIPS) {
    if (!EQ_DB.some(function (e) { return e.name === name; })) {
    const it = NEW_EQUIPS[name];
    EQ_DB.push({ id: "ex_" + name, name: name, slot: slotMap[it.slot] || "weapon", hand: it.twoHand ? "2h" : "1h", atk: it.atk || 0, matk: it.matk || 0, def: it.def || 0, mdef: it.mdef || 0, hit: it.hit || 0, flee: it.flee || 0, crit: it.crit || 0, hp: it.hp || 0, sp: it.sp || 0, slots: it.slots || 1 });
    }
    }
    for (const name in NORMAL_EQUIPS) {
    if (!EQ_DB.some(function (e) { return e.name === name; })) {
    const it = NORMAL_EQUIPS[name];
    EQ_DB.push({ id: "norm_" + name, name: name, slot: slotMap[it.slot] || "weapon", hand: it.twoHand ? "2h" : "1h", atk: it.atk || 0, matk: it.matk || 0, def: it.def || 0, mdef: it.mdef || 0, hit: it.hit || 0, flee: it.flee || 0, crit: it.crit || 0, hp: it.hp || 0, sp: it.sp || 0, slots: it.slots || 1 });
    }
    }
    }
      if (typeof CARD_DB !== "undefined") {
    // ==================== 正版 RO Online 卡片部位與真實效果資料庫 ====================
    const OFFICIAL_RO_CARDS = {
      // --- 武器卡 (weapon) ---
      "波利卡片": { target: "armor", def: 2, crit: 1, desc: "鎧甲卡: LUK+2, 完全迴避+1 (原版波利卡)" },
      "小波利卡片": { target: "weapon", atk: 1, hit: 1, desc: "武器卡: ATK+1, HIT+1 (原版小波利卡)" },
      "小雞卡片": { target: "weapon", atk: 1, crit: 1, desc: "武器卡: LUK+1, ATK+1 (原版小雞卡)" },
      "瘋兔卡片": { target: "weapon", atk: 2, crit: 1, desc: "武器卡: LUK+1, 完全迴避+1 (原版瘋兔卡)" },
      "土波利卡片": { target: "weapon", atk: 5, hit: 3, desc: "武器卡: ATK+5, HIT+3 (原版土波利卡)" },
      "蝗蟲卡片": { target: "weapon", atk: 4, hit: 1, desc: "武器卡: DEX+1, ATK+3 (原版蝗蟲卡)" },
      "搖滾蝗蟲卡片": { target: "weapon", atk: 7, hit: 1, desc: "武器卡: DEX+1, ATK+5 (原版搖滾蝗蟲卡)" },
      "浮勒盜蟲卡片": { target: "weapon", flee: 2, aspd: 0.01, desc: "武器卡: AGI+1, FLEE+1 (原版浮勒盜蟲卡)" },
      "青蛇卡片": { target: "weapon", atk: 5, statusProc: "poison", desc: "武器卡: 物理攻擊時 5% 機率使敵人中毒, ATK+5 (原版青蛇卡)" },
      "海葵卡片": { target: "weapon", raceDemiHuman: 0.20, desc: "武器卡: 對人形系敵人物理傷害+20% (原版海葵卡)" },
      "螃蟹卡片": { target: "weapon", atk: 5, elemWater: 0.20, desc: "武器卡: 對水屬性敵人物理傷害+20%, ATK+5 (原版螃蟹卡)" },
      "貝殼魔靈卡片": { target: "weapon", atk: 5, elemFire: 0.20, desc: "武器卡: 對火屬性敵人物理傷害+20%, ATK+5 (原版貝殼魔靈卡)" },
      "邪骸戰士卡片": { target: "weapon", atk: 10, statusProc: "stun", desc: "武器卡: 物理攻擊時 5% 機率使敵人暈眩, ATK+10 (原版邪骸戰士卡)" },
      "邪骸士兵卡片": { target: "weapon", crit: 9, desc: "武器卡: 暴擊率 CRIT+9% (原版邪骸士兵卡)" },
      "邪骸弓箭手卡片": { target: "weapon", rangedPct: 0.10, desc: "武器卡: 遠距離物理攻擊傷害+10% (原版邪骸弓箭手卡)" },
      "邪骸礦工卡片": { target: "weapon", atk: 5, sizeMed: 0.15, desc: "武器卡: ATK+5, 對中型體型魔物物理傷害+15% (原版邪骸礦工卡)" },
      "沙漠之狼卡片": { target: "weapon", atk: 5, sizeSmall: 0.15, desc: "武器卡: ATK+5, 對小型體型魔物物理傷害+15% (原版沙漠之狼卡)" },
      "米洛斯卡片": { target: "weapon", atk: 5, sizeLarge: 0.15, desc: "武器卡: ATK+5, 對大型體型魔物物理傷害+15% (原版米洛斯卡)" },
      "狂暴米洛斯卡片": { target: "weapon", atk: 15, raceBrute: 0.20, desc: "武器卡: 對動物系魔物物理傷害+20%, ATK+15 (原版狂暴米洛斯卡)" },
      "黑蛇卡片": { target: "weapon", hit: 5, doubleAtkLv1: true, desc: "武器卡: 普攻可發動《二刀連擊 Lv.1》, HIT+5 (原版黑蛇卡)" },
      "木乃伊卡片": { target: "weapon", hit: 20, desc: "武器卡: 命中率 HIT+20 (原版木乃伊卡)" },
      "噬人花卡片": { target: "weapon", atk: 5, raceFish: 0.20, desc: "武器卡: 對魚貝系魔物物理傷害+20%, ATK+5 (原版噬人花卡)" },
      "紅蝙蝠卡片": { target: "weapon", atk: 5, elemWind: 0.20, desc: "武器卡: 對風屬性魔物物理傷害+20%, ATK+5 (原版紅蝙蝠卡)" },
      "吸血蝙蝠卡片": { target: "weapon", atk: 5, elemShadow: 0.20, desc: "武器卡: 對暗屬性魔物物理傷害+20%, ATK+5 (原版吸血蝙蝠卡)" },
      "水母卡片": { target: "weapon", atk: 5, statusProc: "freeze", desc: "武器卡: 物理攻擊時 5% 機率凍結敵人, ATK+5 (原版水母卡)" },
      "魔鍋蛋卡片": { target: "weapon", atk: 5, statusProc: "curse", desc: "武器卡: 物理攻擊時 5% 機率使敵人陷入詛咒狀態(降攻25%), ATK+5 (原版魔鍋蛋卡)" },
      "三葉蟲卡片": { target: "weapon", atk: 5, elemNeutral: 0.20, desc: "武器卡: 對無屬性魔物物理傷害+20%, ATK+5 (原版三葉蟲卡)" },
      "基爾瑟卡片": { target: "weapon", atk: 5, racePlant: 0.20, desc: "武器卡: 對植物系魔物物理傷害+20%, ATK+5 (原版基爾瑟卡)" },
      "拉鍊熊卡片": { target: "weapon", atk: 30, desc: "武器卡: ATK+30 (每次攻擊消耗少許SP，原版拉鍊熊卡)" },
      "聖誕波利卡片": { target: "weapon", atk: 5, elemShadow: 0.20, desc: "武器卡: 對暗屬性魔物物理傷害+20%, ATK+5 (原版聖誕波利卡)" },
      "蠍子卡片": { target: "weapon", atk: 5, racePlant: 0.20, desc: "武器卡: 對植物系魔物物理傷害+20%, ATK+5 (原版蠍子卡)" },
      "獸人腐屍卡片": { target: "weapon", atk: 5, elemUndead: 0.20, desc: "武器卡: 對不死屬性魔物物理傷害+20%, ATK+5 (原版獸人腐屍卡)" },
      "邪骸獸人卡片": { target: "weapon", atk: 5, elemHoly: 0.20, desc: "武器卡: 對聖屬性魔物物理傷害+20%, ATK+5 (原版邪骸獸人卡)" },
      "彩蝶精靈卡片": { target: "weapon", atk: 5, raceInsect: 0.20, desc: "武器卡: 對昆蟲系魔物物理傷害+20%, ATK+5 (原版彩蝶精靈卡)" },
      "卡浩卡片": { target: "weapon", atk: 5, elemEarth: 0.20, desc: "武器卡: 對地屬性魔物物理傷害+20%, ATK+5 (原版卡浩卡)" },
      "邪骸浪人卡片": { target: "weapon", autoIntimidate: true, atk: 15, desc: "武器卡: 物理攻擊時機率自動念咒《脅持 Lv.1》 (原版邪骸浪人卡)" },
      "深淵騎士卡片": { target: "weapon", bossDmgPct: 0.25, desc: "武器卡: 對 BOSS 級魔物物理傷害+25% (原版深淵騎士卡)" },
      "海盜之王卡片": { target: "weapon", ignoreSize: true, desc: "武器卡: 無視武器對大/中/小體型的傷害懲罰 (原版海盜之王卡)" },
      "卡拉特小丑卡片": { target: "head_top", matk: 12, sp: 150, desc: "頭飾卡: INT+2, 頭飾精煉+9以上時 MaxSP+150 (原版卡拉特小丑卡)" },
      "死靈卡片": { target: "weapon", aspd: 0.08, desc: "武器卡: 攻擊速度大幅提升 (攻速間隔 -0.08s，原版死靈卡)" },
      "德古拉男爵卡片": { target: "weapon", spDrain: true, atk: 20, desc: "武器卡: 攻擊時機率將傷害轉化為 SP 吸收 (原版德古拉男爵卡)" },
      "巴風特卡片": { target: "weapon", hit: -10, splashAoe: true, atk: 30, desc: "武器卡: HIT-10, 普攻擴散造成周圍範圍傷害 (原版巴風特卡)" },
      "烏龜將軍卡片": { target: "weapon", allDmgPct: 0.20, autoMagnum: true, desc: "武器卡: 全物理傷害+20%, 攻擊時機率發動《怒爆 Lv.10》 (原版烏龜將軍卡)" },
      "蘭特克力斯卡片": { target: "weapon", allDmgPct: 0.10, autoDispel: true, atk: 40, desc: "武器卡: 全物理傷害+10%, 武器永不損壞, 攻擊機率發動《魔法效果解除》 (原版蘭特克力斯卡)" },
      "白素貞卡片": { target: "head_top", healPct: 0.30, matk: 20, desc: "頭飾卡: 治癒術・光耀之堂・藥水投擲恢復量+30% (原版白素貞卡)" },
      "黑蛇王卡片": { target: "head_top", matk: 25, spRegenPct: 0.15, desc: "頭飾卡: INT+3, SP自然恢復力+15%, 免疫黑暗與詛咒狀態 (原版黑蛇王卡)" },
      "怨靈武士卡片": { target: "weapon", ignoreDef: true, atk: 35, desc: "武器卡: 無視一般魔物防禦力 (HP自然恢復停止，原版怨靈武士卡)" },
      "死靈騎士卡片": { target: "weapon", atk: 25, autoComa: true, desc: "武器卡: 攻擊時機率使一般魔物瀕死, 暈眩/出血機率提升 (原版死靈騎士卡)" },
      "魔劍士 達納托斯的記憶卡片": { target: "weapon", defToAtk: true, atk: 40, desc: "武器卡: 依目標防禦力追加高倍率破甲傷害 (自身DEF/FLEE下降，原版魔劍士卡)" },
      "達納托斯的記憶卡片": { target: "weapon", defToAtk: true, atk: 40, desc: "武器卡: 依目標防禦力追加高倍率破甲傷害 (原版魔劍士卡)" },
      "別西卜卡片": { target: "acc", castReduce: 0.30, matk: 35, desc: "飾品卡: 變動詠唱時間減少 30% (原版別西卜卡)" },
      "伊夫利特卡片": { target: "acc", atk: 45, crit: 10, hit: 15, desc: "飾品卡: 依 Job 等級提升 ATK/CRIT/HIT, 受擊機率發動《地震連擊》 (原版伊夫利特卡)" },
      "RSX-0806卡片": { target: "armor", def: 15, hp: 500, desc: "鎧甲卡: VIT+3, 鎧甲永不損壞且不會被擊退 (原版RSX-0806卡)" },
      "迪塔勒泰晤勒卡片": { target: "armor", mdef: 20, hp: 1000, desc: "鎧甲卡: 免疫冰凍狀態, 受魔法攻擊機率發動《地屬性領域》 (原版迪塔勒泰晤勒卡)" },
      "墮落大神官卡片": { target: "shoes", matk: 60, magicPct: 0.10, desc: "鞋子卡: MATK+10%, 對人形與天使系魔法傷害+50% (MaxSP-50%，原版墮落大神官卡)" },
      "魔王夢羅克卡片": { target: "armor", atk: 60, matk: 60, desc: "鎧甲卡: ATK+10%, MATK+10%, 免疫石化狀態 (原版魔王夢羅克卡)" },
      "絕望之神夢羅克卡片": { target: "armor", atk: 90, matk: 90, crit: 15, desc: "鎧甲卡: ATK+15%, MATK+15%, 暴擊傷害+15% (原版絕望之神夢羅克卡)" },

      // --- 盾牌卡 (shield) ---
      "盜蟲卵卡片": { target: "shield", hp: 400, desc: "盾牌卡: MaxHP+400 (原版盜蟲卵卡)" },
      "羅達蛙卡片": { target: "armor", hp: 400, sp: 50, desc: "鎧甲卡: MaxHP+400, MaxSP+50 (原版羅達蛙卡)" },
      "突變蛙卡片": { target: "shield", resDemiHuman: 0.30, desc: "盾牌卡: 受到人形系魔物傷害減少 30% (原版突變蛙卡)" },
      "大腳熊卡片": { target: "shield", resInsect: 0.30, desc: "盾牌卡: 受到昆蟲系魔物傷害減少 30% (原版大腳熊卡)" },
      "獸人戰士卡片": { target: "shield", resBrute: 0.30, desc: "盾牌卡: 受到動物系魔物傷害減少 30% (原版獸人戰士卡)" },
      "獸人女戰士卡片": { target: "weapon", raceOrc: 0.30, desc: "武器卡: 對獸人系魔物物理傷害+30% (獸人英雄/酋長除外，原版獸人女戰士卡)" },
      "卡利斯格卡片": { target: "shield", resDemon: 0.30, desc: "盾牌卡: 受到惡魔系魔物傷害減少 30% (原版卡利斯格卡)" },
      "深淵卡利斯格卡片": { target: "shield", resDemon: 0.30, def: 20, desc: "盾牌卡: 受到惡魔系魔物傷害減少 30%, DEF+20" },
      "愛麗絲女僕卡片": { target: "shield", resBoss: 0.40, desc: "盾牌卡: 受到 BOSS 級魔物傷害減少 40% (一般魔物+40%，原版愛麗絲女僕卡)" },
      "黃金蟲卡片": { target: "shield", magicImmune: true, def: 25, desc: "盾牌卡: 無效化所有敵方魔法攻擊 (SP消耗+100%，原版黃金蟲卡)" },
      "梅納海葵卡片": { target: "shield", resFormless: 0.30, desc: "盾牌卡: 受到無形系魔物傷害減少 30% (原版梅納海葵卡)" },
      "三頭龍卡片": { target: "shield", resDragon: 0.30, desc: "盾牌卡: 受到龍族魔物傷害減少 30% (原版三頭龍卡)" },
      "鐘乳石巨石怪卡片": { target: "head_top", def: 5, desc: "頭飾卡: 暈眩抗性+20%, DEF+5 (原版鐘乳石巨石怪卡)" },
      "火焰龜卡片": { target: "weapon", crit: 5, atk: 15, critDmgPct: 0.10, desc: "武器卡: 暴擊傷害+10%, CRIT+5 (原版火焰龜卡)" },
      "監視者卡片": { target: "shield", resAngel: 0.30, mdef: 15, desc: "盾牌卡: 受到天使系魔物傷害減少 30%, MDEF+15" },

      // --- 鎧甲卡 (armor) ---
      "蟲蛹卡片": { target: "armor", hp: 700, desc: "鎧甲卡: MaxHP+700 (原版蟲蛹卡)" },
      "大嘴鳥卡片": { target: "armor", hpPct: 0.10, hp: 500, desc: "鎧甲卡: MaxHP+10% (原版大嘴鳥卡)" },
      "盜蟲卡片": { target: "armor", flee: 2, aspd: 0.01, desc: "鎧甲卡: AGI+1, 迴避微幅提升 (原版盜蟲卡)" },
      "沙漠幼狼卡片": { target: "armor", matk: 4, sp: 30, desc: "鎧甲卡: INT+1, MaxSP+30 (原版沙漠幼狼卡)" },
      "摩卡卡片": { target: "armor", hp: 300, hpRegen: 5, desc: "鎧甲卡: MaxHP+300, HP自然恢復力+50% (原版摩卡卡)" },
      "幽靈波利卡片": { target: "armor", elemGhostArmor: true, def: 10, desc: "鎧甲卡: 賦予鎧甲念屬性 (大幅減免無屬性物理傷害，原版幽靈波利卡)" },
      "馬克卡片": { target: "armor", freezeImmune: true, mdef: 5, desc: "鎧甲卡: 絕對不會陷入冰凍狀態, 水屬性抗性+5% (原版馬克卡)" },
      "帕莎納卡片": { target: "armor", def: 5, resFire: 0.25, desc: "鎧甲卡: 賦予鎧甲火屬性 (火屬性減傷，原版帕莎納卡)" },
      "異變魚卡片": { target: "armor", def: 5, resWater: 0.25, desc: "鎧甲卡: 賦予鎧甲水屬性 (水屬性減傷，原版異變魚卡)" },
      "水靈龜卡片": { target: "armor", def: 8, hp: 300, desc: "鎧甲卡: 鎧甲賦予水屬性防禦強化, MaxHP+300 (原版水靈龜卡)" },
      "土人卡片": { target: "armor", def: 5, resEarth: 0.25, desc: "鎧甲卡: 賦予鎧甲地屬性 (地屬性減傷，原版土人卡)" },
      "巫婆卡片": { target: "armor", mdef: 5, resShadow: 0.25, desc: "鎧甲卡: 賦予鎧甲暗屬性 (暗屬性與不死屬性減傷，原版巫婆卡)" },
      "闇神官卡片": { target: "armor", mdef: 5, resUndead: 0.25, desc: "鎧甲卡: 賦予鎧甲不死屬性 (免疫冰凍與石化，原版闇神官卡)" },
      "古鐘魔卡片": { target: "armor", autoGuardProc: true, def: 8, desc: "鎧甲卡: 受到物理傷害時有機率自動念咒《自動防禦 Lv.3》 (原版古鐘魔卡)" },
      "虎蜥人卡片": { target: "armor", autoConcProc: true, atk: 8, desc: "鎧甲卡: 受到物理傷害時有機率自動念咒《心神凝聚 Lv.1》 (原版虎蜥人卡)" },
      "塔奧群卡卡片": { target: "armor", hpPct: 1.00, def: -25, mdef: -25, desc: "鎧甲卡: MaxHP+100% (DEF-50, MDEF-50，原版塔奧群卡卡)" },
      "卡崙卡片": { target: "armor", autoFreezeHit: true, def: 12, hp: 500, desc: "鎧甲卡: 受到物理攻擊時有 50% 機率使敵人陷入冰凍狀態 (原版卡崙卡)" },

      // --- 披肩卡 (garment) ---
      "禿鷹卡片": { target: "garment", hit: 10, flee: 3, desc: "披肩卡: 命中率 HIT+10, FLEE+3 (原版禿鷹卡)" },
      "白幽靈卡片": { target: "garment", flee: 20, desc: "披肩卡: 迴避率 FLEE+20 (受到念屬性傷害+50%，原版白幽靈卡)" },
      "九尾狐卡片": { target: "garment", flee: 8, def: 4, desc: "披肩卡: AGI+2 (精煉+9以上時 FLEE+20，原版九尾狐卡)" },
      "巴風特.Jr卡片": { target: "garment", flee: 6, crit: 3, desc: "披肩卡: AGI+3, 暴擊率 CRIT+1~3% (原版巴風特.Jr卡)" },
      "小巴風特卡片": { target: "garment", flee: 6, crit: 3, desc: "披肩卡: AGI+3, 暴擊率 CRIT+3% (原版小巴風特卡)" },
      "鳥人哈比卡片": { target: "garment", def: 5, napalmBoost: 0.50, desc: "披肩卡: 無屬性耐性+15%, 《心靈爆破》《念力連擊》傷害+50% (原版鳥人哈比卡)" },
"獅鷲獸卡片": { target: "garment", flee: 5, crit: 7, desc: "披肩卡: FLEE+2, 暴擊率 CRIT+7% (原版獅鷲獸卡)" },
"惡靈卡片": { target: "garment", def: 5, mdef: 5, desc: "披肩卡: 無屬性減傷+15%, 受擊機率觸發《光獵》 (原版惡靈卡)" },
"迷幻之王卡片": { target: "garment", matk: 30, flee: 10, desc: "披肩卡: 變動詠唱時間-10%, 搭配黑暗之王卡詠唱再-20% (原版迷幻之王卡)" },
"獸人嬰兒卡片": { target: "garment", flee: 15, resNeutral: 0.15, desc: "披肩卡: 無屬性耐性+10%, FLEE+10 (精煉+9以上再加倍，原版獸人嬰兒卡)" },
"幽靈劍士卡片": { target: "garment", resNeutral: 0.20, def: 10, desc: "披肩卡: 受到無屬性物理攻擊傷害減少 20% (原版幽靈劍士卡)" },
// --- 鞋子卡 (shoes) ---
"綠棉蟲卡片": { target: "shoes", hp: 100, def: 2, desc: "鞋子卡: VIT+1, MaxHP+100 (原版綠棉蟲卡)" },
"野豬卡片": { target: "shoes", hp: 100, def: 2, desc: "鞋子卡: VIT+1, MaxHP+100 (原版野豬卡)" },
"小野豬卡片": { target: "shoes", hp: 80, def: 1, desc: "鞋子卡: VIT+1, MaxHP+80 (原版小野豬卡)" },
"殭屍卡片": { target: "shoes", hpRegen: 8, hp: 100, desc: "鞋子卡: HP自然恢復力+20%, MaxHP+100 (原版殭屍卡)" },
"腐屍卡片": { target: "shoes", hpRegen: 10, hp: 120, desc: "鞋子卡: HP自然恢復力+20% (原版腐屍卡)" },
"轉轉蛋卡片": { target: "shoes", flee: 4, spRegen: 6, desc: "鞋子卡: AGI+2, SP自然恢復力+15% (原版轉轉蛋卡)" },
"鬼女卡片": { target: "shoes", spPct: 0.15, spRegen: 3, desc: "鞋子卡: MaxSP+15%, SP自然恢復力+3% (原版鬼女卡)" },
"黑狐卡片": { target: "shoes", flee: 3, hpPct: 0.10, hp: 300, desc: "鞋子卡: AGI+1, MaxHP+10% (原版黑狐卡)" },
"木乃伊犬卡片": { target: "shoes", hpPct: 0.08, spPct: 0.08, hp: 250, desc: "鞋子卡: MaxHP+8%, MaxSP+8% (原版木乃伊犬卡)" },
"殭屍龍卡片": { target: "shoes", hpPct: 0.10, spPct: 0.10, hp: 350, desc: "鞋子卡: MaxHP+10%, MaxSP+10% (轉生且精煉+9以上恢復力再+15%，原版殭屍龍卡)" },
"狂暴殭屍卡片": { target: "shoes", hpRegen: 15, hp: 250, desc: "鞋子卡: HP自然恢復力+50%, MaxHP+250 (原版狂暴殭屍卡)" },
"邪骸戰俘卡片": { target: "shoes", hp: 300, atk: 10, desc: "鞋子卡: 搭配狂暴殭屍卡 MaxHP/SP+20%, MaxHP+300 (原版邪骸戰俘卡)" },
"雪熊卡片": { target: "shoes", hp: 200, def: 4, desc: "鞋子卡: 對不死系物理傷害+10%, MaxHP+200 (原版雪熊卡)" },
"月夜貓卡片": { target: "shoes", flee: 15, aspd: 0.05, desc: "鞋子卡: 移動與攻擊速度永久大幅提升 (原版月夜貓卡)" },
"俄塞里斯卡片": { target: "shoes", hpPct: 0.25, spPct: 0.25, hp: 1000, desc: "鞋子卡: 復活時 HP/SP 全滿恢復, MaxHP/SP+25% (原版俄塞里斯卡)" },
"阿蒙拉卡片": { target: "shoes", atk: 25, matk: 25, def: 10, mdef: 10, desc: "鞋子卡: 全素質+1, 受擊機率自動發動《霸邪之陣 Lv.10》 (原版阿蒙拉卡)" },
"黑暗之王卡片": { target: "shoes", hpPct: 0.20, spPct: 0.20, autoMeteor: true, desc: "鞋子卡: MaxHP/SP+20%, 受物理攻擊機率自動念咒《隕石術 Lv.5》 (原版黑暗之王卡)" },
// --- 頭飾卡 (head_top) ---
"樹精卡片": { target: "head_top", sp: 80, desc: "頭飾卡: MaxSP+80 (原版樹精卡)" },
"長老樹精卡片": { target: "head_top", matk: 8, sp: 40, desc: "頭飾卡: INT+2 (原版長老樹精卡)" },
"蜂兵卡片": { target: "head_top", atk: 6, desc: "頭飾卡: STR+1, ATK+3 (原版蜂兵卡)" },
"小惡魔卡片": { target: "head_top", atk: 9, desc: "頭飾卡: STR+1, ATK+3, 免疫黑暗 (原版小惡魔卡)" },
"魔菇卡片": { target: "head_top", def: 2, desc: "頭飾卡: 毒屬性耐性+30%, DEF+2 (原版魔菇卡)" },
"毒魔菇卡片": { target: "head_top", atk: 4, def: 2, desc: "頭飾卡: 受到物理攻擊機率使敵人中毒, STR+1 (原版毒魔菇卡)" },
"馬丁卡片": { target: "head_top", flee: 3, desc: "頭飾卡: 黑暗抗性+20%, AGI+1 (原版馬丁卡)" },
"夢魘卡片": { target: "head_top", flee: 3, aspd: 0.01, desc: "頭飾卡: 免疫睡眠狀態, AGI+1 (原版夢魘卡)" },
"甜美夢魘卡片": { target: "head_top", flee: 10, matk: 25, desc: "頭飾卡: 免疫睡眠, AGI+3, 魔法傷害提升 (原版甜美夢魘卡)" },
"飛行魔書卡片": { target: "head_top", matk: 12, sp: 60, desc: "頭飾卡: INT+2, 精煉+9以上時 MATK+15 (原版飛行魔書卡)" },
"獸人英雄卡片": { target: "head_top", stunImmune: true, def: 8, hp: 500, desc: "頭飾卡: 免疫暈眩狀態, VIT+3 (原版獸人英雄卡)" },
"法老王卡片": { target: "head_top", spCostReduce: 0.30, matk: 20, desc: "頭飾卡: 所有技能 SP 消耗減少 30% (原版法老王卡)" },
"齊爾-D-01卡片": { target: "head_top", aspd: 0.12, matk: 35, desc: "頭飾卡: 技能後延遲減少 30% (攻速大幅提升，原版齊爾卡)" },
"貝思波卡片": { target: "head_top", matk: 45, hit: 15, desc: "頭飾卡: DEX+2, 無視 BOSS 魔物 30% 魔法防禦力 (原版貝思波卡)" },
"雙子星-S58卡片": { target: "head_top", stunImmune: true, freezeImmune: true, def: 15, desc: "頭飾卡: 免疫石化/睡眠/暈眩/冰凍抗性大幅提升 (原版雙子星卡)" },
"凱特莉娜卡片": { target: "head_top", matk: 35, castReduce: 0.15, desc: "頭飾卡: 依精煉值縮短變動詠唱時間, MATK+35 (原版凱特莉娜卡)" },
"賽依連卡片": { target: "head_top", atk: 35, def: 10, desc: "頭飾卡: STR+6 (原版賽依連卡)" },
"賽依連MVP卡片": { target: "head_top", atk: 80, crit: 15, hp: 2500, desc: "頭飾卡: 可使用《狂怒之槍 Lv.1》, STR+15, MaxHP+2500 (原版賽依連MVP卡)" },
// --- 飾品卡 (acc) ---
"溜溜猴卡片": { target: "acc", flee: 3, crit: 2, desc: "飾品卡: AGI+1, 完全迴避+1 (原版溜溜猴卡)" },
"庫克雷卡片": { target: "acc", flee: 4, aspd: 0.02, desc: "飾品卡: AGI+2 (原版庫克雷卡)" },
"克瑞米卡片": { target: "acc", flee: 5, desc: "飾品卡: 可使用《瞬間移動》, FLEE+5 (原版克瑞米卡)" },
"狸貓卡片": { target: "acc", flee: 6, crit: 2, desc: "飾品卡: 可使用《隱匿》, 完全迴避+1, FLEE+5 (原版狸貓卡)" },
"傑洛米卡片": { target: "acc", hit: 6, atk: 6, desc: "飾品卡: DEX+3 (原版傑洛米卡)" },
"白鼠卡片": { target: "acc", crit: 3, desc: "飾品卡: 物理攻擊時機率使敵人中毒, CRIT+3 (原版白鼠卡)" },
"海星卡片": { target: "acc", hp: 100, mdef: 2, desc: "飾品卡: MaxHP+100, MDEF+2 (原版海星卡)" },
"人魚卡片": { target: "acc", sp: 60, mdef: 3, desc: "飾品卡: MaxSP+60, 睡眠抗性+50% (原版人魚卡)" },
"大嘴烏賊卡片": { target: "acc", hit: 8, flee: 5, desc: "飾品卡: 黑暗抗性+50%, HIT+8 (原版大嘴烏賊卡)" },
"烏賊卡片": { target: "acc", hit: 6, flee: 4, desc: "飾品卡: 致盲抗性+30%, HIT+6 (原版烏賊卡)" },
"劍魚卡片": { target: "armor", matk: 10, uninterruptible: true, desc: "鎧甲卡: 詠唱不會被敵人攻擊中斷 (詠唱時間+25%，原版劍魚卡)" },
"妖道卡片": { target: "acc", autoBashProc: true, atk: 5, desc: "飾品卡: 物理攻擊時有機率自動念咒《狂擊 Lv.1》 (受到殭屍系傷害+100%，原版妖道卡)" },
"鬼火卡片": { target: "acc", matk: 8, desc: "飾品卡: 可使用《火狩 Lv.1》 (原版鬼火卡)" },
"邪骸海盜卡片": { target: "acc", atk: 8, desc: "飾品卡: 可使用《低價買進 Lv.5》, ATK+8 (原版邪骸海盜卡)" },
"公盜蟲卡片": { target: "acc", aspd: 0.03, flee: 4, desc: "飾品卡: AGI+2, 攻速提升 (原版公盜蟲卡)" },
"母盜蟲卡片": { target: "acc", flee: 5, hit: 4, desc: "飾品卡: AGI+1, FLEE+5 (原版母盜蟲卡)" },
"大盜蟲卡片": { target: "acc", aspd: 0.03, flee: 5, desc: "飾品卡: AGI+2, FLEE+5 (原版大盜蟲卡)" },
"捲甲蟲卡片": { target: "acc", def: 4, hp: 120, desc: "飾品卡: VIT+2, DEF+3 (原版捲甲蟲卡)" },
"黑蟻卡片": { target: "acc", healPct: 0.10, matk: 8, desc: "飾品卡: 可使用《治癒術 Lv.1》, MATK+8 (原版黑蟻卡)" },
"兵蟻卡片": { target: "acc", atk: 8, def: 2, desc: "飾品卡: VIT+1, ATK+5 (原版兵蟻卡)" },
"蟻后卡片": { target: "head_top", matk: 30, def: 10, desc: "頭飾卡: 施法無需消耗魔力礦石 (SP消耗+25%，原版蟻后卡)" },
"獸人弓箭手卡片": { target: "acc", atk: 12, hit: 8, desc: "飾品卡: 擊倒人形系魔物機率掉落箱子, ATK+12 (原版獸人弓箭手卡)" },
"犬妖弓箭手卡片": { target: "acc", crit: 8, atk: 10, critRacePlant: 0.10, desc: "飾品卡: 對植物系暴擊+10%, 暴擊傷害+10% (原版犬妖弓箭手卡)" },
"裘卡卡片": { target: "garment", flee: 10, luckyDodge: 5, desc: "披肩卡: 完全迴避+5, FLEE+10 (原版裘卡卡)" },
"鴞裊男爵卡片": { target: "acc", autoLexAeterna: true, matk: 15, desc: "飾品卡: 物理攻擊時有 3% 機率自動念咒《天使之怒 Lv.1》 (原版鴞裊男爵卡)" },
"鴞裊首領卡片": { target: "acc", autoLightning: true, matk: 20, desc: "飾品卡: 物理攻擊時機率自動念咒《雷擊術 Lv.5》 (原版鴞裊首領卡)" },
"鐘怪卡片": { target: "armor", autoQuagmire: true, def: 10, desc: "鎧甲卡: 受到物理攻擊時機率自動念咒《泥沼地 Lv.3》 (原版鐘怪卡)" },
"鐘塔守護者卡片": { target: "armor", def: 15, mdef: 10, hp: 400, desc: "鎧甲卡: 搭配鐘怪/古鐘魔/飛行魔書發動奧術套裝, DEF+15 (原版鐘塔守護者卡)" },
"史汀卡片": { target: "shield", def: 15, mdef: 5, hp: 350, desc: "盾牌卡: DEF+15, MDEF+5 (精煉+9以上 MDEF+15，原版史汀卡)" },
"石像怪卡片": { target: "acc", atk: 14, hit: 10, desc: "飾品卡: 擊倒惡魔系魔物機率掉落箱子, HIT+10 (原版石像怪卡)" },
"單眼蟲卡片": { target: "acc", hit: 10, crit: 4, desc: "飾品卡: DEX+2, 黑暗抗性+30% (原版單眼蟲卡)" },
"傀儡娃娃卡片": { target: "garment", resEarth: 0.30, flee: 5, desc: "披肩卡: 地屬性攻擊減傷 30%, FLEE+5 (原版傀儡娃娃卡)" },
"龐德卡片": { target: "acc", atk: 12, hit: 8, desc: "飾品卡: 暈眩抗性+20%, ATK+12 (原版龐德卡)" },
"血腥騎士卡片": { target: "weapon", autoMeteor: true, atk: 35, desc: "武器卡: 物理攻擊時機率自動念咒《隕石術 Lv.1》, ATK+35 (原版血腥騎士卡)" },
"闇神官卡片": { target: "armor", mdef: 5, resUndead: 0.25, desc: "鎧甲卡: 賦予鎧甲不死屬性 (免疫冰凍與石化，原版闇神官卡)" },
"黑暗祭司卡片": { target: "weapon", spDrain: true, matk: 25, desc: "武器卡: 攻擊時有 10% 機率削減敵人 SP 並恢復自身 SP (原版黑暗祭司卡)" },
"阿努比斯卡片": { target: "shield", resAngel: 0.30, def: 12, desc: "盾牌卡: 受到天使系魔物傷害減少 30%, DEF+12 (原版阿努比斯卡)" },
"雪怪卡片": { target: "acc", matk: 18, healPct: 0.15, desc: "飾品卡: 冰淇淋恢復力+100%, 攻擊機率發動《霜凍之術》 (原版雪怪卡)" },
"冰泰坦卡片": { target: "shoes", def: 15, hp: 500, desc: "鞋子卡: VIT+2, 受擊機率強化防禦力 (原版冰泰坦卡)" },
"冰暴騎士卡片": { target: "weapon", autoStormGust: true, atk: 35, desc: "武器卡: 物理攻擊時有 2% 機率自動念咒《暴風雪 Lv.1》 (原版冰暴騎士卡)" },
"虎人卡片": { target: "shoes", atk: 18, crit: 5, desc: "鞋子卡: STR+2, 暴擊傷害+5% (原版虎人卡)" },
"舞獅卡片": { target: "armor", atk: 15, def: 8, desc: "鎧甲卡: 攻擊時機率使敵人陷入混亂/暈眩, ATK+15 (原版舞獅卡)" },
"假面鬼卡片": { target: "head_top", matk: 20, crit: 5, desc: "頭飾卡: INT+1, LUK+1, 攻擊機率發動《沉默之術》 (原版假面鬼卡)" },
"無頭騎士卡片": { target: "weapon", atk: 25, raceDemon: 0.20, desc: "武器卡: 對惡魔系魔物物理傷害+20%, ATK+25 (原版無頭騎士卡)" },

// --- 補齊經典／副本／三轉與四轉全系列正版卡片 ---
"狼卡片": { target: "weapon", atk: 15, crit: 1, desc: "武器卡: ATK+15, CRIT+1 (原版狼卡)" },
"波波利卡片": { target: "shield", resPoison: 0.20, def: 3, desc: "盾牌卡: 毒屬性攻擊耐性+20%, DEF+3 (原版波波利卡)" },
"蒼蠅卡片": { target: "garment", flee: 6, aspd: 0.01, desc: "披肩卡: AGI+3 (FLEE+3, 攻速提升，原版蒼蠅卡)" },
"獵蠅卡片": { target: "weapon", lifeSteal: true, atk: 5, desc: "武器卡: 物理攻擊時 3% 機率將 15% 傷害吸收為 HP (原版獵蠅卡)" },
"森靈卡片": { target: "head_top", hp: 80, def: 2, desc: "頭飾卡: VIT+1 (原版森靈卡)" },
"艾吉歐蜈蚣卡片": { target: "armor", def: 4, resPoison: 0.25, desc: "鎧甲卡: 賦予鎧甲毒屬性 (毒屬性減傷，原版艾吉歐蜈蚣卡)" },
"綠蝙蝠卡片": { target: "weapon", atk: 5, statusProc: "blind", desc: "武器卡: 物理攻擊時 5% 機率使敵人陷入黑暗狀態 (原版綠蝙蝠卡)" },
"吸魂怪卡片": { target: "acc", spDrain: true, matk: 8, desc: "飾品卡: 物理攻擊時機率吸收敵人 SP 恢復自身 SP (原版吸魂怪卡)" },
"畢帝特飛龍卡片": { target: "weapon", atk: 5, raceDragon: 0.20, desc: "武器卡: 對龍族魔物物理傷害+20%, ATK+5 (原版畢帝特飛龍卡)" },
"畢帝特地龍卡片": { target: "shield", resDragon: 0.30, def: 8, desc: "盾牌卡: 受到龍族魔物傷害減少 30% (原版畢帝特地龍卡)" },
"蛇女伊絲卡片": { target: "garment", resShadow: 0.30, flee: 5, desc: "披肩卡: 暗屬性攻擊耐性+30%, FLEE+5 (原版蛇女伊絲卡)" },
"狂暴木乃伊卡片": { target: "garment", flee: 8, def: 5, autoSleepHit: true, desc: "披肩卡: 受到物理傷害時機率使敵人陷入睡眠狀態 (原版狂暴木乃伊卡)" },
"幽靈弓箭手卡片": { target: "weapon", atk: 5, raceDemon: 0.20, desc: "武器卡: 對惡魔系魔物物理傷害+20%, ATK+5 (原版幽靈弓箭手卡)" },
"獸人戰士長卡片": { target: "shield", reflectPct: 0.05, def: 10, desc: "盾牌卡: 反射 5% 受到的近距離物理傷害 (原版獸人戰士長卡)" },
"獸人酋長卡片": { target: "head_top", atk: 25, def: 12, hp: 600, desc: "頭飾卡: STR+3, 擊倒敵人機率掉落恢復道具 (原版獸人酋長卡)" },
"狂暴邪骸士兵卡片": { target: "weapon", crit: 12, atk: 10, critDmgPct: 0.15, desc: "武器卡: 暴擊傷害+15%, 搭配邪骸士兵卡暴擊率大幅提升 (原版狂暴邪骸士兵卡)" },
"土精卡片": { target: "shoes", atk: 10, raceFormless: 0.10, desc: "鞋子卡: 對無形系魔物物理傷害+10% (原版土精卡)" },
"邪惡向日葵卡片": { target: "head_top", def: 4, resEarth: 0.10, desc: "頭飾卡: 地屬性攻擊耐性+10%, DEF+4 (原版邪惡向日葵卡)" },
"羊羹卡片": { target: "armor", def: 8, mdef: 8, desc: "鎧甲卡: 受到魔法傷害時機率自動念咒《暗之障壁》 (原版羊羹卡)" },
"諾博斯卡片": { target: "shoes", aspd: 0.03, flee: 5, desc: "鞋子卡: 移動速度與攻擊速度微幅提升 (原版諾博斯卡)" },
"溫古力安特卡片": { target: "head_top", def: 6, hp: 200, desc: "頭飾卡: 絕對不會陷入出血狀態, HP自然恢復+10% (原版溫古力安特卡)" },
"迪靡克卡片": { target: "armor", def: 22, hp: 300, desc: "鎧甲卡: VIT-5, 鎧甲精煉度越高 DEF 提升越多 (原版迪靡克卡)" },
"小雪獸卡片": { target: "acc", matk: 12, desc: "飾品卡: 《冰箭術》傷害+25%, 詠唱時間-25% (原版小雪獸卡)" },
"凡貝爾克卡片": { target: "head_top", atk: 8, crit: 8, desc: "頭飾卡: STR+2, 物理攻擊時機率使暴擊率大幅提升 (原版凡貝爾克卡)" },
"伊希拉卡片": { target: "head_top", matk: 12, castReduce: 0.15, desc: "頭飾卡: INT+2, 魔法攻擊時機率縮短變動詠唱 50% (原版伊希拉卡)" },
"霍德雷姆林卡片": { target: "shield", resAllSize: 0.15, def: 12, desc: "盾牌卡: 受到大/中/小型魔物傷害全部減少 15% (原版霍德雷姆林卡)" },
"貝勒斯卡片": { target: "weapon", crit: 8, critRaceDragon: 0.15, desc: "武器卡: 對龍族魔物暴擊傷害+15%, CRIT+8 (原版貝勒斯卡)" },
"黃金貝勒斯卡片": { target: "weapon", crit: 12, critRaceDragon: 0.20, atk: 15, desc: "武器卡: 對龍族魔物暴擊傷害+20%, CRIT+12 (原版黃金貝勒斯卡)" },
"礦工魔卡片": { target: "shoes", atk: 10, hit: 5, desc: "鞋子卡: 對無形系魔物經驗值+10%, ATK+10 (原版礦工魔卡)" },
"瑞比歐卡片": { target: "armor", def: 12, hp: 350, desc: "鎧甲卡: DEX 77以上時受到物理攻擊機率使敵人暈眩 (原版瑞比歐卡)" },
"海神卡片": { target: "weapon", atk: 15, raceFish: 0.20, desc: "武器卡: 對魚貝系魔物物理傷害+20%, ATK+15 (原版海神卡)" },
"七彩地龍卡片": { target: "armor", def: 15, hp: 500, spRegen: 5, desc: "鎧甲卡: 擊倒敵人時恢復 HP 100 / SP 10, DEF+15 (原版七彩地龍卡)" },
"烈焰魔卡片": { target: "shoes", matk: 18, hp: 300, desc: "鞋子卡: 對無形系魔物魔法傷害+10%, MATK+18 (原版烈焰魔卡)" },
"火蜥蜴卡片": { target: "garment", matk: 25, def: 8, skillBoost: { names: ["火球術", "隕石術"], pct: 0.40 }, desc: "披肩卡: 《火球術》《隕石術》傷害+40%, MATK+25 (原版火蜥蜴卡)" },
"弓箭手監護人卡片": { target: "weapon", rangedPct: 0.15, hit: 15, crit: 5, desc: "武器卡: 遠距離物理攻擊傷害+15%, HIT+15, CRIT+5 (原版弓箭手監護人卡)" },
"劍士監護人卡片": { target: "weapon", atk: 35, crit: 10, desc: "武器卡: 《怪物互擊》傷害+25%, CRIT+10, HIT+5 (原版劍士監護人卡)" },
"艾勒梅斯卡片": { target: "weapon", crit: 12, raceDemiHuman: 0.15, desc: "武器卡: 對人形系敵人暴擊傷害+15%, CRIT+12 (原版艾勒梅斯卡)" },
"迪文卡片": { target: "garment", resRanged: 0.30, flee: 10, desc: "披肩卡: 受到遠距離物理攻擊傷害減少 30%, FLEE+10 (原版迪文卡)" },
"哈沃得卡片": { target: "weapon", hit: 30, atk: 20, desc: "武器卡: 命中率 HIT+30, ATK+20 (原版哈沃得卡)" },
"薑餅人卡片": { target: "shoes", hp: 150, crit: 4, desc: "鞋子卡: 對天使系魔物經驗值+10%, MaxHP+150 (原版薑餅人卡)" },
"禮物箱卡片": { target: "acc", crit: 5, hit: 5, desc: "飾品卡: 擊倒敵人時有機率掉落禮物箱, CRIT+5 (原版禮物箱卡)" },
"冰波利卡片": { target: "armor", def: 5, resWater: 0.20, desc: "鎧甲卡: 受到水屬性攻擊傷害減少 20%, DEF+5 (原版冰波利卡)" },
"玩具士兵卡片": { target: "weapon", atk: 12, critDmgPct: 0.10, critRaceBrute: 0.07, desc: "武器卡: 暴擊傷害+10%, 對動物系暴擊傷害提升 (原版玩具士兵卡)" },
"波利之王卡片": { target: "acc", atk: 10, matk: 10, flee: 5, desc: "飾品卡: 全素質+1, 完全迴避+2 (原版波利之王卡)" },
"安東尼卡片": { target: "garment", flee: 15, crit: 5, desc: "披肩卡: 受到物理傷害時自動發動《瞬間移動》, FLEE+15 (原版安東尼卡)" },
"甜餅人卡片": { target: "shoes", matk: 12, crit: 4, desc: "鞋子卡: 對天使系魔法傷害+10%, MATK+12 (原版甜餅人卡)" },
"邪惡禮盒卡片": { target: "acc", atk: 10, matk: 10, desc: "飾品卡: 擊倒敵人時機率掉落神秘箱子, ATK/MATK+10 (原版邪惡禮盒卡)" },
"海豹寶寶卡片": { target: "weapon", hit: 10, flee: 3, desc: "武器卡: HIT+10, FLEE+3 (服事系裝備對惡魔/不死暴擊+9，原版海豹寶寶卡)" },
"霧林女妖卡片": { target: "head_top", matk: 12, sp: 50, desc: "頭飾卡: INT+1, MaxSP+50 (原版霧林女妖卡)" },
"金屬波利卡片": { target: "weapon", atk: 10, hit: 5, desc: "武器卡: 攻擊時機率破壞敵人武器, ATK+10 (原版金屬波利卡)" },
"魔羌卡片": { target: "shoes", hp: 150, sp: 30, desc: "鞋子卡: MaxHP+150, MaxSP+30 (原版魔羌卡)" },
"微風卡片": { target: "weapon", atk: 10, flee: 5, statusProc: "bleed", desc: "武器卡: 物理攻擊時 5% 機率使敵人陷入出血狀態, ATK+10 (原版微風卡)" },
"岩石龜卡片": { target: "armor", def: 12, mdef: 5, desc: "鎧甲卡: DEF+12, MDEF+5 (原版岩石龜卡)" },
"風靈龜卡片": { target: "weapon", crit: 6, atk: 12, critElemNeutral: 0.15, desc: "武器卡: 對無屬性魔物暴擊傷害+15%, CRIT+6 (原版風靈龜卡)" },
"伍坦彈弓手卡片": { target: "head_top", def: 4, hit: 6, desc: "頭飾卡: 混亂抗性+20%, HIT+6 (原版伍坦彈弓手卡)" },
"伍坦戰士卡片": { target: "head_top", def: 5, atk: 6, desc: "頭飾卡: 暈眩抗性+20%, ATK+6 (原版伍坦戰士卡)" },
"森林妖精卡片": { target: "head_top", matk: 10, flee: 5, desc: "頭飾卡: 睡眠抗性+20%, FLEE+5 (原版森林妖精卡)" },
"機械人卡片": { target: "shoes", atk: 15, def: 6, desc: "鞋子卡: 對無形系魔物物理傷害+10%, DEF+6 (原版機械人卡)" },
"豹貓卡片": { target: "shoes", atk: 12, crit: 6, critRaceBrute: 0.15, desc: "鞋子卡: 對動物系魔物暴擊傷害+15%, CRIT+6 (原版豹貓卡)" },
"巡禮者卡片": { target: "shoes", atk: 12, hit: 8, desc: "鞋子卡: 對魚貝系魔物物理傷害+10%, HIT+8 (原版巡禮者卡)" },
"妖仙女卡片": { target: "head_top", matk: 15, sp: 80, desc: "頭飾卡: INT+1, MaxSP+80 (原版妖仙女卡)" },
"忍蜥卡片": { target: "garment", flee: 12, crit: 5, desc: "披肩卡: AGI+1, 精煉+9以上時暴擊傷害+10% (原版忍蜥卡)" },
"武士火槍兵卡片": { target: "shoes", atk: 15, hpPct: 0.10, spPct: 0.10, desc: "鞋子卡: STR+2 (精煉+9以上時 MaxHP+10%, MaxSP+10%，原版武士火槍兵卡)" },
"小丑卡片": { target: "acc", atk: 10, matk: 10, desc: "飾品卡: 可使用《偷竊 Lv.1》 (原版小丑卡)" },
"芭芭雅卡卡片": { target: "shield", resBrute: 0.25, mdef: 8, desc: "盾牌卡: 受到動物系魔物傷害減少 25%, MDEF+8 (原版芭芭雅卡卡)" },
"烏賊魔卡片": { target: "armor", def: 15, hp: 400, desc: "鎧甲卡: 水屬性攻撃減傷 20%, MaxHP+400 (原版烏賊魔卡)" },
"波伊塔塔卡片": { target: "armor", atk: 45, raceInsect: 0.40, desc: "鎧甲卡: 對動物與昆蟲系物理傷害+40%, ATK+45 (原版波伊塔塔卡)" },
"博依塔塔卡片": { target: "armor", atk: 55, raceBrute: 0.40, desc: "鎧甲卡: 對動物與昆蟲系物理傷害+40%, ATK+55 (原版博依塔塔卡)" },
"食人魚卡片": { target: "weapon", atk: 15, critRaceFish: 0.15, desc: "武器卡: 對魚貝系魔物暴擊傷害+15%, ATK+15 (原版食人魚卡)" },
"無頭騾卡片": { target: "acc", matk: 20, flee: 8, desc: "飾品卡: 水屬性與聖屬性魔法傷害+20%, MATK+20 (原版無頭騾卡)" },
"庫拉卡卡片": { target: "acc", atk: 20, hit: 12, desc: "飾品卡: 遠距離物理傷害+10%, HIT+12 (原版庫拉卡卡)" },
"小雪獸卡片": { target: "acc", matk: 15, castReduce: 0.10, elemWater: 0.20, desc: "飾品卡: 冰屬性魔法傷害+20%, MATK+15 (原版小雪獸卡)" },
"熔岩巨石怪卡片": { target: "shield", resFormless: 0.30, def: 15, desc: "盾牌卡: 受到無形系魔物傷害減少 30%, DEF+15 (原版熔岩巨石怪卡)" },

// --- 奧丁神殿・達納托斯・無名島・蟲洞・迷宮・幻影與四轉終極卡片 ---
"惡魔之眼卡片": { target: "head_top", matk: 35, hit: 15, desc: "頭飾卡: 魔法攻擊時無視一般魔物 20% 魔法防禦力, MATK+35 (原版惡魔之眼卡)" },
"慰勞者卡片": { target: "weapon", matk: 35, spDrain: true, desc: "武器卡: 魔法攻擊時機率發動《十字驅魔攻擊》, MATK+35 (原版慰勞者卡)" },
"執行者卡片": { target: "weapon", atk: 45, raceDemiHuman: 0.25, desc: "武器卡: 對人形系敵人物理傷害+25%, ATK+45 (原版執行者卡)" },
"天怒天使卡片": { target: "armor", def: 25, mdef: 25, resHoly: 0.30, desc: "鎧甲卡: 賦予鎧甲聖屬性 (聖/暗屬性減傷 30%，原版天怒天使卡)" },
"悲哀的阿爾基奧佩卡片": { target: "armor", matk: 40, def: 15, desc: "鎧甲卡: MATK+40, 搭配達納托斯套裝全能力大幅強化 (原版悲哀天使卡)" },
"絕望的阿爾基奧佩卡片": { target: "garment", atk: 45, flee: 18, desc: "披肩卡: ATK+45, FLEE+18, 迴避與暴擊強化 (原版絕望天使卡)" },
"苦惱的阿爾基奧佩卡片": { target: "head_top", matk: 45, spCostReduce: 0.15, desc: "頭飾卡: MATK+45, 技能 SP 消耗減少 15% (原版苦惱天使卡)" },
"憎恨的阿爾基奧佩卡片": { target: "shoes", atk: 50, crit: 12, hpPct: 0.12, desc: "鞋子卡: ATK+50, CRIT+12, MaxHP+12% (原版憎恨天使卡)" },
"殭屍屠夫卡片": { target: "shoes", atk: 45, hp: 800, raceUndead: 0.20, raceDemon: 0.20, desc: "鞋子卡: 對不死與惡魔系物理傷害+20%, MaxHP+800 (原版殭屍屠夫卡)" },
"女妖卡片": { target: "head_top", matk: 45, spPct: 0.15, desc: "頭飾卡: MaxSP+15%, 念屬性魔法傷害+20% (原版女妖卡)" },
"死靈法師卡片": { target: "weapon", matk: 55, ignoreMdef: true, desc: "武器卡: INT+1, 無視一般魔物 20% 魔法防禦力, MATK+55 (原版死靈法師卡)" },
"地獄貴賓犬卡片": { target: "shoes", atk: 55, crit: 15, hpRegen: 20, desc: "鞋子卡: 肉類恢復力+100%, HIT+15, CRIT+15 (原版地獄貴賓犬卡)" },
"小花園蟲卡片": { target: "acc", atk: 45, crit: 12, desc: "飾品卡: 暴擊傷害+15%, CRIT+12 (原版小花園蟲卡)" },
"安格拉螳螂卡片": { target: "head_top", atk: 50, crit: 15, desc: "頭飾卡: 暴擊傷害+15%, CRIT+15 (原版安格拉螳螂卡)" },
"失落之龍卡片": { target: "weapon", atk: 95, matk: 95, bossDmgPct: 0.25, desc: "武器卡: 對 BOSS 級魔物全傷害+25%, ATK/MATK+95 (原版失落之龍卡)" },
"獨角甲蟲卡片": { target: "shield", def: 30, resInsect: 0.35, hp: 1200, desc: "盾牌卡: 受到昆蟲系魔物傷害減少 35%, DEF+30 (原版獨角甲蟲卡)" },
"鹿角甲蟲卡片": { target: "armor", atk: 60, def: 25, desc: "鎧甲卡: ATK+60, DEF+25, 物理攻擊力大幅強化 (原版鹿角甲蟲卡)" },
"女王甲蟲卡片": { target: "weapon", atk: 115, def: 30, hp: 3500, desc: "武器卡: ATK+115, 攻擊時機率觸發大範圍石化/破甲 (原版女王甲蟲卡)" },
"憤怒妖道卡片": { target: "acc", matk: 65, crit: 12, desc: "飾品卡: 魔法攻擊時自動發動高階念咒, MATK+65 (原版幻影妖道卡)" },
"憤怒鬼女卡片": { target: "shoes", matk: 70, spPct: 0.25, hpPct: 0.15, desc: "鞋子卡: MaxSP+25%, MaxHP+15%, MATK+70 (原版幻影鬼女卡)" },
"憤怒九尾狐卡片": { target: "garment", flee: 30, crit: 18, aspd: 0.06, desc: "披肩卡: AGI+3, FLEE+30, 暴擊傷害+18% (原版幻影九尾狐卡)" },
"憤怒月夜貓卡片": { target: "shoes", flee: 45, aspd: 0.12, hpPct: 0.20, desc: "鞋子卡: 攻速與迴避極限強化, MaxHP+20% (原版幻影月夜貓卡)" },
"憤怒雪怪卡片": { target: "acc", matk: 75, healPct: 0.25, desc: "飾品卡: 水屬性魔法傷害+25%, MATK+75 (原版幻影雪怪卡)" },
"憤怒冰泰坦卡片": { target: "shoes", def: 40, hpPct: 0.22, hp: 2500, desc: "鞋子卡: VIT+4, MaxHP+22%, DEF+40 (原版幻影冰泰坦卡)" },
"覺醒冰暴騎士卡片": { target: "weapon", autoStormGust: true, atk: 130, matk: 130, desc: "武器卡: 攻擊時高機率自動念咒高階《暴風雪》, ATK/MATK+130" },
"邪惡泰迪熊卡片": { target: "shoes", atk: 65, crit: 15, spPct: 0.15, desc: "鞋子卡: 暴擊傷害+15%, MaxSP+15%, ATK+65 (原版邪惡泰迪熊卡)" },
"閃亮泰迪熊卡片": { target: "shoes", atk: 120, crit: 22, hpPct: 0.25, desc: "鞋子卡: ATK+120, CRIT+22, MaxHP+25% (原版閃亮泰迪熊卡)" },
"德古拉伯爵卡片": { target: "weapon", spDrain: true, atk: 135, matk: 135, desc: "武器卡: 攻擊時高機率吸收大量 SP, ATK/MATK+135 (原版幻影德古拉卡)" },
"毀滅夢羅克幼體卡片": { target: "armor", atk: 165, matk: 165, crit: 25, hpPct: 0.25, desc: "鎧甲卡: ATK/MATK+165, 暴擊傷害+25%, MaxHP+25%" },
"次元的物質型卡片": { target: "shield", def: 35, resAllSize: 0.20, hp: 2200, desc: "盾牌卡: 全體型減傷 20%, DEF+35, MaxHP+2200" },
"次元的精神型卡片": { target: "acc", matk: 85, castReduce: 0.20, desc: "飾品卡: 變動詠唱時間-20%, MATK+85" },
"次元的人間型卡片": { target: "acc", atk: 85, crit: 15, desc: "飾品卡: 暴擊傷害+15%, ATK+85" },
"次元的天使型卡片": { target: "armor", atk: 90, matk: 90, hpPct: 0.18, desc: "鎧甲卡: ATK/MATK+90, MaxHP+18%" },
"幻影岩石龜卡片": { target: "shield", def: 40, resBoss: 0.25, hp: 2600, desc: "盾牌卡: BOSS減傷 25%, DEF+40, MaxHP+2600" },
"幻影風靈龜卡片": { target: "shoes", flee: 35, aspd: 0.08, crit: 15, desc: "鞋子卡: FLEE+35, CRIT+15, 攻速提升" },
"幻影水靈龜卡片": { target: "armor", matk: 95, def: 30, hpPct: 0.18, desc: "鎧甲卡: MATK+95, DEF+30, MaxHP+18%" },
"幻影火焰龜卡片": { target: "weapon", atk: 105, crit: 18, desc: "武器卡: 暴擊傷害+18%, ATK+105" },
"幻影烏龜將軍卡片": { target: "weapon", allDmgPct: 0.30, autoMagnum: true, atk: 140, desc: "武器卡: 全物理傷害+30%, 攻擊自動發動《怒爆》, ATK+140" },
"幻影獵蠅卡片": { target: "garment", lifeSteal: true, flee: 35, desc: "披肩卡: FLEE+35, 攻擊時機率將傷害吸收為 HP" },
"幻影螳螂卡片": { target: "acc", atk: 95, crit: 16, desc: "飾品卡: STR+6, 暴擊傷害+16%, ATK+95" },
"幻影狂暴野豬卡片": { target: "shoes", atk: 100, hpPct: 0.22, hp: 3000, desc: "鞋子卡: VIT+5, MaxHP+22%, ATK+100" },
"幻影小巴風特卡片": { target: "garment", flee: 30, crit: 20, aspd: 0.08, desc: "披肩卡: AGI+5, CRIT+20, FLEE+30" },
"混沌巴風特卡片": { target: "head_top", splashAoe: true, atk: 180, crit: 25, hpPct: 0.25, desc: "頭飾卡: 普攻附帶範圍擴散傷害, ATK+180, CRIT+25, MaxHP+25%" },
"戰死者神官卡片": { target: "armor", matk: 120, healPct: 0.40, def: 38, desc: "鎧甲卡: 治療量+40%, MATK+120, DEF+38" },
"戰死者超魔導卡片": { target: "head_top", matk: 135, castReduce: 0.25, desc: "頭飾卡: 變動詠唱時間-25%, 全屬性魔法傷害+20%, MATK+135" },
"戰死者神射手卡片": { target: "shoes", rangedPct: 0.25, atk: 130, crit: 22, desc: "鞋子卡: 遠距離物理傷害+25%, CRIT+22, ATK+130" },
"戰死者十字刺客卡片": { target: "acc", atk: 135, crit: 28, flee: 30, desc: "飾品卡: 暴擊傷害+28%, FLEE+30, ATK+135" },
"戰死者騎士領主卡片": { target: "armor", atk: 145, hpPct: 0.25, hp: 3800, desc: "鎧甲卡: 近戰物理傷害+25%, MaxHP+25%, ATK+145" },
"無名劍士賽依連卡片": { target: "head_top", atk: 210, crit: 25, hpPct: 0.30, desc: "頭飾卡: STR+20, 全物理傷害+25%, MaxHP+30%" },
"古代監視者卡片": { target: "shield", def: 45, mdef: 35, resBoss: 0.30, desc: "盾牌卡: BOSS減傷 30%, 雙防大幅提升" },
"古代慰勞者卡片": { target: "weapon", matk: 145, spDrain: true, desc: "武器卡: 全魔法傷害+25%, 攻擊機率吸收 SP, MATK+145" },
"古代執行者卡片": { target: "weapon", atk: 155, raceDemiHuman: 0.35, raceAngel: 0.35, desc: "武器卡: 對人形與天使系物理傷害+35%, ATK+155" },
"古代天怒天使卡片": { target: "armor", atk: 150, matk: 150, hpPct: 0.25, desc: "鎧甲卡: 賦予聖屬性, ATK/MATK+150, MaxHP+25%" },
"墮落蘭特克力斯卡片": { target: "weapon", allDmgPct: 0.35, autoDispel: true, atk: 220, desc: "武器卡: 全物理傷害+35%, 攻擊自動解除敵方增益, ATK+220" },
"汚染幽靈弓箭手卡片": { target: "weapon", rangedPct: 0.30, atk: 165, hit: 40, desc: "武器卡: 遠距離物理傷害+30%, HIT+40, ATK+165" },
"深淵幽靈劍士卡片": { target: "garment", resNeutral: 0.35, atk: 175, crit: 22, desc: "披肩卡: 無屬性減傷 35%, 暴擊傷害+22%, ATK+175" },
"深淵卡利斯格卡片": { target: "shield", resDemon: 0.40, resUndead: 0.40, def: 52, desc: "盾牌卡: 惡魔與不死系減傷 40%, DEF+52" },
"汚染深淵騎士卡片": { target: "weapon", bossDmgPct: 0.40, atk: 185, desc: "武器卡: 對 BOSS 級魔物物理傷害+40%, ATK+185" },
"汚染黑暗之王卡片": { target: "shoes", matk: 240, hpPct: 0.30, spPct: 0.30, autoMeteor: true, desc: "鞋子卡: MaxHP/SP+30%, 受擊自動念咒高階《隕石術》, MATK+240" },
"亡靈演奏家卡片": { target: "shoes", atk: 185, matk: 185, aspd: 0.12, desc: "鞋子卡: 攻速大幅提升, 技能傷害+25%, ATK/MATK+185" },
"慘叫的妖精卡片": { target: "garment", matk: 195, flee: 40, castReduce: 0.25, desc: "披肩卡: 變動詠唱時間-25%, FLEE+40, MATK+195" },
"血腥暗殺者卡片": { target: "weapon", atk: 205, crit: 30, desc: "武器卡: 暴擊傷害+35%, CRIT+30, ATK+205" },
"死神之影卡片": { target: "garment", atk: 210, matk: 210, resNeutral: 0.30, desc: "披肩卡: 無屬性減傷 30%, ATK/MATK+210" },
"亡者之主迪斯卡片": { target: "acc", atk: 280, matk: 280, crit: 32, hpPct: 0.30, desc: "飾品卡: 全傷害+35%, 暴擊傷害+32%, MaxHP+30%, ATK/MATK+280" },
"魔神使徒卡片": { target: "armor", atk: 195, matk: 195, hpPct: 0.25, desc: "鎧甲卡: ATK/MATK+195, MaxHP+25%, 全異常抗性提升" },
"星界魔導士卡片": { target: "head_top", matk: 220, castReduce: 0.30, desc: "頭飾卡: 變動詠唱-30%, 全魔法傷害+30%, MATK+220" },
"星界劍士卡片": { target: "weapon", atk: 225, crit: 30, allDmgPct: 0.25, desc: "武器卡: 全物理傷害+25%, 暴擊傷害+30%, ATK+225" },
"星界之王納格法爾卡片": { target: "acc", atk: 320, matk: 320, crit: 38, hpPct: 0.35, desc: "飾品卡: 全傷害+40%, 暴擊+38%, MaxHP+35%, ATK/MATK+320" },
"耶夢加得卡片": { target: "acc", atk: 360, matk: 360, crit: 42, hpPct: 0.40, desc: "飾品卡: 原初蛇神之力，全傷害+45%, 暴擊+42%, MaxHP+40%" }
};
Object.assign(NEW_CARDS, OFFICIAL_RO_CARDS);
NEW_CARDS["海盜之王卡片"] = { type: "card", target: "weapon", ignoreSize: true, desc: "武器卡: 無視武器對大/中/小體型的傷害懲罰 (原版海盜之王卡)" };
NEW_CARDS["俄塞里斯卡片"] = { type: "card", target: "shoes", reviveFull: true, desc: "鞋子卡: 復活時 HP/SP 100% 全滿恢復 (原版俄塞里斯卡)" };
window.NEW_CARDS = NEW_CARDS;

// 將正版卡片部位、數值與說明完整同步覆蓋回 CARD_DB（修復拍賣場與百科顯示舊數值問題）
CARD_DB.forEach(function (existingCard) {
  const off = OFFICIAL_RO_CARDS[existingCard.name];
  if (off) {
    if (off.target) existingCard.target = off.target;
    existingCard.atk = off.atk || 0;
    existingCard.matk = off.matk || 0;
    existingCard.def = off.def || 0;
    if (off.desc) existingCard.desc = off.desc;
  }
});
// 同步覆寫 index.html 內建基礎卡片的描述與正版效果

const BASE_CARD_FIX = {
"波利卡片": { target: "armor", def: 2, crit: 1, desc: "鎧甲卡: LUK+2, 完全迴避+1 (原版波利卡)" },
"海葵卡片": { target: "weapon", atk: 0, raceDemiHuman: 0.20, desc: "武器卡: 對人形系敵人物理傷害+20% (原版海葵卡)" },
"邪骸礦工卡片": { target: "weapon", atk: 5, sizeMed: 0.15, desc: "武器卡: ATK+5, 對中型體型魔物物理傷害+15% (原版邪骸礦工卡)" },
"米洛斯卡片": { target: "weapon", atk: 5, sizeLarge: 0.15, desc: "武器卡: ATK+5, 對大型體型魔物物理傷害+15% (原版米洛斯卡)" },
"幽靈劍士卡片": { target: "garment", def: 10, resNeutral: 0.20, desc: "披肩卡: 受到無屬性物理攻擊傷害減少 20% (原版幽靈劍士卡)" },
"木乃伊犬卡片": { target: "shoes", def: 5, hp: 250, hpPct: 0.08, spPct: 0.08, desc: "鞋子卡: MaxHP+8%, MaxSP+8% (原版木乃伊犬卡)" },
"突變蛙卡片": { target: "shield", def: 10, resDemiHuman: 0.30, desc: "盾牌卡: 受到人形系魔物傷害減少 30% (原版突變蛙卡)" },
"夢魘卡片": { target: "head_top", def: 2, flee: 3, desc: "頭飾卡: 免疫睡眠狀態, AGI+1 (原版夢魘卡)" },
"螳螂卡片": { target: "acc", atk: 9, desc: "飾品卡: STR+3 (ATK+9，原版螳螂卡)" },
"深淵騎士卡片": { target: "weapon", atk: 0, bossDmgPct: 0.25, desc: "武器卡: 對 BOSS 級魔物物理傷害+25% (原版深淵騎士卡)" },
"賽依連卡片": { target: "head_top", atk: 35, def: 10, desc: "頭飾卡: STR+6 (原版賽依連卡)" }
};
CARD_DB.forEach(function (existingCard) {
const fix = BASE_CARD_FIX[existingCard.name];
if (fix) {
existingCard.target = fix.target;
if (typeof fix.atk === "number") existingCard.atk = fix.atk;
if (typeof fix.def === "number") existingCard.def = fix.def;
existingCard.desc = fix.desc;
}
});
// 自動掃描全地圖掉落表，確保任何遺漏的卡片都具備完整基礎屬性
for (const mk in fullMaps) {
(fullMaps[mk].mobs || []).forEach(function (mob) {
const cn = mob.card || ((mob.drop && mob.drop.includes("卡片")) ? mob.drop : "");
if (cn && !NEW_CARDS[cn]) {
const isMvp = (mob.name || "").includes("MVP");
NEW_CARDS[cn] = isMvp
? { type: "card", atk: 80, matk: 80, def: 20, hp: 2000 }
: { type: "card", atk: 12, matk: 12, def: 4, hp: 150 };
}
});
}
const RO_CARD_TARGET_MAP = {
// 盾牌卡
"黃金蟲卡片": "shield", "愛麗絲女僕卡片": "shield", "卡利斯格卡片": "shield", "深淵卡利斯格卡片": "shield",
"突變蛙卡片": "shield", "盜蟲卵卡片": "shield", "羅達蛙卡片": "armor", "大腳熊卡片": "shield",
"獸人戰士卡片": "shield", "梅納海葵卡片": "shield", "三頭龍卡片": "shield", "史汀卡片": "shield",
"阿努比斯卡片": "shield", "監視者卡片": "shield", "古代監視者卡片": "shield", "獨角甲蟲卡片": "shield",
"幻影岩石龜卡片": "shield", "次元的物質型卡片": "shield", "深淵蛇神衛士卡片": "shield",
// 鎧甲卡
"波利卡片": "armor", "大嘴鳥卡片": "armor", "蟲蛹卡片": "armor", "盜蟲卡片": "armor", "幽靈波利卡片": "armor",
"馬克卡片": "armor", "帕莎納卡片": "armor", "異變魚卡片": "armor", "水靈龜卡片": "armor", "摩卡卡片": "armor",
"土人卡片": "armor", "巫婆卡片": "armor", "闇神官卡片": "armor", "古鐘魔卡片": "armor", "虎蜥人卡片": "armor",
"鐘怪卡片": "armor", "鐘塔守護者卡片": "armor", "卡崙卡片": "armor", "劍魚卡片": "armor", "舞獅卡片": "armor",
"RSX-0806卡片": "armor", "迪塔勒泰晤勒卡片": "armor", "魔王夢羅克卡片": "armor", "絕望之神夢羅克卡片": "armor",
"怒火九尾狐卡片": "armor", "邪惡向日葵卡片": "armor", "天怒天使卡片": "armor", "古代天怒天使卡片": "armor",
"深淵支配者戰甲卡片": "armor", "戰死者神官卡片": "armor", "塔奧群卡卡片": "armor", "沙漠幼狼卡片": "armor",
// 披肩卡
"幽靈劍士卡片": "garment", "禿鷹卡片": "garment", "白幽靈卡片": "garment", "九尾狐卡片": "garment", "裘卡卡片": "garment",
"小巴風特卡片": "garment", "巴風特.Jr卡片": "garment", "鳥人哈比卡片": "garment", "獅鷲獸卡片": "garment",
"廢氣魔卡片": "garment", "惡靈卡片": "garment", "迷幻之王卡片": "garment", "獸人嬰兒卡片": "garment",
"無頭騾卡片": "garment", "傀儡娃娃卡片": "garment", "憤怒九尾狐卡片": "garment", "幻影獵蠅卡片": "garment",
"幻影小巴風特卡片": "garment", "惨叫的妖精卡片": "garment", "慘叫的妖精卡片": "garment",
"死神之影卡片": "garment", "亡者之主迪斯卡片": "garment",
// 鞋子卡
"黑狐卡片": "shoes", "轉轉蛋卡片": "shoes", "木乃伊犬卡片": "shoes", "殭屍龍卡片": "shoes", "鬼女卡片": "shoes",
"月夜貓卡片": "shoes", "憤怒月夜貓卡片": "shoes", "俄塞里斯卡片": "shoes", "阿蒙拉卡片": "shoes",
"黑暗之王卡片": "shoes", "汚染黑暗之王卡片": "shoes", "狂暴殭屍卡片": "shoes", "邪骸戰俘卡片": "shoes",
"腐屍卡片": "shoes", "殭屍卡片": "shoes", "綠棉蟲卡片": "shoes", "野豬卡片": "shoes", "小野豬卡片": "shoes",
"雪熊卡片": "shoes", "冰泰坦卡片": "shoes", "虎人卡片": "shoes", "墮落大神官卡片": "shoes",
"幻影風靈龜卡片": "shoes", "邪惡泰迪熊卡片": "shoes", "閃亮泰迪熊卡片": "shoes",
// 頭飾卡
"樹精卡片": "head_top", "長老樹精卡片": "head_top", "魔菇卡片": "head_top", "毒魔菇卡片": "head_top",
"馬丁卡片": "head_top", "蜂兵卡片": "head_top", "小惡魔卡片": "head_top", "獸人英雄卡片": "head_top",
"法老王卡片": "head_top", "夢魘卡片": "head_top", "甜美夢魘卡片": "head_top", "鐘乳石巨石怪卡片": "head_top",
"飛行魔書卡片": "head_top", "雙子星-S58卡片": "head_top", "齊爾-D-01卡片": "head_top", "貝思波卡片": "head_top",
"凱特莉娜卡片": "head_top", "戰死者超魔導卡片": "head_top", "星界魔導士卡片": "head_top", "蟻后卡片": "head_top",
"白素貞卡片": "head_top", "黑蛇王卡片": "head_top", "假面鬼卡片": "head_top", "賽依連卡片": "head_top",
"混沌巴風特卡片": "head_top", "無名劍士賽依連卡片": "head_top", "賽依連MVP卡片": "head_top",
// 飾品卡
"溜溜猴卡片": "acc", "庫克雷卡片": "acc", "克瑞米卡片": "acc", "傑洛米卡片": "acc", "螳螂卡片": "acc",
"狸貓卡片": "acc", "獸人弓箭手卡片": "acc", "犬妖弓箭手卡片": "acc", "邪骸海盜卡片": "acc",
"白鼠卡片": "acc", "海星卡片": "acc", "人魚卡片": "acc", "大嘴烏賊卡片": "acc", "烏賊卡片": "acc",
"妖道卡片": "acc", "鬼火卡片": "acc", "公盜蟲卡片": "acc", "母盜蟲卡片": "acc", "大盜蟲卡片": "acc",
"捲甲蟲卡片": "acc", "黑蟻卡片": "acc", "兵蟻卡片": "acc", "石像怪卡片": "acc", "單眼蟲卡片": "acc",
"龐德卡片": "acc", "雪怪卡片": "acc", "別西卜卡片": "acc", "伊夫利特卡片": "acc",
"小丑卡片": "acc", "梟裊男爵卡片": "acc", "鴞裊男爵卡片": "acc", "鴞裊首領卡片": "acc",
"波伊塔塔卡片": "acc", "博依塔塔卡片": "acc", "覺醒冰暴騎士卡片": "acc",
"星界之王納格法爾卡片": "acc", "耶夢加得卡片": "acc", "瑪嘉雷特卡片": "acc",
"戰死者十字刺客卡片": "acc", "次元的人間型卡片": "acc", "次元的精神型卡片": "acc"
};
const TARGET_CN_LABEL = {
weapon: "武器卡", shield: "盾牌卡", armor: "鎧甲卡",
garment: "披肩卡", shoes: "鞋子卡", head_top: "頭飾卡", acc: "飾品卡"
};
function detectCardTarget(name, c) {
if (c && c.target) return c.target;
if (RO_CARD_TARGET_MAP[name]) return RO_CARD_TARGET_MAP[name];
if (c) {
if (c.sizeSmall || c.sizeMed || c.sizeLarge) return "weapon";
if ((c.flee || 0) >= 12 && !(c.atk || 0) && !(c.matk || 0)) return "garment";
if ((c.def || 0) >= 12 && (c.hp || 0) >= 350 && !(c.atk || 0)) return "shield";
if ((c.hp || 0) >= 250 && (c.def || 0) > 0 && !(c.atk || 0) && !(c.matk || 0)) return "armor";
if ((c.aspd || 0) > 0 && !(c.atk || 0)) return "shoes";
if ((c.crit || 0) >= 6 && (c.flee || 0) > 0) return "acc";
}
return "weapon";
}
for (const name in NEW_CARDS) {
if (!CARD_DB.some(function (c) { return c.name === name; })) {
const c = NEW_CARDS[name];
const tSlot = detectCardTarget(name, c);
const tLabel = TARGET_CN_LABEL[tSlot] || "武器卡";
let autoDesc = c.desc || "";
if (!autoDesc) {
const parts = [];
if (c.atk) parts.push("物理攻擊+" + c.atk);
if (c.matk) parts.push("魔法攻擊+" + c.matk);
if (c.def) parts.push("防禦力+" + c.def);
if (c.hp) parts.push("MaxHP+" + c.hp);
if (c.hit) parts.push("命中+" + c.hit);
if (c.flee) parts.push("迴避+" + c.flee);
if (c.crit) parts.push("暴擊+" + c.crit);
if (c.aspd) parts.push("攻速+" + Math.round(c.aspd * 100) + "%");
if (c.sizeSmall) parts.push("對小型魔物物傷+" + Math.round(c.sizeSmall * 100) + "%");
if (c.sizeMed) parts.push("對中型魔物物傷+" + Math.round(c.sizeMed * 100) + "%");
if (c.sizeLarge) parts.push("對大型魔物物傷+" + Math.round(c.sizeLarge * 100) + "%");
autoDesc = tLabel + ": " + (parts.length > 0 ? parts.join("、") : "全屬性微幅強化");
}
CARD_DB.push({ id: "card_" + name, name: name, target: tSlot, atk: c.atk || 0, matk: c.matk || 0, def: c.def || 0, desc: autoDesc });
}
}

      // 補齊正版 RO 套卡中原本遊戲地圖缺少的 21 張經典套卡成員（開放於虛擬拍賣場與百科查詢取得）
    const MISSING_OFFICIAL_SET_CARDS = {
      "果樹龜卡片": { target: "garment", crit: 3, flee: 3, critRaceBrute: 0.20, desc: "披肩卡: CRIT+3, 動物系暴擊傷害+20% (原版果樹龜卡)" },
      "銀月魔女卡片": { target: "armor", def: 6, autoHealHit: true, desc: "鎧甲卡: DEF+6, 受到物理傷害時有機率對自己施展《治癒術 Lv.3》 (原版銀月魔女卡)" },
      "苗娃佩瑞絲卡片": { target: "shield", def: 5, resNeutral: 0.05, desc: "盾牌卡: DEF+5, 對無屬性攻擊抗性+5% (原版苗娃佩瑞絲卡)" },
      "米雅畢卡片": { target: "shoes", matk: 12, spPct: 0.10, skillBoost: { names: ["冰箭術"], pct: 0.05 }, desc: "鞋子卡: MaxSP+10%, 《冰箭術》傷害+5% (原版米雅畢卡)" },
      "血蝴蝶卡片": { target: "acc", matk: 10, uninterruptible: true, skillBoost: { names: ["火箭術"], pct: 0.05 }, desc: "飾品卡: 詠唱不會被中斷(變動詠唱+30%), 《火箭術》傷害+5% (原版血蝴蝶卡)" },


      "刺尾蜻蜓卡片": { target: "garment", flee: 10, aspd: 0.02, skillBoost: { names: ["二連矢", "箭雨"], pct: 0.05 }, desc: "披肩卡: AGI+1, FLEE+10, 《二連矢》《箭雨》傷害+5% (原版刺尾蜻蜓卡)" },
      "鱷魚人卡片": { target: "acc", resRanged: 0.05, atk: 8, desc: "飾品卡: 受到遠距離物理傷害減少 5% (原版鱷魚人卡)" },
      "綠貝勒斯卡片": { target: "shoes", hpPct: 0.10, hp: 350, desc: "鞋子卡: VIT+1, MaxHP+10% (原版綠貝勒斯卡)" },
      "猴桃木卡片": { target: "shield", def: 10, hp: 250, desc: "盾牌卡: 物理攻擊時機率自動念咒《治癒術 Lv.1》 (原版猴桃木卡)" },
      "紙妖卡片": { target: "weapon", crit: 10, atk: 15, critDmgPct: 0.20, desc: "武器卡: 暴擊傷害+20% (每次攻擊消耗 SP 1，原版紙妖卡)" },
      "狂暴野貓卡片": { target: "shoes", flee: 10, aspd: 0.03, desc: "鞋子卡: AGI+1 (原版狂暴野貓卡)" },
      "火忍西怒畢卡片": { target: "acc", flee: 8, aspd: 0.03, desc: "飾品卡: AGI+1, 受擊機率自動發動《偽裝》 (原版火忍西怒畢卡)" },
      "小花豹卡片": { target: "armor", def: 6, crit: 3, desc: "鎧甲卡: LUK+3 (商人系裝備鎧甲永不損壞，原版小花豹卡)" },
      "奈吉鳥卡片": { target: "garment", flee: 8, crit: 3, desc: "披肩卡: 暴擊傷害+10% (原版奈吉鳥卡)" },
      "兔斯拉卡片": { target: "shoes", hp: 200, sp: 40, def: 4, desc: "鞋子卡: VIT+1 (原版兔斯拉卡)" },
      "阿克坦卡片": { target: "weapon", atk: 15, raceDemon: 0.20, desc: "武器卡: 對惡魔系物理傷害+20% (原版阿克坦卡)" },
      "廢鐵暖爐卡片": { target: "armor", def: 10, hp: 300, desc: "鎧甲卡: INT+1, DEF+2 (原版廢鐵暖爐卡)" },
      "希爾隊長卡片": { target: "shoes", atk: 15, crit: 5, desc: "鞋子卡: 暴擊傷害+10%, CRIT+2 (原版希爾隊長卡)" },
      "赤焰小惡魔卡片": { target: "head_top", matk: 15, atk: 15, desc: "頭飾卡: 物理與魔法攻擊力微幅提升 (原版赤焰小惡魔卡)" },
      "七彩大嘴鳥卡片": { target: "garment", def: 8, mdef: 8, desc: "披肩卡: DEF+3, MDEF+3 (原版七彩大嘴鳥卡)" },
      "萬聖魔卡片": { target: "weapon", atk: 12, raceUndead: 0.20, desc: "武器卡: 對不死系物理傷害+20% (原版萬聖魔卡)" },
      "南瓜魂卡片": { target: "weapon", atk: 12, raceDemon: 0.20, desc: "武器卡: 對惡魔系物理傷害+20% (原版南瓜魂卡)" }
    };

    Object.assign(MISSING_OFFICIAL_SET_CARDS, {
      "風靈龜卡片": { target: "weapon", critDmg: 0.10, critRaceDemiHuman: 0.07, crit: 2, desc: "武器卡: 暴擊傷害+10%, 對人形系暴擊率與暴擊傷害提升 (原版風靈龜卡)" },
      "果樹龜卡片": { target: "head_top", crit: 3, flee: 3, desc: "頭飾卡: CRIT+3, FLEE+3, 暗/不死屬性耐性-15% (原版果樹龜頭具卡)" },
      "岩石龜卡片": { target: "armor", def: 4, mdef: 4, desc: "鎧甲卡: DEF+4, MDEF+4 (原版岩石龜卡)" },
      "水靈龜卡片": { target: "shoes", hp: 300, skillBoost: { names: ["狂擊"], pct: 0.15 }, desc: "鞋子卡: MaxHP+300, 精煉+9以上《狂擊》傷害+15% (原版水靈龜卡)" },
      "火焰龜卡片": { target: "acc", crit: 3, flee: 3, desc: "飾品卡: CRIT+3, 劍士系列裝備時完全迴避+3 (原版火焰龜卡)" },
      "阿克坦卡片": { target: "armor", def: 12, mdef: 5, desc: "鎧甲卡: 依武器精煉度追加提升DEF, 念屬性耐性-15% (原版阿克坦卡)" },
      "紙妖卡片": { target: "weapon", crit: 8, atk: 15, critDmgPct: 0.20, attackSpDrain: 1, desc: "武器卡: 暴擊傷害+20%, 每次攻擊時 SP-1 (原版紙妖卡)" },
      "邪骸浪人卡片": { target: "garment", flee: 20, autoIntimidate: true, desc: "披肩卡: 物理攻擊時 2% 機率自動施展《脅持 Lv.1》; 盜賊系裝備時 FLEE+20 (原版邪骸浪人卡)" },
      "狂暴野貓卡片": { target: "shoes", flee: 8, luckyDodge: 5, desc: "鞋子卡: AGI+1; 盜賊系列裝備時完全迴避+5 (原版狂暴野貓卡)" },
      "火忍西怒畢卡片": { target: "acc", flee: 5, aspd: 0.02, desc: "飾品卡: AGI+1 (原版火忍西怒畢卡)" },
      "舞獅卡片": { target: "acc", flee: 5, crit: 3, desc: "飾品卡: AGI+1, CRIT+3 (原版舞獅卡)" },
      "瓢蟲卡片": { target: "head_top", def: 1, mdef: 3, desc: "頭飾卡: DEF+1, 對沉默攻擊抗性+20% (原版瓢蟲卡)" },
      "闇●盜賊卡片": { target: "acc", atk: 10, autoStripArmorLv1: true, desc: "飾品卡: 物理攻擊時有機率自動施展《卸除鎧甲 Lv.1》 (原版闇●盜賊卡)" },
      "拉鍊熊卡片": { target: "weapon", atk: 30, attackSpDrain: 1, desc: "武器卡: ATK+30; 每次物理攻擊時 SP-1; 商人系列裝備時武器不會受損 (原版拉鍊熊卡)" },
      "小花豹卡片": { target: "armor", luk: 3, def: 3, desc: "鎧甲卡: LUK+3; 商人系列裝備時鎧甲不會受損 (原版小花豹卡)" },
      "奈吉鳥卡片": { target: "shoes", str: 1, vit: 1, hp: 150, desc: "鞋子卡: STR+1, VIT+1 (原版奈吉鳥卡)" },
      "邪惡禮盒卡片": { target: "head_top", luk: 2, giftBoxDrop: true, desc: "頭飾卡: 擊殺魔物時有機率掉落禮物箱 (原版邪惡禮盒卡)" },
      "兔斯拉卡片": { target: "acc", luk: 2, polymoprhChaos: true, desc: "飾品卡: 物理攻擊時有機率將目標魔物變形並造成混亂重創 (原版兔斯拉卡)" },
      "摩爾卡片": { target: "head_top", int: 2, mdef: 3, desc: "頭飾卡: INT+2, MDEF+3 (原版摩爾卡)" },
      "摩卡卡片": { target: "acc", atk: 8, autoBashProc: true, desc: "飾品卡: 物理攻擊時有機率自動施展《狂擊 Lv.1》(習得 Lv.10 則施展 Lv.10) (原版摩卡卡)" },
      "飛行魔書卡片": { target: "head_top", int: 2, mdef: 1, matk: 12, sp: 60, desc: "頭飾卡: INT+1; 服事系列裝備時再追加 INT+1, MDEF+1 (原版飛行魔書卡)" },
      "海豹寶寶卡片": { target: "weapon", hit: 10, flee: 3, crit: 9, desc: "武器卡: HIT+10, FLEE+3; 服事系列裝備時對惡魔/不死系 CRIT+9 (原版海豹寶寶卡)" },
      "甜餅人卡片": { target: "acc", luk: 2, matk: 12, skillBoost: { names: ["神聖之光"], pct: 0.10 }, desc: "飾品卡: LUK+2, 《神聖之光》傷害+10% (原版甜餅人卡)" },
      "邪惡向日葵卡片": { target: "armor", def: 6, autoBlessingHit: true, desc: "鎧甲卡: 受到物理傷害時 3% 機率自動施展《天使之賜福 Lv.2》(習得 Lv.10 則施展 Lv.10) (原版邪惡向日葵卡)" },
      "猴桃木卡片": { target: "shield", def: 10, hp: 250, autoHealAttack: true, desc: "盾牌卡: 物理攻擊時 2% 機率自動施展《治癒術 Lv.1》(習得 Lv.10 則施展 Lv.10) (原版猴桃木卡)" },
      "廢鐵暖爐卡片": { target: "armor", atk: 5, int: 1, def: 10, hp: 300, desc: "鎧甲卡: ATK+5, INT+1 (原版廢鐵暖爐卡)" }
    });




    for (const mName in MISSING_OFFICIAL_SET_CARDS) {
      const mc = MISSING_OFFICIAL_SET_CARDS[mName];
      NEW_CARDS[mName] = Object.assign({ type: "card" }, mc);
      const existC = CARD_DB.find(function (c) { return c.name === mName; });
      if (existC) {
        existC.target = mc.target;
        existC.atk = mc.atk || 0;
        existC.matk = mc.matk || 0;
        existC.def = mc.def || 0;
        existC.desc = mc.desc;
      } else {
        CARD_DB.push({ id: "card_" + mName, name: mName, target: mc.target, atk: mc.atk || 0, matk: mc.matk || 0, def: mc.def || 0, desc: mc.desc });
      }
    }



    // 正版 RO Online 套卡歸屬對照表（全部 10 大官方經典職業套卡）
    const OFFICIAL_SET_CARD_MAP = {
      "岩石龜卡片": ["⚔️劍士系五龜套裝"],
      "水靈龜卡片": ["⚔️劍士系五龜套裝", "🛡️十字軍四龜套裝"],
      "火焰龜卡片": ["⚔️劍士系五龜套裝", "🛡️十字軍四龜套裝"],
      "風靈龜卡片": ["⚔️劍士系五龜套裝"],
      "果樹龜卡片": ["⚔️劍士系五龜套裝", "🛡️十字軍四龜套裝"],

      "鳥人哈比卡片": ["🔮魔法師系六卡套裝"],
      "妖仙女卡片": ["🔮魔法師系六卡套裝"],
      "銀月魔女卡片": ["🔮魔法師系六卡套裝"],
      "苗娃佩瑞絲卡片": ["🔮魔法師系六卡套裝"],
      "米雅畢卡片": ["🔮魔法師系六卡套裝"],
      "血蝴蝶卡片": ["🔮魔法師系六卡套裝"],
      "虎蜥人卡片": ["🏹弓箭手系五卡套裝", "🎵詩人/舞孃系五卡套裝"],
      "玩具士兵卡片": ["🏹弓箭手系五卡套裝", "🎵詩人/舞孃系五卡套裝"],
      "人魚士兵卡片": ["🏹弓箭手系五卡套裝"],
      "綠貝勒斯卡片": ["🎵詩人/舞孃系五卡套裝"],
      "刺尾蜻蜓卡片": ["🏹弓箭手系五卡套裝", "🎵詩人/舞孃系五卡套裝"],
      "鱷魚人卡片": ["🏹弓箭手系五卡套裝", "🎵詩人/舞孃系五卡套裝"],
      "飛行魔書卡片": ["✝️服事系五卡套裝", "👊武道家系四卡套裝"],
      "海豹寶寶卡片": ["✝️服事系五卡套裝", "👊武道家系四卡套裝"],
      "甜餅人卡片": ["✝️服事系五卡套裝", "👊武道家系四卡套裝"],
      "邪惡向日葵卡片": ["✝️服事系五卡套裝"],
      "猴桃木卡片": ["✝️服事系五卡套裝"],
      "邪骸浪人卡片": ["🗡️盜賊系五卡套裝", "🎭流氓系五卡套裝"],
      "舞獅卡片": ["🗡️盜賊系五卡套裝"],
      "紙妖卡片": ["🗡️盜賊系五卡套裝"],
      "狂暴野貓卡片": ["🗡️盜賊系五卡套裝", "🎭流氓系五卡套裝"],
      "火忍西怒畢卡片": ["🗡️盜賊系五卡套裝", "🎭流氓系五卡套裝"],
      "瓢蟲卡片": ["🎭流氓系五卡套裝"],
      "闇●盜賊卡片": ["🎭流氓系五卡套裝"],
      "拉鍊熊卡片": ["💰商人系五卡套裝", "⚗️鍊金術師系五卡套裝"],
      "小花豹卡片": ["💰商人系五卡套裝", "⚗️鍊金術師系五卡套裝"],
      "奈吉鳥卡片": ["💰商人系五卡套裝", "⚗️鍊金術師系五卡套裝"],
      "邪惡禮盒卡片": ["💰商人系五卡套裝"],
      "兔斯拉卡片": ["💰商人系五卡套裝"],
      "摩爾卡片": ["⚗️鍊金術師系五卡套裝"],
      "摩卡卡片": ["⚗️鍊金術師系五卡套裝"],
      "阿克坦卡片": ["🛡️十字軍四龜套裝"],
      "廢鐵暖爐卡片": ["👊武道家系四卡套裝"],
      "萬聖魔卡片": ["🌱初心者雙卡套裝"],
      "南瓜魂卡片": ["🌱初心者雙卡套裝"]
    };

    CARD_DB.forEach(function (cd) {
      const tags = OFFICIAL_SET_CARD_MAP[cd.name];
      if (tags && tags.length > 0 && !(cd.desc || "").includes("【✨正版套裝：")) {
        cd.desc = (cd.desc || "") + " 【✨正版套裝：" + tags.join("／") + "】";
      }
    });
    for (const cName in NEW_CARDS) {
      const tags = OFFICIAL_SET_CARD_MAP[cName];
      if (tags && tags.length > 0 && NEW_CARDS[cName] && NEW_CARDS[cName].desc && !NEW_CARDS[cName].desc.includes("【✨正版套裝：")) {
        NEW_CARDS[cName].desc += " 【✨正版套裝：" + tags.join("／") + "】";
      }
    }
}

    } catch (e) {}


    // ==================== 魔物體型（大/中/小）與武器體型修正引擎 ====================
    const SMALL_MOBS = new Set([
    "波利","瘋兔","綠棉蟲","蟲蛹","小雞","蝗蟲","搖滾蝗蟲","沙漠幼狼","魔菇","蒼蠅","蜂兵","土波利","羅達蛙",
    "波波利","克瑞米","彩蝶精靈","獵蠅","盜蟲","白鼠","盜蟲卵","綠蝙蝠","浮勒盜蟲","紅蝙蝠","毒蘑菇","母盜蟲",
    "吸血蝙蝠","黑蘑菇","大盜蟲","捲甲蟲","公盜蟲","幽靈波利","轉轉蛋","鬼火","水母","海星","庫克雷","海葵",
    "螃蟹","貝殼魔靈","烏賊","劍魚","三葉蟲","魔鍋蛋","黑蟻","兵蟻","黑蛇","海豹寶寶","薑餅人","禮物箱",
    "冰波利","甜餅人","邪惡禮盒","毒魔菇","單眼蟲","波利之王","小精靈","狂暴小惡魔"
    ]);

    const LARGE_MOBS = new Set([
    "長老樹精","大嘴鳥","大腳熊","殭屍龍","九尾狐","畢帝特飛龍","古鐘魔","小巴風特","大嘴烏賊","異變魚",
    "水靈龜","海神","礦工魔","狂暴木乃伊","阿努比斯","米洛斯","狂暴米洛斯","阿努比斯首領","雪熊","鐘怪",
    "鐘塔守護者","古鐘魔精英","鴞裊首領","鴞裊男爵","虎蜥人","獸人戰士長","畢帝特地龍","史汀","石像怪",
    "深淵騎士","卡利斯格","烈焰魔","熔岩巨石怪","夢魘狂暴者","七彩地龍","七彩飛龍","火焰龜","火蜥蜴",
    "劍士監護人","弓箭手監護人"
    ]);

    function resolveMobSize(mobName) {
    const n = String(mobName || "");
    if (n.includes("MVP") || LARGE_MOBS.has(n)) return "大";
    if (SMALL_MOBS.has(n)) return "小";
    return "中";
    }

    function applyAllMobSizes() {
    [fullMaps, (typeof MAPS !== "undefined" ? MAPS : null)].forEach(function (db) {
    if (!db) return;
    for (const k in db) {
    (db[k].mobs || []).forEach(function (m) {
    if (!m.size) m.size = resolveMobSize(m.name);
    });
    }
    });
    }
    applyAllMobSizes();

    const WEAPON_SIZE_TABLE = {
    bare:   { "小": 1.00, "中": 1.00, "大": 1.00 },
    dagger: { "小": 1.00, "中": 0.75, "大": 0.50 },
    sword1: { "小": 0.75, "中": 1.00, "大": 0.75 },
    sword2: { "小": 0.75, "中": 0.75, "大": 1.00 },
    spear1: { "小": 0.75, "中": 0.75, "大": 1.00 },
    spear2: { "小": 0.75, "中": 0.75, "大": 1.00 },
    axe1:   { "小": 0.50, "中": 0.75, "大": 1.00 },
    axe2:   { "小": 0.50, "中": 0.75, "大": 1.00 },
    mace:   { "小": 1.00, "中": 1.00, "大": 1.00 },
    staff:  { "小": 1.00, "中": 1.00, "大": 0.75 },
    book:   { "小": 1.00, "中": 1.00, "大": 0.75 },
    katar:  { "小": 0.75, "中": 1.00, "大": 0.75 },
    bow:    { "小": 1.00, "中": 1.00, "大": 0.75 },
    inst:   { "小": 1.00, "中": 1.00, "大": 1.00 },
    whip:   { "小": 1.00, "中": 1.00, "大": 1.00 },
    knuckle:{ "小": 1.00, "中": 0.75, "大": 0.50 }
    };

    function detectWeaponCategory(wName, is2H) {
    const w = String(wName || "");
    if (!w) return "bare";
    if (w.includes("拳刃")) return "katar";
    if (w.includes("短劍") || w.includes("短錐")) return "dagger";
    if (w.includes("矛") || w.includes("三叉戟")) return is2H ? "spear2" : "spear1";
    if (w.includes("斧")) return is2H ? "axe2" : "axe1";
    if (w.includes("劍")) return is2H ? "sword2" : "sword1";
    if (w.includes("弓")) return "bow";
    if (w.includes("杖")) return "staff";
    if (w.includes("日記") || w.includes("書")) return "book";
    if (w.includes("琴") || w.includes("吉他")) return "inst";
    if (w.includes("鞭")) return "whip";
    if (w.includes("拳套")) return "knuckle";
    return "mace";
    }

    window.RO_SIZE_SYS = {
    resolveMobSize: resolveMobSize,
    applyAllMobSizes: applyAllMobSizes,
    getWeaponSizeMod: function (c, mob) {
    const mSize = (mob && mob.size) ? mob.size : resolveMobSize(mob && mob.name);
    const eqObj = (c && (c.equip || c.eq)) || {};
    const rHand = eqObj.rHand;
    let wName = "", is2H = false;
    if (rHand) {
    const dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === rHand.dbId; }) : null;
    wName = dbObj ? dbObj.name : (rHand.name || "");
    is2H = dbObj ? (dbObj.hand === "2h") : !!rHand.twoHand;
    }

    const cat = detectWeaponCategory(wName, is2H);
    let mod = (WEAPON_SIZE_TABLE[cat] && WEAPON_SIZE_TABLE[cat][mSize]) || 1.0;
    if ((cat === "spear1" || cat === "spear2") && mSize === "中" && (c.job === "rune_knight" || c.job === "dragon_knight" || c.job === "knight" || c.job === "royal_guard" || c.job ===     "imperial_guard")) {
    mod = 1.0;
    }

    let ignorePenalty = false;
    if (c && c._buffs && c._buffs.weapon_perfection && c._buffs.weapon_perfection > Date.now()) ignorePenalty = true;
    if (typeof state !== "undefined" && Array.isArray(state.chars)) {
    const partyId = c.partyId;
    if (partyId) {
    const hasPerfection = state.chars.some(function (m) {
    return m && m.partyId === partyId && m.map === c.map && m.hp > 0 && m._buffs && m._buffs.weapon_perfection && m._buffs.weapon_perfection > Date.now();
    });
    if (hasPerfection) ignorePenalty = true;
    }
    }

    let cardBonus = 0;
    for (const slot in eqObj) {
    const item = eqObj[slot];
    if (!item || !Array.isArray(item.cards)) continue;
    item.cards.forEach(function (cid) {
    const cName = String(cid).replace(/^card_?/, "");
    if (cName === "海盜之王卡片") ignorePenalty = true;
    const cd = NEW_CARDS[cName];
    if (cd) {
    if (mSize === "小" && cd.sizeSmall) cardBonus += cd.sizeSmall;
    if (mSize === "中" && cd.sizeMed) cardBonus += cd.sizeMed;
    if (mSize === "大" && cd.sizeLarge) cardBonus += cd.sizeLarge;
    }
    });
    }

    if (ignorePenalty && mod < 1.0) mod = 1.0;
    return { size: mSize, mod: mod, bonus: cardBonus, totalMult: mod * (1 + cardBonus) };
    }
    };

      const OFFICIAL_SET_CARD_NAMES = new Set([
        "岩石龜卡片", "水靈龜卡片", "火焰龜卡片", "風靈龜卡片", "果樹龜卡片",
        "鳥人哈比卡片", "妖仙女卡片", "銀月魔女卡片", "苗娃佩瑞絲卡片", "米雅畢卡片", "血蝴蝶卡片",
        "虎蜥人卡片", "玩具士兵卡片", "人魚士兵卡片", "綠貝勒斯卡片", "刺尾蜻蜓卡片", "鱷魚人卡片",
        "飛行魔書卡片", "甜餅人卡片", "海豹寶寶卡片", "邪惡向日葵卡片", "猴桃木卡片",
        "邪骸浪人卡片", "舞獅卡片", "紙妖卡片", "狂暴野貓卡片", "火忍西怒畢卡片",
        "瓢蟲卡片", "闇●盜賊卡片",
        "拉鍊熊卡片", "邪惡禮盒卡片", "小花豹卡片", "奈吉鳥卡片", "兔斯拉卡片",
        "摩爾卡片", "摩卡卡片",
        "阿克坦卡片", "七彩大嘴鳥卡片", "廢鐵暖爐卡片", "赤焰小惡魔卡片", "吸血蝙蝠卡片",

        "萬聖魔卡片", "南瓜魂卡片"
      ]);


      window.calcCardDropPct = function (mapKey, cardName, isMvp) {
        const mObj = (typeof MAPS !== "undefined" && MAPS[mapKey]) ? MAPS[mapKey] : fullMaps[mapKey];
        const mTitle = (mObj && mObj.name) || "";
        const lvMatch = mTitle.match(/Lv\.(\d+)/);
        const minLv = lvMatch ? parseInt(lvMatch[1], 10) : 1;
        if (isMvp) {
          return minLv >= 80 ? 0.5 : 0.8;
        }
        let basePct = 0.06;
        if (minLv >= 80) basePct = 0.02;
        else if (minLv >= 60) basePct = 0.035;
        const cleanCName = String(cardName || "").replace(/^card_?/, "");
        if (OFFICIAL_SET_CARD_NAMES.has(cleanCName)) {
          basePct *= 0.65;
        }
        return basePct;
      };

      function resolveMobMeta(mobName) {
      const n = String(mobName || "");
      let race = "無形", elem = "無";
      if (/波利|魔菇|樹精|森靈|向日葵|花|草|曼陀羅|花園/.test(n)) {
        race = "植物";
        elem = /火|炎|烈焰/.test(n) ? "火" : (/冰|水|波波利|毒/.test(n) ? (/毒|波波利/.test(n) ? "毒" : "水") : (/土波利/.test(n) ? "地" : (/幽靈波利|聖天使/.test(n) ? (/幽靈/.test(n) ? "念" : "聖") : (/惡魔波利/.test(n) ? "暗" : "地"))));
      } else if (/殭屍|腐屍|邪骸|木乃伊|俄塞里斯|死靈|幽靈|鬼女|鬼火|妖道|無頭|死神|屠夫|暗黑祭司|闇神官/.test(n)) {
        race = "不死";
        elem = /鬼火/.test(n) ? "火" : (/白幽靈|幽靈|惡靈/.test(n) ? "念" : (/闇神官|黑暗祭司|死靈/.test(n) ? "暗" : "不死"));
      } else if (/惡魔|小惡魔|巴風特|德古拉|男爵|迷幻|夢羅克|別西卜|阿努比斯|夢魘|裘卡|女妖|魔神|吸魂怪|小丑|假面/.test(n)) {
        race = "惡魔";
        elem = /赤焰|烈焰|伊夫利特/.test(n) ? "火" : "暗";
      } else if (/天使|監視者|慰勞者|執行者|阿爾基奧佩|蘭特克力斯/.test(n)) {
        race = "天使";
        elem = "聖";
      } else if (/龍|飛龍|地龍|畢帝特|貝勒斯|迪塔勒|半龍人/.test(n)) {
        race = "龍族";
        elem = /地龍|綠色/.test(n) ? "地" : (/冰|水/.test(n) ? "水" : (/風|飛龍|黃金/.test(n) ? "風" : "火"));
      } else if (/蟲|蟻|蜂|蒼蠅|獵蠅|蝶|蝗|蜈蚣|蠍|螳螂|蜻蜓|甲蟲|溫古力安特|三葉蟲|捲甲蟲/.test(n)) {
        race = "昆蟲";
        elem = /毒|蜈蚣/.test(n) ? "毒" : (/火|赤/.test(n) ? "火" : (/風|蝗|蜂|蝶|蜻蜓|蒼蠅|獵蠅/.test(n) ? "風" : "地"));
      } else if (/魚|蟹|烏賊|水母|海星|海葵|海豹|海神|鱷魚|龜|蛙/.test(n)) {
        race = "魚貝";
        elem = /火焰龜/.test(n) ? "火" : (/風靈龜/.test(n) ? "風" : (/岩石龜/.test(n) ? "地" : "水"));
      } else if (/狼|熊|狐|豬|虎|猴|豹|獅|貓|狗|貴賓犬|鼠|兔|雞|鷹|鳥|禿鷹|摩卡|牛|米洛斯|羊羹|大嘴鳥|魔羌|諾博斯|蛇|蜥/.test(n)) {
        race = "動物";
        elem = /九尾狐|火蜥蜴|七彩大嘴鳥|紅諾博斯/.test(n) ? "火" : (/雪熊|小雪獸|雪怪|冰霜蛇/.test(n) ? "水" : (/禿鷹|鷹|鳥|微風/.test(n) ? "風" : (/黑蛇|黑狐|地獄貴賓犬/.test(n) ? "暗" : "地")));
      } else if (/人魚|獸人|海盜|士兵|弓箭手|礦工|工人|刺客|魔導|神官|騎士|工匠|祭司|忍者|武士|女僕|首領|浪人|火槍兵|戰俘|狂戰士|彈弓手|戰士|艾勒梅斯|迪文|凱特莉娜|瑪嘉雷特|哈沃得|賽依連|人間型/.test(n)) {
        race = "人形";
        elem = /人魚/.test(n) ? "水" : (/獸人/.test(n) ? "地" : (/火忍/.test(n) ? "火" : (/闇●|污染|汚染|深淵/.test(n) ? "暗" : "無")));
      } else {
        race = "無形";
        elem = /火|炎|熔岩|卡浩|暖爐|伊夫利特/.test(n) ? "火" : (/冰|水/.test(n) ? "水" : (/風|微風/.test(n) ? "風" : (/石|泥|鐘|史汀|泰坦|迪靡克/.test(n) ? "地" : "無")));
      }
      return { race: race, elem: elem };
    }
    window.resolveMobMeta = resolveMobMeta;

    function getCharWornCardList(c) {
      const list = [];
      const eqObj = (c && (c.equip || c.eq)) || {};
      for (const slot in eqObj) {
        const item = eqObj[slot];
        if (!item) continue;
        const dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === item.dbId; }) : null;
        const iName = dbObj ? dbObj.name : (item.name || "");
        const eqSpec = NEW_EQUIPS[iName];
        if (eqSpec) list.push(Object.assign({ _name: iName, _isEq: true }, eqSpec));
        if (!Array.isArray(item.cards)) continue;
        item.cards.forEach(function (cid) {
          const cName = String(cid).replace(/^card_?/, "");
          const meta = NEW_CARDS[cName] || ((typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid || x.name === cName; }) : null);
          if (meta) list.push(Object.assign({ _name: cName }, meta));
        });
      }
      return list;
    }


    if (typeof getEqStats === "function" && !getEqStats.worldDbPatched) {
    const origGetEqStats = getEqStats;
    getEqStats = function (c) {
    const res = origGetEqStats(c) || { atk: 0, matk: 0, def: 0, mdef: 0, hp: 0 };
    res.hit = res.hit || 0; res.flee = res.flee || 0; res.crit = res.crit || 0; res.aspd = res.aspd || 0;
    res.mdef = res.mdef || 0;
    const eqObj = c.equip || c.eq || {};
    for (const slot in eqObj) {
    const item = eqObj[slot];
    if (!item) continue;
    const dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === item.dbId; }) : null;
    const iName = dbObj ? dbObj.name : (item.name || String(item.dbId || "").replace(/^(ex_|norm_|shop_)/, ""));
    const extra = NEW_EQUIPS[iName] || NORMAL_EQUIPS[iName] || {};
    res.hp += (extra.hp || 0);
    res.hit += (extra.hit || 0);
    res.flee += (extra.flee || 0);
    res.crit += (extra.crit || 0);
    res.aspd += (extra.aspd || 0);
    res.mdef += (extra.mdef || 0);
    if (Array.isArray(item.cards)) {
    item.cards.forEach(function (cid) {
    const cName = String(cid).replace(/^card_?/, "");
    const card = NEW_CARDS[cName];
    if (card) {
    res.hp += (card.hp || 0);
    res.hit += (card.hit || 0);
    res.flee += (card.flee || 0);
    res.crit += (card.crit || 0);
    res.aspd += (card.aspd || 0);
    res.mdef += (card.mdef || 0);
    }
    });
    }
    }
    return res;
    };
    getEqStats._worldDbPatched = true;
    }

    if (typeof getStats === "function" && !getStats._roOfficialCardsPatched) {
      const origGetStatsCard = getStats;
      getStats = function (c) {
        if (c && c.equip && c.stats) {
          let eqStr = 0, eqAgi = 0, eqVit = 0, eqInt = 0, eqDex = 0, eqLuk = 0;
          for (const sl in c.equip) {
            const it = c.equip[sl];
            if (!it) continue;
            const dbObj = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
            const iName = dbObj ? dbObj.name : (it.name || String(it.dbId || "").replace(/^(ex_|norm_|shop_)/, ""));
            const meta = NEW_EQUIPS[iName] || NORMAL_EQUIPS[iName];
            if (meta) {
              eqStr += meta.str || 0;
              eqAgi += meta.agi || 0;
              eqVit += meta.vit || 0;
              eqInt += meta.int || 0;
              eqDex += meta.dex || 0;
              eqLuk += meta.luk || 0;
            }
          }
          if (eqStr || eqAgi || eqVit || eqInt || eqDex || eqLuk) {
            c = Object.assign({}, c, {
              stats: {
                STR: (c.stats.STR || 1) + eqStr,
                AGI: (c.stats.AGI || 1) + eqAgi,
                VIT: (c.stats.VIT || 1) + eqVit,
                INT: (c.stats.INT || 1) + eqInt,
                DEX: (c.stats.DEX || 1) + eqDex,
                LUK: (c.stats.LUK || 1) + eqLuk
              }
            });
          }
        }
        const st = origGetStatsCard(c);
        const cards = getCharWornCardList(c);
         let hpPctAdd = 0, spPctAdd = 0, spFlatAdd = 0, hpRegenAdd = 0, spRegenAdd = 0, spRegenPctAdd = 0, luckyDodgeAdd = 0, healPctAdd = 0;

        cards.forEach(function (cd) {
          if (cd.hpPct) hpPctAdd += cd.hpPct;
          if (cd.spPct) spPctAdd += cd.spPct;
          if (cd.sp) spFlatAdd += cd.sp;
          if (cd.hpRegen) hpRegenAdd += cd.hpRegen;
          if (cd.spRegen) spRegenAdd += cd.spRegen;
          if (cd.spRegenPct) spRegenPctAdd += cd.spRegenPct;
          if (cd.luckyDodge) luckyDodgeAdd += cd.luckyDodge;
          if (cd.healPct) healPctAdd += cd.healPct;
          if (cd.intToAtk && c && c.stats && (c.stats.INT || 1) >= 8) {
            st.atk += Math.floor((c.stats.INT || 1) / 8) * 25;
          }
        });

        cards.forEach(function (cd) {
          if (cd.hpPerLv && c) st.maxHp += Math.floor((c.baseLv || 1) * cd.hpPerLv);
        });
        if (spFlatAdd) st.maxSp += spFlatAdd;
        if (hpPctAdd > 0) st.maxHp = Math.floor(st.maxHp * (1 + hpPctAdd));

        if (spPctAdd > 0) st.maxSp = Math.floor(st.maxSp * (1 + spPctAdd));
        if (hpRegenAdd) st.hpRegen = (st.hpRegen || 1) + hpRegenAdd;
        if (spRegenAdd) st.spRegen = (st.spRegen || 1) + spRegenAdd;
        if (spRegenPctAdd > 0) st.spRegen = Math.max(1, Math.floor((st.spRegen || 1) * (1 + spRegenPctAdd)));
        if (luckyDodgeAdd) st.luckyDodge = (st.luckyDodge || 1) + luckyDodgeAdd;
        if (healPctAdd) st.healMult = (st.healMult || 1) + healPctAdd;
        // 補齊一般裝備與卡片的 crit / hit / flee / aspd 面板加算
        const eqExtraNow = (typeof getEqStats === "function") ? getEqStats(c) : null;
        if (eqExtraNow) {
          if (eqExtraNow.crit) st.crit = (st.crit || 1) + eqExtraNow.crit;
          if (eqExtraNow.hit) st.hit = (st.hit || 1) + eqExtraNow.hit;
          if (eqExtraNow.flee) st.flee = (st.flee || 1) + eqExtraNow.flee;
          if (eqExtraNow.aspd) st.aspd = Math.max(0.20, Number(((st.aspd || 1) - eqExtraNow.aspd).toFixed(2)));
        }
        return st;

      };
      getStats._roOfficialCardsPatched = true;
    }

    if (typeof addLog === "function" && !addLog._roOfficialCardProcsPatched) {
      const prevAddLogCard = addLog;
      addLog = function (idx, msg, cls) {
        try {
          const c = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[idx] : null;
          const mob = (typeof mobs !== "undefined" && Array.isArray(mobs)) ? mobs[idx] : null;
          if (c && mob && typeof msg === "string") {
             const cards = getCharWornCardList(c);
            const mName = mob.name || "";
            const isMvp = mName.includes("MVP");
            const mMeta = resolveMobMeta(mName);
            const isDemiHuman = mMeta.race === "人形";
            const isDemon = mMeta.race === "惡魔";
            const isUndead = mMeta.race === "不死";
            const isOrcNormal = mName.includes("獸人") && !mName.includes("獸人英雄") && !mName.includes("獸人酋長");
            const isBrute = mMeta.race === "動物";
            const isFish = mMeta.race === "魚貝";
            const isPlant = mMeta.race === "植物";
            const isInsect = mMeta.race === "昆蟲";
            const isDragon = mMeta.race === "龍族";
            const isAngel = mMeta.race === "天使";
            const isFormless = mMeta.race === "無形";

            // 1. 攻擊時卡片／裝備種族、屬性、BOSS、遠距離與技能增傷
            if ((msg.includes("攻擊【") || msg.includes("施放")) && msg.includes("造成")) {
              const mDmg = msg.match(/造成 (\d+)/);
              if (mDmg) {
                const baseD = parseInt(mDmg[1], 10);
                let bonusMult = 0;
                const rHand = c.equip && (c.equip.r_hand || c.equip.rHand);
                const rDb = (rHand && typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === rHand.dbId; }) : null;
                const isRangedWep = !!(rDb && /弓|弩|琴|吉他|鞭/.test(rDb.name || ""));
                const isSkillCast = msg.includes("施放");
                const isCritHit = msg.includes("暴擊！");

                cards.forEach(function (cd) {
                  if (cd.bossDmgPct && isMvp) bonusMult += cd.bossDmgPct;
                  if (cd.raceDemiHuman && isDemiHuman) bonusMult += cd.raceDemiHuman;
                  if (cd.raceDemon && isDemon) bonusMult += cd.raceDemon;
                  if (cd.raceUndead && isUndead) bonusMult += cd.raceUndead;
                  if (cd.raceOrc && isOrcNormal) bonusMult += cd.raceOrc;
                  if (cd.raceBrute && isBrute) bonusMult += cd.raceBrute;
                  if (cd.raceFish && isFish) bonusMult += cd.raceFish;
                  if (cd.racePlant && isPlant) bonusMult += cd.racePlant;
                  if (cd.raceInsect && isInsect) bonusMult += cd.raceInsect;
                  if (cd.raceDragon && isDragon) bonusMult += cd.raceDragon;
                  if (cd.raceAngel && isAngel) bonusMult += cd.raceAngel;
                  if (cd.raceFormless && isFormless) bonusMult += cd.raceFormless;
                  if (cd.elemWater && mMeta.elem === "水") bonusMult += cd.elemWater;
                  if (cd.elemFire && mMeta.elem === "火") bonusMult += cd.elemFire;
                  if (cd.elemWind && mMeta.elem === "風") bonusMult += cd.elemWind;
                  if (cd.elemEarth && mMeta.elem === "地") bonusMult += cd.elemEarth;
                  if (cd.elemShadow && mMeta.elem === "暗") bonusMult += cd.elemShadow;
                  if (cd.elemUndead && mMeta.elem === "不死") bonusMult += cd.elemUndead;
                  if (cd.elemHoly && mMeta.elem === "聖") bonusMult += cd.elemHoly;
                  if (cd.elemNeutral && mMeta.elem === "無") bonusMult += cd.elemNeutral;
                  const isMagicSkill = isSkillCast && (msg.includes("魔法") || (typeof SKILLS !== "undefined" && Object.keys(SKILLS).some(function (skK) {
                    return SKILLS[skK] && SKILLS[skK].type === "magic" && msg.includes("《" + SKILLS[skK].name);
                  })));
                  if (cd.rangedPct && isRangedWep) bonusMult += cd.rangedPct;
                  if (cd.physPct && isSkillCast && !isMagicSkill) bonusMult += cd.physPct;
                  if (cd.magicPct && isMagicSkill) bonusMult += cd.magicPct;

                  if (cd.critDmgPct && isCritHit) bonusMult += cd.critDmgPct;
                  if (isCritHit) {
                    if (cd.critRaceBrute && isBrute) bonusMult += cd.critRaceBrute;
                    if (cd.critRaceDragon && isDragon) bonusMult += cd.critRaceDragon;
                    if (cd.critRaceFish && isFish) bonusMult += cd.critRaceFish;
                    if (cd.critRacePlant && isPlant) bonusMult += cd.critRacePlant;
                    if (cd.critElemNeutral && mMeta.elem === "無") bonusMult += cd.critElemNeutral;
                  }
                  if (cd.skillBoost && isSkillCast && Array.isArray(cd.skillBoost.names)) {
                    if (cd.skillBoost.names.some(function (sn) { return msg.includes("《" + sn); })) {
                      bonusMult += cd.skillBoost.pct;
                    }
                  }
                  if (cd.ignoreDefPct) bonusMult += cd.ignoreDefPct;

                  if (cd.ignoreDef && !isMvp && !msg.includes("魔法")) bonusMult += 0.25;
                  if (cd.defToAtk && !msg.includes("魔法")) {
                    const estDef = Math.max(10, Math.floor((mob.atk || 20) * 0.25));
                    mob.curHp -= Math.floor(baseD * Math.min(1.5, estDef / 100));
                  }
                  if (cd.allDmgPct) bonusMult += cd.allDmgPct;
                  if (cd.napalmBoost && (msg.includes("心靈爆破") || msg.includes("念力連擊"))) bonusMult += cd.napalmBoost;
                });
                const stSetChk = typeof getStats === "function" ? getStats(c) : null;
                if (stSetChk && stSetChk._archerAnimalInstakill && isBrute && !isMvp && msg.includes("攻擊【") && Math.random() < 0.04) {
                  const bruteComa = Math.max(baseD, Math.floor(mob.curHp * 0.65));
                  mob.curHp = Math.max(1, mob.curHp - bruteComa);
                  prevAddLogCard(idx, "🏹 【弓箭手五卡套裝】獵殺本能發動！使動物系【" + mName + "】陷入瀕死重創 (-" + bruteComa + " HP)！", "log-skill");
                }
                if (bonusMult > 0) {
                  const extraCardDmg = Math.floor(baseD * bonusMult);
                  mob.curHp -= extraCardDmg;
                }

                // 普攻觸發卡片自動念咒與範圍擴散
                if (msg.includes("攻擊【")) {
                  const stThiefRog = typeof getStats === "function" ? getStats(c) : null;
                  if (stThiefRog && stThiefRog._setAttackSpGain) {
                    c.sp = Math.min(stThiefRog.maxSp || 50, (c.sp || 0) + stThiefRog._setAttackSpGain);
                  }
                  if (stThiefRog && stThiefRog._rogueAutoStripArmor && (!mob._debuffs || (mob._debuffs.divest_armor || 0) <= Date.now()) && Math.random() < 0.05) {
                    if (!mob._debuffs) mob._debuffs = {};
                    const hasStripLv5 = (c.skills && (c.skills.divest_armor || 0) >= 5);
                    mob._debuffs.divest_armor = Date.now() + 20000;
                    prevAddLogCard(idx, "🎭 【流氓五卡套裝】自動施展《卸除鎧甲 " + (hasStripLv5 ? "Lv.5" : "Lv.1") + "》！目標承受物理傷害 +25% (20秒)！", "log-skill");
                  }
                  if (stThiefRog && stThiefRog._alchemistSetBonus && Math.random() < 0.025) {
                    c._adrenalineBoostUntil = Date.now() + 15000;
                    prevAddLogCard(idx, "⚗️ 【鍊金五卡套裝】自動施展《速度激發 Lv.1》！15秒內攻擊速度大幅提升！", "log-skill");
                  }
                  if (stThiefRog && stThiefRog._monkAutoAngelus && Math.random() < 0.05) {
                    if (!mob._debuffs) mob._debuffs = {};
                    mob._debuffs.signum_crucis = Date.now() + 18000;
                    prevAddLogCard(idx, "👊 【武道家四卡套裝】自動施展《天使之光 Lv.5》！目標防禦力大幅降低 (18秒)！", "log-skill");
                  }
                  cards.forEach(function (cd) {
                    if (cd.autoHealAttack && Math.random() < 0.02) {
                      const stHealM = typeof getStats === "function" ? getStats(c) : c;
                      const hasHeal10 = (c.skills && (c.skills.heal || 0) >= 10);
                      const hMult = hasHeal10 ? 7.5 : 2.0;
                      const hVal = Math.max(100, Math.floor(((c.baseLv || 10) + ((c.stats && c.stats.INT) || 10)) * hMult));
                      c.hp = Math.min(stHealM.maxHp || 100, (c.hp || 0) + hVal);
                      prevAddLogCard(idx, "🃏 【猴桃木卡片】自動施展《治癒術 " + (hasHeal10 ? "Lv.10" : "Lv.1") + "》恢復 +" + hVal + " HP！", "log-heal");
                    }

                    if (cd.autoBashProc && Math.random() < 0.04) {
                      const hasBash10 = (c.skills && (c.skills.bash || 0) >= 10);
                      const bashMult = hasBash10 ? 3.5 : 1.3;
                      const bashD = Math.floor(baseD * bashMult);
                      mob.curHp -= bashD;
                      prevAddLogCard(idx, "🃏 【摩卡卡片】自動施展《狂擊 " + (hasBash10 ? "Lv.10" : "Lv.1") + "》造成 " + bashD + " 點重擊傷害！", "log-skill");
                    }
                    if (cd.polymoprhChaos && !isMvp && Math.random() < 0.025) {
                      const polyD = Math.floor(baseD * 1.8);
                      mob.curHp -= polyD;
                      prevAddLogCard(idx, "🃏 【兔斯拉卡片】發動魔物變形混亂！造成 " + polyD + " 點額外傷害！", "log-skill");
                    }

                    if (cd.attackSpDrain && (c.sp || 0) > 0) {
                      c.sp = Math.max(0, (c.sp || 0) - cd.attackSpDrain);
                    }
                    if (cd.autoIntimidate && !(stThiefRog && stThiefRog._sealAutoIntimidate) && !isMvp && Math.random() < 0.02) {
                      const intimD = Math.floor(baseD * 1.5);
                      mob.curHp -= intimD;
                      prevAddLogCard(idx, "🃏 【邪骸浪人卡片】自動施展《脅持 Lv.1》追加 " + intimD + " 點突襲傷害！", "log-skill");
                    }
                    if (cd.autoStripArmorLv1 && (!mob._debuffs || (mob._debuffs.divest_armor || 0) <= Date.now()) && Math.random() < 0.03) {
                      if (!mob._debuffs) mob._debuffs = {};
                      mob._debuffs.divest_armor = Date.now() + 15000;
                      prevAddLogCard(idx, "🃏 【闇●盜賊卡片】自動施展《卸除鎧甲 Lv.1》！目標承受物理傷害 +25% (15秒)！", "log-skill");
                    }
                    if (cd.splashAoe && Array.isArray(mob._packMobs)) {

                      const splashD = Math.max(1, Math.floor(baseD * 0.50));
                      mob._packMobs.forEach(function (pm) { if (pm && pm.curHp > 0) pm.curHp -= splashD; });
                    }
                    if (cd.doubleAtkLv1 && Math.random() < 0.05) {
                      const hasNativeDa = (c.skills && (c.skills.double_attack || 0) > 1);
                      if (!hasNativeDa) {
                        mob.curHp -= baseD;
                        prevAddLogCard(idx, "🃏 【黑蛇卡片】觸發《二刀連擊 Lv.1》追加 " + baseD + " 點傷害！", "log-skill");
                      }
                    }
                    if (cd.autoMagnum && Math.random() < 0.04) {
                      const mbD = Math.floor(baseD * 2.5);
                      mob.curHp -= mbD;
                      if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm && pm.curHp > 0) pm.curHp -= mbD; });
                      prevAddLogCard(idx, "🃏 【" + cd._name + "】自動念咒《怒爆 Lv.10》全場轟出 " + mbD + " 點火屬性傷害！", "log-skill");
                    }
                    if (cd.autoMeteor && Math.random() < 0.03) {
                      const stM = typeof getStats === "function" ? getStats(c) : { matk: 50 };
                      const metD = Math.max(baseD, Math.floor((stM.matk || 50) * 4.5));
                      mob.curHp -= metD;
                      if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm && pm.curHp > 0) pm.curHp -= metD; });
                      prevAddLogCard(idx, "🃏 【" + cd._name + "】自動念咒《隕石術》全場轟出 " + metD + " 點火屬性傷害！", "log-skill");
                    }
                    if (cd.autoStormGust && Math.random() < 0.03) {
                      const stS = typeof getStats === "function" ? getStats(c) : { matk: 50 };
                      const sgD = Math.max(baseD, Math.floor((stS.matk || 50) * 4.5));
                      mob.curHp -= sgD;
                      if (Array.isArray(mob._packMobs)) mob._packMobs.forEach(function (pm) { if (pm && pm.curHp > 0) pm.curHp -= sgD; });
                      mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
                      prevAddLogCard(idx, "🃏 【" + cd._name + "】自動念咒《暴風雪》全場轟出 " + sgD + " 點冰傷並凍結敵人！", "log-skill");
                    }
                    if (cd.autoLightning && Math.random() < 0.05) {
                      const stL = typeof getStats === "function" ? getStats(c) : { matk: 50 };
                      const ltD = Math.max(baseD, Math.floor((stL.matk || 50) * 3.0));
                      mob.curHp -= ltD;
                      prevAddLogCard(idx, "🃏 【" + cd._name + "】自動念咒《雷擊術 Lv.5》追加 " + ltD + " 點風屬性傷害！", "log-skill");
                    }
                    if (cd.autoDispel && Math.random() < 0.05) {
                      if (!mob._debuffs) mob._debuffs = {};
                      mob._debuffs.dispel = Date.now() + 15000;
                      prevAddLogCard(idx, "🃏 【" + cd._name + "】自動念咒《魔法效果解除》削弱目標攻防！", "log-skill");
                    }
                    if (cd.autoComa && !isMvp && Math.random() < 0.02) {
                      const comaD = Math.max(baseD, Math.floor(mob.curHp * 0.65));
                      mob.curHp = Math.max(1, mob.curHp - comaD);
                      prevAddLogCard(idx, "🃏 【" + cd._name + "】觸發《瀕死一擊》重創【" + mName + "】" + comaD + " 點生命！", "log-skill");
                    }

                    if (cd.autoBashProc && Math.random() < 0.08) {
                      const bashDmg = Math.floor(baseD * 1.3);
                      mob.curHp -= bashDmg;
                      prevAddLogCard(idx, "🃏 【妖道卡片】自動念咒《狂擊 Lv.1》追加 " + bashDmg + " 點傷害！", "log-skill");
                    }
                    if (cd.autoLexAeterna && Math.random() < 0.03) {
                      if (!mob._debuffs) mob._debuffs = {};
                      mob._debuffs.lex_aeterna = Date.now() + 15000;
                      prevAddLogCard(idx, "🃏 【鴞裊男爵卡片】自動念咒《天使之怒 Lv.1》！目標下次受傷翻倍！", "log-skill");
                    }
                    if (cd.lifeSteal && Math.random() < 0.04) {
                      const stealHp = Math.max(10, Math.floor(baseD * 0.15));
                      const stHeal = typeof getStats === "function" ? getStats(c) : c;
                      c.hp = Math.min(stHeal.maxHp || 100, c.hp + stealHp);
                    }
                    if (cd.spDrain && Math.random() < 0.05) {
                      const stealSp = Math.max(5, Math.floor(baseD * 0.05));
                      const stSp = typeof getStats === "function" ? getStats(c) : c;
                      c.sp = Math.min(stSp.maxSp || 50, (c.sp || 0) + stealSp);
                    }
                    if (cd.statusProc && !isMvp && Math.random() < 0.05) {
                      if (cd.statusProc === "poison") {
                        mob._poisonUntil = Math.max(mob._poisonUntil || 0, Date.now() + 12000);
                        mob._poisonDmg = Math.max(mob._poisonDmg || 0, Math.floor(baseD * 0.25));
                        prevAddLogCard(idx, "🃏 【" + cd._name + "】觸發劇毒效果！【" + mName + "】陷入中毒狀態 (12秒)！", "log-skill");
                      } else if (cd.statusProc === "freeze") {
                        mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
                        mob._frozenUntil = Date.now() + 3000;
                        prevAddLogCard(idx, "🃏 【" + cd._name + "】觸發極寒效果！【" + mName + "】陷入冰凍狀態 (3秒)！", "log-skill");
                      } else if (cd.statusProc === "stun") {
                        mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
                        prevAddLogCard(idx, "🃏 【" + cd._name + "】觸發重擊震盪！【" + mName + "】陷入暈眩狀態 (3秒)！", "log-skill");
                      } else if (cd.statusProc === "blind") {
                        mob._blindUntil = Math.max(mob._blindUntil || 0, Date.now() + 8000);
                        prevAddLogCard(idx, "🃏 【" + cd._name + "】觸發暗影致盲！【" + mName + "】陷入黑暗狀態 (8秒)！", "log-skill");
                      } else if (cd.statusProc === "curse") {
                        mob._cursedUntil = Math.max(mob._cursedUntil || 0, Date.now() + 12000);
                        prevAddLogCard(idx, "🃏 【" + cd._name + "】觸發厄運詛咒！【" + mName + "】陷入詛咒狀態（物理攻擊力下降 25%，12秒）！", "log-skill");
                      } else if (cd.statusProc === "bleed") {
                        mob._bleedUntil = Math.max(mob._bleedUntil || 0, Date.now() + 12000);
                        mob._bleedDmg = Math.max(mob._bleedDmg || 0, Math.floor(baseD * 0.25));
                        prevAddLogCard(idx, "🩸 【" + cd._name + "】撕裂傷口！【" + mName + "】陷入出血狀態 (12秒)！", "log-skill");
                      }
                    }
                  });
                }

              }
            }

            // 2. 受擊時卡片種族／屬性／幽靈念甲／BOSS減傷、近戰反傷與自動念咒
            if ((msg.includes("受到【") || msg.includes("攻擊了")) && msg.includes("傷害") && !msg.includes("造成")) {
              const mHit = msg.match(/(\d+)/);
              if (mHit) {
                const rawHit = parseInt(mHit[1], 10);
                let redMult = 0;
                cards.forEach(function (cd) {
                  if (cd.resAll) redMult += cd.resAll;
                  if (cd.resBoss && isMvp) redMult += cd.resBoss;
                  if (cd.resDemiHuman && isDemiHuman) redMult += cd.resDemiHuman;
                  if (cd.resDemon && isDemon) redMult += cd.resDemon;
                  if (cd.resUndead && isUndead) redMult += cd.resUndead;
                  if (cd.resBrute && isBrute) redMult += cd.resBrute;
                  if (cd.resFish && isFish) redMult += cd.resFish;
                  if (cd.resPlant && isPlant) redMult += cd.resPlant;
                  if (cd.resInsect && isInsect) redMult += cd.resInsect;
                  if (cd.resDragon && isDragon) redMult += cd.resDragon;
                  if (cd.resAngel && isAngel) redMult += cd.resAngel;
                  if (cd.resFormless && isFormless) redMult += cd.resFormless;
                  if (cd.resFire && mMeta.elem === "火") redMult += cd.resFire;
                  if (cd.resWater && mMeta.elem === "水") redMult += cd.resWater;
                  if (cd.resWind && mMeta.elem === "風") redMult += cd.resWind;
                  if (cd.resEarth && mMeta.elem === "地") redMult += cd.resEarth;
                  if (cd.resShadow && mMeta.elem === "暗") redMult += cd.resShadow;
                  if (cd.resUndead && mMeta.elem === "不死") redMult += cd.resUndead;
                  if (cd.resHoly && mMeta.elem === "聖") redMult += cd.resHoly;
                  if (cd.resPoison && mMeta.elem === "毒") redMult += cd.resPoison;
                  if (cd.elemGhostArmor && mMeta.elem === "無") redMult += 0.50;
                  if (cd.magicImmune && (mMeta.elem === "念" || mMeta.elem === "聖" || mMeta.elem === "暗")) redMult += 0.80;
                  if (cd.resNeutral) redMult += cd.resNeutral;
                  if (cd.resAllSize) redMult += cd.resAllSize;
                  if (cd.reflectPct) {
                    mob.curHp -= Math.max(1, Math.floor(rawHit * cd.reflectPct));
                  }
                  if (cd.autoQuagmire && Math.random() < 0.06) {
                    if (!mob._debuffs) mob._debuffs = {};
                    mob._debuffs.quagmire = Date.now() + 15000;
                    prevAddLogCard(idx, "🃏 【鐘怪卡片】受擊自動發動《泥沼地 Lv.3》！", "log-skill");
                  }
                  if (cd.autoGuardProc && Math.random() < 0.06) {

                    if (!c.activeBuffs) c.activeBuffs = {};
                    c.activeBuffs.auto_guard = Date.now() + 30000;
                    prevAddLogCard(idx, "🃏 【古鐘魔卡片】受擊自動發動《自動防禦 Lv.3》！", "log-skill");
                  }
                  if (cd.autoConcProc && Math.random() < 0.06) {
                    if (!c.activeBuffs) c.activeBuffs = {};
                    c.activeBuffs.improve_conc = Date.now() + 30000;
                    prevAddLogCard(idx, "🃏 【虎蜥人卡片】受擊自動發動《心神凝聚 Lv.1》！", "log-skill");
                  }
                  if (cd.autoFreezeHit && Math.random() < 0.25) {
                    mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 3000);
                    mob._frozenUntil = Date.now() + 3000;
                    prevAddLogCard(idx, "🃏 【卡崙卡片】極寒反擊！【" + mName + "】陷入冰凍狀態 (3秒)！", "log-skill");
                  }
                  if (cd.autoSleepHit && !isMvp && Math.random() < 0.15) {
                    mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 4000);
                    prevAddLogCard(idx, "🃏 【" + cd._name + "】催眠反擊！【" + mName + "】陷入睡眠狀態 (4秒)！", "log-skill");
                  }
                  if (cd.autoHealHit && Math.random() < 0.15) {
                    const stH = typeof getStats === "function" ? getStats(c) : c;
                    const hAmt = Math.max(120, Math.floor(((c.baseLv || 10) + ((c.stats && c.stats.INT) || 10)) * 2.8));
                    c.hp = Math.min(stH.maxHp || 100, (c.hp || 0) + hAmt);
                    prevAddLogCard(idx, "🃏 【" + cd._name + "】受擊自動詠唱《治癒術 Lv.3》恢復 +" + hAmt + " HP！", "log-heal");
                  }
                  if (cd.autoBlessingHit && Math.random() < 0.03) {
                    if (!c.activeBuffs) c.activeBuffs = {};
                    const hasBless10 = (c.skills && (c.skills.blessing || 0) >= 10);
                    c.activeBuffs.blessing = Date.now() + 30000;
                    prevAddLogCard(idx, "🃏 【邪惡向日葵卡片】受擊自動施展《天使之賜福 " + (hasBless10 ? "Lv.10" : "Lv.2") + "》！", "log-skill");
                  }
                  if (cd.uninterruptible && c._mobLockStunUntil) {
                    c._mobLockStunUntil = 0;
                  }

                });

                const stGuardChk = typeof getStats === "function" ? getStats(c) : null;
                if (stGuardChk && stGuardChk._monkSetBonus && c._mobLockStunUntil) {
                  c._mobLockStunUntil = 0;
                }
                if (stGuardChk && stGuardChk._acolyteSetBonus && (isDemon || isUndead)) {
                  redMult += 0.30;
                }
                if (stGuardChk && stGuardChk._holyArmorGuard && (isDemon || isUndead || mMeta.elem === "暗" || mMeta.elem === "不死")) {
                  redMult += 0.15;
                }

                if (stGuardChk && stGuardChk._bardAutoTarot && Math.random() < 0.08) {
                  const tDmg = Math.max(50, Math.floor(((stGuardChk.matk || 30) + (stGuardChk.atk || 30)) * 2.2));
                  mob.curHp -= tDmg;
                  mob._stunUntil = Math.max(mob._stunUntil || 0, Date.now() + 2000);
                  prevAddLogCard(idx, "🎵 【詩舞五卡套裝】受擊自動施展《命運的塔羅牌 Lv.2》反擊【" + mName + "】造成 " + tDmg + " 點傷害並震懾定身！", "log-skill");
                }
                if (stGuardChk && stGuardChk._merchantPurpleBox && Math.random() < 0.20) {
                  const reflD = Math.max(80, Math.floor((stGuardChk.atk || 100) * 1.4));
                  mob.curHp -= reflD;
                  prevAddLogCard(idx, "🪞 【商人五卡套裝】發動 20% 魔法反射！反彈 " + reflD + " 點魔法傷害！", "log-skill");
                }


                if (redMult > 0) {
                  const saved = Math.floor(rawHit * Math.min(0.75, redMult));
                  const stNow = stGuardChk || c;
                  c.hp = Math.min(stNow.maxHp || 100, c.hp + saved);
                }

              }
            }
          }
        } catch (e) {}
        return prevAddLogCard(idx, msg, cls);
      };
      addLog._roOfficialCardProcsPatched = true;
    }

    // ==================== 三、怪物掉落表與擊殺發放攔截 ====================
    const NORM_DROPS = {
    "瘋兔": "棉襯衫", "蝗蟲": "短劍", "綠棉蟲": "木盾", "狼": "長靴", "波波利": "蘋果頭飾",
    "盜蟲": "長柄短劍", "白鼠": "披肩", "紅蝙蝠": "髮夾", "殭屍": "無邊帽", "邪骸戰士": "彎刀",
    "浮勒盜蟲": "短弓", "大盜蟲": "圓盾", "捲甲蟲": "鎖子甲", "邪骸弓箭手": "十字弓",
    "妖道": "長杖", "殭屍龍": "雙手巨劍", "螃蟹": "鐵盾", "人魚": "絲質外袍",
    "馬丁": "雙手斧", "礦工魔": "戰士長靴", "毒魔菇": "防禦戒指", "白幽靈": "斗篷",
    "黑蛇": "拳刃", "木乃伊": "聖職之衣", "薑餅人": "聖誕帽", "夢魘": "大馬士革短劍"
    };

    const SPEC_DROPS = {
    "米洛斯": ["毀滅之斧"], "蛇女伊絲": ["女王的鞭子"], "狂暴米洛斯": ["虎爪拳套"],
    "單眼蟲": ["巫杖魂咬"], "飛行魔書": ["賢者日記", "大百科全書"], "鐘塔守護者": ["大主教聖杖"], "古鐘魔精英": ["大百科全書"],
    "虎蜥人": ["獵人之弓"], "巴風特.Jr": ["血淚拳刃"], "裘卡": ["魯特琴"],
    "月夜貓(MVP)": ["天使羽翼耳飾", "幸運草咬花"], "俄塞里斯(MVP)": ["長角之矛", "忍者卷軸"],
    "卡崙(MVP)": ["薔薇鋼盾", "惡魔小翅膀"], "德古拉男爵(MVP)": ["破甲短錐", "魔王的外袍"],
    "邪骸浪人": ["刺殺拳刃"], "闇神官": ["元素魔杖"], "瑞比歐": ["連擊拳套"],
    "幽靈劍士": ["紅蓮劍"], "幽靈弓箭手": ["精靈弓"], "深淵騎士": ["剛尼爾長矛", "巴基力鎧甲"],
    "血腥騎士(MVP)": ["狂擊之劍", "太陽神頭盔"], "迷幻之王(MVP)": ["毀滅之杖", "代批之斗篷"],
    "爆鑽傘蜥": ["緋紅戰斧"], "烈焰魔": ["電子吉他"], "夢魘狂暴者": ["薔薇軟鞭"],
    "迪塔勒泰晤勒(MVP)": ["大巫師之杖", "變形長靴"], "火蜥蜴": ["狂暴颶風斧"],
    "劍士監護人": ["紫電雙手劍"],
    "伊夫利特(MVP)": ["熾天使之弓", "熾天使花冠", "魔王的戒指", "拳皇鎧甲"],
    "闇●十字刺客 艾勒梅斯": ["恰克蘭拳刃", "暴徒領巾"], "闇●神射手 迪文": ["時光靈巧靴"],
    "闇●咒術士 凱特莉娜": ["盧恩頭冠", "專家戒指"],
    "闇●盧恩騎士 賽依連(MVP)": ["魔王戰甲", "白銀神盾", "巴基力斗篷", "時光幸運靴", "赤焰小惡魔魔戒"], 
    "海盜之王(MVP)": ["薔薇鋼盾", "海盜頭巾"],
    "阿蒙拉(MVP)": ["毀滅之杖", "天使羽翼耳飾"],
    "巴風特(MVP)": ["狂擊之劍", "惡魔小翅膀"],
    "黑暗之王(MVP)": ["大巫師之杖", "魔王的外袍"],
    "雙子星-S58(MVP)": ["電子吉他", "專家戒指"],
    "蘭特克力斯(MVP)": ["巴基力頭具", "巴基力長靴", "奧丁神殿王冠", "墮落天使羽翼耳飾", "帝國聖槍", "拳皇鎧甲"],
    "首領憎恨天使": ["達納托斯記憶徽章", "帝國聖盾"],
    "魔劍士 達納托斯的記憶(MVP)": ["天龍巨劍", "達納托斯記憶徽章", "墮落天使斗篷"],
    "狂暴死靈法師": ["元素支配者法典"],
    "墮落大神官 悉潘(MVP)": ["樞機聖典權杖", "墮落天使羽翼耳飾", "幻影守護神盾", "太陽護手"],
    "狂暴次元的天使型": ["次元裂縫魔戒"],
    "傷痕累累的夢羅克(MVP)": ["深淵幻影短劍", "次元裂縫魔戒", "深淵暗影面罩", "拳皇戰靴"],
    "首領幻影火焰龜": ["幻影守護神盾", "幻影極限戰靴"],
    "幻影烏龜將軍(MVP)": ["神匠動力戰斧", "生物賢者巨錘", "幻影極限戰靴"],
    "首領幻影小巴風特": ["混沌巴風特角冠"],
    "混沌巴風特(MVP)": ["混沌巴風特角冠", "影武雙刃拳刃", "聖裁破魔拳套"],
    "戰死者的闇●神官": ["樞機聖典權杖"],
    "戰死者的闇●超魔導師": ["星辰賢者魔杖"],
    "戰死者的闇●神射手": ["風鷹神弓"],
    "戰死者的闇●十字刺客": ["影武雙刃拳刃"],
    "戰死者的闇●騎士領主": ["龍息長矛"],
    "無名劍士 賽依連(MVP)": ["戰死者榮耀頭盔", "戰死者霸王戰靴", "天龍巨劍", "帝國聖盾", "次元天帝魔典"],
    "狂暴古代天怒天使": ["古代奧丁神鎧", "奧丁神殿王冠"],
    "墮落天使 蘭特克力斯(MVP)": ["古代奧丁神鎧", "墮落天使斗篷", "元素支配者法典"],
    "首領汚染深淵騎士": ["深淵支配者戰甲", "龍息長矛"],
    "汚染的黑暗之王(MVP)": ["深淵支配者戰甲", "星辰賢者魔杖", "深淵暗影面罩"],
    "亡靈演奏家": ["天籟豎琴"],
    "慘叫的妖精": ["幻夢彩帶鞭"],
    "狂暴死神之影": ["尼芙菲姆幽冥披風"],
    "亡者之主 迪斯(MVP)": ["亡者之主冥戒", "尼芙菲姆幽冥披風", "天籟豎琴", "幻夢彩帶鞭", "戰死者霸王戰靴"],
    "黃金貝勒斯": ["龍息長矛", "魔王戰甲", "跆拳神盾"],
    "首領黃金貝勒斯": ["龍息長矛", "天龍巨劍", "跆拳神盾"],
    "星界之王 納格法爾(MVP)": ["天龍巨劍", "星辰賢者魔杖", "深淵支配者戰甲", "亡者之主冥戒", "次元天帝魔典"],
    "死靈騎士(MVP)": ["狂擊之劍", "巴基力鎧甲", "巴基力斗篷", "死神的名簿"],
    "死靈法師": ["大巫師之杖", "死神的名簿"]
};



    function resolveEqDbIdByName(eqName) {
    if (!eqName) return "";
    if (NEW_EQUIPS[eqName]) return "ex_" + eqName;
    if (NORMAL_EQUIPS[eqName]) return "norm_" + eqName;
    if (typeof EQ_DB !== "undefined" && Array.isArray(EQ_DB)) {
    const found = EQ_DB.find(function (e) { return e.name === eqName || e.id === eqName; });
    if (found) return found.id;
    }
    return "";
    }

 // ==================== 正版 RO 多樣掉落池引擎（材料／雜物／補給藥水／精煉礦石） ====================
    const MOB_EXTRA_JUNK_SPECIFIC = {
      "波利": ["傑勒比結晶", "黏稠液體", "蘋果", "空瓶", "綠草"],
      "小波利": ["傑勒比結晶", "蘋果", "空瓶"],
      "土波利": ["傑勒比結晶", "空瓶", "黃草", "蘋果"],
      "波波利": ["綠草", "黏稠液體", "毒魔菇芽孢", "蘋果"],
      "幽靈波利": ["透明之布", "白草", "神之金屬"],
      "小雞": ["鳥嘴", "羽毛", "柔軟的羽毛", "紅色藥水"],
      "大嘴鳥": ["鳥嘴", "大嘴鳥之羽", "黃色藥水", "華麗的羽毛"],
      "瘋兔": ["三葉幸運草", "柔毛", "蘿蔔", "四葉幸運草"],
      "綠棉蟲": ["綠葉", "黏稠液體", "蟲蛹殼", "紅色藥水"],
      "蟲蛹": ["蟲蛹殼", "黏稠液體", "傑勒比結晶"],
      "蝗蟲": ["蝗蟲後腿", "綠色藥草", "傑勒比結晶"],
      "搖滾蝗蟲": ["蝗蟲後腿", "綠色觸角", "歌聲之草"],
      "小野豬": ["野豬毛", "動物外皮", "肉", "草莓"],
      "野豬": ["野豬毛", "動物外皮", "獸牙", "肉"],
      "魔菇": ["魔菇芽孢", "毒魔菇芽孢", "紅色藥草"],
      "毒魔菇": ["毒魔菇芽孢", "魔菇芽孢", "綠色藥草", "卡勒波迪藥水"],
      "蒼蠅": ["蒼蠅翅膀", "昆蟲外殼", "傑勒比結晶"],
      "獵蠅": ["鋼鐵", "蒼蠅翅膀", "堅硬外殼", "紅色藥水"],
      "蜂兵": ["蜂蜜", "蜂針", "蜂膠", "黃色藥水"],
      "羅達蛙": ["青蛙蛋", "黏稠液體", "水靈原石"],
      "克瑞米": ["蝴蝶翅膀", "鱗粉", "蜂蜜", "絲綢緞帶"],
      "狼": ["狼皮", "獸牙", "肉", "草莓"],
      "樹精": ["木塊", "樹脂", "植物梗", "紅色藥水"],
      "長老樹精": ["木塊", "樹根", "植物梗", "藍色藥草"],
      "森靈": ["植物梗", "樹葉", "四葉幸運草", "綠色藥草"],
      "溜溜猴": ["香蕉", "猴尾", "溜溜猴毛皮", "蘋果"],
      "沙漠幼狼": ["動物外皮", "獸牙", "肉"],
      "沙漠之狼": ["狼皮", "獸牙", "銳利之爪", "肉"],
      "禿鷹": ["鳥嘴", "鳥爪", "羽毛", "紅色藥水"],
      "摩卡": ["仙人掌刺", "仙人掌果實", "空瓶"],
      "黑蟻": ["鋁原石", "傑勒比結晶", "昆蟲觸角", "鐵礦石"],
      "兵蟻": ["神之金屬原石", "堅硬外殼", "昆蟲大顎", "鋼鐵"],
      "盜蟲": ["蟲皮", "蟲蛹殼", "傑勒比結晶", "紅色藥水"],
      "白鼠": ["老鼠尾巴", "獸牙", "紅色藥水", "肉"],
      "綠蝙蝠": ["蝙蝠牙", "蝙蝠翅膀", "紅色藥草"],
      "紅蝙蝠": ["蝙蝠牙", "蝙蝠翅膀", "紅蝙蝠翅膀", "橙色藥水"],
      "吸血蝙蝠": ["蝙蝠牙", "蝙蝠翅膀", "紅色藥水", "葡萄"],
      "邪骸海盜": ["死人遺骨", "海盜頭巾", "生鏽鐵塊", "白色藥水"],
      "邪骸戰士": ["死人遺骨", "腐爛繃帶", "鋼鐵", "紅色藥水"],
      "殭屍": ["腐爛繃帶", "腐臭之鱗", "死人遺骨", "紅色藥水"],
      "木乃伊": ["腐爛繃帶", "木乃伊繃帶", "黃金戒指", "白色藥水"],
      "九尾狐": ["狐狸尾巴", "火焰之心", "華麗羽毛", "白色藥水"],
      "獸人戰士": ["獸人戰士之證", "獸人之牙", "鋼鐵", "紅色藥水"],
      "獸人戰士長": ["獸人戰士之證", "獸人英雄之證", "神之金屬原石", "白色藥水"],
      "深淵騎士": ["馬蹄", "黑暗盧恩", "生鏽鐵塊", "神之金屬"]
    };

    const RACE_EXTRA_JUNK_MAP = {
      "植物": ["植物梗", "綠草", "樹脂", "木塊", "四葉幸運草"],
      "動物": ["動物外皮", "獸牙", "柔毛", "肉", "鳥嘴"],
      "昆蟲": ["堅硬外殼", "昆蟲觸角", "蟲皮", "黏稠液體", "蜘蛛絲"],
      "魚貝": ["鱗片", "貝殼", "螃蟹外殼", "人魚之心", "墨汁"],
      "不死": ["死人遺骨", "腐爛繃帶", "亡者遺物", "黑暗結晶"],
      "惡魔": ["惡魔角", "小惡魔翅膀", "燃燒心臟", "黑暗盧恩"],
      "天使": ["天使羽毛", "聖水結晶", "光輝之塵", "神聖徽章"],
      "龍族": ["龍鱗", "龍牙", "龍尾", "火龍之心"],
      "人形": ["戰士之證", "鋼鐵", "布料碎片", "舊書頁"],
      "無形": ["神之金屬原石", "鋁原石", "鐵礦石", "煤炭", "魔力結晶"]
    };

    function parseMobMapMinLv(mob) {
      const hp = (mob && mob.hp) || 50;
      if (hp >= 150000) return 180;
      if (hp >= 40000) return 130;
      if (hp >= 12000) return 100;
      if (hp >= 3500) return 75;
      if (hp >= 1500) return 55;
      if (hp >= 600) return 35;
      if (hp >= 220) return 18;
      return 5;
    }

    window.getMobExtraJunkPool = function (mob) {
      if (!mob) return [];
      const rawName = String(mob.rawName || mob.name || "").replace(/\s*\(MVP\)|\(Mini\)|\(護衛\)|#\d+/g, "").trim();
      const baseDrop = (mob.drop && !mob.drop.includes("卡片")) ? mob.drop : "";
      const list = [];
      if (baseDrop) list.push(baseDrop);
      if (MOB_EXTRA_JUNK_SPECIFIC[rawName]) {
        MOB_EXTRA_JUNK_SPECIFIC[rawName].forEach(function (x) { if (!list.includes(x)) list.push(x); });
      }
      const meta = resolveMobMeta(rawName);
      const rPool = RACE_EXTRA_JUNK_MAP[meta.race] || RACE_EXTRA_JUNK_MAP["無形"];
      rPool.forEach(function (x) { if (list.length < 5 && !list.includes(x)) list.push(x); });
      return list;
    };

    window.getMobConsumableAndOreDrops = function (mob) {
      const lv = parseMobMapMinLv(mob);
      const isMvp = String((mob && mob.name) || "").includes("MVP");
      const meta = resolveMobMeta((mob && mob.name) || "");
      const drops = [];
      if (lv < 35) {
        drops.push({ key: "potions", label: "紅色/橙色藥水", chancePct: isMvp ? 45 : 12, qty: isMvp ? 3 : 1 });
      } else if (lv < 75) {
        drops.push({ key: "slimWhitePot", label: "白色纖細藥水", chancePct: isMvp ? 50 : 10, qty: isMvp ? 3 : 1 });
        drops.push({ key: "bluePot", label: "藍色魔力藥水", chancePct: isMvp ? 35 : 5, qty: isMvp ? 2 : 1 });
      } else {
        drops.push({ key: "slimWhitePot", label: "白色纖細藥水", chancePct: isMvp ? 65 : 14, qty: isMvp ? 5 : 1 });
        drops.push({ key: "bluePot", label: "藍色魔力藥水", chancePct: isMvp ? 50 : 8, qty: isMvp ? 3 : 1 });
      }
      if (lv >= 25 || isMvp) {
        const isOriBias = ["無形", "惡魔", "龍族", "人形"].includes(meta.race);
        drops.push({
          key: isOriBias ? "ori" : "elu",
          label: isOriBias ? "神之金屬" : "鋁",
          chancePct: isMvp ? 35 : (lv >= 75 ? 2.2 : 1.0),
          qty: isMvp ? 2 : 1
        });
      }
      return drops;
    };

    if (typeof addLog === "function" && !addLog._worldDropPatched) {
    const origLogWorld = addLog;
    addLog = function (idx, msg, cls) {
    try {
    if (typeof msg === "string" && msg.includes("擊倒【") && typeof mobs !== "undefined" && mobs[idx]) {
    const mob = mobs[idx];
    const mobName = mob.name || "";
    if (typeof state !== "undefined" && Array.isArray(state.chars) && state.chars[idx] && typeof getStats === "function") {
      const killerChar = state.chars[idx];
      const killerSt = getStats(killerChar);
      const killerCards = getCharWornCardList(killerChar);
      if (killerSt && killerSt._setKillRedPot && Math.random() < 0.25) {
        state.potions = (state.potions || 0) + 1;
      }
      if (killerCards.some(function (cd) { return cd.giftBoxDrop; }) && Math.random() < 0.06) {
        const giftZ = Math.floor((800 + (mob.lv || 10) * 35) * (window.RO_ECONOMY ? window.RO_ECONOMY.junkSellMult : 2));
        state.zeny = (state.zeny || 0) + giftZ;
        origLogWorld(idx, "🎁 【邪惡禮盒卡片】擊殺掉落【禮物箱】自動開出 " + giftZ.toLocaleString() + " Zeny！", "log-drop");
      }
      if (killerSt && killerSt._merchantPurpleBox && Math.random() < 0.05) {
        const purpZ = Math.floor((2500 + (mob.lv || 10) * 80) * (window.RO_ECONOMY ? window.RO_ECONOMY.junkSellMult : 2));
        state.zeny = (state.zeny || 0) + purpZ;
        if (Math.random() < 0.35) {
          const isOriDrop = Math.random() < 0.5;
          if (isOriDrop) state.ori = (state.ori || 0) + 1;
          else state.elu = (state.elu || 0) + 1;
          origLogWorld(idx, "📦 【商人五卡套裝】擊殺掉落【神秘紫箱】開出 " + purpZ.toLocaleString() + " Zeny ＋【" + (isOriDrop ? "神之金屬" : "鋁") + " ×1】！", "log-drop");
        } else {
          origLogWorld(idx, "📦 【商人五卡套裝】擊殺掉落【神秘紫箱】開出 " + purpZ.toLocaleString() + " Zeny！", "log-drop");
        }
      }
      if (killerSt && killerSt._alchemistSetBonus && Math.random() < 0.08) {
        const brewMat = Math.random() < 0.5 ? "護貝藥" : "植物梗";
        const matZ = Math.floor(650 * (window.RO_ECONOMY ? window.RO_ECONOMY.junkSellMult : 2));
        state.zeny = (state.zeny || 0) + matZ;
        origLogWorld(idx, "🧪 【鍊金五卡套裝】擊殺採集到製藥材料【" + brewMat + "】，自動變現 +" + matZ.toLocaleString() + " Zeny！", "log-drop");
      }
    }

    const dropName = mob.drop || "";
    const cardName = mob.card || (dropName.includes("卡片") ? dropName : "");
    const isMVP = mobName.includes("MVP");
    const fDropMult = (mob && typeof mob._focusDropMult === "number") ? mob._focusDropMult : 1.0;
    const curMapId = (typeof state !== "undefined" && Array.isArray(state.chars) && state.chars[idx]) ? state.chars[idx].map : "prt_fild08";
    const cardDropRatePct = (typeof window.calcCardDropPct === "function" ? window.calcCardDropPct(curMapId, cardName, isMVP) : (isMVP ? 0.8 : 0.06)) * fDropMult;
    if (cardName && Math.random() * 100 < cardDropRatePct) {
    state.invCards.push("card_" + cardName.replace(/^card_?/, ""));
    origLogWorld(idx, "🃏 獲得稀有【" + cardName + "】（已存入倉庫）！", "log-drop");
    }

    // 1. 多樣雜物與材料掉落檢定（每次擊殺可獨立掉落 1~2 種正版材料並自動折算 Zeny）
    const junkPool = window.getMobExtraJunkPool(mob);
    const estLv = parseMobMapMinLv(mob);
    const soldJunks = [];
    let totalJunkZeny = 0;
    junkPool.forEach(function (jName, jIdx) {
      if (jName === "神之金屬" || jName === "神之金屬原石" || jName === "鋁" || jName === "鋁原石") return;
      const eqDirect = resolveEqDbIdByName(jName);
      if (eqDirect) {
        if (Math.random() * 100 < (isMVP ? 5 : 0.8) * fDropMult) {
          const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
          state.invEq.push({ uid: newUid, dbId: eqDirect, refine: 0, cards: [] });
          msg += " ⚔️ 掉落裝備【" + jName + "】！";
        }
        return;
      }
      const chance = jIdx === 0 ? 32 : (jIdx === 1 ? 22 : 14);
      if (Math.random() * 100 < chance) {
        const zVal = window.calcJunkZenyValue(estLv, fDropMult);
        totalJunkZeny += zVal;
        soldJunks.push(jName);
      }

    });
    if (soldJunks.length > 0) {
      state.zeny = (state.zeny || 0) + totalJunkZeny;
      msg += " 💰 撿取【" + soldJunks.join("、") + "】售出 +" + totalJunkZeny + "z";
    }

    // 2. 補給藥水與精煉礦石實物掉落檢定（存入倉庫）
    const extraDrops = window.getMobConsumableAndOreDrops(mob);
    extraDrops.forEach(function (ed) {
      if (Math.random() * 100 < ed.chancePct * fDropMult) {
        state[ed.key] = (state[ed.key] || 0) + ed.qty;
        const icon = ed.key === "ori" ? "💎" : (ed.key === "elu" ? "🔷" : "🧪");
        msg += " " + icon + " 獲得【" + ed.label + "】+" + ed.qty + "！";
      }
    });

    const mergedEqPool = [];
    if (Array.isArray(mob.eq)) mob.eq.forEach(function (x) { if (x && !mergedEqPool.includes(x)) mergedEqPool.push(x); });
    else if (typeof mob.eq === "string" && mob.eq) mergedEqPool.push(mob.eq);
    if (Array.isArray(SPEC_DROPS[mobName])) SPEC_DROPS[mobName].forEach(function (x) { if (x && !mergedEqPool.includes(x)) mergedEqPool.push(x); });
    if (mergedEqPool.length > 0 && Math.random() * 100 < (isMVP ? 12 : 1.2) * fDropMult) {
    const eqName = mergedEqPool[Math.floor(Math.random() * mergedEqPool.length)];
    const eqDbId = resolveEqDbIdByName(eqName);
    if (eqDbId) {
    const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
    state.invEq.push({ uid: newUid, dbId: eqDbId, refine: 0, cards: [] });
    msg += " ✨【專屬神裝掉落】獲得【" + eqName + "】！";
    }
    }

    const normEq = NORM_DROPS[mobName];
    if (normEq && Math.random() * 100 < 1.5 * fDropMult) {
    const normDbId = resolveEqDbIdByName(normEq);
    if (normDbId) {
    const newUid = state.invEq.reduce(function (m, x) { return Math.max(m, x.uid || 0); }, 0) + 1;
    state.invEq.push({ uid: newUid, dbId: normDbId, refine: 0, cards: [] });
    msg += " 🎒 獲得裝備【" + normEq + "】！";
    }
    }
    }
    } catch (e) {}
    return origLogWorld(idx, msg, cls);
    };
    addLog._worldDropPatched = true;
    }

    // ==================== 四、📖 怪物與全裝備/卡片掉寶圖鑑 ====================
    function getItemTip(name) {
    try {
    if (typeof EQ_DB !== "undefined") {
    const eq = EQ_DB.find(function (e) { return e.name === name; });
    if (eq) return "[ATK+" + (eq.atk || 0) + " MATK+" + (eq.matk || 0) + " DEF+" + (eq.def || 0) + " 洞:" + (eq.slots || 0) + "]";
    }
    if (typeof CARD_DB !== "undefined") {
    const cd = CARD_DB.find(function (c) { return c.name === name; });
    if (cd) return "[" + (cd.desc || ("ATK+" + (cd.atk || 0) + " MATK+" + (cd.matk || 0) + " DEF+" + (cd.def || 0))) + "]";
    }
    } catch (e) {}
    return "";
    }

      function injectGuideUI() {
      const oldBtn = document.getElementById("btn-open-dropguide");
      if (oldBtn) oldBtn.remove();
      const mapSel = document.getElementById("c-map");
      if (mapSel && mapSel.parentNode && !document.getElementById("btn-curmap-drops")) {
        const btn = document.createElement("button");
        btn.id = "btn-curmap-drops";
        btn.type = "button";btn.textContent = "📍 本圖掉落";
btn.style.cssText = "margin-left:5px;background:#0f766e;border:1px solid #14b8a6;color:#fff;font-weight:bold;padding:4px 8px;border-radius:4px;white-space:nowrap;cursor:pointer;";
btn.onclick = function () {
const m = document.getElementById("ro-dropguide-modal");
if (!m) return;
if (m.style.display === "none") {
window.renderCurMapDrops();
m.style.display = "block";
} else {
m.style.display = "none";
}
};
mapSel.parentNode.insertBefore(btn, mapSel.nextSibling);
}
if (!document.getElementById("ro-dropguide-modal")) {
const modal = document.createElement("div");
modal.id = "ro-dropguide-modal";
modal.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:540px;max-width:95vw;max-height:82vh;background:#0f172a;border:2px solid #14b8a6;border-radius:8px;padding:15px;z-index:9999;overflow-y:auto;box-shadow:0 0 30px rgba(0,0,0,0.92);color:#eee;";
document.body.appendChild(modal);
}
}
function el(t, css, txt) {
const d = document.createElement(t);
if (css) d.style.cssText = css;
if (txt !== undefined) d.textContent = txt;
return d;
}
window.renderCurMapDrops = function () {
const modal = document.getElementById("ro-dropguide-modal");
if (!modal) return;
let curMapKey = "prt_fild08";
try {
const sel = document.getElementById("c-map");
curMapKey = (sel && sel.value) || state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0].map || "prt_fild08";
} catch (e) {}
let mapObj = fullMaps;
try { if (typeof MAPS !== "undefined") mapObj = MAPS; } catch (e) {}
const mInfo = mapObj[curMapKey];
modal.innerHTML = "";
const head = el("div", "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #334155;padding-bottom:8px;margin-bottom:10px;");
head.appendChild(el("h3", "margin:0;color:#2dd4bf;", "📍 " + (mInfo ? mInfo.name : curMapKey) + " — 本圖掉落"));
const closeBtn = el("button", "background:#c0392b;", "✖ 關閉");
closeBtn.onclick = function () { modal.style.display = "none"; };
head.appendChild(closeBtn);
modal.appendChild(head);
if (!mInfo || !Array.isArray(mInfo.mobs) || mInfo.mobs.length === 0) {
modal.appendChild(el("div", "text-align:center;color:#94a3b8;padding:20px;", "此地圖暫無魔物資料"));
return;
}
mInfo.mobs.forEach(function (mob) {
const mSize = mob.size || resolveMobSize(mob.name);
const junkList = window.getMobExtraJunkPool(mob);
const potOreList = window.getMobConsumableAndOreDrops(mob);
const cardDrop = mob.card || ((mob.drop && mob.drop.includes("卡片")) ? mob.drop : "");
const normEq = NORM_DROPS[mob.name] || "";
const specEqs = [];
if (Array.isArray(mob.eq)) mob.eq.forEach(function (x) { if (x && !specEqs.includes(x)) specEqs.push(x); });
else if (typeof mob.eq === "string" && mob.eq) specEqs.push(mob.eq);
if (Array.isArray(SPEC_DROPS[mob.name])) SPEC_DROPS[mob.name].forEach(function (x) { if (x && !specEqs.includes(x)) specEqs.push(x); });
const isMvp = mob.name.includes("MVP");
const sizeColor = mSize === "小" ? "#2ecc71" : (mSize === "大" ? "#e67e22" : "#3498db");
const card = el("div", "background:#1e293b;padding:8px 10px;border-radius:5px;margin-bottom:6px;border-left:3px solid " + (isMvp ? "#ef4444" : "#14b8a6") + ";");
const top = el("div", "display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:4px;");
const mMeta = resolveMobMeta(mob.name);
const leftTitle = el("span");
leftTitle.appendChild(el("b", "color:" + (isMvp ? "#f87171" : "#fff") + ";", mob.name + " "));
leftTitle.appendChild(el("span", "background:#334155;color:#93c5fd;font-size:11px;padding:1px 5px;border-radius:3px;margin-right:3px;", mMeta.race + "系｜" + mMeta.elem + "屬性"));
leftTitle.appendChild(el("span", "background:" + sizeColor + ";color:#fff;font-size:11px;padding:1px 5px;border-radius:3px;", mSize + "體型"));
top.appendChild(leftTitle);
top.appendChild(el("small", "color:#94a3b8;", "HP:" + (mob.hp || 0).toLocaleString() + " | Base:" + (mob.exp || 0).toLocaleString() + " | Job:" + (mob.jexp || 0).toLocaleString()));
card.appendChild(top);
const body = el("div", "font-size:12px;line-height:1.55;");
if (junkList.length > 0) {
const r0 = el("div", "", "📦 一般材料/雜物：");
r0.appendChild(el("b", "color:#e2e8f0;", junkList.join("、")));
body.appendChild(r0);
}
if (potOreList.length > 0) {
const rPot = el("div", "", "🧪 補給/礦石掉落：");
rPot.appendChild(el("b", "color:#4ade80;", potOreList.map(function (p) { return p.label + " (" + p.chancePct + "%)"; }).join("、")));
body.appendChild(rPot);
}
if (cardDrop) {
const r1 = el("div", "", "🃏 專屬卡片：");
r1.appendChild(el("b", "color:#facc15;", cardDrop));
r1.appendChild(el("small", "color:#94a3b8;margin-left:4px;", getItemTip(cardDrop)));
body.appendChild(r1);
}
if (normEq) {
const r2 = el("div", "", "🎒 一般裝備：");
r2.appendChild(el("b", "color:#38bdf8;", normEq));
r2.appendChild(el("small", "color:#94a3b8;margin-left:4px;", getItemTip(normEq)));
body.appendChild(r2);
}
specEqs.forEach(function (eq) {
const r3 = el("div", "", "✨ 裝備/神裝：");
r3.appendChild(el("b", "color:#f472b6;", eq));
r3.appendChild(el("small", "color:#94a3b8;margin-left:4px;", getItemTip(eq)));
body.appendChild(r3);
});
card.appendChild(body);
modal.appendChild(card);
});
};


    let wikiTab = "card";
    let wikiKw = "";
    const SLOT_CN_MAP = {
      weapon: "右手/雙手武器", shield: "左手盾牌",
      head_top: "頭飾(上)", head_mid: "頭飾(中)", head_low: "頭飾(下)",
      armor: "身體鎧甲", garment: "披肩", shoes: "鞋子", acc: "飾品"
    };

    function getCardSources(cardName) {
      const mapObj = (typeof MAPS !== "undefined") ? MAPS : fullMaps;
      const srcs = [];
      for (const mk in mapObj) {
        const mInfo = mapObj[mk];
        (mInfo.mobs || []).forEach(function (mob) {
          const cDrop = mob.card || ((mob.drop && mob.drop.includes("卡片")) ? mob.drop : "");
          if (cDrop === cardName) {
            srcs.push(mob.name + "（" + mInfo.name + "）");
          }
        });
      }
      return srcs;
    }

    function getEquipSources(eqName) {
      const mapObj = (typeof MAPS !== "undefined") ? MAPS : fullMaps;
      const srcs = [];
      for (const mk in mapObj) {
        const mInfo = mapObj[mk];
        (mInfo.mobs || []).forEach(function (mob) {
          const pool = [];
          if (Array.isArray(mob.eq)) mob.eq.forEach(function (x) { if (x) pool.push(x); });
          else if (typeof mob.eq === "string" && mob.eq) pool.push(mob.eq);
          if (Array.isArray(SPEC_DROPS[mob.name])) SPEC_DROPS[mob.name].forEach(function (x) { if (x && !pool.includes(x)) pool.push(x); });
          if (NORM_DROPS[mob.name] && !pool.includes(NORM_DROPS[mob.name])) pool.push(NORM_DROPS[mob.name]);
          if (mob.drop && mob.drop === eqName && !pool.includes(eqName)) pool.push(eqName);
          if (pool.includes(eqName)) {
            srcs.push(mob.name + "（" + mInfo.name + "）");
          }
        });
      }
      if (typeof SHOP_NAMES !== "undefined" && Array.isArray(SHOP_NAMES)) {
        const sIdx = SHOP_NAMES.findIndex(function (n) { return n.startsWith(eqName); });
        if (sIdx >= 0 && typeof SHOP_PRICES !== "undefined") {
          srcs.unshift("🛒 普隆德拉道具商人（" + SHOP_PRICES[sIdx].toLocaleString() + "z）");
        }
      }
      return srcs;
    }

    let wikiComposing = false;
    window.renderWikiModal = function (onlyBody) {
      const modal = document.getElementById("ro-wiki-modal");
      if (!modal) return;
      modal.style.background = "#0f172a";
      const kw = (wikiKw || "").trim().toLowerCase();

      if (!onlyBody || !document.getElementById("ro-wiki-body")) {
        modal.innerHTML = "";

        const head = el("div", "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #3b82f6;padding-bottom:8px;margin-bottom:8px;");
        head.appendChild(el("h3", "margin:0;color:#60a5fa;", "🔍 RO 全資料庫百科查詢"));
        const closeBtn = el("button", "background:#c0392b;", "✖ 關閉");
        closeBtn.onclick = function () { modal.style.display = "none"; };
        head.appendChild(closeBtn);
        modal.appendChild(head);

        const tabBar = el("div", "display:flex;gap:5px;margin-bottom:8px;flex-wrap:wrap;");
        [
          ["card", "🃏 卡片查詢 (" + (typeof CARD_DB !== "undefined" ? CARD_DB.length : 0) + ")"],
          ["eq", "⚔️ 裝備道具 (" + (typeof EQ_DB !== "undefined" ? EQ_DB.length : 0) + ")"],
          ["mob", "👾 怪物與地圖"],
          ["set", "✨ 套裝共鳴 (" + (typeof window.RO_SET_DEFS !== "undefined" ? window.RO_SET_DEFS.length : 11) + ")"]
        ].forEach(function (pair) {
          const active = wikiTab === pair[0];
          const tb = el("button", "flex:1;padding:6px;font-weight:bold;font-size:12px;background:" + (active ? "#2563eb" : "#1e293b") + ";border:1px solid " + (active ? "#60a5fa" : "#475569") + ";", pair[1]);
          tb.onclick = function () { wikiTab = pair[0]; window.renderWikiModal(false); };
          tabBar.appendChild(tb);
        });
        modal.appendChild(tabBar);

        const searchBar = el("div", "display:flex;gap:6px;margin-bottom:10px;");
        const inp = el("input", "flex:1;padding:6px;background:#1e293b;border:1px solid #475569;color:#fff;border-radius:4px;font-size:13px;");
        inp.id = "ro-wiki-search-inp";
        inp.type = "text";
        inp.value = wikiKw;
        inp.placeholder = wikiTab === "card" ? "輸入卡片名稱、屬性或掉落怪物搜尋..." : (wikiTab === "eq" ? "輸入裝備名稱、部位(頭上/頭中/頭下/武器/鎧甲)或怪物搜尋..." : (wikiTab === "set" ? "輸入套裝名稱、卡片或裝備成分搜尋..." : "輸入怪物名稱、體型、地圖或掉落物搜尋..."));
        inp.addEventListener("compositionstart", function () { wikiComposing = true; });
        inp.addEventListener("compositionend", function () {
          wikiComposing = false;
          wikiKw = inp.value;
          window.renderWikiModal(true);
        });
        inp.addEventListener("input", function () {
          if (wikiComposing) return;
          wikiKw = inp.value;
          window.renderWikiModal(true);
        });
        const clrBtn = el("button", "background:#475569;", "清除");
        clrBtn.onclick = function () {
          wikiKw = "";
          inp.value = "";
          window.renderWikiModal(true);
          inp.focus();
        };
        searchBar.append(inp, clrBtn);
        modal.appendChild(searchBar);

        const bodyWrap = el("div");
        bodyWrap.id = "ro-wiki-body";
        modal.appendChild(bodyWrap);
      }

      const body = document.getElementById("ro-wiki-body");
      body.innerHTML = "";

      let shown = 0;
      const MAX_SHOW = 80;

      if (wikiTab === "card" && typeof CARD_DB !== "undefined") {
        for (let i = 0; i < CARD_DB.length; i++) {
          const cd = CARD_DB[i];
          const srcs = getCardSources(cd.name);
          const fullTxt = (cd.name + " " + (cd.desc || "") + " " + srcs.join(" ")).toLowerCase();
          if (kw && !fullTxt.includes(kw)) continue;
          if (shown >= MAX_SHOW) break;
          shown++;
          const row = el("div", "background:#1e293b;border:1px solid #334155;border-radius:5px;padding:7px 9px;margin-bottom:6px;font-size:12px;");
          const r1 = el("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;");
          r1.appendChild(el("b", "color:#facc15;font-size:13px;", "🃏 " + cd.name));
          r1.appendChild(el("span", "color:#93c5fd;font-size:11px;", cd.desc || ""));
          row.appendChild(r1);
          row.appendChild(el("div", "color:#cbd5e1;font-size:11px;", "📍 掉落來源：" + (srcs.length > 0 ? srcs.join("、") : "虛擬拍賣場 / 活動卡冊")));
          body.appendChild(row);
        }
      } else if (wikiTab === "eq" && typeof EQ_DB !== "undefined") {
        for (let i = 0; i < EQ_DB.length; i++) {
          const eq = EQ_DB[i];
          const slotLabel = SLOT_CN_MAP[eq.slot] || eq.slot || "裝備";
          const handTag = eq.slot === "weapon" ? (eq.hand === "2h" ? " [雙手]" : " [單手]") : "";
          const extra = NEW_EQUIPS[eq.name] || NORMAL_EQUIPS[eq.name] || {};
          const statParts = [];
          if (eq.atk) statParts.push("ATK+" + eq.atk);
          if (eq.matk) statParts.push("MATK+" + eq.matk);
          if (eq.def) statParts.push("DEF+" + eq.def);
          if (extra.hp) statParts.push("MaxHP+" + extra.hp);
          if (extra.hit) statParts.push("Hit+" + extra.hit);
          if (extra.flee) statParts.push("Flee+" + extra.flee);
          if (extra.crit) statParts.push("Crit+" + extra.crit);
          if (extra.aspd) statParts.push("攻速+" + Math.round(extra.aspd * 100) + "%");
          statParts.push("洞數:" + (eq.slots || 0));
          if (extra.specialDesc) statParts.push(extra.specialDesc);
          const srcs = getEquipSources(eq.name);
          const fullTxt = (eq.name + " " + slotLabel + handTag + " " + statParts.join(" ") + " " + srcs.join(" ")).toLowerCase();
          if (kw && !fullTxt.includes(kw)) continue;
          if (shown >= MAX_SHOW) break;
          shown++;
          const row = el("div", "background:#1e293b;border:1px solid #334155;border-radius:5px;padding:7px 9px;margin-bottom:6px;font-size:12px;");
          const r1 = el("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;");
          r1.appendChild(el("b", "color:#38bdf8;font-size:13px;", "⚔️ " + eq.name + " [" + slotLabel + handTag + "]"));
          r1.appendChild(el("span", "color:#4ade80;font-size:11px;", statParts.join(" ｜ ")));
          row.appendChild(r1);
          row.appendChild(el("div", "color:#cbd5e1;font-size:11px;", "📍 取得途徑：" + (srcs.length > 0 ? srcs.join("、") : "虛擬拍賣場 / 寶箱")));
          body.appendChild(row);
        }
      } else if (wikiTab === "mob") {
        const mapObj = (typeof MAPS !== "undefined") ? MAPS : fullMaps;
        for (const mk in mapObj) {
          if (shown >= MAX_SHOW) break;
          const mInfo = mapObj[mk];
          (mInfo.mobs || []).forEach(function (mob) {
            if (shown >= MAX_SHOW) return;
            const mSize = mob.size || resolveMobSize(mob.name);
            const cDrop = mob.card || ((mob.drop && mob.drop.includes("卡片")) ? mob.drop : "");
            const eqPool = [];
            if (Array.isArray(mob.eq)) mob.eq.forEach(function (x) { if (x) eqPool.push(x); });
            else if (typeof mob.eq === "string" && mob.eq) eqPool.push(mob.eq);
            if (Array.isArray(SPEC_DROPS[mob.name])) SPEC_DROPS[mob.name].forEach(function (x) { if (x && !eqPool.includes(x)) eqPool.push(x); });
            if (NORM_DROPS[mob.name] && !eqPool.includes(NORM_DROPS[mob.name])) eqPool.push(NORM_DROPS[mob.name]);
            const fullTxt = (mInfo.name + " " + mob.name + " " + mSize + " " + (mob.drop || "") + " " + cDrop + " " + eqPool.join(" ")).toLowerCase();
            if (kw && !fullTxt.includes(kw)) return;
            shown++;
            const isMvp = mob.name.includes("MVP");
            const row = el("div", "background:#1e293b;border-left:3px solid " + (isMvp ? "#ef4444" : "#3b82f6") + ";border-radius:5px;padding:7px 9px;margin-bottom:6px;font-size:12px;");
            const r1 = el("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;");
            r1.appendChild(el("b", "color:" + (isMvp ? "#f87171" : "#f8fafc") + ";font-size:13px;", mob.name + " [" + mSize + "體型]"));
            r1.appendChild(el("span", "color:#94a3b8;font-size:11px;", mInfo.name));
            row.appendChild(r1);
            row.appendChild(el("div", "color:#fbbf24;font-size:11px;margin-bottom:2px;", "HP:" + (mob.hp || 0).toLocaleString() + " ｜ ATK:" + (mob.atk || 0) + " ｜ Base:" + (mob.exp || 0).toLocaleString() + " ｜ Job:" + (mob.jexp || 0).toLocaleString() + " ｜ Zeny:" + (mob.zeny || 0).toLocaleString()));
            row.appendChild(el("div", "color:#cbd5e1;font-size:11px;", "掉落：一般[" + (mob.drop || "無") + "] ｜ 卡片[" + (cDrop || "無") + "] ｜ 裝備[" + (eqPool.length > 0 ? eqPool.join("、") : "無") + "]"));
            body.appendChild(row);
          });
        }
      } else if (wikiTab === "set") {
            const setList = Array.isArray(window.RO_SET_DEFS) ? window.RO_SET_DEFS : [
              { id: "set_swd", name: "⚔️ 劍士系榮耀套裝卡", kind: "card", members: ["拉鍊熊卡片", "米洛斯卡片", "虎蜥人卡片", "邪骸浪人卡片", "深淵騎士卡片"], bonus: { atk: 95, crit: 15, maxHp: 3500, physPct: 0.20 }, desc: "ATK+95, Crit+15%, MaxHP+3500, 物理技能+20%" },
              { id: "set_mag", name: "🔮 魔法師系奧術套裝卡", kind: "card", members: ["鐘怪卡片", "古鐘魔卡片", "飛行魔書卡片", "闇神官卡片", "獸人戰士長卡片"], bonus: { matk: 110, maxSp: 1200, mdef: 25, magicPct: 0.20 }, desc: "MATK+110, MaxSP+1200, MDEF+25, 魔法技能+20%" },
              { id: "set_arc", name: "🏹 弓箭手系疾風套裝卡", kind: "card", members: ["鴞裊男爵卡片", "鴞裊首領卡片", "邪骸弓箭手卡片", "豹貓卡片", "巡禮者卡片"], bonus: { atk: 85, hit: 45, crit: 18, aspd: 0.10 }, desc: "ATK+85, Hit+45, Crit+18%, 攻速-0.10s" },
              { id: "set_aco", name: "✝️ 服事／武僧系聖裁套裝卡", kind: "card", members: ["闇神官卡片", "邪骸戰俘卡片", "狂暴殭屍卡片", "瑞比歐卡片", "黑狐卡片"], bonus: { atk: 75, matk: 75, maxHp: 4000, healPct: 0.30 }, desc: "ATK/MATK+75, MaxHP+4000, 治療量+30%" },
              { id: "set_thf", name: "🗡️ 盜賊系暗影套裝卡", kind: "card", members: ["海葵卡片", "黑蛇卡片", "白幽靈卡片", "忍蜥卡片", "小丑卡片"], bonus: { atk: 90, flee: 45, crit: 22, aspd: 0.10 }, desc: "ATK+90, Flee+45, Crit+22%, 攻速-0.10s" },
              { id: "set_mer", name: "💰 商人系黃金套裝卡", kind: "card", members: ["拉鍊熊卡片", "甜餅人卡片", "邪骸礦工卡片", "豹貓卡片", "邪惡禮盒卡片"], bonus: { atk: 80, matk: 80, zenyPct: 0.45, dropPct: 0.30 }, desc: "ATK/MATK+80, 打怪Zeny+45%, 掉寶率+30%" },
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
              { id: "set_demon_god_despair", name: "👿 絕望之神夢羅克魔戒共鳴", kind: "mixed", eqMembers: ["魔王的戒指"], cardMembers: ["絕望之神夢羅克卡片"], members: ["魔王的戒指", "絕望之神夢羅克卡片"], bonus: { atk: 110, matk: 110, maxHp: 4500, allDmgPct: 0.18 }, desc: "【原版魔神連動】ATK/MATK+110, MaxHP+4500, 全傷害+18%" },
              { id: "set_demon_god_apostle", name: "👿 魔神使徒魔戒共鳴", kind: "mixed", eqMembers: ["魔王的戒指"], cardMembers: ["魔神使徒卡片"], members: ["魔王的戒指", "魔神使徒卡片"], bonus: { atk: 60, matk: 60, maxHp: 2500, allDmgPct: 0.12 }, desc: "【原版魔神連動】ATK/MATK+60, MaxHP+2500, 全傷害+12%" },
              { id: "set_leather", name: "🧥 皮衣過渡兩件套", kind: "eq", members: ["皮製外套", "皮製腰帶"], bonus: { def: 2, maxHp: 350, flee: 5 }, desc: "【原版】DEF+2, MaxHP+100｜【本版強化】MaxHP+250, Flee+5" },
              { id: "set_padded", name: "🛡️ 鐵製過渡兩件套", kind: "eq", members: ["鐵製鎧甲", "過度的改變"], bonus: { def: 5, maxHp: 500, atk: 15 }, desc: "【原版】DEF+5, MaxHP+150｜【本版強化】ATK+15, MaxHP+350" },
              { id: "set_mink", name: "🔮 毛皮法系兩件套", kind: "eq", members: ["毛皮大衣", "毛皮領"], bonus: { matk: 20, mdef: 8, maxSp: 150 }, desc: "【原版】MDEF+3, INT+1｜【本版強化】MATK+20, MaxSP+150, MDEF+5" },
              { id: "set_chain", name: "⛓️ 鏈甲重裝兩件套", kind: "eq", members: ["鏈甲", "鋼鐵手鐲"], bonus: { def: 14, maxHp: 500, atk: 18 }, desc: "【原版】DEF+4, VIT+1｜【本版強化】DEF+10, MaxHP+500, ATK+18" },
              { id: "set_tights", name: "🏹 連身敏系兩件套", kind: "eq", members: ["緊身便衣", "敏銳別針"], bonus: { flee: 17, crit: 5, aspd: 0.04 }, desc: "【原版】AGI+1, Flee+5｜【本版強化】Flee+12, Crit+5, 攻速+4%" },
              { id: "set_shinobi", name: "🥷 忍者血櫻兩件套", kind: "eq", members: ["忍服血櫻", "火忍西怒畢的腰帶"], bonus: { maxHp: 300, atk: 35, flee: 15, crit: 6, spReducePct: 0.20 }, desc: "【原版】MaxHP+300, 技能SP消耗-20%｜【本版強化】ATK+35, Flee+15, Crit+6" },
              { id: "set_tidal_wool", name: "🌊 潮汐羊毛轉生兩件套", kind: "eq", members: ["潮汐戰靴", "羊毛圍巾"], bonus: { hpPct: 0.10, mdef: 10, atk: 35, matk: 35 }, desc: "【原版】MaxHP+10%, HP恢復+5%｜【本版強化】MDEF+10, ATK/MATK+35" },
              { id: "set_sprint", name: "🏃 奔跑衝刺三件套", kind: "eq", members: ["奔跑鎧甲", "奔跑長靴", "奔跑指環"], bonus: { hpPct: 0.07, aspd: 0.06, atk: 60, matk: 60, allDmgPct: 0.08 }, desc: "【原版】MaxHP/SP+7%, 技能後延遲-15%｜【本版強化】攻速間隔-0.06s, ATK/MATK+60, 全傷+8%" },
              { id: "set_star_emperor", name: "🥋 拳皇日月星四件套裝", kind: "eq", members: ["拳皇鎧甲", "跆拳神盾", "拳皇戰靴", "太陽護手"], bonus: { atk: 150, crit: 20, maxHp: 6500, maxSp: 600, physPct: 0.20, critDmgPct: 0.15 }, desc: "【拳皇/天帝專屬神裝】ATK+150, Crit+20%, MaxHP+6500, MaxSP+600, 物理技能+20%, 暴傷+15%" }

            ];

            if (!Array.isArray(window.RO_SET_DEFS)) window.RO_SET_DEFS = setList;
            const curC = (typeof state !== "undefined" && Array.isArray(state.chars)) ? state.chars[typeof activeIdx !== "undefined" ? activeIdx : 0] : null;

            const wornEq = new Set(), wornCd = new Set();
            if (curC && curC.equip) {
            for (const sl in curC.equip) {
            const it = curC.equip[sl];
            if (!it) continue;
            const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === it.dbId; }) : null;
            if (db) wornEq.add(db.name);
            if (Array.isArray(it.cards)) {
            it.cards.forEach(function (cid) {
            const cd = (typeof CARD_DB !== "undefined") ? CARD_DB.find(function (x) { return x.id === cid; }) : null;
            if (cd) wornCd.add(cd.name);
            });
            }
            }
            }
            setList.forEach(function (sDef) {
            const fullTxt = (sDef.name + " " + sDef.desc + " " + sDef.members.join(" ")).toLowerCase();
            if (kw && !fullTxt.includes(kw)) return;
            shown++;
            const pool = sDef.kind === "card" ? wornCd : wornEq;
            let haveCnt = 0;
            const memberLabels = sDef.members.map(function (m) {
            const has = pool.has(m);
            if (has) haveCnt++;
            return (has ? "✔" : "◻") + m;
            });
            const isFull = haveCnt >= sDef.members.length;
            const row = el("div", "background:#1e293b;border:1px solid " + (isFull ? "#22c55e" : "#4f46e5") + ";border-radius:5px;padding:8px 9px;margin-bottom:6px;font-            size:12px;");
            const r1 = el("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;");
            r1.appendChild(el("b", "color:#facc15;font-size:13px;", sDef.name + "（需全套收齊）"));
            r1.appendChild(el("span", isFull ? "color:#4ade80;font-weight:bold;font-size:11px;" : "color:#93c5fd;font-size:11px;", isFull ? ("✨ 已啟動 (" + haveCnt + "/" + sDef.members.length + ")") : ("當前角色進度：" + haveCnt + "/" + sDef.members.length)));
            row.appendChild(r1);
            row.appendChild(el("div", "color:#a5b4fc;font-size:11px;margin-bottom:3px;", "組成需求：" + memberLabels.join(" ＋ ")));
            row.appendChild(el("div", "color:#4ade80;font-size:11px;font-weight:bold;", "全套共鳴加成：" + sDef.desc));
            body.appendChild(row);
            });
      }
      if (shown === 0) {
        body.appendChild(el("div", "text-align:center;color:#94a3b8;padding:24px;", "找不到符合條件的資料，請嘗試其他關鍵字"));
      } else if (shown >= MAX_SHOW) {
        body.appendChild(el("div", "text-align:center;color:#94a3b8;font-size:11px;padding:8px;", "僅顯示前 80 筆結果，請輸入更精確的關鍵字縮小範圍"));
      }
    };

            setInterval(function () {
            injectGuideUI();
            const townBarNow = document.getElementById("ro-town-facility-bar");
            let wBtn = document.getElementById("btn-open-wiki");
            if (!wBtn && townBarNow) {
            wBtn = document.createElement("button");
            wBtn.id = "btn-open-wiki";
            wBtn.textContent = "🔍 百科查詢";
            wBtn.style.cssText = "background:#2563eb;border-color:#60a5fa;font-weight:bold;padding:4px 8px;white-space:nowrap;";
            wBtn.onclick = function () {
            const wm = document.getElementById("ro-wiki-modal");
            if (!wm) return;
            if (wm.style.display === "none") {
            window.renderWikiModal();
            wm.style.display = "block";
            } else {
            wm.style.display = "none";
            }
            };
            townBarNow.appendChild(wBtn);
            } else if (wBtn && townBarNow && wBtn.parentElement !== townBarNow && wBtn.parentElement.id !== "ro-mid-town-grid") {
            townBarNow.appendChild(wBtn);
            }


            if (!document.getElementById("ro-wiki-modal")) {
            const wm = document.createElement("div");
            wm.id = "ro-wiki-modal";
            wm.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:640px;max-width:96vw;max-height:85vh;background:#0f172a;border:2px solid #3b82f6;border-radius:8px;padding:15px;z-index:9999;overflow-y:auto;box-shadow:0 0 32px rgba(0,0,0,0.95);color:#eee;";
            document.body.appendChild(wm);
            }

                       }, 500);
            })();

           // ==================== 全屬性箭矢資料庫（裝備弓時可於左手格位選用） ====================
window.ARROW_DB = [
  { id: "arrow_normal", name: "箭矢 (無屬性)", atk: 25, elem: "無", packQty: 500, price: 500, desc: "基礎無屬性箭矢 (500支/筒)｜ATK +25（弓系基本彈藥，攻擊消耗支數）" },
  { id: "arrow_iron",   name: "鐵箭矢 (無屬性)", atk: 30, elem: "無", packQty: 500, price: 1000, desc: "精製無屬性箭矢 (500支/筒)｜ATK +30（高性價比日常箭矢）" },
  { id: "arrow_steel",  name: "鋼鐵箭矢 (無屬性)", atk: 40, elem: "無", packQty: 500, price: 2500, reqTier: 2, desc: "【需二轉】重型鋼製箭矢 (500支/筒)｜ATK +40（物理高傷無屬性箭）" },
  { id: "arrow_silver", name: "銀箭矢 (聖屬性)", atk: 30, elem: "聖", packQty: 500, price: 1500, desc: "聖屬性箭矢 (500支/筒)｜ATK +30（對不死／惡魔／暗屬性魔物傷害 +35%！）" },
  { id: "arrow_fire",   name: "火箭矢 (火屬性)", atk: 30, elem: "火", packQty: 500, price: 1500, desc: "火屬性箭矢 (500支/筒)｜ATK +30（對地／不死／植物系魔物傷害 +30%！）" },
  { id: "arrow_water",  name: "水晶箭矢 (水屬性)", atk: 30, elem: "水", price: 1500, packQty: 500, desc: "水屬性箭矢 (500支/筒)｜ATK +30（對火屬性魔物傷害 +30%！）" },
  { id: "arrow_wind",   name: "風靈箭矢 (風屬性)", atk: 30, elem: "風", packQty: 500, price: 1500, desc: "風屬性箭矢 (500支/筒)｜ATK +30（對水屬性魔物傷害 +30%！）" },
  { id: "arrow_earth",  name: "岩石箭矢 (地屬性)", atk: 30, elem: "地", packQty: 500, price: 1500, desc: "地屬性箭矢 (500支/筒)｜ATK +30（對風屬性魔物傷害 +30%！）" },
  { id: "arrow_immat",  name: "無形箭矢 (念屬性)", atk: 30, elem: "念", packQty: 500, price: 4000, reqTier: 2, desc: "【需二轉】念屬性箭矢 (500支/筒)｜ATK +30（對念／幽靈／不死系傷害 +35%！）" }
];

// ==================== 五、正版 RO 嚴格職業・等級・轉生穿戴限制引擎 ====================
(function installROStrictEquipRules() {
  const JOB_FAMILY_MAP = {
    novice: ["novice", "super_novice", "hyper_novice"],
    sword:  ["swordman", "knight", "crusader", "lord_knight", "paladin", "rune_knight", "royal_guard", "dragon_knight", "imperial_guard"],
    mage:   ["mage", "wizard", "sage", "high_wizard", "professor", "warlock", "sorcerer", "arch_mage", "elemental_master"],
    archer: ["archer", "hunter", "bard", "dancer", "sniper", "clown", "gypsy", "ranger", "minstrel", "wanderer", "windhawk", "troubadour", "trouvere"],
    acolyte:["acolyte", "priest", "monk", "high_priest", "champion", "arch_bishop", "sura", "cardinal", "inquisitor"],
    thief:  ["thief", "assassin", "rogue", "assassin_cross", "stalker", "guillotine_cross", "shadow_chaser", "shadow_cross", "abyss_chaser"],
    merchant:["merchant", "blacksmith", "alchemist", "whitesmith", "creator", "mechanic", "genetic", "meister", "biolo"],
    taekwon:["taekwon", "star_gladiator", "star_emperor", "sky_emperor"]
  };

  const STRICT_EQ_SPECS = {
    // 短劍
    "短劍":       { atk: 17,  reqLv: 1,  fams: ["novice","sword","mage","archer","thief","merchant"], label: "初心者/劍/法/弓/盜/商" },
    "長柄短劍":   { atk: 39,  reqLv: 1,  fams: ["novice","sword","mage","archer","thief","merchant"], label: "初心者/劍/法/弓/盜/商" },
    "大馬士革短劍":{ atk: 118, reqLv: 24, fams: ["novice","sword","mage","archer","thief","merchant"], label: "初心者/劍/法/弓/盜/商" },
    "破甲短錐":   { atk: 80,  reqLv: 36, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
    "大駒短劍":   { atk: 150, matk: 80, reqLv: 70, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
    "深淵幻影短劍":{ atk: 285, matk: 265, reqLv: 150, fams: ["thief","mage","archer","sword","merchant"], label: "四轉暗影/魅影/法/弓/劍/商" },
    // 單雙手劍
    "長劍":       { atk: 49,  reqLv: 2,  fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
    "彎刀":       { atk: 85,  reqLv: 14, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
    "紅蓮劍":     { atk: 150, matk: 100, reqLv: 55, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
    "緋紅戰劍":   { atk: 165, matk: 40,  reqLv: 70, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
    "雙手巨劍":   { atk: 160, reqLv: 33, fams: ["sword"], label: "劍士/騎士/十字軍系" },
    "亞爾特劍":   { atk: 170, reqLv: 50, reqTier: 2, fams: ["sword"], label: "騎士/十字軍系" },
    "狂擊之劍":   { atk: 185, reqLv: 60, reqTier: 2, fams: ["sword"], label: "騎士/十字軍系" },
    "紫電雙手劍": { atk: 220, reqLv: 80, reqRebirth: true, fams: ["sword"], label: "轉生劍士系(騎領/盧恩/龍爵)" },
    "天龍巨劍":   { atk: 340, reqLv: 150, fams: ["sword"], label: "四轉盧恩龍爵/帝國聖衛" },
    // 長矛
    "長矛":       { atk: 44,  reqLv: 4,  fams: ["sword"], label: "劍士/騎士/十字軍系" },
    "三叉戟":     { atk: 150, reqLv: 33, fams: ["sword"], label: "劍士/騎士/十字軍系" },
    "騎士長矛":   { atk: 165, reqLv: 48, reqTier: 2, fams: ["sword"], label: "騎士/十字軍系" },
    "剛尼爾長矛": { atk: 120, reqLv: 48, reqTier: 2, fams: ["sword"], label: "騎士/十字軍系" },
    "長角之矛":   { atk: 150, reqLv: 65, reqRebirth: true, fams: ["sword"], label: "轉生劍士系(騎領/聖殿)" },
    "龍息長矛":   { atk: 330, reqLv: 120, fams: ["sword"], label: "三轉/四轉盧恩騎士/龍爵" },
    "帝國聖槍":   { atk: 295, matk: 180, reqLv: 140, fams: ["sword"], label: "三轉/四轉皇家衛士/聖衛" },
    // 拳刃＆拳套
    "拳刃":       { atk: 148, reqLv: 55, reqTier: 2, jobs: ["assassin","assassin_cross","guillotine_cross","shadow_cross"], label: "刺客/十字刺客/斬首/影武" },
    "刺殺拳刃":   { atk: 140, reqLv: 55, reqTier: 2, jobs: ["assassin","assassin_cross","guillotine_cross","shadow_cross"], label: "刺客/十字刺客/斬首/影武" },
    "血淚拳刃":   { atk: 120, reqLv: 55, reqTier: 2, jobs: ["assassin","assassin_cross","guillotine_cross","shadow_cross"], label: "刺客/十字刺客/斬首/影武" },
    "恰克蘭拳刃": { atk: 130, reqLv: 50, reqRebirth: true, jobs: ["assassin_cross","guillotine_cross","shadow_cross"], label: "十字刺客/斬首者/影武" },
    "影武雙刃拳刃":{ atk: 325, reqLv: 150, jobs: ["guillotine_cross","shadow_cross"], label: "四轉十字影武專屬" },
    "虎爪拳套":   { atk: 115, reqLv: 40, reqTier: 2, jobs: ["monk","champion","sura","inquisitor"], label: "武道家/宗師/修羅/聖裁者" },
    "連擊拳套":   { atk: 30,  reqLv: 40, reqTier: 2, jobs: ["monk","champion","sura","inquisitor"], label: "武道家/宗師/修羅/聖裁者" },
    "聖裁破魔拳套":{ atk: 310, reqLv: 150, jobs: ["sura","inquisitor"], label: "四轉聖裁者專屬" },
    // 弓＆樂器＆鞭子
    "弓":         { atk: 15,  reqLv: 4,  fams: ["archer","thief"], label: "弓箭手/盜賊系" },
    "短弓":       { atk: 30,  reqLv: 4,  fams: ["archer","thief"], label: "弓箭手/盜賊系" },
    "十字弓":     { atk: 65,  reqLv: 18, fams: ["archer","thief"], label: "弓箭手/盜賊系" },
    "獵人之弓":   { atk: 125, reqLv: 33, reqTier: 2, jobs: ["hunter","sniper","ranger","windhawk"], label: "獵人/神射手/遊俠/風鷹師" },
    "精靈弓":     { atk: 160, reqLv: 50, reqRebirth: true, jobs: ["sniper","ranger","windhawk"], label: "神射手/遊俠/風鷹師" },
    "熾天使之弓": { atk: 175, reqLv: 95, reqTier: 3, jobs: ["ranger","windhawk"], label: "三轉遊俠/四轉風鷹師" },
    "風鷹神弓":   { atk: 335, reqLv: 150, jobs: ["windhawk"], label: "四轉風鷹師專屬" },
    "魯特琴":     { atk: 105, matk: 80, reqLv: 27, reqTier: 2, jobs: ["bard","clown","minstrel","troubadour"], label: "詩人/藝人/宮廷/吟遊" },
    "電子吉他":   { atk: 110, matk: 95, reqLv: 70, reqRebirth: true, jobs: ["clown","minstrel","troubadour"], label: "搞笑藝人/宮廷/吟遊" },
    "天籟豎琴":   { atk: 270, matk: 260, reqLv: 150, jobs: ["troubadour"], label: "四轉吟遊詩人專屬" },
    "女王的鞭子": { atk: 150, matk: 85, reqLv: 65, reqRebirth: true, jobs: ["gypsy","wanderer","trouvere"], label: "冷豔舞姬/浪跡/絢麗舞者" },
    "薔薇軟鞭":   { atk: 130, matk: 105, reqLv: 65, reqRebirth: true, jobs: ["gypsy","wanderer","trouvere"], label: "冷豔舞姬/浪跡/絢麗舞者" },
    "幻夢彩帶鞭": { atk: 275, matk: 265, reqLv: 150, jobs: ["trouvere"], label: "四轉絢麗舞者專屬" },
    // 法杖＆書
    "手杖":       { atk: 15,  matk: 30,  reqLv: 1,  fams: ["novice","mage","acolyte"], label: "初心者/魔法師/服事系" },
    "長杖":       { atk: 40,  matk: 70,  reqLv: 12, fams: ["mage","acolyte"], label: "魔法師/服事系" },
    "巫杖魂咬":   { atk: 50,  matk: 175, reqLv: 70, reqRebirth: true, jobs: ["high_wizard","professor","high_priest","creator","warlock","sorcerer","arch_bishop","genetic","arch_mage","elemental_master","cardinal","biolo"], label: "轉生法系/神官/基因系" },
    "巫師之杖":   { atk: 120, matk: 200, reqLv: 90, reqRebirth: true, jobs: ["high_wizard","warlock","arch_mage"], label: "超魔導師/咒術/大魔導士" },
    "大巫師之杖": { atk: 110, matk: 215, reqLv: 70, reqRebirth: true, jobs: ["high_wizard","warlock","arch_mage"], label: "超魔導師/咒術/大魔導士" },
    "元素魔杖":   { atk: 60,  matk: 180, reqLv: 70, reqRebirth: true, jobs: ["professor","sorcerer","elemental_master"], label: "智者/妖術師/元素支配者" },
    "毀滅之杖":   { atk: 60,  matk: 210, reqLv: 80, reqRebirth: true, jobs: ["high_wizard","warlock","arch_mage"], label: "超魔導師/咒術/大魔導士" },
    "星辰賢者魔杖":{ atk: 90, matk: 385, reqLv: 150, jobs: ["arch_mage","elemental_master"], label: "四轉大魔導士/元素支配者" },
    "大主教聖杖": { atk: 80,  matk: 185, reqLv: 80, reqRebirth: true, jobs: ["high_priest","arch_bishop","cardinal"], label: "神官/大主教/樞機主教" },
    "樞機聖典權杖":{ atk: 150, matk: 350, reqLv: 150, jobs: ["cardinal"], label: "四轉樞機主教專屬" },
    "聖言之書":   { atk: 90,  matk: 145, reqLv: 50, reqTier: 2, jobs: ["sage","priest","professor","high_priest","sorcerer","arch_bishop","elemental_master","cardinal","star_gladiator","star_emperor","sky_emperor"], label: "賢者/祭司/拳聖進階系" },
    "賢者日記":   { atk: 100, matk: 120, reqLv: 60, reqTier: 2, jobs: ["sage","professor","sorcerer","elemental_master","star_gladiator","star_emperor","sky_emperor"], label: "賢者/妖術/拳聖/拳皇/天帝" },
    "大百科全書": { atk: 125, matk: 100, reqLv: 70, reqTier: 2, jobs: ["sage","priest","professor","high_priest","sorcerer","arch_bishop","elemental_master","cardinal","star_gladiator","star_emperor","sky_emperor"], label: "賢者/祭司/拳聖/拳皇/天帝" },
    "死神的名簿": { atk: 165, matk: 100, reqLv: 85, reqTier: 2, jobs: ["sage","professor","sorcerer","elemental_master","star_gladiator","star_emperor","sky_emperor"], label: "賢者/妖術/拳聖/拳皇/天帝" },
    "元素支配者法典":{ atk: 140, matk: 340, reqLv: 150, jobs: ["elemental_master","sky_emperor"], label: "四轉元素支配者/天帝專屬" },
    "次元天帝魔典":{ atk: 325, matk: 240, reqLv: 150, jobs: ["sky_emperor"], label: "四轉天帝專屬" },
    "跆拳神盾":   { def: 45,  reqLv: 95, reqTier: 2, jobs: ["star_gladiator","star_emperor","sky_emperor"], label: "拳聖/拳皇/天帝專屬" },
    "拳皇鎧甲":   { def: 58,  reqLv: 100, reqTier: 3, jobs: ["star_emperor","sky_emperor"], label: "三轉拳皇/四轉天帝專屬" },
    "拳皇戰靴":   { def: 26,  reqLv: 100, reqTier: 3, jobs: ["star_emperor","sky_emperor"], label: "三轉拳皇/四轉天帝專屬" },
    "太陽護手":   { def: 0,   reqLv: 100, reqTier: 3, jobs: ["star_emperor","sky_emperor"], label: "三轉拳皇/四轉天帝專屬" },

    // 斧＆鈍器
    "戰斧":       { atk: 75,  reqLv: 16, fams: ["novice","sword","merchant"], label: "初心者/劍士/商人系" },
    "雙手斧":     { atk: 185, reqLv: 44, fams: ["sword","merchant"], label: "劍士/商人系" },
    "毀滅之斧":   { atk: 195, reqLv: 44, reqTier: 2, fams: ["merchant"], label: "鐵匠/鍊金/機匠/基因系" },
    "緋紅戰斧":   { atk: 190, reqLv: 70, reqTier: 2, fams: ["sword","merchant"], label: "劍士/商人二轉以上" },
    "狂暴颶風斧": { atk: 332, reqLv: 80, reqRebirth: true, fams: ["sword","merchant"], label: "轉生劍士/轉生商人系" },
    "神匠動力戰斧":{ atk: 360, reqLv: 150, jobs: ["mechanic","meister"], label: "三轉機械工匠/四轉機甲神匠" },
    "鐵錘":       { atk: 59,  reqLv: 14, fams: ["novice","sword","acolyte","merchant"], label: "初心者/劍士/服事/商人系" },
    "生物賢者巨錘":{ atk: 295, matk: 280, reqLv: 150, jobs: ["genetic","biolo"], label: "三轉基因學者/四轉生物調配師" },
    // 盾牌
    "木盾":       { def: 10, reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
    "圓盾":       { def: 20, reqLv: 1,  fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
    "鐵盾":       { def: 30, reqLv: 12, fams: ["sword","merchant"], label: "劍士/商人系" },
    "鋼盾":       { def: 40, reqLv: 22, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
    "薔薇鋼盾":   { def: 55, reqLv: 65, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
    "巴基力亞鋼盾":{ def: 80, reqLv: 65, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
    "白銀神盾":   { def: 60, reqLv: 80, reqRebirth: true, fams: ["sword","acolyte","merchant"], label: "轉生劍士/服事/商人系" },
    "帝國聖盾":   { def: 75, reqLv: 140, fams: ["sword"], label: "三轉/四轉皇家衛士/聖衛" },
    "幻影守護神盾":{ def: 85, reqLv: 150, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "四轉全職業通用" },
    // 頭飾
    "無邊帽":     { def: 4,  reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
    "蘋果頭飾":   { def: 3,  reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
    "聖誕帽":     { def: 5,  reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
    "海盜頭巾":   { def: 3,  reqLv: 1,  fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
    "安全帽":     { def: 10, reqLv: 1,  fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
    "防風鏡":     { def: 2,  reqLv: 1,  fams: ["archer","thief","merchant"], label: "弓箭手/盜賊/商人系" },
    "望遠鏡":     { def: 2,  reqLv: 1,  fams: ["archer","thief","merchant"], label: "弓箭手/盜賊/商人系" },
"鐵釘口罩":   { def: 1,  reqLv: 50, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"巴基力頭具": { def: 12, reqLv: 1,  reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"太陽神頭盔": { def: 12, reqLv: 70, fams: ["sword","merchant"], label: "劍士/商人系" },
"天使羽翼耳飾":{ def: 1, reqLv: 70, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"惡魔小翅膀": { def: 1,  reqLv: 70, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"忍者卷軸":   { def: 0,  reqLv: 60, fams: ["mage","acolyte","thief"], label: "法師/服事/盜賊系" },
"幸運草咬花": { def: 0,  reqLv: 50, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"盧恩頭冠":   { def: 18, reqLv: 100, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"熾天使花冠": { def: 0,  reqLv: 100, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"暴徒領巾":   { def: 0,  reqLv: 100, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"奧丁神殿王冠":{ def: 28, reqLv: 140, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"戰死者榮耀頭盔":{ def: 30, reqLv: 160, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"混沌巴風特角冠":{ def: 35, reqLv: 180, reqTier: 4, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "四轉全職業專屬" },
"墮落天使羽翼耳飾":{ def: 15, reqLv: 150, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"深淵暗影面罩":{ def: 12, reqLv: 150, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
// 鎧甲
"棉襯衫":     { def: 10, reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
"絲質外袍":   { def: 20, reqLv: 1,  fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"冒險衣":     { def: 20, reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
"皮製外套":   { def: 14, reqLv: 1,  fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"皮製腰帶":   { def: 0,  reqLv: 1,  fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"鐵製鎧甲":   { def: 35, reqLv: 20, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
"過度的改變": { def: 1,  reqLv: 20, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
"毛皮大衣":   { def: 30, reqLv: 30, fams: ["mage","acolyte"], label: "魔法師/服事系" },
"毛皮領":     { def: 0,  reqLv: 30, fams: ["mage","acolyte"], label: "魔法師/服事系" },
"鏈甲":       { def: 48, reqLv: 35, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
"鋼鐵手鐲":   { def: 3,  reqLv: 35, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
"緊身便衣":   { def: 27, reqLv: 45, fams: ["archer","thief"], label: "弓箭手/盜賊系" },
"忍服血櫻":   { def: 58, reqLv: 50, fams: ["thief"], label: "盜賊/刺客/流氓系" },
"火忍西怒畢的腰帶": { def: 1, reqLv: 30, fams: ["thief"], label: "盜賊/刺客/流氓系" },
"聖職之衣":   { def: 50, reqLv: 1,  fams: ["acolyte","merchant"], label: "服事/商人系" },
"鎖子甲":     { def: 55, reqLv: 1,  fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
"秘銀鎖子甲": { def: 63, reqLv: 40, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
"奔跑鎧甲":   { def: 68, reqLv: 70, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"奔跑長靴":   { def: 16, reqLv: 70, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"奔跑指環":   { def: 0,  reqLv: 70, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },

"巴基力鎧甲": { def: 55, reqLv: 1,  reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"魔王的外袍": { def: 28, reqLv: 80, reqRebirth: true, fams: ["mage","archer","acolyte"], label: "轉生法師/弓箭手/服事系" },
"魔王戰甲":   { def: 45, reqLv: 85, reqRebirth: true, fams: ["sword","thief","merchant"], label: "轉生劍士/盜賊/商人系" },

"古代奧丁神鎧":{ def: 72, reqLv: 160, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"深淵支配者戰甲":{ def: 78, reqLv: 180, reqTier: 4, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "四轉全職業專屬" },
// 披肩・鞋子・飾品
"披肩":       { def: 7,  reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
"斗篷":       { def: 13, reqLv: 1,  fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"代批之斗篷": { def: 16, reqLv: 1,  reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"魔王的斗篷": { def: 20, reqLv: 80, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"羊毛圍巾":   { def: 11, reqLv: 55, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"古代奧丁斗篷":{ def: 34, reqLv: 160, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"墮落天使斗篷":{ def: 38, reqLv: 150, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"尼芙菲姆幽冥披風":{ def: 42, reqLv: 180, reqTier: 4, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "四轉全職業專屬" },
"長靴":       { def: 16, reqLv: 1,  fams: ["sword","archer","thief","merchant"], label: "劍士/弓箭手/盜賊/商人系" },
"戰士長靴":   { def: 20, reqLv: 40, fams: ["sword","thief","merchant"], label: "劍士/盜賊/商人系" },
"巴基力長靴": { def: 18, reqLv: 1,  reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"魔王的長靴": { def: 18, reqLv: 80, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"變形長靴":   { def: 13, reqLv: 85, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"潮汐戰靴":   { def: 13, reqLv: 55, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"時光幸運靴": { def: 22, reqLv: 100, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"時光靈巧靴": { def: 22, reqLv: 100, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"古代奧丁戰靴":{ def: 32, reqLv: 160, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"幻影極限戰靴":{ def: 36, reqLv: 150, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"戰死者霸王戰靴":{ def: 40, reqLv: 160, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"髮夾":       { def: 0,  reqLv: 1,  fams: ["novice","sword","mage","archer","acolyte","thief","merchant"], label: "全職業通用(含初心者)" },
"防禦戒指":   { def: 3,  reqLv: 20, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"敏銳別針":   { def: 0,  reqLv: 20, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"力量戒指":   { def: 0,  reqLv: 20, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "除初心者外全職業" },
"魔王的戒指": { def: 0,  reqLv: 80, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"專家戒指":   { def: 0,  reqLv: 85, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"赤焰小惡魔魔戒":{ def: 0, reqLv: 80, reqRebirth: true, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "轉生全職業(初心者除外)" },
"次元裂縫魔戒":{ def: 10, reqLv: 150, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" },
"亡者之主冥戒":{ def: 15, reqLv: 180, reqTier: 4, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "四轉全職業專屬" },
"達納托斯記憶徽章":{ def: 12, reqLv: 150, reqTier: 3, fams: ["sword","mage","archer","acolyte","thief","merchant"], label: "三轉/四轉全職業" }
};

// 同步修正 EQ_DB 中的原版 ATK / MATK / DEF 數值
if (typeof EQ_DB !== "undefined" && Array.isArray(EQ_DB)) {
EQ_DB.forEach(function (eq) {
const sp = STRICT_EQ_SPECS[eq.name];
if (!sp) return;
if (typeof sp.atk === "number") eq.atk = sp.atk;
if (typeof sp.matk === "number") eq.matk = sp.matk;
if (typeof sp.def === "number") eq.def = sp.def;
if (typeof sp.reqLv === "number") eq.reqLv = sp.reqLv;
eq.roSpec = sp;
});
}
window.getROEquipSpecByName = function (eqName) {
  const clean = String(eqName || "").replace(/^\+\d+\s*/, "").replace(/\s*\[\d+\]$/, "").trim();
  return STRICT_EQ_SPECS[clean] || null;
};

window.checkCharCanEquip = function (c, dbId) {
if (!c || !dbId) return { ok: true };
const db = (typeof EQ_DB !== "undefined") ? EQ_DB.find(function (e) { return e.id === dbId; }) : null;
if (c.job === "taekwon" && db && db.slot === "weapon") {
return { ok: false, msg: "❌ 職業特色：【跆拳少年】修煉正統踢擊體術，無法裝備任何武器（二轉拳聖後可裝備書本）！" };
}
const eqName = db ? db.name : String(dbId).replace(/^(ex_|norm_|shop_)/, "");
const sp = STRICT_EQ_SPECS[eqName];
if (!sp) return { ok: true };
const curLv = c.baseLv || 1;
const jobInfo = (typeof JOBS !== "undefined" && JOBS[c.job]) ? JOBS[c.job] : { tier: 0 };
const curTier = jobInfo.tier || 0;
if (sp.reqLv && curLv < sp.reqLv) {
return { ok: false, msg: "❌ 等級不足：【" + eqName + "】需要 Base Lv." + sp.reqLv + " 以上（目前 Lv." + curLv + "）！" };
}
if (sp.reqRebirth && !c.isRebirth && curTier < 3) {
return { ok: false, msg: "❌ 轉生限制：【" + eqName + "】需要完成「華爾基里轉生」後方可裝備！" };
}
if (sp.reqTier && curTier < sp.reqTier) {
return { ok: false, msg: "❌ 階級限制：【" + eqName + "】需要達成「" + sp.reqTier + "轉」以上職業才可裝備！" };
}

if (Array.isArray(sp.jobs) && sp.jobs.length > 0) {
if (!sp.jobs.includes(c.job)) {
return { ok: false, msg: "❌ 職業不符：【" + eqName + "】僅限「" + sp.label + "」裝備！" };
}
} else if (Array.isArray(sp.fams) && sp.fams.length > 0) {
const isGeneralNonWeapon = db && db.slot !== "weapon" && sp.fams.includes("mage") && sp.fams.includes("thief");
const allowed = sp.fams.some(function (famKey) {
return Array.isArray(JOB_FAMILY_MAP[famKey]) && JOB_FAMILY_MAP[famKey].includes(c.job);
}) || (isGeneralNonWeapon && c.job && JOB_FAMILY_MAP.taekwon.includes(c.job));
if (!allowed) {
return { ok: false, msg: "❌ 職業不符：【" + eqName + "】僅限「" + sp.label + "」裝備！" };
}
}

return { ok: true };
};
})();



 	