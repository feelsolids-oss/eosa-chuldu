/**
 * 마패 5단계 승급(오라·검기 진화) 및 동행 수호령(청염 흑마 힙망 · 범바위 호랑이 효비) 통합 시스템
 */

const BAGUA_MARKS = ["☰", "☱", "☲", "☳", "☴", "☵", "☶", "☷"];

export const MAPAE_PROMOTION_SPECS = [
  {
    tier: 1,
    name: "목마패",
    badgeText: "목마패",
    reqLevel: 1,
    goldCost: 0,
    soulCost: 0,
    sealCost: 0,
    reqBossId: null,
    reqBossName: null,
    reqCodexCount: 0,
    bonuses: {
      atkFlat: 0,
      accFlat: 0,
      aspdAddPct: 0,
      critRateAdd: 0,
      critDmgAdd: 0,
      comboRangeMult: 1.0,
      piercingWave3rd: false
    },
    slashColor: "#38E4AE",
    slash3rdColor: "#FFD166",
    auraDesc: "기본 어사 기운",
    bonusSummary: "기본 상태"
  },
  {
    tier: 2,
    name: "구리 1마패",
    badgeText: "1마패",
    reqLevel: 8,
    goldCost: 1500,
    soulCost: 25,
    sealCost: 0,
    reqBossId: null,
    reqBossName: null,
    reqCodexCount: 0,
    bonuses: {
      atkFlat: 20,
      accFlat: 0,
      aspdAddPct: 0.10,
      critRateAdd: 0,
      critDmgAdd: 0,
      comboRangeMult: 1.0,
      piercingWave3rd: false
    },
    slashColor: "#4CC9F0",
    slash3rdColor: "#38E4AE",
    auraDesc: "발밑 청색 원형 기운",
    bonusSummary: "공격력 +20 · 공속 +10% · 발밑 청색 원형 기운"
  },
  {
    tier: 3,
    name: "은 3마패",
    badgeText: "3마패",
    reqLevel: 16,
    goldCost: 4500,
    soulCost: 70,
    sealCost: 0,
    reqBossId: "dokkaebi_fox",
    reqBossName: "1-2 백년 둔갑 호방 여우",
    reqCodexCount: 0,
    bonuses: {
      atkFlat: 45,
      accFlat: 15,
      aspdAddPct: 0.18,
      critRateAdd: 0,
      critDmgAdd: 0,
      comboRangeMult: 1.0,
      piercingWave3rd: false
    },
    slashColor: "#90E0EF",
    slash3rdColor: "#E2E8F0",
    auraDesc: "회전하는 은빛 팔괘진 오라",
    bonusSummary: "공격력 +45 · 명중 +15 · 공속 +18% · 은빛 팔괘진 오라"
  },
  {
    tier: 4,
    name: "순금 5마패",
    badgeText: "5마패",
    reqLevel: 26,
    goldCost: 12000,
    soulCost: 0,
    sealCost: 1,
    reqBossId: null,
    reqBossName: null,
    reqCodexCount: 0,
    bonuses: {
      atkFlat: 95,
      accFlat: 25,
      aspdAddPct: 0.18,
      critRateAdd: 0.08,
      critDmgAdd: 0,
      comboRangeMult: 1.15,
      piercingWave3rd: false
    },
    slashColor: "#FFD166",
    slash3rdColor: "#FF9F1C",
    auraDesc: "황금 마패 문양 오라 + 평타 범위 15% 확대",
    bonusSummary: "공격력 +95 · 명중 +25 · 치명타율 +8% · 평타 범위 +15%"
  },
  {
    tier: 5,
    name: "신화 옥마패",
    badgeText: "옥마패",
    reqLevel: 38,
    goldCost: 30000,
    soulCost: 0,
    sealCost: 3,
    reqBossId: null,
    reqBossName: null,
    reqCodexCount: 8,
    bonuses: {
      atkFlat: 180,
      accFlat: 40,
      aspdAddPct: 0.30,
      critRateAdd: 0.08,
      critDmgAdd: 0.35,
      comboRangeMult: 1.15,
      piercingWave3rd: true
    },
    slashColor: "#38E4AE",
    slash3rdColor: "#FFD166",
    auraDesc: "청염·황금 이중 결계 오라 + 평타 3타 관통 검기 발사",
    bonusSummary: "공격력 +180 · 명중 +40 · 공속 +30% · 치명피해 +35% · 3타 관통 검기"
  }
];

export const GUARDIAN_SPECS = {
  guardian_hipmang: {
    id: "guardian_hipmang",
    name: "청염 흑마 힙망",
    title: "어사 마패의 기본 영물",
    spriteKey: "guardian_hipmang",
    unlockType: "default",
    unlockSoulCost: 0,
    unlockDesc: "기본 동행 수호령",
    passive: {
      moveSpdMult: 0.15,
      atkSpdMult: 0.10,
      atkMult: 0,
      accFlat: 0,
      critRateAdd: 0
    },
    passiveText: "이동속도 +15% · 공격속도 +10%",
    assistCooldown: 3.0,
    assistDmgMult: 1.40,
    assistText: "청염 불꽃 돌진 (3초마다 최근접 적에게 공격력의 140% 돌진 피해)",
    feverText: "어사출두 합동기: 푸른 불꽃 잔상을 남기며 화면 내 적 연속 관통 질주",
    themeColor: "#38E4AE"
  },
  guardian_hyobi: {
    id: "guardian_hyobi",
    name: "범바위 호랑이 효비",
    title: "진안 운일암 범바위 수호신령",
    spriteKey: "guardian_hyobi",
    unlockType: "boss_or_soul",
    reqBossId: "monster_imugi",
    unlockSoulCost: 150,
    unlockDesc: "1-3 보스 [용담 흑린 이무기] 첫 처치 시 자동 해금 또는 혼불 150개 소환",
    passive: {
      moveSpdMult: 0,
      atkSpdMult: 0,
      atkMult: 0.22,
      accFlat: 14,
      critRateAdd: 0.07
    },
    passiveText: "공격력 +22% · 명중 +14 · 치명타율 +7%",
    assistCooldown: 3.5,
    assistDmgMult: 2.10,
    assistText: "황금 번개 발톱 (3.5초마다 전방 적 무리에 공격력의 210% 범위 할퀴기)",
    feverText: "범바위 뇌전 포효: 황금 호랑이 충격파로 주변 적 전체 320% 광역 피해 + 1.5초 감전 기절",
    themeColor: "#FFD166"
  }
};

export const GUARDIAN_MAX_LEVEL = 30;
export const GUARDIAN_MAX_AWAKENING = 5;
export const TAOIST_SKILL_MAX_LEVEL = 15;

