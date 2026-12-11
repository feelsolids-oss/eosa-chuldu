/**
 * 보스 상단 전용 2중 체력바(흰색 잔상 + 패턴 예고 배지) & 어사출두 0.85초 대각선 슬래시 컷인 연출 시스템
 * - pointer-events: none; z-index: 450; 고정으로 사냥 조작 및 모달 클릭을 전혀 방해하지 않음
 */

const CUTIN_DURATION_SEC = 0.85;
const BOSS_ENTRANCE_DURATION_SEC = 1.25;

const PATTERN_NAMES = {
  ssireum_charge: "들배지기 돌진",
  fox_illusion: "백년 둔갑 분신술",
  imugi_poison_mist: "수몰 독안개 장판",
  satto_seal_drop: "수탈 관인 낙하",
  king_pagoda_thunder: "천지 돌탑 · 금척 뇌전"
};

export class BattleCinemaSystem {
  constructor(game) {
    this.game = game;

    // 보스 2중 체력바 잔상 추적 상태
    this.trackedBossUid = null;
    this.ghostHpPct = 100;
    this.lastActualPct = 100;
    this.ghostHoldTimer = 0;

    // 어사출두 0.85초 대각선 컷인 타이머
    this.cutInTimer = 0;
    this.cutInGuardianId = "guardian_hipmang";

    // 보스 등장 컷인 상태 (상하 레터박스 + 수괴 경고 기세 띠)
    this.bossEntranceTimer = 0;
    this.bossEntranceData = null;

    this.mountDom();
  }

  mountDom() {
    const root = document.getElementById("app-root") || document.body;

    // 1. 상단 HUD 아래 중앙 고정 보스 전용 2중 체력바 컨테이너
    let bossWrap = document.getElementById("cinema-boss-hud");
    if (!bossWrap) {
      bossWrap = document.createElement("div");
      bossWrap.id = "cinema-boss-hud";
      bossWrap.className = "cinema-boss-hud hidden";
      bossWrap.innerHTML = `
        <div class="cinema-boss-top-row">
          <div class="cinema-boss-title-group">
            <span class="cinema-boss-tag">[관문 수괴]</span>
            <strong id="cinema-boss-name" class="cinema-boss-name">외다리 씨름꾼 도깨비</strong>
            <span id="cinema-boss-timer" class="cinema-boss-timer">55.0s</span>
          </div>
          <span id="cinema-boss-pattern-badge" class="cinema-pattern-badge calm">전투 개시</span>
        </div>
        <div class="cinema-dual-hp-track">
          <div id="cinema-boss-hp-ghost" class="cinema-boss-hp-ghost" style="width: 100%"></div>
          <div id="cinema-boss-hp-fill" class="cinema-boss-hp-fill" style="width: 100%"></div>
          <span id="cinema-boss-hp-label" class="cinema-boss-hp-label">3,200 / 3,200 (100.0%)</span>
        </div>
      `;
      root.appendChild(bossWrap);
    }

    // 2. 어사출두 0.85초 대각선 슬래시 컷인 오버레이
    let cutInWrap = document.getElementById("cinema-chuldu-cutin");
    if (!cutInWrap) {
      cutInWrap = document.createElement("div");
      cutInWrap.id = "cinema-chuldu-cutin";
      cutInWrap.className = "cinema-chuldu-cutin hidden";
      cutInWrap.innerHTML = `
        <canvas id="cinema-cutin-canvas" width="920" height="240"></canvas>
      `;
      root.appendChild(cutInWrap);
    }

    // 3. 보스 등장 시네마틱 컷인 오버레이 (상·하단 레터박스 + 중앙 기세 띠)
    let bossEntWrap = document.getElementById("cinema-boss-entrance");
    if (!bossEntWrap) {
      bossEntWrap = document.createElement("div");
      bossEntWrap.id = "cinema-boss-entrance";
      bossEntWrap.className = "cinema-boss-entrance hidden";
      bossEntWrap.innerHTML = `
        <div class="cinema-letterbox-bar top"></div>
        <div class="cinema-boss-entrance-band">
          <canvas id="cinema-boss-entrance-canvas" width="960" height="200"></canvas>
        </div>
        <div class="cinema-letterbox-bar bottom"></div>
      `;
      root.appendChild(bossEntWrap);
    }

    this.el = {
      bossWrap,
      bossName: document.getElementById("cinema-boss-name"),
      bossTimer: document.getElementById("cinema-boss-timer"),
      patternBadge: document.getElementById("cinema-boss-pattern-badge"),
      hpGhost: document.getElementById("cinema-boss-hp-ghost"),
      hpFill: document.getElementById("cinema-boss-hp-fill"),
      hpLabel: document.getElementById("cinema-boss-hp-label"),
      cutInWrap,
      cutInCanvas: document.getElementById("cinema-cutin-canvas"),
      bossEntWrap,
      bossEntCanvas: document.getElementById("cinema-boss-entrance-canvas")
    };
  }

