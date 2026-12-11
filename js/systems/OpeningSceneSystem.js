import { STAGES, DAILY_DUNGEON } from "../config/gameData.js";
import { JINAN_REGIONS } from "../config/supabaseConfig.js";
import { decodeSaveFromBase64 } from "./CloudRankingSystem.js";

/**
 * 시네마틱 키아트 오프닝 타이틀 + 3막 프롤로그 서막 컷신 + 사냥터 수묵 운무 전환 & 관문 배너 시스템
 */

// .webp 1순위 우선 탐색 -> 없을 경우 .jpg / .png / .jpeg 매끄러운 폴백
const OPENING_BG_CANDIDATES = [
  "./opening_title_bg.webp",
  "./assets/opening_title_bg.webp",
  "./assets/opening/opening_title_bg.webp",
  "./assets/bg/opening_title_bg.webp",
  "./opening_title_bg.jpg",
  "./opening_title_bg.png",
  "./opening_title_bg.jpeg",
  "./assets/opening_title_bg.jpg",
  "./assets/opening_title_bg.png",
  "./assets/opening_title_bg.jpeg",
  "./assets/opening/opening_title_bg.jpg",
  "./assets/opening/opening_title_bg.png",
  "./assets/bg/opening_title_bg.jpg",
  "./assets/bg/opening_title_bg.png"
];

const PROLOGUE_ACTS = [
  {
    actNum: 1,
    heading: "제1막 〈탐관의 수탈과 찢어진 지맥〉",
    text: "“진안고원에 부임한 탐관 흑사또는 백성의 홍삼과 환곡을 남김없이 수탈하고, 끝내 영산 마이산에 봉인된 지맥에까지 손을 대었다.”",
    theme: "crimson"
  },
  {
    actNum: 2,
    heading: "제2막 〈금척을 삼킨 밤안개 결계〉",
    text: "“봉인이 깨진 틈으로 태조의 신물 '금척' 파편을 집어삼킨 대도깨비 왕이 눈을 뜨자, 진안의 밤고개마다 뒤틀린 괴이와 요괴화된 탐관 무리가 들끓기 시작했다.”",
    theme: "thunder"
  },
  {
    actNum: 3,
    heading: "제3막 〈야행어사 출두〉",
    text: "“왕실 비밀 퇴마 기관 '야행청'의 밀명을 받은 어사여. 마패의 신수와 청염 사인검으로 안개 결계를 베어내고 진안고원을 평정하라!”",
    theme: "chuldu"
  }
];

export class OpeningSceneSystem {
  constructor(game, hadExistingSave = false) {
    this.game = game;
    this.hadExistingSave = Boolean(hadExistingSave);

    this.inTitle = true;
    this.inPrologue = false;
    this.isTransitioning = false;
    this.hasExternalBg = false;
    this.fallbackCompositedWithSprites = false;

    this.time = 0;
    this.parallaxTarget = { x: 0, y: 0 };
    this.parallaxCur = { x: 0, y: 0 };

    // 오프닝 실시간 환경 파티클 (하단 밤안개 / 청염 검기 불티 / 마이산·마패 황금 입자)
    this.mistPlumes = [];
    this.cyanEmbers = [];
    this.goldMotes = [];

    // 3막 프롤로그 상태
    this.actIndex = 0;
    this.actTimer = 0;
    this.typedChars = 0;
    this.typeSpeed = 34; // 초당 출력 글자 수
    this.prologueFirstEntry = false;
    this.prologueParticles = [];
    this.lightningFlash = 0;
    this.lightningBolts = [];
    this.slashProgress = 0;

    this.gateBannerTimer = null;

    this.cacheDom();
    this.mountOpeningHopaeUI();
    this.initTitleParticles();
    this.applyFallbackKeyArt(false);
    this.probeExternalOpeningBg();
    this.bindEvents();
    this.refreshTitleSummary();
    this.syncAudioBtnUI();

    // 오프닝 중 뒤쪽 전투 일시 대기 및 오프닝 전용 국악 테마 모드 활성화
    this.game.isPausedInTitle = true;
    if (this.game.audioSystem) {
      this.game.audioSystem.setBgmMode("title", 0.4);
    }
  }

  cacheDom() {
    this.el = {
      openingScreen: document.getElementById("opening-screen"),
      openingBgLayer: document.getElementById("opening-bg-layer"),
      openingFxCanvas: document.getElementById("opening-fx-canvas"),
      btnOpeningBgm: document.getElementById("btn-opening-bgm"),
      btnOpeningStart: document.getElementById("btn-opening-start"),
      openingSaveSummary: document.getElementById("opening-save-summary"),
      btnOpeningPrologue: document.getElementById("btn-opening-prologue"),

      prologueOverlay: document.getElementById("prologue-overlay"),
      prologueCanvas: document.getElementById("prologue-canvas"),
      prologueActPill: document.getElementById("prologue-act-pill"),
      btnPrologueSkip: document.getElementById("btn-prologue-skip"),
      prologueClickStage: document.getElementById("prologue-click-stage"),
      prologueActHeading: document.getElementById("prologue-act-heading"),
      prologueCaptionText: document.getElementById("prologue-caption-text"),
      prologueNextHint: document.getElementById("prologue-next-hint"),
      btnPrologueDepart: document.getElementById("btn-prologue-depart"),

      inkMistTransition: document.getElementById("ink-mist-transition"),
      stageGateBanner: document.getElementById("stage-gate-banner"),
      gateChapterChip: document.getElementById("gate-chapter-chip"),
      gateBannerTitle: document.getElementById("gate-banner-title"),
      gateBannerSub: document.getElementById("gate-banner-sub")
    };
  }

