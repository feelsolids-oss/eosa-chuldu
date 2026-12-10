import { STAGES, CODEX_ITEMS, DAILY_DUNGEON } from "../config/gameData.js";
import { getUpgradeCost } from "../config/heroConfig.js";

/**
 * 연속 길잡이 『📜 야행청 어명』 20단계 + 무한 순환 어명 & 스탯 일괄 강화 계산 & 모달 세계관 NPC 조언 시스템
 */

export function ensureQuestSaveState(saveState) {
  if (!saveState.quest || typeof saveState.quest !== "object") {
    const isExistingProgress =
      (saveState.level || 1) > 1 ||
      (saveState.stageIndex || 0) > 0 ||
      Object.keys(saveState.bossKills || {}).length > 0;

    const bk = saveState.bossKills || {};
    const inferredMaxStage = Math.max(
      saveState.stageIndex || 0,
      bk.monster_king ? 4 : bk.monster_satto ? 3 : bk.monster_imugi ? 2 : bk.dokkaebi_fox ? 1 : 0
    );

    saveState.quest = {
      orderNum: 1,
      totalKills: isExistingProgress ? Math.max(20, ((saveState.level || 1) - 1) * 18) : 0,
      innPurchases: isExistingProgress ? 1 : 0,
      dungeonRuns:
        (saveState.dungeonBestGold || 0) > 0 ||
        (typeof saveState.dungeonTickets === "number" && saveState.dungeonTickets < DAILY_DUNGEON.dailyMaxTickets)
          ? 1
          : 0,
      maxStageIndex: inferredMaxStage,
      cycleKills: 0,
      cycleBossKills: 0,
      cycleEnhances: 0
    };
  } else {
    const q = saveState.quest;
    q.orderNum = Math.max(1, Number(q.orderNum) || 1);
    q.totalKills = Math.max(0, Number(q.totalKills) || 0);
    q.innPurchases = Math.max(0, Number(q.innPurchases) || 0);
    q.dungeonRuns = Math.max(0, Number(q.dungeonRuns) || 0);
    q.maxStageIndex = Math.max(saveState.stageIndex || 0, Number(q.maxStageIndex) || 0);
    q.cycleKills = Math.max(0, Number(q.cycleKills) || 0);
    q.cycleBossKills = Math.max(0, Number(q.cycleBossKills) || 0);
    q.cycleEnhances = Math.max(0, Number(q.cycleEnhances) || 0);
  }
  return saveState;
}

/**
 * 스탯 일괄 투자 배율(1 | 10 | "max") 실시간 비용 및 상승량 미리보기 계산
 */
export function computeBulkUpgradePlan(def, currentLv, availGold, availSoul, mode = 1) {
  const maxLv = def.maxLevel || 9999;
  const remaining = Math.max(0, maxLv - currentLv);
  if (remaining === 0) {
    return {
      isMax: true,
      canBuy: false,
      count: 0,
      previewCount: 0,
      goldCost: 0,
      soulCost: 0,
      statGain: 0
    };
  }

  if (mode === "max") {
    let simGold = availGold;
    let simSoul = availSoul;
    let affordable = 0;
    let totalGold = 0;
    let totalSoul = 0;

    for (let step = 0; step < remaining; step++) {
      const c = getUpgradeCost(def, currentLv + step);
      if (simGold >= c.gold && simSoul >= c.soul) {
        simGold -= c.gold;
        simSoul -= c.soul;
        totalGold += c.gold;
        totalSoul += c.soul;
        affordable++;
      } else {
        break;
      }
    }

    if (affordable > 0) {
      return {
        isMax: false,
        canBuy: true,
        count: affordable,
        previewCount: affordable,
        goldCost: totalGold,
        soulCost: totalSoul,
        statGain: Number((affordable * def.perLevel).toFixed(2))
      };
    }

    // 1회도 부족할 때는 1회 필요 재화를 표시
    const firstCost = getUpgradeCost(def, currentLv);
    return {
      isMax: false,
      canBuy: false,
      count: 0,
      previewCount: 1,
      goldCost: firstCost.gold,
      soulCost: firstCost.soul,
      statGain: Number(def.perLevel.toFixed(2))
    };
  }

  // 1회 또는 10회 고정 배율 미리보기
  const desired = Math.min(remaining, mode === 10 ? 10 : 1);
  let totalGold = 0;
  let totalSoul = 0;
  for (let step = 0; step < desired; step++) {
    const c = getUpgradeCost(def, currentLv + step);
    totalGold += c.gold;
    totalSoul += c.soul;
  }
  const canBuy = availGold >= totalGold && availSoul >= totalSoul;

  return {
    isMax: false,
    canBuy,
    count: canBuy ? desired : 0,
    previewCount: desired,
    goldCost: totalGold,
    soulCost: totalSoul,
    statGain: Number((desired * def.perLevel).toFixed(2))
  };
}

