/**
 * 60FPS 경량 동적 야행 조명 & 어둠 셰이딩 시스템
 * - 메인 캔버스 절반 해상도(width * 0.5, height * 0.5) 오프스크린 라이트맵을 사용해 모바일·고해상도 모니터 모두 프레임 저하 방지
 * - destination-out 시야/광원 펀칭 + 은은한 색광(Additive Glow) 이중 합성
 */

const STAGE_AMBIENT_PRESETS = {
  "1-1": { r: 8,  g: 14, b: 28, alpha: 0.28 }, // 1-1 밤안개 장터 고개
  "1-2": { r: 14, g: 10, b: 32, alpha: 0.32 }, // 1-2 하늘 삼나무 숲길 (보랏빛 숲 그늘 감성)
  "1-3": { r: 6,  g: 20, b: 32, alpha: 0.34 }, // 1-3 물안개 수몰 나루 (청록빛 수몰 밤안개 감성)
  "1-4": { r: 8,  g: 14, b: 28, alpha: 0.22 }, // 1-4 구름 벼랑 바위골 (고원 협곡 달빛)
  "1-5": { r: 8,  g: 14, b: 28, alpha: 0.30 }, // 1-5 천년 돌탑 봉우리 (영산 지맥의 밤)
  vault: { r: 12, g: 13, b: 24, alpha: 0.20 }  // 일일 던전: 탐관의 비밀 내아 (황금빛 내아 창고)
};

export class LightingSystem {
  constructor(game) {
    this.game = game;
    this.lightCanvas = document.createElement("canvas");
    this.lightCtx = this.lightCanvas.getContext("2d");
    this.time = 0;

    // 매 프레임 GC 할당을 피하기 위한 색광 큐 재사용 배열
    this.glowQueue = [];
  }

  update(dt) {
    this.time += dt;
  }

  getAmbientPreset(stageDef, inDungeon) {
    if (inDungeon) return STAGE_AMBIENT_PRESETS.vault;
    const id = stageDef?.id || "1-1";
    if (STAGE_AMBIENT_PRESETS[id]) return STAGE_AMBIENT_PRESETS[id];
    const propType = stageDef?.theme?.propType || "market";
    if (propType === "forest") return STAGE_AMBIENT_PRESETS["1-2"];
    if (propType === "river") return STAGE_AMBIENT_PRESETS["1-3"];
    if (propType === "cliff") return STAGE_AMBIENT_PRESETS["1-4"];
    if (propType === "pagoda") return STAGE_AMBIENT_PRESETS["1-5"];
    return STAGE_AMBIENT_PRESETS["1-1"];
  }