export const TAOIST_SKILL_META = [
  { id: "crescent", name: "청염 반월참", emoji: "🌙", desc: "전방 초승달 검기 위력 +14%/Lv · 기초 공격력 +12/Lv" },
  { id: "talisman", name: "오방 부적진", emoji: "📜", desc: "추적 부적 위력 +14%/Lv · 기초 공격력 +12/Lv" },
  { id: "thunder", name: "천벌 사인뢰", emoji: "⚡", desc: "황금 낙뢰 위력 +14%/Lv · 기초 공격력 +12/Lv" }
];

export function getGuardianLevelUpCost(currentLv) {
  return Math.floor(10 + (currentLv - 1) * 6);
}

export function getGuardianAwakeningCost(currentAwk) {
  const step = Math.max(0, Number(currentAwk) || 0) + 1;
  return {
    soul: 35 * step,
    stones: 12 * step,
    gold: 4000 * step
  };
}

export function getTaoistSkillUpgradeCost(currentLv) {
  const lv = Math.max(1, Number(currentLv) || 1);
  return {
    gold: Math.floor(900 * Math.pow(1.42, lv - 1)),
    soul: Math.floor(8 + (lv - 1) * 6),
    stones: lv >= 5 ? (lv - 3) * 3 : 0
  };
}

/**
 * 보유 수호령 + 마패 품계 + 도술 승급 + 장착 4부위 슬롯 강화의 균형 육성에 따른 [암행 공명] 보너스 산출
 */
export function computeAmhaengResonance(saveState) {
  ensureGuardianSaveState(saveState);
  const g = saveState.guardians;
  const sk = saveState.skillLevels;
  const sl = saveState.equipment?.slotLevels || { weapon: 0, armor: 0, hat: 0, accessory: 0 };

  const mapaeScore = ((saveState.tier || 1) - 1) * 18;
  const guardianScore =
    ((g.levels.guardian_hipmang || 1) - 1) * 2 +
    ((g.unlocked.guardian_hyobi ? (g.levels.guardian_hyobi || 1) : 0)) * 2 +
    ((g.awakening.guardian_hipmang || 0) + (g.awakening.guardian_hyobi || 0)) * 14;
  const skillScore =
    ((sk.crescent || 1) - 1 + (sk.talisman || 1) - 1 + (sk.thunder || 1) - 1) * 4;
  const slotAvg = ((sl.weapon || 0) + (sl.armor || 0) + (sl.hat || 0) + (sl.accessory || 0)) / 4;
  const slotScore = Math.round(slotAvg * 4);

  const pillars = [mapaeScore, guardianScore, skillScore, slotScore];
  const totalScore = pillars.reduce((a, b) => a + b, 0);
  const minPillar = Math.min(...pillars);
  // 4개 성장 축을 고르게 육성할수록 균형 보너스 가산
  const balanceBonus = Math.round(minPillar * 0.85);
  const effectiveScore = totalScore + balanceBonus;

  const level = Math.min(20, Math.floor(effectiveScore / 22));
  const atkMult = Number((level * 0.035).toFixed(3)); // 최대 +70%
  const hpMult = Number((level * 0.03).toFixed(3));   // 최대 +60%
  const accFlat = level * 4;                          // 최대 +80
  const critDmgAdd = Number((level * 0.03).toFixed(2)); // 최대 +60%

  return {
    level,
    effectiveScore,
    nextThreshold: (level + 1) * 22,
    balanceBonus,
    pillars: { mapaeScore, guardianScore, skillScore, slotScore },
    atkMult,
    hpMult,
    accFlat,
    critDmgAdd
  };
}

export function getMapaeSpec(tier) {
  return MAPAE_PROMOTION_SPECS.find((s) => s.tier === tier) || MAPAE_PROMOTION_SPECS[0];
}

export function ensureGuardianSaveState(saveState) {
  if (!saveState.bossKills || typeof saveState.bossKills !== "object") {
    saveState.bossKills = {};
  }
  if (typeof saveState.geumcheokSeals !== "number") {
    saveState.geumcheokSeals = 0;
  }
  if (!saveState.guardians || typeof saveState.guardians !== "object") {
    saveState.guardians = {};
  }
  const g = saveState.guardians;
  if (!g.unlocked || typeof g.unlocked !== "object") {
    g.unlocked = { guardian_hipmang: true, guardian_hyobi: false };
  } else {
    g.unlocked.guardian_hipmang = true;
    g.unlocked.guardian_hyobi = Boolean(g.unlocked.guardian_hyobi);
  }
  if (!g.levels || typeof g.levels !== "object") {
    g.levels = { guardian_hipmang: 1, guardian_hyobi: 1 };
  } else {
    g.levels.guardian_hipmang = Math.max(1, Math.min(GUARDIAN_MAX_LEVEL, Number(g.levels.guardian_hipmang) || 1));
    g.levels.guardian_hyobi = Math.max(1, Math.min(GUARDIAN_MAX_LEVEL, Number(g.levels.guardian_hyobi) || 1));
  }
  if (!g.awakening || typeof g.awakening !== "object") {
    g.awakening = { guardian_hipmang: 0, guardian_hyobi: 0 };
  } else {
    g.awakening.guardian_hipmang = Math.max(0, Math.min(GUARDIAN_MAX_AWAKENING, Number(g.awakening.guardian_hipmang) || 0));
    g.awakening.guardian_hyobi = Math.max(0, Math.min(GUARDIAN_MAX_AWAKENING, Number(g.awakening.guardian_hyobi) || 0));
  }
  if (!saveState.skillLevels || typeof saveState.skillLevels !== "object") {
    saveState.skillLevels = { crescent: 1, talisman: 1, thunder: 1 };
  } else {
    for (const k of ["crescent", "talisman", "thunder"]) {
      saveState.skillLevels[k] = Math.max(1, Math.min(TAOIST_SKILL_MAX_LEVEL, Number(saveState.skillLevels[k]) || 1));
    }
  }
  if (!g.equippedId || !GUARDIAN_SPECS[g.equippedId] || !g.unlocked[g.equippedId]) {
    g.equippedId = "guardian_hipmang";
  }
  if (typeof g.hyobiNewlyUnlocked !== "boolean") {
    g.hyobiNewlyUnlocked = false;
  }
  return saveState;
}

