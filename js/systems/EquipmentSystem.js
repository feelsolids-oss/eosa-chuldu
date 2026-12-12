/**
 * '어나더던전' 스타일 4부위 장비 드랍 · 영웅/전설 빛기둥(Loot Beam) · 자동 장착/분해 · 슬롯 계승 강화(+0~+20) 시스템
 */

export const MAX_EQUIP_TIER = 6;

export const EQUIP_TIER_LABELS = {
  1: "T1 초임",
  2: "T2 순찰",
  3: "T3 정예",
  4: "T4 고원",
  5: "T5 어사 정예",
  6: "T6 왕실 신기"
};

export const EQUIP_FORGE_RECIPES = {
  5: {
    tier: 5,
    title: "📦 T5 어사 정예 무구함 제작",
    desc: "희귀~전설 T5 어사 정예 장비 1종 즉시 단조",
    stones: 32,
    soul: 22,
    gold: 16000,
    reqStageIdx: 4 // 1-5 도달 시 해금
  },
  6: {
    tier: 6,
    title: "👑 T6 왕실 암행 신기 단조",
    desc: "영웅~전설 T6 왕실 암행 신기 1종 확정 단조",
    stones: 75,
    soul: 55,
    gold: 48000,
    reqStageIdx: 14 // 제1장 3-5 도달(또는 제2장 진입) 시 해금
  }
};

export const EQUIP_SLOTS = {
  weapon: {
    id: "weapon",
    label: "무기",
    subLabel: "사인검류",
    emoji: "🗡️",
    primaryStat: "atk",
    primaryLabel: "공격력",
    namesByTier: [
      "수련 사인검",
      "청강 사인검",
      "용담 흑린검",
      "운일암 파천검",
      "어사 정예 금척 사인검",
      "왕실 암행 천명 신검"
    ]
  },
  armor: {
    id: "armor",
    label: "의복",
    subLabel: "어사 도포류",
    emoji: "🥋",
    primaryStat: "maxHp",
    primaryLabel: "최대 체력",
    namesByTier: [
      "무명 야행 도포",
      "삼나무 청람 도포",
      "수몰 비단 전포",
      "벼랑 운문 어사포",
      "어사 정예 일월오봉 도포",
      "왕실 암행 봉황 어사포"
    ]
  },
  hat: {
    id: "hat",
    label: "관모",
    subLabel: "흑립·어사화류",
    emoji: "🎩",
    primaryStat: "accuracy",
    primaryLabel: "명중",
    namesByTier: [
      "대나무 흑립",
      "청옥 갓끈 흑립",
      "백년 심안 흑립",
      "금화 어사화 관모",
      "어사 정예 마이산 옥립",
      "왕실 암행 어사화 신관"
    ]
  },
  accessory: {
    id: "accessory",
    label: "장신구",
    subLabel: "오방 노리개류",
    emoji: "📿",
    primaryStat: "critRatePct",
    primaryLabel: "치명타 확률",
    namesByTier: [
      "매듭 호패 노리개",
      "자수정 술띠 노리개",
      "흑린 여의주 패물",
      "금두꺼비 봉인 패",
      "어사 정예 오방 태극패",
      "왕실 암행 옥새 호패"
    ]
  }
};

export const EQUIP_SLOT_ORDER = ["weapon", "armor", "hat", "accessory"];

export const EQUIP_RARITIES = {
  common: {
    id: "common",
    name: "일반",
    color: "#E2E8F0",
    mult: 1.0,
    beam: false,
    stoneYield: 1,
    goldYield: 18
  },
  rare: {
    id: "rare",
    name: "희귀",
    color: "#38E4AE",
    mult: 1.32,
    beam: false,
    stoneYield: 2,
    goldYield: 42
  },
  epic: {
    id: "epic",
    name: "영웅",
    color: "#C77DFF",
    mult: 1.75,
    beam: true,
    stoneYield: 5,
    goldYield: 110
  },
  legendary: {
    id: "legendary",
    name: "전설",
    color: "#FFD166",
    mult: 2.35,
    beam: true,
    stoneYield: 12,
    goldYield: 260
  }
};

export const SLOT_ENHANCE_MAX = 30;
export const SLOT_ENHANCE_PER_LV = 0.08; // +1당 주스탯 +8% 증폭
export const MAX_EQUIP_INVENTORY = 24;

// 랜덤 각인(부옵션) 6종 풀 (동일 아이템 내 중복 금지)
export const SUBSTAT_DEFS = {
  accuracy: {
    key: "accuracy",
    label: "명중",
    suffix: "",
    decimals: 0,
    minBase: 3,
    maxBase: 18,
    scoreWeight: 7.5
  },
  critRatePct: {
    key: "critRatePct",
    label: "치명타 확률",
    suffix: "%",
    decimals: 1,
    minBase: 1.0,
    maxBase: 5.5,
    scoreWeight: 24
  },
  critDmgPct: {
    key: "critDmgPct",
    label: "치명타 피해",
    suffix: "%",
    decimals: 1,
    minBase: 5.0,
    maxBase: 28.0,
    scoreWeight: 6.5
  },
  bossDmgPct: {
    key: "bossDmgPct",
    label: "수괴 추가 피해",
    suffix: "%",
    decimals: 1,
    minBase: 4.0,
    maxBase: 22.0,
    scoreWeight: 9.0
  },
  goldGainPct: {
    key: "goldGainPct",
    label: "엽전 획득량",
    suffix: "%",
    decimals: 1,
    minBase: 4.0,
    maxBase: 24.0,
    scoreWeight: 4.5
  },
  atkSpeedPct: {
    key: "atkSpeedPct",
    label: "공격 속도",
    suffix: "%",
    decimals: 1,
    minBase: 1.5,
    maxBase: 8.5,
    scoreWeight: 16.0
  },
  skillCdPct: {
    key: "skillCdPct",
    label: "도술 쿨타임 감소",
    suffix: "%",
    decimals: 1,
    minBase: 2.0,
    maxBase: 10.0,
    scoreWeight: 18.0
  }
};

export const SUBSTAT_KEYS = Object.keys(SUBSTAT_DEFS);

export const RARITY_SUBSTAT_COUNT = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3
};

const RARITY_SUBSTAT_SCALE = {
  common: 0.45,
  rare: 0.62,
  epic: 0.80,
  legendary: 1.0
};

