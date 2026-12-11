import { STAGES, WORLD_CONFIG, INN_SHOP } from "../config/gameData.js";
import { Monster } from "../entities/Monster.js";
import { sha256Hex } from "./CloudRankingSystem.js";

/**
 * [상용화 패치 4단계]
 * 1. 엔드게임 도전 던전 『🗼 마이산 천지 봉인탑』 (1층~50층+, 5층 단위 특별 층주 & 영구 봉인 각인)
 * 2. 순환형 7일 야행 보급부 (1회차 신임 어사 특별 보급 -> 2회차+ 주간 순환)
 * 3. 야행청 전령 서신함 & 암행 밀서 쿠폰 시스템 (공식 4종 + SHA-256 비밀 쿠폰 해시 매칭)
 */

export const TOWER_BASE_MAX_FLOOR = 50;
export const TOWER_TIME_LIMIT = 60;
export const TOWER_GUARDIAN_GOAL = 8;

export function ensureTowerAndEventSaveState(saveState) {
  if (!saveState.tower || typeof saveState.tower !== "object") {
    saveState.tower = {};
  }
  const tw = saveState.tower;
  tw.maxClearedFloor = Math.max(0, Math.floor(Number(tw.maxClearedFloor) || 0));
  tw.lastSweepDate = typeof tw.lastSweepDate === "string" ? tw.lastSweepDate : "";
  if (typeof tw.autoClimb !== "boolean") tw.autoClimb = true;

  if (!saveState.events || typeof saveState.events !== "object") {
    saveState.events = {};
  }
  const ev = saveState.events;
  ev.attendanceCycle = Math.max(1, Math.floor(Number(ev.attendanceCycle) || 1));
  ev.attendanceDay = Math.max(0, Math.min(7, Math.floor(Number(ev.attendanceDay) || 0)));
  ev.lastAttendanceDate = typeof ev.lastAttendanceDate === "string" ? ev.lastAttendanceDate : "";
  if (!ev.claimedMails || typeof ev.claimedMails !== "object") ev.claimedMails = {};
  if (!ev.redeemedCoupons || typeof ev.redeemedCoupons !== "object") ev.redeemedCoupons = {};

  return saveState;
}

/**
 * 봉인탑 영구 봉인 각인 패시브:
 * - 5층 돌파마다: 공격력 +12, 명중 +3, 최대체력 +90
 * - 10층 돌파마다: 수괴 추가 피해(bossDmgMult) +4%
 */
export function getTowerPassiveBonuses(saveState) {
  ensureTowerAndEventSaveState(saveState);
  const maxFloor = saveState.tower.maxClearedFloor || 0;
  const tier5 = Math.floor(maxFloor / 5);
  const tier10 = Math.floor(maxFloor / 10);
  return {
    maxClearedFloor: maxFloor,
    tier5,
    tier10,
    atk: tier5 * 12,
    accuracy: tier5 * 3,
    maxHp: tier5 * 90,
    bossDmgMult: Number((tier10 * 0.04).toFixed(4))
  };
}

/**
 * 층별 지형 테마·몬스터·층주·권장 명중 스펙 생성 (1층 ~ 50층+ 무한 확장 대응)
 */