export class GuardianSystem {
  constructor(game) {
    this.game = game;
    ensureGuardianSaveState(this.game.state);

    // 동행 수호령 필드 좌표 및 상태
    this.x = 800 - 44;
    this.y = 800 + 20;
    this.facingRight = false;
    this.animTime = 0;
    this.isMoving = false;
    this.assistTimer = 1.6;
    this.windupTimer = 0;
    this.windupDuration = 0.18;
    this.pendingAssistTarget = null;

    // 힙망 돌진 상태 (보조 돌진 & 피버 연속 관통 질주)
    this.dashTimer = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.isFeverRush = false;
    this.hipmangFeverFinaleDone = false;
    this.priorityArrestTargets = [];
    this.dashHitSet = new Set();
    this.trails = [];
    this.windRings = [];

    // 효비 번개 발톱 & 뇌전 포효 이펙트
    this.clawEffects = [];
    this.roarEmblems = [];
    this.feverRoarPulseTimer = 0;

    // 5단계 신화 옥마패: 3타 추가 관통 검기 투사체
    this.piercingWaves = [];
  }

  getEquippedSpec() {
    const id = this.game.state.guardians.equippedId || "guardian_hipmang";
    return GUARDIAN_SPECS[id] || GUARDIAN_SPECS.guardian_hipmang;
  }

  getEquippedLevel() {
    const spec = this.getEquippedSpec();
    return this.game.state.guardians.levels[spec.id] || 1;
  }

  getRegisteredCodexCount() {
    const reg = this.game.state.codexRegistered || {};
    let cnt = 0;
    for (const k of Object.keys(reg)) {
      if (reg[k]) cnt++;
    }
    return cnt;
  }

  /**
   * 다음 마패 승급 요구 조건 상세 체크
   */
  checkNextPromotionStatus() {
    const st = this.game.state;
    const nextSpec = MAPAE_PROMOTION_SPECS.find((s) => s.tier === (st.tier || 1) + 1);
    if (!nextSpec) {
      return { nextSpec: null, canPromote: false, checks: [] };
    }

    const checks = [];
    const lvOk = st.level >= nextSpec.reqLevel;
    checks.push({ label: `어사 레벨 Lv.${nextSpec.reqLevel} 이상 (현재 Lv.${st.level})`, ok: lvOk });

    if (nextSpec.reqBossId) {
      const kills = st.bossKills[nextSpec.reqBossId] || 0;
      checks.push({ label: `${nextSpec.reqBossName} 처치 기록 (${kills > 0 ? "완료" : "미달성"})`, ok: kills > 0 });
    }

    if (nextSpec.reqCodexCount > 0) {
      const cCnt = this.getRegisteredCodexCount();
      checks.push({ label: `도감 ${nextSpec.reqCodexCount}종 이상 등록 (현재 ${cCnt}종)`, ok: cCnt >= nextSpec.reqCodexCount });
    }

    if (nextSpec.sealCost > 0) {
      const seals = st.geumcheokSeals || 0;
      checks.push({ label: `1-5 보스 [금척 마패 인장] ${nextSpec.sealCost}개 (보유 ${seals}개)`, ok: seals >= nextSpec.sealCost });
    }

    if (nextSpec.goldCost > 0) {
      checks.push({ label: `엽전 ${nextSpec.goldCost.toLocaleString()} (보유 ${st.gold.toLocaleString()})`, ok: st.gold >= nextSpec.goldCost });
    }

    if (nextSpec.soulCost > 0) {
      checks.push({ label: `도깨비 혼불 ${nextSpec.soulCost}개 (보유 ${st.soul}개)`, ok: st.soul >= nextSpec.soulCost });
    }

    const canPromote = checks.every((c) => c.ok);
    return { nextSpec, canPromote, checks };
  }

  promoteMapae() {
    const { nextSpec, canPromote } = this.checkNextPromotionStatus();
    if (!nextSpec || !canPromote) return false;

    const st = this.game.state;
    st.gold -= nextSpec.goldCost;
    st.soul -= nextSpec.soulCost;
    st.geumcheokSeals = Math.max(0, (st.geumcheokSeals || 0) - nextSpec.sealCost);
    st.tier = nextSpec.tier;

    this.game.recalculateHeroStats(false);
    this.game.saveGame();
    this.game.combat.spawnShockwave(this.game.hero.x, this.game.hero.y, 210, "#FFD166", 0.5);
    this.game.combat.addCameraShake(8, 0.25);
    this.game.ui.showToast(`🎖️ [${nextSpec.name}] 승급 달성! 오라와 검기가 진화했습니다!`);
    return true;
  }

  canUnlockHyobiWithSoul() {
    const st = this.game.state;
    return !st.guardians.unlocked.guardian_hyobi && st.soul >= GUARDIAN_SPECS.guardian_hyobi.unlockSoulCost;
  }

  hasMenuNotification() {
    const promo = this.checkNextPromotionStatus();
    if (promo.canPromote) return true;
    if (this.canUnlockHyobiWithSoul()) return true;
    if (this.game.state.guardians.hyobiNewlyUnlocked) return true;
    return false;
  }

  unlockGuardianByBoss(bossId) {
    const st = this.game.state;
    st.bossKills[bossId] = (st.bossKills[bossId] || 0) + 1;

    if (bossId === "monster_imugi" && !st.guardians.unlocked.guardian_hyobi) {
      st.guardians.unlocked.guardian_hyobi = true;
      st.guardians.hyobiNewlyUnlocked = true;
      this.game.saveGame();
      this.game.combat.spawnFloatingText(this.game.hero.x, this.game.hero.y - 78, "🐯 수호령 [효비] 해금!", "#FFD166", 17, true);
      this.game.ui.showToast("🐯 용담 이무기 첫 토벌 달성! 수호령 [범바위 호랑이 효비]가 해금되었습니다!");
    }

    if (bossId === "monster_king") {
      st.geumcheokSeals = (st.geumcheokSeals || 0) + 1;
      this.game.saveGame();
      this.game.combat.spawnFloatingText(
        this.game.hero.x,
        this.game.hero.y - 84,
        `🎖️ 금척 마패 인장 +1 (보유 ${st.geumcheokSeals})`,
        "#FFD166",
        17,
        true
      );
      this.game.ui.showToast(`👑 [금척 마패 인장] 획득! (현재 보유: ${st.geumcheokSeals}개)`);
    }
  }

  unlockHyobiWithSoul() {
    const st = this.game.state;
    const cost = GUARDIAN_SPECS.guardian_hyobi.unlockSoulCost;
    if (st.guardians.unlocked.guardian_hyobi || st.soul < cost) return false;

    st.soul -= cost;
    st.guardians.unlocked.guardian_hyobi = true;
    st.guardians.equippedId = "guardian_hyobi";
    st.guardians.hyobiNewlyUnlocked = false;

    this.snapNearHero();
    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    this.game.combat.spawnShockwave(this.x, this.y, 160, "#FFD166", 0.42);
    this.game.ui.showToast("🐯 범바위 호랑이 [효비] 소환 해금 및 동행 장착 완료!");
    return true;
  }