  hideBossHudImmediate() {
    this.trackedBossUid = null;
    if (this.el && this.el.bossWrap) {
      this.el.bossWrap.classList.add("hidden");
    }
  }

  /**
   * 암행어사 출두야! 발동 시 주인공 action 포즈 + 현재 장착 수호령(힙망/효비) 0.85초 대각선 슬래시 컷인 트리거
   */
  triggerChulduCutIn() {
    if (this.game.state?.fxEnabled === false || this.game.combat?.suppressVfx) return;
    this.cutInTimer = CUTIN_DURATION_SEC;
    if (this.game.guardianSystem) {
      this.cutInGuardianId = this.game.guardianSystem.getEquippedSpec().id;
    } else {
      this.cutInGuardianId = "guardian_hipmang";
    }
    if (this.el && this.el.cutInWrap) {
      this.el.cutInWrap.classList.remove("hidden");
    }
  }

  /**
   * 관문 수괴 / 봉인탑 층주 등장 컷인 연출 (0.28초 임팩트 히트스톱 + 상·하단 레터박스 + 경고 기세 띠)
   */
  triggerBossEntrance(boss, opts = {}) {
    if (!boss) return;
    if (this.game.audioSystem) {
      this.game.audioSystem.playBossEntrance();
    }
    if (this.game.state?.fxEnabled === false || this.game.combat?.suppressVfx) return;

    const patternLabel = PATTERN_NAMES[boss.pattern] || "강력한 수괴 패턴";
    this.bossEntranceData = {
      id: boss.id,
      name: boss.name || "관문 수괴",
      titleTag: opts.titleTag || (opts.isTower ? `마이산 봉인탑 · 제 ${opts.floor || 1} 층주 강림` : (boss.titleTag || "관문 수괴 출현")),
      warning: opts.warning || `⚠️ 위험 경고 · [${patternLabel}] 기믹 주의!`,
      accent: boss.accent || "#FF4D6D"
    };
    this.bossEntranceTimer = BOSS_ENTRANCE_DURATION_SEC;

    // 전투 템포를 해치지 않는 0.28초 임팩트 히트스톱 + 묵직한 방향성 지면 흔들림
    if (this.game.combat) {
      this.game.combat.hitstopTimer = Math.max(this.game.combat.hitstopTimer, 0.28);
      this.game.combat.addCameraShake(10.0, 0.34, { dirX: 0, dirY: 1 });
    }
    if (this.el && this.el.bossEntWrap) {
      this.el.bossEntWrap.classList.remove("hidden");
    }
  }

  update(dt) {
    this.updateBossDualHpBar(dt);
    this.updateChulduCutIn(dt);
    this.updateBossEntranceCutIn(dt);
  }

