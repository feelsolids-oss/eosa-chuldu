import {
  GUARDIAN_SPECS,
  getMapaeSpec,
  ensureGuardianSaveState,
  computeAmhaengResonance
} from "../systems/GuardianSystem.js";
import {
  getEquippedGearBonuses,
  ensureEquipmentSaveState
} from "../systems/EquipmentSystem.js";
import {
  getTowerPassiveBonuses
} from "../systems/TowerAndEventSystem.js";

export const HERO_CONFIG = {
  id: "amhaeng_eosa",
  displayName: "야행어사",
  tier: 1, // 1~5단계 승급 (목마패 -> 1마패 -> 3마패 -> 5마패 -> 옥마패)

  // 기본 전투 스탯 (레벨·장비·특산물 도감 보너스 합산 전 베이스)
  baseStats: {
    maxHp: 500,
    atk: 45,
    atkSpeed: 1.2,      // 초당 공격 횟수
    moveSpeed: 180,     // px/sec
    critRate: 0.10,     // 10%
    critDamage: 1.5,    // 150%
    accuracy: 100,      // 도깨비불 회피 파훼용 명중 수치
    potionThreshold: 0.5 // HP 50% 이하 시 홍삼 회복제 자동 사용
  },

  // 판정 및 평타 3연격 세팅
  combat: {
    hurtboxRadius: 14,
    detectRange: 360,
    comboSteps: [
      { step: 1, range: 90, arcDeg: 120, dmgMult: 1.0, maxTargets: 5, knockback: 8 },
      { step: 2, range: 95, arcDeg: 120, dmgMult: 1.1, maxTargets: 5, knockback: 8 },
      { step: 3, range: 115, arcDeg: 140, dmgMult: 1.4, maxTargets: 7, knockback: 14, spawnTalismans: 2 }
    ]
  },

  // 고유 궁극기: 마패 게이지 & 어사출두 피버
  mapaeSystem: {
    maxGauge: 100,
    gainPerHit: 1.5,
    gainPerKill: 5,
    autoCast: true,
    feverDurationSec: 10,
    feverBuffs: { atkSpeedMult: 1.5, moveSpeedMult: 1.3, summonGuardianId: "hipmang_spirit" }
  },

  // 6레이어 분리형 에셋 경로 (WebP 기준)
  visualLayers: {
    aura: "assets/hero/aura_tier1.webp",
    cloak: "assets/hero/cloak_tier1.webp",
    body: "assets/hero/body_tier1.webp",
    mapae: "assets/hero/mapae_wood.webp",
    weapon: "assets/hero/sword_saingeom_01.webp",
    palette: { primary: "#1B263B", accent: "#D94E34", vfx: "#38E4AE", ult: "#FFD166" }
  }
};

export const MAPAE_TIERS = [
  { tier: 1, name: "목마패", horses: 0, atkMult: 1.00, hpMult: 1.00, accBonus: 0, goldCost: 0, soulCost: 0, auraColor: "#38E4AE" },
  { tier: 2, name: "일마패", horses: 1, atkMult: 1.22, hpMult: 1.20, accBonus: 10, goldCost: 1200, soulCost: 25, auraColor: "#4CC9F0" },
  { tier: 3, name: "삼마패", horses: 3, atkMult: 1.50, hpMult: 1.45, accBonus: 22, goldCost: 4200, soulCost: 80, auraColor: "#FFD166" },
  { tier: 4, name: "오마패", horses: 5, atkMult: 1.85, hpMult: 1.75, accBonus: 36, goldCost: 12000, soulCost: 200, auraColor: "#FF9F1C" },
  { tier: 5, name: "옥마패", horses: 7, atkMult: 2.35, hpMult: 2.20, accBonus: 55, goldCost: 30000, soulCost: 450, auraColor: "#A8FFDB" }
];

export const HERO_SKILLS = [
  {
    id: "crescent",
    name: "청염 반월참",
    cooldown: 5.0,
    dmgMult: 2.5,
    range: 175,
    arcDeg: 165,
    knockback: 22,
    desc: "전방 넓은 부채꼴 범위에 250% 청염 검기를 폭발시킵니다."
  },
  {
    id: "talisman",
    name: "오방 부적진",
    cooldown: 8.0,
    dmgMult: 1.45,
    maxTargets: 6,
    range: 340,
    desc: "주변 적 최대 6기에게 추적 오방 부적을 연속 사출합니다."
  },
  {
    id: "thunder",
    name: "천벌 사인뢰",
    cooldown: 12.0,
    dmgMult: 2.8,
    maxTargets: 8,
    range: 300,
    stunSec: 1.5,
    desc: "범위 내 적 머리 위에 황금 벼락을 낙하시켜 280% 피해와 1.5초 기절을 부여합니다."
  }
];