export function getTowerFloorDef(floor) {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  const themeIdx = (f - 1) % STAGES.length;
  const baseStage = STAGES[themeIdx] || STAGES[0];
  const isSpecialBoss = f % 5 === 0;

  // 권장 명중: 1층 105 -> 15층 ~172 -> 30층 ~244 -> 50층 ~340
  const recAccuracy = Math.round(105 + (f - 1) * 4.8);
  const evasion = Math.round(recAccuracy - 6 + (isSpecialBoss ? 6 : 0));

  // 계단식 HP/ATK 스케일링 (3단계 부옵션 & 도감 별 단련이 돌파 열쇠)
  const tierBand = Math.floor((f - 1) / 5);
  const hpScale = Math.pow(1.135, f - 1) * (1 + tierBand * 0.14);
  const atkScale = Math.pow(1.095, f - 1) * (1 + tierBand * 0.08);
  const specialMult = isSpecialBoss ? 1.35 : 1.0;

  const baseMonsters = (baseStage.monsters || []).slice(0, 2).map((m) => ({
    ...m,
    id: `tower_f${f}_${m.id}`,
    hp: Math.round(210 * hpScale),
    atk: Math.round(11 * atkScale),
    evasion,
    exp: Math.round(24 * (1 + f * 0.22)),
    gold: [Math.round(18 * (1 + f * 0.18)), Math.round(28 * (1 + f * 0.22))],
    soulChance: 0.22,
    drops: []
  }));

  const kingTemplate = STAGES[4].boss;
  const bossSource = isSpecialBoss ? kingTemplate : baseStage.boss;
  const bossName = isSpecialBoss
    ? (f % 10 === 0 ? `제${f}층 천지 금척 대도깨비 화신` : `제${f}층 수호 층주 · ${baseStage.boss.name}`)
    : `제${f}층 봉인 수괴 · ${baseStage.boss.name}`;

  const bossDef = {
    ...bossSource,
    id: `tower_boss_f${f}_${bossSource.id}`,
    name: bossName,
    hp: Math.round(2600 * hpScale * specialMult),
    atk: Math.round(20 * atkScale * (isSpecialBoss ? 1.2 : 1.0)),
    evasion: evasion + (isSpecialBoss ? 8 : 4),
    exp: Math.round(180 * (1 + f * 0.28)),
    gold: [Math.round(120 * f), Math.round(180 * f)],
    soulDrop: Math.round(3 + f * 0.6),
    bossTimeLimit: TOWER_TIME_LIMIT,
    drops: []
  };

  return {
    floor: f,
    id: `tower-${f}`,
    index: baseStage.index,
    name: `마이산 봉인탑 · 제 ${f} 층`,
    theme: baseStage.theme,
    bgColor: baseStage.bgColor,
    groundAccent: baseStage.groundAccent,
    recAccuracy,
    maxMonsters: 9,
    spawnInterval: 1.0,
    isSpecialBoss,
    monsters: baseMonsters,
    boss: bossDef
  };
}

/**
 * 최초 돌파 보상 계산
 */
export function getTowerFirstClearRewards(floor) {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  const isSpecial = f % 5 === 0;
  const gold = Math.round(800 * f * (1 + Math.floor((f - 1) / 5) * 0.18));
  const soul = 4 + Math.floor(f * 1.2);
  const stones = 3 + Math.floor(f * 0.8);
  const seals = isSpecial ? 1 : 0;
  const rewardBoxRarity = isSpecial ? (f >= 15 ? "legendary" : "epic") : null;
  return {
    floor: f,
    isSpecial,
    gold,
    soul,
    stones,
    seals,
    rewardBoxRarity
  };
}

/**
 * 일일 봉인 순찰 소탕 보상 계산
 */
export function getTowerDailySweepRewards(maxFloor) {
  const f = Math.max(1, Math.floor(Number(maxFloor) || 0));
  return {
    gold: Math.round(900 * f * (1 + f * 0.04)),
    soul: Math.round(6 + f * 1.6),
    stones: Math.round(5 + f * 1.3),
    potions: Math.min(60, 12 + Math.floor(f * 0.8))
  };
}

// ===== 7일 야행 보급부 테이블 =====

export const ATTENDANCE_CYCLE1_REWARDS = [
  { day: 1, title: "초임 군자금", icon: "🪙", desc: "엽전 3,000 + 홍삼 진액 35병", rewards: { gold: 3000, potions: 35 } },
  { day: 2, title: "단련의 불씨", icon: "💎", desc: "강화석 25 + 혼불 30", rewards: { stones: 25, soul: 30 } },
  { day: 3, title: "영웅 어사 무구함", icon: "📦", desc: "영웅 확정 무구함 1개", rewards: { box: { rarityKey: "epic", autoProtect: false } } },
  { day: 4, title: "비전 금고 열쇠", icon: "🗝️", desc: "혼불 55 + 금고 열쇠 +2", rewards: { soul: 55, tickets: 2 } },
  { day: 5, title: "대장장이 보급", icon: "⚒️", desc: "강화석 50 + 엽전 15,000", rewards: { stones: 50, gold: 15000 } },
  { day: 6, title: "금척 마패 인장", icon: "🎖️", desc: "금척 마패 인장 +1 + 혼불 85", rewards: { seals: 1, soul: 85 } },
  { day: 7, title: "전설 천명 무구함", icon: "🌟", desc: "전설 확정 무구함 + 혼불 130", rewards: { box: { rarityKey: "legendary", autoProtect: true }, soul: 130 } }
];