  updateBossDualHpBar(dt) {
    const g = this.game;
    const boss = (!g.inDungeon && !g.isPausedInTitle && g.activeBoss && !g.activeBoss.dead && g.activeBoss.hp > 0)
      ? g.activeBoss
      : null;

    if (!boss) {
      if (this.el.bossWrap && !this.el.bossWrap.classList.contains("hidden")) {
        this.hideBossHudImmediate();
      }
      return;
    }

    this.el.bossWrap.classList.remove("hidden");

    const actualPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));

    // 신규 보스 소환 시 잔상 초기화
    if (this.trackedBossUid !== boss.uid) {
      this.trackedBossUid = boss.uid;
      this.ghostHpPct = actualPct;
      this.lastActualPct = actualPct;
      this.ghostHoldTimer = 0;
    }

    // 피격 시 흰색 잔상을 0.18초 유지한 뒤 부드럽게 추격 감소
    if (actualPct < this.lastActualPct - 0.05) {
      this.ghostHoldTimer = 0.18;
    }
    this.lastActualPct = actualPct;

    if (this.ghostHoldTimer > 0) {
      this.ghostHoldTimer = Math.max(0, this.ghostHoldTimer - dt);
    } else if (this.ghostHpPct > actualPct) {
      this.ghostHpPct = Math.max(actualPct, this.ghostHpPct - 62 * dt);
    } else {
      this.ghostHpPct = actualPct;
    }

    this.el.bossName.textContent = boss.name;
    this.el.bossTimer.textContent = `⏳ ${Math.max(0, boss.bossLifeTimer).toFixed(1)}s`;
    this.el.hpFill.style.width = `${actualPct.toFixed(2)}%`;
    this.el.hpGhost.style.width = `${this.ghostHpPct.toFixed(2)}%`;
    this.el.hpLabel.textContent =
      `${Math.ceil(boss.hp).toLocaleString()} / ${boss.maxHp.toLocaleString()} (${actualPct.toFixed(1)}%)`;

    // 보스 패턴 예고 및 상태 배지 실시간 갱신
    const badgeInfo = this.resolveBossPatternBadge(boss);
    this.el.patternBadge.className = `cinema-pattern-badge ${badgeInfo.tone}`;
    this.el.patternBadge.textContent = badgeInfo.text;
  }

  resolveBossPatternBadge(boss) {
    if (boss.stunTimer > 0) {
      return { tone: "stun", text: `⚡ 기절 무력화 (${boss.stunTimer.toFixed(1)}s)` };
    }
    if (boss.vulnerableTimer > 0) {
      return { tone: "vuln", text: `🎯 균형 상실 · 피해 +30% (${boss.vulnerableTimer.toFixed(1)}s)` };
    }
    if (boss.telegraphTimer > 0 || boss.dashTimer > 0) {
      const pLabel = PATTERN_NAMES[boss.pattern] || "강공격";
      return { tone: "danger", text: `⚠️ ${pLabel} 발동!` };
    }
    if (boss.calloutTimer > 0 && boss.calloutText) {
      return { tone: "danger", text: `🔥 ${boss.calloutText}` };
    }
    if (boss.pattern === "king_pagoda_thunder" && boss.secondaryCooldown <= 1.6) {
      return { tone: "warn", text: `⚠️ 금척의 뇌전 파동 임박 (${Math.max(0.1, boss.secondaryCooldown).toFixed(1)}s)` };
    }
    if (boss.pattern && boss.patternCooldown <= 1.5) {
      const pLabel = PATTERN_NAMES[boss.pattern] || "특수 기믹";
      return { tone: "warn", text: `⚠️ ${pLabel} 예고 (${Math.max(0.1, boss.patternCooldown).toFixed(1)}s)` };
    }
    const pName = PATTERN_NAMES[boss.pattern] || "근접 강타";
    return { tone: "calm", text: `기믹: ${pName} · 회피 ${boss.evasion}` };
  }

  updateChulduCutIn(dt) {
    if (this.cutInTimer <= 0) return;

    this.cutInTimer = Math.max(0, this.cutInTimer - dt);
    if (this.cutInTimer <= 0) {
      if (this.el && this.el.cutInWrap) {
        this.el.cutInWrap.classList.add("hidden");
      }
      return;
    }

    const canvas = this.el.cutInCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // 0.0 -> 1.0 진행률 (0.85초 동안 빠른 진입 -> 감속 슬라이드 -> 슬래시 퇴장)
    const progress = 1 - this.cutInTimer / CUTIN_DURATION_SEC;
    const enterAlpha = progress < 0.14 ? (progress / 0.14) : (progress > 0.80 ? (1 - progress) / 0.20 : 1.0);
    const isHyobi = this.cutInGuardianId === "guardian_hyobi";
    const accentColor = isHyobi ? "#FFD166" : "#38E4AE";

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, enterAlpha));

    // 대각선 평행사변형 컷인 마스크 클리핑
    ctx.beginPath();
    ctx.moveTo(56, 18);
    ctx.lineTo(W - 18, 18);
    ctx.lineTo(W - 56, H - 18);
    ctx.lineTo(18, H - 18);
    ctx.closePath();

    // 배경 다크 그라데이션 채우기
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "rgba(10, 16, 28, 0.96)");
    bgGrad.addColorStop(0.48, isHyobi ? "rgba(92, 42, 14, 0.94)" : "rgba(14, 58, 64, 0.94)");
    bgGrad.addColorStop(1, "rgba(10, 16, 28, 0.96)");
    ctx.fillStyle = bgGrad;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // 고속 질주 스피드라인 연출
    ctx.strokeStyle = isHyobi ? "rgba(255, 209, 102, 0.28)" : "rgba(56, 228, 174, 0.28)";
    for (let i = 0; i < 16; i++) {
      const ly = 24 + i * 13;
      const lx = ((i * 97 + progress * 980) % (W + 260)) - 220;
      ctx.lineWidth = (i % 3) + 1;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 150 + (i % 4) * 35, ly - 8);
      ctx.stroke();
    }

    // 동행 수호령(힙망 또는 효비) 슬라이드 등장 (우측 중경)
    const monSprites = this.game.monsterSpriteBank ? this.game.monsterSpriteBank.sprites : {};
    const heroSprites = this.game.spriteBank ? this.game.spriteBank.sprites : {};
    const petSprite = monSprites[this.cutInGuardianId];

    const slideOffset = (1 - Math.min(1, progress / 0.22)) * 180 - progress * 24;

    if (petSprite) {
      const sc = 195 / Math.max(petSprite.width, petSprite.height);
      const dw = petSprite.width * sc;
      const dh = petSprite.height * sc;
      ctx.save();
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 22;
      ctx.drawImage(petSprite, W * 0.67 - dw * 0.5 - slideOffset * 0.8, H * 0.54 - dh * 0.5, dw, dh);
      ctx.restore();
    }

    // 야행어사 action 포즈 전면 슬라이드 등장 (좌측~중앙)
    if (heroSprites.action) {
      const act = heroSprites.action;
      const sc = 235 / Math.max(act.width, act.height);
      const dw = act.width * sc;
      const dh = act.height * sc;
      ctx.save();
      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 26;
      ctx.drawImage(act, W * 0.26 - dw * 0.5 + slideOffset, H * 0.53 - dh * 0.5, dw, dh);
      ctx.restore();
    }

    // 대각선 섬광 검기 가르기 라인
    const slashX = -120 + progress * (W + 280);
    const slashGrad = ctx.createLinearGradient(slashX - 160, 0, slashX + 80, H);
    slashGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
    slashGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.82)");
    slashGrad.addColorStop(1, "rgba(56, 228, 174, 0)");
    ctx.strokeStyle = slashGrad;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(slashX - 140, H - 10);
    ctx.lineTo(slashX + 140, 10);
    ctx.stroke();

    // 중앙 타이포그래피: 암행어사 출두야!
    ctx.textAlign = "center";
    ctx.font = '800 13px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillStyle = accentColor;
    ctx.fillText(
      isHyobi ? "마패 발동 · 범바위 호랑이 효비 뇌전 포효!" : "마패 발동 · 청염 흑마 힙망 연속 관통 질주!",
      W * 0.49,
      H * 0.34
    );

    ctx.font = '900 38px "Gungsuh", "궁서", "Batang", serif';
    ctx.fillStyle = "#FFD166";
    ctx.shadowColor = "#D94E34";
    ctx.shadowBlur = 16;
    ctx.fillText("암행어사 출두야!", W * 0.49, H * 0.63);

    ctx.restore();

    // 평행사변형 외곽 황금·청염 이중 테두리
    ctx.strokeStyle = "#FFD166";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }

  updateBossEntranceCutIn(dt) {
    if (this.bossEntranceTimer <= 0 || !this.bossEntranceData) return;

    this.bossEntranceTimer = Math.max(0, this.bossEntranceTimer - dt);
    if (this.bossEntranceTimer <= 0 || this.game.combat?.suppressVfx) {
      this.bossEntranceTimer = 0;
      if (this.el && this.el.bossEntWrap) {
        this.el.bossEntWrap.classList.add("hidden");
      }
      return;
    }

    const canvas = this.el.bossEntCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const data = this.bossEntranceData;
    const progress = 1 - this.bossEntranceTimer / BOSS_ENTRANCE_DURATION_SEC;
    const alpha = progress < 0.14 ? (progress / 0.14) : (progress > 0.78 ? (1 - progress) / 0.22 : 1.0);
    const slamX = (1 - Math.min(1, progress / 0.18)) * 140;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    // 수평 기세 띠 배경 그라데이션 (심야 흑요석 + 붉은 살기)
    const bg = ctx.createLinearGradient(0, 0, W, 0);
    bg.addColorStop(0, "rgba(10, 8, 16, 0.08)");
    bg.addColorStop(0.14, "rgba(38, 10, 18, 0.94)");
    bg.addColorStop(0.5, "rgba(68, 14, 24, 0.96)");
    bg.addColorStop(0.86, "rgba(38, 10, 18, 0.94)");
    bg.addColorStop(1, "rgba(10, 8, 16, 0.08)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 20, W, H - 40);

    // 상·하단 붉은·황금 경계 라인
    ctx.fillStyle = "#FF4D6D";
    ctx.fillRect(40, 20, W - 80, 3);
    ctx.fillRect(40, H - 23, W - 80, 3);
    ctx.fillStyle = "rgba(255, 209, 102, 0.75)";
    ctx.fillRect(80, 25, W - 160, 1.5);
    ctx.fillRect(80, H - 27, W - 160, 1.5);

    // 붉은 기세 스피드라인
    ctx.strokeStyle = "rgba(255, 77, 109, 0.26)";
    for (let i = 0; i < 12; i++) {
      const ly = 32 + i * 12;
      const lx = W - ((i * 113 + progress * 920) % (W + 240));
      ctx.lineWidth = (i % 3) + 1;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 160, ly);
      ctx.stroke();
    }

    // 보스 스프라이트 포트레이트 (좌측 슬램 등장)
    const monSprites = this.game.monsterSpriteBank ? this.game.monsterSpriteBank.sprites : {};
    const bSprite = monSprites[data.id];
    if (bSprite) {
      const sc = 162 / Math.max(bSprite.width, bSprite.height);
      const dw = bSprite.width * sc;
      const dh = bSprite.height * sc;
      ctx.save();
      ctx.shadowColor = "#FF4D6D";
      ctx.shadowBlur = 22;
      ctx.drawImage(bSprite, W * 0.21 - dw * 0.5 - slamX, H * 0.50 - dh * 0.5, dw, dh);
      ctx.restore();
    }

    // 보스 칭호 · 이름 · 위험 경고 타이포그래피
    ctx.textAlign = "center";
    const textX = W * 0.56 + slamX * 0.45;

    ctx.font = '800 14px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillStyle = "#FFD166";
    ctx.fillText(`— ${data.titleTag} —`, textX, H * 0.32);

    ctx.font = '900 38px "Gungsuh", "궁서", "Batang", serif';
    ctx.fillStyle = "#FFF5F5";
    ctx.shadowColor = "#D90429";
    ctx.shadowBlur = 18;
    ctx.fillText(data.name, textX, H * 0.59);

    ctx.shadowBlur = 0;
    ctx.font = '800 14px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillStyle = "#FF8FA3";
    ctx.fillText(data.warning, textX, H * 0.78);

    ctx.restore();
  }
}