export function getSubStatRangeForItem(def, tier = 1, rarityKey = "rare") {
  const t = Math.max(1, Math.min(MAX_EQUIP_TIER, Number(tier) || 1));
  // T1~T4 기본 곡선 + T5(어사 정예 +18%) / T6(왕실 신기 +38%) 상위 파밍 상한 확장
  let tierFactor = 0.48 + ((Math.min(4, t) - 1) / 3) * 0.44;
  if (t === 5) tierFactor = 1.18;
  else if (t >= 6) tierFactor = 1.38;
  const rarityFactor = RARITY_SUBSTAT_SCALE[rarityKey] || 0.62;
  const scale = tierFactor * rarityFactor;

  const span = def.maxBase - def.minBase;
  const maxVal = def.minBase + span * scale;
  const minVal = Math.max(def.minBase * 0.85, maxVal * 0.48);
  return {
    min: def.decimals === 0 ? Math.max(def.minBase, Math.floor(minVal)) : Number(Math.max(def.minBase, minVal).toFixed(1)),
    max: def.decimals === 0 ? Math.max(def.minBase + 1, Math.round(maxVal)) : Number(Math.max(def.minBase + 0.5, maxVal).toFixed(1))
  };
}

export function rollSingleSubStat(key, tier, rarityKey, minRatio = 0) {
  const def = SUBSTAT_DEFS[key];
  const range = getSubStatRangeForItem(def, tier, rarityKey);
  const ratio = minRatio + Math.random() * (1 - minRatio);
  const raw = range.min + (range.max - range.min) * ratio;
  const value = def.decimals === 0 ? Math.round(raw) : Number(raw.toFixed(1));
  const pctOfMax = range.max > 0 ? value / range.max : 0;
  let grade = "normal";
  if (pctOfMax >= 0.88) grade = "max";
  else if (pctOfMax >= 0.60) grade = "high";

  return {
    key,
    value,
    grade,
    locked: false
  };
}

export function rollSubStatsForItem(tier, rarityKey, keptLocked = [], isReforge = false) {
  const targetCount = RARITY_SUBSTAT_COUNT[rarityKey] || 0;
  if (targetCount <= 0) return [];

  const usedKeys = new Set(keptLocked.map((s) => s.key));
  const result = keptLocked.map((s) => ({ ...s }));
  let guaranteedHighDone = false;

  while (result.length < targetCount) {
    const candidates = SUBSTAT_KEYS.filter((k) => !usedKeys.has(k));
    if (candidates.length === 0) break;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    usedKeys.add(pick);
    // T5/T6 재연마 시 최소 1줄은 상위 55% 이상 수치 보장(파밍/재연마 효율 개선)
    const minRatio = isReforge && Number(tier) >= 5 && !guaranteedHighDone ? 0.55 : (isReforge ? 0.20 : 0);
    guaranteedHighDone = true;
    result.push(rollSingleSubStat(pick, tier, rarityKey, minRatio));
  }
  return result;
}

export function getReforgeCost(tier = 1, lockedCount = 0) {
  const t = Math.max(1, Math.min(MAX_EQUIP_TIER, Number(tier) || 1));
  const mult = 1 + Math.max(0, Number(lockedCount) || 0);
  return {
    stones: 4 * t * mult,
    soul: 2 * t * mult,
    gold: 300 * t * mult
  };
}

export function formatSubStatEntry(sub) {
  const def = SUBSTAT_DEFS[sub.key];
  if (!def) return { text: "", badge: "", color: "#cbd5e1", grade: "normal" };
  const valStr = def.decimals > 0 ? Number(sub.value).toFixed(def.decimals) : String(Math.round(sub.value));
  const badge = sub.grade === "max" ? "[극]" : sub.grade === "high" ? "[상]" : "";
  const color = sub.grade === "max" ? "#FFD166" : sub.grade === "high" ? "#38E4AE" : "#cbd5e1";
  return {
    text: `${def.label} +${valStr}${def.suffix}`,
    badge,
    color,
    grade: sub.grade || "normal"
  };
}

export function getSlotEnhanceCost(currentLv) {
  const stones = Math.floor(3 + currentLv * 2.5 + Math.pow(currentLv, 1.35));
  const gold = Math.floor(150 * Math.pow(1.27, currentLv));
  return { stones, gold };
}

function migrateItemSubStats(item) {
  if (!item || typeof item !== "object") return;
  if (!Array.isArray(item.subStats)) {
    item.subStats = rollSubStatsForItem(item.tier || 1, item.rarity || "common");
    item.score = computeItemScore(item);
  }
  if (typeof item.protected !== "boolean") {
    item.protected = item.subStats.some((s) => s.locked);
  }
}

export function ensureEquipmentSaveState(saveState) {
  if (!saveState.equipment || typeof saveState.equipment !== "object") {
    saveState.equipment = {};
  }
  const eq = saveState.equipment;
  if (typeof eq.enhanceStones !== "number") eq.enhanceStones = 6;
  if (typeof eq.autoEquipBest !== "boolean") eq.autoEquipBest = true;
  if (typeof eq.autoDismantleLower !== "boolean") eq.autoDismantleLower = true;
  if (typeof eq.nextUid !== "number") eq.nextUid = 1;

  if (!eq.slotLevels || typeof eq.slotLevels !== "object") {
    eq.slotLevels = { weapon: 0, armor: 0, hat: 0, accessory: 0 };
  } else {
    for (const s of EQUIP_SLOT_ORDER) {
      eq.slotLevels[s] = Math.max(0, Math.min(SLOT_ENHANCE_MAX, Number(eq.slotLevels[s]) || 0));
    }
  }

  if (!eq.equipped || typeof eq.equipped !== "object") {
    eq.equipped = { weapon: null, armor: null, hat: null, accessory: null };
  }
  if (!Array.isArray(eq.inventory)) {
    eq.inventory = [];
  }

  // 기존 세이브 호환 마이그레이션: 부옵션 배열이 없는 장비에 자동 각인 생성 및 점수 재계산
  for (const s of EQUIP_SLOT_ORDER) {
    if (eq.equipped[s]) migrateItemSubStats(eq.equipped[s]);
  }
  for (const it of eq.inventory) {
    migrateItemSubStats(it);
  }

  return saveState;
}

/**
 * 장비 1개의 고유 전투력 점수 계산 (기본 스탯 + 랜덤 부옵션 합산)
 */
export function computeItemScore(item) {
  if (!item || !item.stats) return 0;
  const s = item.stats;
  let score =
    (s.atk || 0) * 9.5 +
    (s.atkSpeedPct || 0) * 16 +
    (s.maxHp || 0) * 0.48 +
    (s.def || 0) * 14 +
    (s.accuracy || 0) * 7.5 +
    (s.critRatePct || 0) * 24 +
    (s.critDmgPct || 0) * 6.5;

  if (Array.isArray(item.subStats)) {
    for (const sub of item.subStats) {
      const def = SUBSTAT_DEFS[sub.key];
      if (def) {
        score += (Number(sub.value) || 0) * def.scoreWeight;
      }
    }
  }
  return Math.round(score);
}