export const ATTENDANCE_WEEKLY_REWARDS = [
  { day: 1, title: "순찰 엽전 꾸러미", icon: "🪙", desc: "엽전 8,000 + 홍삼 진액 40병", rewards: { gold: 8000, potions: 40 } },
  { day: 2, title: "연마 강화석 보급", icon: "💎", desc: "강화석 35 + 혼불 35", rewards: { stones: 35, soul: 35 } },
  { day: 3, title: "야행 혼불 항아리", icon: "🔥", desc: "도깨비 혼불 65개", rewards: { soul: 65 } },
  { day: 4, title: "비전 금고 열쇠", icon: "🗝️", desc: "금고 열쇠 +2 + 엽전 12,000", rewards: { tickets: 2, gold: 12000 } },
  { day: 5, title: "대장장이 특급 보급", icon: "⚒️", desc: "강화석 60 + 혼불 50", rewards: { stones: 60, soul: 50 } },
  { day: 6, title: "금척 마패 인장", icon: "🎖️", desc: "금척 마패 인장 +1 + 혼불 90", rewards: { seals: 1, soul: 90 } },
  { day: 7, title: "주간 명품 무구함", icon: "🌟", desc: "영웅~전설 명품 무구함 + 혼불 100", rewards: { box: { rarityKey: "weekly_epic_or_legendary", autoProtect: true }, soul: 100 } }
];

// ===== 야행청 전령 서신함 기본 2종 =====

export const DISPATCH_MAILS = [
  {
    id: "mail_welcome_v1",
    sender: "야행청 도승지",
    title: "📜 [야행청 밀명] 진안고원 초임 어사 특별 군자금",
    body: "진안고원의 밤안개 결계를 평정할 초임 어사께 야행청이 초기 보급품을 하사합니다.",
    rewardText: "🪙 2,500 · 🧪 물약 25 · 🔥 혼불 15",
    rewards: { gold: 2500, potions: 25, soul: 15 }
  },
  {
    id: "mail_tower_open_v1",
    sender: "마이산 탑사 수호승",
    title: "🗼 [결계 개방] 마이산 천지 봉인탑 출두 지원품",
    body: "마이산 탑사 지하의 천지 봉인탑이 개방되었습니다. 장비를 재연마하고 층주 수괴에 도전하십시오!",
    rewardText: "💎 강화석 30 · 🔥 혼불 30 · 🗝️ 금고 열쇠 1",
    rewards: { stones: 30, soul: 30, tickets: 1 }
  }
];

// ===== 암행 밀서 공식 쿠폰 4종 + SHA-256 비밀 쿠폰 해시 테이블 =====

export const OFFICIAL_COUPONS = {
  EOSA2026: {
    label: "야행청 출두 기념 보급",
    rewards: { gold: 10000, soul: 40, stones: 25 }
  },
  JINANHERO: {
    label: "진안고원 수호 어사 보급",
    rewards: { potions: 80, soul: 50, tickets: 2 }
  },
  MAISAN50: {
    label: "마이산 봉인탑 정복 지원",
    rewards: { box: { rarityKey: "epic", autoProtect: false }, stones: 40 }
  },
  COFFEEBREW: {
    label: "특제 각성 다과 보급",
    rewards: { gold: 15000, soul: 60, allFoodBuffSec: 600 }
  }
};

// 추후 소스 노출 없이 비밀 이벤트 쿠폰 추가용 SHA-256("EOSA_CPN:" + CODE) 매칭 테이블
export const SECRET_COUPON_HASHES = {
  // 예: "<64-char sha256Hex('EOSA_CPN:SECRET_CODE')>": { label: "비밀 보급", rewards: { gold: 20000, soul: 100 } }
};

