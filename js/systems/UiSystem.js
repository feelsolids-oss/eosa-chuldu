import {
  HERO_CONFIG,
  MAPAE_TIERS,
  UPGRADE_DEFS,
  getUpgradeCost,
  getExpRequired,
  CODEX_STAR_MAX,
  getCodexStarMult,
  getCodexStarUpgradeCost,
  getCodexResonanceSummary,
  getTravelMeritBonuses
} from "../config/heroConfig.js";
import {
  STAGES,
  INN_SHOP,
  CODEX_ITEMS,
  DAILY_DUNGEON,
  WORLD_CONFIG
} from "../config/gameData.js";
import {
  MAPAE_PROMOTION_SPECS,
  GUARDIAN_SPECS,
  GUARDIAN_MAX_LEVEL,
  GUARDIAN_MAX_AWAKENING,
  TAOIST_SKILL_MAX_LEVEL,
  TAOIST_SKILL_META,
  getGuardianLevelUpCost,
  getGuardianAwakeningCost,
  getTaoistSkillUpgradeCost,
  computeAmhaengResonance,
  getMapaeSpec
} from "./GuardianSystem.js";
import {
  EQUIP_SLOTS,
  EQUIP_SLOT_ORDER,
  EQUIP_RARITIES,
  EQUIP_TIER_LABELS,
  SLOT_ENHANCE_MAX,
  MAX_EQUIP_INVENTORY,
  getSlotEnhanceCost,
  getEquippedPowerSummary,
  simulateEquipSwapDelta,
  formatItemStatLines,
  formatSubStatEntry
} from "./EquipmentSystem.js";
import { computeBulkUpgradePlan } from "./QuestAndNpcSystem.js";
import { JINAN_REGIONS } from "../config/supabaseConfig.js";
import {
  encodeSaveToBase64,
  decodeSaveFromBase64,
  computeUnifiedCombatPower
} from "./CloudRankingSystem.js";
import {
  getTowerFloorDef,
  getTowerPassiveBonuses,
  getTowerFirstClearRewards,
  getTowerDailySweepRewards,
  TOWER_GUARDIAN_GOAL
} from "./TowerAndEventSystem.js";

export class UiSystem {
  constructor(game) {
    this.game = game;
    this.codexFilter = "all";
    this.guardianTab = "mapae";
    this.rankingTab = "personal"; // "personal" | "region" | "hopae"
    this.dungeonTab = "vault"; // "vault" | "tower"
    this.eventTab = "attendance"; // "attendance" | "mail"
    this.regionGuideFilter = "all"; // "all" | "part1" | "part2" | "part3" | "ch2"
    this.equipSlotFilter = "all"; // "all" | "weapon" | "armor" | "hat" | "accessory"
    this.equipTierFilter = "all"; // "all" | "high" | "low"
    this.equipRarityFilter = "all"; // "all" | "legendary" | "epic" | "low"
    this.selectedCompareUid = null;
    this.deployMapFilter = "all"; // "all" | "part1" | "part2" | "part3" | "ch2"
    this.selectedDeployStageIndex = 0;
    this.upgradeBuyMode = 1; // 1 | 10 | "max"
    this.activeModalId = null;
    this._hudCache = {};
    this._lastEffUpdateMs = 0;
    this.feverBannerTimeout = null;

    // 수동 조작 상태 (조이스틱 + WASD)
    this.keysDown = new Set();
    this.joyVec = { x: 0, y: 0 };
    this.joyActive = false;

    this.cacheDom();
    this.ensurePotionEmptyBadge();
    this.populateStageDropdown();
    this.bindEvents();
    this.initHudLayoutObserver();
    this.initPowerSaveSlider();
    this.syncPotionThresholdUI();
    this.syncAutoPowerSaveUI();
    this.renderSpriteIcons();
  }

  ensurePotionEmptyBadge() {
    if (!this.el.btnUsePotion) return;
    let badge = this.el.btnUsePotion.querySelector(".potion-refill-badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "potion-refill-badge hidden";
      badge.textContent = "보충!";
      this.el.btnUsePotion.appendChild(badge);
    }
    this.potionRefillBadge = badge;
  }

  cacheDom() {
    this.el = {
      appRoot: document.getElementById("app-root"),
      topHud: document.getElementById("top-hud"),
      hudAvatar: document.getElementById("hud-avatar-canvas"),
      hudTierBadge: document.getElementById("hud-tier-badge"),
      hudLevel: document.getElementById("hud-level"),
      hudCp: document.getElementById("hud-cp"),
      hudAcc: document.getElementById("hud-acc"),
      hudHpFill: document.getElementById("hud-hp-fill"),
      hudHpText: document.getElementById("hud-hp-text"),
      hudExpFill: document.getElementById("hud-exp-fill"),
      hudExpText: document.getElementById("hud-exp-text"),

      normalStageControls: document.getElementById("normal-stage-controls"),
      villageStageControls: document.getElementById("village-stage-controls"),
      villageHubBanner: document.getElementById("village-hub-banner"),
      btnReturnVillage: document.getElementById("btn-return-village"),
      btnOpenDeployMap: document.getElementById("btn-open-deploy-map"),
      btnQuickDeploy: document.getElementById("btn-quick-deploy"),
      btnOpenRegionGuideVillage: document.getElementById("btn-open-region-guide-village"),
      btnVhbDeploy: document.getElementById("btn-vhb-deploy"),
      btnVhbEquip: document.getElementById("btn-vhb-equip"),
      btnVhbInv: document.getElementById("btn-vhb-inv"),
      btnVhbInn: document.getElementById("btn-vhb-inn"),
      btnVhbGuide: document.getElementById("btn-vhb-guide"),
      stageChapterLabel: document.getElementById("stage-chapter-label"),
      btnOpenRegionGuide: document.getElementById("btn-open-region-guide"),
      btnOpenRegionGuideMenu: document.getElementById("btn-open-region-guide-menu"),
      stageLoreStrip: document.getElementById("stage-lore-strip"),
      stageSelect: document.getElementById("stage-select"),
      stageAccStatus: document.getElementById("stage-acc-status"),

      dungeonStageControls: document.getElementById("dungeon-stage-controls"),
      dungeonTimerText: document.getElementById("dungeon-timer-text"),
      dungeonGoldText: document.getElementById("dungeon-gold-text"),
      btnExitDungeon: document.getElementById("btn-exit-dungeon"),

      towerStageControls: document.getElementById("tower-stage-controls"),
      towerFloorTitle: document.getElementById("tower-floor-title"),
      towerTimerText: document.getElementById("tower-timer-text"),
      towerProgressText: document.getElementById("tower-progress-text"),
      chkTowerAutoNext: document.getElementById("chk-tower-auto-next"),
      btnExitTower: document.getElementById("btn-exit-tower"),

      hudGold: document.getElementById("hud-gold"),
      hudSoul: document.getElementById("hud-soul"),
      btnPowerSave: document.getElementById("btn-power-save"),
      btnOpenSettings: document.getElementById("btn-open-settings"),
      hudSettingsPopover: document.getElementById("hud-settings-popover"),
      settingsAutoPowerSaveTabs: document.getElementById("settings-autopowersave-tabs"),
      btnZoomToggle: document.getElementById("btn-zoom-toggle"),
      btnToggleFx: document.getElementById("btn-toggle-fx"),
      btnToggleBgm: document.getElementById("btn-toggle-bgm"),
      btnToggleSfx: document.getElementById("btn-toggle-sfx"),
      btnOpenPwaShare: document.getElementById("btn-open-pwa-share"),
      btnReturnTitle: document.getElementById("btn-return-title"),
      effGoldMin: document.getElementById("eff-gold-min"),
      effPotMin: document.getElementById("eff-pot-min"),
      effVerdict: document.getElementById("eff-verdict"),

      activeBuffsBar: document.getElementById("active-buffs-bar"),
      bossPanel: document.getElementById("boss-panel"),
      bossGaugeBox: document.getElementById("boss-gauge-box"),
      bossKillCount: document.getElementById("boss-kill-count"),
      bossGaugeFill: document.getElementById("boss-gauge-fill"),
      btnSummonBoss: document.getElementById("btn-summon-boss"),
      chkAutoBoss: document.getElementById("chk-auto-boss"),

      bossActiveBox: document.getElementById("boss-active-box"),
      bossActiveName: document.getElementById("boss-active-name"),
      bossActiveTimer: document.getElementById("boss-active-timer"),
      bossHpFill: document.getElementById("boss-hp-fill"),
      bossHpText: document.getElementById("boss-hp-text"),

      rightMenu: document.getElementById("right-menu"),
      btnToggleRightMenu: document.getElementById("btn-toggle-right-menu"),
      rightMenuFoldLabel: document.getElementById("right-menu-fold-label"),
      rightMenuFoldDot: document.getElementById("right-menu-fold-dot"),
      btnOpenRanking: document.getElementById("btn-open-ranking"),
      btnOpenEquip: document.getElementById("btn-open-equip"),
      btnOpenGuardian: document.getElementById("btn-open-guardian"),
      btnOpenUpgrade: document.getElementById("btn-open-upgrade"),
      btnOpenCodex: document.getElementById("btn-open-codex"),
      btnOpenInn: document.getElementById("btn-open-inn"),
      btnOpenDungeon: document.getElementById("btn-open-dungeon"),
      btnOpenEvent: document.getElementById("btn-open-event"),
      equipBadge: document.getElementById("equip-badge"),
      guardianBadge: document.getElementById("guardian-badge"),
      upgradeBadge: document.getElementById("upgrade-badge"),
      codexBadge: document.getElementById("codex-badge"),
      dungeonTicketPill: document.getElementById("dungeon-ticket-pill"),
      dungeonSweepDot: document.getElementById("dungeon-sweep-dot"),
      eventBadge: document.getElementById("event-badge"),

      joystickZone: document.getElementById("joystick-zone"),
      joystickBase: document.getElementById("joystick-base"),
      joystickStick: document.getElementById("joystick-stick"),

      btnUsePotion: document.getElementById("btn-use-potion"),
      btnPotionCfgToggle: document.getElementById("btn-potion-cfg-toggle"),
      potionThresholdCtrl: document.getElementById("potion-threshold-ctrl"),
      potionCount: document.getElementById("potion-count"),
      potionCdOverlay: document.getElementById("potion-cd-overlay"),
      potionPctLabel: document.getElementById("potion-pct-label"),
      potionSlider: document.getElementById("potion-slider"),

      powerSaveOverlay: document.getElementById("power-save-overlay"),
      psClock: document.getElementById("ps-clock"),
      psBattery: document.getElementById("ps-battery"),
      psShiftCard: document.getElementById("ps-shift-card"),
      psStageName: document.getElementById("ps-stage-name"),
      psHeroLevel: document.getElementById("ps-hero-level"),
      psHpFill: document.getElementById("ps-hp-fill"),
      psHpText: document.getElementById("ps-hp-text"),
      psPotionRow: document.getElementById("ps-potion-row"),
      psPotionCount: document.getElementById("ps-potion-count"),
      psElapsed: document.getElementById("ps-elapsed"),
      psGoldGained: document.getElementById("ps-gold-gained"),
      psGoldRate: document.getElementById("ps-gold-rate"),
      psSoulGained: document.getElementById("ps-soul-gained"),
      psLootGained: document.getElementById("ps-loot-gained"),
      psUnlockTrack: document.getElementById("ps-unlock-track"),
      psUnlockFill: document.getElementById("ps-unlock-fill"),
      psUnlockThumb: document.getElementById("ps-unlock-thumb"),

      iconSkillSword: document.getElementById("icon-skill-sword"),
      iconSkillTalisman: document.getElementById("icon-skill-talisman"),
      iconUltMapae: document.getElementById("icon-ult-mapae"),
      bannerMapae: document.getElementById("banner-mapae-canvas"),

      btnSkillCrescent: document.getElementById("btn-skill-crescent"),
      btnSkillTalisman: document.getElementById("btn-skill-talisman"),
      btnSkillThunder: document.getElementById("btn-skill-thunder"),

      btnUltMapae: document.getElementById("btn-ult-mapae"),
      ultFillBg: document.getElementById("ult-fill-bg"),
      ultGaugeText: document.getElementById("ult-gauge-text"),
      btnUltAuto: document.getElementById("btn-ult-auto"),

      btnAutoHunt: document.getElementById("btn-auto-hunt"),
      autoStateLabel: document.getElementById("auto-state-label"),

      feverBanner: document.getElementById("fever-banner"),
      feverSubText: document.getElementById("fever-sub-text"),
      toastContainer: document.getElementById("toast-container"),

      modalBackdrop: document.getElementById("modal-backdrop"),
      modalEquip: document.getElementById("modal-equip"),
      modalGuardian: document.getElementById("modal-guardian"),
      modalUpgrade: document.getElementById("modal-upgrade"),
      modalCodex: document.getElementById("modal-codex"),
      modalInn: document.getElementById("modal-inn"),
      modalDungeon: document.getElementById("modal-dungeon"),
      modalOffline: document.getElementById("modal-offline"),
      modalRanking: document.getElementById("modal-ranking"),
      modalPwaShare: document.getElementById("modal-pwa-share"),
      modalRegionGuide: document.getElementById("modal-region-guide"),
      regionGuideTabs: document.getElementById("region-guide-tabs"),
      regionGuideCurrent: document.getElementById("region-guide-current"),
      regionGuideList: document.getElementById("region-guide-list"),
      modalDeployMap: document.getElementById("modal-deploy-map"),
      deployMapTabs: document.getElementById("deploy-map-tabs"),
      deployPreviewCard: document.getElementById("deploy-preview-card"),
      deployMapList: document.getElementById("deploy-map-list"),
      rankingModalTabs: document.getElementById("ranking-modal-tabs"),
      btnRankingRefresh: document.getElementById("btn-ranking-refresh"),
      rtabPanelPersonal: document.getElementById("rtab-panel-personal"),
      rtabPanelRegion: document.getElementById("rtab-panel-region"),
      rtabPanelHopae: document.getElementById("rtab-panel-hopae"),
      btnPwaInstallNow: document.getElementById("btn-pwa-install-now"),
      shareCardCanvas: document.getElementById("share-card-canvas"),
      btnDownloadShareCard: document.getElementById("btn-download-share-card"),
      btnNativeShareCard: document.getElementById("btn-native-share-card"),
      offlineDurationTitle: document.getElementById("offline-duration-title"),
      offlineSummaryBox: document.getElementById("offline-summary-box"),
      offlineRewardsGrid: document.getElementById("offline-rewards-grid"),
      btnClaimOffline: document.getElementById("btn-claim-offline"),

      chkAutoEquip: document.getElementById("chk-auto-equip"),
      chkAutoDismantle: document.getElementById("chk-auto-dismantle"),
      equipResourceBar: document.getElementById("equip-resource-bar"),
      equipPowerSummary: document.getElementById("equip-power-summary"),
      equipForgeBar: document.getElementById("equip-forge-bar"),
      btnDismantleAll: document.getElementById("btn-dismantle-all"),
      btnDismantleLow: document.getElementById("btn-dismantle-low"),
      equipSlotFilters: document.getElementById("equip-slot-filters"),
      equipTierFilters: document.getElementById("equip-tier-filters"),
      equipRarityFilters: document.getElementById("equip-rarity-filters"),
      equipSlotsGrid: document.getElementById("equip-slots-grid"),
      equipInvCount: document.getElementById("equip-inv-count"),
      equipComparePanel: document.getElementById("equip-compare-panel"),
      equipInvGrid: document.getElementById("equip-inv-grid"),

      guardianModalTabs: document.getElementById("guardian-modal-tabs"),
      guardianResourceBar: document.getElementById("guardian-resource-bar"),
      gtabPanelMapae: document.getElementById("gtab-panel-mapae"),
      gtabPanelPet: document.getElementById("gtab-panel-pet"),

      tierPromoBox: document.getElementById("tier-promo-box"),
      upgradeMultTabs: document.getElementById("upgrade-mult-tabs"),
      upgradeList: document.getElementById("upgrade-list"),
      codexFilterTabs: document.getElementById("codex-filter-tabs"),
      codexBonusSummary: document.getElementById("codex-bonus-summary"),
      btnCodexRegisterAll: document.getElementById("btn-codex-register-all"),
      codexList: document.getElementById("codex-list"),
      innPotionList: document.getElementById("inn-potion-list"),
      innFoodList: document.getElementById("inn-food-list"),
      modalDungeonTickets: document.getElementById("modal-dungeon-tickets"),
      modalDungeonBest: document.getElementById("modal-dungeon-best"),
      btnEnterDungeon: document.getElementById("btn-enter-dungeon"),
      btnRefillTicket: document.getElementById("btn-refill-ticket"),
      dungeonModalTabs: document.getElementById("dungeon-modal-tabs"),
      dtabPanelVault: document.getElementById("dtab-panel-vault"),
      dtabPanelTower: document.getElementById("dtab-panel-tower"),
      towerDashboardPanel: document.getElementById("tower-dashboard-panel"),

      modalEvent: document.getElementById("modal-event"),
      eventModalTabs: document.getElementById("event-modal-tabs"),
      etabPanelAttendance: document.getElementById("etab-panel-attendance"),
      etabPanelMail: document.getElementById("etab-panel-mail")
    };
  }

  populateStageDropdown() {
    const unlockedMax = Math.max(0, this.game.state.unlockedStageIndex || 0);
    this.el.stageSelect.innerHTML = "";
    for (const st of STAGES) {
      const opt = document.createElement("option");
      opt.value = String(st.index);
      if (st.index > unlockedMax) {
        opt.disabled = true;
        opt.textContent = `🔒 ${st.name} (이전 관문 수괴 토벌 시 해금)`;
      } else {
        opt.textContent = `${st.name} (권장 명중 ${st.recAccuracy})`;
      }
      this.el.stageSelect.appendChild(opt);
    }
    this.el.stageSelect.value = String(this.game.state.stageIndex);
  }

  /**
   * 슬라이싱된 스프라이트를 HUD 아바타 / 스킬 아이콘 / 마패 궁극기 슬롯에 렌더링
   */
  renderSpriteIcons() {
    const sprites = this.game.spriteBank.sprites;

    const drawCentered = (canvas, src, zoom = 1.0, offsetY = 0) => {
      if (!canvas || !src) return;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(canvas.width / src.width, canvas.height / src.height) * zoom;
      const dw = src.width * scale;
      const dh = src.height * scale;
      ctx.drawImage(src, (canvas.width - dw) * 0.5, (canvas.height - dh) * 0.5 + offsetY, dw, dh);
    };

    // 프로필 아바타는 front 상반신 확대
    if (this.el.hudAvatar && sprites.front) {
      const c = this.el.hudAvatar;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      const s = sprites.front;
      ctx.drawImage(s, 0, 0, s.width, s.height * 0.58, 3, 2, c.width - 6, c.height - 4);
    }

    drawCentered(this.el.iconSkillSword, sprites.sword, 1.08);
    drawCentered(this.el.iconSkillTalisman, sprites.talisman, 1.08);
    drawCentered(this.el.iconUltMapae, sprites.mapae, 1.04);
    drawCentered(this.el.bannerMapae, sprites.mapae, 1.05);
  }

