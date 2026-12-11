export const WORLD_CONFIG = {
  width: 1600,
  height: 1600,
  bossSummonKills: 15,
  potionCooldownSec: 1.5,
  potionHealRatio: 0.48,
  potionFlatHeal: 75
};

/**
 * 안전 거점: 진안읍 야행청 거점 마을 (전투/몬스터 젠 정지, 정비 및 출정 맵 선택 전용)
 */
export const VILLAGE_STAGE = {
  id: "village_hub",
  index: -1,
  chapter: "안전 거점 · 야행청 감영 마을",
  chapterLabel: "안전 거점 · 야행청 감영 마을",
  name: "🏮 진안읍 야행청 거점 마을",
  regionTitle: "진안읍 · 야행청 암행 거점 마을",
  recAccuracy: 0,
  recPower: 0,
  loreSummary: "밤안개를 피해 장비를 재연마하고 출정할 사냥터를 고르는 안전한 아군 거점입니다.",
  monsterReason: "결계가 쳐진 안전 거점으로 괴이가 출몰하지 않습니다.",
  maxMonsters: 0,
  spawnInterval: 999,
  theme: {
    groundBase: "#1b2232",
    groundTile: "#242e42",
    accentColor: "#ffd166",
    fogColor: "rgba(255, 209, 102, 0.08)",
    propType: "market"
  },
  monsters: [],
  boss: null
};

/**
 * 보스 소환 기믹(분신/호위병)에서 즉시 참조할 수 있는 몬스터 원형 카탈로그
 */
export const SUMMON_MONSTER_TEMPLATES = {
  monster_fire_clone: {
    id: "monster_fire_clone",
    type: "monster_fire",
    name: "둔갑 자색 도깨비불",
    color: "#9D4EDD",
    accent: "#E0AAFF",
    hp: 340,
    atk: 18,
    evasion: 118,
    speed: 96,
    radius: 16,
    isRanged: true,
    attackRange: 215,
    exp: 12,
    gold: [10, 18],
    soulChance: 0.08,
    drops: []
  },
  monster_pojol_guard: {
    id: "monster_pojol_guard",
    type: "monster_pojol",
    name: "흑사또 호위 포졸귀",
    color: "#4A4E69",
    accent: "#D94E34",
    hp: 1350,
    atk: 34,
    evasion: 155,
    speed: 94,
    radius: 20,
    exp: 35,
    gold: [30, 50],
    soulChance: 0.10,
    drops: []
  }
};

/**
 * 진안군 15대 명소·설화 기반 3부작 사냥터 (1-1 ~ 3-5)
 * - 제1부 · 진안읍과 마이산 자락 (1-1 ~ 1-5)
 * - 제2부 · 용담호 물길과 계곡·고원 (2-1 ~ 2-5)
 * - 제3부 · 읍·면 심부 및 진안고원 최심부 (3-1 ~ 3-5)
 */