/**
 * 장착 중인 4부위 장비 스탯 × 슬롯 강화 배율(+1당 주스탯 +8%) + 랜덤 각인(부옵션) 합산 반환
 */
export function getEquippedGearBonuses(saveState) {
  ensureEquipmentSaveState(saveState);
  const eq = saveState.equipment;
  const totals = {
    atk: 0,
    atkSpeedMult: 0,
    maxHp: 0,
    def: 0,
    accuracy: 0,
    critRateAdd: 0,
    critDmgAdd: 0,
    bossDmgMult: 0,
    goldGainMult: 0,
    skillCdMult: 0
  };

  for (const slotId of EQUIP_SLOT_ORDER) {
    const item = eq.equipped[slotId];
    if (!item || !item.stats) continue;

    const slotLv = eq.slotLevels[slotId] || 0;
    const mainMult = 1 + slotLv * SLOT_ENHANCE_PER_LV;
    const primaryKey = EQUIP_SLOTS[slotId].primaryStat;
    const st = item.stats;

    const getVal = (k) => {
      const raw = st[k] || 0;
      return k === primaryKey ? raw * mainMult : raw;
    };

    totals.atk += Math.round(getVal("atk"));
    totals.atkSpeedMult += getVal("atkSpeedPct") / 100;
    totals.maxHp += Math.round(getVal("maxHp"));
    totals.def += Math.round(getVal("def"));
    totals.accuracy += Math.round(getVal("accuracy"));
    totals.critRateAdd += getVal("critRatePct") / 100;
    totals.critDmgAdd += getVal("critDmgPct") / 100;

    if (Array.isArray(item.subStats)) {
      for (const sub of item.subStats) {
        const val = Number(sub.value) || 0;
        if (sub.key === "accuracy") totals.accuracy += Math.round(val);
        else if (sub.key === "atkSpeedPct") totals.atkSpeedMult += val / 100;
        else if (sub.key === "critRatePct") totals.critRateAdd += val / 100;
        else if (sub.key === "critDmgPct") totals.critDmgAdd += val / 100;
        else if (sub.key === "bossDmgPct") totals.bossDmgMult += val / 100;
        else if (sub.key === "goldGainPct") totals.goldGainMult += val / 100;
        else if (sub.key === "skillCdPct") totals.skillCdMult += val / 100;
      }
    }
  }

  totals.skillCdMult = Math.min(0.35, Number(totals.skillCdMult.toFixed(4)));
  totals.bossDmgMult = Number(totals.bossDmgMult.toFixed(4));
  totals.goldGainMult = Number(totals.goldGainMult.toFixed(4));

  // 4부위 착용 세트/조합 시너지 반영
  const synergy = getEquipmentSetSynergy(saveState);
  totals.atk = Math.round((totals.atk + synergy.atkFlat) * (1 + synergy.atkPct));
  totals.maxHp += synergy.maxHpFlat;
  totals.def += synergy.defFlat;
  totals.accuracy += synergy.accFlat;
  totals.critRateAdd += synergy.critRateAdd;
  totals.critDmgAdd += synergy.critDmgAdd;
  totals.bossDmgMult = Number((totals.bossDmgMult + synergy.bossDmgMult).toFixed(4));
  totals.setSynergy = synergy;

  return totals;
}

/**
 * 4부위 착용 장비 조합·등급·상위 티어(T5/T6) 세트 시너지 계산
 */
export function getEquipmentSetSynergy(saveState) {
  ensureEquipmentSaveState(saveState);
  const eq = saveState.equipment;
  const items = EQUIP_SLOT_ORDER.map((s) => eq.equipped[s]).filter(Boolean);
  const count = items.length;

  const activeEffects = [];
  let atkPct = 0;
  let atkFlat = 0;
  let maxHpFlat = 0;
  let defFlat = 0;
  let accFlat = 0;
  let critRateAdd = 0;
  let critDmgAdd = 0;
  let bossDmgMult = 0;

  if (count >= 2) {
    atkPct += 0.05;
    defFlat += 8;
    maxHpFlat += 180;
    activeEffects.push("2부위 무장: 공+5% · 방+8 · 체+180");
  }
  if (count >= 4) {
    atkPct += 0.08;
    defFlat += 16;
    maxHpFlat += 380;
    critRateAdd += 0.04;
    critDmgAdd += 0.18;
    activeEffects.push("4부위 완전 무장: 공+8% · 방+16 · 체+380 · 치확+4% · 치피+18%");
  }

  if (count === 4) {
    const allLegend = items.every((it) => it.rarity === "legendary");
    const allEpicUp = items.every((it) => it.rarity === "epic" || it.rarity === "legendary");
    if (allLegend) {
      atkPct += 0.16;
      accFlat += 35;
      critDmgAdd += 0.32;
      activeEffects.push("전부위 전설 공명: 공+16% · 명중+35 · 치피+32%");
    } else if (allEpicUp) {
      atkPct += 0.08;
      accFlat += 18;
      critDmgAdd += 0.15;
      activeEffects.push("전부위 영웅+ 공명: 공+8% · 명중+18 · 치피+15%");
    }

    const allT6 = items.every((it) => (it.tier || 1) >= 6);
    const allT5Up = items.every((it) => (it.tier || 1) >= 5);
    if (allT6) {
      atkPct += 0.25;
      bossDmgMult += 0.22;
      activeEffects.push("T6 왕실 암행 신기 세트: 공+25% · 수괴피해+22%");
    } else if (allT5Up) {
      atkPct += 0.14;
      bossDmgMult += 0.12;
      activeEffects.push("T5+ 어사 정예 세트: 공+14% · 수괴피해+12%");
    }
  }

  return {
    equippedCount: count,
    activeEffects,
    atkPct: Number(atkPct.toFixed(3)),
    atkFlat,
    maxHpFlat,
    defFlat,
    accFlat,
    critRateAdd: Number(critRateAdd.toFixed(3)),
    critDmgAdd: Number(critDmgAdd.toFixed(3)),
    bossDmgMult: Number(bossDmgMult.toFixed(3))
  };
}

/**
 * 착용 중인 4부위 장비의 총 전투력 기여도 및 주요 스탯 요약 산출 (착용창 대시보드용)
 */