export class TowerAndEventSystem {
  constructor(game) {
    this.game = game;
    ensureTowerAndEventSaveState(this.game.state);

    // 봉인탑 실시간 세션 상태
    this.currentFloor = 1;
    this.floorDef = null;
    this.timer = TOWER_TIME_LIMIT;
    this.kills = 0;
    this.bossSpawned = false;
    this.pendingNextFloorTimer = 0;
    this.pendingNextFloor = 0;
  }

  // ===== 공통 보상 지급 헬퍼 =====

  grantRewardBundle(rewards = {}, sourceLabel = "보급") {
    const st = this.game.state;
    const eq = st.equipment;
    const gainedParts = [];

    if (rewards.gold > 0) {
      st.gold += rewards.gold;
      gainedParts.push(`🪙+${rewards.gold.toLocaleString()}`);
    }
    if (rewards.soul > 0) {
      st.soul += rewards.soul;
      gainedParts.push(`🔥+${rewards.soul.toLocaleString()}`);
    }
    if (rewards.stones > 0) {
      eq.enhanceStones += rewards.stones;
      gainedParts.push(`💎+${rewards.stones.toLocaleString()}`);
    }
    if (rewards.potions > 0) {
      st.potions += rewards.potions;
      gainedParts.push(`🧪+${rewards.potions}`);
    }
    if (rewards.tickets > 0) {
      st.dungeonTickets = (st.dungeonTickets || 0) + rewards.tickets;
      gainedParts.push(`🗝️+${rewards.tickets}`);
    }
    if (rewards.seals > 0) {
      st.geumcheokSeals = (st.geumcheokSeals || 0) + rewards.seals;
      gainedParts.push(`🎖️+${rewards.seals}`);
    }
    if (rewards.allFoodBuffSec > 0) {
      for (const food of INN_SHOP.foods) {
        st.activeBuffs[food.id] = (st.activeBuffs[food.id] || 0) + rewards.allFoodBuffSec;
      }
      gainedParts.push(`🍶3대 특식 ${Math.round(rewards.allFoodBuffSec / 60)}분`);
    }
    if (rewards.box && this.game.equipmentSystem) {
      let rk = rewards.box.rarityKey || "epic";
      if (rk === "weekly_epic_or_legendary") {
        rk = Math.random() < 0.35 ? "legendary" : "epic";
      }
      const grantedItem = this.game.equipmentSystem.grantRewardBoxItem({
        rarityKey: rk,
        tierOverride: rewards.box.tierOverride || null,
        autoProtect: Boolean(rewards.box.autoProtect)
      });
      if (grantedItem) {
        gainedParts.push(`📦${grantedItem.name}`);
      }
    }

    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    if (this.game.audioSystem) {
      if (rewards.box || rewards.seals) this.game.audioSystem.playRareDrop();
      else this.game.audioSystem.playLoot();
    }
    if (gainedParts.length > 0 && this.game.ui) {
      this.game.ui.showToast(`🎁 [${sourceLabel}] ${gainedParts.join(" · ")}`);
    }
    return gainedParts;
  }

  // ===== 1. 마이산 천지 봉인탑 진행 로직 =====

  getNextChallengeFloor() {
    const maxCleared = this.game.state.tower?.maxClearedFloor || 0;
    return maxCleared + 1;
  }