export const STAGES = [
  {
    id: "1-1",
    index: 0,
    chapter: "제1부 · 진안읍과 마이산 자락",
    chapterLabel: "제1부 · 진안읍과 마이산 자락",
    name: "1-1 진안읍 밤안개 장터 고개",
    regionTitle: "진안읍 · 전통 오일장 고갯길",
    recAccuracy: 95,
    recPower: 800,
    loreSummary: "밤안개가 짙게 깔리자 상인들의 엽전꾸러미와 곡식을 노리는 야행 도적떼와 길 잃은 나그네의 원혼이 기어들어 온 고개입니다.",
    monsterReason: "세금 수탈에 원한이 맺힌 포졸귀와 장터 버려진 빗자루에 깃든 몽당비 도깨비가 밤장터 길목을 막고 있습니다.",
    maxMonsters: 18,
    spawnInterval: 0.95,
    theme: {
      groundBase: "#161d2b",
      groundTile: "#1d2637",
      accentColor: "#e09f3e",
      fogColor: "rgba(25, 36, 58, 0.25)",
      propType: "market"
    },
    monsters: [
      {
        id: "dokkaebi_broom",
        type: "dokkaebi_broom",
        name: "몽당비 도깨비",
        color: "#8d6e63",
        accent: "#72efdd",
        hp: 155,
        atk: 12,
        evasion: 88,
        speed: 82,
        radius: 18,
        exp: 16,
        gold: [12, 20],
        soulChance: 0.10,
        drops: [
          { itemId: "old_paeraengi", chance: 0.14 }
        ]
      },
      {
        id: "monster_pojol",
        type: "monster_pojol",
        name: "장세 수탈 포졸귀",
        color: "#4a4e69",
        accent: "#d94e34",
        hp: 195,
        atk: 15,
        evasion: 95,
        speed: 86,
        radius: 19,
        exp: 20,
        gold: [16, 25],
        soulChance: 0.12,
        drops: [
          { itemId: "broken_yukmo_club", chance: 0.14 },
          { itemId: "old_paeraengi", chance: 0.08 }
        ]
      }
    ],
    boss: {
      id: "dokkaebi_ssireum",
      type: "dokkaebi_ssireum",
      name: "외다리 씨름꾼 도깨비",
      titleTag: "들배지기 괴력 두목",
      color: "#c84b31",
      accent: "#ffd166",
      hp: 3200,
      atk: 18,
      evasion: 98,
      speed: 98,
      radius: 34,
      bossScale: 1.9,
      knockbackImmune: true,
      pattern: "ssireum_charge",
      exp: 190,
      gold: [220, 310],
      soulCount: 5,
      drops: [
        { itemId: "old_paeraengi", chance: 0.70 },
        { itemId: "broken_yukmo_club", chance: 0.70 }
      ]
    }
  },
  {
    id: "1-2",
    index: 1,
    chapter: "제1부 · 진안읍과 마이산 자락",
    chapterLabel: "제1부 · 진안읍과 마이산 자락",
    name: "1-2 마이산 암봉 기운 서린 길",
    regionTitle: "진안읍 · 마이산 암마이봉·수마이봉 진입로",
    recAccuracy: 115,
    recPower: 1450,
    loreSummary: "마이산 기암괴석의 강한 영기가 요동치면서 돌기운을 탐내는 바위 도깨비와 산길 불청객들이 모여든 길입니다.",
    monsterReason: "산봉우리 영기를 훔치려는 자색 도깨비불과 몽당비 도깨비들이 높은 회피로 산길을 어지럽힙니다.",
    maxMonsters: 20,
    spawnInterval: 0.88,
    theme: {
      groundBase: "#101e24",
      groundTile: "#162932",
      accentColor: "#c77dff",
      fogColor: "rgba(56, 38, 98, 0.22)",
      propType: "forest"
    },
    monsters: [
      {
        id: "dokkaebi_broom_forest",
        type: "dokkaebi_broom",
        name: "몽당비 도깨비",
        color: "#8d6e63",
        accent: "#38e4ae",
        hp: 320,
        atk: 20,
        evasion: 112,
        speed: 92,
        radius: 18,
        exp: 32,
        gold: [26, 40],
        soulChance: 0.15,
        drops: [
          { itemId: "forged_ginseng_ledger", chance: 0.13 }
        ]
      },
      {
        id: "monster_fire",
        type: "monster_fire",
        name: "자색 도깨비불",
        color: "#9d4edd",
        accent: "#e0aaff",
        hp: 280,
        atk: 22,
        evasion: 119,
        speed: 96,
        radius: 17,
        isRanged: true,
        attackRange: 215,
        exp: 35,
        gold: [30, 46],
        soulChance: 0.18,
        drops: [
          { itemId: "fox_spirit_orb", chance: 0.13 },
          { itemId: "forged_ginseng_ledger", chance: 0.09 }
        ]
      }
    ],
    boss: {
      id: "dokkaebi_fox",
      type: "dokkaebi_fox",
      name: "백년 둔갑 호방 여우",
      titleTag: "산삼 공물장 위조범",
      color: "#5a189a",
      accent: "#e0aaff",
      hp: 6500,
      atk: 26,
      evasion: 125,
      speed: 105,
      radius: 34,
      bossScale: 1.95,
      knockbackImmune: false,
      pattern: "fox_illusion",
      exp: 390,
      gold: [450, 600],
      soulCount: 8,
      drops: [
        { itemId: "forged_ginseng_ledger", chance: 0.75 },
        { itemId: "fox_spirit_orb", chance: 0.65 }
      ]
    }
  },
  {
    id: "1-3",
    index: 2,
    chapter: "제1부 · 진안읍과 마이산 자락",
    chapterLabel: "제1부 · 진안읍과 마이산 자락",
    name: "1-3 금당사 계곡 약수터 어귀",
    regionTitle: "마령면 초입 · 마이산 남부 금당사 계곡",
    recAccuracy: 135,
    recPower: 2300,
    loreSummary: "맑은 계곡물과 약수터 주변에 탁한 탁기가 스며들자 정기를 뺏으려는 물안개 괴이와 산속 습격자들이 웅크린 어귀입니다.",
    monsterReason: "탁해진 계곡물에서 솟아오른 물안개 수귀와 공물을 노리는 환곡 아전귀가 약수터 주변을 점거했습니다.",
    maxMonsters: 20,
    spawnInterval: 0.85,
    theme: {
      groundBase: "#0f1a2c",
      groundTile: "#15253d",
      accentColor: "#4ea8de",
      fogColor: "rgba(38, 78, 128, 0.25)",
      propType: "river"
    },
    monsters: [
      {
        id: "monster_ajeon",
        type: "monster_ajeon",
        name: "환곡 장부 아전귀",
        color: "#6d3b5e",
        accent: "#ffd166",
        hp: 720,
        atk: 30,
        evasion: 134,
        speed: 90,
        radius: 19,
        exp: 60,
        gold: [54, 80],
        soulChance: 0.20,
        drops: [
          { itemId: "hole_grain_measure", chance: 0.14 },
          { itemId: "jinan_ginseng_root", chance: 0.10 }
        ]
      },
      {
        id: "monster_water",
        type: "monster_water",
        name: "수몰 안개 수귀",
        color: "#1b4965",
        accent: "#72efdd",
        hp: 790,
        atk: 33,
        evasion: 138,
        speed: 96,
        radius: 19,
        exp: 66,
        gold: [58, 86],
        soulChance: 0.22,
        drops: [
          { itemId: "yongdam_black_scale", chance: 0.13 },
          { itemId: "jinan_ginseng_root", chance: 0.10 }
        ]
      }
    ],
    boss: {
      id: "monster_imugi",
      type: "monster_imugi",
      name: "용담 흑린 이무기",
      titleTag: "수몰 나루의 독안개 재앙",
      color: "#1d3557",
      accent: "#ff4d6d",
      hp: 14000,
      atk: 38,
      evasion: 140,
      speed: 102,
      radius: 38,
      bossScale: 2.15,
      knockbackImmune: true,
      pattern: "imugi_poison_mist",
      exp: 760,
      gold: [900, 1200],
      soulCount: 12,
      drops: [
        { itemId: "hole_grain_measure", chance: 0.70 },
        { itemId: "yongdam_black_scale", chance: 0.70 },
        { itemId: "jinan_ginseng_root", chance: 0.65 }
      ]
    }
  },
  {
    id: "1-4",
    index: 3,
    chapter: "제1부 · 진안읍과 마이산 자락",
    chapterLabel: "제1부 · 진안읍과 마이산 자락",
    name: "1-4 마이산 탑사 돌탑 군락",
    regionTitle: "마령면 · 마이산 탑사 80여 기 돌탑 군락",
    recAccuracy: 160,
    recPower: 3500,
    loreSummary: "정성스레 쌓아 올린 돌탑 사이의 균형을 흔드는 사악한 요괴들이 틈을 노리며 돌무더기 사이에서 기어나온 석괴와 시험이 이어지는 곳입니다.",
    monsterReason: "돌탑 사이에서 깨어난 절벽 골렘과 솥뚜껑을 방패 삼은 도깨비들이 탑사 진입로를 가로막고 있습니다.",
    maxMonsters: 21,
    spawnInterval: 0.82,
    theme: {
      groundBase: "#1c1d27",
      groundTile: "#262836",
      accentColor: "#f4a261",
      fogColor: "rgba(70, 68, 86, 0.24)",
      propType: "cliff"
    },
    monsters: [
      {
        id: "dokkaebi_cauldron",
        type: "dokkaebi_cauldron",
        name: "솥뚜껑 방패 도깨비",
        color: "#6b705c",
        accent: "#e76f51",
        hp: 1550,
        atk: 42,
        evasion: 158,
        speed: 82,
        radius: 22,
        exp: 118,
        gold: [108, 152],
        soulChance: 0.25,
        drops: [
          { itemId: "jeongcheon_persimmon_pack", chance: 0.13 },
          { itemId: "broken_corrupt_seal", chance: 0.09 }
        ]
      },
      {
        id: "monster_golem",
        type: "monster_golem",
        name: "반일암 절벽 골렘",
        color: "#5c677d",
        accent: "#f4a261",
        hp: 1780,
        atk: 46,
        evasion: 163,
        speed: 75,
        radius: 23,
        exp: 132,
        gold: [118, 168],
        soulChance: 0.26,
        drops: [
          { itemId: "jeongcheon_persimmon_pack", chance: 0.12 },
          { itemId: "broken_corrupt_seal", chance: 0.11 }
        ]
      }
    ],
    boss: {
      id: "monster_satto",
      type: "monster_satto",
      name: "금두꺼비 흑사또",
      titleTag: "진안 고혈 수탈의 원흉",
      color: "#800f2f",
      accent: "#ffd166",
      hp: 29000,
      atk: 52,
      evasion: 165,
      speed: 90,
      radius: 40,
      bossScale: 2.2,
      knockbackImmune: true,
      pattern: "satto_seal_drop",
      exp: 1550,
      gold: [1850, 2450],
      soulCount: 18,
      drops: [
        { itemId: "jeongcheon_persimmon_pack", chance: 0.75 },
        { itemId: "broken_corrupt_seal", chance: 0.75 }
      ]
    }
  },
  {
    id: "1-5",
    index: 4,
    chapter: "제1부 · 진안읍과 마이산 자락",
    chapterLabel: "제1부 · 진안읍과 마이산 자락",
    name: "1-5 마이산 천지 결전처",
    regionTitle: "진안읍 · 마이산 천지탑 정상 부근",
    recAccuracy: 190,
    recPower: 5100,
    loreSummary: "마이산 꼭대기 천지 주변의 기운을 독차지하려는 거대 괴이와 어둠의 두목이 진을 치고 고원 일대의 평온을 위협하는 결전처입니다.",
    monsterReason: "흑염에 오염된 석탑 수호병과 금척의 힘에 취한 흑염 도깨비 무사가 대도깨비 왕을 호위합니다.",
    maxMonsters: 22,
    spawnInterval: 0.78,
    theme: {
      groundBase: "#181424",
      groundTile: "#231d33",
      accentColor: "#ffd166",
      fogColor: "rgba(92, 56, 114, 0.24)",
      propType: "pagoda"
    },
    monsters: [
      {
        id: "monster_pagoda",
        type: "monster_pagoda",
        name: "석탑 수호병",
        color: "#6c648b",
        accent: "#ffd166",
        hp: 3100,
        atk: 62,
        evasion: 187,
        speed: 86,
        radius: 22,
        exp: 225,
        gold: [215, 295],
        soulChance: 0.32,
        drops: [
          { itemId: "millennium_moss_stone", chance: 0.14 },
          { itemId: "maisan_tapsa_piece", chance: 0.11 }
        ]
      },
      {
        id: "monster_warrior",
        type: "monster_warrior",
        name: "흑염 도깨비 무사",
        color: "#3c096c",
        accent: "#ff5d8f",
        hp: 3550,
        atk: 68,
        evasion: 193,
        speed: 98,
        radius: 23,
        exp: 260,
        gold: [245, 340],
        soulChance: 0.36,
        drops: [
          { itemId: "maisan_tapsa_piece", chance: 0.12 },
          { itemId: "golden_geumcheok_shard", chance: 0.09 }
        ]
      }
    ],
    boss: {
      id: "monster_king",
      type: "monster_king",
      name: "금척을 삼킨 대도깨비 왕",
      titleTag: "마이산 신물 금척 찬탈자 · 승급 혼불 대량 보유",
      color: "#5a189a",
      accent: "#ffd166",
      hp: 64000,
      atk: 75,
      evasion: 195,
      speed: 98,
      radius: 44,
      bossScale: 2.4,
      knockbackImmune: true,
      pattern: "king_pagoda_thunder",
      exp: 3600,
      gold: [4500, 5900],
      soulCount: 30, // 2단계(일마패) 이상 마패 승급 재료 대량 드랍
      drops: [
        { itemId: "millennium_moss_stone", chance: 0.85 },
        { itemId: "golden_geumcheok_shard", chance: 0.80 },
        { itemId: "maisan_tapsa_piece", chance: 0.80 }
      ]
    }
  },
  // ===== 제2부 · 용담호 물길과 계곡·고원 (2-1 ~ 2-5) =====
  {
    id: "2-1",
    index: 5,
    chapter: "제2부 · 용담호 물길과 계곡·고원",
    chapterLabel: "제2부 · 용담호 물길과 계곡·고원",
    name: "2-1 용담호 수몰 나루터",
    regionTitle: "용담면 · 용담호 수몰 옛마을 나루터",
    recAccuracy: 215,
    recPower: 6800,
    loreSummary: "호수 아래 가라앉은 옛 마을과 나루터의 기억이 물안개와 함께 떠오르며 수몰지의 한을 품은 물귀신과 호숫가 약탈자들이 모습을 드러낸 나루터입니다.",
    monsterReason: "수몰된 옛 관아 터에 남아 있던 환곡 아전귀와 심연의 물귀신이 물안개를 틈타 호숫가 나루를 배회합니다.",
    maxMonsters: 22,
    spawnInterval: 0.76,
    theme: {
      groundBase: "#0a1726",
      groundTile: "#112438",
      accentColor: "#38bdf8",
      fogColor: "rgba(18, 68, 112, 0.28)",
      propType: "river"
    },
    monsters: [
      {
        id: "monster_water_deep",
        type: "monster_water",
        name: "심연 수몰 수귀",
        color: "#1b4965",
        accent: "#38bdf8",
        hp: 4900,
        atk: 82,
        evasion: 212,
        speed: 98,
        radius: 20,
        exp: 340,
        gold: [310, 430],
        soulChance: 0.34,
        drops: [
          { itemId: "yongdam_black_scale", chance: 0.16 },
          { itemId: "jinan_ginseng_root", chance: 0.12 }
        ]
      },
      {
        id: "monster_ajeon_deep",
        type: "monster_ajeon",
        name: "수몰 관아 아전귀",
        color: "#5c2d50",
        accent: "#ffd166",
        hp: 5400,
        atk: 88,
        evasion: 218,
        speed: 94,
        radius: 20,
        exp: 380,
        gold: [340, 470],
        soulChance: 0.35,
        drops: [
          { itemId: "hole_grain_measure", chance: 0.16 },
          { itemId: "yongdam_black_scale", chance: 0.12 }
        ]
      }
    ],
    boss: {
      id: "boss_yongdam_abyss_imugi",
      type: "monster_imugi",
      name: "용담 심연 흑린 이무기",
      titleTag: "수몰 옛터를 지배하는 심연의 용신",
      color: "#0f2c4c",
      accent: "#38bdf8",
      hp: 96000,
      atk: 98,
      evasion: 222,
      speed: 106,
      radius: 40,
      bossScale: 2.2,
      knockbackImmune: true,
      pattern: "imugi_poison_mist",
      exp: 5200,
      gold: [6200, 8100],
      soulCount: 36,
      drops: [
        { itemId: "yongdam_black_scale", chance: 0.85 },
        { itemId: "jinan_ginseng_root", chance: 0.75 }
      ]
    }
  },
  {
    id: "2-2",
    index: 6,
    chapter: "제2부 · 용담호 물길과 계곡·고원",
    chapterLabel: "제2부 · 용담호 물길과 계곡·고원",
    name: "2-2 용담 범바위 협곡",
    regionTitle: "용담면 · 범바위 호랑이 설화 협곡",
    recAccuracy: 240,
    recPower: 9200,
    loreSummary: "호랑이 설화가 깃든 험준한 바위 협곡에 거친 산짐승 요괴와 범바위의 기운을 훔치려는 사냥꾼·도술 무리가 몰려든 협곡입니다.",
    monsterReason: "험준한 바위 절벽을 방패 삼은 철솥 도깨비와 범바위 영기를 노리는 흑염 도술 무사들이 진을 쳤습니다.",
    maxMonsters: 22,
    spawnInterval: 0.75,
    theme: {
      groundBase: "#1e1918",
      groundTile: "#2a2321",
      accentColor: "#fb923c",
      fogColor: "rgba(92, 52, 34, 0.24)",
      propType: "cliff"
    },
    monsters: [
      {
        id: "dokkaebi_cauldron_tiger",
        type: "dokkaebi_cauldron",
        name: "범바위 철솥 도깨비",
        color: "#6b705c",
        accent: "#fb923c",
        hp: 7600,
        atk: 105,
        evasion: 236,
        speed: 86,
        radius: 22,
        exp: 480,
        gold: [440, 600],
        soulChance: 0.36,
        drops: [
          { itemId: "broken_yukmo_club", chance: 0.16 },
          { itemId: "jeongcheon_persimmon_pack", chance: 0.14 }
        ]
      },
      {
        id: "monster_warrior_tiger",
        type: "monster_warrior",
        name: "범바위 흑염 무사",
        color: "#3c096c",
        accent: "#fb923c",
        hp: 8400,
        atk: 114,
        evasion: 243,
        speed: 100,
        radius: 23,
        exp: 530,
        gold: [480, 660],
        soulChance: 0.38,
        drops: [
          { itemId: "golden_geumcheok_shard", chance: 0.12 },
          { itemId: "broken_corrupt_seal", chance: 0.14 }
        ]
      }
    ],
    boss: {
      id: "boss_tiger_rock_ssireum",
      type: "dokkaebi_ssireum",
      name: "범바위 철갑 씨름 수괴",
      titleTag: "범바위 골짜기를 뒤흔드는 괴력 장사",
      color: "#b45309",
      accent: "#ffd166",
      hp: 145000,
      atk: 126,
      evasion: 248,
      speed: 108,
      radius: 40,
      bossScale: 2.2,
      knockbackImmune: true,
      pattern: "ssireum_charge",
      exp: 7400,
      gold: [8800, 11400],
      soulCount: 42,
      drops: [
        { itemId: "broken_yukmo_club", chance: 0.85 },
        { itemId: "jeongcheon_persimmon_pack", chance: 0.80 }
      ]
    }
  },
  {
    id: "2-3",
    index: 7,
    chapter: "제2부 · 용담호 물길과 계곡·고원",
    chapterLabel: "제2부 · 용담호 물길과 계곡·고원",
    name: "2-3 운일암반일암 기암계류",
    regionTitle: "주천면 · 운일암반일암 기암 계곡",
    recAccuracy: 265,
    recPower: 12400,
    loreSummary: "기묘한 바위와 맑은 계곡이 어우러진 협곡 깊숙한 곳에 바위 정령과 물길 틈을 타 숨어든 야행 괴물들이 자리 잡은 계류입니다.",
    monsterReason: "음지 암반에서 깨어난 거석 골렘과 물길 틈을 떠도는 심연 도깨비불이 협곡을 메우고 있습니다.",
    maxMonsters: 23,
    spawnInterval: 0.74,
    theme: {
      groundBase: "#161b26",
      groundTile: "#1f2636",
      accentColor: "#a78bfa",
      fogColor: "rgba(52, 62, 96, 0.26)",
      propType: "cliff"
    },
    monsters: [
      {
        id: "monster_golem_canyon",
        type: "monster_golem",
        name: "운일암 거석 골렘",
        color: "#475569",
        accent: "#a78bfa",
        hp: 11800,
        atk: 132,
        evasion: 262,
        speed: 78,
        radius: 24,
        exp: 680,
        gold: [620, 840],
        soulChance: 0.38,
        drops: [
          { itemId: "millennium_moss_stone", chance: 0.16 },
          { itemId: "broken_corrupt_seal", chance: 0.14 }
        ]
      },
      {
        id: "monster_fire_canyon",
        type: "monster_fire",
        name: "협곡 심연 도깨비불",
        color: "#7c3aed",
        accent: "#c4b5fd",
        hp: 10600,
        atk: 140,
        evasion: 270,
        speed: 102,
        radius: 18,
        isRanged: true,
        attackRange: 225,
        exp: 730,
        gold: [660, 900],
        soulChance: 0.40,
        drops: [
          { itemId: "fox_spirit_orb", chance: 0.16 },
          { itemId: "millennium_moss_stone", chance: 0.13 }
        ]
      }
    ],
    boss: {
      id: "boss_unilam_golem_lord",
      type: "monster_golem",
      name: "반일암 기암 수호 거신",
      titleTag: "협곡의 벼랑을 무너뜨리는 태고 거석",
      color: "#334155",
      accent: "#ffd166",
      hp: 215000,
      atk: 158,
      evasion: 274,
      speed: 88,
      radius: 44,
      bossScale: 2.35,
      knockbackImmune: true,
      pattern: "king_pagoda_thunder",
      exp: 10500,
      gold: [12200, 15800],
      soulCount: 48,
      drops: [
        { itemId: "millennium_moss_stone", chance: 0.85 },
        { itemId: "maisan_tapsa_piece", chance: 0.80 }
      ]
    }
  },
  {
    id: "2-4",
    index: 8,
    chapter: "제2부 · 용담호 물길과 계곡·고원",
    chapterLabel: "제2부 · 용담호 물길과 계곡·고원",
    name: "2-4 부귀 메타세콰이어 안갯길",
    regionTitle: "부귀면 · 모래재 메타세콰이어 가로수길",
    recAccuracy: 295,
    recPower: 16500,
    loreSummary: "가로수길에 자욱한 안개가 내려앉자 방향을 잃은 길손을 홀리는 도깨비불과 숲 그림자 망령들이 출몰하는 길입니다.",
    monsterReason: "안개 낀 가로수길 사이를 떠도는 환술 귀화와 숲 그림자에 숨은 밤바람 도깨비 떼가 매복해 있습니다.",
    maxMonsters: 23,
    spawnInterval: 0.72,
    theme: {
      groundBase: "#161224",
      groundTile: "#211a34",
      accentColor: "#e879f9",
      fogColor: "rgba(96, 36, 128, 0.25)",
      propType: "forest"
    },
    monsters: [
      {
        id: "monster_fire_bugwi",
        type: "monster_fire",
        name: "모래재 환술 귀화",
        color: "#a21caf",
        accent: "#f0abfc",
        hp: 16200,
        atk: 168,
        evasion: 294,
        speed: 105,
        radius: 18,
        isRanged: true,
        attackRange: 230,
        exp: 940,
        gold: [860, 1180],
        soulChance: 0.40,
        drops: [
          { itemId: "fox_spirit_orb", chance: 0.17 },
          { itemId: "forged_ginseng_ledger", chance: 0.15 }
        ]
      },
      {
        id: "dokkaebi_broom_bugwi",
        type: "dokkaebi_broom",
        name: "메타길 밤바람 도깨비",
        color: "#7c2d12",
        accent: "#e879f9",
        hp: 17800,
        atk: 176,
        evasion: 298,
        speed: 98,
        radius: 19,
        exp: 1020,
        gold: [920, 1260],
        soulChance: 0.42,
        drops: [
          { itemId: "forged_ginseng_ledger", chance: 0.17 },
          { itemId: "old_paeraengi", chance: 0.15 }
        ]
      }
    ],
    boss: {
      id: "boss_bugwi_ninetail_fox",
      type: "dokkaebi_fox",
      name: "부귀 천년 구미 호방",
      titleTag: "모래재 환술림의 천년 요호",
      color: "#701a75",
      accent: "#f0abfc",
      hp: 310000,
      atk: 195,
      evasion: 306,
      speed: 112,
      radius: 38,
      bossScale: 2.2,
      knockbackImmune: false,
      pattern: "fox_illusion",
      exp: 14800,
      gold: [17000, 22000],
      soulCount: 56,
      drops: [
        { itemId: "fox_spirit_orb", chance: 0.90 },
        { itemId: "forged_ginseng_ledger", chance: 0.85 }
      ]
    }
  },
  {
    id: "2-5",
    index: 9,
    chapter: "제2부 · 용담호 물길과 계곡·고원",
    chapterLabel: "제2부 · 용담호 물길과 계곡·고원",
    name: "2-5 정천·주천 고원 약초 능선",
    regionTitle: "정천면 · 주천면 고원 약초 능선",
    recAccuracy: 325,
    recPower: 22000,
    loreSummary: "산간 고원의 맑은 바람 속에 자라난 귀한 약초와 산나물 기운을 노리는 산적단과 기운을 탐하는 도술 괴이들이 능선을 점거한 곳입니다.",
    monsterReason: "약초 공물을 가로채는 정예 포졸귀와 이중 장부를 쥔 세곡 아전귀가 고원 능선을 틀어막고 있습니다.",
    maxMonsters: 23,
    spawnInterval: 0.72,
    theme: {
      groundBase: "#1c1816",
      groundTile: "#28221e",
      accentColor: "#f59e0b",
      fogColor: "rgba(96, 66, 28, 0.24)",
      propType: "market"
    },
    monsters: [
      {
        id: "monster_pojol_ridge",
        type: "monster_pojol",
        name: "고원 관로 정예 포졸귀",
        color: "#4a4e69",
        accent: "#f59e0b",
        hp: 24500,
        atk: 210,
        evasion: 322,
        speed: 96,
        radius: 20,
        exp: 1320,
        gold: [1200, 1650],
        soulChance: 0.42,
        drops: [
          { itemId: "jeongcheon_persimmon_pack", chance: 0.18 },
          { itemId: "broken_corrupt_seal", chance: 0.16 }
        ]
      },
      {
        id: "monster_ajeon_ridge",
        type: "monster_ajeon",
        name: "세곡 약탈 정예 아전귀",
        color: "#6d3b5e",
        accent: "#fbbf24",
        hp: 26800,
        atk: 224,
        evasion: 328,
        speed: 96,
        radius: 20,
        exp: 1450,
        gold: [1300, 1780],
        soulChance: 0.44,
        drops: [
          { itemId: "hole_grain_measure", chance: 0.18 },
          { itemId: "jeongcheon_persimmon_pack", chance: 0.15 }
        ]
      }
    ],
    boss: {
      id: "boss_ridge_satto_chief",
      type: "monster_satto",
      name: "고원 수탈 흑사또 총관",
      titleTag: "정천·주천 세곡 착복의 우두머리",
      color: "#881337",
      accent: "#ffd166",
      hp: 450000,
      atk: 245,
      evasion: 334,
      speed: 96,
      radius: 42,
      bossScale: 2.3,
      knockbackImmune: true,
      pattern: "satto_seal_drop",
      exp: 21000,
      gold: [24000, 31000],
      soulCount: 64,
      drops: [
        { itemId: "broken_corrupt_seal", chance: 0.90 },
        { itemId: "jeongcheon_persimmon_pack", chance: 0.85 }
      ]
    }
  },
  // ===== 제3부 · 읍·면 심부 및 진안고원 최심부 (3-1 ~ 3-5) =====
  {
    id: "3-1",
    index: 10,
    chapter: "제3부 · 읍·면 심부 및 진안고원 최심부",
    chapterLabel: "제3부 · 읍·면 심부 및 진안고원 최심부",
    name: "3-1 백운·성수 들녘 순찰로",
    regionTitle: "백운면 · 성수면 고원 농경 들녘",
    recAccuracy: 360,
    recPower: 29500,
    loreSummary: "농경지와 들녘에서 거둔 곡식과 엽전을 부당하게 거둬들이려는 수탈 무리와 들판 도깨비들이 밤마다 순찰로를 어지럽히는 들녘입니다.",
    monsterReason: "들녘 곡식을 노리는 중갑 솥뚜껑 도깨비와 선봉 흑염 무사단이 순찰로를 점거했습니다.",
    maxMonsters: 24,
    spawnInterval: 0.70,
    theme: {
      groundBase: "#151d1a",
      groundTile: "#1d2925",
      accentColor: "#34d399",
      fogColor: "rgba(28, 72, 56, 0.24)",
      propType: "market"
    },
    monsters: [
      {
        id: "dokkaebi_cauldron_baekun",
        type: "dokkaebi_cauldron",
        name: "들녘 중갑 솥뚜껑 도깨비",
        color: "#4d5e4a",
        accent: "#34d399",
        hp: 36500,
        atk: 265,
        evasion: 356,
        speed: 90,
        radius: 23,
        exp: 1850,
        gold: [1700, 2300],
        soulChance: 0.44,
        drops: [
          { itemId: "old_paeraengi", chance: 0.18 },
          { itemId: "jinan_ginseng_root", chance: 0.16 }
        ]
      },
      {
        id: "monster_warrior_baekun",
        type: "monster_warrior",
        name: "성수산 선봉 흑염 무사",
        color: "#31105c",
        accent: "#34d399",
        hp: 39800,
        atk: 282,
        evasion: 364,
        speed: 102,
        radius: 23,
        exp: 2020,
        gold: [1850, 2500],
        soulChance: 0.46,
        drops: [
          { itemId: "golden_geumcheok_shard", chance: 0.15 },
          { itemId: "broken_yukmo_club", chance: 0.17 }
        ]
      }
    ],
    boss: {
      id: "boss_baekun_ssireum_general",
      type: "dokkaebi_ssireum",
      name: "들녘 약탈 외다리 대장군",
      titleTag: "흑염 선봉대를 이끄는 파쇄 장수",
      color: "#9a3412",
      accent: "#34d399",
      hp: 650000,
      atk: 310,
      evasion: 370,
      speed: 110,
      radius: 42,
      bossScale: 2.3,
      knockbackImmune: true,
      pattern: "ssireum_charge",
      exp: 29500,
      gold: [33000, 42000],
      soulCount: 74,
      drops: [
        { itemId: "broken_yukmo_club", chance: 0.90 },
        { itemId: "jinan_ginseng_root", chance: 0.85 }
      ]
    }
  },
  {
    id: "3-2",
    index: 11,
    chapter: "제3부 · 읍·면 심부 및 진안고원 최심부",
    chapterLabel: "제3부 · 읍·면 심부 및 진안고원 최심부",
    name: "3-2 마령·안천 산간 고갯길",
    regionTitle: "마령면 · 안천면 첩첩산중 고갯길",
    recAccuracy: 395,
    recPower: 39000,
    loreSummary: "고원 관문을 지나는 물자와 은닉 엽전을 빼돌리려는 밀수 호위대와 산적패가 험한 고갯길 곳곳에 매복한 고갯길입니다.",
    monsterReason: "짙은 산간 안개 속 정예 수귀와 매복한 청자 귀화가 은닉 엽전 수송로를 봉쇄했습니다.",
    maxMonsters: 24,
    spawnInterval: 0.70,
    theme: {
      groundBase: "#0f1722",
      groundTile: "#172334",
      accentColor: "#2dd4bf",
      fogColor: "rgba(24, 68, 78, 0.29)",
      propType: "forest"
    },
    monsters: [
      {
        id: "monster_water_ancheon",
        type: "monster_water",
        name: "안천 흑무 정예 수귀",
        color: "#155e75",
        accent: "#2dd4bf",
        hp: 53000,
        atk: 330,
        evasion: 392,
        speed: 100,
        radius: 21,
        exp: 2600,
        gold: [2350, 3200],
        soulChance: 0.46,
        drops: [
          { itemId: "yongdam_black_scale", chance: 0.18 },
          { itemId: "fox_spirit_orb", chance: 0.16 }
        ]
      },
      {
        id: "monster_fire_maryeong",
        type: "monster_fire",
        name: "마령 고개 청자 귀화",
        color: "#6d28d9",
        accent: "#5eead4",
        hp: 49500,
        atk: 348,
        evasion: 400,
        speed: 106,
        radius: 19,
        isRanged: true,
        attackRange: 235,
        exp: 2800,
        gold: [2550, 3450],
        soulChance: 0.48,
        drops: [
          { itemId: "fox_spirit_orb", chance: 0.18 },
          { itemId: "yongdam_black_scale", chance: 0.15 }
        ]
      }
    ],
    boss: {
      id: "boss_ancheon_twin_imugi",
      type: "monster_imugi",
      name: "안천 흑무 쌍두 이무기",
      titleTag: "마령 고개의 검은 독안개 화신",
      color: "#115e59",
      accent: "#2dd4bf",
      hp: 940000,
      atk: 385,
      evasion: 406,
      speed: 108,
      radius: 42,
      bossScale: 2.3,
      knockbackImmune: true,
      pattern: "imugi_poison_mist",
      exp: 42000,
      gold: [46000, 58000],
      soulCount: 86,
      drops: [
        { itemId: "yongdam_black_scale", chance: 0.92 },
        { itemId: "fox_spirit_orb", chance: 0.85 }
      ]
    }
  },
  {
    id: "3-3",
    index: 12,
    chapter: "제3부 · 읍·면 심부 및 진안고원 최심부",
    chapterLabel: "제3부 · 읍·면 심부 및 진안고원 최심부",
    name: "3-3 진안 흑삼·인삼 영지 숲",
    regionTitle: "상전면 · 진안 고원 흑삼·인삼 영지",
    recAccuracy: 435,
    recPower: 52000,
    loreSummary: "오랜 세월 정성을 들여 찌고 말린 흑삼·인삼의 깊은 영기가 피어오르자 기운을 탐내는 요괴와 영지 수호 괴수가 깨어난 숲입니다.",
    monsterReason: "흑삼·인삼 영지의 정기를 흡수한 거석 골렘과 흑염에 물든 영지 수호 석탑병이 숲을 지키고 있습니다.",
    maxMonsters: 24,
    spawnInterval: 0.68,
    theme: {
      groundBase: "#161d14",
      groundTile: "#212c1e",
      accentColor: "#a3e635",
      fogColor: "rgba(44, 78, 32, 0.25)",
      propType: "forest"
    },
    monsters: [
      {
        id: "monster_golem_herb",
        type: "monster_golem",
        name: "약초 영지 거석 골렘",
        color: "#4b5563",
        accent: "#a3e635",
        hp: 78000,
        atk: 410,
        evasion: 432,
        speed: 84,
        radius: 24,
        exp: 3650,
        gold: [3300, 4450],
        soulChance: 0.48,
        drops: [
          { itemId: "jinan_ginseng_root", chance: 0.20 },
          { itemId: "millennium_moss_stone", chance: 0.16 }
        ]
      },
      {
        id: "monster_pagoda_herb",
        type: "monster_pagoda",
        name: "영지 수호 석탑병",
        color: "#5b5575",
        accent: "#bef264",
        hp: 84000,
        atk: 435,
        evasion: 440,
        speed: 92,
        radius: 23,
        exp: 3950,
        gold: [3550, 4800],
        soulChance: 0.50,
        drops: [
          { itemId: "jinan_ginseng_root", chance: 0.18 },
          { itemId: "maisan_tapsa_piece", chance: 0.17 }
        ]
      }
    ],
    boss: {
      id: "boss_herb_greedy_satto",
      type: "monster_satto",
      name: "약초 영지 탐욕 흑사또",
      titleTag: "천년 홍삼 영지를 독점한 탐관 수괴",
      color: "#7f1d1d",
      accent: "#a3e635",
      hp: 1380000,
      atk: 475,
      evasion: 446,
      speed: 98,
      radius: 44,
      bossScale: 2.35,
      knockbackImmune: true,
      pattern: "satto_seal_drop",
      exp: 60000,
      gold: [64000, 82000],
      soulCount: 98,
      drops: [
        { itemId: "jinan_ginseng_root", chance: 0.95 },
        { itemId: "broken_corrupt_seal", chance: 0.90 }
      ]
    }
  },
  {
    id: "3-4",
    index: 13,
    chapter: "제3부 · 읍·면 심부 및 진안고원 최심부",
    chapterLabel: "제3부 · 읍·면 심부 및 진안고원 최심부",
    name: "3-4 진안고원 천지 봉인 관문",
    regionTitle: "진안읍 · 마이산 남부 천지 봉인 관문",
    recAccuracy: 475,
    recPower: 68000,
    loreSummary: "고원 깊숙한 곳의 봉인석이 느슨해지며 갇혀 있던 고대 괴이와 봉인을 지키던 낡은 파수꾼들이 폭주하기 시작한 관문입니다.",
    monsterReason: "폭주한 천지 관문 정예 석탑병과 봉인 틈새로 쏟아진 친위 흑염 무사가 관문을 봉쇄합니다.",
    maxMonsters: 25,
    spawnInterval: 0.66,
    theme: {
      groundBase: "#191326",
      groundTile: "#251c38",
      accentColor: "#f43f5e",
      fogColor: "rgba(96, 28, 62, 0.27)",
      propType: "pagoda"
    },
    monsters: [
      {
        id: "monster_pagoda_gate",
        type: "monster_pagoda",
        name: "천지 관문 정예 석탑병",
        color: "#584c78",
        accent: "#f43f5e",
        hp: 115000,
        atk: 510,
        evasion: 472,
        speed: 94,
        radius: 23,
        exp: 5100,
        gold: [4600, 6200],
        soulChance: 0.52,
        drops: [
          { itemId: "maisan_tapsa_piece", chance: 0.20 },
          { itemId: "millennium_moss_stone", chance: 0.18 }
        ]
      },
      {
        id: "monster_warrior_gate",
        type: "monster_warrior",
        name: "친위 흑염 도깨비 무사",
        color: "#3b0764",
        accent: "#fb7185",
        hp: 126000,
        atk: 545,
        evasion: 482,
        speed: 106,
        radius: 24,
        exp: 5600,
        gold: [5000, 6800],
        soulChance: 0.55,
        drops: [
          { itemId: "golden_geumcheok_shard", chance: 0.18 },
          { itemId: "maisan_tapsa_piece", chance: 0.18 }
        ]
      }
    ],
    boss: {
      id: "boss_seal_gate_captain",
      type: "monster_warrior",
      name: "천지탑 흑염 수호대장",
      titleTag: "금척 제단을 지키는 최후의 수문장",
      color: "#4c0519",
      accent: "#f43f5e",
      hp: 2050000,
      atk: 590,
      evasion: 488,
      speed: 108,
      radius: 44,
      bossScale: 2.35,
      knockbackImmune: true,
      pattern: "king_pagoda_thunder",
      exp: 86000,
      gold: [92000, 118000],
      soulCount: 115,
      drops: [
        { itemId: "maisan_tapsa_piece", chance: 0.95 },
        { itemId: "golden_geumcheok_shard", chance: 0.90 }
      ]
    }
  },
  {
    id: "3-5",
    index: 14,
    chapter: "제3부 · 읍·면 심부 및 진안고원 최심부",
    chapterLabel: "제3부 · 읍·면 심부 및 진안고원 최심부",
    name: "3-5 진안고원 암행 최종 결전처",
    regionTitle: "마이산 암마이봉 정상 · 금척 최후 제단",
    recAccuracy: 520,
    recPower: 90000,
    loreSummary: "진안고원 전체의 기운과 민심, 재물을 어지럽힌 부패 세력의 우두머리와 대괴이가 최후의 결전을 벌이는 암행어사 출두 무대입니다.",
    monsterReason: "금척의 황금 번개를 품은 천지 제단 석탑병과 불멸의 친위 흑염 무사들이 최종 흑막을 호위합니다.",
    maxMonsters: 25,
    spawnInterval: 0.64,
    theme: {
      groundBase: "#14101f",
      groundTile: "#211833",
      accentColor: "#ffd166",
      fogColor: "rgba(116, 76, 22, 0.26)",
      propType: "pagoda"
    },
    monsters: [
      {
        id: "monster_warrior_final",
        type: "monster_warrior",
        name: "금척 친위 흑염 무사",
        color: "#2e1065",
        accent: "#ffd166",
        hp: 172000,
        atk: 640,
        evasion: 516,
        speed: 108,
        radius: 24,
        exp: 7400,
        gold: [6600, 8900],
        soulChance: 0.58,
        drops: [
          { itemId: "golden_geumcheok_shard", chance: 0.22 },
          { itemId: "maisan_tapsa_piece", chance: 0.20 }
        ]
      },
      {
        id: "monster_pagoda_final",
        type: "monster_pagoda",
        name: "천지 제단 황금 석탑병",
        color: "#524372",
        accent: "#fde047",
        hp: 185000,
        atk: 680,
        evasion: 526,
        speed: 98,
        radius: 24,
        exp: 8000,
        gold: [7100, 9600],
        soulChance: 0.60,
        drops: [
          { itemId: "millennium_moss_stone", chance: 0.22 },
          { itemId: "golden_geumcheok_shard", chance: 0.20 }
        ]
      }
    ],
    boss: {
      id: "boss_final_geumcheok_emperor",
      type: "monster_king",
      name: "진안 흑막 · 태고 금척 대왕",
      titleTag: "진안고원 모든 요기를 통솔하는 최종 수괴",
      color: "#4c1d95",
      accent: "#ffd166",
      hp: 3200000,
      atk: 750,
      evasion: 534,
      speed: 106,
      radius: 46,
      bossScale: 2.5,
      knockbackImmune: true,
      pattern: "king_pagoda_thunder",
      exp: 135000,
      gold: [140000, 180000],
      soulCount: 150,
      drops: [
        { itemId: "golden_geumcheok_shard", chance: 1.0 },
        { itemId: "maisan_tapsa_piece", chance: 1.0 },
        { itemId: "millennium_moss_stone", chance: 1.0 }
      ]
    }
  },
  // ===== 제2장 · 전주·완주 감영 (2-1 ~ 2-5, 인덱스 15 ~ 19, T5~T6 상위 장비 파밍) =====
  {
    id: "c2-1",
    displayCode: "2-1",
    chapterGroup: "ch2",
    index: 15,
    chapter: "제2장 · 전주·완주 감영",
    chapterLabel: "제2장 · 전주·완주 감영",
    name: "[제2장] 2-1 풍남문 야간 순찰로",
    regionTitle: "전주시 완산구 · 풍남문 남문 성곽 야간 순찰로",
    recAccuracy: 565,
    recPower: 118000,
    loreSummary: "진안고원의 흑막 배후가 전라감영에 있음을 밝힌 야행어사가 한밤중 굳게 닫힌 전주 풍남문 성곽 순찰로로 잠입했습니다.",
    monsterReason: "부패 감영의 밀명을 받은 철갑 포졸귀와 야간 통행세를 뜯는 감영 순찰 무사들이 성문을 봉쇄하고 있습니다.",
    maxMonsters: 25,
    spawnInterval: 0.64,
    theme: {
      groundBase: "#171824",
      groundTile: "#212336",
      accentColor: "#f59e0b",
      fogColor: "rgba(56, 42, 74, 0.26)",
      propType: "market"
    },
    monsters: [
      {
        id: "c2_pojol_pungnammun",
        type: "monster_pojol",
        name: "풍남문 철갑 포졸귀",
        color: "#3f4663",
        accent: "#f59e0b",
        hp: 255000,
        atk: 820,
        evasion: 560,
        speed: 102,
        radius: 22,
        exp: 10800,
        gold: [9500, 12800],
        soulChance: 0.62,
        drops: [
          { itemId: "broken_yukmo_club", chance: 0.22 },
          { itemId: "broken_corrupt_seal", chance: 0.20 }
        ]
      },
      {
        id: "c2_warrior_pungnammun",
        type: "monster_warrior",
        name: "감영 야간 순찰 무사",
        color: "#3b175c",
        accent: "#fbbf24",
        hp: 280000,
        atk: 870,
        evasion: 570,
        speed: 108,
        radius: 24,
        exp: 11800,
        gold: [10400, 14000],
        soulChance: 0.64,
        drops: [
          { itemId: "golden_geumcheok_shard", chance: 0.20 },
          { itemId: "broken_corrupt_seal", chance: 0.20 }
        ]
      }
    ],
    boss: {
      id: "boss_c2_pungnammun_captain",
      type: "dokkaebi_ssireum",
      name: "수문장 철갑 포교",
      titleTag: "풍남문 야간 봉쇄를 지휘하는 철갑 수문장",
      color: "#9a3412",
      accent: "#fbbf24",
      hp: 4600000,
      atk: 960,
      evasion: 578,
      speed: 112,
      radius: 44,
      bossScale: 2.35,
      knockbackImmune: true,
      pattern: "ssireum_charge",
      exp: 185000,
      gold: [195000, 250000],
      soulCount: 175,
      drops: [
        { itemId: "broken_corrupt_seal", chance: 1.0 },
        { itemId: "golden_geumcheok_shard", chance: 0.90 }
      ]
    }
  },
  {
    id: "c2-2",
    displayCode: "2-2",
    chapterGroup: "ch2",
    index: 16,
    chapter: "제2장 · 전주·완주 감영",
    chapterLabel: "제2장 · 전주·완주 감영",
    name: "[제2장] 2-2 객사 뒷골목 밀거래소",
    regionTitle: "전주시 완산구 · 풍패지관 객사 뒷골목 암시장",
    recAccuracy: 615,
    recPower: 155000,
    loreSummary: "왕의 전패를 모신 전주 객사 뒤편 어두운 골목에서, 진안과 완주에서 수탈한 공물과 은닉 엽전을 빼돌리는 비밀 암시장이 열리고 있습니다.",
    monsterReason: "밀거래 장부를 감춘 환곡 아전귀와 금궤를 지키는 솥뚜껑 철갑 도깨비들이 골목 어귀를 봉쇄했습니다.",
    maxMonsters: 25,
    spawnInterval: 0.62,
    theme: {
      groundBase: "#1e161c",
      groundTile: "#2b1f28",
      accentColor: "#fb7185",
      fogColor: "rgba(98, 36, 58, 0.25)",
      propType: "market"
    },
    monsters: [
      {
        id: "c2_ajeon_gaeksa",
        type: "monster_ajeon",
        name: "객사 암시장 장부 아전귀",
        color: "#6d2849",
        accent: "#fb7185",
        hp: 365000,
        atk: 1040,
        evasion: 610,
        speed: 100,
        radius: 22,
        exp: 15200,
        gold: [13800, 18500],
        soulChance: 0.64,
        drops: [
          { itemId: "hole_grain_measure", chance: 0.22 },
          { itemId: "forged_ginseng_ledger", chance: 0.22 }
        ]
      },
      {
        id: "c2_cauldron_gaeksa",
        type: "dokkaebi_cauldron",
        name: "밀거래소 철갑 방패 도깨비",
        color: "#52525b",
        accent: "#f43f5e",
        hp: 405000,
        atk: 1100,
        evasion: 620,
        speed: 94,
        radius: 24,
        exp: 16500,
        gold: [14800, 19800],
        soulChance: 0.66,
        drops: [
          { itemId: "broken_corrupt_seal", chance: 0.22 },
          { itemId: "jeongcheon_persimmon_pack", chance: 0.20 }
        ]
      }
    ],
    boss: {
      id: "boss_c2_gaeksa_tycoon",
      type: "monster_satto",
      name: "거상 만석꾼 진대감",
      titleTag: "전주 암시장과 감영 뇌물을 주무르는 흑막 거상",
      color: "#881337",
      accent: "#ffd166",
      hp: 6700000,
      atk: 1220,
      evasion: 628,
      speed: 102,
      radius: 44,
      bossScale: 2.38,
      knockbackImmune: true,
      pattern: "satto_seal_drop",
      exp: 260000,
      gold: [275000, 350000],
      soulCount: 205,
      drops: [
        { itemId: "forged_ginseng_ledger", chance: 1.0 },
        { itemId: "broken_corrupt_seal", chance: 1.0 }
      ]
    }
  },
  {
    id: "c2-3",
    displayCode: "2-3",
    chapterGroup: "ch2",
    index: 17,
    chapter: "제2장 · 전주·완주 감영",
    chapterLabel: "제2장 · 전주·완주 감영",
    name: "[제2장] 2-3 완산칠봉 도깨비 숲",
    regionTitle: "전주시 완산구 · 완산칠봉 깊은 밤 도깨비 숲길",
    recAccuracy: 670,
    recPower: 205000,
    loreSummary: "전주 시내를 내려다보는 완산칠봉 능선 숲에 감영의 비술로 풀려난 환혹의 안개가 퍼져 백성들과 첩자들의 정신을 홀리고 있습니다.",
    monsterReason: "완산칠봉 숲속에서 춤추는 자색 현혹 도깨비불과 환술에 물든 몽당비 도깨비 무리가 사방에서 습격합니다.",
    maxMonsters: 25,
    spawnInterval: 0.60,
    theme: {
      groundBase: "#141026",
      groundTile: "#1e183a",
      accentColor: "#c084fc",
      fogColor: "rgba(92, 42, 138, 0.28)",
      propType: "forest"
    },
    monsters: [
      {
        id: "c2_fire_wansan",
        type: "monster_fire",
        name: "완산칠봉 현혹 도깨비불",
        color: "#9333ea",
        accent: "#e9d5ff",
        hp: 510000,
        atk: 1320,
        evasion: 668,
        speed: 110,
        radius: 19,
        isRanged: true,
        attackRange: 240,
        exp: 21500,
        gold: [19500, 26000],
        soulChance: 0.68,
        drops: [
          { itemId: "fox_spirit_orb", chance: 0.24 },
          { itemId: "jinan_ginseng_root", chance: 0.20 }
        ]
      },
      {
        id: "c2_broom_wansan",
        type: "dokkaebi_broom",
        name: "칠봉 환술 도깨비",
        color: "#6b21a8",
        accent: "#c084fc",
        hp: 555000,
        atk: 1400,
        evasion: 676,
        speed: 104,
        radius: 20,
        exp: 23500,
        gold: [21000, 28200],
        soulChance: 0.70,
        drops: [
          { itemId: "fox_spirit_orb", chance: 0.22 },
          { itemId: "old_paeraengi", chance: 0.22 }
        ]
      }
    ],
    boss: {
      id: "boss_c2_wansan_fox",
      type: "dokkaebi_fox",
      name: "천년 구미호 현혹령",
      titleTag: "완산칠봉 숲을 환술로 뒤덮은 감영의 요호",
      color: "#581c87",
      accent: "#f0abfc",
      hp: 9600000,
      atk: 1560,
      evasion: 688,
      speed: 116,
      radius: 42,
      bossScale: 2.35,
      knockbackImmune: false,
      pattern: "fox_illusion",
      exp: 365000,
      gold: [380000, 485000],
      soulCount: 240,
      drops: [
        { itemId: "fox_spirit_orb", chance: 1.0 },
        { itemId: "jinan_ginseng_root", chance: 0.95 }
      ]
    }
  },
  {
    id: "c2-4",
    displayCode: "2-4",
    chapterGroup: "ch2",
    index: 18,
    chapter: "제2장 · 전주·완주 감영",
    chapterLabel: "제2장 · 전주·완주 감영",
    name: "[제2장] 2-4 전주천 수문 비밀 창고",
    regionTitle: "전주시 완산구 · 전주천 지하 수문 비자금 창고",
    recAccuracy: 730,
    recPower: 270000,
    loreSummary: "전주천 물길 아래 숨겨진 감영 비밀 수문 창고에는 팔도에서 긁어모은 은닉 금괴와 조세 장부가 산처럼 쌓여 있습니다.",
    monsterReason: "수문 아래 독기에 젖은 심연 수귀와 비자금 창고를 사수하는 거석 골렘들이 침입자를 막아섭니다.",
    maxMonsters: 25,
    spawnInterval: 0.58,
    theme: {
      groundBase: "#0c1824",
      groundTile: "#132638",
      accentColor: "#22d3ee",
      fogColor: "rgba(18, 72, 92, 0.29)",
      propType: "river"
    },
    monsters: [
      {
        id: "c2_water_jeonjucheon",
        type: "monster_water",
        name: "수문 창고 심연 수귀",
        color: "#0e7490",
        accent: "#22d3ee",
        hp: 740000,
        atk: 1720,
        evasion: 726,
        speed: 106,
        radius: 22,
        exp: 31000,
        gold: [28500, 38000],
        soulChance: 0.72,
        drops: [
          { itemId: "yongdam_black_scale", chance: 0.24 },
          { itemId: "hole_grain_measure", chance: 0.22 }
        ]
      },
      {
        id: "c2_golem_jeonjucheon",
        type: "monster_golem",
        name: "비자금 수호 석문 골렘",
        color: "#334155",
        accent: "#38bdf8",
        hp: 820000,
        atk: 1840,
        evasion: 736,
        speed: 90,
        radius: 25,
        exp: 34000,
        gold: [31000, 41500],
        soulChance: 0.74,
        drops: [
          { itemId: "millennium_moss_stone", chance: 0.24 },
          { itemId: "broken_corrupt_seal", chance: 0.24 }
        ]
      }
    ],
    boss: {
      id: "boss_c2_ibang_treasurer",
      type: "monster_imugi",
      name: "감영 비자금 총책 이방",
      titleTag: "전주천 수문 비자금과 독무 결계를 총괄하는 흑막 이방",
      color: "#155e75",
      accent: "#22d3ee",
      hp: 14200000,
      atk: 2050,
      evasion: 744,
      speed: 112,
      radius: 45,
      bossScale: 2.4,
      knockbackImmune: true,
      pattern: "imugi_poison_mist",
      exp: 520000,
      gold: [540000, 690000],
      soulCount: 280,
      drops: [
        { itemId: "yongdam_black_scale", chance: 1.0 },
        { itemId: "hole_grain_measure", chance: 1.0 }
      ]
    }
  },
  {
    id: "c2-5",
    displayCode: "2-5",
    chapterGroup: "ch2",
    index: 19,
    chapter: "제2장 · 전주·완주 감영",
    chapterLabel: "제2장 · 전주·완주 감영",
    name: "[제2장] 2-5 전라감영 선화당 결전",
    regionTitle: "전주시 완산구 · 전라감영 선화당 본영 대청",
    recAccuracy: 800,
    recPower: 360000,
    loreSummary: "전라도의 모든 수탈과 요괴 결탁을 조종해 온 탐관오리 전라감사가 선화당 본영에서 최후의 호위 군세를 이끌고 야행어사와 맞섭니다.",
    monsterReason: "감영 최정예 흑염 친위 무사와 선화당을 지키는 황금 석탑 수호병들이 어사출두를 저지합니다.",
    maxMonsters: 26,
    spawnInterval: 0.56,
    theme: {
      groundBase: "#18101c",
      groundTile: "#26182c",
      accentColor: "#ffd166",
      fogColor: "rgba(128, 42, 36, 0.27)",
      propType: "pagoda"
    },
    monsters: [
      {
        id: "c2_warrior_seonhwadang",
        type: "monster_warrior",
        name: "선화당 친위 흑염 무사",
        color: "#450a0a",
        accent: "#ffd166",
        hp: 1120000,
        atk: 2320,
        evasion: 794,
        speed: 112,
        radius: 25,
        exp: 46000,
        gold: [42000, 56000],
        soulChance: 0.76,
        drops: [
          { itemId: "golden_geumcheok_shard", chance: 0.25 },
          { itemId: "maisan_tapsa_piece", chance: 0.24 }
        ]
      },
      {
        id: "c2_pagoda_seonhwadang",
        type: "monster_pagoda",
        name: "감영 금척 석탑 수호병",
        color: "#581c87",
        accent: "#fde047",
        hp: 1220000,
        atk: 2480,
        evasion: 806,
        speed: 102,
        radius: 25,
        exp: 50000,
        gold: [46000, 61000],
        soulChance: 0.78,
        drops: [
          { itemId: "maisan_tapsa_piece", chance: 0.25 },
          { itemId: "millennium_moss_stone", chance: 0.25 }
        ]
      }
    ],
    boss: {
      id: "boss_c2_jeolla_governor",
      type: "monster_king",
      name: "탐관오리 전라감사",
      titleTag: "전라감영 선화당을 장악한 부패 수괴 · 제2장 최종 보스",
      color: "#7f1d1d",
      accent: "#ffd166",
      hp: 22000000,
      atk: 2800,
      evasion: 816,
      speed: 110,
      radius: 48,
      bossScale: 2.55,
      knockbackImmune: true,
      pattern: "king_pagoda_thunder",
      exp: 820000,
      gold: [850000, 1100000],
      soulCount: 360,
      drops: [
        { itemId: "golden_geumcheok_shard", chance: 1.0 },
        { itemId: "maisan_tapsa_piece", chance: 1.0 },
        { itemId: "broken_corrupt_seal", chance: 1.0 }
      ]
    }
  }
];