const NPC_MODAL_CONFIGS = {
  "modal-inn": {
    crestChar: "酒",
    crestTheme: "crimson",
    name: "주막 주모 연화",
    role: "진안 고원 보급처"
  },
  "modal-codex": {
    crestChar: "錄",
    crestTheme: "cyan",
    name: "야행청 기록관 서리",
    role: "전리품·특산물 장부"
  },
  "modal-equip": {
    crestChar: "鍛",
    crestTheme: "gold",
    name: "야행청 대장장이 무쇠",
    role: "어사 무구·슬롯 단련장"
  },
  "modal-guardian": {
    crestChar: "牌",
    crestTheme: "purple",
    name: "야행청 도승지",
    role: "마패 품계 · 신수 관리"
  }
};

export class QuestAndNpcSystem {
  constructor(game) {
    this.game = game;
    ensureQuestSaveState(this.game.state);

    this.lastRenderedSignature = "";
    this.npcEls = {};

    this.mountQuestCard();
    this.mountModalNpcHeaders();
    this.update(0);
  }

  // ===== 누적 상태 헬퍼 (기존 세이브 소급 달성 호환) =====

  getTotalStatUpgrades() {
    const upg = this.game.state.upgrades || {};
    let sum = 0;
    for (const k of Object.keys(upg)) {
      sum += Number(upg[k]) || 0;
    }
    return sum;
  }

  getRegisteredCodexCount() {
    const reg = this.game.state.codexRegistered || {};
    let cnt = 0;
    for (const k of Object.keys(reg)) {
      if (reg[k]) cnt++;
    }
    return cnt;
  }

  getTotalSlotEnhanceLevels() {
    const sl = this.game.state.equipment?.slotLevels || {};
    let sum = 0;
    for (const k of Object.keys(sl)) {
      sum += Number(sl[k]) || 0;
    }
    return sum;
  }

  getMaxGuardianLevel() {
    const lvs = this.game.state.guardians?.levels || {};
    let maxLv = 1;
    for (const k of Object.keys(lvs)) {
      maxLv = Math.max(maxLv, Number(lvs[k]) || 1);
    }
    return maxLv;
  }

  hasAnyFoodBuffActive() {
    const buffs = this.game.state.activeBuffs || {};
    return Object.values(buffs).some((v) => Number(v) > 0);
  }

  // ===== 이벤트 기록 훅 =====

  onMonsterKilled(monster) {
    const q = this.game.state.quest;
    q.totalKills += 1;
    if (q.orderNum >= 21) {
      q.cycleKills += 1;
      if (monster && monster.isBoss) {
        q.cycleBossKills += 1;
      }
    }
  }

  onStatOrSlotEnhanced(levelsAdded = 1) {
    const q = this.game.state.quest;
    if (q.orderNum >= 21) {
      q.cycleEnhances += Math.max(1, levelsAdded);
    }
  }

  onInnPurchased() {
    this.game.state.quest.innPurchases += 1;
  }

  onDungeonEntered() {
    this.game.state.quest.dungeonRuns += 1;
  }

  onStageVisited(stageIndex) {
    const q = this.game.state.quest;
    q.maxStageIndex = Math.max(q.maxStageIndex || 0, stageIndex || 0);
  }