  enterFloor(floor, useTransition = true) {
    if (this.game.openingSystem && this.game.openingSystem.isTransitioning) return false;
    const targetFloor = Math.max(1, Math.floor(Number(floor) || this.getNextChallengeFloor()));
    const fDef = getTowerFloorDef(targetFloor);

    const applySetup = () => {
      this.game.inDungeon = false;
      this.game.inTower = true;
      this.currentFloor = targetFloor;
      this.floorDef = fDef;
      this.timer = TOWER_TIME_LIMIT;
      this.kills = 0;
      this.bossSpawned = false;
      this.pendingNextFloorTimer = 0;
      this.pendingNextFloor = 0;

      this.game.activeBoss = null;
      if (this.game.battleCinema) this.game.battleCinema.hideBossHudImmediate();

      this.game.monsters.length = 0;
      this.game.combat.lootDrops.length = 0;
      this.game.combat.clearStageHazards();
      if (this.game.equipmentSystem) this.game.equipmentSystem.clearFieldDrops();
      this.game.hero.projectiles.length = 0;

      this.game.hero.x = WORLD_CONFIG.width * 0.5;
      this.game.hero.y = WORLD_CONFIG.height * 0.5;
      this.game.hero.hp = this.game.hero.maxHp;
      this.game.camera.x = this.game.hero.x;
      this.game.camera.y = this.game.hero.y;
      if (this.game.guardianSystem) this.game.guardianSystem.snapNearHero();

      this.game.buildStageEnvironment();
      this.game.populateInitialMonsters();

      if (this.game.openingSystem) {
        this.game.openingSystem.showStageGateBanner(fDef, false, true);
      }
      if (this.game.ui) {
        this.game.ui.showToast(`🗼 [마이산 봉인탑 제 ${targetFloor} 층] 출두! (권장 명중 ${fDef.recAccuracy})`);
      }
    };

    if (useTransition && this.game.openingSystem) {
      this.game.openingSystem.playInkMistTransition(applySetup, null);
    } else {
      applySetup();
    }
    return true;
  }

  spawnFloorBoss() {
    if (!this.floorDef || this.bossSpawned) return;
    this.bossSpawned = true;

    const angle = Math.random() * Math.PI * 2;
    const bx = Math.max(140, Math.min(WORLD_CONFIG.width - 140, this.game.hero.x + Math.cos(angle) * 210));
    const by = Math.max(140, Math.min(WORLD_CONFIG.height - 140, this.game.hero.y + Math.sin(angle) * 190));

    const boss = new Monster(this.floorDef.boss, bx, by, true, this.game.monsterSpriteBank);
    this.game.activeBoss = boss;
    this.game.monsters.push(boss);

    this.game.combat.spawnShockwave(bx, by, 195, "#FFD166", 0.45);
    this.game.combat.addCameraShake(10.0, 0.32, { dirX: 0, dirY: 1 });
    if (this.game.battleCinema) {
      this.game.battleCinema.triggerBossEntrance(boss, {
        isTower: true,
        floor: this.currentFloor
      });
    } else if (this.game.audioSystem) {
      this.game.audioSystem.playBossEntrance();
    }
    if (this.game.ui) {
      this.game.ui.showToast(`👹 층주 수괴 [${boss.name}] 강림!`);
    }
  }

  onMonsterKilled(monster) {
    if (!this.game.inTower || !this.floorDef) return;

    if (monster.isBoss && monster === this.game.activeBoss) {
      this.game.activeBoss = null;
      if (this.game.battleCinema) this.game.battleCinema.hideBossHudImmediate();

      const clearedFloor = this.currentFloor;
      const tw = this.game.state.tower;
      const isFirstClear = clearedFloor > (tw.maxClearedFloor || 0);

      if (isFirstClear) {
        tw.maxClearedFloor = clearedFloor;
        const fc = getTowerFirstClearRewards(clearedFloor);
        this.grantRewardBundle(
          {
            gold: fc.gold,
            soul: fc.soul,
            stones: fc.stones,
            seals: fc.seals,
            box: fc.rewardBoxRarity
              ? { rarityKey: fc.rewardBoxRarity, autoProtect: fc.rewardBoxRarity === "legendary" }
              : null
          },
          `봉인탑 제${clearedFloor}층 최초 돌파`
        );
        if (this.game.cloudRankingSystem) {
          this.game.cloudRankingSystem.notifyMilestoneReached();
        }
      } else {
        this.game.ui.showToast(`🗼 봉인탑 제 ${clearedFloor} 층 재토벌 완료!`);
      }

      // 바닥 잔여 전리품 즉시 회수
      this.game.combat.collectAllRemainingLoot();

      if (tw.autoClimb) {
        // 1.2초 정비(HP 35% 회복) 후 자동 다음 층 진입
        this.game.hero.hp = Math.min(this.game.hero.maxHp, this.game.hero.hp + this.game.hero.maxHp * 0.35);
        this.pendingNextFloor = clearedFloor + 1;
        this.pendingNextFloorTimer = 1.2;
        this.game.ui.showToast(`⚡ 1.2초 후 봉인탑 제 ${this.pendingNextFloor} 층으로 연속 등반합니다!`);
      } else {
        this.exitTower(false, "cleared");
      }
      return;
    }

    if (!this.bossSpawned) {
      this.kills = Math.min(TOWER_GUARDIAN_GOAL, this.kills + 1);
      if (this.kills >= TOWER_GUARDIAN_GOAL) {
        this.spawnFloorBoss();
      }
    }
  }