  equipGuardian(guardianId) {
    const st = this.game.state;
    if (!GUARDIAN_SPECS[guardianId] || !st.guardians.unlocked[guardianId]) return false;
    st.guardians.equippedId = guardianId;
    if (guardianId === "guardian_hyobi") {
      st.guardians.hyobiNewlyUnlocked = false;
    }
    this.dashTimer = 0;
    this.assistTimer = 0.8;
    this.snapNearHero();
    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    this.game.ui.showToast(`✨ [${GUARDIAN_SPECS[guardianId].name}] 동행 장착!`);
    return true;
  }

  levelUpGuardian(guardianId) {
    const st = this.game.state;
    if (!st.guardians.unlocked[guardianId]) return false;
    const curLv = st.guardians.levels[guardianId] || 1;
    if (curLv >= GUARDIAN_MAX_LEVEL) return false;

    const cost = getGuardianLevelUpCost(curLv);
    if (st.soul < cost) return false;

    st.soul -= cost;
    st.guardians.levels[guardianId] = curLv + 1;
    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    this.game.combat.spawnShockwave(this.x, this.y, 95, GUARDIAN_SPECS[guardianId].themeColor, 0.3);
    this.game.ui.showToast(`🔥 [${GUARDIAN_SPECS[guardianId].name}] Lv.${curLv + 1} 강화 완료!`);
    return true;
  }

  /**
   * 수호령 각성 승급 (★1 ~ ★5: 기초 공격력 +28, 체력 +120, 수호령 연계 피해 +12%)
   */
  awakenGuardian(guardianId) {
    const st = this.game.state;
    if (!st.guardians.unlocked[guardianId]) return false;
    const curAwk = st.guardians.awakening?.[guardianId] || 0;
    if (curAwk >= GUARDIAN_MAX_AWAKENING) return false;

    const cost = getGuardianAwakeningCost(curAwk);
    const stones = st.equipment?.enhanceStones || 0;
    if (st.soul < cost.soul || st.gold < cost.gold || stones < cost.stones) return false;

    st.soul -= cost.soul;
    st.gold -= cost.gold;
    st.equipment.enhanceStones -= cost.stones;
    st.guardians.awakening[guardianId] = curAwk + 1;

    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    this.game.combat.spawnShockwave(this.x, this.y, 145, "#FFD166", 0.38);
    this.game.ui.showToast(`🌟 [${GUARDIAN_SPECS[guardianId].name}] 각성 ★${curAwk + 1} 달성! 연계 피해 & 암행 공명이 상승했습니다!`);
    return true;
  }

  /**
   * 도술 3종(청염 반월참 / 오방 부적진 / 천벌 사인뢰) 단계 승급
   */
  upgradeTaoistSkill(skillId) {
    const st = this.game.state;
    if (!st.skillLevels || typeof st.skillLevels[skillId] !== "number") return false;
    const curLv = st.skillLevels[skillId];
    if (curLv >= TAOIST_SKILL_MAX_LEVEL) return false;

    const cost = getTaoistSkillUpgradeCost(curLv);
    const stones = st.equipment?.enhanceStones || 0;
    if (st.gold < cost.gold || st.soul < cost.soul || stones < cost.stones) return false;

    st.gold -= cost.gold;
    st.soul -= cost.soul;
    if (cost.stones > 0) st.equipment.enhanceStones -= cost.stones;
    st.skillLevels[skillId] = curLv + 1;

    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    const meta = TAOIST_SKILL_META.find((m) => m.id === skillId);
    this.game.combat.spawnShockwave(this.game.hero.x, this.game.hero.y, 120, "#38E4AE", 0.3);
    this.game.ui.showToast(`✨ [${meta ? meta.name : skillId}] Lv.${curLv + 1} 도술 승급 완료!`);
    return true;
  }

  snapNearHero() {
    const hero = this.game.hero;
    this.x = hero.x - 42;
    this.y = hero.y + 18;
  }

  /**
   * 어사출두! 피버 발동 시 장착 수호령 고유 포박 연계 합동기 트리거
   */
  onFeverTriggered(arrestedTargets = []) {
    const spec = this.getEquippedSpec();
    const awkLv = this.game.state.guardians?.awakening?.[spec.id] || 0;
    const lvBonusMult = 1 + (this.getEquippedLevel() - 1) * 0.05 + awkLv * 0.12;
    this.priorityArrestTargets = Array.isArray(arrestedTargets) ? arrestedTargets.slice() : [];

    if (spec.id === "guardian_hyobi") {
      // 효비: 포박 중심부로 도약해 범바위 뇌전 포효 작렬 (포박 대상 추가 피해 + 감전 기절)
      const aliveArrested = this.priorityArrestTargets.filter((m) => m && !m.dead);
      if (aliveArrested.length > 0) {
        let cx = 0;
        let cy = 0;
        for (const m of aliveArrested) {
          cx += m.x;
          cy += m.y;
        }
        this.x = cx / aliveArrested.length;
        this.y = cy / aliveArrested.length;
      }
      this.executeHyobiThunderRoar(lvBonusMult, this.x, this.y);
      this.feverRoarPulseTimer = 4.8;
    } else {
      // 청염 흑마 힙망: 포박된 적 대열 사이를 고속 관통 질주 개시
      this.dashTimer = 0.02;
      this.isFeverRush = true;
      this.hipmangFeverFinaleDone = false;
    }
  }

  executeHyobiThunderRoar(lvBonusMult = 1.0, centerX = null, centerY = null) {
    const hero = this.game.hero;
    const combat = this.game.combat;
    const monsters = this.game.monsters;
    const radius = 340;
    const cx = centerX !== null ? centerX : this.x;
    const cy = centerY !== null ? centerY : this.y;
    const suppressVfx = Boolean(combat?.suppressVfx);

    // 동심원 뇌전 충격파 3연타 & 효비 머리 위 황금 호랑이 영혼 문양 포효 연출
    combat.spawnShockwave(cx, cy, radius, "#FFD166", 0.56);
    combat.spawnShockwave(cx, cy, radius * 0.72, "#FF9F1C", 0.42);
    combat.spawnShockwave(hero.x, hero.y, radius * 0.46, "#FFFFFF", 0.30);
    if (!suppressVfx) {
      this.roarEmblems.push({
        x: cx,
        y: cy - 54,
        life: 0.78,
        maxLife: 0.78
      });
    }
    combat.addCameraShake(9.5, 0.30);
    combat.spawnFloatingText(cx, cy - 68, "🐯 범바위 뇌전 포효!", "#FFD166", 17, true);

    let boltCount = 0;
    for (const m of monsters) {
      if (m.dead) continue;
      const inRoarRange = Math.hypot(m.x - cx, m.y - cy) <= radius || Math.hypot(m.x - hero.x, m.y - hero.y) <= radius;
      if (inRoarRange) {
        if (boltCount < 8) {
          combat.spawnLightningBolt(m.x, m.y);
          boltCount++;
        }
        const arrestSynergy = m.arrestTimer > 0 ? 1.25 : 1.0;
        const landed = combat.resolveHeroAttack(hero, m, {
          dmgMult: 3.20 * lvBonusMult * arrestSynergy,
          knockback: 14,
          isSkill: true,
          hitColor: "#FFD166"
        });
        if (landed && !m.dead) {
          m.applyStun(1.5);
        }
      }
    }
  }