export const UPGRADE_DEFS = [
  {
    id: "atk",
    name: "사인검 검기 단련",
    emoji: "🗡️",
    desc: "기본 공격력이 레벨당 +6 증가합니다.",
    perLevel: 6,
    unit: "공격력",
    baseGold: 90,
    goldGrowth: 1.24,
    soulEvery: 5
  },
  {
    id: "maxHp",
    name: "홍삼 단전 호흡",
    emoji: "❤️",
    desc: "최대 체력이 레벨당 +65 증가합니다.",
    perLevel: 65,
    unit: "최대체력",
    baseGold: 80,
    goldGrowth: 1.22,
    soulEvery: 5
  },
  {
    id: "accuracy",
    name: "심안(心眼) 명중 수련",
    emoji: "🎯",
    desc: "도깨비 회피를 꿰뚫는 명중이 레벨당 +4 증가합니다.",
    perLevel: 4,
    unit: "명중",
    baseGold: 110,
    goldGrowth: 1.26,
    soulEvery: 4
  },
  {
    id: "crit",
    name: "어사 급소 베기",
    emoji: "💥",
    desc: "치명타 확률 +1.2%, 치명타 피해 +4% 증가합니다.",
    perLevel: 1.2,
    unit: "치명타%",
    baseGold: 140,
    goldGrowth: 1.28,
    soulEvery: 3,
    maxLevel: 30
  },
  {
    id: "agility",
    name: "야행 축지 경공",
    emoji: "💨",
    desc: "공격속도 +0.04/s, 이동속도 +4 증가합니다.",
    perLevel: 0.04,
    unit: "공속",
    baseGold: 150,
    goldGrowth: 1.30,
    soulEvery: 3,
    maxLevel: 25
  }
];

export function getUpgradeCost(def, currentLv) {
  const gold = Math.floor(def.baseGold * Math.pow(def.goldGrowth, currentLv));
  const soul = currentLv > 0 && (currentLv + 1) % def.soulEvery === 0
    ? Math.max(1, Math.floor((currentLv + 1) / def.soulEvery) * 3)
    : 0;
  return { gold, soul };
}

export function getExpRequired(level) {
  return Math.floor(85 * Math.pow(1.26, level - 1));
}

// 도감 ★1~★5 단련 배율 및 총성(總星) 공명 헬퍼
export const CODEX_STAR_MAX = 5;
export const CODEX_STAR_MULTS = [0, 1.0, 1.35, 1.75, 2.20, 2.75];

export function getCodexStarMult(star) {
  const s = Math.max(0, Math.min(CODEX_STAR_MAX, Number(star) || 0));
  return CODEX_STAR_MULTS[s] || 0;
}

export function getCodexStarUpgradeCost(item, itemIndex, currentStar) {
  const s = Math.max(1, Math.min(CODEX_STAR_MAX - 1, Number(currentStar) || 1));
  return {
    reqItems: (item.reqCount || 1) * (s + 1),
    reqGold: (450 + itemIndex * 250) * s
  };
}

export function getCodexResonanceSummary(saveState, codexItems) {
  const regMap = saveState.codexRegistered || {};
  const starMap = saveState.codexStars || {};
  let totalStars = 0;
  for (const item of codexItems) {
    if (regMap[item.id]) {
      totalStars += Math.max(1, Math.min(CODEX_STAR_MAX, Number(starMap[item.id]) || 1));
    }
  }
  const maxStars = codexItems.length * CODEX_STAR_MAX;
  const milestone = Math.floor(totalStars / 10);
  const nextMilestone = Math.min(maxStars, (milestone + 1) * 10);
  const remainToNext = totalStars >= maxStars ? 0 : Math.max(0, nextMilestone - totalStars);
  return {
    totalStars,
    maxStars,
    milestone,
    nextMilestone,
    remainToNext,
    accBonus: 4 * milestone,
    atkBonus: 12 * milestone,
    bossDmgBonus: Number((0.03 * milestone).toFixed(4))
  };
}

/**
 * 진안·전주 권역 돌파 및 도감·보스 공략에 따른 [지역 기행 공로 & 특산물 기운] 영구 보너스
 */