  onHeroDefeated() {
    if (!this.game.inTower) return;
    this.game.hero.hp = this.game.hero.maxHp;
    this.game.hero.invincibleTimer = 2.5;
    this.exitTower(false, "defeat");
  }

  update(dt) {
    if (!this.game.inTower) return;

    if (this.pendingNextFloorTimer > 0) {
      this.pendingNextFloorTimer -= dt;
      if (this.pendingNextFloorTimer <= 0) {
        const nextF = this.pendingNextFloor;
        this.pendingNextFloor = 0;
        this.enterFloor(nextF, false);
      }
      return;
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      this.exitTower(false, "timeout");
    }
  }

  exitTower(silent = false, reason = "manual") {
    if (!this.game.inTower) return;
    this.game.combat.collectAllRemainingLoot();
    this.game.inTower = false;
    this.pendingNextFloorTimer = 0;
    this.pendingNextFloor = 0;
    this.floorDef = null;
    this.game.activeBoss = null;
    if (this.game.battleCinema) this.game.battleCinema.hideBossHudImmediate();

    // 스테이지 강등 패널티 없이 원래 사냥터로 안전 복귀
    this.game.changeStage(this.game.state.stageIndex, false);
    this.game.saveGame();

    if (!silent && this.game.ui) {
      if (reason === "timeout") {
        this.game.ui.showToast("⏳ 봉인탑 제한시간이 종료되어 사냥터로 귀환했습니다.");
      } else if (reason === "defeat") {
        this.game.ui.showToast("🛡️ 봉인탑에서 체력이 소진되어 안전하게 사냥터로 귀환했습니다. (패널티 없음)");
      } else if (reason === "cleared") {
        this.game.ui.showToast("🗼 봉인탑 토벌을 마치고 사냥터로 복귀했습니다.");
      } else {
        this.game.ui.showToast("🗼 마이산 봉인탑에서 사냥터로 귀환했습니다.");
      }
    }
  }

  canDailySweep() {
    const tw = this.game.state.tower;
    const today = this.game.getTodayDateStr();
    return (tw.maxClearedFloor || 0) >= 1 && tw.lastSweepDate !== today;
  }

  sweepDailyTower() {
    if (!this.canDailySweep()) return false;
    const tw = this.game.state.tower;
    const today = this.game.getTodayDateStr();
    const rew = getTowerDailySweepRewards(tw.maxClearedFloor);
    tw.lastSweepDate = today;
    this.grantRewardBundle(rew, `봉인탑 ${tw.maxClearedFloor}층 일일 소탕`);
    return true;
  }

  // ===== 2. 7일 야행 보급부 (순환 출석) =====

  getAttendanceTable() {
    const cycle = this.game.state.events?.attendanceCycle || 1;
    return cycle === 1 ? ATTENDANCE_CYCLE1_REWARDS : ATTENDANCE_WEEKLY_REWARDS;
  }

  canClaimAttendance() {
    const ev = this.game.state.events;
    const today = this.game.getTodayDateStr();
    return ev.lastAttendanceDate !== today;
  }