  bindEvents() {
    // 사냥터 이동 드롭다운 (수묵 운무 전환 & 관문 배너 연출 연동)
    this.el.stageSelect.addEventListener("change", (e) => {
      const idx = Number(e.target.value);
      this.game.requestStageTransition(idx);
    });

    // 일일 던전 나가기
    this.el.btnExitDungeon.addEventListener("click", () => {
      this.game.finishDailyDungeon(false);
    });

    // 보스 소환 & 자동 보스
    this.el.btnSummonBoss.addEventListener("click", () => {
      this.game.summonStageBoss();
    });
    this.el.chkAutoBoss.checked = Boolean(this.game.state.autoBoss);
    this.el.chkAutoBoss.addEventListener("change", (e) => {
      this.game.state.autoBoss = e.target.checked;
      this.game.saveGame();
    });

    // 물약 수동 사용 및 자동 사용 % 프리셋 + 슬라이더 + 모바일 팝오버 토글
    this.el.btnUsePotion.addEventListener("click", () => {
      this.game.tryUsePotion(true);
    });

    if (this.el.btnPotionCfgToggle && this.el.potionThresholdCtrl) {
      this.el.btnPotionCfgToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        this.el.potionThresholdCtrl.classList.toggle("open");
      });
    }

    // 상단 [🌙 절전] 진입 및 [⚙️ 설정] 팝오버 토글
    if (this.el.btnPowerSave) {
      this.el.btnPowerSave.addEventListener("click", () => {
        this.game.enterPowerSaveMode();
      });
    }

    if (this.el.btnOpenSettings && this.el.hudSettingsPopover) {
      this.el.btnOpenSettings.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = this.el.hudSettingsPopover.classList.contains("hidden");
        this.el.hudSettingsPopover.classList.toggle("hidden", !willOpen);
        this.el.btnOpenSettings.setAttribute("aria-expanded", String(willOpen));
      });
    }

    if (this.el.settingsAutoPowerSaveTabs) {
      this.el.settingsAutoPowerSaveTabs.querySelectorAll(".ps-min-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.game.state.autoPowerSaveMin = Number(btn.dataset.psMin) || 0;
          this.syncAutoPowerSaveUI();
          this.game.saveGame();
          const label = this.game.state.autoPowerSaveMin > 0
            ? `무입력 ${this.game.state.autoPowerSaveMin}분 후 자동 절전`
            : "자동 절전 OFF";
          this.showToast(`🌙 ${label} 설정 완료`);
        });
      });
    }

    // 우측 메뉴 모바일 접기/펼치기 토글
    if (this.el.btnToggleRightMenu && this.el.rightMenu) {
      this.el.btnToggleRightMenu.addEventListener("click", () => {
        const collapsed = this.el.rightMenu.classList.toggle("collapsed");
        if (this.el.rightMenuFoldLabel) {
          this.el.rightMenuFoldLabel.textContent = collapsed ? "메뉴 ▸" : "메뉴 ▾";
        }
        this.el.btnToggleRightMenu.setAttribute("aria-expanded", String(!collapsed));
        this.updateHUD();
      });
    }

    // 팝오버 바깥 클릭/터치 시 자동 닫기
    document.addEventListener("pointerdown", (e) => {
      if (
        this.el.hudSettingsPopover &&
        !this.el.hudSettingsPopover.classList.contains("hidden") &&
        !e.target.closest(".hud-economy-card")
      ) {
        this.closeSettingsPopover();
      }
      if (
        this.el.potionThresholdCtrl &&
        this.el.potionThresholdCtrl.classList.contains("open") &&
        !e.target.closest(".dock-potion-group")
      ) {
        this.el.potionThresholdCtrl.classList.remove("open");
      }
    });

    document.querySelectorAll(".pct-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.dataset.pct);
        this.game.state.potionThreshold = pct;
        this.syncPotionThresholdUI();
        this.game.saveGame();
      });
    });

    this.el.potionSlider.addEventListener("input", (e) => {
      const pct = Number(e.target.value) / 100;
      this.game.state.potionThreshold = pct;
      this.syncPotionThresholdUI();
      this.game.saveGame();
    });

    // 스킬 수동 시전 & AUTO 토글
    this.el.btnSkillCrescent.addEventListener("click", () => this.game.manualCastSkill("crescent"));
    this.el.btnSkillTalisman.addEventListener("click", () => this.game.manualCastSkill("talisman"));
    this.el.btnSkillThunder.addEventListener("click", () => this.game.manualCastSkill("thunder"));

    document.querySelectorAll("[data-skill-toggle]").forEach((btn) => {
      const id = btn.dataset.skillToggle;
      btn.classList.toggle("on", Boolean(this.game.state.skillAuto[id]));
      btn.addEventListener("click", () => {
        this.game.state.skillAuto[id] = !this.game.state.skillAuto[id];
        btn.classList.toggle("on", this.game.state.skillAuto[id]);
        this.game.saveGame();
      });
    });

    // 궁극기 어사출두 버튼 & AUTO 토글
    this.el.btnUltMapae.addEventListener("click", () => {
      this.game.manualTriggerFever();
    });
    this.el.btnUltAuto.classList.toggle("on", Boolean(this.game.state.ultAuto));
    this.el.btnUltAuto.addEventListener("click", () => {
      this.game.state.ultAuto = !this.game.state.ultAuto;
      this.el.btnUltAuto.classList.toggle("on", this.game.state.ultAuto);
      this.game.saveGame();
    });

    // AUTO 자동사냥 토글
    this.syncAutoHuntUI();
    this.el.btnAutoHunt.addEventListener("click", () => {
      this.game.state.autoHunt = !this.game.state.autoHunt;
      this.syncAutoHuntUI();
      this.game.saveGame();
    });

    // 카메라 시야 배율 클릭 토글 (1.0x <-> 1.38x <-> 1.6x)
    if (this.el.btnZoomToggle) {
      this.el.btnZoomToggle.addEventListener("click", () => {
        this.game.cycleCameraZoom();
      });
    }

    // 야행 동적 광원 & 시네마 연출 ON/OFF 토글 (저사양 기기 옵션 겸용)
    this.syncFxButtonUI();
    if (this.el.btnToggleFx) {
      this.el.btnToggleFx.addEventListener("click", () => {
        this.game.state.fxEnabled = this.game.state.fxEnabled === false;
        this.syncFxButtonUI();
        this.game.saveGame();
      });
    }

    // 국악 야행 BGM / 타격·도술 효과음 ON/OFF 토글
    this.syncAudioButtonsUI();
    if (this.el.btnToggleBgm) {
      this.el.btnToggleBgm.addEventListener("click", () => {
        if (this.game.audioSystem) {
          this.game.audioSystem.toggleBgm();
          this.syncAudioButtonsUI();
        }
      });
    }
    if (this.el.btnToggleSfx) {
      this.el.btnToggleSfx.addEventListener("click", () => {
        if (this.game.audioSystem) {
          this.game.audioSystem.toggleSfx();
          this.syncAudioButtonsUI();
        }
      });
    }

    // 상단 인게임 HUD [ 📱 앱·초대 ] 및 [ 🏠 타이틀 ] 복귀 미니 버튼
    if (this.el.btnOpenPwaShare) {
      this.el.btnOpenPwaShare.addEventListener("click", () => {
        this.openModal("modal-pwa-share");
      });
    }
    if (this.el.btnReturnTitle) {
      this.el.btnReturnTitle.addEventListener("click", () => {
        if (this.game.openingSystem) {
          this.game.openingSystem.returnToTitle();
        }
      });
    }

    // 오프라인 야행 순찰 보상 수령 버튼
    if (this.el.btnClaimOffline) {
      this.el.btnClaimOffline.addEventListener("click", () => {
        if (this.game.offlineSystem) {
          const rep = this.game.offlineSystem.claimPendingRewards();
          this.closeModal();
          if (rep) {
            const lvMsg = rep.gainedLevels > 0 ? ` · 🎉 Lv.${this.game.state.level} (+${rep.gainedLevels} UP!)` : "";
            this.showToast(`🌙 야행 순찰 보상 수령! (+✨${(rep.expReward || 0).toLocaleString()} EXP · +🪙${rep.goldReward.toLocaleString()} · +🔥${rep.soulReward}${lvMsg})`);
          }
        }
      });
    }

    // 우측 모달 오픈 버튼
    if (this.el.btnOpenRanking) {
      this.el.btnOpenRanking.addEventListener("click", () => {
        this.openModal("modal-ranking");
        if (this.game.cloudRankingSystem) {
          this.game.cloudRankingSystem.fetchLeaderboard(false).then(() => {
            if (this.activeModalId === "modal-ranking" && this.rankingTab !== "hopae") {
              this.renderRankingModal(false);
            }
          });
        }
      });
    }
    this.el.btnOpenEquip.addEventListener("click", () => this.openModal("modal-equip"));
    this.el.btnOpenGuardian.addEventListener("click", () => this.openModal("modal-guardian"));

    // 서열·호패 모달 3탭 및 새로고침 바인딩
    if (this.el.rankingModalTabs) {
      this.el.rankingModalTabs.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.rankingTab = tab.dataset.rtab;
          this.el.rankingModalTabs.querySelectorAll(".filter-tab").forEach((t) => {
            t.classList.toggle("active", t === tab);
          });
          this.renderRankingModal(false);
        });
      });
    }
    if (this.el.btnRankingRefresh) {
      this.el.btnRankingRefresh.addEventListener("click", async () => {
        if (!this.game.cloudRankingSystem) return;
        await this.game.cloudRankingSystem.fetchLeaderboard(true);
        this.renderRankingModal(false);
        this.showToast("🔄 서열 데이터를 최신 상태로 갱신했습니다.");
      });
    }

    // 앱 설치 & QR 임명장 모달 버튼 바인딩
    if (this.el.btnPwaInstallNow) {
      this.el.btnPwaInstallNow.addEventListener("click", () => {
        this.game.pwaAndShareSystem?.triggerInstallPrompt();
      });
    }
    if (this.el.btnDownloadShareCard) {
      this.el.btnDownloadShareCard.addEventListener("click", () => {
        this.game.pwaAndShareSystem?.downloadAppointmentCardPng(this.el.shareCardCanvas);
      });
    }
    if (this.el.btnNativeShareCard) {
      this.el.btnNativeShareCard.addEventListener("click", () => {
        this.game.pwaAndShareSystem?.shareAppointmentCard(this.el.shareCardCanvas);
      });
    }

    // 장비 자동 장착 / 자동 분해 토글 & 일괄 분해
    const eqState = this.game.state.equipment;
    this.el.chkAutoEquip.checked = Boolean(eqState.autoEquipBest);
    this.el.chkAutoDismantle.checked = Boolean(eqState.autoDismantleLower);

    this.el.chkAutoEquip.addEventListener("change", (e) => {
      this.game.state.equipment.autoEquipBest = e.target.checked;
      this.game.saveGame();
    });
    this.el.chkAutoDismantle.addEventListener("change", (e) => {
      this.game.state.equipment.autoDismantleLower = e.target.checked;
      this.game.saveGame();
    });
    this.el.btnDismantleAll.addEventListener("click", () => {
      if (this.game.equipmentSystem.dismantleAllInventory()) {
        this.renderEquipModal();
      }
    });
    this.el.btnOpenUpgrade.addEventListener("click", () => this.openModal("modal-upgrade"));
    this.el.btnOpenCodex.addEventListener("click", () => this.openModal("modal-codex"));
    this.el.btnOpenInn.addEventListener("click", () => this.openModal("modal-inn"));
    this.el.btnOpenDungeon.addEventListener("click", () => this.openModal("modal-dungeon"));
    if (this.el.btnOpenEvent) {
      this.el.btnOpenEvent.addEventListener("click", () => this.openModal("modal-event"));
    }
    if (this.el.btnOpenRegionGuide) {
      this.el.btnOpenRegionGuide.addEventListener("click", () => this.openModal("modal-region-guide"));
    }
    if (this.el.btnOpenRegionGuideVillage) {
      this.el.btnOpenRegionGuideVillage.addEventListener("click", () => this.openModal("modal-region-guide"));
    }
    if (this.el.btnOpenRegionGuideMenu) {
      this.el.btnOpenRegionGuideMenu.addEventListener("click", () => this.openModal("modal-region-guide"));
    }
    if (this.el.btnReturnVillage) {
      this.el.btnReturnVillage.addEventListener("click", () => {
        this.game.enterVillageBase(true);
      });
    }
    if (this.el.btnOpenDeployMap) {
      this.el.btnOpenDeployMap.addEventListener("click", () => {
        this.openDeployMapModal(this.game.state.stageIndex);
      });
    }
    if (this.el.btnQuickDeploy) {
      this.el.btnQuickDeploy.addEventListener("click", () => {
        this.game.deployFromVillage(this.game.state.stageIndex || 0);
      });
    }
    if (this.el.btnVhbDeploy) {
      this.el.btnVhbDeploy.addEventListener("click", () => {
        this.openDeployMapModal(this.game.state.stageIndex);
      });
    }
    if (this.el.btnVhbEquip) {
      this.el.btnVhbEquip.addEventListener("click", () => this.openEquipModalSection("slots"));
    }
    if (this.el.btnVhbInv) {
      this.el.btnVhbInv.addEventListener("click", () => this.openEquipModalSection("inventory"));
    }
    if (this.el.btnVhbInn) {
      this.el.btnVhbInn.addEventListener("click", () => this.openModal("modal-inn"));
    }
    if (this.el.btnVhbGuide) {
      this.el.btnVhbGuide.addEventListener("click", () => this.openModal("modal-region-guide"));
    }
    if (this.el.deployMapTabs) {
      this.el.deployMapTabs.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.deployMapFilter = tab.dataset.dmtab || "all";
          this.el.deployMapTabs.querySelectorAll(".filter-tab").forEach((b) => {
            b.classList.toggle("active", b === tab);
          });
          this.renderDeployMapModal();
        });
      });
    }
    if (this.el.stageLoreStrip) {
      this.el.stageLoreStrip.addEventListener("click", () => this.openModal("modal-region-guide"));
    }
    if (this.el.btnDismantleLow) {
      this.el.btnDismantleLow.addEventListener("click", () => {
        if (this.game.equipmentSystem.dismantleBulkInventory("low")) {
          this.renderEquipModal();
        }
      });
    }
    if (this.el.equipSlotFilters) {
      this.el.equipSlotFilters.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.equipSlotFilter = tab.dataset.eslot || "all";
          this.el.equipSlotFilters.querySelectorAll(".filter-tab").forEach((b) => b.classList.toggle("active", b === tab));
          this.renderEquipModal();
        });
      });
    }
    if (this.el.equipTierFilters) {
      this.el.equipTierFilters.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.equipTierFilter = tab.dataset.etier || "all";
          this.el.equipTierFilters.querySelectorAll(".filter-tab").forEach((b) => b.classList.toggle("active", b === tab));
          this.renderEquipModal();
        });
      });
    }
    if (this.el.equipRarityFilters) {
      this.el.equipRarityFilters.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.equipRarityFilter = tab.dataset.erarity || "all";
          this.el.equipRarityFilters.querySelectorAll(".filter-tab").forEach((b) => b.classList.toggle("active", b === tab));
          this.renderEquipModal();
        });
      });
    }
    if (this.el.regionGuideTabs) {
      this.el.regionGuideTabs.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.regionGuideFilter = tab.dataset.rgtab || "all";
          this.el.regionGuideTabs.querySelectorAll(".filter-tab").forEach((b) => {
            b.classList.toggle("active", b === tab);
          });
          this.renderRegionGuideModal();
        });
      });
    }

    // 봉인탑 상단 HUD 귀환 & 연속 등반 토글
    if (this.el.btnExitTower) {
      this.el.btnExitTower.addEventListener("click", () => {
        this.game.towerAndEventSystem?.exitTower(false, "manual");
      });
    }
    if (this.el.chkTowerAutoNext) {
      this.el.chkTowerAutoNext.checked = Boolean(this.game.state.tower?.autoClimb);
      this.el.chkTowerAutoNext.addEventListener("change", (e) => {
        this.game.state.tower.autoClimb = e.target.checked;
        this.game.saveGame();
      });
    }

    // 토벌·봉인탑 모달 2탭 전환
    if (this.el.dungeonModalTabs) {
      this.el.dungeonModalTabs.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.dungeonTab = tab.dataset.dtab || "vault";
          this.el.dungeonModalTabs.querySelectorAll(".filter-tab").forEach((t) => {
            t.classList.toggle("active", t === tab);
          });
          this.renderDungeonModal();
        });
      });
    }

    // 보급·밀서 모달 2탭 전환
    if (this.el.eventModalTabs) {
      this.el.eventModalTabs.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.eventTab = tab.dataset.etab || "attendance";
          this.el.eventModalTabs.querySelectorAll(".filter-tab").forEach((t) => {
            t.classList.toggle("active", t === tab);
          });
          this.renderEventModal(false);
        });
      });
    }

    // 마패·수호령 모달 내부 탭 ([마패 승급] / [수호령 관리])
    this.el.guardianModalTabs.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        this.guardianTab = tab.dataset.gtab;
        this.el.guardianModalTabs.querySelectorAll(".filter-tab").forEach((t) => {
          t.classList.toggle("active", t === tab);
        });
        this.renderGuardianModal();
      });
    });

    // 모달 닫기
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => this.closeModal());
    });
    this.el.modalBackdrop.addEventListener("click", (e) => {
      if (e.target === this.el.modalBackdrop) this.closeModal();
    });

    // 스탯 강화 일괄 투자 배율 탭 ([1회] [10회] [최대(MAX)])
    if (this.el.upgradeMultTabs) {
      this.el.upgradeMultTabs.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          const raw = tab.dataset.upmult;
          this.upgradeBuyMode = raw === "max" ? "max" : Number(raw) || 1;
          this.el.upgradeMultTabs.querySelectorAll(".filter-tab").forEach((t) => {
            t.classList.toggle("active", t === tab);
          });
          this.renderUpgradeModal();
        });
      });
    }

    // 도감 필터 탭 ([전체] [명중] [공격력] [최대체력])
    this.el.codexFilterTabs.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        this.codexFilter = tab.dataset.filter;
        this.el.codexFilterTabs.querySelectorAll(".filter-tab").forEach((t) => {
          t.classList.toggle("active", t === tab);
        });
        this.renderCodexModal();
      });
    });

    this.el.btnCodexRegisterAll.addEventListener("click", () => {
      this.game.registerAllAvailableCodex();
      this.renderCodexModal();
    });

    // 일일 던전 입장 & 티켓 보충
    this.el.btnEnterDungeon.addEventListener("click", () => {
      if (this.game.enterDailyDungeon()) {
        this.closeModal();
      }
    });
    this.el.btnRefillTicket.addEventListener("click", () => {
      this.game.exchangeDungeonKeyWithSoul();
    });

    // 가상 조이스틱 (마우스 + 터치) & WASD 키보드 바인딩
    this.bindJoystickAndKeyboard();
  }

  bindJoystickAndKeyboard() {
    const base = this.el.joystickBase;
    const stick = this.el.joystickStick;
    const maxRadius = 32;

    const updateStickFromPointer = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joyVec.x = dx / maxRadius;
      this.joyVec.y = dy / maxRadius;
    };

    const resetStick = () => {
      this.joyActive = false;
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      stick.style.transform = "translate(0px, 0px)";
      base.classList.remove("active");
    };

    base.addEventListener("pointerdown", (e) => {
      this.joyActive = true;
      base.classList.add("active");
      base.setPointerCapture(e.pointerId);
      updateStickFromPointer(e.clientX, e.clientY);
    });

    base.addEventListener("pointermove", (e) => {
      if (!this.joyActive) return;
      updateStickFromPointer(e.clientX, e.clientY);
    });

    base.addEventListener("pointerup", resetStick);
    base.addEventListener("pointercancel", resetStick);

    window.addEventListener("keydown", (e) => {
      if (this.game.isPausedInTitle) return;
      if (
        e.target &&
        (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")
      ) {
        return;
      }
      const code = e.code;
      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        this.keysDown.add(code);
      } else if (code === "Digit1") {
        this.game.manualCastSkill("crescent");
      } else if (code === "Digit2") {
        this.game.manualCastSkill("talisman");
      } else if (code === "Digit3") {
        this.game.manualCastSkill("thunder");
      } else if (code === "KeyQ") {
        this.game.tryUsePotion(true);
      } else if (code === "Space") {
        e.preventDefault();
        this.game.manualTriggerFever();
      } else if (code === "Escape") {
        if (this.game.isPowerSaveMode) {
          this.game.exitPowerSaveMode();
          return;
        }
        this.closeSettingsPopover();
        if (this.el.potionThresholdCtrl) {
          this.el.potionThresholdCtrl.classList.remove("open");
        }
        if (this.activeModalId) {
          this.closeModal();
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keysDown.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.keysDown.clear();
      resetStick();
    });
  }

  getManualMoveVector() {
    if (this.joyActive) {
      return this.joyVec;
    }
    let kx = 0;
    let ky = 0;
    if (this.keysDown.has("KeyA") || this.keysDown.has("ArrowLeft")) kx -= 1;
    if (this.keysDown.has("KeyD") || this.keysDown.has("ArrowRight")) kx += 1;
    if (this.keysDown.has("KeyW") || this.keysDown.has("ArrowUp")) ky -= 1;
    if (this.keysDown.has("KeyS") || this.keysDown.has("ArrowDown")) ky += 1;

    if (kx !== 0 || ky !== 0) {
      this.el.joystickStick.style.transform = `translate(${kx * 22}px, ${ky * 22}px)`;
    } else if (!this.joyActive) {
      this.el.joystickStick.style.transform = "translate(0px, 0px)";
    }
    return { x: kx, y: ky };
  }

  syncPotionThresholdUI() {
    const pct = Math.round(this.game.state.potionThreshold * 100);
    this.el.potionPctLabel.textContent = `${pct}%`;
    this.el.potionSlider.value = String(pct);
    if (this.el.btnPotionCfgToggle) {
      this.el.btnPotionCfgToggle.textContent = `${pct}% ▴`;
    }
    document.querySelectorAll(".pct-btn").forEach((btn) => {
      const bPct = Math.round(Number(btn.dataset.pct) * 100);
      btn.classList.toggle("active", bPct === pct);
    });
  }

  closeSettingsPopover() {
    if (!this.el.hudSettingsPopover) return;
    this.el.hudSettingsPopover.classList.add("hidden");
    if (this.el.btnOpenSettings) {
      this.el.btnOpenSettings.setAttribute("aria-expanded", "false");
    }
  }

  syncAutoPowerSaveUI() {
    if (!this.el.settingsAutoPowerSaveTabs) return;
    const cur = Number(this.game.state.autoPowerSaveMin) || 0;
    this.el.settingsAutoPowerSaveTabs.querySelectorAll(".ps-min-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.psMin) === cur);
    });
  }

  initHudLayoutObserver() {
    const topHud = this.el.topHud;
    const appRoot = this.el.appRoot;
    if (!topHud || !appRoot) return;

    const updateHudBottomVar = () => {
      const rect = topHud.getBoundingClientRect();
      const hudOffsetBottom = Math.max(64, Math.ceil(rect.bottom));
      appRoot.style.setProperty("--hud-bottom", `${hudOffsetBottom}px`);
    };

    updateHudBottomVar();
    if (typeof ResizeObserver !== "undefined") {
      this._hudResizeObserver = new ResizeObserver(updateHudBottomVar);
      this._hudResizeObserver.observe(topHud);
    }
    window.addEventListener("resize", updateHudBottomVar);
  }

  initPowerSaveSlider() {
    const track = this.el.psUnlockTrack;
    const fill = this.el.psUnlockFill;
    const thumb = this.el.psUnlockThumb;
    if (!track || !fill || !thumb) return;

    let dragging = false;
    let pointerId = null;
    let startX = 0;

    const resetSlider = () => {
      dragging = false;
      pointerId = null;
      fill.style.width = "0%";
      thumb.style.transform = "translateX(0px)";
      track.setAttribute("aria-valuenow", "0");
    };

    track.addEventListener("pointerdown", (e) => {
      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      track.setPointerCapture?.(e.pointerId);
    });

    track.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const maxSlide = Math.max(40, track.clientWidth - 52);
      const dx = Math.max(0, Math.min(maxSlide, e.clientX - startX));
      const ratio = dx / maxSlide;
      fill.style.width = `${Math.round(ratio * 100)}%`;
      thumb.style.transform = `translateX(${dx}px)`;
      track.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));

      if (ratio >= 0.72) {
        resetSlider();
        this.game.exitPowerSaveMode();
      }
    });

    const onEnd = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      resetSlider();
    };
    track.addEventListener("pointerup", onEnd);
    track.addEventListener("pointercancel", onEnd);

    // 배터리 잔량 API 지원 시 표시 (미지원 시 숨김 유지)
    if (typeof navigator !== "undefined" && typeof navigator.getBattery === "function") {
      navigator.getBattery().then((bat) => {
        const updateBat = () => {
          if (!this.el.psBattery) return;
          const pct = Math.round((bat.level || 0) * 100);
          const chargeIcon = bat.charging ? "⚡" : "🔋";
          this.el.psBattery.textContent = `${chargeIcon} ${pct}%`;
          this.el.psBattery.classList.remove("hidden");
        };
        updateBat();
        bat.addEventListener("levelchange", updateBat);
        bat.addEventListener("chargingchange", updateBat);
      }).catch(() => {});
    }
  }

  showPowerSaveOverlay() {
    if (!this.el.powerSaveOverlay) return;
    this.el.powerSaveOverlay.classList.remove("hidden");
    if (this.el.psShiftCard) {
      this.el.psShiftCard.style.transform = "translate(0px, 0px)";
    }
  }

  hidePowerSaveOverlay() {
    if (!this.el.powerSaveOverlay) return;
    this.el.powerSaveOverlay.classList.add("hidden");
  }

  applyPowerSaveBurnInShift() {
    if (!this.el.psShiftCard) return;
    const sx = Math.round((Math.random() * 12) - 6);
    const sy = Math.round((Math.random() * 12) - 6);
    this.el.psShiftCard.style.transform = `translate(${sx}px, ${sy}px)`;
  }

  updatePowerSaveOverlay(session) {
    if (!this.el.powerSaveOverlay || !session) return;
    const g = this.game;
    const st = g.state;
    const hero = g.hero;

    // 현재 시각 (HH:MM)
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    if (this.el.psClock) this.el.psClock.textContent = `${hh}:${mm}`;

    // 사냥터 / 레벨 / 체력바
    const stageDef = g.getCurrentStageDef();
    if (this.el.psStageName) this.el.psStageName.textContent = stageDef.name;
    if (this.el.psHeroLevel) this.el.psHeroLevel.textContent = `Lv.${st.level}`;

    const hpPct = Math.max(0, Math.min(100, (hero.hp / Math.max(1, hero.maxHp)) * 100));
    if (this.el.psHpFill) this.el.psHpFill.style.width = `${hpPct.toFixed(1)}%`;
    if (this.el.psHpText) {
      this.el.psHpText.textContent = `${Math.ceil(hero.hp).toLocaleString()} / ${hero.maxHp.toLocaleString()}`;
    }

    // 남은 물약 (0개 시 붉은 경고 강조)
    const pots = st.potions || 0;
    if (this.el.psPotionCount) {
      this.el.psPotionCount.textContent = pots <= 0 ? "0개 (보충 필요!)" : `${pots.toLocaleString()}개`;
    }
    if (this.el.psPotionRow) {
      this.el.psPotionRow.classList.toggle("empty", pots <= 0);
    }

    // 누적 절전 순찰 시간 (HH:MM:SS)
    const elapsedSec = Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000));
    const eh = String(Math.floor(elapsedSec / 3600)).padStart(2, "0");
    const em = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, "0");
    const es = String(elapsedSec % 60).padStart(2, "0");
    if (this.el.psElapsed) this.el.psElapsed.textContent = `${eh}:${em}:${es}`;

    // 누적 획득 재화
    const goldGain = Math.max(0, (st.gold || 0) - session.startGold);
    const soulGain = Math.max(0, (st.soul || 0) - session.startSoul);
    const stoneGain = Math.max(0, (st.equipment?.enhanceStones || 0) - session.startStones);
    const codexGain = Math.max(0, g.getTotalCodexItemCount() - session.startCodexCount);
    const goldPerMin = elapsedSec >= 5 ? Math.round((goldGain / elapsedSec) * 60) : 0;

    if (this.el.psGoldGained) this.el.psGoldGained.textContent = `+🪙 ${goldGain.toLocaleString()}`;
    if (this.el.psGoldRate) this.el.psGoldRate.textContent = `${goldPerMin.toLocaleString()} 엽전/분`;
    if (this.el.psSoulGained) this.el.psSoulGained.textContent = `+🔥 ${soulGain.toLocaleString()}`;
    if (this.el.psLootGained) this.el.psLootGained.textContent = `+💎 ${(stoneGain + codexGain).toLocaleString()}`;
  }

  syncAutoHuntUI() {
    const on = Boolean(this.game.state.autoHunt);
    this.el.btnAutoHunt.classList.toggle("active", on);
    this.el.autoStateLabel.textContent = on ? "자동사냥 중" : "수동 조작";
  }

  syncFxButtonUI() {
    if (!this.el.btnToggleFx) return;
    const on = this.game.state.fxEnabled !== false;
    this.el.btnToggleFx.textContent = on ? "🎬 연출" : "🎬 연출 OFF";
    this.el.btnToggleFx.classList.toggle("muted", !on);
  }

  syncAudioButtonsUI() {
    const audio = this.game.audioSystem;
    if (!audio) return;
    if (this.el.btnToggleBgm) {
      this.el.btnToggleBgm.textContent = audio.bgmOn ? "🔊 BGM" : "🔇 BGM";
      this.el.btnToggleBgm.classList.toggle("muted", !audio.bgmOn);
    }
    if (this.el.btnToggleSfx) {
      this.el.btnToggleSfx.textContent = audio.sfxOn ? "⚔️ 효과음" : "🔇 효과음";
      this.el.btnToggleSfx.classList.toggle("muted", !audio.sfxOn);
    }
    if (this.game.openingSystem) {
      this.game.openingSystem.syncAudioBtnUI();
    }
  }

  showFeverBanner() {
    if (this.el.feverSubText && this.game.guardianSystem) {
      const gSpec = this.game.guardianSystem.getEquippedSpec();
      this.el.feverSubText.textContent = gSpec.id === "guardian_hyobi"
        ? "마패 발동 · 범바위 호랑이 효비 뇌전 포효!"
        : "마패 발동 · 청염 흑마 힙망 관통 질주!";
    }
    this.el.feverBanner.classList.remove("hidden");
    if (this.feverBannerTimeout) clearTimeout(this.feverBannerTimeout);
    this.feverBannerTimeout = setTimeout(() => {
      this.el.feverBanner.classList.add("hidden");
    }, 2800);
  }

  showToast(message) {
    const container = this.el.toastContainer;
    if (!container) return;

    // 최대 2개까지만 유지 (새 알림 추가 시 가장 오래된 알림 즉시 제거)
    while (container.children.length >= 2) {
      container.firstElementChild.remove();
    }

    const div = document.createElement("div");
    div.className = "toast-msg";
    div.textContent = message;
    container.appendChild(div);
    setTimeout(() => {
      if (div.parentNode) div.remove();
    }, 2400);
  }

  openModal(modalId) {
    this.activeModalId = modalId;
    this.el.modalBackdrop.classList.remove("hidden");
    this.el.modalBackdrop.style.display = "flex";
    [
      this.el.modalEquip,
      this.el.modalGuardian,
      this.el.modalUpgrade,
      this.el.modalCodex,
      this.el.modalInn,
      this.el.modalDungeon,
      this.el.modalEvent,
      this.el.modalOffline,
      this.el.modalRanking,
      this.el.modalPwaShare,
      this.el.modalRegionGuide,
      this.el.modalDeployMap
    ].forEach((m) => {
      if (!m) return;
      const isTarget = m.id === modalId;
      m.classList.toggle("hidden", !isTarget);
      m.style.display = isTarget ? "flex" : "none";
      m.style.transform = "none";
      m.style.left = "auto";
      m.style.top = "auto";
      m.style.margin = "auto";
    });
    this.refreshOpenModal(false);
  }

  closeModal() {
    this.activeModalId = null;
    this.el.modalBackdrop.classList.add("hidden");
    this.el.modalBackdrop.style.display = "none";
  }

  refreshOpenModal(isPeriodic = true) {
    if (!this.activeModalId) return;
    if (this.game.questSystem) {
      this.game.questSystem.refreshModalNpc(this.activeModalId);
    }
    if (this.activeModalId === "modal-equip") this.renderEquipModal();
    else if (this.activeModalId === "modal-guardian") this.renderGuardianModal();
    else if (this.activeModalId === "modal-upgrade") this.renderUpgradeModal();
    else if (this.activeModalId === "modal-codex") this.renderCodexModal();
    else if (this.activeModalId === "modal-inn") this.renderInnModal();
    else if (this.activeModalId === "modal-dungeon") this.renderDungeonModal();
    else if (this.activeModalId === "modal-event") this.renderEventModal(isPeriodic);
    else if (this.activeModalId === "modal-offline") this.renderOfflineModal();
    else if (this.activeModalId === "modal-ranking") this.renderRankingModal(isPeriodic);
    else if (this.activeModalId === "modal-pwa-share") this.renderPwaShareModal(isPeriodic);
    else if (this.activeModalId === "modal-region-guide") this.renderRegionGuideModal(isPeriodic);
    else if (this.activeModalId === "modal-deploy-map") this.renderDeployMapModal(isPeriodic);
  }

  openDeployMapModal(preselectIndex = null) {
    const unlockedMax = Math.max(0, this.game.state.unlockedStageIndex || 0);
    const targetIdx = typeof preselectIndex === "number" ? preselectIndex : (this.game.state.stageIndex || 0);
    this.selectedDeployStageIndex = Math.max(0, Math.min(unlockedMax, targetIdx));
    this.openModal("modal-deploy-map");
  }

  openEquipModalSection(section = "slots") {
    this.openModal("modal-equip");
    requestAnimationFrame(() => {
      if (section === "inventory") {
        const invHdr = document.getElementById("equip-inv-header");
        if (invHdr) invHdr.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (this.el.modalEquip) {
        const body = this.el.modalEquip.querySelector(".modal-body");
        if (body) body.scrollTop = 0;
      }
    });
  }

  renderDeployMapModal(isPeriodic = false) {
    if (isPeriodic) return;
    if (!this.el.deployPreviewCard || !this.el.deployMapList) return;

    const st = this.game.state;
    const unlockedMax = Math.max(0, st.unlockedStageIndex || 0);
    const myCp = computeUnifiedCombatPower(this.game.hero?.stats, st.tier || 1);
    const myAcc = Math.round(this.game.hero?.stats?.accuracy || 100);
    const inVillage = Boolean(this.game.inVillage);

    const selIdx = Math.max(0, Math.min(STAGES.length - 1, this.selectedDeployStageIndex || 0));
    const sel = STAGES[selIdx] || STAGES[0];
    const selUnlocked = sel.index <= unlockedMax;
    const selCode = sel.displayCode || sel.id;
    const selTierText = sel.index >= 17 ? "T5~T6 정예·신기" : sel.index >= 15 ? "T5 어사 정예 (보스 T6)" : `T${Math.min(5, Math.floor(sel.index / 3) + 1)}~T5 장비`;
    const bossDrops = (sel.boss?.drops || []).map((d) => {
      const meta = CODEX_ITEMS.find((c) => c.id === d.itemId);
      return meta ? `${meta.emoji}${meta.name}` : d.itemId;
    }).slice(0, 3).join(", ");

    // 1. 선택한 출정 맵 상세 프리뷰 카드
    this.el.deployPreviewCard.innerHTML = `
      <div class="dp-top-row">
        <span class="dp-chapter-chip">${this.escapeHtml(sel.chapterLabel || sel.chapter || "")}</span>
        <span class="dp-unlock-chip">${inVillage ? "🏮 마을 출정 준비 완료" : "⚠️ 사냥 중 — 마을 귀환 후 출정 가능"}</span>
      </div>
      <div class="dp-title">[${this.escapeHtml(selCode)}] ${this.escapeHtml(sel.name.replace(/^\[제\d장\]\s*/, "").replace(/^\d+-\d+\s*/, ""))}</div>
      <div class="dp-region">📍 ${this.escapeHtml(sel.regionTitle || "진안·전주")}</div>
      <p class="dp-lore">${this.escapeHtml(sel.loreSummary || "")}</p>
      <div class="dp-stats-grid">
        <div><strong>권장 전투력:</strong> ${(sel.recPower || 0).toLocaleString()} <small style="color:${myCp >= (sel.recPower || 0) ? "#38E4AE" : "#FFD166"};">(내 전투력 ${myCp.toLocaleString()})</small></div>
        <div><strong>권장 명중:</strong> ${sel.recAccuracy} <small style="color:${myAcc >= sel.recAccuracy ? "#38E4AE" : "#FF6B6B"};">(내 명중 ${myAcc})</small></div>
        <div><strong>주요 드랍:</strong> 🪙 엽전 · 🔥 혼불 · 🛡️ ${selTierText}${bossDrops ? ` · ${this.escapeHtml(bossDrops)}` : ""}</div>
        <div><strong>관문 수괴:</strong> <span style="color:#FF8FA3;">${this.escapeHtml(sel.boss?.name || "")}</span></div>
      </div>
      <div class="dp-action-row">
        ${
          inVillage
            ? `<button id="btn-deploy-confirm" class="gold-btn large" ${selUnlocked ? "" : "disabled"}>⚔️ [${this.escapeHtml(selCode)}] 출정하기</button>`
            : `<button id="btn-deploy-return-village" class="gold-btn large">🏮 마을 귀환 후 이 맵으로 출정</button>`
        }
        <button id="btn-deploy-open-guide" class="sub-btn" style="padding:9px 12px; font-size:12px;">🗺️ 진안 기행 보기</button>
      </div>
    `;

    const btnConfirm = this.el.deployPreviewCard.querySelector("#btn-deploy-confirm");
    if (btnConfirm) {
      btnConfirm.addEventListener("click", () => {
        this.closeModal();
        this.game.deployFromVillage(sel.index);
      });
    }
    const btnRet = this.el.deployPreviewCard.querySelector("#btn-deploy-return-village");
    if (btnRet) {
      btnRet.addEventListener("click", () => {
        this.closeModal();
        this.game.enterVillageBase(true, sel.index);
      });
    }
    const btnGuide = this.el.deployPreviewCard.querySelector("#btn-deploy-open-guide");
    if (btnGuide) {
      btnGuide.addEventListener("click", () => {
        this.openModal("modal-region-guide");
      });
    }

    // 2. 챕터·권역별 사냥터 목록
    const filtered = STAGES.filter((s) => {
      if (this.deployMapFilter === "part1") return s.index >= 0 && s.index <= 4;
      if (this.deployMapFilter === "part2") return s.index >= 5 && s.index <= 9;
      if (this.deployMapFilter === "part3") return s.index >= 10 && s.index <= 14;
      if (this.deployMapFilter === "ch2") return s.index >= 15;
      return true;
    });

    let listHtml = "";
    for (const s of filtered) {
      const isUnlocked = s.index <= unlockedMax;
      const isSel = s.index === sel.index;
      const code = s.displayCode || s.id;
      const cleanName = s.name.replace(/^\[제\d장\]\s*/, "").replace(/^\d+-\d+\s*/, "");

      listHtml += `
        <button class="dp-stage-row ${isSel ? "selected" : ""} ${!isUnlocked ? "locked" : ""}" data-dm-idx="${s.index}">
          <div class="dp-row-left">
            <span class="dp-code-pill">${isUnlocked ? this.escapeHtml(code) : "🔒"}</span>
            <div class="dp-row-text">
              <div class="dp-row-name">${this.escapeHtml(cleanName)}</div>
              <div class="dp-row-sub">${this.escapeHtml(s.regionTitle || "")}</div>
            </div>
          </div>
          <div class="dp-row-right">
            <span class="dp-mini-chip">명중 ${s.recAccuracy}</span>
            <span class="dp-mini-chip gold">전투력 ${(s.recPower || 0).toLocaleString()}</span>
          </div>
        </button>
      `;
    }
    this.el.deployMapList.innerHTML = listHtml;

    this.el.deployMapList.querySelectorAll("[data-dm-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.dmIdx);
        this.selectedDeployStageIndex = idx;
        this.renderDeployMapModal();
      });
    });
  }

  renderRegionGuideModal(isPeriodic = false) {
    if (isPeriodic) return;
    if (!this.el.regionGuideCurrent || !this.el.regionGuideList) return;

    const st = this.game.state;
    const unlockedMax = Math.max(0, st.unlockedStageIndex || 0);
    const curStage = STAGES[st.stageIndex] || STAGES[0];
    const myCp = computeUnifiedCombatPower(this.game.hero?.stats, st.tier || 1);

    // 1. 현재 순찰 지역 한지 요약서(암행일지 표지 카드) + 지역 기행 공로 보너스
    const curMobs = (curStage.monsters || []).map((m) => m.name).join(" · ");
    const merit = getTravelMeritBonuses(st, CODEX_ITEMS);
    this.el.regionGuideCurrent.innerHTML = `
      <div class="rg-current-card">
        <div class="rg-hanji-inner">
          <div class="rg-current-top">
            <div class="rg-current-badges">
              <span class="rg-seal-pill">巡察中</span>
              <span class="rg-chapter-pill">${this.escapeHtml(curStage.chapterLabel || curStage.chapter || "진안고원")}</span>
              <span class="rg-chapter-pill">🏅 칭호: ${this.escapeHtml(merit.title)}</span>
            </div>
            <span class="rg-progress-pill">관문 해금 ${unlockedMax + 1} / ${STAGES.length}</span>
          </div>
          <div class="rg-current-title">${this.escapeHtml(curStage.name)}</div>
          <div class="rg-region-sub">명소·지형: <strong>${this.escapeHtml(curStage.regionTitle || "진안고원")}</strong></div>
          <div class="rg-ink-divider"></div>
          <p class="rg-lore-text">${this.escapeHtml(curStage.loreSummary || "")}</p>
          <div class="rg-meta-box">
            <div class="rg-meta-row"><span class="rg-meta-label">기행 공로</span><span class="rg-meta-val" style="color:#146c5c; font-weight:800;">공격 +${merit.atk.toLocaleString()} · 방어 +${merit.def} · 체력 +${merit.maxHp.toLocaleString()} · 엽전 +${(merit.goldGainMult * 100).toFixed(0)}% · 혼불 +${(merit.soulGainMult * 100).toFixed(0)}%</span></div>
            <div class="rg-meta-row"><span class="rg-meta-label">출현 사유</span><span class="rg-meta-val">${this.escapeHtml(curStage.monsterReason || "")}</span></div>
            <div class="rg-meta-row"><span class="rg-meta-label">출몰 괴이</span><span class="rg-meta-val">${this.escapeHtml(curMobs)}</span></div>
            <div class="rg-meta-row"><span class="rg-meta-label">관문 수괴</span><span class="rg-meta-val rg-boss-ink">${this.escapeHtml(curStage.boss?.name || "")}${curStage.boss?.titleTag ? ` — ${this.escapeHtml(curStage.boss.titleTag)}` : ""}</span></div>
            <div class="rg-meta-row"><span class="rg-meta-label">권장 지표</span><span class="rg-meta-val">명중 <strong>${curStage.recAccuracy}</strong> · 권장 전투력 <strong>${(curStage.recPower || 0).toLocaleString()}</strong> <span class="rg-my-cp">(내 전투력 ${myCp.toLocaleString()})</span></span></div>
          </div>
        </div>
      </div>
    `;

    // 2. 20개 진안·전주 스테이지 한지 기행 카드 목록
    const filtered = STAGES.filter((s) => {
      if (this.regionGuideFilter === "part1") return s.index >= 0 && s.index <= 4;
      if (this.regionGuideFilter === "part2") return s.index >= 5 && s.index <= 9;
      if (this.regionGuideFilter === "part3") return s.index >= 10 && s.index <= 14;
      if (this.regionGuideFilter === "ch2") return s.index >= 15;
      return true;
    });

    let html = "";
    for (const s of filtered) {
      const isUnlocked = s.index <= unlockedMax;
      const isCurrent = s.index === st.stageIndex;
      const mobs = (s.monsters || []).map((m) => m.name).join(" · ");
      const bossName = s.boss?.name || "관문 수괴";
      const bossTitle = s.boss?.titleTag ? ` (${s.boss.titleTag})` : "";
      const prevStage = s.index > 0 ? STAGES[s.index - 1] : null;
      const prevCode = prevStage ? (prevStage.displayCode || prevStage.id) : "";
      const lockHint = prevStage ? `[${prevCode}] 수괴 토벌 시 해금` : "이전 관문 수괴 토벌 시 해금";
      const badgeCode = s.displayCode || s.id;
      const cleanTitle = s.name.replace(/^\[제\d장\]\s*/, "").replace(/^\d+-\d+\s*/, "");

      html += `
        <article class="rg-stage-card ${isCurrent ? "is-current" : ""} ${!isUnlocked ? "is-locked" : ""}">
          <div class="rg-hanji-inner">
            <div class="rg-card-head">
              <div class="rg-card-title-col">
                <div class="rg-card-kicker">${this.escapeHtml(s.chapterLabel || s.chapter || "")}</div>
                <div class="rg-card-title">
                  <span class="rg-stage-code">${this.escapeHtml(badgeCode)}</span>
                  ${this.escapeHtml(cleanTitle)}
                </div>
                <div class="rg-card-region">📍 ${this.escapeHtml(s.regionTitle || "진안군")}</div>
              </div>
              <div class="rg-card-actions">
                <span class="rg-stat-chip jade">명중 ${s.recAccuracy}</span>
                <span class="rg-stat-chip gold">전투력 ${(s.recPower || 0).toLocaleString()}</span>
                ${
                  isCurrent
                    ? `<span class="rg-now-badge">巡察中 · 순찰 중</span>`
                    : isUnlocked
                      ? `<button class="rg-deploy-btn" data-rg-go="${s.index}">출정 이동</button>`
                      : `<span class="rg-lock-badge">🔒 미해금</span>`
                }
              </div>
            </div>
            <div class="rg-ink-divider subtle"></div>
            <p class="rg-card-lore">${this.escapeHtml(s.loreSummary || "")}</p>
            <div class="rg-card-detail">
              <div class="rg-detail-row"><span class="rg-detail-key">괴이 출현</span><span>${this.escapeHtml(s.monsterReason || "")}</span></div>
              <div class="rg-detail-row"><span class="rg-detail-key">주요 괴이</span><span>${this.escapeHtml(mobs)}</span></div>
              <div class="rg-detail-row"><span class="rg-detail-key">관문 수괴</span><span class="rg-boss-ink">${this.escapeHtml(bossName)}${this.escapeHtml(bossTitle)}</span></div>
              ${!isUnlocked ? `<div class="rg-detail-row rg-lock-note"><span class="rg-detail-key">해금 조건</span><span>🔒 ${this.escapeHtml(lockHint)}</span></div>` : ""}
            </div>
          </div>
        </article>
      `;
    }
    this.el.regionGuideList.innerHTML = html;

    this.el.regionGuideList.querySelectorAll("[data-rg-go]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.rgGo);
        this.closeModal();
        if (this.game.inVillage) {
          this.openDeployMapModal(idx);
        } else {
          this.game.enterVillageBase(true, idx);
        }
      });
    });
  }

  renderPwaShareModal(isPeriodic = false) {
    if (isPeriodic) return;
    const pwa = this.game.pwaAndShareSystem;
    if (!pwa) return;
    pwa.refreshInstallButtonState();
    pwa.renderAppointmentCard(this.el.shareCardCanvas);
  }

  renderRankingModal(isPeriodic = false) {
    const crs = this.game.cloudRankingSystem;
    if (!crs) return;

    const tab = this.rankingTab;
    this.el.rtabPanelPersonal?.classList.toggle("hidden", tab !== "personal");
    this.el.rtabPanelRegion?.classList.toggle("hidden", tab !== "region");
    this.el.rtabPanelHopae?.classList.toggle("hidden", tab !== "hopae");

    const isCloud = crs.isCloudConfigured();
    const myRec = crs.getPlayerRecordSummary();
    const myTierSpec = getMapaeSpec(myRec.mapae_tier);

    if (tab === "personal") {
      const rows = crs.getMergedPersonalRows();
      const myIdx = rows.findIndex((r) => r.isMe);
      const myRankNum = myIdx >= 0 ? myIdx + 1 : "-";
      const lastSyncTs = this.game.state.profile?.lastSyncedAt || 0;
      const lastSyncText = lastSyncTs
        ? new Date(lastSyncTs).toLocaleTimeString("ko-KR")
        : "기록 없음";

      const modeNote = isCloud
        ? `<span>🟢 <strong>실시간 클라우드 서열 연동 중</strong> (상위 ${rows.length}인 집계 · 최근 동기화: ${lastSyncText})</span>`
        : `<span>⚪ <strong>로컬 순찰 모드</strong> — 클라우드 키 연결 시 전국 서열이 활성화됩니다 (최근 동기화: ${lastSyncText})</span>`;

      let listHtml = "";
      rows.forEach((r, idx) => {
        const rank = idx + 1;
        const tSpec = getMapaeSpec(r.mapae_tier);
        const topCls = rank === 1 ? "top-1" : rank === 2 ? "top-2" : rank === 3 ? "top-3" : "";
        const meCls = r.isMe ? "is-me" : "";
        const medal =
          rank === 1 ? "🥇 1위" : rank === 2 ? "🥈 2위" : rank === 3 ? "🥉 3위" : `#${rank}`;

        listHtml += `
          <div class="rank-row ${topCls} ${meCls}">
            <div class="rank-left-group">
              <span class="rank-medal-pill">${medal}</span>
              <div>
                <div class="item-title">
                  ${this.escapeHtml(r.nickname)}
                  <small style="color:#38e4ae; font-weight:700;">[${this.escapeHtml(r.region)}]</small>
                  ${r.isMe ? '<span class="stat-pill acc-pill" style="margin-left:4px;">나</span>' : ""}
                </div>
                <div class="item-desc">
                  Lv.${r.level} · 🎖️ ${tSpec.name} · 최고 관문 ${this.escapeHtml(r.best_stage)}
                </div>
              </div>
            </div>
            <div class="rank-cp-val">⚔️ ${r.combat_power.toLocaleString()}</div>
          </div>
        `;
      });

      this.el.rtabPanelPersonal.innerHTML = `
        <div class="ranking-mode-banner">${modeNote}</div>
        <div class="my-rank-summary-card">
          <div>
            <div class="item-title">🪪 내 현재 서열: <span style="color:#FFD166">${myRankNum}위</span> · ${this.escapeHtml(myRec.nickname)} <small style="color:#38E4AE">[${this.escapeHtml(myRec.region)}]</small></div>
            <div class="item-desc">Lv.${myRec.level} · ${myTierSpec.name} · 최고 돌파 관문 ${myRec.best_stage}</div>
          </div>
          <div class="rank-cp-val" style="font-size:16px;">전투력 ${myRec.combat_power.toLocaleString()}</div>
        </div>
        <div class="rank-list-wrap">${listHtml}</div>
      `;
    } else if (tab === "region") {
      const regList = crs.getRegionTop3Competition();
      const maxAvg = Math.max(1, regList[0]?.top3AvgCp || 1);

      let regHtml = "";
      regList.forEach((rg, idx) => {
        const rank = idx + 1;
        const topCls = rank === 1 ? "top-1" : rank === 2 ? "top-2" : rank === 3 ? "top-3" : "";
        const meCls = rg.isMyRegion ? "is-me" : "";
        const medal =
          rank === 1 ? "🥇 1위" : rank === 2 ? "🥈 2위" : rank === 3 ? "🥉 3위" : `#${rank}`;
        const barPct = rg.top3AvgCp > 0 ? Math.max(4, Math.round((rg.top3AvgCp / maxAvg) * 100)) : 0;

        regHtml += `
          <div class="rank-row ${topCls} ${meCls}" style="flex-direction:column; align-items:stretch;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
              <div class="rank-left-group">
                <span class="rank-medal-pill">${medal}</span>
                <div>
                  <div class="item-title">
                    ${this.escapeHtml(rg.region)}
                    ${rg.isMyRegion ? '<span class="stat-pill acc-pill" style="margin-left:5px;">내 관할</span>' : ""}
                  </div>
                  <div class="item-desc">
                    참여 어사 <strong>${rg.memberCount}명</strong> · 수석 대표: ${this.escapeHtml(rg.topRepresentative)}
                  </div>
                </div>
              </div>
              <div class="rank-cp-val">Top-3 평균 ${rg.top3AvgCp.toLocaleString()}</div>
            </div>
            <div class="region-bar-track">
              <div class="region-bar-fill" style="width:${barPct}%;"></div>
            </div>
          </div>
        `;
      });

      this.el.rtabPanelRegion.innerHTML = `
        <div class="ranking-mode-banner">
          <span>🚩 읍·면별 인원 편차를 보정하기 위해 각 관할 구역 <strong>상위 3명(Top-3) 평균 전투력</strong>으로 서열을 가립니다.</span>
        </div>
        <div class="rank-list-wrap">${regHtml}</div>
      `;
    } else if (tab === "hopae") {
      // 입력 중 포커스 유실 방지를 위해 주기적 타이머(0.45s)에서는 폼 재렌더링 생략
      if (isPeriodic && this.el.rtabPanelHopae.children.length > 0) return;

      const p = this.game.state.profile || {};
      const regionOpts = JINAN_REGIONS.map(
        (r) => `<option value="${r}" ${p.region === r ? "selected" : ""}>${r}</option>`
      ).join("");
      const lastSyncStr = p.lastSyncedAt
        ? new Date(p.lastSyncedAt).toLocaleTimeString("ko-KR")
        : "동기화 기록 없음";

      this.el.rtabPanelHopae.innerHTML = `
        <div class="hopae-section-card">
          <div class="item-title">🪪 내 어사 호패 등록 · 관할 변경</div>
          <div class="item-desc">어사 호칭(2~10자)과 보안 PIN(숫자 4자리)을 등록하면 서열 보드 반영 및 기기 간 클라우드 저장이 활성화됩니다. (최근 동기화: ${lastSyncStr})</div>
          <div class="hopae-row-2col">
            <label class="hopae-field">
              <span>어사 호칭 (2~10자)</span>
              <input type="text" id="inp-modal-hopae-nick" maxlength="10" value="${this.escapeHtml(p.isTempHopae ? "" : (p.nickname || ""))}" placeholder="${this.escapeHtml(p.nickname || "예: 진안청염어사")}" />
            </label>
            <label class="hopae-field">
              <span>보안 PIN (숫자 4자리)</span>
              <input type="password" id="inp-modal-hopae-pin" inputmode="numeric" maxlength="4" placeholder="${p.pinHash ? "변경 시에만 4자리 입력" : "숫자 4자리 입력"}" />
            </label>
          </div>
          <label class="hopae-field">
            <span>소속 관할 구역 (진안 11개 읍·면 + 팔도 파견단)</span>
            <select id="sel-modal-hopae-region">${regionOpts}</select>
          </label>
          <div class="hopae-sub-actions">
            <button type="button" id="btn-save-hopae-local" class="gold-btn">🪪 호패 정보 저장</button>
            <button type="button" id="btn-sync-hopae-cloud" class="sub-btn">☁️ 지금 클라우드 저장</button>
          </div>
        </div>

        <div class="hopae-section-card">
          <div class="item-title">🔄 다른 기기 클라우드 호패 불러오기</div>
          <div class="item-desc">다른 스마트폰·PC에서 저장한 어사 호칭과 숫자 4자리 PIN으로 순찰 데이터를 복원합니다.</div>
          <div class="hopae-row-2col">
            <label class="hopae-field">
              <span>복원할 어사 호칭</span>
              <input type="text" id="inp-modal-restore-nick" maxlength="10" placeholder="등록된 어사 호칭" />
            </label>
            <label class="hopae-field">
              <span>보안 PIN (4자리)</span>
              <input type="password" id="inp-modal-restore-pin" inputmode="numeric" maxlength="4" placeholder="숫자 4자리" />
            </label>
          </div>
          <button type="button" id="btn-modal-cloud-restore" class="sub-btn">🔄 다른 기기 호패 불러오기</button>
        </div>

        <div class="hopae-section-card" style="margin-bottom:0;">
          <div class="item-title">📋 로컬 세이브 백업 코드 복사 / 복원 (Base64)</div>
          <div class="item-desc">클라우드 연결 전에도 아래 백업 코드를 카카오톡·메모장에 복사해 다른 기기에 붙여넣으면 100% 동일하게 이어할 수 있습니다.</div>
          <textarea id="txt-local-backup-code" class="hopae-textarea" placeholder="[백업 코드 복사]를 누르거나 복원할 EOSA1:... 코드를 여기에 붙여넣으세요."></textarea>
          <div class="hopae-sub-actions">
            <button type="button" id="btn-copy-backup-code" class="gold-btn small">📋 백업 코드 생성 · 복사</button>
            <button type="button" id="btn-apply-backup-code" class="sub-btn">📥 백업 코드로 즉시 복원</button>
          </div>
        </div>
      `;

      document.getElementById("btn-save-hopae-local")?.addEventListener("click", async () => {
        const nick = document.getElementById("inp-modal-hopae-nick")?.value || "";
        const pin = document.getElementById("inp-modal-hopae-pin")?.value || "";
        const region = document.getElementById("sel-modal-hopae-region")?.value || JINAN_REGIONS[0];
        const prevProfile = { ...(this.game.state.profile || {}) };
        const res = crs.registerOrUpdateHopae({ nickname: nick, pin, region, isTemp: false });
        if (!res.ok) {
          this.showToast(res.message);
          return;
        }
        if (crs.isCloudConfigured()) {
          const synced = await crs.syncNowToCloud(false);
          if (!synced) {
            // 호칭 중복 또는 PIN 불일치 시 임시 호패 상태로 되돌려 다른 호칭을 재입력할 수 있게 허용
            this.game.state.profile.isTempHopae = true;
            if (prevProfile.nickname && prevProfile.nickname !== nick) {
              this.game.state.profile.nickname = prevProfile.nickname;
            }
            this.game.saveGame();
            if (this.game.openingSystem) this.game.openingSystem.refreshTitleSummary();
          }
        } else {
          this.showToast(res.message);
        }
        this.renderRankingModal(false);
      });

      document.getElementById("btn-sync-hopae-cloud")?.addEventListener("click", async () => {
        await crs.syncNowToCloud(false);
        this.renderRankingModal(false);
      });

      document.getElementById("btn-modal-cloud-restore")?.addEventListener("click", async () => {
        const nick = document.getElementById("inp-modal-restore-nick")?.value || "";
        const pin = document.getElementById("inp-modal-restore-pin")?.value || "";
        const res = await crs.restoreFromCloud(nick, pin);
        this.showToast(res.message);
        if (res.ok) {
          this.renderRankingModal(false);
        }
      });

      document.getElementById("btn-copy-backup-code")?.addEventListener("click", async () => {
        this.game.saveGame();
        const code = encodeSaveToBase64(this.game.state);
        const area = document.getElementById("txt-local-backup-code");
        if (area) {
          area.value = code;
          area.select();
        }
        try {
          await navigator.clipboard.writeText(code);
          this.showToast("📋 로컬 세이브 백업 코드가 클립보드에 복사되었습니다!");
        } catch (_) {
          this.showToast("📋 텍스트 상자에 백업 코드가 생성되었습니다. 길게 눌러 복사하세요.");
        }
      });

      document.getElementById("btn-apply-backup-code")?.addEventListener("click", () => {
        const raw = document.getElementById("txt-local-backup-code")?.value || "";
        try {
          const decoded = decodeSaveFromBase64(raw);
          this.game.applyRestoredSaveState(decoded);
          this.showToast(`📥 세이브 복원 완료! (Lv.${decoded.level} 어사 데이터 적용)`);
          this.renderRankingModal(false);
        } catch (err) {
          this.showToast(`⚠️ ${err.message || "백업 코드 형식이 올바르지 않습니다."}`);
        }
      });
    }
  }

  escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  renderOfflineModal() {
    const rep = this.game.offlineSystem ? this.game.offlineSystem.pendingReport : null;
    if (!rep) {
      this.closeModal();
      return;
    }

    if (this.el.offlineDurationTitle) {
      const capTag = rep.wasCapped ? " <span style='color:#FFD166'>(최대 12시간 상한 정산)</span>" : "";
      this.el.offlineDurationTitle.innerHTML = `<strong>${rep.durationText}</strong>${capTag}`;
    }

    if (this.el.offlineSummaryBox) {
      this.el.offlineSummaryBox.innerHTML = `
        <div>
          <div class="item-title">📍 순찰 구역: <span style="color:#FFD166">${rep.stageName}</span></div>
          <div class="item-desc">명중 효율 보정 <strong>${rep.efficiencyPct}%</strong> · 야행 순찰 중 토벌한 괴이 <strong>${rep.totalKills.toLocaleString()}기</strong></div>
        </div>
        <span class="stat-pill acc-pill">효율 ${rep.efficiencyPct}%</span>
      `;
    }

    if (this.el.offlineRewardsGrid) {
      let cardsHtml = `
        <div class="item-card" style="border-color: rgba(56, 228, 174, 0.5);">
          <div class="item-card-top">
            <div class="item-emoji">✨</div>
            <div>
              <div class="item-title">순찰 경험치</div>
              <div class="item-stat-highlight">+${(rep.expReward || 0).toLocaleString()} EXP</div>
              <div class="item-desc">야행 순찰 누적 수련 경험치 (자동 레벨업 반영)</div>
            </div>
          </div>
        </div>
        <div class="item-card">
          <div class="item-card-top">
            <div class="item-emoji">🪙</div>
            <div>
              <div class="item-title">획득 엽전</div>
              <div class="item-stat-highlight">+${rep.goldReward.toLocaleString()} 엽전</div>
              <div class="item-desc">물약 보급 및 스탯·슬롯 강화 자금</div>
            </div>
          </div>
        </div>
        <div class="item-card">
          <div class="item-card-top">
            <div class="item-emoji">🔥</div>
            <div>
              <div class="item-title">도깨비 혼불</div>
              <div class="item-stat-highlight">+${rep.soulReward.toLocaleString()} 개</div>
              <div class="item-desc">마패 승급 및 수호령 영력 강화 재화</div>
            </div>
          </div>
        </div>
        <div class="item-card">
          <div class="item-card-top">
            <div class="item-emoji">💎</div>
            <div>
              <div class="item-title">장비 강화석</div>
              <div class="item-stat-highlight">+${rep.stoneReward.toLocaleString()} 개</div>
              <div class="item-desc">하위 장비 자동 분해 환산분</div>
            </div>
          </div>
        </div>
      `;

      for (const cr of rep.codexRewards) {
        cardsHtml += `
          <div class="item-card" style="border-color: rgba(255, 209, 102, 0.55);">
            <div class="item-card-top">
              <div class="item-emoji">${cr.emoji}</div>
              <div>
                <div class="item-title">${cr.name}</div>
                <div class="item-stat-highlight">도감 전리품 +${cr.count}개 획득!</div>
                <div class="item-desc">[도감]에서 영구 능력치 등록 가능</div>
              </div>
            </div>
          </div>
        `;
      }
      this.el.offlineRewardsGrid.innerHTML = cardsHtml;
    }
  }

  renderEquipModal() {
    const st = this.game.state;
    const eq = st.equipment;
    const es = this.game.equipmentSystem;

    this.el.chkAutoEquip.checked = Boolean(eq.autoEquipBest);
    this.el.chkAutoDismantle.checked = Boolean(eq.autoDismantleLower);
    this.el.equipResourceBar.textContent =
      `💎 강화석 ${eq.enhanceStones.toLocaleString()}개 | 🪙 ${st.gold.toLocaleString()}`;
    this.el.btnDismantleAll.disabled = eq.inventory.length === 0;
    if (this.el.btnDismantleLow) {
      this.el.btnDismantleLow.disabled = eq.inventory.length === 0;
    }

    // 0. 착용창 총괄 전투력, 주요 스탯 기여도 및 4부위 착용 세트 시너지 요약 바
    if (this.el.equipPowerSummary) {
      const sum = getEquippedPowerSummary(st);
      const b = sum.bonuses;
      const syn = b.setSynergy || { activeEffects: [] };
      const synHtml = syn.activeEffects.length > 0
        ? `<div class="equip-sum-pills" style="margin-top:6px;">${syn.activeEffects.map((e) => `<span class="equip-sum-pill gold">✨ ${e}</span>`).join("")}</div>`
        : `<div style="margin-top:5px; font-size:11px; color:#94a3b8;">💡 2부위/4부위·전부위 영웅/전설·T5/T6 착용 시 추가 세트 시너지가 발동합니다.</div>`;
      this.el.equipPowerSummary.innerHTML = `
        <div class="equip-sum-top">
          <div>
            <span class="equip-sum-kicker">⚔️ 착용 장비 총 전투력 기여</span>
            <strong class="equip-sum-cp">+${sum.combatPowerContribution.toLocaleString()}</strong>
          </div>
          <span class="equip-sum-count">장착 ${sum.equippedCount} / 4 · 합산 점수 ${sum.totalScore.toLocaleString()}</span>
        </div>
        <div class="equip-sum-pills">
          <span class="equip-sum-pill">공격 +${b.atk.toLocaleString()}</span>
          <span class="equip-sum-pill">체력 +${b.maxHp.toLocaleString()}</span>
          <span class="equip-sum-pill">방어 +${b.def}</span>
          <span class="equip-sum-pill">명중 +${b.accuracy}</span>
          <span class="equip-sum-pill">공속 +${(b.atkSpeedMult * 100).toFixed(1)}%</span>
          <span class="equip-sum-pill">치확 +${(b.critRateAdd * 100).toFixed(1)}%</span>
          <span class="equip-sum-pill">치피 +${(b.critDmgAdd * 100).toFixed(1)}%</span>
          <span class="equip-sum-pill gold">엽전 +${(b.goldGainMult * 100).toFixed(1)}%</span>
        </div>
        ${synHtml}
      `;
    }

    // 0-B. T5(어사 정예) · T6(왕실 암행 신기) 무구함 단조 제작소 바
    if (this.el.equipForgeBar) {
      const c5 = es.canCraftTierEquipment(5);
      const c6 = es.canCraftTierEquipment(6);
      const r5 = c5.recipe;
      const r6 = c6.recipe;
      this.el.equipForgeBar.innerHTML = `
        <div class="equip-forge-card">
          <div>
            <div class="equip-forge-title">${r5.title}</div>
            <div class="equip-forge-desc">${c5.unlocked ? r5.desc : "🔒 제1장 1-5 도달 시 해금"}</div>
          </div>
          <button class="sub-btn equip-forge-btn" data-forge-tier="5" ${c5.ok ? "" : "disabled"}>
            ⚒️ 단조 (💎${r5.stones} · 🔥${r5.soul} · 🪙${r5.gold.toLocaleString()})
          </button>
        </div>
        <div class="equip-forge-card tier6">
          <div>
            <div class="equip-forge-title" style="color:#FFD166;">${r6.title}</div>
            <div class="equip-forge-desc">${c6.unlocked ? r6.desc : "🔒 제1장 3-5 도달(제2장 개방) 시 해금"}</div>
          </div>
          <button class="gold-btn small equip-forge-btn" data-forge-tier="6" ${c6.ok ? "" : "disabled"}>
            👑 신기 단조 (💎${r6.stones} · 🔥${r6.soul} · 🪙${r6.gold.toLocaleString()})
          </button>
        </div>
      `;
      this.el.equipForgeBar.querySelectorAll("[data-forge-tier]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = Number(btn.dataset.forgeTier);
          const forged = es.craftTierEquipment(t);
          if (forged) {
            this.selectedCompareUid = forged.uid;
            this.renderEquipModal();
            if (this.el.equipComparePanel) {
              this.el.equipComparePanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
          }
        });
      });
    }

    // 1. 상단 4부위 장착 슬롯 카드 렌더링 (랜덤 각인 부옵션 · 줄 잠금 · 보호 잠금 · 재연마)
    this.el.equipSlotsGrid.innerHTML = "";
    for (const slotId of EQUIP_SLOT_ORDER) {
      const slotDef = EQUIP_SLOTS[slotId];
      const slotLv = eq.slotLevels[slotId] || 0;
      const item = eq.equipped[slotId];
      const rarity = item ? (EQUIP_RARITIES[item.rarity] || EQUIP_RARITIES.common) : null;
      const isMax = slotLv >= SLOT_ENHANCE_MAX;
      const cost = getSlotEnhanceCost(slotLv);
      const canEnh = es.canEnhanceSlot(slotId);
      const reforgeCheck = es.canReforgeEquipped(slotId);
      const showReforge = Boolean(item && item.rarity !== "common" && reforgeCheck.cost);

      const card = document.createElement("div");
      card.className = `equip-slot-card${this._reforgeFlashSlot === slotId ? " reforge-flash" : ""}`;
      if (rarity) {
        card.style.borderColor = rarity.color;
      }

      let statLinesHtml = `<div style="color:#64748b;">장착된 ${slotDef.label} 없음 (필드 사냥 드랍)</div>`;
      if (item) {
        const lines = formatItemStatLines(item, slotLv);
        statLinesHtml = lines
          .map((l) => `<div class="${l.isPrimary ? "equip-stat-primary" : ""}">${l.isPrimary ? "★ " : "• "}${l.text}</div>`)
          .join("");

        if (Array.isArray(item.subStats) && item.subStats.length > 0) {
          const subRows = item.subStats
            .map((sub, idx) => {
              const info = formatSubStatEntry(sub);
              const badgeHtml = info.badge
                ? `<span class="substat-badge ${info.grade}">${info.badge}</span>`
                : "";
              return `
                <div class="equip-substat-row ${sub.locked ? "locked" : ""}">
                  <span class="substat-text" style="color:${info.color};">${badgeHtml}${info.text}</span>
                  <button class="substat-lock-btn ${sub.locked ? "locked" : ""}" data-lock-slot="${slotId}" data-lock-idx="${idx}" title="${sub.locked ? "각인 잠금 해제" : "재연마 시 이 옵션 유지"}">
                    ${sub.locked ? "🔒" : "🔓"}
                  </button>
                </div>
              `;
            })
            .join("");
          statLinesHtml += `<div class="equip-substat-divider">각인 부옵션 (${item.subStats.length}줄)</div>${subRows}`;
        }
      }

      const protectBtnHtml = item
        ? `<button class="equip-protect-btn ${item.protected ? "on" : ""}" data-protect-slot="${slotId}" title="보호 ON 시 상위 장비 자동 교체·분해 방지">${item.protected ? "🛡️ 보호 ON" : "🔓 보호 OFF"}</button>`
        : "";
      const unequipBtnHtml = item
        ? `<button class="sub-btn equip-unequip-btn" data-unequip-slot="${slotId}" title="장착 해제하여 가방으로 이동">해제</button>`
        : "";
      const tierBadgeHtml = item
        ? `<span class="equip-tier-badge tier-${item.tier || 1}">${EQUIP_TIER_LABELS[item.tier || 1] || `T${item.tier || 1}`}</span>`
        : "";

      const reforgeBtnHtml = showReforge
        ? `<button class="sub-btn equip-reforge-btn" data-reforge-slot="${slotId}" ${reforgeCheck.ok ? "" : "disabled"}>
            🔨 각인 재연마 (💎${reforgeCheck.cost.stones} · 🔥${reforgeCheck.cost.soul} · 🪙${reforgeCheck.cost.gold.toLocaleString()})
          </button>`
        : "";

      card.innerHTML = `
        <div>
          <div class="equip-slot-header">
            <span class="item-title">${slotDef.emoji} ${slotDef.label} <small style="color:#94a3b8">(${slotDef.subLabel})</small></span>
            <div class="equip-header-right">
              ${tierBadgeHtml}
              <span class="slot-lv-pill">+${slotLv} (+${slotLv * 8}%)</span>
              ${protectBtnHtml}
              ${unequipBtnHtml}
            </div>
          </div>
          <div style="margin-top:6px; font-size:13px; font-weight:800; color:${rarity ? rarity.color : "#94a3b8"};">
            ${item ? `[${rarity.name}] ${item.name} <small style="color:#94a3b8;font-weight:700;">(점수 ${item.score})</small>` : "빈 슬롯"}
          </div>
        </div>
        <div class="equip-stat-list">${statLinesHtml}</div>
        <div class="equip-slot-actions">
          <button class="gold-btn small" data-enh-slot="${slotId}" ${canEnh ? "" : "disabled"}>
            ${isMax ? `슬롯 최대 (+${SLOT_ENHANCE_MAX})` : `슬롯 +${slotLv + 1} (💎${cost.stones} · 🪙${cost.gold.toLocaleString()})`}
          </button>
          <button class="sub-btn equip-unequip-btn" data-filter-slot="${slotId}" title="가방 내 동일 부위 장비 필터링 및 실시간 비교">🔍 교체·비교</button>
          ${reforgeBtnHtml}
        </div>
      `;

      const btnEnh = card.querySelector(`[data-enh-slot="${slotId}"]`);
      if (btnEnh) {
        btnEnh.addEventListener("click", () => {
          if (es.enhanceSlot(slotId) && this.game.questSystem) {
            this.game.questSystem.onStatOrSlotEnhanced(1);
          }
          this.renderEquipModal();
        });
      }

      const btnProtect = card.querySelector(`[data-protect-slot="${slotId}"]`);
      if (btnProtect) {
        btnProtect.addEventListener("click", () => {
          es.toggleItemProtection(slotId);
          this.renderEquipModal();
        });
      }

      card.querySelectorAll(`[data-lock-slot="${slotId}"]`).forEach((btnLock) => {
        btnLock.addEventListener("click", () => {
          const idx = Number(btnLock.dataset.lockIdx);
          if (es.toggleSubStatLock(slotId, idx)) {
            this.renderEquipModal();
          }
        });
      });

      const btnUnequip = card.querySelector(`[data-unequip-slot="${slotId}"]`);
      if (btnUnequip) {
        btnUnequip.addEventListener("click", () => {
          if (es.unequipSlot(slotId)) {
            this.renderEquipModal();
          }
        });
      }
      const btnFilterSlot = card.querySelector(`[data-filter-slot="${slotId}"]`);
      if (btnFilterSlot) {
        btnFilterSlot.addEventListener("click", () => {
          this.equipSlotFilter = slotId;
          if (this.el.equipSlotFilters) {
            this.el.equipSlotFilters.querySelectorAll(".filter-tab").forEach((b) => {
              b.classList.toggle("active", b.dataset.eslot === slotId);
            });
          }
          const bestMatch = eq.inventory
            .filter((it) => it.slot === slotId)
            .sort((a, b) => b.score - a.score)[0];
          this.selectedCompareUid = bestMatch ? bestMatch.uid : null;
          this.renderEquipModal();
          const targetScrollEl = bestMatch && this.el.equipComparePanel ? this.el.equipComparePanel : document.getElementById("equip-inv-header");
          if (targetScrollEl) {
            targetScrollEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        });
      }

      const btnReforge = card.querySelector(`[data-reforge-slot="${slotId}"]`);
      if (btnReforge) {
        btnReforge.addEventListener("click", () => {
          const res = es.reforgeEquippedItem(slotId);
          if (res.ok) {
            this._reforgeFlashSlot = slotId;
            this.renderEquipModal();
            setTimeout(() => {
              if (this._reforgeFlashSlot === slotId) this._reforgeFlashSlot = null;
            }, 520);
          }
        });
      }

      this.el.equipSlotsGrid.appendChild(card);
    }

    // 2. 하단 보유 장비 인벤토리 렌더링 (부위/티어/등급 필터 · 실시간 비교 패널 · 장착+재연마 바로가기 · 보호 잠금)
    const filteredInv = eq.inventory.filter((it) => {
      if (this.equipSlotFilter !== "all" && it.slot !== this.equipSlotFilter) return false;
      if (this.equipTierFilter === "high" && (it.tier || 1) < 5) return false;
      if (this.equipTierFilter === "low" && (it.tier || 1) >= 5) return false;
      if (this.equipRarityFilter === "legendary" && it.rarity !== "legendary") return false;
      if (this.equipRarityFilter === "epic" && it.rarity !== "epic") return false;
      if (this.equipRarityFilter === "low" && (it.rarity === "legendary" || it.rarity === "epic")) return false;
      return true;
    });

    this.el.equipInvCount.textContent = `${eq.inventory.length}`;
    this.el.equipInvGrid.innerHTML = "";

    // 선택된 비교 아이템 유효성 검증 및 실시간 비교 패널 렌더링
    const selectedItem = this.selectedCompareUid
      ? eq.inventory.find((it) => it.uid === this.selectedCompareUid)
      : null;
    if (!selectedItem) {
      this.selectedCompareUid = null;
    }
    this.renderEquipComparePanel(selectedItem);

    if (eq.inventory.length === 0) {
      this.el.equipInvGrid.innerHTML = `
        <div class="equip-inv-empty">
          보관 중인 장비가 없습니다. (자동 장착/자동 분해가 켜져 있으면 상위 장비는 즉시 장착되고 하위 장비는 강화석과 엽전으로 즉시 변환됩니다.)
        </div>
      `;
      return;
    }

    if (filteredInv.length === 0) {
      this.el.equipInvGrid.innerHTML = `
        <div class="equip-inv-empty">
          선택한 티어/등급 필터에 해당하는 장비가 가방에 없습니다.
        </div>
      `;
      return;
    }

    for (const item of filteredInv) {
      const slotDef = EQUIP_SLOTS[item.slot];
      const rarity = EQUIP_RARITIES[item.rarity] || EQUIP_RARITIES.common;
      const curEq = eq.equipped[item.slot];
      const diff = item.score - (curEq ? curEq.score : 0);
      const slotLv = eq.slotLevels[item.slot] || 0;
      const lines = formatItemStatLines(item, slotLv);
      const pKey = slotDef.primaryStat;
      const mainMult = 1 + slotLv * 0.08;
      const itemMainVal = Math.round((item.stats?.[pKey] || 0) * mainMult * 10) / 10;
      const curMainVal = curEq ? Math.round((curEq.stats?.[pKey] || 0) * mainMult * 10) / 10 : 0;
      const mainDelta = Number((itemMainVal - curMainVal).toFixed(1));
      const tierBadge = EQUIP_TIER_LABELS[item.tier || 1] || `T${item.tier || 1}`;
      const isSelected = this.selectedCompareUid === item.uid;

      const subHtml = Array.isArray(item.subStats) && item.subStats.length > 0
        ? `<div class="inv-substats-wrap">${item.subStats.map((sub) => {
            const info = formatSubStatEntry(sub);
            const badgeHtml = info.badge ? `<span class="substat-badge ${info.grade}">${info.badge}</span>` : "";
            return `<div style="color:${info.color};">${badgeHtml}${info.text}</div>`;
          }).join("")}</div>`
        : "";

      const card = document.createElement("div");
      card.className = `codex-card equip-inv-selectable${isSelected ? " is-selected" : ""}`;
      card.style.borderColor = isSelected ? "#38E4AE" : rarity.color;
      card.innerHTML = `
        <div>
          <div class="equip-inv-card-top">
            <span class="equip-tier-badge tier-${item.tier || 1}">${tierBadge}</span>
            <div style="display:flex; align-items:center; gap:4px;">
              <button class="sub-btn" style="padding:2px 6px; font-size:10px;" data-cmp-uid="${item.uid}">${isSelected ? "비교 중" : "🔍 비교"}</button>
              <button class="equip-protect-btn ${item.protected ? "on" : ""}" data-inv-prot="${item.uid}" title="보호 ON 시 일괄 분해 제외">${item.protected ? "🛡️" : "🔓"}</button>
            </div>
          </div>
          <div class="item-title" style="color:${rarity.color}">
            ${slotDef.emoji} [${rarity.name}] ${item.name}
          </div>
          <div class="item-desc" style="color:${diff > 0 ? "#38E4AE" : "#94A3B8"}; font-weight:700;">
            점수 ${item.score} (${diff >= 0 ? `▲ +${diff}` : `▼ ${diff}`}) · ${slotDef.primaryLabel} ${mainDelta >= 0 ? `+${mainDelta}` : mainDelta}
          </div>
          <div style="margin-top:5px; font-size:11px; line-height:1.4;">
            ${lines.map((l) => `<div>${l.text}</div>`).join("")}
          </div>
          ${subHtml}
        </div>
        <div class="guardian-btn-row" style="flex-wrap:wrap; gap:5px;">
          <button class="gold-btn small" data-eq-uid="${item.uid}">장착</button>
          ${item.rarity !== "common" ? `<button class="sub-btn" style="padding:5px 7px; font-size:11px;" data-eq-reforge-uid="${item.uid}" title="장착 후 즉시 각인 재연마 실행">🔨 장착·연마</button>` : ""}
          <button class="sub-btn" style="padding:5px 8px; font-size:11px;" data-dis-uid="${item.uid}" ${item.protected ? "disabled" : ""}>분해</button>
        </div>
      `;

      // 카드 클릭 시 실시간 비교 패널 열기
      card.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        this.selectedCompareUid = isSelected ? null : item.uid;
        this.renderEquipModal();
      });
      card.querySelector(`[data-cmp-uid="${item.uid}"]`).addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectedCompareUid = isSelected ? null : item.uid;
        this.renderEquipModal();
      });
      card.querySelector(`[data-inv-prot="${item.uid}"]`).addEventListener("click", (e) => {
        e.stopPropagation();
        es.toggleInventoryItemProtection(item.uid);
        this.renderEquipModal();
      });
      card.querySelector(`[data-eq-uid="${item.uid}"]`).addEventListener("click", (e) => {
        e.stopPropagation();
        es.equipFromInventory(item.uid);
        this.selectedCompareUid = null;
        this.renderEquipModal();
      });
      const btnEqReforge = card.querySelector(`[data-eq-reforge-uid="${item.uid}"]`);
      if (btnEqReforge) {
        btnEqReforge.addEventListener("click", (e) => {
          e.stopPropagation();
          const targetSlot = item.slot;
          if (es.equipFromInventory(item.uid)) {
            this.selectedCompareUid = null;
            this._reforgeFlashSlot = targetSlot;
            this.renderEquipModal();
            if (this.el.equipSlotsGrid) {
              this.el.equipSlotsGrid.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
          }
        });
      }
      card.querySelector(`[data-dis-uid="${item.uid}"]`).addEventListener("click", (e) => {
        e.stopPropagation();
        es.dismantleFromInventory(item.uid);
        if (this.selectedCompareUid === item.uid) this.selectedCompareUid = null;
        this.renderEquipModal();
      });

      this.el.equipInvGrid.appendChild(card);
    }
  }

  /**
   * 착용 장비 vs 인벤토리 선택 장비 실시간 나란히 비교 패널
   */
  renderEquipComparePanel(selectedItem) {
    const panel = this.el.equipComparePanel;
    if (!panel) return;
    if (!selectedItem) {
      panel.classList.add("hidden");
      panel.innerHTML = "";
      return;
    }

    const cmp = simulateEquipSwapDelta(this.game.state, selectedItem);
    if (!cmp) {
      panel.classList.add("hidden");
      return;
    }

    panel.classList.remove("hidden");
    const slotDef = EQUIP_SLOTS[cmp.slotId];
    const fmtSigned = (val, suffix = "") => {
      const n = Number(val) || 0;
      const cls = n > 0 ? "up" : n < 0 ? "down" : "flat";
      const sign = n > 0 ? "+" : "";
      const txt = Number.isInteger(n) ? `${sign}${n.toLocaleString()}${suffix}` : `${sign}${n.toFixed(1)}${suffix}`;
      return `<span class="cmp-delta ${cls}">${txt}</span>`;
    };

    const renderItemCol = (label, item, isCandidate) => {
      if (!item) {
        return `
          <div class="cmp-col empty">
            <div class="cmp-col-head">${label}</div>
            <div class="cmp-empty-msg">착용 중인 장비 없음</div>
          </div>
        `;
      }
      const rar = EQUIP_RARITIES[item.rarity] || EQUIP_RARITIES.common;
      const tBadge = EQUIP_TIER_LABELS[item.tier || 1] || `T${item.tier || 1}`;
      const lines = formatItemStatLines(item, cmp.slotLv);
      const subHtml = Array.isArray(item.subStats) && item.subStats.length > 0
        ? item.subStats.map((sub) => {
            const info = formatSubStatEntry(sub);
            const bHtml = info.badge ? `<span class="substat-badge ${info.grade}">${info.badge}</span>` : "";
            return `<div style="color:${info.color}; font-size:11px;">${bHtml}${info.text}</div>`;
          }).join("")
        : `<div style="color:#64748b; font-size:11px;">각인 부옵션 없음</div>`;

      return `
        <div class="cmp-col ${isCandidate ? "candidate" : "current"}" style="border-color:${rar.color};">
          <div class="cmp-col-head">
            <span>${label}</span>
            <span class="equip-tier-badge tier-${item.tier || 1}">${tBadge}</span>
          </div>
          <div class="cmp-item-name" style="color:${rar.color};">${slotDef.emoji} [${rar.name}] ${item.name}</div>
          <div class="cmp-item-score">점수 ${item.score.toLocaleString()}</div>
          <div class="cmp-stat-block">
            ${lines.map((l) => `<div class="${l.isPrimary ? "equip-stat-primary" : ""}">${l.text}</div>`).join("")}
          </div>
          <div class="cmp-substat-block">${subHtml}</div>
        </div>
      `;
    };

    const d = cmp.deltas;
    const subDeltaSpecs = [
      ["체력", d.maxHp, ""],
      ["명중", d.accuracy, ""],
      ["공속", d.atkSpeedPct, "%"],
      ["치확", d.critRatePct, "%"],
      ["치피", d.critDmgPct, "%"],
      ["수괴피해", d.bossDmgPct, "%"],
      ["엽전획득", d.goldGainPct, "%"],
      ["쿨감", d.skillCdPct, "%"]
    ].filter(([, v]) => v !== 0);

    const subDeltaHtml = subDeltaSpecs.length > 0
      ? subDeltaSpecs.map(([k, v, suf]) => `<span class="cmp-sub-chip">${k} ${fmtSigned(v, suf)}</span>`).join("")
      : `<span class="cmp-sub-chip">부옵션 변화 없음</span>`;

    panel.innerHTML = `
      <div class="cmp-header-bar">
        <div class="cmp-delta-headline">
          <span>⚔️ 공격력 변화 ${fmtSigned(d.atk)}</span>
          <span class="cmp-sep">|</span>
          <span>🔥 총 전투력 변화 ${fmtSigned(cmp.cpDelta)}</span>
        </div>
        <div class="cmp-header-btns">
          <button id="btn-cmp-equip-now" class="gold-btn small">⚔️ 교체 장착</button>
          <button id="btn-cmp-close" class="sub-btn" style="padding:4px 8px; font-size:11px;">✕</button>
        </div>
      </div>
      <div class="cmp-grid">
        ${renderItemCol("현재 착용 중", cmp.currentItem, false)}
        ${renderItemCol("선택한 장비", cmp.candidateItem, true)}
      </div>
      <div class="cmp-subdelta-row">${subDeltaHtml}</div>
    `;

    const btnEquipNow = panel.querySelector("#btn-cmp-equip-now");
    if (btnEquipNow) {
      btnEquipNow.addEventListener("click", () => {
        this.game.equipmentSystem.equipFromInventory(selectedItem.uid);
        this.selectedCompareUid = null;
        this.renderEquipModal();
      });
    }
    const btnClose = panel.querySelector("#btn-cmp-close");
    if (btnClose) {
      btnClose.addEventListener("click", () => {
        this.selectedCompareUid = null;
        this.renderEquipModal();
      });
    }
  }

  renderGuardianModal() {
    const st = this.game.state;
    const gs = this.game.guardianSystem;
    const seals = st.geumcheokSeals || 0;
    this.el.guardianResourceBar.textContent =
      `🪙 ${st.gold.toLocaleString()} | 🔥 혼불 ${st.soul.toLocaleString()} | 🎖️ 금척 마패 인장 ${seals}개`;

    const isMapaeTab = this.guardianTab === "mapae";
    this.el.gtabPanelMapae.classList.toggle("hidden", !isMapaeTab);
    this.el.gtabPanelPet.classList.toggle("hidden", isMapaeTab);

    if (isMapaeTab) {
      const curTier = st.tier || 1;
      const promo = gs.checkNextPromotionStatus();
      const res = computeAmhaengResonance(st);
      const skLvs = st.skillLevels || { crescent: 1, talisman: 1, thunder: 1 };
      const stonesOwned = st.equipment?.enhanceStones || 0;

      // 0. 암행 공명 (마패·수호령·도술·장비 균형 육성 보너스) & 도술 3종 승급 카드
      let skillCardsHtml = "";
      for (const sm of TAOIST_SKILL_META) {
        const lv = skLvs[sm.id] || 1;
        const isMaxSk = lv >= TAOIST_SKILL_MAX_LEVEL;
        const cost = getTaoistSkillUpgradeCost(lv);
        const canUp = !isMaxSk && st.gold >= cost.gold && st.soul >= cost.soul && stonesOwned >= cost.stones;
        const costText = `${cost.gold.toLocaleString()}🪙 · ${cost.soul}🔥${cost.stones > 0 ? ` · ${cost.stones}💎` : ""}`;
        skillCardsHtml += `
          <div class="mapae-tier-row" style="padding:8px 10px;">
            <div>
              <div class="item-title">${sm.emoji} ${sm.name} <span style="color:#38E4AE;">Lv.${lv} / ${TAOIST_SKILL_MAX_LEVEL}</span></div>
              <div class="item-desc">${sm.desc} (현재 위력 +${(lv - 1) * 14}% · 공격력 +${(lv - 1) * 12})</div>
            </div>
            <div>
              <button class="gold-btn small" data-up-taoist="${sm.id}" ${canUp ? "" : "disabled"}>
                ${isMaxSk ? "최대 승급" : `승급 (${costText})`}
              </button>
            </div>
          </div>
        `;
      }

      let html = `
        <div class="promo-card" style="margin-bottom:12px; border-color:rgba(56,228,174,0.55); flex-direction:column; align-items:stretch; gap:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <strong style="color:#FFD166;">⚡ 암행 공명 Lv.${res.level} (균형 육성 기세 +${res.balanceBonus}점)</strong>
            <span class="stat-pill acc-pill">공명 점수 ${res.effectiveScore} / ${res.nextThreshold}</span>
          </div>
          <div class="item-stat-highlight">공격력 +${(res.atkMult * 100).toFixed(1)}% · 체력 +${(res.hpMult * 100).toFixed(1)}% · 명중 +${res.accFlat} · 치명피해 +${(res.critDmgAdd * 100).toFixed(0)}%</div>
          <div class="item-desc">마패(${res.pillars.mapaeScore}) · 수호령(${res.pillars.guardianScore}) · 도술(${res.pillars.skillScore}) · 장비슬롯(${res.pillars.slotScore}) 4축을 고르게 올릴수록 추가 공명 점수가 가산됩니다.</div>
        </div>
        <h3 class="section-heading" style="margin-bottom:8px;">✨ 어사 도술 3종 승급 (위력 +14%/Lv · 기초 공격력 +12/Lv)</h3>
        <div class="mapae-tier-list" style="margin-bottom:14px;">${skillCardsHtml}</div>
        <h3 class="section-heading" style="margin-bottom:8px;">🎖️ 마패 5단계 품계 승급</h3>
        <div class="mapae-tier-list">
      `;

      for (const spec of MAPAE_PROMOTION_SPECS) {
        const isCurrent = spec.tier === curTier;
        const isNext = spec.tier === curTier + 1;
        const isDone = spec.tier < curTier;

        let reqHtml = "";
        if (isNext) {
          reqHtml = `<div class="req-checklist">${promo.checks
            .map((c) => `<span class="req-chip ${c.ok ? "ok" : "fail"}">${c.ok ? "✓" : "•"} ${c.label}</span>`)
            .join("")}</div>`;
        } else if (spec.tier > curTier + 1) {
          const parts = [`Lv.${spec.reqLevel}`];
          if (spec.reqBossName) parts.push(`${spec.reqBossName} 처치`);
          if (spec.sealCost > 0) parts.push(`금척 마패 인장 ${spec.sealCost}개`);
          if (spec.reqCodexCount > 0) parts.push(`도감 ${spec.reqCodexCount}종 등록`);
          if (spec.goldCost > 0) parts.push(`엽전 ${spec.goldCost.toLocaleString()}`);
          if (spec.soulCost > 0) parts.push(`혼불 ${spec.soulCost}`);
          reqHtml = `<div class="item-desc">승급 조건: ${parts.join(" · ")}</div>`;
        }

        let rightCtrl = "";
        if (isCurrent) {
          rightCtrl = `<span class="stat-pill acc-pill">현재 품계</span>`;
        } else if (isDone) {
          rightCtrl = `<span class="stat-pill cp-pill">달성 완료</span>`;
        } else if (isNext) {
          rightCtrl = `<button id="btn-exec-mapae-promo" class="gold-btn" ${promo.canPromote ? "" : "disabled"}>마패 승급</button>`;
        } else {
          rightCtrl = `<button class="gold-btn small" disabled>잠김</button>`;
        }

        html += `
          <div class="mapae-tier-row ${isCurrent ? "current" : isNext ? "next" : ""}">
            <div>
              <div class="item-title">${spec.tier}단계 · ${spec.name}</div>
              <div class="item-stat-highlight">${spec.bonusSummary}</div>
              <div class="item-desc">연출 진화: ${spec.auraDesc}</div>
              ${reqHtml}
            </div>
            <div>${rightCtrl}</div>
          </div>
        `;
      }
      html += `</div>`;
      this.el.gtabPanelMapae.innerHTML = html;

      const btnPromo = document.getElementById("btn-exec-mapae-promo");
      if (btnPromo) {
        btnPromo.addEventListener("click", () => {
          if (gs.promoteMapae() && this.game.cloudRankingSystem) {
            this.game.cloudRankingSystem.notifyMilestoneReached();
          }
          this.renderGuardianModal();
        });
      }
      this.el.gtabPanelMapae.querySelectorAll("[data-up-taoist]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (gs.upgradeTaoistSkill(btn.dataset.upTaoist)) {
            this.renderGuardianModal();
          }
        });
      });
    } else {
      if (st.guardians.hyobiNewlyUnlocked) {
        st.guardians.hyobiNewlyUnlocked = false;
        this.game.saveGame();
      }

      this.el.gtabPanelPet.innerHTML = `<div class="guardian-grid" id="guardian-cards-wrap"></div>`;
      const wrap = document.getElementById("guardian-cards-wrap");

      for (const spec of Object.values(GUARDIAN_SPECS)) {
        const unlocked = Boolean(st.guardians.unlocked[spec.id]);
        const equipped = st.guardians.equippedId === spec.id;
        const lv = st.guardians.levels[spec.id] || 1;
        const awk = st.guardians.awakening?.[spec.id] || 0;
        const isMaxLv = lv >= GUARDIAN_MAX_LEVEL;
        const isMaxAwk = awk >= GUARDIAN_MAX_AWAKENING;
        const lvCost = getGuardianLevelUpCost(lv);
        const awkCost = getGuardianAwakeningCost(awk);
        const stonesOwned = st.equipment?.enhanceStones || 0;
        const canLvUp = unlocked && !isMaxLv && st.soul >= lvCost;
        const canAwk = unlocked && !isMaxAwk && st.soul >= awkCost.soul && st.gold >= awkCost.gold && stonesOwned >= awkCost.stones;
        const canSoulUnlock = !unlocked && spec.unlockSoulCost > 0 && st.soul >= spec.unlockSoulCost;

        const card = document.createElement("div");
        card.className = `guardian-card ${equipped ? "equipped" : ""}`;

        let btnRowHtml = "";
        if (unlocked) {
          btnRowHtml = `
            <div class="guardian-btn-row" style="flex-wrap:wrap; gap:6px;">
              <button class="gold-btn" data-equip-g="${spec.id}" ${equipped ? "disabled" : ""}>
                ${equipped ? "✓ 동행 장착 중" : "동행 교체"}
              </button>
              <button class="sub-btn" data-lvup-g="${spec.id}" ${canLvUp ? "" : "disabled"}>
                ${isMaxLv ? `최대 레벨 (Lv.${GUARDIAN_MAX_LEVEL})` : `영력 강화 (🔥 ${lvCost})`}
              </button>
              <button class="sub-btn" style="border-color:rgba(255,209,102,0.55); color:#FFD166;" data-awk-g="${spec.id}" ${canAwk ? "" : "disabled"}>
                ${isMaxAwk ? `각성 최대 (★${GUARDIAN_MAX_AWAKENING})` : `🌟 각성 ★${awk + 1} (🔥${awkCost.soul} · 💎${awkCost.stones} · 🪙${awkCost.gold.toLocaleString()})`}
              </button>
            </div>
          `;
        } else {
          btnRowHtml = `
            <div class="item-desc" style="color:#ffd166;">해금 조건: ${spec.unlockDesc}</div>
            <div class="guardian-btn-row">
              <button class="gold-btn" data-unlock-g="${spec.id}" ${canSoulUnlock ? "" : "disabled"}>
                혼불 ${spec.unlockSoulCost}개로 즉시 소환 해금
              </button>
            </div>
          `;
        }

        card.innerHTML = `
          <div class="item-card-top">
            <div class="guardian-portrait-wrap">
              <canvas width="72" height="72" data-g-canvas="${spec.spriteKey}"></canvas>
            </div>
            <div>
              <div class="item-title">${spec.name} <span style="color:#FFD166">Lv.${lv}</span> <span style="color:#38E4AE">★${awk}</span></div>
              <div class="item-desc">${spec.title}</div>
              <div class="item-stat-highlight">장착 패시브: ${spec.passiveText}</div>
            </div>
          </div>
          <div class="guardian-skill-box">
            <div>⚡ <strong>자동 보조기:</strong> ${spec.assistText}</div>
            <div>🔥 <strong>출두 합동기:</strong> ${spec.feverText}</div>
          </div>
          ${btnRowHtml}
        `;

        wrap.appendChild(card);

        // 추출된 수호령 스프라이트 초상화 렌더링
        const pCanvas = card.querySelector(`[data-g-canvas="${spec.spriteKey}"]`);
        const srcSprite = this.game.monsterSpriteBank ? this.game.monsterSpriteBank.sprites[spec.spriteKey] : null;
        if (pCanvas && srcSprite) {
          const pCtx = pCanvas.getContext("2d");
          pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
          const sc = Math.min(pCanvas.width / srcSprite.width, pCanvas.height / srcSprite.height) * 0.94;
          const dw = srcSprite.width * sc;
          const dh = srcSprite.height * sc;
          pCtx.drawImage(srcSprite, (pCanvas.width - dw) * 0.5, (pCanvas.height - dh) * 0.5, dw, dh);
        }

        const btnEquip = card.querySelector(`[data-equip-g="${spec.id}"]`);
        if (btnEquip) {
          btnEquip.addEventListener("click", () => {
            gs.equipGuardian(spec.id);
            this.renderGuardianModal();
          });
        }

        const btnLvUp = card.querySelector(`[data-lvup-g="${spec.id}"]`);
        if (btnLvUp) {
          btnLvUp.addEventListener("click", () => {
            gs.levelUpGuardian(spec.id);
            this.renderGuardianModal();
          });
        }

        const btnAwk = card.querySelector(`[data-awk-g="${spec.id}"]`);
        if (btnAwk) {
          btnAwk.addEventListener("click", () => {
            if (gs.awakenGuardian(spec.id)) {
              this.renderGuardianModal();
            }
          });
        }

        const btnUnlock = card.querySelector(`[data-unlock-g="${spec.id}"]`);
        if (btnUnlock) {
          btnUnlock.addEventListener("click", () => {
            gs.unlockHyobiWithSoul();
            this.renderGuardianModal();
          });
        }
      }
    }
  }

  renderUpgradeModal() {
    const st = this.game.state;
    const curSpec = getMapaeSpec(st.tier || 1);
    const promo = this.game.guardianSystem.checkNextPromotionStatus();

    this.el.tierPromoBox.innerHTML = `
      <div>
        <div class="item-title">🎖️ 현재 마패 품계: <span style="color:#FFD166">${curSpec.tier}단계 · ${curSpec.name}</span></div>
        <div class="item-desc">${curSpec.bonusSummary} (${curSpec.auraDesc})</div>
      </div>
      <button id="btn-jump-guardian-modal" class="gold-btn small">
        ${promo.canPromote ? "마패 승급 가능!" : "마패·수호령 관리"}
      </button>
    `;
    const btnJump = document.getElementById("btn-jump-guardian-modal");
    if (btnJump) {
      btnJump.addEventListener("click", () => {
        this.guardianTab = "mapae";
        this.el.guardianModalTabs.querySelectorAll(".filter-tab").forEach((t) => {
          t.classList.toggle("active", t.dataset.gtab === "mapae");
        });
        this.openModal("modal-guardian");
      });
    }

    this.el.upgradeList.innerHTML = "";
    for (const def of UPGRADE_DEFS) {
      const lv = st.upgrades[def.id] || 0;
      const plan = computeBulkUpgradePlan(def, lv, st.gold, st.soul, this.upgradeBuyMode);

      let btnLabel = "최대 단련 완료";
      if (!plan.isMax) {
        const countTag =
          this.upgradeBuyMode === "max"
            ? (plan.canBuy ? `MAX x${plan.previewCount}` : "1회")
            : `${plan.previewCount}회`;
        const soulTag = plan.soulCost > 0 ? ` · 🔥 ${plan.soulCost.toLocaleString()}` : "";
        btnLabel = `${countTag} 단련 (+${plan.statGain} ${def.unit} · 🪙 ${plan.goldCost.toLocaleString()}${soulTag})`;
      }

      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <div class="item-card-top">
          <div class="item-emoji">${def.emoji}</div>
          <div>
            <div class="item-title">${def.name} <span style="color:#FFD166">Lv.${lv}</span></div>
            <div class="item-desc">${def.desc}</div>
            <div class="item-stat-highlight">현재 보너스: +${Number((lv * def.perLevel).toFixed(2))} ${def.unit}</div>
          </div>
        </div>
        <button class="gold-btn" ${plan.canBuy ? "" : "disabled"}>
          ${btnLabel}
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        this.game.buyUpgrade(def.id, this.upgradeBuyMode);
        this.renderUpgradeModal();
      });
      this.el.upgradeList.appendChild(card);
    }
  }

  formatCodexScaledEffect(item, star) {
    const effStar = Math.max(1, star);
    const mult = getCodexStarMult(effStar);
    const b = item.bonuses || {};
    const parts = [];
    const atk = b.atk || (item.statType === "atk" ? item.bonusValue || 0 : 0);
    const hp = b.maxHp || (item.statType === "maxHp" ? item.bonusValue || 0 : 0);
    const acc = b.accuracy || (item.statType === "accuracy" ? item.bonusValue || 0 : 0);
    if (acc) parts.push(`명중 +${Math.round(acc * mult)}`);
    if (atk) parts.push(`공격력 +${Math.round(atk * mult)}`);
    if (hp) parts.push(`최대체력 +${Math.round(hp * mult)}`);
    if (b.critRate) parts.push(`치명타 +${(b.critRate * mult * 100).toFixed(1)}%`);
    if (b.def) parts.push(`방어력 +${Math.round(b.def * mult)}`);
    return parts.join(" · ") || item.statText || `${item.statLabel} +${item.bonusValue}`;
  }

  renderCodexModal() {
    const st = this.game.state;
    const bonuses = this.game.hero.stats.codexBonuses;
    const res = getCodexResonanceSummary(st, CODEX_ITEMS);
    const extraParts = [];
    if (bonuses.critRate > 0) extraParts.push(`💥 치명 +${(bonuses.critRate * 100).toFixed(1)}%`);
    if (bonuses.def > 0) extraParts.push(`🛡️ 방어 +${bonuses.def}`);
    if (res.bossDmgBonus > 0) extraParts.push(`👹 수괴피해 +${Math.round(res.bossDmgBonus * 100)}%`);
    const extraText = extraParts.length > 0 ? ` | ${extraParts.join(" | ")}` : "";

    this.el.codexBonusSummary.textContent =
      `도감 합산: 🎯 명중 +${bonuses.accuracy} | ⚔️ 공격력 +${bonuses.atk} | ❤️ 최대체력 +${bonuses.maxHp}${extraText}`;

    if (this.el.btnCodexRegisterAll) {
      this.el.btnCodexRegisterAll.textContent = "일괄 등록 · 단련";
    }

    // 상단 툴바 아래 『🌟 진안 특산물 총성 공명』 진행 바 삽입/갱신
    let resBanner = document.getElementById("codex-resonance-banner");
    if (!resBanner && this.el.codexList && this.el.codexList.parentElement) {
      resBanner = document.createElement("div");
      resBanner.id = "codex-resonance-banner";
      resBanner.className = "codex-resonance-banner";
      this.el.codexList.parentElement.insertBefore(resBanner, this.el.codexList);
    }
    if (resBanner) {
      const pct = Math.min(100, Math.round((res.totalStars / Math.max(1, res.maxStars)) * 100));
      const nextText = res.remainToNext > 0
        ? `다음 공명(${res.nextMilestone}★)까지 ${res.remainToNext}★`
        : "최대 총성 공명 달성!";
      resBanner.innerHTML = `
        <div class="codex-res-top">
          <strong>🌟 진안 특산물 총성 공명 (${res.totalStars}★ / ${res.maxStars}★)</strong>
          <span class="codex-res-next">${nextText}</span>
        </div>
        <div class="codex-res-track">
          <div class="codex-res-fill" style="width:${pct}%"></div>
        </div>
        <div class="codex-res-effects">
          활성 공명 (${res.milestone}단계): <strong>명중 +${res.accBonus}</strong> · <strong>공격력 +${res.atkBonus}</strong> · <strong>수괴 추가 피해 +${Math.round(res.bossDmgBonus * 100)}%</strong>
          <span style="color:#94a3b8;">(10★마다 명중 +4 · 공격력 +12 · 수괴피해 +3%)</span>
        </div>
      `;
    }

    const filtered = CODEX_ITEMS.filter((item) => {
      if (this.codexFilter === "all") return true;
      const b = item.bonuses || {};
      return Boolean(b[this.codexFilter] || item.statType === this.codexFilter);
    });

    this.el.codexList.innerHTML = "";
    for (const item of filtered) {
      const itemIndex = CODEX_ITEMS.findIndex((c) => c.id === item.id);
      const owned = st.codexInventory[item.id] || 0;
      const isReg = Boolean(st.codexRegistered[item.id]);
      const star = isReg ? Math.max(1, Math.min(CODEX_STAR_MAX, Number(st.codexStars?.[item.id]) || 1)) : 0;
      const canReg = !isReg && owned >= item.reqCount;

      const starStr = "★".repeat(star) + "☆".repeat(CODEX_STAR_MAX - star);
      const mult = star > 0 ? getCodexStarMult(star) : 1.0;
      const effectLabel = this.formatCodexScaledEffect(item, star > 0 ? star : 1);

      let btnHtml = "";
      let actionType = "none";
      let canAct = false;
      let metaOwnedHtml = `보유: <strong>${owned} / ${item.reqCount}</strong>`;

      if (!isReg) {
        actionType = "register";
        canAct = canReg;
        btnHtml = `<button class="gold-btn small" ${canReg ? "" : "disabled"}>
          ${canReg ? "★1 도감 등록하기!" : `수집 중 (${owned}/${item.reqCount})`}
        </button>`;
      } else if (star < CODEX_STAR_MAX) {
        const upgCost = getCodexStarUpgradeCost(item, itemIndex, star);
        const canUpg = owned >= upgCost.reqItems && st.gold >= upgCost.reqGold;
        actionType = "upgrade";
        canAct = canUpg;
        metaOwnedHtml = `보유: <strong>${owned} / ${upgCost.reqItems}</strong>`;
        btnHtml = `<button class="gold-btn small" ${canUpg ? "" : "disabled"}>
          ★${star + 1} 단련 (${owned}/${upgCost.reqItems} · 🪙${upgCost.reqGold.toLocaleString()})
        </button>`;
      } else {
        btnHtml = `<button class="gold-btn small" disabled>★★★★★ 최대 단련 완료</button>`;
      }

      const card = document.createElement("div");
      card.className = `codex-card ${isReg ? "registered" : ""} ${canAct ? "can-register" : ""}`;
      card.innerHTML = `
        <div class="item-card-top">
          <div class="item-emoji">${item.emoji}</div>
          <div>
            <div class="item-title">${item.name}</div>
            <div class="codex-star-row">
              <span class="codex-stars ${star === CODEX_STAR_MAX ? "max" : ""}">${starStr}</span>
              ${star > 0 ? `<span class="codex-mult-pill">${mult.toFixed(2)}x</span>` : ""}
            </div>
            <div class="item-desc">${item.desc}</div>
            <div class="item-stat-highlight">영구 효과: ${effectLabel}</div>
          </div>
        </div>
        <div class="codex-meta">
          <span>획득처: ${item.stageLabel}</span>
          <span>${metaOwnedHtml}</span>
        </div>
        ${btnHtml}
      `;

      if (canAct) {
        card.querySelector("button").addEventListener("click", () => {
          if (actionType === "register") this.game.registerCodexItem(item.id);
          else if (actionType === "upgrade") this.game.upgradeCodexStar(item.id);
          this.renderCodexModal();
        });
      }
      this.el.codexList.appendChild(card);
    }
  }

  renderInnModal() {
    const st = this.game.state;
    this.el.innPotionList.innerHTML = "";
    for (const pot of INN_SHOP.potions) {
      const canBuy = st.gold >= pot.priceGold;
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <div class="item-card-top">
          <div class="item-emoji">${pot.emoji}</div>
          <div>
            <div class="item-title">${pot.name}</div>
            <div class="item-desc">${pot.desc}</div>
          </div>
        </div>
        <button class="gold-btn" ${canBuy ? "" : "disabled"}>보급 구매 (🪙 ${pot.priceGold.toLocaleString()})</button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        this.game.buyInnPotion(pot);
        this.renderInnModal();
      });
      this.el.innPotionList.appendChild(card);
    }

    this.el.innFoodList.innerHTML = "";
    for (const food of INN_SHOP.foods) {
      const canBuy = st.gold >= food.priceGold;
      const remain = Math.ceil(st.activeBuffs[food.id] || 0);
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <div class="item-card-top">
          <div class="item-emoji">${food.emoji}</div>
          <div>
            <div class="item-title">${food.name}</div>
            <div class="item-desc">${food.desc}</div>
            <div class="item-stat-highlight">${food.statText} ${remain > 0 ? `(남은 ${remain}초)` : ""}</div>
          </div>
        </div>
        <button class="gold-btn" ${canBuy ? "" : "disabled"}>
          ${remain > 0 ? "시간 연장 구매" : "주문 및 즉시 시식"} (🪙 ${food.priceGold.toLocaleString()})
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        this.game.buyInnFood(food);
        this.renderInnModal();
      });
      this.el.innFoodList.appendChild(card);
    }
  }

  renderDungeonModal() {
    const st = this.game.state;
    const isTowerTab = this.dungeonTab === "tower";
    if (this.el.dtabPanelVault) this.el.dtabPanelVault.classList.toggle("hidden", isTowerTab);
    if (this.el.dtabPanelTower) this.el.dtabPanelTower.classList.toggle("hidden", !isTowerTab);

    // 탭 1: 일일 던전
    this.el.modalDungeonTickets.textContent = `${st.dungeonTickets} / ${DAILY_DUNGEON.dailyMaxTickets}회`;
    this.el.modalDungeonBest.textContent = (st.dungeonBestGold || 0).toLocaleString();
    this.el.btnEnterDungeon.disabled = st.dungeonTickets <= 0 || this.game.inDungeon || this.game.inTower;

    if (this.el.btnRefillTicket) {
      const today = this.game.getTodayDateStr ? this.game.getTodayDateStr() : "";
      if (st.dungeonExtraDate === today) {
        this.el.btnRefillTicket.textContent = "오늘 추가 교환 완료 (내일 초기화)";
        this.el.btnRefillTicket.disabled = true;
      } else if ((st.dungeonTickets || 0) >= 5) {
        this.el.btnRefillTicket.textContent = "입장권 최대 보유 (5장)";
        this.el.btnRefillTicket.disabled = true;
      } else {
        this.el.btnRefillTicket.textContent = "추가 열쇠 교환 (🔥 혼불 15 · 일 1회)";
        this.el.btnRefillTicket.disabled = (st.soul || 0) < 15;
      }
    }

    // 탭 2: 마이산 천지 봉인탑 대시보드
    if (isTowerTab && this.el.towerDashboardPanel && this.game.towerAndEventSystem) {
      const ts = this.game.towerAndEventSystem;
      const maxCleared = st.tower?.maxClearedFloor || 0;
      const nextFloor = ts.getNextChallengeFloor();
      const nextDef = getTowerFloorDef(nextFloor);
      const passive = getTowerPassiveBonuses(st);
      const next5Floor = Math.ceil(nextFloor / 5) * 5;
      const next5Reward = getTowerFirstClearRewards(next5Floor);
      const canSweep = ts.canDailySweep();
      const sweepRew = maxCleared >= 1 ? getTowerDailySweepRewards(maxCleared) : null;

      this.el.towerDashboardPanel.innerHTML = `
        <div class="tower-hero-summary">
          <div class="tower-top-row">
            <div>
              <div class="item-title" style="font-size:15px;color:#FFD166;">🗼 마이산 천지 봉인탑 · 최고 돌파 ${maxCleared}층</div>
              <div class="item-desc">다음 도전: <strong>제 ${nextFloor} 층</strong> (권장 명중 ${nextDef.recAccuracy} · 층주: ${nextDef.boss.name})</div>
            </div>
            <label class="equip-chk-label">
              <input type="checkbox" id="chk-modal-tower-auto" ${st.tower?.autoClimb ? "checked" : ""} />
              연속 등반 자동 진행
            </label>
          </div>
          <div class="tower-passive-grid">
            <div class="tower-passive-chip"><span>영구 공격력</span><strong>+${passive.atk}</strong></div>
            <div class="tower-passive-chip"><span>영구 명중</span><strong>+${passive.accuracy}</strong></div>
            <div class="tower-passive-chip"><span>영구 최대체력</span><strong>+${passive.maxHp}</strong></div>
            <div class="tower-passive-chip"><span>수괴 추가피해</span><strong>+${Math.round(passive.bossDmgMult * 100)}%</strong></div>
          </div>
          <div class="tower-milestone-box">
            <strong>🎖️ 다음 특별 층주 보상 (제 ${next5Floor} 층 최초 돌파):</strong>
            금척 마패 인장 +${next5Reward.seals} · 📦 ${next5Reward.rewardBoxRarity === "legendary" ? "전설 확정 천명 무구함" : "영웅 확정 고원 무구함"} · 🪙 ${next5Reward.gold.toLocaleString()} · 🔥 ${next5Reward.soul} · 💎 ${next5Reward.stones}
          </div>
          <div class="tower-action-bar">
            <button id="btn-enter-tower" class="gold-btn large" ${this.game.inTower || this.game.inDungeon ? "disabled" : ""}>
              🗼 제 ${nextFloor} 층 등반 출두!
            </button>
            <button id="btn-sweep-tower" class="sub-btn" ${canSweep ? "" : "disabled"}>
              ${maxCleared < 1
                ? "⚡ 일일 소탕 (1층 돌파 후 해금)"
                : canSweep
                  ? `⚡ 일일 봉인 소탕 (🪙${sweepRew.gold.toLocaleString()} · 🔥${sweepRew.soul} · 💎${sweepRew.stones})`
                  : "⚡ 오늘 봉인 소탕 완료"}
            </button>
          </div>
        </div>
      `;

      document.getElementById("chk-modal-tower-auto")?.addEventListener("change", (e) => {
        st.tower.autoClimb = e.target.checked;
        if (this.el.chkTowerAutoNext) this.el.chkTowerAutoNext.checked = e.target.checked;
        this.game.saveGame();
      });
      document.getElementById("btn-enter-tower")?.addEventListener("click", () => {
        if (ts.enterFloor(nextFloor, true)) {
          this.closeModal();
        }
      });
      document.getElementById("btn-sweep-tower")?.addEventListener("click", () => {
        if (ts.sweepDailyTower()) {
          this.renderDungeonModal();
        }
      });
    }
  }

  renderEventModal(isPeriodic = false) {
    const ts = this.game.towerAndEventSystem;
    if (!ts) return;

    const isMailTab = this.eventTab === "mail";
    // 주기적 0.45초 갱신 중 쿠폰 입력창 포커스/텍스트 유실 방지
    if (isPeriodic && isMailTab) return;

    if (this.el.etabPanelAttendance) this.el.etabPanelAttendance.classList.toggle("hidden", isMailTab);
    if (this.el.etabPanelMail) this.el.etabPanelMail.classList.toggle("hidden", !isMailTab);

    if (!isMailTab && this.el.etabPanelAttendance) {
      const att = ts.getAttendanceStatus();
      const cycleBadge = att.cycle === 1 ? "1회차 · 신임 어사 특별 보급" : `${att.cycle}회차 · 주간 순환 보급`;

      const cardsHtml = att.table.map((row) => {
        const isClaimed = row.day <= att.claimedCount;
        const isReady = att.canClaim && row.day === att.nextDay;
        return `
          <div class="att-day-card ${row.day === 7 ? "day-7" : ""} ${isClaimed ? "claimed" : ""} ${isReady ? "ready" : ""}">
            ${isClaimed ? `<span class="att-stamp">수령 완료</span>` : isReady ? `<span class="att-stamp" style="color:#FFD166;border-color:#FFD166;">오늘 보급!</span>` : ""}
            <div class="att-day-badge">${row.day}일차</div>
            <div class="att-day-icon">${row.icon}</div>
            <div class="att-day-title">${row.title}</div>
            <div class="att-day-desc">${row.desc}</div>
          </div>
        `;
      }).join("");

      this.el.etabPanelAttendance.innerHTML = `
        <div class="attendance-header-bar">
          <div>
            <div class="item-title" style="color:#FFD166;">📅 ${cycleBadge}</div>
            <div class="item-desc">현재 ${att.claimedCount} / 7일 출석 완료 · 7일차 완료 후 다음 주간 보급이 계속 순환됩니다.</div>
          </div>
          <button id="btn-claim-attendance" class="gold-btn" ${att.canClaim ? "" : "disabled"}>
            ${att.canClaim ? `✅ ${att.nextDay}일차 출석 보급 수령` : "✓ 오늘 출석 완료"}
          </button>
        </div>
        <div class="attendance-grid">${cardsHtml}</div>
      `;

      document.getElementById("btn-claim-attendance")?.addEventListener("click", () => {
        if (ts.claimAttendance()) {
          this.renderEventModal(false);
        }
      });
    } else if (isMailTab && this.el.etabPanelMail) {
      const mails = ts.getMailsWithStatus();
      const unclaimedCount = mails.filter((m) => !m.claimed).length;

      const mailCardsHtml = mails.map((m) => `
        <div class="mail-card ${m.claimed ? "claimed" : ""}">
          <div>
            <div class="item-title">${m.title}</div>
            <div class="item-desc">${m.body}</div>
            <div class="item-stat-highlight" style="margin-top:4px;">보급품: ${m.rewardText}</div>
          </div>
          <button class="gold-btn small" data-claim-mail="${m.id}" ${m.claimed ? "disabled" : ""}>
            ${m.claimed ? "수령 완료" : "수령"}
          </button>
        </div>
      `).join("");

      this.el.etabPanelMail.innerHTML = `
        <div class="coupon-input-card">
          <div class="item-title" style="color:#FFD166;">🔐 야행청 암행 밀서 (쿠폰 코드 입력)</div>
          <div class="item-desc">오픈 기념 밀서 코드(예: EOSA2026, JINANHERO, MAISAN50, COFFEEBREW)를 입력해 군자금과 특식을 수령하세요.</div>
          <div class="coupon-form-row">
            <input id="input-coupon-code" class="coupon-code-input" type="text" maxlength="24" placeholder="밀서 코드 입력 (예: EOSA2026)" />
            <button id="btn-submit-coupon" class="gold-btn">밀서 해독</button>
          </div>
        </div>
        <div class="mail-list-header">
          <strong style="font-size:13px;color:#f8fafc;">✉️ 야행청 전령 서신함 (미수령 ${unclaimedCount}통)</strong>
          <button id="btn-claim-all-mails" class="gold-btn small" ${unclaimedCount > 0 ? "" : "disabled"}>전체 수령</button>
        </div>
        <div class="mail-list-wrap">${mailCardsHtml}</div>
      `;

      const inputEl = document.getElementById("input-coupon-code");
      const submitCoupon = () => {
        const res = ts.redeemCoupon(inputEl?.value || "");
        if (res.ok && inputEl) {
          inputEl.value = "";
        }
      };
      document.getElementById("btn-submit-coupon")?.addEventListener("click", submitCoupon);
      inputEl?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") submitCoupon();
      });

      document.getElementById("btn-claim-all-mails")?.addEventListener("click", () => {
        if (ts.claimAllMails() > 0) {
          this.renderEventModal(false);
        }
      });

      this.el.etabPanelMail.querySelectorAll("[data-claim-mail]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (ts.claimMail(btn.dataset.claimMail)) {
            this.renderEventModal(false);
          }
        });
      });
    }
  }

  /**
   * 매 프레임(또는 주기적) 실시간 HUD 업데이트
   */
  updateHUD() {
    const g = this.game;
    const st = g.state;
    const hero = g.hero;
    const stats = hero.stats;

    // 1. 좌측 프로필 및 HP / EXP 바 (Dirty-Check로 불필요한 DOM 리플로우 방지)
    const c = this._hudCache;
    const tierText = stats.tierInfo.badgeText || stats.tierInfo.name;
    if (c.tierText !== tierText) {
      c.tierText = tierText;
      this.el.hudTierBadge.textContent = tierText;
    }
    const lvText = `Lv.${st.level}`;
    if (c.lvText !== lvText) {
      c.lvText = lvText;
      this.el.hudLevel.textContent = lvText;
    }
    const cpText = `전투력 ${stats.combatPower.toLocaleString()}`;
    if (c.cpText !== cpText) {
      c.cpText = cpText;
      this.el.hudCp.textContent = cpText;
    }
    const accText = `명중 ${stats.accuracy}`;
    if (c.accText !== accText) {
      c.accText = accText;
      this.el.hudAcc.textContent = accText;
    }

    const hpPct = Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100));
    const hpWidthStr = `${hpPct.toFixed(1)}%`;
    if (c.hpWidthStr !== hpWidthStr) {
      c.hpWidthStr = hpWidthStr;
      this.el.hudHpFill.style.width = hpWidthStr;
    }
    const hpText = `${Math.ceil(hero.hp).toLocaleString()} / ${hero.maxHp.toLocaleString()}`;
    if (c.hpText !== hpText) {
      c.hpText = hpText;
      this.el.hudHpText.textContent = hpText;
    }

    const reqExp = getExpRequired(st.level);
    const expPct = Math.max(0, Math.min(100, (st.exp / reqExp) * 100));
    const expWidthStr = `${expPct.toFixed(1)}%`;
    if (c.expWidthStr !== expWidthStr) {
      c.expWidthStr = expWidthStr;
      this.el.hudExpFill.style.width = expWidthStr;
    }
    const expText = `EXP ${Math.floor(expPct)}%`;
    if (c.expText !== expText) {
      c.expText = expText;
      this.el.hudExpText.textContent = expText;
    }

    // 2. 중앙 사냥터 vs 마을 거점 / 일일 던전 / 마이산 봉인탑 상단 바 전환
    if (this.el.appRoot) {
      this.el.appRoot.classList.toggle("village-mode-active", Boolean(g.inVillage));
    }
    if (g.inVillage) {
      this.el.normalStageControls.classList.add("hidden");
      this.el.dungeonStageControls.classList.add("hidden");
      if (this.el.towerStageControls) this.el.towerStageControls.classList.add("hidden");
      if (this.el.villageStageControls) this.el.villageStageControls.classList.remove("hidden");
      if (this.el.villageHubBanner) this.el.villageHubBanner.classList.remove("hidden");
      this.el.bossPanel.classList.add("hidden");
      if (this.el.btnQuickDeploy) {
        const lastSt = STAGES[st.stageIndex] || STAGES[0];
        const code = lastSt.displayCode || lastSt.id;
        const quickTxt = `⚡ 바로 출정 (${code})`;
        if (c.quickDeployText !== quickTxt) {
          c.quickDeployText = quickTxt;
          this.el.btnQuickDeploy.textContent = quickTxt;
        }
      }
    } else if (g.inTower && g.towerAndEventSystem) {
      if (this.el.villageStageControls) this.el.villageStageControls.classList.add("hidden");
      if (this.el.villageHubBanner) this.el.villageHubBanner.classList.add("hidden");
      const ts = g.towerAndEventSystem;
      this.el.normalStageControls.classList.add("hidden");
      this.el.dungeonStageControls.classList.add("hidden");
      if (this.el.towerStageControls) this.el.towerStageControls.classList.remove("hidden");
      this.el.bossPanel.classList.add("hidden");

      const fTitle = `🗼 봉인탑 제 ${ts.currentFloor}층 (권장 명중 ${ts.floorDef?.recAccuracy || 105})`;
      if (c.towerTitle !== fTitle && this.el.towerFloorTitle) {
        c.towerTitle = fTitle;
        this.el.towerFloorTitle.textContent = fTitle;
      }
      if (this.el.towerTimerText) {
        this.el.towerTimerText.textContent = `${Math.max(0, ts.timer).toFixed(1)}초`;
      }
      if (this.el.towerProgressText) {
        this.el.towerProgressText.textContent = ts.pendingNextFloorTimer > 0
          ? `⚡ 제 ${ts.pendingNextFloor}층 이동 중...`
          : ts.bossSpawned
            ? "👹 층주 교전 중!"
            : `수호 괴이 ${ts.kills}/${TOWER_GUARDIAN_GOAL}`;
      }
      if (this.el.chkTowerAutoNext && this.el.chkTowerAutoNext.checked !== Boolean(st.tower?.autoClimb)) {
        this.el.chkTowerAutoNext.checked = Boolean(st.tower?.autoClimb);
      }
    } else if (g.inDungeon) {
      if (this.el.villageStageControls) this.el.villageStageControls.classList.add("hidden");
      if (this.el.villageHubBanner) this.el.villageHubBanner.classList.add("hidden");
      this.el.normalStageControls.classList.add("hidden");
      this.el.dungeonStageControls.classList.remove("hidden");
      if (this.el.towerStageControls) this.el.towerStageControls.classList.add("hidden");
      this.el.bossPanel.classList.add("hidden");
      this.el.dungeonTimerText.textContent = `${Math.max(0, g.dungeonTimer).toFixed(1)}초`;
      this.el.dungeonGoldText.textContent = `+${g.dungeonEarnedGold.toLocaleString()} 엽전`;
    } else {
      if (this.el.villageStageControls) this.el.villageStageControls.classList.add("hidden");
      if (this.el.villageHubBanner) this.el.villageHubBanner.classList.add("hidden");
      this.el.normalStageControls.classList.remove("hidden");
      this.el.dungeonStageControls.classList.add("hidden");
      if (this.el.towerStageControls) this.el.towerStageControls.classList.add("hidden");
      this.el.bossPanel.classList.remove("hidden");

      const stage = STAGES[st.stageIndex] || STAGES[0];
      if (Number(this.el.stageSelect.value) !== st.stageIndex) {
        this.el.stageSelect.value = String(st.stageIndex);
      }
      if (c.stageIdxLore !== st.stageIndex) {
        c.stageIdxLore = st.stageIndex;
        if (this.el.stageChapterLabel) {
          this.el.stageChapterLabel.textContent = stage.chapter || "진안고원 순찰";
        }
        if (this.el.stageLoreStrip) {
          this.el.stageLoreStrip.textContent = `📍 ${stage.regionTitle || "진안고원"} — ${stage.loreSummary || ""}`;
        }
      }

      const accDiff = stats.accuracy - stage.recAccuracy;
      if (accDiff >= 0) {
        this.el.stageAccStatus.className = "acc-status-tag ok";
        this.el.stageAccStatus.textContent = `권장 명중 ${stage.recAccuracy} (쾌적)`;
      } else if (accDiff >= -14) {
        this.el.stageAccStatus.className = "acc-status-tag warn";
        this.el.stageAccStatus.textContent = `권장 명중 ${stage.recAccuracy} (다소 빗나감)`;
      } else {
        this.el.stageAccStatus.className = "acc-status-tag danger";
        this.el.stageAccStatus.textContent = `권장 명중 ${stage.recAccuracy} (명중 부족!)`;
      }
    }

    // 3. 재화, 카메라 시야 줌 배율 표시 및 분당 효율 지표 (Dirty-Check + 500ms 스로틀링)
    const goldText = st.gold.toLocaleString();
    if (c.goldText !== goldText) {
      c.goldText = goldText;
      this.el.hudGold.textContent = goldText;
    }
    const soulText = st.soul.toLocaleString();
    if (c.soulText !== soulText) {
      c.soulText = soulText;
      this.el.hudSoul.textContent = soulText;
    }
    if (this.el.btnZoomToggle && g.camera && g.camera.targetZoom) {
      const zoomText = `🔍 시야: ${Number(g.camera.targetZoom.toFixed(2))}x`;
      if (c.zoomText !== zoomText) {
        c.zoomText = zoomText;
        this.el.btnZoomToggle.textContent = zoomText;
      }
    }

    const nowMs = performance.now();
    if (nowMs - this._lastEffUpdateMs >= 500) {
      this._lastEffUpdateMs = nowMs;
      const { goldPerMin, potPerMin } = g.getPerMinuteRates();
      const gpmText = Math.round(goldPerMin).toLocaleString();
      if (c.gpmText !== gpmText) {
        c.gpmText = gpmText;
        this.el.effGoldMin.textContent = gpmText;
      }
      const ppmText = potPerMin.toFixed(1);
      if (c.ppmText !== ppmText) {
        c.ppmText = ppmText;
        this.el.effPotMin.textContent = ppmText;
      }

      const potCostPerMin = potPerMin * 12; // 물약 1병 약 12엽전 기준 수지타산 비교
      const isGood = goldPerMin >= potCostPerMin * 1.5 || potPerMin < 0.5;
      if (c.effGood !== isGood) {
        c.effGood = isGood;
        this.el.effVerdict.className = isGood ? "eff-verdict good" : "eff-verdict bad";
        this.el.effVerdict.textContent = isGood ? "흑자 사냥" : "물약 과소모";
      }
    }

    // 4. 보스 소환 게이지 및 보스 교전 시 중복 체력바 일원화 (#cinema-boss-hud만 노출)
    const isBossFighting = Boolean(!g.inDungeon && g.activeBoss && !g.activeBoss.dead);
    if (this.el.appRoot) {
      this.el.appRoot.classList.toggle("boss-fight-active", isBossFighting);
    }

    if (!g.inDungeon && !g.inTower) {
      if (isBossFighting) {
        this.el.bossPanel.classList.add("hidden");
      } else {
        this.el.bossPanel.classList.remove("hidden");
        this.el.bossGaugeBox.classList.remove("hidden");
        this.el.bossActiveBox.classList.add("hidden");
        const kills = Math.min(WORLD_CONFIG.bossSummonKills, g.stageBossKills);
        this.el.bossKillCount.textContent = `${kills} / ${WORLD_CONFIG.bossSummonKills}`;
        this.el.bossGaugeFill.style.width = `${(kills / WORLD_CONFIG.bossSummonKills) * 100}%`;
        const ready = kills >= WORLD_CONFIG.bossSummonKills;
        this.el.btnSummonBoss.disabled = !ready;
        this.el.btnSummonBoss.classList.toggle("ready", ready);
        this.el.btnSummonBoss.textContent = ready ? "보스 소환!" : "보스 소환";
      }
    }

    // 5. 활성 주막 음식 버프 표시
    this.renderBuffChips(st.activeBuffs);

    // 6. 우측 메뉴 알림 배지 ([장비·강화], [마패·수호령], [도감], [봉인탑 소탕], [보급·밀서]) 및 접힘 시 통합 알림 점
    const hasEquipAlert = g.equipmentSystem ? g.equipmentSystem.hasAnySlotEnhanceable() : false;
    this.el.equipBadge.classList.toggle("hidden", !hasEquipAlert);

    const hasGuardianAlert = g.guardianSystem ? g.guardianSystem.hasMenuNotification() : false;
    this.el.guardianBadge.classList.toggle("hidden", !hasGuardianAlert);
    const hasUpgradeAlert = false;
    this.el.upgradeBadge.classList.toggle("hidden", !hasUpgradeAlert);

    const hasCodexReady = CODEX_ITEMS.some((item, idx) => {
      const owned = st.codexInventory[item.id] || 0;
      if (!st.codexRegistered[item.id]) return owned >= item.reqCount;
      const curStar = Math.max(1, Number(st.codexStars?.[item.id]) || 1);
      if (curStar >= CODEX_STAR_MAX) return false;
      const upgCost = getCodexStarUpgradeCost(item, idx, curStar);
      return owned >= upgCost.reqItems && st.gold >= upgCost.reqGold;
    });
    this.el.codexBadge.classList.toggle("hidden", !hasCodexReady);
    this.el.dungeonTicketPill.textContent = `${st.dungeonTickets}/${DAILY_DUNGEON.dailyMaxTickets}`;

    const hasSweepAlert = g.towerAndEventSystem ? g.towerAndEventSystem.canDailySweep() : false;
    if (this.el.dungeonSweepDot) {
      this.el.dungeonSweepDot.classList.toggle("hidden", !hasSweepAlert);
    }

    const hasEventAlert = g.towerAndEventSystem ? g.towerAndEventSystem.hasClaimableNotification() : false;
    if (this.el.eventBadge) {
      this.el.eventBadge.classList.toggle("hidden", !hasEventAlert);
    }

    if (this.el.rightMenuFoldDot && this.el.rightMenu) {
      const isCollapsed = this.el.rightMenu.classList.contains("collapsed");
      const anyAlert = hasEquipAlert || hasGuardianAlert || hasUpgradeAlert || hasCodexReady || hasSweepAlert || hasEventAlert;
      this.el.rightMenuFoldDot.classList.toggle("hidden", !(isCollapsed && anyAlert));
    }

    // 7. 하단 독: 물약(고갈 시 붉은 점멸 + 보충! 배지) / 스킬 쿨타임 / 마패 게이지
    const isPotionEmpty = st.potions <= 0;
    this.el.potionCount.textContent = `x${st.potions}`;
    this.el.btnUsePotion.classList.toggle("potion-empty", isPotionEmpty);
    if (this.potionRefillBadge) {
      this.potionRefillBadge.classList.toggle("hidden", !isPotionEmpty);
    }
    const potCdPct = (hero.potionCooldown / WORLD_CONFIG.potionCooldownSec) * 100;
    this.el.potionCdOverlay.style.height = `${Math.max(0, Math.min(100, potCdPct))}%`;

    this.updateSkillCooldownUI("crescent", 5.0);
    this.updateSkillCooldownUI("talisman", 8.0);
    this.updateSkillCooldownUI("thunder", 12.0);

    if (hero.isFever) {
      const fPct = (hero.feverTimer / HERO_CONFIG.mapaeSystem.feverDurationSec) * 100;
      this.el.ultFillBg.style.height = `${fPct}%`;
      this.el.ultGaugeText.textContent = `${hero.feverTimer.toFixed(1)}s`;
      this.el.btnUltMapae.classList.remove("ready");
      this.el.btnUltMapae.classList.add("fever");
    } else {
      const gPct = Math.floor((hero.mapaeGauge / HERO_CONFIG.mapaeSystem.maxGauge) * 100);
      this.el.ultFillBg.style.height = `${gPct}%`;
      this.el.ultGaugeText.textContent = `${gPct}%`;
      this.el.btnUltMapae.classList.remove("fever");
      this.el.btnUltMapae.classList.toggle("ready", gPct >= 100);
    }
  }

  updateSkillCooldownUI(skillId, maxCd) {
    const rem = this.game.hero.skillCooldowns[skillId] || 0;
    const cdReduce = Math.min(0.35, Number(this.game.hero.stats?.skillCdMult) || 0);
    const effectiveMaxCd = Math.max(0.8, maxCd * (1 - cdReduce));
    const overlay = document.getElementById(`cd-${skillId}`);
    const txt = document.getElementById(`cd-text-${skillId}`);
    if (!overlay || !txt) return;
    if (rem > 0.05) {
      overlay.style.height = `${Math.min(100, (rem / effectiveMaxCd) * 100)}%`;
      txt.classList.remove("hidden");
      txt.textContent = rem.toFixed(1);
    } else {
      overlay.style.height = "0%";
      txt.classList.add("hidden");
    }
  }

  renderBuffChips(activeBuffs) {
    const activeList = INN_SHOP.foods.filter((f) => (activeBuffs[f.id] || 0) > 0.2);
    const sig = activeList.map((f) => `${f.id}:${Math.ceil(activeBuffs[f.id])}`).join("|");
    if (this._hudCache.buffSig === sig) return;
    this._hudCache.buffSig = sig;

    if (activeList.length === 0) {
      if (this.el.activeBuffsBar.innerHTML !== "") this.el.activeBuffsBar.innerHTML = "";
      return;
    }
    this.el.activeBuffsBar.innerHTML = activeList
      .map((f) => {
        const sec = Math.ceil(activeBuffs[f.id]);
        const mm = String(Math.floor(sec / 60)).padStart(2, "0");
        const ss = String(sec % 60).padStart(2, "0");
        return `<div class="buff-chip">${f.emoji} <span>${f.name.split(" ")[1] || f.name}</span> <strong>${mm}:${ss}</strong></div>`;
      })
      .join("");
  }
}