  /**
   * 문서 루트 기준 후보 경로를 JS new Image()로 순차 탐색하여
   * 로드 성공 시 폴백 산 실루엣을 즉시 숨기고 우측 캐릭터 보호(65% center) 커버 비율로 선명하게 렌더링
   */
  probeExternalOpeningBg() {
    let idx = 0;
    const tryNext = () => {
      if (this.hasExternalBg || idx >= OPENING_BG_CANDIDATES.length) return;
      const candidate = OPENING_BG_CANDIDATES[idx++];
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (img.naturalWidth > 64 && img.naturalHeight > 64) {
          this.hasExternalBg = true;
          if (this.el.openingBgLayer) {
            // 폴백 캔버스 배경을 완전히 제거하고 원본 일러스트를 직접 65% center 커버로 표시
            this.el.openingBgLayer.style.backgroundImage = "none";
            this.el.openingBgLayer.innerHTML = "";
            img.className = "opening-keyart-img";
            img.alt = "어사출두 오프닝 키아트";
            img.style.width = "100%";
            img.style.height = "100%";
            img.style.objectFit = "cover";
            img.style.objectPosition = "65% center";
            img.style.display = "block";
            this.el.openingBgLayer.appendChild(img);
          }
        } else {
          tryNext();
        }
      };
      img.onerror = (ev) => {
        if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
        tryNext();
      };
      img.src = candidate;
    };
    tryNext();
  }

  /**
   * 외부 opening_title_bg 파일이 없을 때 즉시 동작하는 16:9 고밀도 시네마틱 키아트 합성기
   * (우측 65% 지점에 야행어사 action 포즈 + 수호령 힙망 + 마패, 좌중단에 마이산 쌍봉과 푸른 불기둥 배치)
   */
  applyFallbackKeyArt(withSprites = false) {
    if (this.hasExternalBg || !this.el.openingBgLayer) return;

    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 900;
    const ctx = c.getContext("2d");

    // 1. 심야 진안고원 창공 그라데이션
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 900);
    skyGrad.addColorStop(0, "#070b14");
    skyGrad.addColorStop(0.45, "#0f1b2e");
    skyGrad.addColorStop(0.78, "#162a3a");
    skyGrad.addColorStop(1, "#0b101b");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 1600, 900);

    // 은은한 달빛 후광 (상단 중앙 좌측)
    const moonGlow = ctx.createRadialGradient(540, 175, 18, 540, 175, 290);
    moonGlow.addColorStop(0, "rgba(241, 245, 249, 0.85)");
    moonGlow.addColorStop(0.16, "rgba(255, 209, 102, 0.32)");
    moonGlow.addColorStop(0.55, "rgba(56, 228, 174, 0.10)");
    moonGlow.addColorStop(1, "rgba(15, 27, 46, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(200, 0, 720, 480);

    ctx.beginPath();
    ctx.arc(540, 175, 44, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 246, 218, 0.86)";
    ctx.fill();

    // 2. 마이산의 푸른 불기둥 (쌍봉 사이에서 하늘로 솟구치는 신비로운 청염·황금 지맥 기둥)
    const pillarX = 635;
    const pillarGlow = ctx.createLinearGradient(pillarX - 150, 0, pillarX + 150, 0);
    pillarGlow.addColorStop(0, "rgba(56, 228, 174, 0)");
    pillarGlow.addColorStop(0.35, "rgba(56, 228, 174, 0.22)");
    pillarGlow.addColorStop(0.5, "rgba(180, 255, 238, 0.68)");
    pillarGlow.addColorStop(0.65, "rgba(56, 228, 174, 0.22)");
    pillarGlow.addColorStop(1, "rgba(56, 228, 174, 0)");
    ctx.fillStyle = pillarGlow;
    ctx.fillRect(pillarX - 150, 0, 300, 650);

    const coreBeam = ctx.createLinearGradient(pillarX - 24, 0, pillarX + 24, 0);
    coreBeam.addColorStop(0, "rgba(255, 209, 102, 0)");
    coreBeam.addColorStop(0.5, "rgba(255, 243, 196, 0.78)");
    coreBeam.addColorStop(1, "rgba(255, 209, 102, 0)");
    ctx.fillStyle = coreBeam;
    ctx.fillRect(pillarX - 24, 0, 48, 630);

    // 3. 원경 산맥 & 마이산 쌍봉(암마이봉·수마이봉) 실루엣
    ctx.fillStyle = "#0c1524";
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.lineTo(190, 525);
    ctx.lineTo(390, 575);
    // 암마이봉
    ctx.bezierCurveTo(465, 550, 495, 285, 555, 275);
    ctx.bezierCurveTo(602, 270, 610, 465, 635, 485);
    // 수마이봉
    ctx.bezierCurveTo(660, 465, 678, 295, 726, 302);
    ctx.bezierCurveTo(780, 310, 805, 540, 885, 565);
    ctx.lineTo(1160, 500);
    ctx.lineTo(1420, 545);
    ctx.lineTo(1600, 490);
    ctx.lineTo(1600, 900);
    ctx.lineTo(0, 900);
    ctx.closePath();
    ctx.fill();

    // 마이산 봉우리 청염 림라이트
    ctx.strokeStyle = "rgba(56, 228, 174, 0.42)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(492, 430);
    ctx.quadraticCurveTo(548, 272, 608, 430);
    ctx.moveTo(660, 440);
    ctx.quadraticCurveTo(724, 296, 782, 455);
    ctx.stroke();

    // 마이산 탑사 천지탑 실루엣 디테일
    const drawPagoda = (px, py, sc) => {
      ctx.fillStyle = "#142235";
      for (let i = 0; i < 7; i++) {
        const w = (26 - i * 3.1) * sc;
        const h = 8 * sc;
        ctx.beginPath();
        ctx.ellipse(px, py - i * 6.8 * sc, w, h * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawPagoda(612, 535, 1.1);
    drawPagoda(658, 542, 1.05);
    drawPagoda(635, 556, 0.8);

    // 중경 밤안개 레이어
    const valleyMist = ctx.createLinearGradient(0, 470, 0, 760);
    valleyMist.addColorStop(0, "rgba(56, 228, 174, 0)");
    valleyMist.addColorStop(0.5, "rgba(38, 76, 92, 0.34)");
    valleyMist.addColorStop(1, "rgba(10, 16, 28, 0.85)");
    ctx.fillStyle = valleyMist;
    ctx.fillRect(0, 470, 1600, 290);

    // 4. 우측 전경 절벽 바위대 (65% center 주인공·힙망 무대)
    const cliffGrad = ctx.createLinearGradient(760, 560, 1500, 900);
    cliffGrad.addColorStop(0, "#18263b");
    cliffGrad.addColorStop(0.5, "#101929");
    cliffGrad.addColorStop(1, "#070b12");
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(690, 900);
    ctx.lineTo(855, 675);
    ctx.lineTo(1020, 635);
    ctx.lineTo(1265, 650);
    ctx.lineTo(1490, 710);
    ctx.lineTo(1600, 760);
    ctx.lineTo(1600, 900);
    ctx.closePath();
    ctx.fill();

    // 절벽 상단 청염·황금 팔괘 결계 반사광
    const stageAura = ctx.createRadialGradient(1110, 645, 20, 1110, 645, 310);
    stageAura.addColorStop(0, "rgba(56, 228, 174, 0.38)");
    stageAura.addColorStop(0.55, "rgba(255, 209, 102, 0.16)");
    stageAura.addColorStop(1, "rgba(17, 22, 34, 0)");
    ctx.fillStyle = stageAura;
    ctx.fillRect(780, 340, 680, 460);

    // 5. 추출된 주인공 action 포즈 + 수호령 힙망 + 마패 일러스트 합성 (우측 65% 구도)
    const heroSprites = this.game.spriteBank ? this.game.spriteBank.sprites : null;
    const monSprites = this.game.monsterSpriteBank ? this.game.monsterSpriteBank.sprites : null;

    if (withSprites && heroSprites && heroSprites.action) {
      // 뒤편 수호령 청염 흑마 힙망
      if (monSprites && monSprites.guardian_hipmang) {
        const hm = monSprites.guardian_hipmang;
        const sc = 1.95;
        const dw = hm.width * sc;
        const dh = hm.height * sc;
        ctx.save();
        ctx.shadowColor = "#38E4AE";
        ctx.shadowBlur = 28;
        ctx.drawImage(hm, 1215 - dw * 0.5, 645 - dh * 0.85, dw, dh);
        ctx.restore();
      }

      // 전면 야행어사 출두 액션 일러스트
      const act = heroSprites.action;
      const hSc = 2.45;
      const hw = act.width * hSc;
      const hh = act.height * hSc;
      ctx.save();
      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 34;
      ctx.drawImage(act, 1045 - hw * 0.5, 675 - hh * 0.88, hw, hh);
      ctx.restore();

      // 상단 부유 황금 마패 심볼
      if (heroSprites.mapae) {
        const mp = heroSprites.mapae;
        const mSc = 0.78;
        ctx.save();
        ctx.shadowColor = "#FFD166";
        ctx.shadowBlur = 24;
        ctx.drawImage(mp, 1265, 245, mp.width * mSc, mp.height * mSc);
        ctx.restore();
      }
      this.fallbackCompositedWithSprites = true;
    }

    // 좌측 타이포그래피 가독성을 위한 은은한 다크 그라데이션 음영
    const leftShade = ctx.createLinearGradient(0, 0, 820, 0);
    leftShade.addColorStop(0, "rgba(7, 11, 20, 0.82)");
    leftShade.addColorStop(0.62, "rgba(7, 11, 20, 0.42)");
    leftShade.addColorStop(1, "rgba(7, 11, 20, 0)");
    ctx.fillStyle = leftShade;
    ctx.fillRect(0, 0, 820, 900);

    this.el.openingBgLayer.style.backgroundImage = `url("${c.toDataURL("image/webp", 0.9)}")`;
  }

  initTitleParticles() {
    this.mistPlumes = [];
    for (let i = 0; i < 14; i++) {
      this.mistPlumes.push({
        nx: Math.random(),
        ny: 0.66 + Math.random() * 0.34,
        radiusRatio: 0.16 + Math.random() * 0.18,
        speedX: 0.012 + Math.random() * 0.018,
        speedY: -0.004 - Math.random() * 0.005,
        alpha: 0.10 + Math.random() * 0.13,
        phase: Math.random() * Math.PI * 2
      });
    }

    // 주인공 검 주변(우측 중단)에서 솟구치는 청염 민트색(#38E4AE) 불티
    this.cyanEmbers = [];
    for (let i = 0; i < 40; i++) {
      this.cyanEmbers.push(this.createCyanEmber(true));
    }

    // 마이산 빛기둥과 마패 주변에 반짝이는 황금 입자(#FFD166)
    this.goldMotes = [];
    for (let i = 0; i < 36; i++) {
      this.goldMotes.push({
        nx: 0.32 + Math.random() * 0.56,
        ny: 0.10 + Math.random() * 0.65,
        size: 1.4 + Math.random() * 2.8,
        driftY: -0.012 - Math.random() * 0.018,
        driftX: (Math.random() - 0.5) * 0.012,
        twinkleSpeed: 2.2 + Math.random() * 3.4,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  createCyanEmber(randomLife = false) {
    return {
      nx: 0.52 + Math.random() * 0.28,
      ny: randomLife ? (0.36 + Math.random() * 0.48) : (0.64 + Math.random() * 0.22),
      vx: (Math.random() - 0.46) * 0.035,
      vy: -0.045 - Math.random() * 0.065,
      size: 1.8 + Math.random() * 3.4,
      life: randomLife ? Math.random() : 1.0,
      decay: 0.28 + Math.random() * 0.32,
      sway: Math.random() * Math.PI * 2
    };
  }

  bindEvents() {
    // 마우스 / 터치 미세 패럴랙스
    const onPointerMove = (clientX, clientY) => {
      if (!this.inTitle) return;
      const nx = (clientX / Math.max(1, window.innerWidth)) - 0.5;
      const ny = (clientY / Math.max(1, window.innerHeight)) - 0.5;
      this.parallaxTarget.x = -nx * 18;
      this.parallaxTarget.y = -ny * 11;
    };

    window.addEventListener("pointermove", (e) => {
      onPointerMove(e.clientX, e.clientY);
    }, { passive: true });

    // 오프닝 우측 상단 [ 🔊 국악 테마 ON/OFF ]
    if (this.el.btnOpeningBgm) {
      this.el.btnOpeningBgm.addEventListener("click", () => {
        if (this.game.audioSystem) {
          this.game.audioSystem.toggleBgm();
          this.syncAudioBtnUI();
          if (this.game.ui) this.game.ui.syncAudioButtonsUI();
        }
      });
    }

    // [ 출두 개시 ]:
    // - 호패 미등록 신규 유저는 '야행청 어사 호패 발급' 팝업 노출 (임시 호패 즉시 시작 & 기존 호패 이어하기 지원)
    // - 호패 등록 완료 유저(또는 기존 세이브 보유 유저)는 곧바로 진입
    if (this.el.btnOpeningStart) {
      this.el.btnOpeningStart.addEventListener("click", () => {
        if (this.isTransitioning) return;
        const hasHopae = Boolean(this.game.state.profile?.nickname);
        const isExistingUser = this.hasSavedPatrolRecord();
        if (!hasHopae && !isExistingUser) {
          this.openHopaePopup("issue");
          return;
        }
        this.proceedAfterHopaeReady();
      });
    }

    // [ 서막 보기 (프롤로그) ]: 언제든 3막 오프닝 스토리 감상
    if (this.el.btnOpeningPrologue) {
      this.el.btnOpeningPrologue.addEventListener("click", () => {
        if (this.isTransitioning) return;
        this.openPrologue(!this.hasSavedPatrolRecord());
      });
    }

    // 프롤로그 [ 건너뛰기 ≫ ]
    if (this.el.btnPrologueSkip) {
      this.el.btnPrologueSkip.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.isTransitioning) return;
        this.completePrologueAndDepart();
      });
    }

    // 프롤로그 마지막 버튼 [ 제1관문 출두! ]
    if (this.el.btnPrologueDepart) {
      this.el.btnPrologueDepart.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.isTransitioning) return;
        this.completePrologueAndDepart();
      });
    }

    // 프롤로그 화면 클릭: 대사 즉시 완성 -> 다음 막 진행
    if (this.el.prologueClickStage) {
      this.el.prologueClickStage.addEventListener("click", () => {
        if (!this.inPrologue || this.isTransitioning) return;
        this.advancePrologueStep();
      });
    }

    // 키보드 Space / Enter로도 프롤로그 대사 진행 지원
    window.addEventListener("keydown", (e) => {
      if (!this.inPrologue || this.isTransitioning) return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        this.advancePrologueStep();
      } else if (e.code === "Escape") {
        this.completePrologueAndDepart();
      }
    });
  }

  hasSavedPatrolRecord() {
    const st = this.game.state;
    return Boolean(this.hadExistingSave || st.prologueSeen || st.level > 1 || st.stageIndex > 0);
  }

  syncAudioBtnUI() {
    if (!this.el.btnOpeningBgm || !this.game.audioSystem) return;
    const on = this.game.audioSystem.bgmOn;
    this.el.btnOpeningBgm.textContent = on ? "🔊 국악 테마 ON" : "🔇 국악 테마 OFF";
    this.el.btnOpeningBgm.classList.toggle("muted", !on);
  }

  proceedAfterHopaeReady() {
    const isExistingUser = this.hasSavedPatrolRecord();
    if (!isExistingUser) {
      this.openPrologue(true);
    } else {
      this.departToHuntingGround(false);
    }
  }

  /**
   * 오프닝 좌측 [출두 개시] 위 금테 호패 배지 및 신규 유저용 비강제 호패 발급/이어하기 팝업 마운트
   */
  mountOpeningHopaeUI() {
    if (!this.el.openingScreen) return;

    // 1. [출두 개시] 버튼 바로 위 금테 어사 호패 배지
    const menuGroup = this.el.openingScreen.querySelector(".opening-menu-group");
    if (menuGroup && this.el.btnOpeningStart && !this.el.openingHopaeBadge) {
      const badge = document.createElement("button");
      badge.type = "button";
      badge.id = "opening-hopae-badge";
      badge.className = "opening-hopae-badge hidden";
      badge.title = "어사 호패 정보 확인 또는 변경";
      badge.addEventListener("click", () => {
        if (!this.isTransitioning) this.openHopaePopup("issue");
      });
      menuGroup.insertBefore(badge, this.el.btnOpeningStart);
      this.el.openingHopaeBadge = badge;
    }

    // 2. 오프닝 위 간결한 [야행청 어사 호패 발급 / 이어하기] 중앙 팝업
    let popup = document.getElementById("opening-hopae-popup");
    if (!popup) {
      const regionOpts = JINAN_REGIONS.map((r) => `<option value="${r}">${r}</option>`).join("");
      popup = document.createElement("div");
      popup.id = "opening-hopae-popup";
      popup.className = "opening-hopae-backdrop hidden";
      popup.innerHTML = `
        <div class="opening-hopae-dialog" role="dialog" aria-label="야행청 어사 호패 발급">
          <div class="hopae-dialog-header">
            <div>
              <span class="seal-mini">號牌</span>
              <strong id="hopae-popup-title">야행청 어사 호패(號牌) 발급</strong>
            </div>
            <button type="button" id="btn-hopae-popup-close" class="modal-close">×</button>
          </div>

          <div id="hopae-mode-issue" class="hopae-form-body">
            <p class="hopae-sub-desc">호패를 등록하면 팔도 서열 및 관할 구역 대항전에 이름을 올리고 다른 기기에서도 이어할 수 있습니다.</p>
            <label class="hopae-field">
              <span>어사 호칭 (2~10자)</span>
              <input type="text" id="inp-opening-nick" maxlength="10" placeholder="예: 마이산청염검" autocomplete="off" />
            </label>
            <div class="hopae-row-2col">
              <label class="hopae-field">
                <span>보안 PIN (숫자 4자리)</span>
                <input type="password" id="inp-opening-pin" inputmode="numeric" maxlength="4" placeholder="숫자 4자리" autocomplete="off" />
              </label>
              <label class="hopae-field">
                <span>소속 관할 구역</span>
                <select id="sel-opening-region">${regionOpts}</select>
              </label>
            </div>
            <div id="hopae-popup-feedback" class="hopae-feedback"></div>
            <button type="button" id="btn-hopae-confirm-start" class="gold-btn large" style="width:100%;">
              🎖️ 호패 발급 및 출두 개시
            </button>
            <div class="hopae-sub-actions">
              <button type="button" id="btn-hopae-temp-start" class="sub-btn">임시 호패로 즉시 시작</button>
              <button type="button" id="btn-hopae-switch-restore" class="sub-btn">기존 호패 이어하기</button>
            </div>
          </div>

          <div id="hopae-mode-restore" class="hopae-form-body hidden">
            <p class="hopae-sub-desc">다른 기기에서 등록한 호칭·보안 PIN 또는 로컬 백업 코드를 입력해 기록을 복원합니다.</p>
            <div class="hopae-row-2col">
              <label class="hopae-field">
                <span>기존 어사 호칭</span>
                <input type="text" id="inp-restore-nick" maxlength="10" placeholder="등록한 호칭" autocomplete="off" />
              </label>
              <label class="hopae-field">
                <span>보안 PIN (4자리)</span>
                <input type="password" id="inp-restore-pin" inputmode="numeric" maxlength="4" placeholder="숫자 4자리" autocomplete="off" />
              </label>
            </div>
            <button type="button" id="btn-exec-cloud-restore" class="gold-btn" style="width:100%;">
              ☁️ 클라우드 호패 불러오기
            </button>
            <label class="hopae-field" style="margin-top:6px;">
              <span>또는 로컬 백업 코드(Base64) 붙여넣기</span>
              <input type="text" id="inp-restore-b64" placeholder="EOSA1:... 백업 코드 붙여넣기" autocomplete="off" />
            </label>
            <div id="hopae-restore-feedback" class="hopae-feedback"></div>
            <div class="hopae-sub-actions">
              <button type="button" id="btn-exec-b64-restore" class="sub-btn">📥 백업 코드로 복원</button>
              <button type="button" id="btn-hopae-back-issue" class="sub-btn">← 신규 호패 발급으로</button>
            </div>
          </div>
        </div>
      `;
      this.el.openingScreen.appendChild(popup);
    }

    this.el.hopaePopup = popup;

    const setFeedback = (id, msg, isErr = true) => {
      const box = document.getElementById(id);
      if (!box) return;
      box.textContent = msg;
      box.style.color = isErr ? "#ff8fa3" : "#38e4ae";
    };

    document.getElementById("btn-hopae-popup-close")?.addEventListener("click", () => {
      popup.classList.add("hidden");
    });
    popup.addEventListener("click", (e) => {
      if (e.target === popup) popup.classList.add("hidden");
    });

    document.getElementById("btn-hopae-switch-restore")?.addEventListener("click", () => {
      this.openHopaePopup("restore");
    });
    document.getElementById("btn-hopae-back-issue")?.addEventListener("click", () => {
      this.openHopaePopup("issue");
    });

    // 1) 정식 호패 발급 후 출두
    document.getElementById("btn-hopae-confirm-start")?.addEventListener("click", async () => {
      const nick = document.getElementById("inp-opening-nick")?.value || "";
      const pin = document.getElementById("inp-opening-pin")?.value || "";
      const region = document.getElementById("sel-opening-region")?.value || JINAN_REGIONS[0];

      const crs = this.game.cloudRankingSystem;
      if (!crs) return;
      const res = crs.registerOrUpdateHopae({ nickname: nick, pin, region, isTemp: false });
      if (!res.ok) {
        setFeedback("hopae-popup-feedback", res.message, true);
        return;
      }
      setFeedback("hopae-popup-feedback", res.message, false);
      crs.syncNowToCloud(true);
      popup.classList.add("hidden");
      this.refreshTitleSummary();
      this.proceedAfterHopaeReady();
    });

    // 2) 가입 강제 없이 [임시 호패로 즉시 시작]
    document.getElementById("btn-hopae-temp-start")?.addEventListener("click", () => {
      const region = document.getElementById("sel-opening-region")?.value || JINAN_REGIONS[0];
      const crs = this.game.cloudRankingSystem;
      if (crs) {
        crs.registerOrUpdateHopae({ nickname: "", pin: "", region, isTemp: true });
      }
      popup.classList.add("hidden");
      this.refreshTitleSummary();
      this.proceedAfterHopaeReady();
    });

    // 3) 클라우드 호패 이어하기
    document.getElementById("btn-exec-cloud-restore")?.addEventListener("click", async () => {
      const nick = document.getElementById("inp-restore-nick")?.value || "";
      const pin = document.getElementById("inp-restore-pin")?.value || "";
      const crs = this.game.cloudRankingSystem;
      if (!crs) return;
      setFeedback("hopae-restore-feedback", "호패 기록을 조회하는 중입니다...", false);
      const res = await crs.restoreFromCloud(nick, pin);
      setFeedback("hopae-restore-feedback", res.message, !res.ok);
      if (res.ok) {
        this.hadExistingSave = true;
        this.refreshTitleSummary();
        setTimeout(() => {
          popup.classList.add("hidden");
          this.departToHuntingGround(false);
        }, 450);
      }
    });

    // 4) 로컬 Base64 백업 코드로 이어하기
    document.getElementById("btn-exec-b64-restore")?.addEventListener("click", () => {
      const raw = document.getElementById("inp-restore-b64")?.value || "";
      try {
        const decoded = decodeSaveFromBase64(raw);
        this.game.applyRestoredSaveState(decoded);
        this.hadExistingSave = true;
        setFeedback("hopae-restore-feedback", `복원 완료! (Lv.${decoded.level}) 곧 출두합니다.`, false);
        this.refreshTitleSummary();
        setTimeout(() => {
          popup.classList.add("hidden");
          this.departToHuntingGround(false);
        }, 380);
      } catch (err) {
        setFeedback("hopae-restore-feedback", err.message || "올바른 백업 코드가 아닙니다.", true);
      }
    });
  }

  openHopaePopup(mode = "issue") {
    const popup = this.el.hopaePopup;
    if (!popup) return;
    popup.classList.remove("hidden");

    const isRestore = mode === "restore";
    document.getElementById("hopae-mode-issue")?.classList.toggle("hidden", isRestore);
    document.getElementById("hopae-mode-restore")?.classList.toggle("hidden", !isRestore);
    const titleEl = document.getElementById("hopae-popup-title");
    if (titleEl) {
      titleEl.textContent = isRestore ? "기존 어사 호패 이어하기" : "야행청 어사 호패(號牌) 발급";
    }

    const p = this.game.state.profile || {};
    const nickInp = document.getElementById("inp-opening-nick");
    const regSel = document.getElementById("sel-opening-region");
    if (nickInp && p.nickname && !p.isTempHopae) nickInp.value = p.nickname;
    if (regSel && p.region) regSel.value = p.region;
  }

  refreshTitleSummary() {
    const st = this.game.state;
    const p = st.profile || {};

    // 1. 이미 호패(nickname)가 등록된 유저: [출두 개시] 바로 위에 금테 호패 배지 표시
    if (this.el.openingHopaeBadge) {
      if (p.nickname) {
        const tempMark = p.isTempHopae ? " (임시)" : "";
        this.el.openingHopaeBadge.textContent =
          `🪪 [관할: ${p.region || "진안읍"}] 야행어사 ${p.nickname}${tempMark} · Lv.${st.level}`;
        this.el.openingHopaeBadge.classList.remove("hidden");
      } else if (this.hasSavedPatrolRecord()) {
        this.el.openingHopaeBadge.textContent = `🪪 호패 미등록 어사 · Lv.${st.level} (클릭하여 호패 발급)`;
        this.el.openingHopaeBadge.classList.remove("hidden");
      } else {
        this.el.openingHopaeBadge.classList.add("hidden");
      }
    }

    // 2. 기존 순찰 기록 요약 표시
    if (this.el.openingSaveSummary) {
      if (this.hasSavedPatrolRecord()) {
        const stage = STAGES[st.stageIndex] || STAGES[0];
        this.el.openingSaveSummary.textContent = `현재 순찰 기록: Lv.${st.level} · ${stage.name} 구역`;
        this.el.openingSaveSummary.classList.remove("hidden");
      } else {
        this.el.openingSaveSummary.classList.add("hidden");
      }
    }
    this.syncAudioBtnUI();
  }

  /**
   * 인게임 상단 HUD [ 🏠 타이틀 ] 클릭 시 오프닝 화면 복귀
   */
  returnToTitle() {
    if (this.isTransitioning || this.inTitle) return;
    if (this.game.ui && this.game.ui.activeModalId) {
      this.game.ui.closeModal();
    }
    this.game.saveGame();

    this.playInkMistTransition(
      () => {
        this.inTitle = true;
        this.inPrologue = false;
        this.game.isPausedInTitle = true;
        if (this.game.battleCinema) {
          this.game.battleCinema.hideBossHudImmediate();
        }
        this.refreshTitleSummary();
        if (this.el.prologueOverlay) this.el.prologueOverlay.classList.add("hidden");
        if (this.el.openingScreen) this.el.openingScreen.classList.remove("hidden");
        if (this.game.audioSystem) {
          this.game.audioSystem.setBgmMode("title", 1.0);
        }
      },
      null
    );
  }

  // ===== 3막 프롤로그 두루마리 컷신 제어 =====

  openPrologue(isFirstNewGame = false) {
    this.prologueFirstEntry = Boolean(isFirstNewGame);
    this.inPrologue = true;
    this.el.prologueOverlay.classList.remove("hidden");
    this.initPrologueParticles();
    this.setPrologueAct(0);
  }

  initPrologueParticles() {
    this.prologueParticles = [];
    for (let i = 0; i < 42; i++) {
      this.prologueParticles.push({
        nx: Math.random(),
        ny: Math.random(),
        size: 2 + Math.random() * 4,
        vx: (Math.random() - 0.5) * 0.05,
        vy: -0.06 - Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  setPrologueAct(index) {
    this.actIndex = Math.max(0, Math.min(PROLOGUE_ACTS.length - 1, index));
    const act = PROLOGUE_ACTS[this.actIndex];
    this.actTimer = 0;
    this.typedChars = 0;
    this.slashProgress = 0;

    if (this.el.prologueActPill) {
      this.el.prologueActPill.textContent = `제 ${act.actNum} 막 / 3`;
    }
    if (this.el.prologueActHeading) {
      this.el.prologueActHeading.textContent = act.heading;
    }
    if (this.el.prologueCaptionText) {
      this.el.prologueCaptionText.textContent = "";
    }

    const isLastAct = this.actIndex === PROLOGUE_ACTS.length - 1;
    if (this.el.btnPrologueDepart) {
      const targetStage = this.prologueFirstEntry ? STAGES[0] : (STAGES[this.game.state.stageIndex] || STAGES[0]);
      const gateNo = targetStage.index + 1;
      const mainSpan = this.el.btnPrologueDepart.querySelector(".cta-main-text");
      if (mainSpan) mainSpan.textContent = `제${gateNo}관문 출두!`;
      this.el.btnPrologueDepart.classList.toggle("hidden", !isLastAct);
    }
    if (this.el.prologueNextHint) {
      this.el.prologueNextHint.textContent = isLastAct
        ? "클릭하여 대사 완성 · 우측 [출두!] 버튼으로 진안고원 진입"
        : "화면을 클릭하면 대사 완성 / 다음 막으로 진행 ▸";
    }

    // 막별 사운드 & 비주얼 임팩트 트리거
    const audio = this.game.audioSystem;
    if (act.theme === "crimson") {
      if (audio) audio.playMistTransition();
    } else if (act.theme === "thunder") {
      this.triggerPrologueLightning();
      if (audio) audio.playThunder();
    } else if (act.theme === "chuldu") {
      if (audio) audio.playChuldu();
    }
  }

  triggerPrologueLightning() {
    this.lightningFlash = 1.0;
    this.lightningBolts = [];
    for (let b = 0; b < 2; b++) {
      const startX = 0.28 + b * 0.42 + (Math.random() * 0.1 - 0.05);
      const pts = [{ x: startX, y: 0 }];
      let cx = startX;
      for (let s = 1; s <= 7; s++) {
        cx += (Math.random() - 0.5) * 0.08;
        pts.push({ x: cx, y: s / 7 });
      }
      this.lightningBolts.push(pts);
    }
  }

  advancePrologueStep() {
    const act = PROLOGUE_ACTS[this.actIndex];
    if (!act) return;

    // 1. 타이핑 중이면 즉시 문장 전체 완성
    if (this.typedChars < act.text.length) {
      this.typedChars = act.text.length;
      if (this.el.prologueCaptionText) {
        this.el.prologueCaptionText.textContent = act.text;
      }
      return;
    }

    // 2. 이미 문장이 완성된 상태면 다음 막으로 이동 (3막이면 출두 개시)
    if (this.actIndex < PROLOGUE_ACTS.length - 1) {
      this.setPrologueAct(this.actIndex + 1);
    } else {
      this.completePrologueAndDepart();
    }
  }

  completePrologueAndDepart() {
    this.game.state.prologueSeen = true;
    this.hadExistingSave = true;
    const forceFirstGate = this.prologueFirstEntry;
    this.prologueFirstEntry = false;
    this.departToHuntingGround(forceFirstGate);
  }

  /**
   * 오프닝 / 프롤로그에서 수묵 운무 전환과 함께 사냥터로 출두
   */
  departToHuntingGround(forceStageZero = false) {
    this.game.state.prologueSeen = true;
    this.hadExistingSave = true;

    this.playInkMistTransition(
      () => {
        if (forceStageZero && this.game.state.stageIndex !== 0) {
          this.game.changeStage(0, false);
        }
        this.inPrologue = false;
        this.inTitle = false;
        this.game.isPausedInTitle = false;
        this.game.resetEconomyTracker();
        this.game.saveGame();

        if (this.el.prologueOverlay) this.el.prologueOverlay.classList.add("hidden");
        if (this.el.openingScreen) this.el.openingScreen.classList.add("hidden");

        // 사냥터 진입 시 전투 BGM으로 부드럽게 크로스페이드
        if (this.game.audioSystem) {
          this.game.audioSystem.setBgmMode("field", 1.25);
        }

        const stage = this.game.getCurrentStageDef();
        this.showStageGateBanner(stage, this.game.inDungeon);
      },
      () => {
        // 출두 완료 직후 대기 중인 오프라인 야행 순찰 보상이 있으면 그때 정산 팝업 노출
        if (this.game.offlineSystem && this.game.offlineSystem.pendingReport && this.game.ui) {
          this.game.ui.openModal("modal-offline");
        }
      }
    );
  }

  // ===== 사냥터 진입·이동 수묵 운무 전환 (0.35초 닫힘 -> 지형 교체 -> 0.35초 열림) & 관문 족자 배너 =====

  forceHideInkMistTransition() {
    if (this._transitionFailsafeTimer) {
      clearTimeout(this._transitionFailsafeTimer);
      this._transitionFailsafeTimer = null;
    }
    const layer = this.el?.inkMistTransition;
    if (layer) {
      layer.classList.remove("active", "closing", "opening");
    }
    this.isTransitioning = false;
  }

  playInkMistTransition(onMidpoint, onComplete) {
    if (this.isTransitioning) return;
    const layer = this.el?.inkMistTransition;
    if (!layer) {
      try {
        if (typeof onMidpoint === "function") onMidpoint();
      } catch (err) {
        console.error("[InkMist] midpoint error:", err);
      } finally {
        try {
          if (typeof onComplete === "function") onComplete();
        } catch (err2) {
          console.error("[InkMist] complete error:", err2);
        }
      }
      return;
    }

    this.isTransitioning = true;
    if (this._transitionFailsafeTimer) {
      clearTimeout(this._transitionFailsafeTimer);
    }
    // 1.5초 강제 해제 안전장치: 어떤 예외나 지연이 생겨도 '御史出頭' 오버레이가 영구 고착되지 않도록 보장
    this._transitionFailsafeTimer = setTimeout(() => {
      this.forceHideInkMistTransition();
    }, 1500);

    try {
      this.game?.audioSystem?.playMistTransition?.();
    } catch (_) {
      // 오디오 예외 무시
    }

    layer.classList.remove("opening");
    layer.classList.add("active", "closing");

    // 0.35초 동안 양옆 먹색 안개 구름이 닫힌 직후 지형/화면 교체
    setTimeout(() => {
      try {
        if (typeof onMidpoint === "function") {
          onMidpoint();
        }
      } catch (err) {
        console.error("[InkMist] midpoint error:", err);
      } finally {
        // 새 사냥터/마을 첫 프레임 안정화 후 0.35초 동안 반드시 열림 및 숨김 처리
        setTimeout(() => {
          layer.classList.remove("closing");
          layer.classList.add("opening");

          setTimeout(() => {
            this.forceHideInkMistTransition();
            try {
              if (typeof onComplete === "function") {
                onComplete();
              }
            } catch (err2) {
              console.error("[InkMist] complete error:", err2);
            }
          }, 360);
        }, 65);
      }
    }, 350);
  }

  /**
   * 붓터치 스타일의 상단 중앙 관문 족자 배너 (2.2초 페이드인·아웃)
   */
  showStageGateBanner(stage, isDungeon = false, isTower = false) {
    const banner = this.el.stageGateBanner;
    if (!banner || !stage) return;

    if (isTower) {
      if (this.el.gateChapterChip) this.el.gateChapterChip.textContent = "천지 봉인 결계";
      if (this.el.gateBannerTitle) this.el.gateBannerTitle.textContent = stage.name || `마이산 봉인탑 · 제 ${stage.floor || 1} 층`;
      if (this.el.gateBannerSub) {
        this.el.gateBannerSub.textContent = `권장 명중 ${stage.recAccuracy}  |  층주: ${stage.boss?.name || "봉인 수괴"}`;
      }
    } else if (isDungeon) {
      if (this.el.gateChapterChip) this.el.gateChapterChip.textContent = "특별 토벌 관문";
      if (this.el.gateBannerTitle) this.el.gateBannerTitle.textContent = `비전 금고 · ${DAILY_DUNGEON.name}`;
      if (this.el.gateBannerSub) {
        this.el.gateBannerSub.textContent = `제한시간 ${DAILY_DUNGEON.durationSec}초  |  출몰 괴이: 엽전 궤짝 도깨비 (타격당 은닉 엽전 드랍)`;
      }
    } else {
      const gateNum = (stage.index || 0) + 1;
      const cleanName = stage.name.replace(/^\d+-\d+\s*/, "");
      const bossLabel = stage.boss ? `두목: ${stage.boss.name}` : "";
      const loreBit = stage.loreSummary ? ` · ${stage.loreSummary}` : "";

      if (this.el.gateChapterChip) {
        this.el.gateChapterChip.textContent = stage.chapter || "진안고원 순찰";
      }
      if (this.el.gateBannerTitle) {
        this.el.gateBannerTitle.textContent = `제${gateNum}관문 · ${cleanName}`;
      }
      if (this.el.gateBannerSub) {
        this.el.gateBannerSub.textContent =
          `${stage.regionTitle ? `[${stage.regionTitle}] ` : ""}권장 명중 ${stage.recAccuracy}${bossLabel ? ` · ${bossLabel}` : ""}${loreBit}`;
      }
    }

    if (this.gateBannerTimer) {
      clearTimeout(this.gateBannerTimer);
    }

    banner.classList.remove("hidden", "animate-gate");
    // 리플로우 강제 후 2.2초 애니메이션 재시작
    void banner.offsetWidth;
    banner.classList.add("animate-gate");

    this.gateBannerTimer = setTimeout(() => {
      banner.classList.add("hidden");
      banner.classList.remove("animate-gate");
    }, 2250);
  }

  // ===== 매 프레임 오프닝 파티클 / Ken Burns 모션 / 프롤로그 컷신 렌더링 =====

  updateAndRender(dt) {
    if (!this.inTitle && !this.inPrologue) return;

    this.time += dt;

    // 스프라이트 시트 추출이 완료되면 폴백 키아트에도 실제 주인공·힙망 일러스트를 1회 합성
    if (
      !this.hasExternalBg &&
      !this.fallbackCompositedWithSprites &&
      this.game.spriteBank &&
      this.game.spriteBank.loaded &&
      this.game.monsterSpriteBank &&
      this.game.monsterSpriteBank.loaded
    ) {
      this.applyFallbackKeyArt(true);
    }

    if (this.inPrologue) {
      this.updateAndRenderPrologue(dt);
    } else if (this.inTitle) {
      this.updateAndRenderTitle(dt);
    }
  }

  updateAndRenderTitle(dt) {
    // 1. 18초 주기 호흡형 Ken Burns (scale 1.0 -> 1.05) + 마우스/터치 미세 패럴랙스
    const lerp = 1 - Math.pow(0.04, dt);
    this.parallaxCur.x += (this.parallaxTarget.x - this.parallaxCur.x) * lerp;
    this.parallaxCur.y += (this.parallaxTarget.y - this.parallaxCur.y) * lerp;

    if (this.el.openingBgLayer) {
      const kenBurns = 1.015 + ((1 - Math.cos((this.time * Math.PI * 2) / 18.0)) * 0.5) * 0.05;
      this.el.openingBgLayer.style.transform =
        `translate3d(${this.parallaxCur.x.toFixed(2)}px, ${this.parallaxCur.y.toFixed(2)}px, 0) scale(${kenBurns.toFixed(4)})`;
    }

    // 2. 전면 투명 Canvas 환경 파티클 60FPS 렌더링
    const canvas = this.el.openingFxCanvas;
    if (!canvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    // (A) 하단 계곡에서 피어오르는 반투명 밤안개
    for (const m of this.mistPlumes) {
      m.nx += m.speedX * dt;
      m.ny += m.speedY * dt;
      if (m.nx > 1.25) m.nx = -0.25;
      if (m.ny < 0.56) m.ny = 0.98;

      const cx = m.nx * w;
      const cy = m.ny * h + Math.sin(this.time * 0.8 + m.phase) * 14;
      const r = Math.max(w, h) * m.radiusRatio;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      grad.addColorStop(0, `rgba(182, 218, 232, ${(m.alpha * 0.85).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(38, 68, 92, ${(m.alpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(11, 17, 30, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // (B) 주인공 검 주변에서 솟구치는 청염 민트색(#38E4AE) 불티
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < this.cyanEmbers.length; i++) {
      const e = this.cyanEmbers[i];
      e.life -= e.decay * dt;
      if (e.life <= 0 || e.ny < 0.08) {
        this.cyanEmbers[i] = this.createCyanEmber(false);
        continue;
      }
      e.nx += (e.vx + Math.sin(this.time * 3.4 + e.sway) * 0.024) * dt;
      e.ny += e.vy * dt;

      const x = e.nx * w + this.parallaxCur.x * 0.6;
      const y = e.ny * h + this.parallaxCur.y * 0.6;
      const alpha = Math.sin(Math.min(1, e.life) * Math.PI);

      const glow = ctx.createRadialGradient(x, y, 0.5, x, y, e.size * 4.2);
      glow.addColorStop(0, `rgba(215, 255, 244, ${(alpha * 0.95).toFixed(3)})`);
      glow.addColorStop(0.35, `rgba(56, 228, 174, ${(alpha * 0.72).toFixed(3)})`);
      glow.addColorStop(1, "rgba(56, 228, 174, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, e.size * 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // (C) 마이산 빛기둥과 마패 주변에 반짝이는 황금 입자(#FFD166)
    for (const g of this.goldMotes) {
      g.nx += g.driftX * dt;
      g.ny += g.driftY * dt;
      if (g.ny < 0.05) {
        g.ny = 0.78;
        g.nx = 0.32 + Math.random() * 0.56;
      }
      const tw = 0.35 + 0.65 * Math.pow((Math.sin(this.time * g.twinkleSpeed + g.phase) + 1) * 0.5, 2);
      const gx = g.nx * w + this.parallaxCur.x * 0.35;
      const gy = g.ny * h + this.parallaxCur.y * 0.35;

      const gGrad = ctx.createRadialGradient(gx, gy, 0.4, gx, gy, g.size * 3.6);
      gGrad.addColorStop(0, `rgba(255, 250, 220, ${(tw * 0.95).toFixed(3)})`);
      gGrad.addColorStop(0.4, `rgba(255, 209, 102, ${(tw * 0.65).toFixed(3)})`);
      gGrad.addColorStop(1, "rgba(255, 209, 102, 0)");
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(gx, gy, g.size * 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  updateAndRenderPrologue(dt) {
    const act = PROLOGUE_ACTS[this.actIndex];
    if (!act) return;

    this.actTimer += dt;

    // 자막 타자 연출
    if (this.typedChars < act.text.length) {
      const nextCount = Math.min(act.text.length, this.typedChars + this.typeSpeed * dt);
      if (Math.floor(nextCount) !== Math.floor(this.typedChars)) {
        this.typedChars = nextCount;
        if (this.el.prologueCaptionText) {
          this.el.prologueCaptionText.textContent = act.text.slice(0, Math.floor(this.typedChars));
        }
      } else {
        this.typedChars = nextCount;
      }
    }

    // 2막 번개 플래시 주기적 재점등
    if (act.theme === "thunder") {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 1.9);
      if (this.actTimer > 2.4 && Math.random() < dt * 0.55 && this.lightningFlash <= 0.05) {
        this.triggerPrologueLightning();
      }
    } else if (act.theme === "chuldu") {
      this.slashProgress = Math.min(1, this.slashProgress + dt * 2.4);
    }

    // 프롤로그 시네마틱 캔버스 렌더링
    const canvas = this.el.prologueCanvas;
    if (!canvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    const monSprites = this.game.monsterSpriteBank ? this.game.monsterSpriteBank.sprites : {};
    const heroSprites = this.game.spriteBank ? this.game.spriteBank.sprites : {};

    // 화면 흔들림 (2막 대도깨비 왕 등장 진동 & 3막 출두 초기 임팩트)
    let shakeX = 0;
    let shakeY = 0;
    if (act.theme === "thunder") {
      const mag = 3.5 + this.lightningFlash * 9;
      shakeX = Math.sin(this.time * 47) * mag;
      shakeY = Math.cos(this.time * 53) * mag * 0.7;
    } else if (act.theme === "chuldu" && this.actTimer < 0.45) {
      const mag = (0.45 - this.actTimer) * 18;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    if (act.theme === "crimson") {
      // ===== 제1막: 붉은 불길 비네팅 + 금두꺼비 흑사또 실루엣 클로즈업 =====
      const bg = ctx.createRadialGradient(w * 0.52, h * 0.42, 40, w * 0.52, h * 0.45, Math.max(w, h) * 0.75);
      bg.addColorStop(0, "#3b1016");
      bg.addColorStop(0.52, "#190910");
      bg.addColorStop(1, "#07060b");
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, w + 40, h + 40);

      // 찢어진 붉은 지맥 균열 광선
      ctx.strokeStyle = "rgba(239, 71, 111, 0.45)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.18, h * 0.68);
      ctx.lineTo(w * 0.38, h * 0.55);
      ctx.lineTo(w * 0.52, h * 0.61);
      ctx.lineTo(w * 0.76, h * 0.49);
      ctx.stroke();

      // 금두꺼비 흑사또 거대 실루엣 & 붉은 역광 클로즈업
      const zoom = 1.0 + Math.min(0.12, this.actTimer * 0.025);
      const cx = w * 0.5;
      const cy = h * 0.43;
      const baseSize = Math.min(w, h) * 0.48 * zoom;

      const aura = ctx.createRadialGradient(cx, cy, baseSize * 0.1, cx, cy, baseSize * 0.85);
      aura.addColorStop(0, "rgba(217, 78, 52, 0.62)");
      aura.addColorStop(0.6, "rgba(153, 27, 27, 0.22)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, baseSize * 0.85, 0, Math.PI * 2);
      ctx.fill();

      if (monSprites.monster_satto) {
        this.drawDramaticSilhouetteSprite(ctx, monSprites.monster_satto, cx, cy, baseSize, "#ff4d4d", 0.34);
      }

      // 붉은 불티 파티클 & 불길 비네팅
      this.renderPrologueEmbers(ctx, w, h, dt, "#ff5a36");
      this.renderColorVignette(ctx, w, h, "rgba(185, 28, 28, 0.52)");
    } else if (act.theme === "thunder") {
      // ===== 제2막: 황금 번개 플래시 & 보랏빛 귀화 파티클 + 금척 대도깨비 왕 등장 진동 =====
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, 30, w * 0.5, h * 0.45, Math.max(w, h) * 0.8);
      bg.addColorStop(0, "#291840");
      bg.addColorStop(0.55, "#120d24");
      bg.addColorStop(1, "#06060e");
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, w + 40, h + 40);

      // 대도깨비 왕 황금 뇌전 후광 & 거대 클로즈업
      const zoom = 1.02 + Math.min(0.14, this.actTimer * 0.03);
      const cx = w * 0.5;
      const cy = h * 0.42;
      const baseSize = Math.min(w, h) * 0.54 * zoom;

      const kingAura = ctx.createRadialGradient(cx, cy, baseSize * 0.08, cx, cy, baseSize * 0.9);
      kingAura.addColorStop(0, "rgba(255, 209, 102, 0.58)");
      kingAura.addColorStop(0.48, "rgba(199, 125, 255, 0.28)");
      kingAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = kingAura;
      ctx.beginPath();
      ctx.arc(cx, cy, baseSize * 0.9, 0, Math.PI * 2);
      ctx.fill();

      if (monSprites.monster_king) {
        this.drawDramaticSilhouetteSprite(ctx, monSprites.monster_king, cx, cy, baseSize, "#FFD166", 0.58 + this.lightningFlash * 0.35);
      }

      // 보랏빛 귀화 파티클 (#C77DFF)
      this.renderPrologueEmbers(ctx, w, h, dt, "#C77DFF");

      // 황금 번개 줄기 & 플래시
      if (this.lightningFlash > 0.02) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 232, 140, ${Math.min(1, this.lightningFlash * 1.3)})`;
        ctx.shadowColor = "#FFD166";
        ctx.shadowBlur = 24;
        ctx.lineWidth = 3.5;
        for (const bolt of this.lightningBolts) {
          ctx.beginPath();
          bolt.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x * w, pt.y * h * 0.78);
            else ctx.lineTo(pt.x * w, pt.y * h * 0.78);
          });
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(255, 236, 179, ${(this.lightningFlash * 0.34).toFixed(3)})`;
        ctx.fillRect(-20, -20, w + 40, h + 40);
        ctx.restore();
      }

      this.renderColorVignette(ctx, w, h, "rgba(109, 40, 217, 0.42)");
    } else {
      // ===== 제3막: 청염 검기 슬래시 + 주인공 어사 action 포즈 & 수호령 힙망 등장 =====
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.45, Math.max(w, h) * 0.8);
      bg.addColorStop(0, "#123544");
      bg.addColorStop(0.55, "#0d1b2c");
      bg.addColorStop(1, "#060a12");
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, w + 40, h + 40);

      const cx = w * 0.5;
      const cy = h * 0.42;
      const baseSize = Math.min(w, h) * 0.48;

      // 회전하는 황금 팔괘 마패 결계진
      ctx.save();
      ctx.translate(cx, cy + baseSize * 0.12);
      ctx.rotate(this.time * 0.55);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.42)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 수호령 청염 흑마 힙망 (우측 후방 동행 등장)
      if (monSprites.guardian_hipmang) {
        const hm = monSprites.guardian_hipmang;
        const sc = (baseSize * 0.78) / Math.max(hm.width, hm.height);
        ctx.save();
        ctx.shadowColor = "#38E4AE";
        ctx.shadowBlur = 28;
        ctx.drawImage(hm, cx + baseSize * 0.12, cy - hm.height * sc * 0.46, hm.width * sc, hm.height * sc);
        ctx.restore();
      }

      // 야행어사 action 포즈 전면 클로즈업
      if (heroSprites.action) {
        const actImg = heroSprites.action;
        const sc = (baseSize * 1.02) / Math.max(actImg.width, actImg.height);
        ctx.save();
        ctx.shadowColor = "#38E4AE";
        ctx.shadowBlur = 34;
        ctx.drawImage(
          actImg,
          cx - actImg.width * sc * 0.56,
          cy - actImg.height * sc * 0.5,
          actImg.width * sc,
          actImg.height * sc
        );
        ctx.restore();
      }

      // 화면을 가르는 청염 검기 반월 슬래시 이펙트
      const prog = this.slashProgress;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(56, 228, 174, 0.86)";
      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 26;
      ctx.lineWidth = 10 * (1.2 - prog * 0.4);
      ctx.beginPath();
      ctx.arc(cx - 20, cy + 20, baseSize * 0.68, -Math.PI * 0.85, -Math.PI * 0.85 + Math.PI * 1.08 * prog);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx - 20, cy + 20, baseSize * 0.68, -Math.PI * 0.82, -Math.PI * 0.82 + Math.PI * 1.02 * prog);
      ctx.stroke();
      ctx.restore();

      this.renderPrologueEmbers(ctx, w, h, dt, "#38E4AE");
      this.renderColorVignette(ctx, w, h, "rgba(16, 112, 96, 0.36)");
    }

    ctx.restore();
  }

  /**
   * 1막 흑사또 실루엣 / 2막 대도깨비 왕 드라마틱 역광 렌더링
   */
  drawDramaticSilhouetteSprite(ctx, img, cx, cy, targetBox, rimColor, revealAlpha = 0.4) {
    const sc = targetBox / Math.max(img.width, img.height);
    const dw = img.width * sc;
    const dh = img.height * sc;
    const dx = cx - dw * 0.5;
    const dy = cy - dh * 0.52;

    // 강렬한 역광 림라이트 후광
    ctx.save();
    ctx.shadowColor = rimColor;
    ctx.shadowBlur = 36;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();

    // 어두운 실루엣 위 드라마틱 조명 오버레이
    if (!this._silCanvas) {
      this._silCanvas = document.createElement("canvas");
    }
    const scv = this._silCanvas;
    scv.width = Math.max(1, Math.ceil(dw));
    scv.height = Math.max(1, Math.ceil(dh));
    const sctx = scv.getContext("2d");
    sctx.clearRect(0, 0, scv.width, scv.height);
    sctx.drawImage(img, 0, 0, scv.width, scv.height);
    sctx.globalCompositeOperation = "source-atop";
    sctx.fillStyle = `rgba(9, 7, 15, ${(1 - revealAlpha).toFixed(2)})`;
    sctx.fillRect(0, 0, scv.width, scv.height);

    ctx.drawImage(scv, dx, dy);
  }

  renderPrologueEmbers(ctx, w, h, dt, hexColor) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = hexColor;
    for (const p of this.prologueParticles) {
      p.nx += (p.vx + Math.sin(this.time * 2.5 + p.phase) * 0.02) * dt;
      p.ny += p.vy * dt;
      if (p.ny < -0.05) {
        p.ny = 1.05;
        p.nx = Math.random();
      }
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(this.time * 4 + p.phase);
      ctx.beginPath();
      ctx.arc(p.nx * w, p.ny * h, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderColorVignette(ctx, w, h, edgeRgba) {
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, Math.min(w, h) * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(0.72, edgeRgba);
    vig.addColorStop(1, "rgba(4, 6, 12, 0.94)");
    ctx.fillStyle = vig;
    ctx.fillRect(-20, -20, w + 40, h + 40);
  }
}