  getAttendanceStatus() {
    const ev = this.game.state.events;
    const today = this.game.getTodayDateStr();
    let displayCycle = ev.attendanceCycle || 1;
    let claimedCount = ev.attendanceDay || 0;
    const canClaim = ev.lastAttendanceDate !== today;

    // 7일차 수령 후 다음 날 접속 시 다음 회차 1일차로 미리보기 전환
    if (canClaim && claimedCount >= 7) {
      displayCycle += 1;
      claimedCount = 0;
    }

    return {
      cycle: displayCycle,
      claimedCount,
      nextDay: Math.min(7, claimedCount + 1),
      canClaim,
      table: displayCycle === 1 ? ATTENDANCE_CYCLE1_REWARDS : ATTENDANCE_WEEKLY_REWARDS
    };
  }

  claimAttendance() {
    if (!this.canClaimAttendance()) return false;
    const ev = this.game.state.events;
    const today = this.game.getTodayDateStr();

    if ((ev.attendanceDay || 0) >= 7) {
      ev.attendanceCycle = (ev.attendanceCycle || 1) + 1;
      ev.attendanceDay = 0;
    }

    const nextDay = (ev.attendanceDay || 0) + 1;
    const table = this.getAttendanceTable();
    const entry = table[nextDay - 1];
    if (!entry) return false;

    ev.attendanceDay = nextDay;
    ev.lastAttendanceDate = today;

    this.grantRewardBundle(entry.rewards, `${ev.attendanceCycle}회차 ${nextDay}일차 출석`);
    return true;
  }

  // ===== 3. 야행청 전령 서신함 =====

  getMailsWithStatus() {
    const claimed = this.game.state.events?.claimedMails || {};
    return DISPATCH_MAILS.map((m) => ({
      ...m,
      claimed: Boolean(claimed[m.id])
    }));
  }

  claimMail(mailId) {
    const mail = DISPATCH_MAILS.find((m) => m.id === mailId);
    if (!mail) return false;
    const claimed = this.game.state.events.claimedMails;
    if (claimed[mailId]) return false;

    claimed[mailId] = Date.now();
    this.grantRewardBundle(mail.rewards, "전령 서신 수령");
    return true;
  }

  claimAllMails() {
    const claimed = this.game.state.events.claimedMails;
    let count = 0;
    for (const mail of DISPATCH_MAILS) {
      if (!claimed[mail.id]) {
        claimed[mail.id] = Date.now();
        this.grantRewardBundle(mail.rewards, mail.sender);
        count++;
      }
    }
    if (count === 0 && this.game.ui) {
      this.game.ui.showToast("수령할 미확인 전령 서신이 없습니다.");
    }
    return count;
  }

  // ===== 4. 암행 밀서 쿠폰 입력기 =====

  redeemCoupon(rawCode) {
    const code = String(rawCode || "").trim().toUpperCase();
    if (!code) {
      this.game.ui?.showToast("⚠️ 암행 밀서 쿠폰 코드를 입력해 주세요.");
      return { ok: false, message: "코드를 입력해 주세요." };
    }

    const redeemed = this.game.state.events.redeemedCoupons;
    if (redeemed[code]) {
      this.game.ui?.showToast("⚠️ 이미 사용한 암행 밀서 코드입니다.");
      return { ok: false, message: "이미 사용한 쿠폰입니다." };
    }

    let spec = OFFICIAL_COUPONS[code] || null;
    if (!spec) {
      const hashed = sha256Hex(`EOSA_CPN:${code}`);
      if (SECRET_COUPON_HASHES[hashed]) {
        spec = SECRET_COUPON_HASHES[hashed];
      }
    }

    if (!spec) {
      this.game.ui?.showToast("❌ 일치하는 암행 밀서 코드가 없습니다.");
      return { ok: false, message: "유효하지 않은 코드입니다." };
    }

    redeemed[code] = Date.now();
    this.grantRewardBundle(spec.rewards, `밀서 [${code}] ${spec.label}`);
    return { ok: true, message: `[${code}] 보급 수령 완료!` };
  }

  // ===== 알림 배지 상태 =====

  hasClaimableNotification() {
    if (this.canClaimAttendance()) return true;
    const claimed = this.game.state.events?.claimedMails || {};
    return DISPATCH_MAILS.some((m) => !claimed[m.id]);
  }
}