  /**
   * 5단계 신화 옥마패: 평타 3타마다 발사되는 청염·황금 관통 검기 생성
   */
  spawnMythicPiercingWave(x, y, angle) {
    this.piercingWaves.push({
      x: x + Math.cos(angle) * 24,
      y: y - 16 + Math.sin(angle) * 18,
      vx: Math.cos(angle) * 520,
      vy: Math.sin(angle) * 520,
      angle,
      life: 0.72,
      maxLife: 0.72,
      hitSet: new Set()
    });
  }

  update(dt) {
    this.animTime += dt;
    const hero = this.game.hero;
    const monsters = this.game.monsters;
    const combat = this.game.combat;
    const spec = this.getEquippedSpec();
    const awkLv = this.game.state.guardians?.awakening?.[spec.id] || 0;
    const lvBonusMult = 1 + (this.getEquippedLevel() - 1) * 0.05 + awkLv * 0.12;

    // 1. 5단계 옥마패 관통 검기 업데이트
    for (let i = this.piercingWaves.length - 1; i >= 0; i--) {
      const pw = this.piercingWaves[i];
      pw.life -= dt;
      pw.x += pw.vx * dt;
      pw.y += pw.vy * dt;
      if (pw.life <= 0) {
        this.piercingWaves.splice(i, 1);
        continue;
      }
      for (const m of monsters) {
        if (m.dead || pw.hitSet.has(m.uid)) continue;
        if (Math.hypot(m.x - pw.x, (m.y - 12) - pw.y) <= m.radius + 34) {
          pw.hitSet.add(m.uid);
          combat.resolveHeroAttack(hero, m, {
            dmgMult: 1.45,
            knockback: 10,
            isSkill: true,
            hitColor: "#FFD166"
          });
          combat.spawnHitSparks(m.x, m.y - 12, "#38E4AE", 7);
        }
      }
    }

    // 2. 잔상, 바람 충격파, 발톱 및 포효 문양 타이머 감소
    const suppressVfx = Boolean(combat?.suppressVfx);
    for (let i = this.trails.length - 1; i >= 0; i--) {
      this.trails[i].life -= dt;
      if (this.trails[i].life <= 0) this.trails.splice(i, 1);
    }
    for (let i = this.windRings.length - 1; i >= 0; i--) {
      this.windRings[i].life -= dt;
      if (this.windRings[i].life <= 0) this.windRings.splice(i, 1);
    }
    for (let i = this.clawEffects.length - 1; i >= 0; i--) {
      this.clawEffects[i].life -= dt;
      if (this.clawEffects[i].life <= 0) this.clawEffects.splice(i, 1);
    }
    for (let i = this.roarEmblems.length - 1; i >= 0; i--) {
      this.roarEmblems[i].life -= dt;
      if (this.roarEmblems[i].life <= 0) this.roarEmblems.splice(i, 1);
    }

    // 3. 피버 중 합동기 지속 동작
    if (hero.isFever) {
      if (spec.id === "guardian_hipmang") {
        this.updateHipmangFeverRush(dt, hero, monsters, combat, lvBonusMult);
        return;
      }
      if (spec.id === "guardian_hyobi" && this.feverRoarPulseTimer > 0) {
        this.feverRoarPulseTimer -= dt;
        if (this.feverRoarPulseTimer <= 0) {
          this.executeHyobiThunderRoar(lvBonusMult);
        }
      }
    } else {
      this.isFeverRush = false;
      this.hipmangFeverFinaleDone = false;
      this.feverRoarPulseTimer = 0;
    }

    // 4. 힙망 일반 돌진 보조기 진행 중
    if (this.dashTimer > 0) {
      this.isMoving = true;
      this.dashTimer -= dt;
      this.x += this.dashVx * dt;
      this.y += this.dashVy * dt;
      if (!suppressVfx) {
        this.trails.push({
          x: this.x,
          y: this.y,
          facingRight: this.facingRight,
          spriteKey: spec.spriteKey,
          color: spec.themeColor,
          secondaryColor: null,
          isFever: false,
          life: 0.24,
          maxLife: 0.24
        });
        if (this.trails.length > 12) this.trails.shift();
        if (Math.random() < dt * 16) {
          this.windRings.push({
            x: this.x,
            y: this.y - 16,
            angle: Math.atan2(this.dashVy, this.dashVx),
            color: "#38E4AE",
            life: 0.22,
            maxLife: 0.22
          });
        }
      }

      for (const m of monsters) {
        if (m.dead || this.dashHitSet.has(m.uid)) continue;
        if (Math.hypot(m.x - this.x, m.y - this.y) <= m.radius + 28) {
          this.dashHitSet.add(m.uid);
          combat.resolveHeroAttack(hero, m, {
            dmgMult: spec.assistDmgMult * lvBonusMult,
            knockback: 10,
            isSkill: true,
            hitColor: "#38E4AE"
          });
          combat.spawnHitSparks(m.x, m.y - 14, "#38E4AE", 12);
          combat.spawnHitSparks(m.x, m.y - 14, "#A8FFDB", 5);
        }
      }
      return;
    }

    // 4.5. 보조 스킬 발동 직전 0.18초 웅크림 기운 응축(wind-up)
    if (this.windupTimer > 0) {
      this.isMoving = false;
      this.windupTimer -= dt;
      if (this.windupTimer <= 0) {
        let target = this.pendingAssistTarget;
        this.pendingAssistTarget = null;
        if (!target || target.dead) {
          target = hero.findNearestMonster(monsters);
        }
        if (target && !target.dead) {
          if (this.game.audioSystem) {
            this.game.audioSystem.playGuardianSkill(spec.id);
          }
          if (spec.id === "guardian_hipmang") {
            this.triggerHipmangAssistDash(target);
          } else {
            this.triggerHyobiLightningClaw(target, monsters, hero, combat, lvBonusMult);
          }
        }
      }
      return;
    }

    // 5. 평상시 주인공 대각선 뒤쪽 부드러운(lerp) 추적 동행
    const behindX = hero.facing === "left" ? 44 : hero.facing === "right" ? -44 : -38;
    const behindY = hero.facing === "up" ? 32 : 18;
    const targetX = hero.x + behindX;
    const targetY = hero.y + behindY;

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const followLerp = 1 - Math.pow(0.0008, dt);
    const stepX = dx * followLerp;
    const stepY = dy * followLerp;
    this.x += stepX;
    this.y += stepY;
    this.isMoving = Math.hypot(stepX, stepY) > 0.65;

    if (this.isMoving && !suppressVfx && Math.random() < dt * 12) {
      combat.spawnFootDust(this.x, this.y + 4, spec.themeColor);
    }

    if (Math.abs(dx) > 3) {
      this.facingRight = dx > 0;
    } else if (hero.facing === "right") {
      this.facingRight = true;
    } else if (hero.facing === "left") {
      this.facingRight = false;
    }

    // 6. 자동 보조 공격 쿨타임 체크 (힙망 3초 / 효비 3.5초) -> 0.18초 기운 응축(wind-up) 진입
    this.assistTimer -= dt;
    if (this.assistTimer <= 0 && monsters.length > 0) {
      const nearest = hero.findNearestMonster(monsters);
      if (nearest && Math.hypot(nearest.x - hero.x, nearest.y - hero.y) <= 340) {
        this.assistTimer = spec.assistCooldown;
        this.windupDuration = 0.18;
        this.windupTimer = 0.18;
        this.pendingAssistTarget = nearest;
        this.facingRight = nearest.x > this.x;
      }
    }
  }