/**
 * 일일 던전: 탐관의 비밀 내아 (도깨비 엽전 금고 - 45초 타임어택)
 * 보너스 몬스터: 엽전 궤짝 도깨비 (공격하지 않고 도주하며 피격마다 대량 엽전 산란)
 */
export const DAILY_DUNGEON = {
  id: "secret_naea_vault",
  name: "탐관의 비밀 내아 (도깨비 엽전 금고)",
  durationSec: 45,
  dailyMaxTickets: 3,
  maxMonsters: 24,
  spawnInterval: 0.42,
  theme: {
    groundBase: "#21190d",
    groundTile: "#2e2312",
    accentColor: "#ffd166",
    fogColor: "rgba(255, 209, 102, 0.12)",
    propType: "vault"
  },
  monsters: [
    {
      id: "monster_mimic",
      type: "monster_mimic",
      name: "엽전 궤짝 도깨비",
      color: "#8d5524",
      accent: "#ffd166",
      hp: 420,
      atk: 0,
      evasion: 72,
      speed: 122,
      radius: 20,
      isMimic: true,
      hitGold: [18, 34],
      exp: 26,
      gold: [110, 175],
      soulChance: 0.30,
      drops: []
    },
    {
      id: "monster_mimic_giant",
      type: "monster_mimic",
      name: "대왕 엽전 궤짝 도깨비",
      titleTag: "탐관의 비자금 금고지기",
      color: "#b07d3b",
      accent: "#fff3b0",
      hp: 1450,
      atk: 0,
      evasion: 75,
      speed: 96,
      radius: 28,
      bossScale: 1.65,
      isMimic: true,
      hitGold: [42, 75],
      exp: 75,
      gold: [360, 540],
      soulChance: 0.75,
      drops: []
    }
  ]
};