export function getEquippedPowerSummary(saveState) {
  const bonuses = getEquippedGearBonuses(saveState);
  const eq = saveState.equipment;
  let equippedCount = 0;
  let totalScore = 0;
  for (const s of EQUIP_SLOT_ORDER) {
    if (eq.equipped[s]) {
      equippedCount += 1;
      totalScore += computeItemScore(eq.equipped[s]);
    }
  }
  const combatPowerContribution = Math.floor(
    bonuses.atk * 4.5 +
    bonuses.maxHp * 0.35 +
    bonuses.accuracy * 12 +
    bonuses.critRateAdd * 800 +
    bonuses.critDmgAdd * 250 +
    bonuses.atkSpeedMult * 420
  );
  return {
    equippedCount,
    totalScore,
    combatPowerContribution,
    bonuses
  };
}

/**
 * 인벤토리 선택 장비 착용 시의 공격력·총 전투력·주요 부옵션 변화량 시뮬레이션 (원본 세이브 불변)
 */
export function simulateEquipSwapDelta(saveState, candidateItem) {
  if (!saveState || !candidateItem) return null;
  ensureEquipmentSaveState(saveState);
  const eq = saveState.equipment;
  const slotId = candidateItem.slot;
  const currentItem = eq.equipped[slotId] || null;

  const before = getEquippedPowerSummary(saveState);
  const simState = {
    ...saveState,
    equipment: {
      ...eq,
      equipped: {
        ...eq.equipped,
        [slotId]: candidateItem
      }
    }
  };
  const after = getEquippedPowerSummary(simState);

  const b0 = before.bonuses;
  const b1 = after.bonuses;
  return {
    slotId,
    slotLv: eq.slotLevels[slotId] || 0,
    currentItem,
    candidateItem,
    cpDelta: after.combatPowerContribution - before.combatPowerContribution,
    scoreDelta: computeItemScore(candidateItem) - (currentItem ? computeItemScore(currentItem) : 0),
    deltas: {
      atk: b1.atk - b0.atk,
      maxHp: b1.maxHp - b0.maxHp,
      def: b1.def - b0.def,
      accuracy: b1.accuracy - b0.accuracy,
      atkSpeedPct: Number(((b1.atkSpeedMult - b0.atkSpeedMult) * 100).toFixed(1)),
      critRatePct: Number(((b1.critRateAdd - b0.critRateAdd) * 100).toFixed(1)),
      critDmgPct: Number(((b1.critDmgAdd - b0.critDmgAdd) * 100).toFixed(1)),
      bossDmgPct: Number(((b1.bossDmgMult - b0.bossDmgMult) * 100).toFixed(1)),
      goldGainPct: Number(((b1.goldGainMult - b0.goldGainMult) * 100).toFixed(1)),
      skillCdPct: Number(((b1.skillCdMult - b0.skillCdMult) * 100).toFixed(1))
    }
  };
}

/**
 * 슬롯 강화 증폭이 반영된 장비 옵션 문자열 배열 생성 (UI 표시용)
 */
export function formatItemStatLines(item, slotLv = 0) {
  if (!item || !item.stats) return [];
  const primaryKey = EQUIP_SLOTS[item.slot].primaryStat;
  const mult = 1 + slotLv * SLOT_ENHANCE_PER_LV;
  const s = item.stats;
  const lines = [];

  const fmt = (key, label, suffix = "", decimals = 0) => {
    const baseVal = s[key];
    if (!baseVal) return;
    const isPrimary = key === primaryKey;
    const finalVal = isPrimary ? baseVal * mult : baseVal;
    const valStr = decimals > 0 ? finalVal.toFixed(decimals) : String(Math.round(finalVal));
    if (isPrimary && slotLv > 0) {
      const baseStr = decimals > 0 ? baseVal.toFixed(decimals) : String(Math.round(baseVal));
      lines.push({ text: `${label} +${valStr}${suffix} (기본 +${baseStr}${suffix})`, isPrimary: true });
    } else {
      lines.push({ text: `${label} +${valStr}${suffix}`, isPrimary });
    }
  };

  fmt("atk", "공격력", "", 0);
  fmt("atkSpeedPct", "공격속도", "%", 1);
  fmt("accuracy", "명중", "", 0);
  fmt("maxHp", "최대 체력", "", 0);
  fmt("def", "방어력", "", 0);
  fmt("critRatePct", "치명타 확률", "%", 1);
  fmt("critDmgPct", "치명타 피해", "%", 1);
  return lines;
}

export class EquipmentSystem {
  constructor(game) {
    this.game = game;
    ensureEquipmentSaveState(this.game.state);

    // 필드 드랍 장비 오브젝트 (영웅/전설 수직 빛기둥 + 자석 루팅)
    this.fieldDrops = [];
  }

  clearFieldDrops() {
    this.fieldDrops.length = 0;
  }

  /**
   * 몬스터 처치 시 사냥터 티어(T1~T6) 및 보스 여부에 따른 장비 드랍 판정
   * - 제1장(0~14): T1~T5 드랍 / 제2장 전주·완주 감영(15~19): T5(어사 정예) & T6(왕실 암행 신기) 상위 드랍
   */
  onMonsterKilled(monster) {
    if (this.game.inDungeon) return; // 일일 엽전 금고는 엽전 집중 파밍 구역

    const stageIdx = this.game.state.stageIndex || 0;
    let tier;
    if (stageIdx >= 15) {
      // 제2장 전주·완주 감영: 2-1~2-2는 T5 중심(보스 40% T6), 2-3~2-5는 T6 확률 대폭 상승
      const ch2Step = stageIdx - 15; // 0..4
      const t6Chance = monster.isBoss ? Math.min(0.92, 0.42 + ch2Step * 0.14) : Math.min(0.55, 0.14 + ch2Step * 0.10);
      tier = Math.random() < t6Chance ? 6 : 5;
    } else {
      tier = Math.max(1, Math.min(5, Math.floor(stageIdx / 3) + 1));
      if (stageIdx >= 4 && tier < 5 && (monster.isBoss || stageIdx >= 10)) {
        tier = 5;
      }
    }

    if (monster.isBoss) {
      // 보스는 1~2개 확정 장비 드랍 + 높은 영웅/전설 확률
      const dropCount = Math.random() < 0.55 ? 2 : 1;
      for (let i = 0; i < dropCount; i++) {
        const item = this.rollEquipmentItem(tier, true);
        this.spawnEquipDrop(monster.x + (i * 22 - 11), monster.y, item);
      }
    } else {
      // 일반몹 약 16% 확률 장비 드랍
      if (Math.random() < 0.16) {
        const item = this.rollEquipmentItem(tier, false);
        this.spawnEquipDrop(monster.x, monster.y, item);
      }
    }
  }