  triggerHipmangAssistDash(target) {
    this.dashHitSet.clear();
    const ang = Math.atan2(target.y - this.y, target.x - this.x);
    const tx = target.x + Math.cos(ang) * 70;
    const ty = target.y + Math.sin(ang) * 70;
    const dist = Math.hypot(tx - this.x, ty - this.y) || 1;
    const spd = 560;
    this.dashVx = ((tx - this.x) / dist) * spd;
    this.dashVy = ((ty - this.y) / dist) * spd;
    this.facingRight = this.dashVx > 0;
    this.dashTimer = Math.max(0.24, Math.min(0.52, dist / spd));
    this.game.combat?.spawnShockwave(this.x, this.y, 64, "#38E4AE", 0.24);
  }

  updateHipmangFeverRush(dt, hero, monsters, combat, lvBonusMult) {
    const suppressVfx = Boolean(combat?.suppressVfx);
    this.isMoving = true;

    // 피버 종료 0.5초 전: 주인공 주변으로 귀환하며 마무리 청염 파동 1회 방출
    if (hero.feverTimer <= 0.5 && !this.hipmangFeverFinaleDone) {
      this.hipmangFeverFinaleDone = true;
      this.x = hero.x - 28;
      this.y = hero.y + 12;
      this.dashTimer = 0.45;
      this.dashVx = 0;
      this.dashVy = 0;

      const finaleRadius = 240;
      combat.spawnShockwave(hero.x, hero.y, finaleRadius, "#38E4AE", 0.46);
      combat.spawnShockwave(hero.x, hero.y, finaleRadius * 0.65, "#FFD166", 0.34);
      combat.addCameraShake(7.5, 0.24);
      combat.spawnFloatingText(hero.x, hero.y - 74, "🔥 청염 흑마 피날레!", "#38E4AE", 17, true);

      for (const m of monsters) {
        if (m.dead) continue;
        if (Math.hypot(m.x - hero.x, m.y - hero.y) <= finaleRadius + m.radius) {
          combat.resolveHeroAttack(hero, m, {
            dmgMult: 1.85 * lvBonusMult,
            knockback: 14,
            isSkill: true,
            hitColor: "#38E4AE"
          });
          combat.spawnHitSparks(m.x, m.y - 12, "#FFD166", 8);
        }
      }
      return;
    }

    this.dashTimer -= dt;
    if (this.dashTimer <= 0) {
      this.dashHitSet.clear();
      const aliveArrested = (this.priorityArrestTargets || []).filter((m) => m && !m.dead && m.arrestTimer > 0);
      const alive = aliveArrested.length > 0
        ? aliveArrested
        : monsters.filter((m) => !m.dead && Math.hypot(m.x - hero.x, m.y - hero.y) < 440);
      let tx = hero.x + Math.cos(this.animTime * 4) * 150;
      let ty = hero.y + Math.sin(this.animTime * 4) * 120;
      if (alive.length > 0) {
        const pick = alive[Math.floor(Math.random() * alive.length)];
        const ang = Math.atan2(pick.y - this.y, pick.x - this.x);
        tx = pick.x + Math.cos(ang) * 95;
        ty = pick.y + Math.sin(ang) * 95;
      }
      const dist = Math.hypot(tx - this.x, ty - this.y) || 1;
      const spd = 670;
      this.dashVx = ((tx - this.x) / dist) * spd;
      this.dashVy = ((ty - this.y) / dist) * spd;
      this.facingRight = this.dashVx > 0;
      this.dashTimer = Math.max(0.26, Math.min(0.54, dist / spd));
      if (!suppressVfx) {
        this.windRings.push({
          x: this.x,
          y: this.y - 16,
          angle: Math.atan2(this.dashVy, this.dashVx),
          color: "#FFD166",
          life: 0.26,
          maxLife: 0.26
        });
      }
    }

    this.x += this.dashVx * dt;
    this.y += this.dashVy * dt;
    if (!suppressVfx) {
      this.trails.push({
        x: this.x,
        y: this.y,
        facingRight: this.facingRight,
        spriteKey: "guardian_hipmang",
        color: "#38E4AE",
        secondaryColor: "#FFD166",
        isFever: true,
        life: 0.30,
        maxLife: 0.30
      });
      if (this.trails.length > 16) this.trails.shift();
    }

    for (const m of monsters) {
      if (m.dead || this.dashHitSet.has(m.uid)) continue;
      if (Math.hypot(m.x - this.x, m.y - this.y) <= m.radius + 28) {
        this.dashHitSet.add(m.uid);
        const arrestSynergy = m.arrestTimer > 0 ? 1.2 : 1.0;
        combat.resolveHeroAttack(hero, m, {
          dmgMult: 1.45 * lvBonusMult * arrestSynergy,
          knockback: 10,
          isSkill: true,
          hitColor: "#38E4AE"
        });
        combat.spawnHitSparks(m.x, m.y - 12, "#38E4AE", 10);
        combat.spawnHitSparks(m.x, m.y - 12, "#FFD166", 4);
      }
    }
  }