/**
 * 주막 보급소 상점 데이터
 */
export const INN_SHOP = {
  potions: [
    { id: "pot_10", name: "진안 홍삼 진액 10병", emoji: "🧪", count: 10, priceGold: 120, desc: "최대 체력의 48% + 75를 즉시 회복하는 명품 홍삼 농축액입니다." },
    { id: "pot_50", name: "진안 홍삼 진액 50병 (묶음 할인)", emoji: "🏺", count: 50, priceGold: 540, desc: "장시간 자동 사냥을 위한 넉넉한 보급 꾸러미입니다. (10% 할인)" },
    { id: "pot_200", name: "진안 홍삼 진액 200병 (대상단 상자)", emoji: "📦", count: 200, priceGold: 1950, desc: "밤샘 방치 사냥에도 끄떡없는 대용량 보급 상자입니다." }
  ],
  foods: [
    {
      id: "buckwheat_jelly",
      name: "고원 메밀묵 사발",
      emoji: "🥣",
      durationSec: 300,
      priceGold: 220,
      statText: "5분간 명중 +15",
      desc: "머리를 맑게 해 상위 사냥터 도깨비와 여우의 회피를 파훼합니다."
    },
    {
      id: "seongsu_makgeolli",
      name: "성수 막걸리 한 동이",
      emoji: "🍶",
      durationSec: 300,
      priceGold: 260,
      statText: "5분간 공격력 +20%",
      desc: "호기로운 기운이 솟구쳐 검기와 도술 피해량이 20% 상승합니다."
    },
    {
      id: "black_ginseng_tea",
      name: "마이산 흑삼차",
      emoji: "🍵",
      durationSec: 300,
      priceGold: 260,
      statText: "5분간 공격속도 +20%",
      desc: "진안 구증구포 흑삼의 진기로 연격 속도가 20% 빨라집니다."
    }
  ]
};