  // ===== 제1장 20단계 핵심 성장 어명 + #21 이후 무한 순환 어명 정의 =====

  evaluateCurrentOrder() {
    const st = this.game.state;
    const q = st.quest;
    q.maxStageIndex = Math.max(q.maxStageIndex || 0, st.stageIndex || 0);

    const num = q.orderNum;
    const bk = st.bossKills || {};

    if (num <= 20) {
      switch (num) {
        case 1:
          return {
            num,
            title: "괴이 15마리 토벌",
            current: Math.min(15, q.totalKills),
            target: 15,
            rewards: { gold: 500, soul: 6, stones: 0 },
            navModal: null
          };
        case 2:
          return {
            num,
            title: "스탯 강화 3회 달성",
            current: Math.min(3, this.getTotalStatUpgrades()),
            target: 3,
            rewards: { gold: 650, soul: 0, stones: 3 },
            navModal: "modal-upgrade"
          };
        case 3:
          return {
            num,
            title: "진안 도감 2종 등록",
            current: Math.min(2, this.getRegisteredCodexCount()),
            target: 2,
            rewards: { gold: 900, soul: 10, stones: 0 },
            navModal: "modal-codex"
          };
        case 4:
          return {
            num,
            title: "주막 물약/특식 구매",
            current: (q.innPurchases >= 1 || this.hasAnyFoodBuffActive()) ? 1 : 0,
            target: 1,
            rewards: { gold: 800, soul: 8, stones: 2 },
            navModal: "modal-inn"
          };
        case 5:
          return {
            num,
            title: "1-1 외다리 씨름꾼 평정",
            current: ((bk.dokkaebi_ssireum || 0) >= 1 || q.maxStageIndex >= 1) ? 1 : 0,
            target: 1,
            rewards: { gold: 1500, soul: 16, stones: 5 },
            navModal: null
          };
        case 6:
          return {
            num,
            title: "장비 슬롯 강화 총합 +3",
            current: Math.min(3, this.getTotalSlotEnhanceLevels()),
            target: 3,
            rewards: { gold: 1700, soul: 0, stones: 6 },
            navModal: "modal-equip"
          };
        case 7:
          return {
            num,
            title: "1-2 하늘 삼나무 숲길 순찰",
            current: q.maxStageIndex >= 1 ? 1 : 0,
            target: 1,
            rewards: { gold: 1900, soul: 15, stones: 0 },
            navModal: null
          };
        case 8:
          return {
            num,
            title: "마패 2단계(구리 1마패) 승급",
            current: (st.tier || 1) >= 2 ? 1 : 0,
            target: 1,
            rewards: { gold: 2600, soul: 22, stones: 5 },
            navModal: "modal-guardian"
          };
        case 9:
          return {
            num,
            title: "진안 도감 4종 등록",
            current: Math.min(4, this.getRegisteredCodexCount()),
            target: 4,
            rewards: { gold: 3000, soul: 18, stones: 8 },
            navModal: "modal-codex"
          };
        case 10:
          return {
            num,
            title: "1-2 백년 둔갑 호방 여우 평정",
            current: ((bk.dokkaebi_fox || 0) >= 1 || q.maxStageIndex >= 2) ? 1 : 0,
            target: 1,
            rewards: { gold: 3800, soul: 28, stones: 10 },
            navModal: null
          };
        case 11:
          return {
            num,
            title: "일일 던전 1회 순찰",
            current: (q.dungeonRuns >= 1 || (st.dungeonBestGold || 0) > 0) ? 1 : 0,
            target: 1,
            rewards: { gold: 4500, soul: 20, stones: 10 },
            navModal: "modal-dungeon"
          };
        case 12:
          return {
            num,
            title: "장비 슬롯 강화 총합 +8",
            current: Math.min(8, this.getTotalSlotEnhanceLevels()),
            target: 8,
            rewards: { gold: 5500, soul: 0, stones: 14 },
            navModal: "modal-equip"
          };
        case 13:
          return {
            num,
            title: "1-3 용담 흑린 이무기 평정",
            current: ((bk.monster_imugi || 0) >= 1 || q.maxStageIndex >= 3) ? 1 : 0,
            target: 1,
            rewards: { gold: 7200, soul: 38, stones: 15 },
            navModal: null
          };
        case 14: {
          const hyobiUnlocked = Boolean(st.guardians?.unlocked?.guardian_hyobi);
          const curVal = hyobiUnlocked ? 3 : Math.min(3, this.getMaxGuardianLevel());
          return {
            num,
            title: "효비 해금 또는 수호령 Lv.3",
            current: curVal,
            target: 3,
            rewards: { gold: 8000, soul: 45, stones: 12 },
            navModal: "modal-guardian"
          };
        }
        case 15:
          return {
            num,
            title: "마패 3단계(은 3마패) 승급",
            current: (st.tier || 1) >= 3 ? 1 : 0,
            target: 1,
            rewards: { gold: 10000, soul: 50, stones: 16 },
            navModal: "modal-guardian"
          };
        case 16:
          return {
            num,
            title: "진안 도감 8종 등록",
            current: Math.min(8, this.getRegisteredCodexCount()),
            target: 8,
            rewards: { gold: 13000, soul: 55, stones: 18 },
            navModal: "modal-codex"
          };
        case 17:
          return {
            num,
            title: "1-4 금두꺼비 흑사또 평정",
            current: ((bk.monster_satto || 0) >= 1 || q.maxStageIndex >= 4) ? 1 : 0,
            target: 1,
            rewards: { gold: 16500, soul: 65, stones: 22 },
            navModal: null
          };
        case 18:
          return {
            num,
            title: "장비 슬롯 강화 총합 +15",
            current: Math.min(15, this.getTotalSlotEnhanceLevels()),
            target: 15,
            rewards: { gold: 20000, soul: 0, stones: 28 },
            navModal: "modal-equip"
          };
        case 19:
          return {
            num,
            title: "야행어사 Lv.35 달성",
            current: Math.min(35, st.level || 1),
            target: 35,
            rewards: { gold: 26000, soul: 85, stones: 25 },
            navModal: "modal-upgrade"
          };
        case 20:
        default:
          return {
            num: 20,
            title: "1-5 금척 대도깨비 왕 평정",
            current: (bk.monster_king || 0) >= 1 ? 1 : 0,
            target: 1,
            rewards: { gold: 38000, soul: 130, stones: 40 },
            navModal: null
          };
      }
    }

    // #21 이후: 최고 돌파 구역 기준 무한 반복 순환 어명 (포상 단계적 증가)
    const cycleType = (num - 21) % 3;
    const cycleRound = Math.floor((num - 21) / 3) + 1;
    const stageFactor = 1 + (q.maxStageIndex || 0) * 0.45 + cycleRound * 0.18;
    const stageTag = (STAGES[q.maxStageIndex] || STAGES[0]).id;

    if (cycleType === 0) {
      return {
        num,
        title: `[순환·${stageTag}] 괴이 40마리 토벌`,
        current: Math.min(40, q.cycleKills),
        target: 40,
        rewards: {
          gold: Math.round(4800 * stageFactor),
          soul: Math.round(18 * stageFactor),
          stones: Math.max(4, Math.round(6 * stageFactor))
        },
        navModal: null
      };
    }
    if (cycleType === 1) {
      return {
        num,
        title: `[순환·${stageTag}] 관문 보스 1회 평정`,
        current: Math.min(1, q.cycleBossKills),
        target: 1,
        rewards: {
          gold: Math.round(6200 * stageFactor),
          soul: Math.round(25 * stageFactor),
          stones: Math.max(6, Math.round(9 * stageFactor))
        },
        navModal: null
      };
    }
    return {
      num,
      title: `[순환] 스탯/슬롯 강화 3회`,
      current: Math.min(3, q.cycleEnhances),
      target: 3,
      rewards: {
        gold: Math.round(5400 * stageFactor),
        soul: Math.round(20 * stageFactor),
        stones: Math.max(5, Math.round(8 * stageFactor))
      },
      navModal: "modal-upgrade"
    };
  }