  triggerHyobiLightningClaw(primaryTarget, monsters, hero, combat, lvBonusMult) {
    const suppressVfx = Boolean(combat?.suppressVfx);
    const startX = this.x;
    const startY = this.y;
    const ang = Math.atan2(primaryTarget.y - this.y, primaryTarget.x - this.x);
    this.facingRight = Math.cos(ang) > 0;

    // 적 앞으로 경쾌하게 도약 + 도약 궤적 잔상
    this.x = primaryTarget.x - Math.cos(ang) * 34;
    this.y = primaryTarget.y - Math.sin(ang) * 24;

    if (!suppressVfx) {
      for (let i = 1; i <= 3; i++) {
        const frac = i / 4;
        this.trails.push({
          x: startX + (this.x - startX) * frac,
          y: startY + (this.y - startY) * frac,
          facingRight: this.facingRight,
          spriteKey: "guardian_hyobi",
          color: "#FFD166",
          secondaryColor: "#FFFFFF",
          isFever: false,
          life: 0.22 + i * 0.03,
          maxLife: 0.28
        });
      }
      this.clawEffects.push({
        x: primaryTarget.x,
        y: primaryTarget.y - 16,
        angle: ang,
        life: 0.34,
        maxLife: 0.34
      });
    }

    // 지면 미니 번개 충격파 & 스파크
    combat.spawnShockwave(primaryTarget.x, primaryTarget.y, 92, "#FFD166", 0.28);
    combat.spawnLightningBolt(primaryTarget.x, primaryTarget.y);
    combat.spawnHitSparks(primaryTarget.x, primaryTarget.y - 14, "#FFD166", 14);

    // 전방 적 무리 범위 타격 (210% 피해)
    let hitCount = 0;
    for (const m of monsters) {
      if (m.dead) continue;
      if (Math.hypot(m.x - primaryTarget.x, m.y - primaryTarget.y) <= 105 + m.radius) {
        combat.resolveHeroAttack(hero, m, {
          dmgMult: GUARDIAN_SPECS.guardian_hyobi.assistDmgMult * lvBonusMult,
          knockback: 12,
          isSkill: true,
          hitColor: "#FFD166"
        });
        hitCount++;
        if (hitCount >= 6) break;
      }
    }
  }