export function getTravelMeritBonuses(saveState, codexItems = []) {
  const clearedZones = Math.max(1, (saveState.unlockedStageIndex || 0) + 1);
  const bossKills = saveState.bossKills || {};
  const uniqueBosses = Object.keys(bossKills).filter((k) => (bossKills[k] || 0) > 0).length;
  const regCount = Object.values(saveState.codexRegistered || {}).filter(Boolean).length;

  let title = "초임 암행어사";
  if (clearedZones >= 18) title = "팔도 암행 대어사";
  else if (clearedZones >= 15) title = "전라 감영 도어사";
  else if (clearedZones >= 10) title = "마이산 수호어사";
  else if (clearedZones >= 5) title = "진안 순찰어사";

  const atk = clearedZones * 18 + uniqueBosses * 25;
  const def = clearedZones * 4 + uniqueBosses * 6;
  const maxHp = clearedZones * 140 + uniqueBosses * 200;
  const goldGainMult = Number((clearedZones * 0.02 + regCount * 0.01).toFixed(4));
  const soulGainMult = Number((clearedZones * 0.02 + uniqueBosses * 0.015).toFixed(4));

  return {
    title,
    clearedZones,
    uniqueBosses,
    regCount,
    atk,
    def,
    maxHp,
    goldGainMult,
    soulGainMult
  };
}

/**
 * 최종 유효 스탯 합산 공식 (베이스 + 레벨 + 단련 + 도감 + 마패 5단계 + 수호령 + 장착 장비 4부위×슬롯강화 + 주막 음식 + 피버)
 */