  // ===== 좌측 상단 『📜 야행청 어명』 원터치 퀘스트 카드 UI =====

  mountQuestCard() {
    const root = document.getElementById("app-root") || document.body;
    let card = document.getElementById("royal-quest-card");
    if (!card) {
      card = document.createElement("button");
      card.type = "button";
      card.id = "royal-quest-card";
      card.className = "royal-quest-card";
      card.innerHTML = `
        <div class="rq-top-row">
          <span id="rq-order-badge" class="rq-order-badge">📜 어명 #1</span>
          <span id="rq-reward-chips" class="rq-reward-chips"></span>
        </div>
        <div id="rq-title" class="rq-title">괴이 15마리 토벌</div>
        <div class="rq-progress-track">
          <div id="rq-progress-fill" class="rq-progress-fill" style="width: 0%"></div>
          <span id="rq-progress-text" class="rq-progress-text">0 / 15</span>
        </div>
        <div id="rq-claim-banner" class="rq-claim-banner hidden">✨ 어명 달성! 포상 수령</div>
      `;
      root.appendChild(card);
    }

    this.cardEl = card;
    this.qDom = {
      badge: document.getElementById("rq-order-badge"),
      rewards: document.getElementById("rq-reward-chips"),
      title: document.getElementById("rq-title"),
      fill: document.getElementById("rq-progress-fill"),
      progressText: document.getElementById("rq-progress-text"),
      claimBanner: document.getElementById("rq-claim-banner")
    };

    card.addEventListener("click", () => {
      this.handleQuestCardClick();
    });
  }