  /**
   * 주인공 발밑 마패 품계(2~5단계) 진화 오라 렌더링
   */
  renderHeroMapaeAura(ctx, heroX, heroY, tier) {
    if (tier <= 1) return;
    const t = this.animTime;

    ctx.save();
    ctx.translate(heroX, heroY + 3);
    ctx.scale(1, 0.52);

    if (tier === 2) {
      // 2단계 구리 1마패: 청색 원형 기운
      const pulse = 1 + Math.sin(t * 4) * 0.06;
      ctx.strokeStyle = "rgba(76, 201, 240, 0.68)";
      ctx.fillStyle = "rgba(76, 201, 240, 0.12)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 38 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (tier === 3) {
      // 3단계 은 3마패: 회전하는 은빛 팔괘진 오라
      ctx.rotate(t * 1.1);
      ctx.strokeStyle = "rgba(226, 232, 240, 0.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(144, 224, 239, 0.85)";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.fillText(BAGUA_MARKS[i], Math.cos(a) * 40, Math.sin(a) * 40);
      }
    } else if (tier === 4) {
      // 4단계 순금 5마패: 황금 마패 문양 오라
      ctx.rotate(t * 1.35);
      ctx.shadowColor = "#FFD166";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "rgba(255, 209, 102, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 54, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        const x = Math.cos(a) * 44;
        const y = Math.sin(a) * 44;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(255, 159, 28, 0.65)";
      ctx.stroke();
    } else if (tier >= 5) {
      // 5단계 신화 옥마패: 청염·황금 이중 결계 오라
      ctx.save();
      ctx.rotate(t * 1.5);
      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = "rgba(56, 228, 174, 0.88)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.rotate(-t * 1.2);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.88)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#FFD166";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.fillText(BAGUA_MARKS[i], Math.cos(a) * 52, Math.sin(a) * 52);
      }
    }

    ctx.restore();
  }

  /**
   * 동행 수호령(힙망 / 효비) 필드 렌더링 (Y-Sorting 참여)
   */
  renderCompanion(ctx) {
    const spec = this.getEquippedSpec();
    const bank = this.game.monsterSpriteBank;
    const sprite = bank ? bank.sprites[spec.spriteKey] : null;
    const suppressVfx = Boolean(this.game.combat?.suppressVfx);

    // 1. 피버 유성 꼬리 & 다중 잔상 실루엣 + 타원형 바람 충격파
    if (!suppressVfx) {
      for (const wr of this.windRings) {
        const p = 1 - wr.life / wr.maxLife;
        ctx.save();
        ctx.translate(wr.x, wr.y);
        ctx.rotate(wr.angle);
        ctx.globalAlpha = (1 - p) * 0.72;
        ctx.strokeStyle = wr.color;
        ctx.lineWidth = 2.6 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.ellipse(0, 0, 10 + p * 18, 20 + p * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (this.trails.length > 1 && this.isFeverRush) {
        // 힙망 피버 지그재그 유성 꼬리 궤적 (청염 + 황금 이중 라인)
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "#38E4AE";
        ctx.shadowBlur = 16;
        ctx.strokeStyle = "rgba(56, 228, 174, 0.55)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        for (let i = 0; i < this.trails.length; i++) {
          const tr = this.trails[i];
          if (i === 0) ctx.moveTo(tr.x, tr.y - 22);
          else ctx.lineTo(tr.x, tr.y - 22);
        }
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 209, 102, 0.78)";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }

      for (const tr of this.trails) {
        const a = Math.max(0, tr.life / (tr.maxLife || 0.24)) * 0.42;
        const trSprite = bank?.sprites?.[tr.spriteKey] || sprite;
        ctx.save();
        ctx.globalAlpha = a;
        if (trSprite) {
          const trH = tr.isFever ? 74 : 64;
          const trW = (trSprite.width / trSprite.height) * trH;
          ctx.translate(tr.x, tr.y - 4);
          if (tr.facingRight) ctx.scale(-1, 1);
          ctx.shadowColor = tr.secondaryColor || tr.color;
          ctx.shadowBlur = 12;
          ctx.drawImage(trSprite, -trW * 0.5, -trH + 8, trW, trH);
        } else {
          ctx.fillStyle = tr.color;
          ctx.beginPath();
          ctx.arc(tr.x, tr.y - 18, 15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 2. 발밑 수호령 오라 & 그림자
    ctx.save();
    ctx.strokeStyle = spec.id === "guardian_hyobi" ? "rgba(255, 209, 102, 0.55)" : "rgba(56, 228, 174, 0.55)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, 23, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, 19, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2.5. 정지 시 주변을 맴도는 영기 입자 3기 (힙망: 민트 청염 / 효비: 황금 뇌전 스파크)
    if (!suppressVfx && !this.isMoving && this.windupTimer <= 0) {
      const moteColor = spec.id === "guardian_hyobi" ? "#FFD166" : "#38E4AE";
      ctx.save();
      ctx.shadowColor = moteColor;
      ctx.shadowBlur = 10;
      ctx.fillStyle = moteColor;
      for (let i = 0; i < 3; i++) {
        const a = this.animTime * 2.6 + (Math.PI * 2 * i) / 3;
        const mx = this.x + Math.cos(a) * 26;
        const my = this.y - 24 + Math.sin(a * 1.4) * 10;
        ctx.globalAlpha = 0.65 + Math.sin(this.animTime * 7 + i) * 0.25;
        ctx.beginPath();
        ctx.arc(mx, my, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. 추출 일러스트 스프라이트 (정지 호흡 / 이동 질주 전경 / 0.18초 웅크림 기운 응축)
    const drawH = this.game.hero.isFever ? 78 : 68;
    let bounce = 0;
    let tilt = 0;
    let scaleX = 1;
    let scaleY = 1;

    if (this.windupTimer > 0) {
      const wp = Math.max(0, Math.min(1, 1 - this.windupTimer / Math.max(0.05, this.windupDuration)));
      const crouch = Math.sin(wp * Math.PI);
      scaleX = 1 + crouch * 0.16;
      scaleY = 1 - crouch * 0.16;
      bounce = -crouch * 4;
      if (!suppressVfx) {
        ctx.save();
        ctx.translate(this.x, this.y - 20);
        ctx.strokeStyle = spec.themeColor;
        ctx.globalAlpha = 0.45 + wp * 0.5;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = spec.themeColor;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(12, 42 * (1 - wp * 0.65)), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (this.isMoving) {
      // 이동·돌진 중: 전방으로 살짝 기울어진 질주 스텝
      bounce = Math.abs(Math.sin(this.animTime * 13.5)) * 6.5;
      tilt = -0.11 + Math.sin(this.animTime * 13.5) * 0.05;
    } else {
      // 정지 중: 차분한 호흡 바운스
      bounce = Math.sin(this.animTime * 4.2) * 2.4 + 2.4;
      scaleY = 1 + Math.sin(this.animTime * 4.2) * 0.03;
      scaleX = 1 - Math.sin(this.animTime * 4.2) * 0.02;
    }

    if (sprite) {
      const drawW = (sprite.width / sprite.height) * drawH;
      ctx.save();
      ctx.translate(this.x, this.y - bounce);
      if (this.facingRight) ctx.scale(-1, 1);
      ctx.rotate(tilt);
      ctx.scale(scaleX, scaleY);

      ctx.shadowColor = spec.themeColor;
      ctx.shadowBlur = this.windupTimer > 0 ? 18 : this.game.hero.isFever ? 16 : 8;
      ctx.drawImage(sprite, -drawW * 0.5, -drawH + 8, drawW, drawH);
      ctx.restore();
    }
  }

  /**
   * 효비 X자 5연 번개 발톱 · 황금 호랑이 포효 문양 & 5단계 옥마패 관통 검기 오버레이 렌더링
   */
  renderEffects(ctx) {
    const suppressVfx = Boolean(this.game.combat?.suppressVfx);
    if (suppressVfx) return;

    // 1. 효비 황금 번개 발톱 X자 교차 5연 할퀴기 궤적
    for (const ce of this.clawEffects) {
      const alpha = Math.max(0, ce.life / ce.maxLife);
      const t = 1 - alpha;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ce.x, ce.y);
      ctx.rotate(ce.angle);
      ctx.lineCap = "round";
      ctx.shadowColor = "#FFD166";
      ctx.shadowBlur = 18;

      // 1차 대각 3연 발톱
      for (let k = -1; k <= 1; k++) {
        ctx.strokeStyle = k === 0 ? "#FFFFFF" : "#FFD166";
        ctx.lineWidth = (k === 0 ? 5.2 : 3.8) * alpha;
        ctx.beginPath();
        ctx.moveTo(-40, k * 14 - 14);
        ctx.quadraticCurveTo(0, k * 14 - 2, 42 * (0.65 + t * 0.35), k * 14 + 14);
        ctx.stroke();
      }
      // 2차 X자 교차 역방향 2연 발톱 (총 5연 할퀴기)
      for (const k of [-0.65, 0.65]) {
        ctx.strokeStyle = "#FFF3C4";
        ctx.lineWidth = 3.6 * alpha;
        ctx.beginPath();
        ctx.moveTo(-36, k * 16 + 16);
        ctx.quadraticCurveTo(0, k * 16 + 2, 40 * (0.65 + t * 0.35), k * 16 - 16);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. 효비 범바위 뇌전 포효 시 머리 위 황금 호랑이 영혼 포효 문양
    for (const re of this.roarEmblems) {
      const p = 1 - re.life / re.maxLife;
      const alpha = Math.max(0, 1 - p);
      const sc = 0.72 + p * 0.75;
      ctx.save();
      ctx.translate(re.x, re.y - p * 18);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha * 0.88;
      ctx.shadowColor = "#FFD166";
      ctx.shadowBlur = 22;

      // 외곽 황금 포효 링
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.stroke();

      // 범바위 호랑이 왕(王)자 영혼 문양 + 8방 번개 가시
      ctx.strokeStyle = "#FFF8E1";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + p * 0.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
        ctx.lineTo(Math.cos(a) * 52, Math.sin(a) * 52);
        ctx.stroke();
      }

      ctx.fillStyle = "#FFD166";
      ctx.font = '900 28px "Gungsuh", "궁서", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("虎", 0, 2);
      ctx.restore();
    }

    // 5단계 옥마패 3타 추가 관통 검기
    for (const pw of this.piercingWaves) {
      const alpha = Math.min(1, (pw.life / pw.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pw.x, pw.y);
      ctx.rotate(pw.angle);
      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 18;

      ctx.strokeStyle = "#38E4AE";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(-14, 0, 38, -0.85, 0.85);
      ctx.stroke();

      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-12, 0, 38, -0.7, 0.7);
      ctx.stroke();
      ctx.restore();
    }
  }
}