  rollEquipmentItem(tier, isBoss = false) {
    const eq = this.game.state.equipment;
    const slotId = EQUIP_SLOT_ORDER[Math.floor(Math.random() * EQUIP_SLOT_ORDER.length)];
    const slotDef = EQUIP_SLOTS[slotId];

    // 상위 사냥터 & 보스일수록 상위 등급 확률 상승
    const stageBonus = (tier - 1) * 0.015;
    const r = Math.random();
    let rarityKey = "common";

    if (isBoss) {
      if (r < 0.14 + stageBonus * 1.5) rarityKey = "legendary";
      else if (r < 0.52 + stageBonus * 2.0) rarityKey = "epic";
      else rarityKey = "rare";
    } else {
      if (r < 0.018 + stageBonus) rarityKey = "legendary";
      else if (r < 0.11 + stageBonus * 1.8) rarityKey = "epic";
      else if (r < 0.38 + stageBonus * 2.0) rarityKey = "rare";
      else rarityKey = "common";
    }

    const rarity = EQUIP_RARITIES[rarityKey];
    const randVar = () => 0.92 + Math.random() * 0.18;
    const tierScale = Math.pow(1.42, tier - 1);
    const mult = rarity.mult * tierScale;

    const stats = {};
    if (slotId === "weapon") {
      stats.atk = Math.max(4, Math.round(11 * mult * randVar()));
      stats.atkSpeedPct = Number((2.5 * rarity.mult * (1 + (tier - 1) * 0.18) * randVar()).toFixed(1));
    } else if (slotId === "armor") {
      stats.maxHp = Math.max(30, Math.round(95 * mult * randVar()));
      stats.def = Math.max(1, Math.round(2.5 * mult * randVar()));
    } else if (slotId === "hat") {
      // 명중 보완 핵심 파츠
      stats.accuracy = Math.max(3, Math.round((6 + tier * 2.6) * rarity.mult * randVar()));
      stats.maxHp = Math.max(20, Math.round(52 * mult * randVar()));
    } else if (slotId === "accessory") {
      stats.critRatePct = Number((1.6 * rarity.mult * (1 + (tier - 1) * 0.15) * randVar()).toFixed(1));
      stats.critDmgPct = Number((6.5 * rarity.mult * (1 + (tier - 1) * 0.2) * randVar()).toFixed(1));
      stats.accuracy = Math.max(2, Math.round((3.5 + tier * 1.6) * rarity.mult * randVar()));
    }

    const baseName = slotDef.namesByTier[tier - 1] || slotDef.namesByTier[0];
    const item = {
      uid: eq.nextUid++,
      slot: slotId,
      tier,
      rarity: rarityKey,
      name: `[T${tier}] ${baseName}`,
      stats,
      subStats: rollSubStatsForItem(tier, rarityKey),
      protected: false,
      score: 0
    };
    item.score = computeItemScore(item);
    return item;
  }

  /**
   * 보상 무구함 안전 지급 (자동 분해 무시 + 가방 24칸 초과 시에도 슬롯 초과 보관 허용)
   */
  grantRewardBoxItem({ rarityKey = "epic", tierOverride = null, autoProtect = false } = {}) {
    const st = this.game.state;
    const eq = st.equipment;
    const maxStageIdx = Math.max(st.unlockedStageIndex || 0, st.stageIndex || 0);
    const baseTier = maxStageIdx >= 15 ? 6 : Math.max(2, Math.min(5, maxStageIdx + 1));
    const tier = tierOverride ? Math.max(1, Math.min(MAX_EQUIP_TIER, Number(tierOverride))) : baseTier;
    const safeRarity = EQUIP_RARITIES[rarityKey] ? rarityKey : "epic";

    const slotId = EQUIP_SLOT_ORDER[Math.floor(Math.random() * EQUIP_SLOT_ORDER.length)];
    const slotDef = EQUIP_SLOTS[slotId];
    const rarity = EQUIP_RARITIES[safeRarity];
    const randVar = () => 0.96 + Math.random() * 0.16;
    const tierScale = Math.pow(1.42, tier - 1);
    const mult = rarity.mult * tierScale;

    const stats = {};
    if (slotId === "weapon") {
      stats.atk = Math.max(4, Math.round(11 * mult * randVar()));
      stats.atkSpeedPct = Number((2.5 * rarity.mult * (1 + (tier - 1) * 0.18) * randVar()).toFixed(1));
    } else if (slotId === "armor") {
      stats.maxHp = Math.max(30, Math.round(95 * mult * randVar()));
      stats.def = Math.max(1, Math.round(2.5 * mult * randVar()));
    } else if (slotId === "hat") {
      stats.accuracy = Math.max(3, Math.round((6 + tier * 2.6) * rarity.mult * randVar()));
      stats.maxHp = Math.max(20, Math.round(52 * mult * randVar()));
    } else if (slotId === "accessory") {
      stats.critRatePct = Number((1.6 * rarity.mult * (1 + (tier - 1) * 0.15) * randVar()).toFixed(1));
      stats.critDmgPct = Number((6.5 * rarity.mult * (1 + (tier - 1) * 0.2) * randVar()).toFixed(1));
      stats.accuracy = Math.max(2, Math.round((3.5 + tier * 1.6) * rarity.mult * randVar()));
    }

    const baseName = slotDef.namesByTier[tier - 1] || slotDef.namesByTier[0];
    const item = {
      uid: eq.nextUid++,
      slot: slotId,
      tier,
      rarity: safeRarity,
      name: `[T${tier}] ${baseName}`,
      stats,
      subStats: rollSubStatsForItem(tier, safeRarity),
      protected: Boolean(autoProtect),
      score: 0
    };
    item.score = computeItemScore(item);

    // 보상 아이템은 자동 분해하지 않고 가방 맨 앞에 안전 보관 (24칸 초과 허용)
    eq.inventory.unshift(item);
    this.game.saveGame();
    return item;
  }

  spawnEquipDrop(x, y, item) {
    const rarity = EQUIP_RARITIES[item.rarity];
    const ang = Math.random() * Math.PI * 2;
    const spd = 48 + Math.random() * 52;

    this.fieldDrops.push({
      x,
      y,
      z: 10,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd * 0.65,
      vz: 145,
      age: 0,
      magnetized: false,
      hasBeam: rarity.beam,
      color: rarity.color,
      item
    });
  }

