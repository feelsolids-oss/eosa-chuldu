import { STAGES } from "../config/gameData.js";
import { getMapaeSpec } from "./GuardianSystem.js";
import { computeUnifiedCombatPower } from "./CloudRankingSystem.js";

/**
 * 모바일 PWA 설치 지원(Network-First 서비스워커 등록 제어) & 『720x960 내 어사 임명장 · QR 초대 카드』 생성/저장/공유 시스템
 */

export class PwaAndShareSystem {
  constructor(game) {
    this.game = game;
    this.deferredInstallPrompt = null;
    this.cachedQrUrl = "";
    this.cachedQrImg = null;
    this.qrLoadFailed = false;

    this.registerServiceWorkerSafe();
    this.bindInstallPromptListener();
  }

  /**
   * localhost / 127.0.0.1 로컬 개발 환경에서는 서비스워커 등록을 건너뛰어 캐시 간섭을 원천 차단
   */
  registerServiceWorkerSafe() {
    if (!("serviceWorker" in navigator)) return;
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "") {
      // 로컬 테스트 중 기존 등록된 서비스워커가 있다면 정리
      navigator.serviceWorker.getRegistrations?.().then((regs) => {
        for (const r of regs) r.unregister();
      }).catch(() => {});
      return;
    }

    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  bindInstallPromptListener() {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      this.refreshInstallButtonState();
    });

    window.addEventListener("appinstalled", () => {
      this.deferredInstallPrompt = null;
      this.refreshInstallButtonState();
      if (this.game.ui) {
        this.game.ui.showToast("📲 홈 화면에 『어사출두』 앱 설치가 완료되었습니다!");
      }
    });
  }

  canPromptInstall() {
    return Boolean(this.deferredInstallPrompt);
  }

  async triggerInstallPrompt() {
    if (!this.deferredInstallPrompt) {
      if (this.game.ui) {
        this.game.ui.showToast("브라우저 우측 메뉴의 [홈 화면에 추가 / 앱 설치]를 이용해 주세요.");
      }
      return false;
    }
    try {
      this.deferredInstallPrompt.prompt();
      const choice = await this.deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === "accepted") {
        this.deferredInstallPrompt = null;
      }
      this.refreshInstallButtonState();
      return true;
    } catch (_) {
      return false;
    }
  }

  refreshInstallButtonState() {
    const btn = document.getElementById("btn-pwa-install-now");
    const statusTxt = document.getElementById("pwa-install-status-note");
    if (!btn) return;
    const ready = this.canPromptInstall();
    btn.disabled = !ready;
    btn.textContent = ready ? "📲 원클릭 홈 화면에 앱 설치" : "📲 브라우저 메뉴에서 [홈 화면에 추가] 가능";
    if (statusTxt) {
      statusTxt.textContent = ready
        ? "현재 브라우저에서 원클릭 앱 설치를 바로 실행할 수 있습니다!"
        : "크롬/삼성 인터넷 메뉴(⋮) 또는 아이폰 Safari [공유 → 홈 화면에 추가]로 전체화면 플레이가 가능합니다.";
    }
  }

  getShareTargetUrl() {
    try {
      const u = new URL(window.location.href);
      u.hash = "";
      return u.toString();
    } catch (_) {
      return window.location.href || "http://localhost:8080";
    }
  }

  ensureQrImageLoaded(targetUrl, onLoaded) {
    if (this.cachedQrImg && this.cachedQrUrl === targetUrl) {
      return this.cachedQrImg;
    }
    this.cachedQrUrl = targetUrl;
    this.qrLoadFailed = false;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (img.naturalWidth > 32) {
        this.cachedQrImg = img;
        if (typeof onLoaded === "function") onLoaded();
      }
    };
    img.onerror = () => {
      this.qrLoadFailed = true;
      this.cachedQrImg = null;
      if (typeof onLoaded === "function") onLoaded();
    };
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&color=0b101b&bgcolor=fff8e7&data=${encodeURIComponent(targetUrl)}`;
    return null;
  }

  /**
   * 720x960 전통 어사 임명장 & QR 초대 카드 캔버스 렌더링
   */
  renderAppointmentCard(canvas) {
    if (!canvas) return;
    canvas.width = 720;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    const W = 720;
    const H = 960;

    const st = this.game.state;
    const prof = st.profile || {};
    const nickname = prof.nickname || "무명 야행어사";
    const region = prof.region || "진안읍";
    const level = st.level || 1;
    const tier = st.tier || 1;
    const mapaeSpec = getMapaeSpec(tier);
    const bestIdx = Math.max(st.stageIndex || 0, st.quest?.maxStageIndex || 0);
    const bestStage = STAGES[Math.min(STAGES.length - 1, bestIdx)] || STAGES[0];
    const cp = computeUnifiedCombatPower(this.game.hero?.stats, tier);
    const shareUrl = this.getShareTargetUrl();

    // 1. 심야 감청 그라데이션 바탕
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#090f1c");
    bgGrad.addColorStop(0.42, "#142238");
    bgGrad.addColorStop(0.75, "#101b2d");
    bgGrad.addColorStop(1, "#080d17");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 은은한 달빛 & 청염 지맥 배경 후광
    const centerGlow = ctx.createRadialGradient(W * 0.5, 340, 20, W * 0.5, 340, 310);
    centerGlow.addColorStop(0, "rgba(56, 228, 174, 0.24)");
    centerGlow.addColorStop(0.55, "rgba(255, 209, 102, 0.10)");
    centerGlow.addColorStop(1, "rgba(11, 16, 27, 0)");
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 40, W, 620);

    // 오프닝 외부 일러스트가 로드되어 있으면 상단 비주얼 배경으로 은은하게 합성
    const openingImg = document.querySelector("#opening-bg-layer img.opening-keyart-img");
    if (openingImg && openingImg.complete && openingImg.naturalWidth > 64) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const sc = Math.max(W / openingImg.naturalWidth, 460 / openingImg.naturalHeight);
      const dw = openingImg.naturalWidth * sc;
      const dh = openingImg.naturalHeight * sc;
      ctx.drawImage(openingImg, (W - dw) * 0.65, 110, dw, dh);
      ctx.restore();
    }

    // 2. 황금 이중 전통 궁중 테두리 & 모서리 귀갑 문양
    ctx.strokeStyle = "#FFD166";
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, W - 44, H - 44);

    ctx.strokeStyle = "rgba(255, 209, 102, 0.48)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    const drawCornerOrnament = (cx, cy, sx, sy) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.lineTo(0, 0);
      ctx.lineTo(26, 0);
      ctx.moveTo(8, 18);
      ctx.lineTo(18, 18);
      ctx.lineTo(18, 8);
      ctx.stroke();
      ctx.restore();
    };
    drawCornerOrnament(40, 40, 1, 1);
    drawCornerOrnament(W - 40, 40, -1, 1);
    drawCornerOrnament(40, H - 40, 1, -1);
    drawCornerOrnament(W - 40, H - 40, -1, -1);

    // 3. 상단 붉은 어보 낙관 및 타이틀
    ctx.fillStyle = "#8C1D18";
    ctx.strokeStyle = "#FFD166";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W * 0.5 - 120, 54, 240, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFE8D6";
    ctx.font = '800 14px "Gungsuh", "궁서", "Batang", serif';
    ctx.textAlign = "center";
    ctx.fillText("夜行廳 密命 · 御史任命狀", W * 0.5, 75);

    ctx.fillStyle = "#FFD166";
    ctx.font = '900 46px "Gungsuh", "궁서", "Batang", serif';
    ctx.shadowColor = "rgba(56, 228, 174, 0.45)";
    ctx.shadowBlur = 14;
    ctx.fillText("어 사 출 두", W * 0.5, 136);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#38E4AE";
    ctx.font = '800 18px "Gungsuh", "궁서", serif';
    ctx.fillText("제 1 장  :  진 안 고 원", W * 0.5, 168);

    // 4. 중앙 주인공 action 스프라이트 + 장착 수호령 + 마패 합성 초상
    const heroSprites = this.game.spriteBank?.sprites || {};
    const monSprites = this.game.monsterSpriteBank?.sprites || {};
    const eqPetId = st.guardians?.equippedId || "guardian_hipmang";
    const petImg = monSprites[eqPetId];

    // 회전풍 팔괘 원형 배경
    ctx.save();
    ctx.translate(W * 0.5, 336);
    ctx.strokeStyle = "rgba(255, 209, 102, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = "rgba(56, 228, 174, 0.45)";
    ctx.beginPath();
    ctx.arc(0, 0, 106, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (petImg) {
      const pSc = 185 / Math.max(petImg.width, petImg.height);
      const pw = petImg.width * pSc;
      const ph = petImg.height * pSc;
      ctx.save();
      ctx.shadowColor = eqPetId === "guardian_hyobi" ? "#FFD166" : "#38E4AE";
      ctx.shadowBlur = 22;
      ctx.drawImage(petImg, W * 0.5 + 32, 345 - ph * 0.55, pw, ph);
      ctx.restore();
    }

    if (heroSprites.action) {
      const act = heroSprites.action;
      const hSc = 250 / Math.max(act.width, act.height);
      const hw = act.width * hSc;
      const hh = act.height * hSc;
      ctx.save();
      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 26;
      ctx.drawImage(act, W * 0.5 - hw * 0.62, 348 - hh * 0.52, hw, hh);
      ctx.restore();
    }

    if (heroSprites.mapae) {
      const mp = heroSprites.mapae;
      ctx.save();
      ctx.shadowColor = "#FFD166";
      ctx.shadowBlur = 16;
      ctx.drawImage(mp, W - 148, 196, 74, 74);
      ctx.restore();
    }

    // 5. 어사 호패 & 순찰 전공 명세 패널
    ctx.fillStyle = "rgba(11, 17, 29, 0.88)";
    ctx.strokeStyle = "rgba(255, 209, 102, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(54, 484, W - 108, 210, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#94A3B8";
    ctx.font = '700 14px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(`관할 배속: ${region}  |  품계: ${tier}단계 ${mapaeSpec.name}`, W * 0.5, 518);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '900 30px "Gungsuh", "궁서", "Batang", serif';
    ctx.fillText(`야행어사 「${nickname}」 (Lv.${level})`, W * 0.5, 560);

    // 하단 2열 전공 지표 박스
    const drawStatBox = (bx, by, bw, bh, label, val, valColor) => {
      ctx.fillStyle = "rgba(24, 36, 58, 0.85)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#94A3B8";
      ctx.font = '700 13px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(label, bx + bw * 0.5, by + 26);

      ctx.fillStyle = valColor;
      ctx.font = '900 22px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(val, bx + bw * 0.5, by + 58);
    };

    const maxFloor = st.tower?.maxClearedFloor || 0;
    const bestStageDisplay = maxFloor > 0 ? `${bestStage.id} · 탑${maxFloor}층` : bestStage.name;
    drawStatBox(76, 592, 272, 78, "최고 돌파 관문", bestStageDisplay, "#38E4AE");
    drawStatBox(372, 592, 272, 78, "통합 어사 전투력", `${cp.toLocaleString()}`, "#FFD166");

    // 6. 하단 QR 초대 영역 (온라인 QR 코드 + 오프라인 주소 박스 자동 폴백)
    ctx.fillStyle = "rgba(17, 25, 42, 0.92)";
    ctx.strokeStyle = "rgba(56, 228, 174, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(54, 716, W - 108, 192, 14);
    ctx.fill();
    ctx.stroke();

    const qrImg = this.ensureQrImageLoaded(shareUrl, () => {
      // 비동기 QR 로드 완료 시 열려 있는 모달 캔버스 즉시 재렌더
      if (document.getElementById("modal-pwa-share") && !document.getElementById("modal-pwa-share").classList.contains("hidden")) {
        this.renderAppointmentCard(canvas);
      }
    });

    if (qrImg) {
      ctx.fillStyle = "#FFF8E7";
      ctx.beginPath();
      ctx.roundRect(76, 736, 152, 152, 10);
      ctx.fill();
      ctx.drawImage(qrImg, 82, 742, 140, 140);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FFD166";
      ctx.font = '900 20px "Gungsuh", "궁서", serif';
      ctx.fillText("진안고원 야행 순찰 합류령", 252, 770);

      ctx.fillStyle = "#E2E8F0";
      ctx.font = '600 14px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText("스마트폰 카메라로 좌측 QR을 스캔하면", 252, 802);
      ctx.fillText("설치 없이 즉시 출두하여 서열을 겨룰 수 있습니다.", 252, 824);

      ctx.fillStyle = "#38E4AE";
      ctx.font = '700 12.5px monospace';
      const shortUrl = shareUrl.length > 42 ? shareUrl.slice(0, 40) + "…" : shareUrl;
      ctx.fillText(shortUrl, 252, 864);
    } else {
      // 오프라인 또는 QR 로드 전 깔끔한 전통 인장 + 접속 주소 텍스트 박스 폴백
      ctx.fillStyle = "#7C1D18";
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(78, 750, 124, 124, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#FFE8D6";
      ctx.font = '900 28px "Gungsuh", "궁서", serif';
      ctx.fillText("御史", 140, 804);
      ctx.fillText("召集", 140, 842);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FFD166";
      ctx.font = '900 20px "Gungsuh", "궁서", serif';
      ctx.fillText("진안고원 야행 순찰 합류 주소", 226, 772);

      ctx.fillStyle = "#E2E8F0";
      ctx.font = '600 13.5px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText("아래 접속 주소로 브라우저에서 즉시 플레이 가능합니다:", 226, 804);

      ctx.fillStyle = "rgba(8, 13, 23, 0.9)";
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(226, 822, 416, 44, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#38E4AE";
      ctx.font = '700 13px monospace';
      const urlLabel = shareUrl.length > 44 ? shareUrl.slice(0, 42) + "…" : shareUrl;
      ctx.fillText(urlLabel, 240, 849);
    }
  }

  canvasToPngBlob(canvas) {
    return new Promise((resolve) => {
      try {
        canvas.toBlob((blob) => resolve(blob), "image/png");
      } catch (_) {
        resolve(null);
      }
    });
  }

  async downloadAppointmentCardPng(canvas) {
    this.renderAppointmentCard(canvas);
    const nick = (this.game.state.profile?.nickname || "야행어사").replace(/[^\w가-힣-]/g, "");
    const fileName = `어사출두_임명장_${nick || "호패"}.png`;

    const blob = await this.canvasToPngBlob(canvas);
    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      if (this.game.ui) {
        this.game.ui.showToast("📥 어사 임명장 & 초대 카드 PNG가 저장되었습니다!");
      }
      return true;
    }

    if (this.game.ui) {
      this.game.ui.showToast("이미지 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    }
    return false;
  }

  async shareAppointmentCard(canvas) {
    this.renderAppointmentCard(canvas);
    const st = this.game.state;
    const nick = st.profile?.nickname || "무명 야행어사";
    const region = st.profile?.region || "진안읍";
    const cp = computeUnifiedCombatPower(this.game.hero?.stats, st.tier || 1);
    const shareUrl = this.getShareTargetUrl();
    const shareTitle = "어사출두 - 제1장 진안고원";
    const shareText = `[${region}] 야행어사 「${nick}」 (Lv.${st.level} · 전투력 ${cp.toLocaleString()}) 출두! 진안고원 팔도 서열전에 합류하세요!`;

    if (navigator.share) {
      try {
        const blob = await this.canvasToPngBlob(canvas);
        if (blob && typeof File !== "undefined") {
          const file = new File([blob], "eosa_invitation.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: shareTitle,
              text: shareText,
              url: shareUrl,
              files: [file]
            });
            return true;
          }
        }
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl
        });
        return true;
      } catch (err) {
        if (err && err.name === "AbortError") return false;
      }
    }

    // 데스크톱 등 Web Share 미지원 브라우저에서는 초대 문구+링크 클립보드 복사 폴백
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      if (this.game.ui) {
        this.game.ui.showToast("📋 초대 메시지와 접속 링크가 클립보드에 복사되었습니다!");
      }
      return true;
    } catch (_) {
      return this.downloadAppointmentCardPng(canvas);
    }
  }
}