  formatRewardSummary(rewards) {
    const parts = [];
    if (rewards.gold > 0) parts.push(`🪙${rewards.gold.toLocaleString()}`);
    if (rewards.soul > 0) parts.push(`🔥${rewards.soul}`);
    if (rewards.stones > 0) parts.push(`💎${rewards.stones}`);
    return parts.join(" ");
  }

  handleQuestCardClick() {
    const info = this.evaluateCurrentOrder();
    const isComplete = info.current >= info.target;

    if (!isComplete) {
      if (info.navModal && this.game.ui) {
        this.game.ui.openModal(info.navModal);
      } else if (this.game.ui) {
        this.game.ui.showToast(`📜 진행 중인 어명: ${info.title} (${info.current} / ${info.target})`);
      }
      return;
    }

    // 포상 즉시 지급
    const st = this.game.state;
    const rw = info.rewards;
    if (rw.gold > 0) st.gold += rw.gold;
    if (rw.soul > 0) st.soul += rw.soul;
    if (rw.stones > 0) st.equipment.enhanceStones += rw.stones;

    // 다음 어명으로 전환 (순환 어명 진입 시 순환 카운터 초기화)
    st.quest.orderNum += 1;
    st.quest.cycleKills = 0;
    st.quest.cycleBossKills = 0;
    st.quest.cycleEnhances = 0;

    this.game.saveGame();

    // 효과음 + 플로팅 연출 + 카드 슬라이드 전환
    if (this.game.audioSystem) {
      this.game.audioSystem.playRareDrop();
    }
    const hero = this.game.hero;
    const rewardLabel = this.formatRewardSummary(rw);
    this.game.combat.spawnShockwave(hero.x, hero.y, 145, "#FFD166", 0.38);
    this.game.combat.spawnHitSparks(hero.x, hero.y - 18, "#FFD166", 14);
    this.game.combat.spawnFloatingText(
      hero.x,
      hero.y - 70,
      `어명 #${info.num} 포상! ${rewardLabel}`,
      "#FFD166",
      15,
      true
    );

    if (this.cardEl) {
      this.cardEl.classList.remove("rq-slide-next");
      void this.cardEl.offsetWidth;
      this.cardEl.classList.add("rq-slide-next");
    }

    this.lastRenderedSignature = "";
    this.update(0);
    if (this.game.ui && this.game.ui.activeModalId) {
      this.game.ui.refreshOpenModal();
    }
  }