  update(dt) {
    const hero = this.game.hero;

    for (let i = this.fieldDrops.length - 1; i >= 0; i--) {
      const d = this.fieldDrops[i];
      d.age += dt;

      if (!d.magnetized) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= Math.pow(0.02, dt);
        d.vy *= Math.pow(0.02, dt);

        if (d.z > 0 || d.vz !== 0) {
          d.z += d.vz * dt;
          d.vz -= 440 * dt;
          if (d.z <= 0) {
            d.z = 0;
            d.vz = 0;
          }
        }

        // 영웅/전설 빛기둥은 바닥에서 0.85초간 웅장하게 솟구친 뒤 자석 루팅 시작
        const settleTime = d.hasBeam ? 0.88 : 0.35;
        const dist = Math.hypot(hero.x - d.x, hero.y - d.y);
        if ((d.age >= settleTime && dist < 380) || d.age >= settleTime + 0.45) {
          d.magnetized = true;
        }
      } else {
        const dx = hero.x - d.x;
        const dy = (hero.y - 18) - d.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pullSpd = 560 + d.age * 240;
        d.x += (dx / dist) * pullSpd * dt;
        d.y += (dy / dist) * pullSpd * dt;
        d.z *= Math.pow(0.01, dt);

        if (dist < 24) {
          this.handleItemLooted(d.item);
          this.fieldDrops.splice(i, 1);
        }
      }
    }
  }

  /**
   * 장비 획득 처리 (자동 장착 및 하위/중복 자동 분해 토글 적용)
   */
  handleItemLooted(item) {
    const eq = this.game.state.equipment;
    const combat = this.game.combat;
    const hero = this.game.hero;
    const rarity = EQUIP_RARITIES[item.rarity];
    const curEquipped = eq.equipped[item.slot];
    const curScore = curEquipped ? computeItemScore(curEquipped) : -1;

    // 1. 상위 전투력 장비 자동 장착 ON + 더 높은 점수일 때 (보호 잠금 중인 장비는 절대 자동 교체/분해 금지)
    if (eq.autoEquipBest && item.score > curScore) {
      if (curEquipped && curEquipped.protected === true) {
        this.storeOrDismantleOverflow(item);
        this.game.ui.showToast("🛡️ 보호 중인 무구보다 점수가 높은 장비가 가방에 보관되었습니다!");
        return;
      }

      eq.equipped[item.slot] = item;

      if (curEquipped) {
        if (eq.autoDismantleLower) {
          this.dismantleItemObject(curEquipped, true);
        } else {
          this.storeOrDismantleOverflow(curEquipped);
        }
      }

      this.game.recalculateHeroStats(true);
      this.game.saveGame();

      combat.spawnFloatingText(
        hero.x,
        hero.y - 72,
        `✨ [${rarity.name}] ${item.name} 장착!`,
        rarity.color,
        rarity.beam ? 16 : 14,
        true
      );
      if (rarity.beam) {
        this.game.ui.showToast(`🌟 [${rarity.name}] ${item.name} 획득 및 자동 장착!`);
      }
      return;
    }

    // 2. 하위/중복 장비 자동 분해 ON일 때 인벤토리에 쌓지 않고 즉시 강화석+엽전 변환
    if (eq.autoDismantleLower && item.score <= curScore) {
      const { stones, gold } = this.dismantleItemObject(item, false);
      combat.spawnFloatingText(
        hero.x + (Math.random() * 20 - 10),
        hero.y - 58,
        `자동분해 +💎${stones} · +🪙${gold}`,
        rarity.beam ? rarity.color : "#94A3B8",
        12,
        false
      );
      return;
    }

    // 3. 수동 인벤토리 보관 (최대 24칸)
    this.storeOrDismantleOverflow(item);
    if (rarity.beam) {
      this.game.ui.showToast(`🎒 [${rarity.name}] ${item.name} 가방 보관!`);
    }
  }

  storeOrDismantleOverflow(item) {
    const eq = this.game.state.equipment;
    if (eq.inventory.length < MAX_EQUIP_INVENTORY) {
      eq.inventory.unshift(item);
      this.game.saveGame();
    } else {
      const { stones, gold } = this.dismantleItemObject(item, false);
      this.game.combat.spawnFloatingText(
        this.game.hero.x,
        this.game.hero.y - 60,
        `가방 가득참 분해 +💎${stones} +🪙${gold}`,
        "#FFD166",
        12,
        false
      );
    }
  }

  dismantleItemObject(item, silent = false) {
    const eq = this.game.state.equipment;
    const rarity = EQUIP_RARITIES[item.rarity] || EQUIP_RARITIES.common;
    const stones = rarity.stoneYield * Math.max(1, Math.round(1 + (item.tier - 1) * 0.45));
    const gold = Math.round(rarity.goldYield * Math.pow(1.35, item.tier - 1));

    eq.enhanceStones += stones;
    this.game.state.gold += gold;
    this.game.recordGoldGain(gold);
    if (!silent) this.game.saveGame();
    return { stones, gold };
  }

  /**
   * 수동 인벤토리 아이템 장착 (기존 장착 장비와 스왑)
   */
  equipFromInventory(uid) {
    const eq = this.game.state.equipment;
    const idx = eq.inventory.findIndex((it) => it.uid === uid);
    if (idx < 0) return false;

    const target = eq.inventory[idx];
    const prev = eq.equipped[target.slot];
    eq.equipped[target.slot] = target;
    eq.inventory.splice(idx, 1);

    if (prev) {
      eq.inventory.push(prev);
    }

    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    this.game.ui.showToast(`⚔️ ${target.name} 장착 완료! (슬롯 +${eq.slotLevels[target.slot]} 계승)`);
    return true;
  }

  dismantleFromInventory(uid) {
    const eq = this.game.state.equipment;
    const idx = eq.inventory.findIndex((it) => it.uid === uid);
    if (idx < 0) return false;
    if (eq.inventory[idx].protected) {
      this.game.ui.showToast("🛡️ 보호 잠금된 장비는 분해할 수 없습니다. 보호를 먼저 해제하세요.");
      return false;
    }
    const [removed] = eq.inventory.splice(idx, 1);
    const { stones, gold } = this.dismantleItemObject(removed, false);
    this.game.ui.showToast(`🔨 장비 분해: 강화석 +${stones}, 엽전 +${gold.toLocaleString()}`);
    return true;
  }

  /**
   * 착용 중인 슬롯 장비를 인벤토리로 해제
   */
  unequipSlot(slotId) {
    const eq = this.game.state.equipment;
    const item = eq.equipped[slotId];
    if (!item) return false;
    if (eq.inventory.length >= MAX_EQUIP_INVENTORY) {
      this.game.ui.showToast(`🎒 가방(${MAX_EQUIP_INVENTORY}칸)이 가득 차서 해제할 수 없습니다.`);
      return false;
    }
    eq.equipped[slotId] = null;
    eq.inventory.unshift(item);
    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    this.game.ui.showToast(`🎒 ${item.name} 장착 해제 (가방으로 이동)`);
    return true;
  }

  /**
   * 인벤토리 장비 보호 잠금 토글 (일괄 분해 방지)
   */
  toggleInventoryItemProtection(uid) {
    const eq = this.game.state.equipment;
    const item = eq.inventory.find((it) => it.uid === uid);
    if (!item) return false;
    item.protected = !item.protected;
    this.game.saveGame();
    this.game.ui.showToast(
      item.protected
        ? `🛡️ [${item.name}] 보호 ON (일괄 분해 제외)`
        : `🔓 [${item.name}] 보호 OFF`
    );
    return true;
  }

  /**
   * 저등급·하위 장비 일괄 분해 (보호 잠금된 장비는 자동 제외)
   */
  dismantleBulkInventory(mode = "low") {
    const eq = this.game.state.equipment;
    if (eq.inventory.length === 0) return false;

    const kept = [];
    let count = 0;
    let totalStones = 0;
    let totalGold = 0;

    for (const it of eq.inventory) {
      if (it.protected) {
        kept.push(it);
        continue;
      }
      const curEq = eq.equipped[it.slot];
      const curScore = curEq ? computeItemScore(curEq) : 0;
      const isLow =
        mode === "all" ||
        it.rarity === "common" ||
        it.rarity === "rare" ||
        it.score <= curScore;

      if (isLow) {
        const res = this.dismantleItemObject(it, true);
        totalStones += res.stones;
        totalGold += res.gold;
        count += 1;
      } else {
        kept.push(it);
      }
    }

    if (count === 0) {
      this.game.ui.showToast("🔨 분해할 비보호 하위 장비가 없습니다.");
      return false;
    }

    eq.inventory = kept;
    this.game.saveGame();
    const label = mode === "all" ? "비보호 전체" : "저등급·하위";
    this.game.ui.showToast(`🔨 ${label} 장비 ${count}종 일괄 분해! (💎 +${totalStones} / 🪙 +${totalGold.toLocaleString()})`);
    return true;
  }

  dismantleAllInventory() {
    return this.dismantleBulkInventory("all");
  }

  /**
   * T5(어사 정예) / T6(왕실 암행 신기) 무구함 상자·제작 단조
   */
  canCraftTierEquipment(targetTier) {
    const recipe = EQUIP_FORGE_RECIPES[targetTier];
    if (!recipe) return { ok: false, unlocked: false, recipe: null };
    const st = this.game.state;
    const eq = st.equipment;
    const unlocked = Math.max(st.unlockedStageIndex || 0, st.stageIndex || 0) >= recipe.reqStageIdx;
    const ok =
      unlocked &&
      eq.inventory.length < MAX_EQUIP_INVENTORY &&
      (eq.enhanceStones || 0) >= recipe.stones &&
      (st.soul || 0) >= recipe.soul &&
      (st.gold || 0) >= recipe.gold;
    return { ok, unlocked, recipe, bagFull: eq.inventory.length >= MAX_EQUIP_INVENTORY };
  }

  craftTierEquipment(targetTier) {
    const check = this.canCraftTierEquipment(targetTier);
    if (!check.ok || !check.recipe) {
      if (check.bagFull) {
        this.game.ui?.showToast?.("🎒 인벤토리 가방이 가득 찼습니다. 먼저 하위 장비를 정리해 주세요.");
      }
      return null;
    }
    const st = this.game.state;
    const eq = st.equipment;
    const r = check.recipe;

    eq.enhanceStones -= r.stones;
    st.soul -= r.soul;
    st.gold -= r.gold;

    // T6 단조는 영웅(72%)~전설(28%) 확정, T5 단조는 희귀(42%)·영웅(42%)·전설(16%)
    const roll = Math.random();
    let rarityKey = "rare";
    if (targetTier >= 6) {
      rarityKey = roll < 0.28 ? "legendary" : "epic";
    } else {
      rarityKey = roll < 0.16 ? "legendary" : roll < 0.58 ? "epic" : "rare";
    }

    const item = this.grantRewardBoxItem({
      rarityKey,
      tierOverride: targetTier,
      autoProtect: rarityKey === "legendary"
    });
    if (this.game.audioSystem && (rarityKey === "epic" || rarityKey === "legendary")) {
      this.game.audioSystem.playRareDrop();
    }
    const rar = EQUIP_RARITIES[item.rarity] || EQUIP_RARITIES.epic;
    this.game.ui?.showToast?.(`⚒️ 단조 완료! [${rar.name}] ${item.name} 획득! (인벤토리 비교 가능)`);
    return item;
  }

  /**
   * 슬롯 계승 강화 (+0 ~ +20, +1당 주스탯 +8% 증폭)
   */
  canEnhanceSlot(slotId) {
    const eq = this.game.state.equipment;
    const curLv = eq.slotLevels[slotId] || 0;
    if (curLv >= SLOT_ENHANCE_MAX) return false;
    const cost = getSlotEnhanceCost(curLv);
    return eq.enhanceStones >= cost.stones && this.game.state.gold >= cost.gold;
  }

  hasAnySlotEnhanceable() {
    return EQUIP_SLOT_ORDER.some((slotId) => this.canEnhanceSlot(slotId));
  }

  enhanceSlot(slotId) {
    if (!this.canEnhanceSlot(slotId)) return false;
    const eq = this.game.state.equipment;
    const curLv = eq.slotLevels[slotId] || 0;
    const cost = getSlotEnhanceCost(curLv);

    eq.enhanceStones -= cost.stones;
    this.game.state.gold -= cost.gold;
    eq.slotLevels[slotId] = curLv + 1;

    this.game.recalculateHeroStats(true);
    this.game.saveGame();
    this.game.combat.spawnShockwave(this.game.hero.x, this.game.hero.y, 110, "#FFD166", 0.32);
    this.game.ui.showToast(`⚒️ [${EQUIP_SLOTS[slotId].label} 슬롯] +${curLv + 1} 강화 성공! (주스탯 +${(curLv + 1) * 8}% 증폭)`);
    return true;
  }

  /**
   * 장착 장비 개별 부옵션 잠금 토글 (최대 subStats.length - 1개까지만 잠금 허용)
   */
  toggleSubStatLock(slotId, subIndex) {
    const eq = this.game.state.equipment;
    const item = eq.equipped[slotId];
    if (!item || !Array.isArray(item.subStats) || !item.subStats[subIndex]) return false;

    const target = item.subStats[subIndex];
    if (target.locked) {
      target.locked = false;
    } else {
      const lockedCount = item.subStats.filter((s) => s.locked).length;
      const maxLocks = Math.max(0, item.subStats.length - 1);
      if (lockedCount >= maxLocks) {
        this.game.ui.showToast("⚠️ 모든 각인 줄을 동시에 잠글 수는 없습니다! (최소 1줄은 재연마 대상)");
        return false;
      }
      target.locked = true;
      item.protected = true;
    }

    this.game.saveGame();
    return true;
  }

  /**
   * 장착 장비 자동 교체 보호 잠금 수동 토글
   */
  toggleItemProtection(slotId) {
    const eq = this.game.state.equipment;
    const item = eq.equipped[slotId];
    if (!item) return false;
    item.protected = !item.protected;
    this.game.saveGame();
    this.game.ui.showToast(
      item.protected
        ? `🛡️ [${item.name}] 보호 잠금 ON (상위 장비 획득 시 자동 교체되지 않습니다)`
        : `🔓 [${item.name}] 보호 잠금 OFF`
    );
    return true;
  }

  /**
   * 장착 장비 각인 재연마 가능 여부 및 실행 (rare 이상만 가능)
   */
  canReforgeEquipped(slotId) {
    const eq = this.game.state.equipment;
    const item = eq.equipped[slotId];
    if (!item || item.rarity === "common" || !Array.isArray(item.subStats) || item.subStats.length === 0) {
      return { ok: false, cost: null };
    }
    const lockedCount = item.subStats.filter((s) => s.locked).length;
    const cost = getReforgeCost(item.tier || 1, lockedCount);
    const ok =
      (eq.enhanceStones || 0) >= cost.stones &&
      (this.game.state.soul || 0) >= cost.soul &&
      (this.game.state.gold || 0) >= cost.gold;
    return { ok, cost, lockedCount };
  }

  reforgeEquippedItem(slotId) {
    const check = this.canReforgeEquipped(slotId);
    if (!check.ok || !check.cost) return { ok: false, hasMaxGrade: false };

    const eq = this.game.state.equipment;
    const item = eq.equipped[slotId];
    const { stones, soul, gold } = check.cost;

    eq.enhanceStones -= stones;
    this.game.state.soul -= soul;
    this.game.state.gold -= gold;

    // 잠긴 줄의 위치와 키를 유지하면서 잠기지 않은 줄만 새 옵션으로 재추첨 (중복 키 금지, T5/T6 재연마 효율 보정)
    const usedKeys = new Set(item.subStats.filter((s) => s.locked).map((s) => s.key));
    let hasMaxGrade = false;
    let firstUnlockedRolled = false;

    for (let i = 0; i < item.subStats.length; i++) {
      if (item.subStats[i].locked) continue;
      const candidates = SUBSTAT_KEYS.filter((k) => !usedKeys.has(k));
      if (candidates.length === 0) continue;
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      usedKeys.add(pick);
      const minRatio = (item.tier || 1) >= 5 && !firstUnlockedRolled ? 0.55 : 0.22;
      firstUnlockedRolled = true;
      const rolled = rollSingleSubStat(pick, item.tier || 1, item.rarity, minRatio);
      if (rolled.grade === "max") hasMaxGrade = true;
      item.subStats[i] = rolled;
    }

    item.protected = true;
    item.score = computeItemScore(item);

    this.game.recalculateHeroStats(true);
    this.game.saveGame();

    if (this.game.audioSystem) {
      if (hasMaxGrade) this.game.audioSystem.playRareDrop();
      else this.game.audioSystem.playTalisman();
    }

    this.game.ui.showToast(
      hasMaxGrade
        ? `🌟 [${item.name}] 대장장이 각인 재연마 대성공! [극] 옵션 출현! (자동 보호 ON)`
        : `🔨 [${item.name}] 각인 재연마 완료! (자동 보호 ON)`
    );
    return { ok: true, hasMaxGrade };
  }

  /**
   * 바닥 장비 드랍 및 영웅/전설 수직 빛기둥(Loot Beam) 렌더링
   */
  renderDrops(ctx) {
    for (const d of this.fieldDrops) {
      const slotDef = EQUIP_SLOTS[d.item.slot];
      const drawY = d.y - d.z;

      ctx.save();

      // 1. 바닥 광륜 및 그림자
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 4, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (d.hasBeam) {
        // 영웅(#C77DFF) / 전설(#FFD166) 수직 빛기둥(Loot Beam) 이펙트
        const isLegend = d.item.rarity === "legendary";
        const beamH = isLegend ? 195 : 145;
        const beamW = isLegend ? 24 : 18;
        const pulse = 0.78 + Math.sin(d.age * 9) * 0.22;

        // 바닥 마법진 타원
        ctx.save();
        ctx.translate(d.x, d.y + 2);
        ctx.scale(1, 0.52);
        ctx.strokeStyle = d.color;
        ctx.globalAlpha = 0.75 * pulse;
        ctx.lineWidth = isLegend ? 2.6 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, isLegend ? 26 : 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 하늘로 솟구치는 수직 빛기둥 그라디언트
        const beamGrad = ctx.createLinearGradient(d.x, drawY, d.x, drawY - beamH);
        beamGrad.addColorStop(0, isLegend ? "rgba(255, 209, 102, 0.72)" : "rgba(199, 125, 255, 0.68)");
        beamGrad.addColorStop(0.55, isLegend ? "rgba(255, 209, 102, 0.24)" : "rgba(199, 125, 255, 0.22)");
        beamGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.fillStyle = beamGrad;
        ctx.fillRect(d.x - beamW * 0.5, drawY - beamH, beamW, beamH);

        // 중심 코어 밝은 빛줄기
        const coreGrad = ctx.createLinearGradient(d.x, drawY, d.x, drawY - beamH * 0.85);
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 0.88)");
        coreGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = coreGrad;
        ctx.fillRect(d.x - 2.5, drawY - beamH * 0.85, 5, beamH * 0.85);
      }

      // 2. 장비 오브 아이콘 구체
      ctx.shadowColor = d.color;
      ctx.shadowBlur = d.hasBeam ? 16 : 10;
      ctx.fillStyle = "rgba(17, 22, 34, 0.92)";
      ctx.strokeStyle = d.color;
      ctx.lineWidth = d.hasBeam ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.arc(d.x, drawY - 10, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(slotDef.emoji, d.x, drawY - 9);

      ctx.restore();
    }
  }
}
