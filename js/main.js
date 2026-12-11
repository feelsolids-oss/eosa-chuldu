import {
  HERO_CONFIG,
  MAPAE_TIERS,
  UPGRADE_DEFS,
  getUpgradeCost,
  getExpRequired,
  computeHeroStats,
  CODEX_STAR_MAX,
  getCodexStarUpgradeCost
} from "./config/heroConfig.js";
import {
  WORLD_CONFIG,
  VILLAGE_STAGE,
  STAGES,
  DAILY_DUNGEON,
  CODEX_ITEMS,
  SUMMON_MONSTER_TEMPLATES
} from "./config/gameData.js";
import { createHeroSpriteBank, createMonsterSpriteBank } from "./utils/spriteExtractor.js";
import { Hero } from "./entities/Hero.js";
import { Monster } from "./entities/Monster.js";
import { CombatSystem } from "./systems/CombatSystem.js";
import { UiSystem } from "./systems/UiSystem.js";
import { GuardianSystem, ensureGuardianSaveState } from "./systems/GuardianSystem.js";
import { WorldRenderer } from "./systems/WorldRenderer.js";
import { EquipmentSystem, ensureEquipmentSaveState } from "./systems/EquipmentSystem.js";
import { OfflineSystem } from "./systems/OfflineSystem.js";
import { AudioSystem } from "./systems/AudioSystem.js";
import { OpeningSceneSystem } from "./systems/OpeningSceneSystem.js";
import { BattleCinemaSystem } from "./systems/BattleCinemaSystem.js";
import {
  QuestAndNpcSystem,
  ensureQuestSaveState,
  computeBulkUpgradePlan
} from "./systems/QuestAndNpcSystem.js";
import { LightingSystem } from "./systems/LightingSystem.js";
import { CloudSyncGuard } from "./utils/syncGuard.js";
import {
  CloudRankingSystem,
  ensureProfileSaveState,
  computeUnifiedCombatPower
} from "./systems/CloudRankingSystem.js";
import { PwaAndShareSystem } from "./systems/PwaAndShareSystem.js";
import {
  TowerAndEventSystem,
  ensureTowerAndEventSaveState
} from "./systems/TowerAndEventSystem.js";

const SAVE_KEY = "eosa_chuldu_jinan_save_v1";

function getTodayDateString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

class EosaGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");

    let hadExistingSave = false;
    try {
      hadExistingSave = Boolean(localStorage.getItem(SAVE_KEY));
    } catch (_) {
      hadExistingSave = false;
    }

    this.state = this.loadGame();
    this.isPausedInTitle = true;
    this.serverTimeOffsetMs = 0;
    this.hasServerTime = false;
    this.isPowerSaveMode = false;
    this.powerSaveSimAccum = 0;
    this.powerSaveUiAccum = 0;
    this.powerSaveShiftAccum = 0;
    this.powerSaveSession = null;
    this.lastUserActivityMs = performance.now();
    this._wakeLock = null;
    const prevLastActiveAt = Number(this.state.lastActiveAt) || 0;
    const prevLastStageId = this.state.lastStageId || null;

    // 1. 캐릭터 & 진안 설화·탐관오리·수호령 스프라이트 시트 슬라이서 초기화 (IndexedDB EosaSpriteCache_v2 캐싱)
    this.spriteBank = createHeroSpriteBank(() => {
      if (this.ui) this.ui.renderSpriteIcons();
    });
    this.monsterSpriteBank = createMonsterSpriteBank(() => {
      if (this.ui && this.ui.activeModalId === "modal-guardian") {
        this.ui.refreshOpenModal();
      }
    });

    // 2. 사운드 시스템, 주인공, 마패·수호령 시스템 및 전투 시스템 생성
    this.audioSystem = new AudioSystem();
    this.hero = new Hero(this.spriteBank);
    this.hero.audioSystem = this.audioSystem;
    this.combat = new CombatSystem({
      onMonsterKilled: (monster, exp) => this.onMonsterKilled(monster, exp),
      onLootCollected: (loot) => this.onLootCollected(loot),
      onSpawnMinions: (templateKey, x, y, count) => this.spawnBossMinions(templateKey, x, y, count),
      onCritHit: () => {
        if (this.audioSystem) this.audioSystem.playCrit();
      },
      onBossImpact: (kind) => {
        if (!this.audioSystem) return;
        if (kind === "thunder") this.audioSystem.playThunder();
        else this.audioSystem.playBossImpact(kind);
      }
    });
    this.guardianSystem = new GuardianSystem(this);
    this.hero.guardianSystem = this.guardianSystem;
    this.equipmentSystem = new EquipmentSystem(this);
    this.hero.equipmentSystem = this.equipmentSystem;
    this.worldRenderer = new WorldRenderer();
    this.lightingSystem = new LightingSystem(this);
    this.syncGuard = new CloudSyncGuard();

    this.monsters = [];
    this.activeBoss = null;
    this.stageBossKills = 0;
    this.spawnTimer = 0.2;

    // 일일 던전 & 마이산 천지 봉인탑 & 마을 거점 상태
    this.inDungeon = false;
    this.inTower = false;
    this.inVillage = Boolean(this.state.inVillage);
    this.dungeonTimer = 0;
    this.dungeonEarnedGold = 0;

    // 카메라 상태 & 반응형 줌 (데스크톱 >=900px: 1.38x, 모바일: 1.15x)
    const defaultZoom = window.innerWidth >= 900 ? 1.38 : 1.15;
    this.camera = {
      x: this.hero.x,
      y: this.hero.y,
      zoom: defaultZoom,
      targetZoom: defaultZoom
    };

    // 마우스 휠 카메라 시야 줌 조절 (1.0 ~ 1.7, 모달 내부 스크롤은 방해하지 않음)
    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const delta = Math.sign(e.deltaY) * -0.08;
        this.camera.targetZoom = Math.max(1.0, Math.min(1.7, Number((this.camera.targetZoom + delta).toFixed(2))));
      },
      { passive: false }
    );

    // 분당 획득 엽전 / 분당 물약 소모량 슬라이딩 윈도우
    this.economyStartTime = performance.now();
    this.goldHistory = [];
    this.potionHistory = [];

    // 초기 스탯 동기화
    this.recalculateHeroStats(false);

    // 3. UI 시스템, 클라우드 서열·호패, PWA·초대 카드, 보스 시네마, 어명·NPC, 오프라인 정산 & 오프닝 연결
    // (오프라인 보상은 출두 완료 직후 사냥터 진입 시점에 정산 팝업 노출)
    this.cloudRankingSystem = new CloudRankingSystem(this);
    this.pwaAndShareSystem = new PwaAndShareSystem(this);
    this.towerAndEventSystem = new TowerAndEventSystem(this);
    this.ui = new UiSystem(this);
    this.battleCinema = new BattleCinemaSystem(this);
    this.questSystem = new QuestAndNpcSystem(this);
    this.offlineSystem = new OfflineSystem(this, prevLastActiveAt, prevLastStageId);
    this.openingSystem = new OpeningSceneSystem(this, hadExistingSave);

    // Supabase 클라우드 연결 시 서버 기준 시각(최대 1.5초 폴백) 수신 후 오프라인 경과 시간 재검증
    if (this.cloudRankingSystem.isCloudConfigured()) {
      this.cloudRankingSystem.fetchServerTime(1500).then((synced) => {
        if (synced && this.offlineSystem) {
          this.offlineSystem.reverifyWithTrustedTime(prevLastActiveAt, prevLastStageId);
        }
      });
    }

    // 4. 사냥터(또는 마을 거점) 환경 및 초기 도깨비 스폰
    this.buildStageEnvironment();
    if (!this.inVillage) {
      this.populateInitialMonsters();
    }

    // 리사이즈 및 페이지 종료/새로고침 직전 즉시 저장 바인딩
    this.handleResize();
    this.ui.updateHUD();
    this.render();
    this.initPowerSaveListeners();
    window.addEventListener("resize", () => this.handleResize());
    const flushSave = () => this.saveGame();
    window.addEventListener("pagehide", flushSave);
    window.addEventListener("beforeunload", flushSave);
    this.autoSaveAccum = 0;
    this.uiModalRefreshAccum = 0;

    // 메인 루프 시작
    this.lastTimestamp = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  getDefaultState() {
    return {
      level: 1,
      exp: 0,
      tier: HERO_CONFIG.tier,
      gold: 550,
      soul: 5,
      potions: 30,
      potionThreshold: 0.65, // 기본값 65%
      stageIndex: 0,
      unlockedStageIndex: 0,
      inVillage: false,
      autoHunt: true,
      autoBoss: false,
      ultAuto: HERO_CONFIG.mapaeSystem.autoCast,
      skillAuto: {
        crescent: true,
        talisman: true,
        thunder: true
      },
      upgrades: {
        atk: 0,
        maxHp: 0,
        accuracy: 0,
        crit: 0,
        agility: 0
      },
      codexInventory: {},
      codexRegistered: {},
      codexStars: {},
      activeBuffs: {
        buckwheat_jelly: 0,
        seongsu_makgeolli: 0,
        black_ginseng_tea: 0
      },
      dungeonDate: getTodayDateString(),
      dungeonExtraDate: "",
      dungeonTickets: DAILY_DUNGEON.dailyMaxTickets,
      dungeonBestGold: 0,
      bossKills: {},
      geumcheokSeals: 0,
      guardians: {
        equippedId: "guardian_hipmang",
        unlocked: { guardian_hipmang: true, guardian_hyobi: false },
        levels: { guardian_hipmang: 1, guardian_hyobi: 1 },
        hyobiNewlyUnlocked: false
      },
      lastActiveAt: 0,
      lastStageId: "1-1",
      prologueSeen: false,
      fxEnabled: true,
      autoPowerSaveMin: 3
    };
  }

  normalizeMergedState(parsed) {
    const base = this.getDefaultState();
    const merged = ensureTowerAndEventSaveState(
      ensureProfileSaveState(
        ensureQuestSaveState(
          ensureEquipmentSaveState(
            ensureGuardianSaveState({
              ...base,
              ...parsed,
              skillAuto: { ...base.skillAuto, ...(parsed.skillAuto || {}) },
              upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
              codexInventory: { ...(parsed.codexInventory || {}) },
              codexRegistered: { ...(parsed.codexRegistered || {}) },
              codexStars: { ...(parsed.codexStars || {}) },
              activeBuffs: { ...base.activeBuffs, ...(parsed.activeBuffs || {}) }
            })
          )
        )
      )
    );
    const today = getTodayDateString();
    if (merged.dungeonDate !== today) {
      merged.dungeonDate = today;
      merged.dungeonTickets = DAILY_DUNGEON.dailyMaxTickets;
    }

    // 기존 세이브 호환: 15개 관문 보스 처치 기록 / 현재 사냥터 / 퀘스트 최고 도달 구역 / 기존 unlockedStageIndex 중 최댓값으로 해금 보정
    const bossKills = merged.bossKills || {};
    let bossInferredUnlock = 0;
    for (let i = 0; i < STAGES.length - 1; i++) {
      const bId = STAGES[i]?.boss?.id;
      if (bId && (bossKills[bId] || 0) > 0) {
        bossInferredUnlock = Math.max(bossInferredUnlock, i + 1);
      }
    }

    const parsedStageIdx = Math.max(0, Number(parsed.stageIndex) || 0);
    const parsedQuestMax = Math.max(0, Number(parsed.quest?.maxStageIndex) || 0);
    const parsedUnlocked = Math.max(0, Number(parsed.unlockedStageIndex) || 0);
    merged.unlockedStageIndex = Math.min(
      STAGES.length - 1,
      Math.max(0, bossInferredUnlock, parsedStageIdx, parsedQuestMax, parsedUnlocked)
    );
    merged.stageIndex = Math.max(0, Math.min(merged.unlockedStageIndex, Number(merged.stageIndex) || 0));
    merged.inVillage = Boolean(parsed.inVillage);
    merged.dungeonExtraDate = typeof merged.dungeonExtraDate === "string" ? merged.dungeonExtraDate : "";
    const psMin = Number(merged.autoPowerSaveMin);
    merged.autoPowerSaveMin = [0, 3, 5].includes(psMin) ? psMin : 3;

    // 도감 ★1~★5 호환 보정: 이미 등록된 항목은 최소 1성 보장
    if (!merged.codexStars || typeof merged.codexStars !== "object") {
      merged.codexStars = {};
    }
    for (const id of Object.keys(merged.codexRegistered || {})) {
      if (merged.codexRegistered[id]) {
        merged.codexStars[id] = Math.max(1, Math.min(CODEX_STAR_MAX, Number(merged.codexStars[id]) || 1));
      }
    }
    return merged;
  }

  loadGame() {
    const base = this.getDefaultState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        return ensureTowerAndEventSaveState(ensureProfileSaveState(ensureQuestSaveState(ensureEquipmentSaveState(ensureGuardianSaveState(base)))));
      }
      return this.normalizeMergedState(JSON.parse(raw));
    } catch (_) {
      return ensureTowerAndEventSaveState(ensureProfileSaveState(ensureQuestSaveState(ensureEquipmentSaveState(ensureGuardianSaveState(base)))));
    }
  }

  /**
   * 클라우드 호패 복원 또는 Base64 로컬 백업 코드 복원 데이터를 즉시 현재 세션에 반영
   */
  applyRestoredSaveState(restoredRaw) {
    if (!restoredRaw || typeof restoredRaw !== "object") return;
    this.state = this.normalizeMergedState(restoredRaw);
    this.recalculateHeroStats(false);
    if (this.state.inVillage) {
      this.enterVillageBase(false);
    } else {
      this.changeStage(this.state.stageIndex, false);
    }
    if (this.ui) {
      this.ui.populateStageDropdown();
      this.ui.syncPotionThresholdUI();
      this.ui.syncAutoHuntUI();
      this.ui.syncFxButtonUI();
      this.ui.syncAutoPowerSaveUI?.();
      this.ui.updateHUD();
    }
    if (this.questSystem) {
      this.questSystem.lastRenderedSignature = "";
      this.questSystem.update(0);
    }
    if (this.openingSystem) {
      this.openingSystem.hadExistingSave = true;
      this.openingSystem.refreshTitleSummary();
    }
    this.saveGame();
  }

  getTrustedNow() {
    return this.hasServerTime ? Date.now() + this.serverTimeOffsetMs : Date.now();
  }

  saveGame() {
    try {
      if (!this.offlineSystem || !this.offlineSystem.pendingReport) {
        this.state.lastActiveAt = this.getTrustedNow();
        const curStage = STAGES[this.state.stageIndex] || STAGES[0];
        this.state.lastStageId = curStage.id;
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch (_) {
      // 시크릿 모드/용량 초과 시 무시
    }
  }

  handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  getCurrentStageDef() {
    if (this.inVillage) {
      return VILLAGE_STAGE;
    }
    if (this.inTower && this.towerAndEventSystem?.floorDef) {
      return this.towerAndEventSystem.floorDef;
    }
    return this.inDungeon ? DAILY_DUNGEON : STAGES[this.state.stageIndex];
  }

  recalculateHeroStats(keepHpRatio = true) {
    const computed = computeHeroStats(
      this.state,
      CODEX_ITEMS,
      this.hero ? this.hero.isFever : false,
      this.state.activeBuffs,
      this.hero ? this.hero.activeAccDebuff : 0
    );
    // HUD · 오프라인 정산 · 어사 임명장 · 클라우드 서열 보드 모두 동일한 통합 전투력 산식 적용
    computed.combatPower = computeUnifiedCombatPower(computed, this.state.tier || 1);
    this.hero.syncStats(computed, keepHpRatio);
  }

  resetEconomyTracker() {
    this.economyStartTime = performance.now();
    this.goldHistory.length = 0;
    this.potionHistory.length = 0;
  }

  recordGoldGain(amount) {
    this.goldHistory.push({ t: performance.now(), amount });
  }

  recordPotionUsed() {
    this.potionHistory.push({ t: performance.now(), amount: 1 });
  }

  getPerMinuteRates() {
    const now = performance.now();
    const cutoff = now - 60000;
    while (this.goldHistory.length > 0 && this.goldHistory[0].t < cutoff) {
      this.goldHistory.shift();
    }
    while (this.potionHistory.length > 0 && this.potionHistory[0].t < cutoff) {
      this.potionHistory.shift();
    }

    const elapsedSec = Math.max(6, Math.min(60, (now - this.economyStartTime) / 1000));
    const scaleToMin = 60 / elapsedSec;

    let goldSum = 0;
    for (const g of this.goldHistory) goldSum += g.amount;
    let potSum = 0;
    for (const p of this.potionHistory) potSum += p.amount;

    return {
      goldPerMin: goldSum * scaleToMin,
      potPerMin: potSum * scaleToMin
    };
  }

  cycleCameraZoom() {
    const presets = [1.0, 1.38, 1.6];
    let next = presets[0];
    for (let i = 0; i < presets.length; i++) {
      if (this.camera.targetZoom < presets[i] - 0.04) {
        next = presets[i];
        break;
      }
    }
    this.camera.targetZoom = next;
  }

  /**
   * 마을 거점 안전 귀환 (전투·몬스터 젠 중단, 체력 회복, 정비 및 출정 맵 선택 모드)
   * - 중복 클릭 가드 + try/catch/finally + 전환 오버레이 안전 해제 보장
   */
  enterVillageBase(useTransition = true, openDeployStageIdx = null) {
    if (this._villageTransitionLock || this.openingSystem?.isTransitioning) return false;
    this._villageTransitionLock = true;

    const applyVillage = () => {
      try {
        if (this.inDungeon) {
          this.finishDailyDungeon?.(false);
        }
        if (this.inTower && this.towerAndEventSystem) {
          this.towerAndEventSystem.exitTower?.("귀환");
        }

        this.combat?.collectAllRemainingLoot?.();
        this.inDungeon = false;
        this.inTower = false;
        this.inVillage = true;
        if (this.state) this.state.inVillage = true;
        this.activeBoss = null;
        this.battleCinema?.hideBossHudImmediate?.();
        if (Array.isArray(this.monsters)) this.monsters.length = 0;
        if (this.combat) {
          this.combat.hitstopTimer = 0;
          this.combat.shakeTimer = 0;
          this.combat.clearStageHazards?.();
        }
        this.equipmentSystem?.clearFieldDrops?.();
        if (this.hero) {
          if (Array.isArray(this.hero.projectiles)) this.hero.projectiles.length = 0;
          this.hero.hp = this.hero.maxHp;
          this.hero.stunTimer = 0;
          this.hero.activeAccDebuff = 0;
          this.hero.x = WORLD_CONFIG.width * 0.5;
          this.hero.y = WORLD_CONFIG.height * 0.5;
          if (this.camera) {
            this.camera.x = this.hero.x;
            this.camera.y = this.hero.y;
          }
        }
        this.guardianSystem?.snapNearHero?.();

        this.buildStageEnvironment?.();
        this.saveGame?.();
        if (this.ui) {
          this.ui.updateHUD?.();
          this.ui.showToast?.("🏮 [진안읍 야행청 거점 마을]에 안전하게 귀환했습니다. 정비 후 출정할 맵을 선택하세요!");
          if (typeof openDeployStageIdx === "number") {
            this.ui.openDeployMapModal?.(openDeployStageIdx);
          }
        }
      } catch (err) {
        console.error("[Village] enterVillageBase error:", err);
        this.openingSystem?.forceHideInkMistTransition?.();
      } finally {
        this._villageTransitionLock = false;
      }
    };

    try {
      if (useTransition && this.openingSystem) {
        this.openingSystem.playInkMistTransition(applyVillage, () => {
          this._villageTransitionLock = false;
        });
      } else {
        applyVillage();
      }
    } catch (err) {
      console.error("[Village] transition wrapper error:", err);
      this.openingSystem?.forceHideInkMistTransition?.();
      this._villageTransitionLock = false;
    }
    return true;
  }

  /**
   * 마을 거점에서 선택한 사냥터로 출정
   */
  deployFromVillage(newIndex) {
    if (!this.inVillage) {
      if (this.ui) {
        this.ui.showToast("🏮 마을에서 출정할 맵을 선택하세요! 먼저 [마을 귀환]을 눌러 주세요.");
      }
      return false;
    }
    const clamped = Math.max(0, Math.min(STAGES.length - 1, newIndex));
    const maxUnlocked = Math.max(0, this.state.unlockedStageIndex || 0);
    if (clamped > maxUnlocked) {
      if (this.ui) {
        const targetStage = STAGES[clamped];
        this.ui.showToast(`🔒 [${targetStage.name}]은(는) 이전 관문 수괴를 토벌해야 해금됩니다!`);
      }
      return false;
    }
    if (this.openingSystem && this.openingSystem.isTransitioning) return false;

    const doDeploy = () => {
      this.inVillage = false;
      this.state.inVillage = false;
      this.changeStage(clamped, false);
      const st = STAGES[this.state.stageIndex] || STAGES[0];
      if (this.openingSystem) this.openingSystem.showStageGateBanner(st, false);
      if (this.ui) this.ui.showToast(`⚔️ [${st.name}] 출정 개시!`);
    };

    if (this.openingSystem) {
      this.openingSystem.playInkMistTransition(doDeploy, null);
    } else {
      doDeploy();
    }
    return true;
  }

  /**
   * 사냥터 이동 요청: 사냥 중 직접 맵 변경은 차단하고 마을 귀환 후 출정으로 유도
   */
  requestStageTransition(newIndex) {
    const clamped = Math.max(0, Math.min(STAGES.length - 1, newIndex));
    if (!this.inVillage && clamped !== this.state.stageIndex) {
      if (this.ui && this.ui.el.stageSelect) {
        this.ui.el.stageSelect.value = String(this.state.stageIndex);
      }
      if (this.ui) {
        this.ui.showToast("🏮 마을에서 출정할 맵을 선택하세요! 상단 [마을 귀환]으로 돌아가 출정할 수 있습니다.");
      }
      return;
    }
    this.deployFromVillage(clamped);
  }

  changeStage(newIndex, notify = true) {
    const clamped = Math.max(0, Math.min(STAGES.length - 1, newIndex));
    const maxUnlocked = Math.max(0, this.state.unlockedStageIndex || 0);
    if (clamped > maxUnlocked) {
      if (this.ui && this.ui.el.stageSelect) {
        this.ui.el.stageSelect.value = String(this.state.stageIndex);
      }
      if (this.ui) {
        const targetStage = STAGES[clamped];
        this.ui.showToast(`🔒 [${targetStage.name}]은(는) 이전 관문 수괴를 토벌해야 해금됩니다!`);
      }
      return;
    }
    this.inDungeon = false;
    this.inTower = false;
    this.inVillage = false;
    this.state.inVillage = false;
    this.state.stageIndex = clamped;
    this.activeBoss = null;
    if (this.battleCinema) this.battleCinema.hideBossHudImmediate();
    if (this.questSystem) this.questSystem.onStageVisited(clamped);
    this.stageBossKills = 0;
    this.monsters.length = 0;
    this.combat.lootDrops.length = 0;
    this.combat.clearStageHazards();
    if (this.equipmentSystem) this.equipmentSystem.clearFieldDrops();
    this.hero.projectiles.length = 0;

    this.hero.x = WORLD_CONFIG.width * 0.5;
    this.hero.y = WORLD_CONFIG.height * 0.5;
    this.camera.x = this.hero.x;
    this.camera.y = this.hero.y;
    if (this.guardianSystem) this.guardianSystem.snapNearHero();

    this.resetEconomyTracker();
    this.buildStageEnvironment();
    this.populateInitialMonsters();
    this.saveGame();

    if (notify && this.ui) {
      const st = STAGES[clamped];
      this.ui.showToast(`📍 [${st.name}] 진입 (권장 명중 ${st.recAccuracy})`);
    }
  }

  /**
   * 진안 5대 명소 테마 지형 및 랜드마크 오브젝트 구축 (오프스크린 캐싱)
   */
  buildStageEnvironment() {
    const stage = this.getCurrentStageDef();
    if (this.worldRenderer) {
      this.worldRenderer.buildStage(stage, this.inDungeon);
    }
  }

  populateInitialMonsters() {
    const stage = this.getCurrentStageDef();
    const initialCount = Math.floor(stage.maxMonsters * 0.75);
    for (let i = 0; i < initialCount; i++) {
      this.spawnRegularMonster(true);
    }
  }

  spawnRegularMonster(wideSpread = false) {
    const stage = this.getCurrentStageDef();
    if (this.monsters.length >= stage.maxMonsters) return;

    const list = stage.monsters;
    const def = list[Math.floor(Math.random() * list.length)];

    const angle = Math.random() * Math.PI * 2;
    const dist = wideSpread ? (180 + Math.random() * 520) : (320 + Math.random() * 260);
    const pad = 65;
    const x = Math.max(pad, Math.min(WORLD_CONFIG.width - pad, this.hero.x + Math.cos(angle) * dist));
    const y = Math.max(pad, Math.min(WORLD_CONFIG.height - pad, this.hero.y + Math.sin(angle) * dist));

    this.monsters.push(new Monster(def, x, y, false, this.monsterSpriteBank));
  }

  /**
   * 보스 기믹 부하 소환 (백년 호방 여우 분신 3기 / 금두꺼비 흑사또 호위 포졸귀 5기)
   */
  spawnBossMinions(templateKey, originX, originY, count = 3) {
    const def = SUMMON_MONSTER_TEMPLATES[templateKey];
    if (!def) return;
    const pad = 65;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const dist = 68 + Math.random() * 32;
      const mx = Math.max(pad, Math.min(WORLD_CONFIG.width - pad, originX + Math.cos(ang) * dist));
      const my = Math.max(pad, Math.min(WORLD_CONFIG.height - pad, originY + Math.sin(ang) * dist));
      this.monsters.push(new Monster(def, mx, my, false, this.monsterSpriteBank));
      this.combat.spawnShockwave(mx, my, 42, def.accent || "#FFD166", 0.28);
    }
  }

  summonStageBoss() {
    if (this.inDungeon || this.activeBoss) return false;
    if (this.stageBossKills < WORLD_CONFIG.bossSummonKills) return false;

    const stage = STAGES[this.state.stageIndex];
    const angle = Math.random() * Math.PI * 2;
    const bx = Math.max(100, Math.min(WORLD_CONFIG.width - 100, this.hero.x + Math.cos(angle) * 230));
    const by = Math.max(100, Math.min(WORLD_CONFIG.height - 100, this.hero.y + Math.sin(angle) * 200));

    const boss = new Monster(stage.boss, bx, by, true, this.monsterSpriteBank);
    this.activeBoss = boss;
    this.monsters.push(boss);
    this.stageBossKills = 0;

    this.combat.spawnShockwave(bx, by, 180, "#D94E34", 0.45);
    this.combat.addCameraShake(9.5, 0.30, { dirX: 0, dirY: 1 });
    if (this.battleCinema) {
      this.battleCinema.triggerBossEntrance(boss, {
        titleTag: `${stage.name} · 관문 수괴 출현`
      });
    }
    this.ui.showToast(`👹 수배 두목 [${boss.name}] 출현!`);
    return true;
  }

  onMonsterKilled(monster, exp) {
    // 경험치 및 레벨업
    this.state.exp += exp;
    let leveledUp = false;
    while (this.state.exp >= getExpRequired(this.state.level)) {
      this.state.exp -= getExpRequired(this.state.level);
      this.state.level += 1;
      leveledUp = true;
    }

    if (leveledUp) {
      this.recalculateHeroStats(false);
      this.combat.spawnShockwave(this.hero.x, this.hero.y, 160, "#FFD166", 0.45);
      this.combat.spawnFloatingText(this.hero.x, this.hero.y - 68, `LEVEL UP! Lv.${this.state.level}`, "#FFD166", 18, true);
      this.ui.showToast(`✨ 레벨 업! 야행어사 Lv.${this.state.level} 달성!`);
    }

    if (this.questSystem) {
      this.questSystem.onMonsterKilled(monster);
    }

    if (this.inTower && this.towerAndEventSystem) {
      this.towerAndEventSystem.onMonsterKilled(monster);
    } else if (!this.inDungeon) {
      if (this.equipmentSystem) {
        const prevDropLen = this.equipmentSystem.fieldDrops.length;
        this.equipmentSystem.onMonsterKilled(monster);
        if (this.audioSystem && this.equipmentSystem.fieldDrops.length > prevDropLen) {
          for (let i = prevDropLen; i < this.equipmentSystem.fieldDrops.length; i++) {
            if (this.equipmentSystem.fieldDrops[i].hasBeam) {
              this.audioSystem.playRareDrop();
              break;
            }
          }
        }
      }
      if (monster.isBoss && monster === this.activeBoss) {
        this.activeBoss = null;
        if (this.battleCinema) this.battleCinema.hideBossHudImmediate();
        this.ui.showToast(`🏆 [${monster.name}] 토벌 성공! 대량의 전리품이 드랍되었습니다!`);

        // 다음 관문 순차 해금 (강제 이동하지 않아 바닥 보스 전리품·빛기둥 증발 방지)
        const nextStageIndex = this.state.stageIndex + 1;
        if (nextStageIndex < STAGES.length && (this.state.unlockedStageIndex || 0) < nextStageIndex) {
          this.state.unlockedStageIndex = nextStageIndex;
          this.saveGame();
          if (this.ui) {
            this.ui.populateStageDropdown();
            const nextStage = STAGES[nextStageIndex];
            this.ui.showToast(`🔓 신규 관문 [${nextStage.name}] 해금! 상단에서 출두할 수 있습니다.`);
          }
        }

        // 관문 보스 처치 시 20% 확률로 일일 던전 입장권 +1 (최대 5장)
        if ((this.state.dungeonTickets || 0) < 5 && Math.random() < 0.2) {
          this.state.dungeonTickets = Math.min(5, (this.state.dungeonTickets || 0) + 1);
          this.saveGame();
          this.combat.spawnFloatingText(this.hero.x, this.hero.y - 84, "🗝️ 비전 금고 열쇠 +1!", "#FFD166", 15, true);
          if (this.ui) {
            this.ui.showToast("🗝️ 관문 수괴에게서 [비전 금고 열쇠 +1]을 획득했습니다!");
          }
        }

        if (this.guardianSystem) {
          this.guardianSystem.unlockGuardianByBoss(monster.id);
        }
        if (this.cloudRankingSystem) {
          this.cloudRankingSystem.notifyMilestoneReached();
        }
      } else if (!this.activeBoss) {
        this.stageBossKills = Math.min(WORLD_CONFIG.bossSummonKills, this.stageBossKills + 1);
        if (this.state.autoBoss && this.stageBossKills >= WORLD_CONFIG.bossSummonKills) {
          this.summonStageBoss();
        }
      }
    }
  }

  onLootCollected(loot) {
    if (this.audioSystem) {
      this.audioSystem.playLoot();
    }
    if (loot.kind === "gold") {
      const goldMult = 1 + (this.hero.stats?.goldGainMult || 0);
      const finalGold = Math.max(1, Math.round(loot.amount * goldMult));
      this.state.gold += finalGold;
      this.recordGoldGain(finalGold);
      if (this.inDungeon) {
        this.dungeonEarnedGold += finalGold;
      }
    } else if (loot.kind === "soul") {
      const soulMult = 1 + (this.hero.stats?.soulGainMult || 0);
      const bonusSoul = Math.random() < (soulMult - Math.floor(soulMult)) ? 1 : 0;
      const finalSoul = Math.max(1, Math.floor(loot.amount * soulMult) + bonusSoul);
      this.state.soul += finalSoul;
    } else if (loot.kind === "codex" && loot.itemId) {
      this.state.codexInventory[loot.itemId] = (this.state.codexInventory[loot.itemId] || 0) + 1;
    }
  }

  tryUsePotion(isManual = false) {
    if (this.hero.potionCooldown > 0) return false;
    if (this.state.potions <= 0) {
      if (isManual) this.ui.showToast("🧪 홍삼 진액 물약이 없습니다! [주막 상점]에서 보충하세요.");
      return false;
    }
    if (this.hero.hp >= this.hero.maxHp) return false;
    if (!isManual && this.hero.hp / this.hero.maxHp > this.state.potionThreshold) {
      return false;
    }

    this.state.potions -= 1;
    this.hero.potionCooldown = WORLD_CONFIG.potionCooldownSec;
    const healAmount = Math.round(this.hero.maxHp * WORLD_CONFIG.potionHealRatio + WORLD_CONFIG.potionFlatHeal);
    const prevHp = this.hero.hp;
    this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + healAmount);
    const actualHeal = Math.round(this.hero.hp - prevHp);

    this.recordPotionUsed();
    this.combat.spawnFloatingText(this.hero.x, this.hero.y - 54, `+${actualHeal} 홍삼회복`, "#38E4AE", 14, true);
    this.combat.spawnShockwave(this.hero.x, this.hero.y, 58, "#38E4AE", 0.25);
    return true;
  }

  manualCastSkill(skillId) {
    this.hero.castSkill(skillId, this.monsters, this.combat);
  }

  manualTriggerFever() {
    const ok = this.hero.tryTriggerFever(
      this.combat,
      () => {
        this.recalculateHeroStats(true);
        this.ui.showFeverBanner();
        if (this.battleCinema) this.battleCinema.triggerChulduCutIn();
        if (this.audioSystem) this.audioSystem.playChuldu();
      },
      this.monsters
    );
    if (!ok && !this.hero.isFever) {
      this.ui.showToast("마패 게이지가 아직 가득 차지 않았습니다.");
    }
  }

  /**
   * 체력 0 도달 시 방치가 끊기지 않도록 한 단계 안전한 사냥터로 자동 후퇴,
   * HP 최대 회복 및 2.5초 피격 무적(반투명 점멸) 정비 시간을 부여해 연쇄 후퇴를 방지합니다.
   */
  handleHeroRetreat() {
    if (this.inTower && this.towerAndEventSystem) {
      this.recalculateHeroStats(false);
      this.hero.hp = this.hero.maxHp;
      this.hero.grantInvincibility(2.5);
      this.towerAndEventSystem.onHeroDefeated();
      return;
    }
    if (this.inDungeon) {
      this.recalculateHeroStats(false);
      this.hero.hp = this.hero.maxHp;
      this.hero.grantInvincibility(2.5);
      this.finishDailyDungeon(false);
      this.ui.showToast("체력이 소진되어 일일 던전에서 안전 귀환했습니다. (2.5초 무적 정비)");
      return;
    }

    const prevIdx = this.state.stageIndex;
    const safeIdx = Math.max(0, prevIdx - 1);
    this.recalculateHeroStats(false);
    this.hero.hp = this.hero.maxHp;
    this.hero.grantInvincibility(2.5);
    this.changeStage(safeIdx, false);

    if (prevIdx > 0) {
      if (this.openingSystem) {
        this.openingSystem.showStageGateBanner(STAGES[safeIdx], false);
      }
      this.ui.showToast(`⚠️ 체력 소진! [${STAGES[safeIdx].name}] 후퇴 및 2.5초 무적 정비 후 재개합니다.`);
    } else {
      this.ui.showToast("⚠️ 체력 소진! HP 완전 회복 및 2.5초 무적 정비 후 사냥을 재개합니다.");
    }
  }

  // ===== 스탯 강화 / 승급 / 도감 / 주막 / 일일 던전 액션 =====

  buyUpgrade(upgId, mode = 1) {
    const def = UPGRADE_DEFS.find((u) => u.id === upgId);
    if (!def) return false;
    const lv = this.state.upgrades[upgId] || 0;
    const plan = computeBulkUpgradePlan(def, lv, this.state.gold, this.state.soul, mode);
    if (!plan.canBuy || plan.count <= 0) return false;

    this.state.gold -= plan.goldCost;
    this.state.soul -= plan.soulCost;
    this.state.upgrades[upgId] = lv + plan.count;
    if (this.questSystem) {
      this.questSystem.onStatOrSlotEnhanced(plan.count);
    }
    this.recalculateHeroStats(true);
    this.saveGame();
    if (plan.count > 1) {
      this.ui.showToast(`⚡ [${def.name}] +${plan.count}단계 일괄 단련 완료! (+${plan.statGain} ${def.unit})`);
    }
    return true;
  }

  promoteMapaeTier() {
    if (this.guardianSystem) {
      this.guardianSystem.promoteMapae();
    }
  }

  registerCodexItem(itemId) {
    const item = CODEX_ITEMS.find((c) => c.id === itemId);
    if (!item || this.state.codexRegistered[itemId]) return false;
    const owned = this.state.codexInventory[itemId] || 0;
    if (owned < item.reqCount) return false;

    this.state.codexInventory[itemId] = owned - item.reqCount;
    this.state.codexRegistered[itemId] = true;
    if (!this.state.codexStars) this.state.codexStars = {};
    this.state.codexStars[itemId] = 1;
    this.recalculateHeroStats(true);
    this.saveGame();

    const effectText = item.statText || `${item.statLabel} +${item.bonusValue}`;
    this.combat.spawnFloatingText(
      this.hero.x,
      this.hero.y - 68,
      `도감 달성! ★1 ${effectText}`,
      "#38E4AE",
      16,
      true
    );
    this.ui.showToast(`📜 [${item.name}] 도감 ★1 등록 완료! 영구 ${effectText} 상승!`);
    return true;
  }

  upgradeCodexStar(itemId) {
    const itemIndex = CODEX_ITEMS.findIndex((c) => c.id === itemId);
    if (itemIndex < 0) return false;
    const item = CODEX_ITEMS[itemIndex];
    if (!this.state.codexRegistered[itemId]) return false;

    if (!this.state.codexStars) this.state.codexStars = {};
    const curStar = Math.max(1, Number(this.state.codexStars[itemId]) || 1);
    if (curStar >= CODEX_STAR_MAX) return false;

    const { reqItems, reqGold } = getCodexStarUpgradeCost(item, itemIndex, curStar);
    const owned = this.state.codexInventory[itemId] || 0;
    if (owned < reqItems || this.state.gold < reqGold) return false;

    this.state.codexInventory[itemId] = owned - reqItems;
    this.state.gold -= reqGold;
    const nextStar = curStar + 1;
    this.state.codexStars[itemId] = nextStar;

    this.recalculateHeroStats(true);
    this.saveGame();

    if (this.audioSystem) {
      if (nextStar >= CODEX_STAR_MAX) this.audioSystem.playRareDrop();
      else this.audioSystem.playTalisman();
    }
    this.combat.spawnFloatingText(
      this.hero.x,
      this.hero.y - 72,
      `🌟 [${item.name}] ★${nextStar} 단련 성공!`,
      "#FFD166",
      16,
      true
    );
    this.ui.showToast(`🌟 [${item.name}] ★${nextStar} 도감 단련 완료! 영구 스탯이 한층 강화되었습니다!`);
    return true;
  }

  registerAllAvailableCodex() {
    if (!this.state.codexStars) this.state.codexStars = {};
    let regCount = 0;
    let starCount = 0;

    // 1. 미등록(0성->1성) 우선 일괄 등록
    for (const item of CODEX_ITEMS) {
      if (!this.state.codexRegistered[item.id] && (this.state.codexInventory[item.id] || 0) >= item.reqCount) {
        this.state.codexInventory[item.id] -= item.reqCount;
        this.state.codexRegistered[item.id] = true;
        this.state.codexStars[item.id] = 1;
        regCount++;
      }
    }

    // 2. 재료와 엽전이 충분한 1~4성 항목 일괄 단련
    for (let idx = 0; idx < CODEX_ITEMS.length; idx++) {
      const item = CODEX_ITEMS[idx];
      if (!this.state.codexRegistered[item.id]) continue;
      let curStar = Math.max(1, Number(this.state.codexStars[item.id]) || 1);
      while (curStar < CODEX_STAR_MAX) {
        const { reqItems, reqGold } = getCodexStarUpgradeCost(item, idx, curStar);
        const owned = this.state.codexInventory[item.id] || 0;
        if (owned < reqItems || this.state.gold < reqGold) break;
        this.state.codexInventory[item.id] = owned - reqItems;
        this.state.gold -= reqGold;
        curStar += 1;
        this.state.codexStars[item.id] = curStar;
        starCount++;
      }
    }

    if (regCount > 0 || starCount > 0) {
      this.recalculateHeroStats(true);
      this.saveGame();
      if (this.audioSystem) this.audioSystem.playRareDrop();
      const parts = [];
      if (regCount > 0) parts.push(`신규 등록 ${regCount}종`);
      if (starCount > 0) parts.push(`별 단련 +${starCount}회`);
      this.ui.showToast(`📜 도감 일괄 완료! (${parts.join(" · ")}) 영구 스탯 및 총성 공명이 상승했습니다!`);
    } else {
      this.ui.showToast("현재 등록 또는 단련 가능한 도감 항목이 없습니다.");
    }
  }

  buyInnPotion(potPack) {
    if (this.state.gold < potPack.priceGold) return;
    this.state.gold -= potPack.priceGold;
    this.state.potions += potPack.count;
    if (this.questSystem) this.questSystem.onInnPurchased();
    this.saveGame();
    this.ui.showToast(`🧪 홍삼 진액 ${potPack.count}병 보급 완료! (보유: ${this.state.potions}병)`);
  }

  buyInnFood(food) {
    if (this.state.gold < food.priceGold) return;
    this.state.gold -= food.priceGold;
    this.state.activeBuffs[food.id] = (this.state.activeBuffs[food.id] || 0) + food.durationSec;
    if (this.questSystem) this.questSystem.onInnPurchased();
    this.recalculateHeroStats(true);
    this.saveGame();
    this.ui.showToast(`${food.emoji} [${food.name}] 적용! (${food.statText})`);
  }

  getTodayDateStr() {
    return getTodayDateString();
  }

  exchangeDungeonKeyWithSoul() {
    const today = getTodayDateString();
    if (this.state.dungeonExtraDate === today) {
      this.ui.showToast("⏳ 오늘 추가 열쇠 교환을 이미 완료했습니다. (내일 초기화)");
      return false;
    }
    if ((this.state.dungeonTickets || 0) >= 5) {
      this.ui.showToast("🗝️ 입장권을 이미 최대치(5장) 보유 중입니다.");
      return false;
    }
    if ((this.state.soul || 0) < 15) {
      this.ui.showToast("🔥 도깨비 혼불이 부족합니다. (필요: 15개)");
      return false;
    }
    this.state.soul -= 15;
    this.state.dungeonTickets = Math.min(5, (this.state.dungeonTickets || 0) + 1);
    this.state.dungeonExtraDate = today;
    this.saveGame();
    if (this.ui) {
      this.ui.renderDungeonModal();
      this.ui.updateHUD();
      this.ui.showToast("🗝️ 도깨비 혼불 15개로 [비전 금고 열쇠 +1] 교환 완료!");
    }
    return true;
  }

  enterDailyDungeon() {
    if (this.inDungeon || this.state.dungeonTickets <= 0) return false;
    if (this.openingSystem && this.openingSystem.isTransitioning) return false;

    const applyDungeonSetup = () => {
      this.state.dungeonTickets -= 1;
      this.inDungeon = true;
      this.dungeonTimer = DAILY_DUNGEON.durationSec;
      this.dungeonEarnedGold = 0;

      this.activeBoss = null;
      if (this.battleCinema) this.battleCinema.hideBossHudImmediate();
      if (this.questSystem) this.questSystem.onDungeonEntered();
      this.monsters.length = 0;
      this.combat.lootDrops.length = 0;
      this.combat.clearStageHazards();
      if (this.equipmentSystem) this.equipmentSystem.clearFieldDrops();
      this.hero.x = WORLD_CONFIG.width * 0.5;
      this.hero.y = WORLD_CONFIG.height * 0.5;
      this.hero.hp = this.hero.maxHp;
      if (this.guardianSystem) this.guardianSystem.snapNearHero();

      this.buildStageEnvironment();
      this.populateInitialMonsters();
      this.saveGame();
      if (this.openingSystem) {
        this.openingSystem.showStageGateBanner(DAILY_DUNGEON, true);
      }
      this.ui.showToast("🗝️ [탐관의 비밀 내아] 입장! 도망치는 엽전 궤짝 도깨비를 타격해 엽전을 터세요!");
    };

    if (this.openingSystem) {
      this.openingSystem.playInkMistTransition(applyDungeonSetup, null);
    } else {
      applyDungeonSetup();
    }
    return true;
  }

  finishDailyDungeon(completedFullTime = true) {
    if (!this.inDungeon) return;
    // 타이머 종료 또는 수동 퇴장 시 바닥에 남은 미회수 엽전·혼불 즉시 전량 정산 지급
    const swept = this.combat.collectAllRemainingLoot();
    const earned = this.dungeonEarnedGold;
    if (earned > (this.state.dungeonBestGold || 0)) {
      this.state.dungeonBestGold = earned;
    }
    this.inDungeon = false;
    this.changeStage(this.state.stageIndex, false);
    this.saveGame();
    if (this.openingSystem) {
      this.openingSystem.showStageGateBanner(STAGES[this.state.stageIndex] || STAGES[0], false);
    }

    if (completedFullTime) {
      this.ui.showToast(`🪙 금고 토벌 종료! 잔여 전리품 일괄 정산 포함 총 ${earned.toLocaleString()} 엽전을 수급했습니다!`);
    } else if (earned > 0 || swept.soul > 0) {
      this.ui.showToast(`🪙 일일 던전 퇴장 · 잔여 전리품 일괄 정산 완료! (총 ${earned.toLocaleString()} 엽전 획득)`);
    }
    // ===== AMOLED 암행 절전 순찰 모드 진입/해제 및 Wake Lock =====

    // (실제 메서드는 클래스 하단에 정의)
  }

  initPowerSaveListeners() {
    const touchActivity = () => {
      this.lastUserActivityMs = performance.now();
    };
    window.addEventListener("pointerdown", touchActivity, { passive: true });
    window.addEventListener("keydown", touchActivity, { passive: true });
    window.addEventListener("touchstart", touchActivity, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && this.isPowerSaveMode) {
        this.requestScreenWakeLock();
      }
    });
  }

  async requestScreenWakeLock() {
    if (!("wakeLock" in navigator) || !navigator.wakeLock?.request) return;
    try {
      if (this._wakeLock && !this._wakeLock.released) return;
      this._wakeLock = await navigator.wakeLock.request("screen");
    } catch (_) {
      // 브라우저 권한/미지원 환경 무시
    }
  }

  async releaseScreenWakeLock() {
    if (!this._wakeLock) return;
    try {
      await this._wakeLock.release();
    } catch (_) {
      // 무시
    } finally {
      this._wakeLock = null;
    }
  }

  getTotalCodexItemCount() {
    const inv = this.state.codexInventory || {};
    let sum = 0;
    for (const k of Object.keys(inv)) {
      sum += Number(inv[k]) || 0;
    }
    return sum;
  }

  enterPowerSaveMode() {
    if (this.isPowerSaveMode || this.isPausedInTitle) return;
    this.isPowerSaveMode = true;
    this.powerSaveSimAccum = 0;
    this.powerSaveUiAccum = 0;
    this.powerSaveShiftAccum = 0;
    this.combat.suppressVfx = true;

    // 순수 시각 연출 배열 정리 (GC 최소화)
    this.combat.floatingTexts.length = 0;
    this.combat.particles.length = 0;
    this.combat.slashArcs.length = 0;
    this.combat.shockwaves.length = 0;
    this.combat.lightningBolts.length = 0;
    if (this.hero && Array.isArray(this.hero.afterimages)) {
      this.hero.afterimages.length = 0;
    }

    this.powerSaveSession = {
      startedAt: Date.now(),
      startGold: this.state.gold || 0,
      startSoul: this.state.soul || 0,
      startStones: this.state.equipment?.enhanceStones || 0,
      startCodexCount: this.getTotalCodexItemCount()
    };

    this.requestScreenWakeLock();
    if (this.ui) {
      this.ui.closeSettingsPopover?.();
      this.ui.showPowerSaveOverlay();
      this.ui.updatePowerSaveOverlay(this.powerSaveSession);
    }
  }

  exitPowerSaveMode() {
    if (!this.isPowerSaveMode) return;
    this.isPowerSaveMode = false;
    this.combat.suppressVfx = false;
    this.powerSaveSimAccum = 0;
    this.lastUserActivityMs = performance.now();
    this.releaseScreenWakeLock();
    if (this.ui) {
      this.ui.hidePowerSaveOverlay();
      this.ui.updateHUD();
    }
  }

  // ===== 메인 게임 루프 (dt 클램핑, 카메라 추적, Y-Sorting 렌더링) =====

  loop(timestamp) {
    const rawDt = Math.max(0.001, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;

    // 필수 규칙: dt = Math.min(rawDt, 0.05) 클램핑
    const dt = Math.min(rawDt, 0.05);

    if (this.isPausedInTitle) {
      // 오프닝 타이틀·3막 프롤로그 감상 중에는 뒤쪽 인게임 전투 루프 일시 대기(물약 소모·피격 원천 차단)
      if (this.openingSystem) {
        if (this.openingSystem.isTransitioning) {
          this.render();
        }
        this.openingSystem.updateAndRender(dt);
      }
    } else if (this.isPowerSaveMode) {
      // 암행 절전 모드: 메인 캔버스/조명 render() 완전 생략, 30Hz(약 33ms) 시뮬레이션만 실행
      this.powerSaveSimAccum += dt;
      if (this.powerSaveSimAccum >= 0.0333) {
        const stepDt = Math.min(0.05, this.powerSaveSimAccum);
        this.powerSaveSimAccum = 0;
        if (this.hero) this.hero.afterimageTimer = 1.0;
        this.update(stepDt);
      }

      // 절전 오버레이 DOM은 1초 주기로만 갱신
      this.powerSaveUiAccum += dt;
      if (this.powerSaveUiAccum >= 1.0) {
        this.powerSaveUiAccum = 0;
        if (this.ui && this.powerSaveSession) {
          this.ui.updatePowerSaveOverlay(this.powerSaveSession);
        }
      }

      // AMOLED 번인 방지: 30초마다 ±6px 미세 픽셀 시프트
      this.powerSaveShiftAccum += dt;
      if (this.powerSaveShiftAccum >= 30.0) {
        this.powerSaveShiftAccum = 0;
        if (this.ui) {
          this.ui.applyPowerSaveBurnInShift();
        }
      }
    } else {
      // 무입력 자동 암행 절전 진입 체크 (AUTO 사냥 중 + 일반 사냥터)
      const autoMin = Number(this.state.autoPowerSaveMin) || 0;
      if (
        autoMin > 0 &&
        this.state.autoHunt &&
        !this.inVillage &&
        !this.inDungeon &&
        !this.inTower &&
        performance.now() - this.lastUserActivityMs >= autoMin * 60000
      ) {
        this.enterPowerSaveMode();
      } else {
        this.update(dt);
        this.render();
      }
    }

    requestAnimationFrame((ts) => this.loop(ts));
  }

  updateFieldDropsAndEffects(dt) {
    const eqDrops = this.equipmentSystem ? this.equipmentSystem.fieldDrops : [];
    const totalDrops = this.combat.lootDrops.length + eqDrops.length;
    const magnetDelay = this.hero.isFever ? 0.35 : 1.1;

    // 장비 드랍 역시 스폰 후 1.1초(피버 중 0.35초) 경과 또는 필드 드랍 35개 초과 시 거리 무관 자석 비행
    for (const d of eqDrops) {
      if (!d.magnetized && (d.age >= magnetDelay || totalDrops > 35)) {
        d.magnetized = true;
      }
    }

    this.combat.updateWorldEffects(dt, this.hero, eqDrops.length);
    if (this.equipmentSystem) {
      this.equipmentSystem.update(dt);
    }
  }

  update(dt) {
    // 0. 보스전 / 일일 던전 / 봉인탑 여부에 따른 국악 야행 BGM 긴장 모드 전환 & 오프라인 활동 시각 기록
    if (this.audioSystem) {
      this.audioSystem.setIntenseMode(Boolean(this.inDungeon || this.inTower || (this.activeBoss && !this.activeBoss.dead)));
    }
    if (this.offlineSystem) {
      this.offlineSystem.update(dt);
    }
    if (this.cloudRankingSystem) {
      this.cloudRankingSystem.update(dt);
    }

    // 1. 주막 음식 버프 지속시간 차감
    let buffExpired = false;
    for (const key of Object.keys(this.state.activeBuffs)) {
      if (this.state.activeBuffs[key] > 0) {
        this.state.activeBuffs[key] = Math.max(0, this.state.activeBuffs[key] - dt);
        if (this.state.activeBuffs[key] === 0) buffExpired = true;
      }
    }
    if (buffExpired) {
      this.recalculateHeroStats(true);
    }

    // 2. 일일 던전 / 마이산 봉인탑 제한시간 체크
    if (this.inDungeon) {
      this.dungeonTimer -= dt;
      if (this.dungeonTimer <= 0) {
        this.finishDailyDungeon(true);
        return;
      }
    } else if (this.inTower && this.towerAndEventSystem) {
      this.towerAndEventSystem.update(dt);
      if (!this.inTower) return;
    }

    // 3. 히트스톱(35ms) 및 카메라 쉐이크 타이머 갱신
    const wasFever = this.hero.isFever;
    const prevAccDebuff = this.hero.activeAccDebuff;
    this.combat.updateTimers(dt);

    if (this.combat.hitstopTimer <= 0) {
      if (this.inVillage) {
        // 마을 거점 안전 휴식 모드: 몬스터 젠/전투 중단, 수동 산책 및 체력 자동 회복
        if (this.hero.hp < this.hero.maxHp) {
          this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + this.hero.maxHp * 0.14 * dt);
        }
        this.hero.update(dt, {
          manualInput: this.ui.getManualMoveVector(),
          autoHunt: false,
          skillAutoMap: { crescent: false, talisman: false, thunder: false },
          ultAuto: false,
          monsters: [],
          combatSystem: this.combat,
          onUsePotion: () => false,
          onFeverBanner: () => {}
        });
        if (this.guardianSystem) {
          this.guardianSystem.update(dt);
        }
        this.updateFieldDropsAndEffects(dt);
      } else {
        // 몬스터 리스폰 (봉인탑 층주 강림 후 또는 다음 층 대기 중에는 일반몹 스폰 중단)
        const stage = this.getCurrentStageDef();
        const blockTowerSpawn =
          this.inTower &&
          this.towerAndEventSystem &&
          (this.towerAndEventSystem.bossSpawned || this.towerAndEventSystem.pendingNextFloorTimer > 0);
        if (!blockTowerSpawn) {
          this.spawnTimer -= dt;
          if (this.spawnTimer <= 0) {
            this.spawnTimer = stage.spawnInterval;
            const batch = this.inDungeon ? 3 : 2;
            for (let i = 0; i < batch; i++) {
              this.spawnRegularMonster(false);
            }
          }
        }

        // 주인공 업데이트
        this.hero.update(dt, {
          manualInput: this.ui.getManualMoveVector(),
          autoHunt: this.state.autoHunt,
          skillAutoMap: this.state.skillAuto,
          ultAuto: this.state.ultAuto,
          monsters: this.monsters,
          combatSystem: this.combat,
          onUsePotion: (manual) => this.tryUsePotion(manual),
          onFeverBanner: () => {
            this.recalculateHeroStats(true);
            this.ui.showFeverBanner();
            if (this.battleCinema) this.battleCinema.triggerChulduCutIn();
            if (this.audioSystem) this.audioSystem.playChuldu();
          }
        });

        // 동행 수호령(힙망/효비) 및 5단계 옥마패 관통 검기 업데이트
        if (this.guardianSystem) {
          this.guardianSystem.update(dt);
        }

        // 몬스터 AI, 5대 보스 설화 기믹 업데이트 & 보스 타임아웃 체크
        for (let i = this.monsters.length - 1; i >= 0; i--) {
          const m = this.monsters[i];
          if (m.dead) {
            this.monsters.splice(i, 1);
            continue;
          }
          if (m.isBoss && !this.inTower) {
            m.bossLifeTimer -= dt;
            if (m.bossLifeTimer <= 0) {
              this.activeBoss = null;
              if (this.battleCinema) this.battleCinema.hideBossHudImmediate();
              this.monsters.splice(i, 1);
              this.ui.showToast("⏳ 보스 토벌 제한시간이 초과되어 도깨비 두목이 안개 속으로 도주했습니다.");
              continue;
            }
          }
          m.update(dt, this.hero, this.monsters, this.combat);
        }

        // 이펙트, 적 장판(수몰 독안개 / 관인 낙하 / 돌탑 낙하), 장비 빛기둥 루팅 및 전체 맵 자석 루팅 업데이트
        this.updateFieldDropsAndEffects(dt);

        // 피버 상태 또는 독안개 명중 디버프 변화 시 즉시 스탯 재계산
        if (wasFever !== this.hero.isFever || prevAccDebuff !== this.hero.activeAccDebuff) {
          this.recalculateHeroStats(true);
        }

        // 체력 0 도달 시 안전 사냥터 후퇴
        if (this.hero.hp <= 0) {
          this.handleHeroRetreat();
        }
      }
    } else {
      // 히트스톱 중에는 자석 루팅과 파티클만 부드럽게 진행
      this.updateFieldDropsAndEffects(dt);
    }

    if (this.worldRenderer) {
      this.worldRenderer.update(dt);
    }
    if (this.lightingSystem) {
      this.lightingSystem.update(dt);
    }

    // 4. 카메라 주인공 부드러운(lerp) 추적 & 줌 배율 보간
    const lerpFactor = 1 - Math.pow(0.0012, dt);
    this.camera.x += (this.hero.x - this.camera.x) * lerpFactor;
    this.camera.y += (this.hero.y - this.camera.y) * lerpFactor;
    this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * (1 - Math.pow(0.0004, dt));

    // 5. HUD, 보스 2중 체력바·출두 컷인, 야행청 어명 카드 및 열려 있는 모달 갱신 (절전 모드에서는 DOM 갱신 생략)
    if (!this.isPowerSaveMode) {
      this.ui.updateHUD();
      if (this.battleCinema) {
        this.battleCinema.update(dt);
      }
      if (this.questSystem) {
        this.questSystem.update(dt);
      }
      this.uiModalRefreshAccum += dt;
      if (this.uiModalRefreshAccum >= 0.45) {
        this.uiModalRefreshAccum = 0;
        if (this.ui.activeModalId) {
          this.ui.refreshOpenModal();
        }
      }
    }

    // 6. 주기적 localStorage 자동 저장
    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= 4.0) {
      this.autoSaveAccum = 0;
      this.saveGame();
    }
  }

  render() {
    const ctx = this.ctx;
    const vw = this.viewW;
    const vh = this.viewH;
    const stage = this.getCurrentStageDef();
    const zoom = this.camera.zoom || 1.0;
    const visW = vw / zoom;
    const visH = vh / zoom;

    ctx.clearRect(0, 0, vw, vh);

    // 줌 배율 반영 가시 월드 카메라 클램핑 + 마이크로 쉐이크 오프셋
    let camX = this.camera.x - visW * 0.5;
    let camY = this.camera.y - visH * 0.5;
    if (WORLD_CONFIG.width > visW) {
      camX = Math.max(0, Math.min(WORLD_CONFIG.width - visW, camX));
    } else {
      camX = (WORLD_CONFIG.width - visW) * 0.5;
    }
    if (WORLD_CONFIG.height > visH) {
      camY = Math.max(0, Math.min(WORLD_CONFIG.height - visH, camY));
    } else {
      camY = (WORLD_CONFIG.height - visH) * 0.5;
    }

    camX += this.combat.shakeOffsetX / zoom;
    camY += this.combat.shakeOffsetY / zoom;

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // 1. 진안 5대 명소 테마 오프스크린 지형 및 수면 파문 / 고원 구름 그림자
    this.worldRenderer.renderGround(ctx, camX, camY, visW, visH);

    // 2. 바닥 충격파, 일반 루팅 아이템 및 장비 빛기둥(Loot Beam) 드랍 렌더링 (야행 광원 아래 레이어)
    this.combat.renderGroundLootAndWaves(ctx);
    this.equipmentSystem.renderDrops(ctx);

    // 3. 2.5D Y-Sorting 렌더링 (지형 배경 오브젝트 + 그림자·오라·주인공·수호령·몬스터 본체)
    const renderQueue = [];
    const visibleMonsters = [];

    renderQueue.push({
      y: this.hero.y,
      draw: () => this.hero.renderBody(ctx)
    });

    if (this.guardianSystem) {
      renderQueue.push({
        y: this.guardianSystem.y,
        draw: () => this.guardianSystem.renderCompanion(ctx)
      });
    }

    for (const m of this.monsters) {
      if (m.dead) continue;
      if (m.x < camX - 130 || m.x > camX + visW + 130 || m.y < camY - 150 || m.y > camY + visH + 130) continue;
      visibleMonsters.push(m);
      renderQueue.push({
        y: m.y,
        draw: () => m.renderBody(ctx)
      });
    }

    this.worldRenderer.enqueueProps(renderQueue, ctx, camX, camY, visW, visH);

    renderQueue.sort((a, b) => a.y - b.y);
    for (const item of renderQueue) {
      item.draw();
    }

    // 4. 검기 슬래시, 수호령 발톱/관통검기, 벼락, 타격 스파크 & 환경 부유 파티클
    if (this.guardianSystem) {
      this.guardianSystem.renderEffects(ctx);
    }
    this.combat.renderCombatVfx(ctx);
    this.worldRenderer.renderWorldAtmosphere(ctx, stage.theme.propType, camX, camY, visW, visH);

    // 5. 동적 야행 광원 & 심야 어둠 셰이딩 (상단 HUD [🎬 연출] OFF 시 자동 생략)
    if (this.lightingSystem && this.state.fxEnabled !== false) {
      this.lightingSystem.render(ctx, camX, camY, zoom, vw, vh);
    }

    // 6. 전투 가독성 최상위 레이어 (보스 바닥 붉은 공격 예고 장판 · 돌진선 · 몬스터 체력바 · 데미지/MISS 텍스트)
    this.combat.renderHazardZones(ctx);
    for (const m of visibleMonsters) {
      m.renderTelegraph(ctx);
    }
    for (const m of visibleMonsters) {
      m.renderUiOverlay(ctx);
    }
    this.hero.renderStatusOverlay(ctx);
    this.combat.renderFloatingTexts(ctx);

    ctx.restore();

    // 7. 스크린 좌표계 외곽 암전 안개 비네팅 & 피버 테두리 연출
    this.worldRenderer.renderScreenVignette(ctx, vw, vh, this.hero.isFever);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.__EOSA_GAME__ = new EosaGame();
});