/**
 * 진안 특산물 & 전리품 도감 (설화 12종, 복합 스탯 및 명중/공격력/최대체력 필터 완벽 지원)
 */
export const CODEX_ITEMS = [
  {
    id: "old_paeraengi",
    name: "낡은 패랭이",
    emoji: "👒",
    stageLabel: "1-1 장터 고개",
    reqCount: 3,
    statType: "accuracy",
    bonuses: { accuracy: 7 },
    statText: "명중 +7",
    desc: "밤안개 장터 고개를 떠돌던 몽당비 도깨비가 쓰던 낡은 패랭이."
  },
  {
    id: "broken_yukmo_club",
    name: "부러진 육모방망이",
    emoji: "🪵",
    stageLabel: "1-1 장터 고개",
    reqCount: 3,
    statType: "atk",
    bonuses: { atk: 10 },
    statText: "공격력 +10",
    desc: "장세를 억지로 뜯어내던 수탈 포졸귀가 휘두르다 부러진 방망이."
  },
  {
    id: "forged_ginseng_ledger",
    name: "위조된 산삼 공물장",
    emoji: "📜",
    stageLabel: "1-2 삼나무 숲길",
    reqCount: 3,
    statType: "accuracy",
    bonuses: { accuracy: 12 },
    statText: "명중 +12",
    desc: "호방 여우가 백성의 산삼 공물을 빼돌리기 위해 꾸민 이중 장부."
  },
  {
    id: "fox_spirit_orb",
    name: "백년 여우 구슬",
    emoji: "🔮",
    stageLabel: "1-2 삼나무 숲길",
    reqCount: 3,
    statType: "critRate",
    bonuses: { critRate: 0.01 },
    statText: "치명타율 +1%",
    desc: "백년 묵은 둔갑 여우의 요력이 응결되어 급소를 꿰뚫게 하는 영옥."
  },
  {
    id: "hole_grain_measure",
    name: "구멍 난 되박",
    emoji: "🪣",
    stageLabel: "1-3 수몰 나루",
    reqCount: 3,
    statType: "maxHp",
    bonuses: { maxHp: 40 },
    statText: "최대 체력 +40",
    desc: "환곡 아전귀가 눈속임으로 곡식을 착복할 때 쓰던 밑 빠진 되박."
  },
  {
    id: "yongdam_black_scale",
    name: "용담 흑린 비늘",
    emoji: "🐉",
    stageLabel: "1-3 수몰 나루",
    reqCount: 3,
    statType: "accuracy",
    bonuses: { accuracy: 14 },
    statText: "명중 +14",
    desc: "수몰 나루 깊은 물안개 속에서 빛을 반사하는 흑린 이무기의 비늘."
  },
  {
    id: "jinan_ginseng_root",
    name: "진안 홍삼 뿌리",
    emoji: "🥕",
    stageLabel: "1-3 수몰 나루",
    reqCount: 3,
    statType: "atk",
    bonuses: { atk: 15, maxHp: 50 },
    statText: "공격력 +15, 최대 체력 +50",
    desc: "진안고원의 서늘한 기운을 머금어 기혈과 근력을 함께 북돋는 명약."
  },
  {
    id: "jeongcheon_persimmon_pack",
    name: "정천 곶감 꾸러미",
    emoji: "🍊",
    stageLabel: "1-4 구름 벼랑",
    reqCount: 4,
    statType: "accuracy",
    bonuses: { accuracy: 15 },
    statText: "명중 +15",
    desc: "고원 찬 바람에 꾸덕하게 말려 눈을 맑게 해주는 정천면 특산 곶감."
  },
  {
    id: "broken_corrupt_seal",
    name: "탐관의 깨진 옥새",
    emoji: "🟥",
    stageLabel: "1-4 구름 벼랑",
    reqCount: 3,
    statType: "accuracy",
    bonuses: { atk: 22, accuracy: 10 },
    statText: "공격력 +22, 명중 +10",
    desc: "금두꺼비 흑사또가 수탈 문서마다 찍어대던 붉은 관인의 파편."
  },
  {
    id: "millennium_moss_stone",
    name: "천년 이끼 돌조각",
    emoji: "🪨",
    stageLabel: "1-5 돌탑 봉우리",
    reqCount: 4,
    statType: "def",
    bonuses: { def: 8 },
    statText: "방어력 +8",
    desc: "천년 세월 풍파를 견뎌내어 어사의 도포에 강인한 수호력을 더하는 돌."
  },
  {
    id: "golden_geumcheok_shard",
    name: "황금 금척 파편",
    emoji: "📏",
    stageLabel: "1-5 돌탑 봉우리",
    reqCount: 3,
    statType: "accuracy",
    bonuses: { atk: 30, accuracy: 18, maxHp: 100 },
    statText: "공격력 +30, 명중 +18, 최대 체력 +100",
    desc: "마이산 설화 속 하늘의 금자(金尺)에서 떨어져 나온 신비로운 황금 조각."
  },
  {
    id: "maisan_tapsa_piece",
    name: "마이산 탑사 돌탑 조각",
    emoji: "🗿",
    stageLabel: "1-5 돌탑 봉우리",
    reqCount: 4,
    statType: "accuracy",
    bonuses: { accuracy: 20 },
    statText: "명중 +20",
    desc: "폭풍우에도 흔들리지 않는 마이산 탑사의 영험한 기운이 서린 돌조각."
  }
];