  /**
   * 지형·오브젝트·엔티티·검기 렌더링 직후, 보스 위험 예고 장판·체력바·데미지 텍스트 직전에 호출합니다.
   */
  render(mainCtx, camX, camY, zoom, viewW, viewH) {
    const g = this.game;
    if (!g || g.state?.fxEnabled === false) return;

    const lw = Math.max(1, Math.floor(viewW * 0.5));
    const lh = Math.max(1, Math.floor(viewH * 0.5));
    if (this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
      this.lightCanvas.width = lw;
      this.lightCanvas.height = lh;
    }

    const lCtx = this.lightCtx;
    const halfZoom = zoom * 0.5;
    const stage = g.getCurrentStageDef();
    const preset = this.getAmbientPreset(stage, g.inDungeon);

    this.glowQueue.length = 0;

    // 1. 절반 해상도 오프스크린 라이트맵에 사냥터별 심야 조도(Ambient Darkness) 채우기
    lCtx.globalCompositeOperation = "source-over";
    lCtx.clearRect(0, 0, lw, lh);
    lCtx.fillStyle = `rgba(${preset.r}, ${preset.g}, ${preset.b}, ${preset.alpha})`;
    lCtx.fillRect(0, 0, lw, lh);

    // 2. destination-out 부드러운 원형 광원 펀칭 헬퍼
    lCtx.globalCompositeOperation = "destination-out";

    const addLight = (wx, wy, worldRadius, punchStrength = 1.0, glowRgb = null, glowAlpha = 0) => {
      const lx = (wx - camX) * halfZoom;
      const ly = (wy - camY) * halfZoom;
      const lr = worldRadius * halfZoom;

      // 화면 밖 광원 컬링
      if (lx < -lr || lx > lw + lr || ly < -lr || ly > lh + lr || lr <= 1) return;

      const grad = lCtx.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
      grad.addColorStop(0, `rgba(0, 0, 0, ${Math.min(1, punchStrength)})`);
      grad.addColorStop(0.52, `rgba(0, 0, 0, ${(punchStrength * 0.54).toFixed(3)})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(lx, ly, lr, 0, Math.PI * 2);
      lCtx.fill();

      if (glowRgb && glowAlpha > 0.005) {
        this.glowQueue.push({
          sx: (wx - camX) * zoom,
          sy: (wy - camY) * zoom,
          sr: worldRadius * zoom * 0.85,
          rgb: glowRgb,
          alpha: glowAlpha
        });
      }
    };

    const t = this.time;
    const hero = g.hero;

    // (A) 주인공 기본 시야광 (반경 190px + 청염 사인검 맥동 / 어사출두 피버 중 반경 290px 황금광 확장)
    if (hero) {
      const swordPulse = Math.sin(t * 5.2) * 8;
      if (hero.isFever) {
        addLight(hero.x, hero.y - 18, 290 + swordPulse, 1.0, "255, 209, 102", 0.17);
      } else {
        addLight(hero.x, hero.y - 18, 190 + swordPulse, 0.96, "56, 228, 174", 0.11);
      }

      // 날아가는 오방 부적 투사체 광원
      if (Array.isArray(hero.projectiles)) {
        for (const p of hero.projectiles) {
          addLight(p.x, p.y, 68, 0.78, "56, 228, 174", 0.14);
        }
      }
    }

    // (B) 동행 수호령 (힙망: 청염광 / 효비: 황금 뇌전광) & 5단계 옥마패 관통 검기
    const gs = g.guardianSystem;
    if (gs) {
      const specId = gs.getEquippedSpec?.()?.id || "guardian_hipmang";
      const isHyobi = specId === "guardian_hyobi";
      addLight(
        gs.x,
        gs.y - 16,
        108 + Math.sin(t * 6.5) * 5,
        0.82,
        isHyobi ? "255, 209, 102" : "56, 228, 174",
        0.13
      );

      if (Array.isArray(gs.piercingWaves)) {
        for (const pw of gs.piercingWaves) {
          addLight(pw.x, pw.y, 105, 0.88, "255, 209, 102", 0.16);
        }
      }
    }

    // (C) 도술 검기(청염 반월참·평타 검기) 및 천벌 사인뢰 낙뢰 지점
    const combat = g.combat;
    if (combat) {
      for (const s of combat.slashArcs) {
        const lifeRatio = Math.max(0, s.life / s.maxLife);
        const rad = s.isCrescentSkill ? 175 : 118;
        const glowRgb =
          s.weaponRarity === "legendary"
            ? "255, 209, 102"
            : s.weaponRarity === "epic"
              ? "199, 125, 255"
              : "56, 228, 174";
        addLight(
          s.x + Math.cos(s.angle) * (s.radius * 0.45),
          s.y + Math.sin(s.angle) * (s.radius * 0.45),
          rad,
          0.75 * lifeRatio,
          glowRgb,
          (s.isCrescentSkill ? 0.20 : 0.12) * lifeRatio
        );
      }

      for (const b of combat.lightningBolts) {
        const lifeRatio = Math.max(0, b.life / b.maxLife);
        addLight(b.x, b.y - 10, 165, 0.98 * lifeRatio, "255, 209, 102", 0.26 * lifeRatio);
      }

      // 적 귀화 투사체 & 바닥 도깨비 혼불 드랍 미광
      for (const ep of combat.enemyProjectiles) {
        addLight(ep.x, ep.y, 58, 0.65, "199, 125, 255", 0.15);
      }
      for (const item of combat.lootDrops) {
        if (item.kind === "soul") {
          addLight(item.x, item.y - item.z, 52, 0.6, "56, 228, 174", 0.11);
        }
      }
    }

    // (D) 환경 발광: 1-1 청사초롱(#FF9F43 주황 불빛), 1-5 마이산 돌탑 지맥(#FFD166), 비밀 내아 황금 등불
    const props = g.worldRenderer?.props;
    if (Array.isArray(props)) {
      for (const p of props) {
        if (p.type === "market") {
          const flicker = Math.sin(t * 5.8 + p.seed) * 6;
          addLight(
            p.x + 15 * p.scale,
            p.y - 44 * p.scale,
            118 + flicker,
            0.86,
            "255, 159, 67",
            0.16
          );
        } else if (p.type === "pagoda") {
          const pulse = Math.sin(t * 2.8 + p.seed) * 7;
          addLight(
            p.x,
            p.y - 22 * p.scale,
            96 + pulse,
            0.72,
            "255, 209, 102",
            0.12
          );
        } else if (p.type === "vault") {
          addLight(p.x, p.y - 24 * p.scale, 105, 0.78, "255, 209, 102", 0.14);
        }
      }
    }

    // (E) 몬스터 자체 발광: 1-2 자색 도깨비불(#C77DFF) & 백년 여우 초롱불 & 보스 안광
    if (Array.isArray(g.monsters)) {
      for (const m of g.monsters) {
        if (m.dead) continue;
        if (m.type === "monster_fire") {
          const flicker = Math.sin(t * 7.0 + m.animSeed) * 5;
          addLight(m.x, m.y - 20, 92 + flicker, 0.85, "199, 125, 255", 0.20);
        } else if (m.type === "dokkaebi_fox") {
          addLight(m.x, m.y - 26, 125, 0.82, "199, 125, 255", 0.16);
        } else if (m.isBoss) {
          addLight(m.x, m.y - 28, 128, 0.75, "239, 71, 111", 0.11);
        }
      }
    }

    // (F) 영웅(#C77DFF) · 전설(#FFD166) 장비 드랍 빛기둥(Loot Beam) 발광
    const eqDrops = g.equipmentSystem?.fieldDrops;
    if (Array.isArray(eqDrops)) {
      for (const d of eqDrops) {
        if (!d.hasBeam) continue;
        const isLegend = d.item?.rarity === "legendary";
        addLight(
          d.x,
          d.y - 22,
          isLegend ? 128 : 106,
          0.92,
          isLegend ? "255, 209, 102" : "199, 125, 255",
          isLegend ? 0.22 : 0.18
        );
      }
    }

    // 3. 스크린 좌표계에서 라이트맵(야행 어둠) 오버레이 + 은은한 색광(Additive Glow) 합성
    mainCtx.save();
    // 월드 변환(scale/translate)을 잠시 해제하고 현재 DPR만 유지하여 스크린 전체에 1:1 합성
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    mainCtx.imageSmoothingEnabled = true;
    mainCtx.drawImage(this.lightCanvas, 0, 0, lw, lh, 0, 0, viewW, viewH);

    if (this.glowQueue.length > 0) {
      mainCtx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.glowQueue.length; i++) {
        const gl = this.glowQueue[i];
        const cGrad = mainCtx.createRadialGradient(gl.sx, gl.sy, gl.sr * 0.05, gl.sx, gl.sy, gl.sr);
        cGrad.addColorStop(0, `rgba(${gl.rgb}, ${gl.alpha.toFixed(3)})`);
        cGrad.addColorStop(0.55, `rgba(${gl.rgb}, ${(gl.alpha * 0.38).toFixed(3)})`);
        cGrad.addColorStop(1, `rgba(${gl.rgb}, 0)`);
        mainCtx.fillStyle = cGrad;
        mainCtx.beginPath();
        mainCtx.arc(gl.sx, gl.sy, gl.sr, 0, Math.PI * 2);
        mainCtx.fill();
      }
    }

    mainCtx.restore();
  }
}