  update(_dt) {
    if (!this.cardEl) return;
    const info = this.evaluateCurrentOrder();
    const isReady = info.current >= info.target;
    const sig = `${info.num}|${info.current}|${info.target}|${isReady}`;

    if (sig === this.lastRenderedSignature) return;
    this.lastRenderedSignature = sig;

    const pct = Math.max(0, Math.min(100, (info.current / Math.max(1, info.target)) * 100));
    this.qDom.badge.textContent = `📜 어명 #${info.num}`;
    this.qDom.rewards.textContent = this.formatRewardSummary(info.rewards);
    this.qDom.title.textContent = info.title;
    this.qDom.fill.style.width = `${pct.toFixed(1)}%`;
    this.qDom.progressText.textContent = `${info.current.toLocaleString()} / ${info.target.toLocaleString()}`;

    this.cardEl.classList.toggle("quest-ready", isReady);
    this.qDom.claimBanner.classList.toggle("hidden", !isReady);
  }

  // ===== 주요 모달 상단 세계관 NPC 상황별 조언 헤더 =====

  mountModalNpcHeaders() {
    for (const [modalId, cfg] of Object.entries(NPC_MODAL_CONFIGS)) {
      const modal = document.getElementById(modalId);
      if (!modal) continue;

      const header = modal.querySelector(".modal-header");
      if (!header) continue;

      let banner = modal.querySelector(".npc-advice-banner");
      if (!banner) {
        banner = document.createElement("div");
        banner.className = `npc-advice-banner theme-${cfg.crestTheme}`;
        banner.innerHTML = `
          <div class="npc-crest-badge">${cfg.crestChar}</div>
          <div class="npc-dialogue-col">
            <div class="npc-name-row">
              <strong>${cfg.name}</strong>
              <span>${cfg.role}</span>
            </div>
            <p class="npc-quote-text"></p>
          </div>
        `;
        header.insertAdjacentElement("afterend", banner);
      }

      this.npcEls[modalId] = banner.querySelector(".npc-quote-text");
    }
  }

  refreshModalNpc(modalId) {
    const quoteEl = this.npcEls[modalId];
    if (!quoteEl) return;

    const g = this.game;
    const st = g.state;
    const stage = STAGES[st.stageIndex] || STAGES[0];
    const heroAcc = g.hero?.stats?.accuracy || 100;
    const isLowAccuracy = !g.inDungeon && heroAcc < stage.recAccuracy;

    if (modalId === "modal-inn") {
      quoteEl.textContent = isLowAccuracy
        ? "“고갯길 귀화들이 날렵하니 '고원 메밀묵' 한 접시로 눈썰미(명중)를 돋우고 가시지요!”"
        : "“진안 홍삼 진액 넉넉히 챙기셨습니까, 나리?”";
    } else if (modalId === "modal-codex") {
      const hasReadyCodex = CODEX_ITEMS.some(
        (item) => !st.codexRegistered[item.id] && (st.codexInventory[item.id] || 0) >= item.reqCount
      );
      quoteEl.textContent = hasReadyCodex
        ? "“새로 수거한 진안 전리품이 있습니다! 장부에 올리면 어사님의 기운이 영구히 오릅니다.”"
        : "“상위 관문에서 공격이 빗나간다면 [명중] 탭 전리품부터 모아보십시오.”";
    } else if (modalId === "modal-equip") {
      quoteEl.textContent = isLowAccuracy
        ? "“명중이 아쉬울 땐 [관모]와 [장신구] 슬롯을 집중 단련하십시오! 새 장비로 갈아입어도 단수가 그대로 계승됩니다!”"
        : "“슬롯 자체를 단련해 두면 새 사인검이나 도포로 갈아입어도 강화 단수가 그대로 계승됩니다!”";
    } else if (modalId === "modal-guardian") {
      quoteEl.textContent =
        "“마패 품계가 오를수록 검기가 넓어지고, 효비와 힙망의 출두 합동기도 한층 매서워집니다.”";
    }
  }
}