export function getEffectiveStats(saveState, codexItems, isFever = false, activeBuffs = {}, accDebuff = 0) {
  ensureGuardianSaveState(saveState);
  ensureEquipmentSaveState(saveState);
  const base = HERO_CONFIG.baseStats;
  const lv = saveState.level || 1;
  const upg = saveState.upgrades || {};

  // 마패 5단계 승급 스펙
  const mapaeSpec = getMapaeSpec(saveState.tier || 1);
  const mb = mapaeSpec.bonuses;

  // 장착 수호령 패시브 & 레벨·각성 보너스 + 도술 승급 기초 공격력 + 암행 공명 + 기행 공로
  const eqId = saveState.guardians.equippedId || "guardian_hipmang";
  const gSpec = GUARDIAN_SPECS[eqId] || GUARDIAN_SPECS.guardian_hipmang;
  const gLv = saveState.guardians.levels[eqId] || 1;
  const gPassive = gSpec.passive;
  const totalGuardAwk =
    (saveState.guardians.awakening?.guardian_hipmang || 0) +
    (saveState.guardians.awakening?.guardian_hyobi || 0);
  const guardianLvAtk = (gLv - 1) * 5 + totalGuardAwk * 28;
  const guardianAwkHp = totalGuardAwk * 120;

  const skLv = saveState.skillLevels || { crescent: 1, talisman: 1, thunder: 1 };
  const skillLvAtk = ((skLv.crescent || 1) - 1 + (skLv.talisman || 1) - 1 + (skLv.thunder || 1) - 1) * 12;

  const amhaengResonance = computeAmhaengResonance(saveState);
  const travelMerit = getTravelMeritBonuses(saveState, codexItems);

  // 장착 장비 4부위 스탯 × 슬롯 강화 배율(+1당 주스탯 +8%) + 세트 시너지 합산 & 마이산 봉인탑 영구 각인 패시브
  const gear = getEquippedGearBonuses(saveState);
  const towerPassive = getTowerPassiveBonuses(saveState);

  // 도감 영구 합산 보너스 (★1~★5 단련 배율 + 10성 단위 총성 공명 보너스)
  let codexAtk = 0;
  let codexHp = 0;
  let codexAcc = 0;
  let codexCrit = 0;
  let codexDef = 0;
  const regMap = saveState.codexRegistered || {};
  const starMap = saveState.codexStars || {};
  for (const item of codexItems) {
    if (regMap[item.id]) {
      const star = Math.max(1, Math.min(CODEX_STAR_MAX, Number(starMap[item.id]) || 1));
      const sm = getCodexStarMult(star);
      const b = item.bonuses || {};
      const baseAtk = b.atk || (item.statType === "atk" ? item.bonusValue || 0 : 0);
      const baseHp = b.maxHp || (item.statType === "maxHp" ? item.bonusValue || 0 : 0);
      const baseAcc = b.accuracy || (item.statType === "accuracy" ? item.bonusValue || 0 : 0);
      codexAtk += Math.round(baseAtk * sm);
      codexHp += Math.round(baseHp * sm);
      codexAcc += Math.round(baseAcc * sm);
      codexCrit += (b.critRate || 0) * sm;
      codexDef += Math.round((b.def || 0) * sm);
    }
  }
  const codexResonance = getCodexResonanceSummary(saveState, codexItems);
  codexAcc += codexResonance.accBonus;
  codexAtk += codexResonance.atkBonus;

  // 레벨 성장치
  const lvAtk = (lv - 1) * 4;
  const lvHp = (lv - 1) * 38;
  const lvAcc = Math.floor((lv - 1) * 1.5);

  // 강화 성장치
  const upgAtk = (upg.atk || 0) * 6;
  const upgHp = (upg.maxHp || 0) * 65;
  const upgAcc = (upg.accuracy || 0) * 4;
  const upgCritRate = (upg.crit || 0) * 0.012;
  const upgCritDmg = (upg.crit || 0) * 0.04;
  const upgAtkSpd = (upg.agility || 0) * 0.04;
  const upgMoveSpd = (upg.agility || 0) * 4;

  // 주막 음식 버프
  const foodAcc = (activeBuffs.buckwheat_jelly || 0) > 0 ? 15 : 0;
  const foodAtkMult = (activeBuffs.seongsu_makgeolli || 0) > 0 ? 1.20 : 1.0;
  const foodAspdMult = (activeBuffs.black_ginseng_tea || 0) > 0 ? 1.20 : 1.0;

  // 피버 버프
  const feverAspdMult = isFever ? HERO_CONFIG.mapaeSystem.feverBuffs.atkSpeedMult : 1.0;
  const feverMoveMult = isFever ? HERO_CONFIG.mapaeSystem.feverBuffs.moveSpeedMult : 1.0;

  const rawHp = base.maxHp + lvHp + upgHp + codexHp + gear.maxHp + towerPassive.maxHp + guardianAwkHp + travelMerit.maxHp;
  const maxHp = Math.round(rawHp * (1 + amhaengResonance.hpMult));
  const rawAtk = base.atk + lvAtk + upgAtk + codexAtk + mb.atkFlat + guardianLvAtk + skillLvAtk + gear.atk + towerPassive.atk + travelMerit.atk;
  const atk = Math.round(rawAtk * (1 + gPassive.atkMult + amhaengResonance.atkMult) * foodAtkMult);

  const accuracy = Math.max(
    10,
    Math.round(
      base.accuracy + lvAcc + upgAcc + codexAcc + mb.accFlat + gPassive.accFlat + gear.accuracy + towerPassive.accuracy + amhaengResonance.accFlat + foodAcc - (accDebuff || 0)
    )
  );

  const atkSpeed = Number(
    ((base.atkSpeed + upgAtkSpd) * (1 + mb.aspdAddPct + gPassive.atkSpdMult + gear.atkSpeedMult) * foodAspdMult * feverAspdMult).toFixed(2)
  );
  const moveSpeed = Math.round((base.moveSpeed + upgMoveSpd) * (1 + gPassive.moveSpdMult) * feverMoveMult);
  const critRate = Math.min(
    0.88,
    Number((base.critRate + upgCritRate + codexCrit + mb.critRateAdd + gPassive.critRateAdd + gear.critRateAdd).toFixed(3))
  );
  const critDamage = Number((base.critDamage + upgCritDmg + mb.critDmgAdd + gear.critDmgAdd + amhaengResonance.critDmgAdd).toFixed(2));
  const def = codexDef + gear.def + travelMerit.def;
  const bossDmgMult = Number(((gear.bossDmgMult || 0) + codexResonance.bossDmgBonus + towerPassive.bossDmgMult).toFixed(4));
  const goldGainMult = Number(((gear.goldGainMult || 0) + travelMerit.goldGainMult).toFixed(4));
  const soulGainMult = Number((travelMerit.soulGainMult || 0).toFixed(4));
  const skillCdMult = Math.min(0.35, Number((gear.skillCdMult || 0).toFixed(4)));

  const combatPower = Math.round(
    atk * 8.5 * atkSpeed * (1 + critRate * (critDamage - 1)) +
    maxHp * 0.42 +
    accuracy * 3.2 +
    def * 12 +
    bossDmgMult * 1200 +
    skillCdMult * 1800 +
    goldGainMult * 400
  );

  return {
    maxHp,
    atk,
    atkSpeed,
    moveSpeed,
    critRate,
    critDamage,
    accuracy,
    def,
    bossDmgMult,
    goldGainMult,
    soulGainMult,
    skillCdMult,
    skillLevels: { ...skLv },
    amhaengResonance,
    travelMerit,
    combatPower,
    comboRangeMult: mb.comboRangeMult || 1.0,
    piercingWave3rd: Boolean(mb.piercingWave3rd),
    slashColor: mapaeSpec.slashColor || "#38E4AE",
    slash3rdColor: mapaeSpec.slash3rdColor || "#FFD166",
    tierInfo: {
      tier: mapaeSpec.tier,
      name: mapaeSpec.name,
      badgeText: mapaeSpec.badgeText
    },
    guardianSpec: gSpec,
    gearBonuses: gear,
    towerPassive,
    codexResonance,
    codexBonuses: { atk: codexAtk, maxHp: codexHp, accuracy: codexAcc, critRate: codexCrit, def: codexDef }
  };
}

export const computeHeroStats = getEffectiveStats;
