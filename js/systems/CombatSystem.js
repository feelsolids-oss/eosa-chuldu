import { HERO_CONFIG } from "../config/heroConfig.js";
import { CODEX_ITEMS } from "../config/gameData.js";

function clamp(min, max, v) {
  return Math.max(min, Math.min(max, v));
}

export class CombatSystem {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;

    // 35ms 히트스톱 & 내부 쿨다운
    this.hitstopTimer = 0;
    this.hitstopCooldown = 0;

    // 카메라 감쇠·방향성 쉐이크 (연속 타격 누적 상한 클램핑 적용)
    this.shakeIntensity = 0;
    this.shakeTimer = 0;
    this.shakeMaxDuration = 0.16;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.shakePhase = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;

    // 바닥 드랍 루팅 오브젝트 (자석 루팅)
    this.lootDrops = [];

    // 아군 이펙트 및 플로팅 텍스트
    this.suppressVfx = false;
    this.floatingTexts = [];
    this.slashArcs = [];
    this.shockwaves = [];
    this.lightningBolts = [];
    this.particles = [];
    this.arrestSoldiers = [];
    this.arrestArrows = [];
    this.arrestActionFx = [];
    this.eliteSoldierSprites = this.buildEliteSoldierSpriteCache();
    this.eliteSoldierSheetFrames = null;
    this.loadEliteSoldierSheetSprites();

    // 적 원거리 투사체 및 5대 보스 설화 기믹 장판/낙하물
    this.enemyProjectiles = [];
    this.poisonZones = [];    // 1-3 용담 흑린 이무기: 수몰 독안개 장판
    this.groundHazards = [];  // 1-4 흑사또 관인 낙하, 1-5 대도깨비 왕 천지 돌탑 낙하 & 금척 뇌전 파동
  }

  clearStageHazards() {
    this.enemyProjectiles.length = 0;
    this.poisonZones.length = 0;
    this.groundHazards.length = 0;
    this.arrestSoldiers.length = 0;
    this.arrestArrows.length = 0;
    this.arrestActionFx.length = 0;
  }

  /**
   * 3종 정예 조선 관군(궁수 · 창수 · 검수) 64x64 오프스크린 미니 스프라이트 캐시 생성
   * - 110명 동시 출두 시에도 단일 drawImage로 60FPS 유지 (남색·홍색 두정갑, 황금 징, 깃털 전립, 고유 무구)
   */
  buildEliteSoldierSpriteCache() {
    if (typeof document === "undefined") return null;
    const roles = ["archer", "spearman", "swordsman"];
    const cache = {};

    for (const role of roles) {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const g = c.getContext("2d");
      if (!g) continue;

      // 기준 발밑 중심 (32, 56), 오른쪽(+X)을 바라보는 정면-측면 2.5D 포즈
      // 1. 발밑 그림자
      g.fillStyle = "rgba(0, 0, 0, 0.36)";
      g.beginPath();
      g.ellipse(32, 56, 13, 5, 0, 0, Math.PI * 2);
      g.fill();

      // 2. 다리·행전·미투리
      g.fillStyle = "#0F172A";
      g.fillRect(26, 44, 5, 11);
      g.fillRect(33, 44, 5, 11);
      g.fillStyle = "#CBD5E1";
      g.fillRect(26, 51, 5, 2.5);
      g.fillRect(33, 51, 5, 2.5);

      // 3. 궁수 등 뒤 화살통 (본체 뒤 레이어)
      if (role === "archer") {
        g.save();
        g.translate(23, 30);
        g.rotate(-0.35);
        g.fillStyle = "#7C2D12";
        g.fillRect(-3, -6, 6, 16);
        g.strokeStyle = "#FFD166";
        g.lineWidth = 1;
        g.strokeRect(-3, -6, 6, 16);
        // 화살 깃 3개
        g.fillStyle = "#38E4AE";
        g.fillRect(-2.5, -10, 1.5, 4);
        g.fillRect(0, -11, 1.5, 5);
        g.fillRect(2, -9.5, 1.5, 3.5);
        g.restore();
      }

      // 4. 조선 관군 두정갑(남색 바탕 + 홍색 전복 + 황금 징 장식)
      g.fillStyle = "#1B263B";
      g.beginPath();
      g.roundRect(23, 27, 18, 20, 4);
      g.fill();
      g.strokeStyle = "rgba(226, 232, 240, 0.55)";
      g.lineWidth = 1.1;
      g.stroke();

      // 홍색 두정갑 가슴/치마 패널
      g.fillStyle = "#9B2226";
      g.fillRect(25, 29, 14, 15);
      // 황금 두정갑 징(Studs) & 허리띠
      g.fillStyle = "#FFD166";
      for (const sx of [27, 32, 37]) {
        g.fillRect(sx - 0.8, 31, 1.6, 1.6);
        g.fillRect(sx - 0.8, 35, 1.6, 1.6);
      }
      g.fillStyle = "#D94E34";
      g.fillRect(23, 39, 18, 3);
      g.fillStyle = "#FFD166";
      g.fillRect(30, 39, 4, 3);

      // 어깨 철갑 견갑 (창수 강조, 전 병종 공통 금속 림)
      g.fillStyle = role === "spearman" ? "#94A3B8" : "#334155";
      g.strokeStyle = "#FFD166";
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(20, 27, 6, 7, 2);
      g.roundRect(38, 27, 6, 7, 2);
      g.fill();
      g.stroke();

      // 5. 얼굴 & 깃털 전립(조선 군관 모자)
      g.fillStyle = "#E9C8A6";
      g.beginPath();
      g.arc(32, 22, 5.8, 0, Math.PI * 2);
      g.fill();

      // 전립 챙 & 모체
      g.fillStyle = "#0B101B";
      g.fillRect(20, 16.5, 24, 3);
      g.beginPath();
      g.arc(32, 16.5, 6.5, Math.PI, 0);
      g.fill();
      // 황금 전립 테두리 & 붉은 상모 깃털
      g.fillStyle = "#FFD166";
      g.fillRect(20, 16, 24, 1.2);
      g.fillStyle = "#EF476F";
      g.beginPath();
      g.moveTo(32, 9);
      g.quadraticCurveTo(25, 6, 21, 12);
      g.quadraticCurveTo(27, 11, 32, 12);
      g.closePath();
      g.fill();

      // 6. 클래스별 고유 무구 (궁수: 각궁 / 창수: 붉은 술 장창 / 검수: 파란 술 환도)
      if (role === "archer") {
        // 조선 각궁(활) & 청록 바람 화살
        g.strokeStyle = "#B08968";
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(40, 33, 12, -Math.PI * 0.44, Math.PI * 0.44);
        g.stroke();
        // 시위
        g.strokeStyle = "#E2E8F0";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(41, 21.5);
        g.lineTo(35, 33);
        g.lineTo(41, 44.5);
        g.stroke();
        // 장전된 청록 화살
        g.strokeStyle = "#38E4AE";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(35, 33);
        g.lineTo(54, 33);
        g.stroke();
        g.fillStyle = "#E2FCEF";
        g.beginPath();
        g.moveTo(57, 33);
        g.lineTo(52, 30.5);
        g.lineTo(52, 35.5);
        g.closePath();
        g.fill();
      } else if (role === "spearman") {
        // 붉은 술이 달린 장창 (비스듬히 전방 겨눔)
        g.strokeStyle = "#B08968";
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(14, 42);
        g.lineTo(50, 22);
        g.stroke();
        // 붉은 창술 장식
        g.fillStyle = "#EF476F";
        g.beginPath();
        g.moveTo(48, 23);
        g.lineTo(43, 29);
        g.lineTo(49, 28);
        g.closePath();
        g.fill();
        // 은백색 장창 날
        g.fillStyle = "#F8FAFC";
        g.beginPath();
        g.moveTo(61, 16);
        g.lineTo(48, 20);
        g.lineTo(51, 25);
        g.closePath();
        g.fill();
      } else {
        // 검수: 환도(굽은 조선 검) + 파란 술 장식
        g.strokeStyle = "#F8FAFC";
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(40, 35);
        g.quadraticCurveTo(49, 29, 55, 19);
        g.stroke();
        // 황금 코등이(칼자루)
        g.fillStyle = "#FFD166";
        g.fillRect(37, 34, 6, 2.5);
        // 파란 술 장식
        g.strokeStyle = "#38BDF8";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(38, 37);
        g.quadraticCurveTo(35, 42, 39, 46);
        g.stroke();
      }

      cache[role] = c;
    }
    return cache;
  }

  /**
   * 첨부된 정예 병졸 3종(궁수·창수·검수) 실제 스프라이트 시트 비동기 슬라이싱 & 어두운 격자 배경 투명화
   * - 로딩 완료 전에는 buildEliteSoldierSpriteCache() 폴백이 에러 없이 즉시 렌더링됨
   * - Int32Array 4면 외곽 BFS Flood-Fill로 짙은 회색 격자 배경만 제거하고 캐릭터 흑색 외곽선·두정갑 보존
   */
  loadEliteSoldierSheetSprites() {
    if (typeof Image === "undefined" || typeof document === "undefined") return;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        if (!iw || !ih) return;

        // 1024x576 시트 실측 격자 내부 여백(경계선 3px 안쪽) 정규화 UV 좌표
        const rows = {
          archer: { y0: 55 / 576, yh: 129 / 576 },
          spearman: { y0: 240 / 576, yh: 128 / 576 },
          swordsman: { y0: 425 / 576, yh: 128 / 576 }
        };
        const cols = {
          idle: { x0: 22 / 1024, xw: 117 / 1024 },
          attack1: { x0: 145 / 1024, xw: 117 / 1024 },
          attack2: { x0: 268 / 1024, xw: 117 / 1024 },
          run: { x0: 391 / 1024, xw: 117 / 1024 },
          attack3: { x0: 515 / 1024, xw: 117 / 1024 }
        };

        const outW = 96;
        const outH = 104;
        const totalPx = outW * outH;
        const queue = new Int32Array(totalPx);
        const visited = new Uint8Array(totalPx);
        const frames = {};

        const isDarkGridBg = (r, g, b) => {
          const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
          // 어두운 무채색 격자(#181818~#424242, 채도차 <= 16)만 제거, 캐릭터 진한 흑색 윤곽선(<18) 보존
          return minC >= 18 && maxC <= 68 && (maxC - minC) <= 16;
        };

        for (const [role, rUv] of Object.entries(rows)) {
          frames[role] = {};
          const sy = Math.round(rUv.y0 * ih);
          const sh = Math.round(rUv.yh * ih);

          for (const [pose, cUv] of Object.entries(cols)) {
            const sx = Math.round(cUv.x0 * iw);
            const sw = Math.round(cUv.xw * iw);

            const c = document.createElement("canvas");
            c.width = outW;
            c.height = outH;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            if (!ctx) continue;

            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
            const imgData = ctx.getImageData(0, 0, outW, outH);
            const d = imgData.data;

            visited.fill(0);
            let head = 0;
            let tail = 0;

            const trySeed = (x, y) => {
              const idx = y * outW + x;
              if (visited[idx]) return;
              const p = idx << 2;
              if (isDarkGridBg(d[p], d[p + 1], d[p + 2])) {
                visited[idx] = 1;
                queue[tail++] = idx;
              }
            };

            // 4면 외곽 시드 등록
            for (let x = 0; x < outW; x++) {
              trySeed(x, 0);
              trySeed(x, outH - 1);
            }
            for (let y = 1; y < outH - 1; y++) {
              trySeed(0, y);
              trySeed(outW - 1, y);
            }

            // 고속 정수 포인터 BFS Flood-Fill
            while (head < tail) {
              const idx = queue[head++];
              const p = idx << 2;
              d[p + 3] = 0;

              const x = idx % outW;
              const y = (idx - x) / outW;

              if (x > 0) trySeed(x - 1, y);
              if (x < outW - 1) trySeed(x + 1, y);
              if (y > 0) trySeed(x, y - 1);
              if (y < outH - 1) trySeed(x, y + 1);
            }

            // 1px 경계 안티앨리어싱 회색 테두리 정리
            for (let y = 1; y < outH - 1; y++) {
              for (let x = 1; x < outW - 1; x++) {
                const idx = y * outW + x;
                const p = idx << 2;
                if (d[p + 3] === 0) continue;
                const r = d[p];
                const g = d[p + 1];
                const b = d[p + 2];
                const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
                const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
                if (minC >= 18 && maxC <= 80 && (maxC - minC) <= 18) {
                  if (
                    d[((idx - 1) << 2) + 3] === 0 ||
                    d[((idx + 1) << 2) + 3] === 0 ||
                    d[((idx - outW) << 2) + 3] === 0 ||
                    d[((idx + outW) << 2) + 3] === 0
                  ) {
                    d[p + 3] = 0;
                  }
                }
              }
            }

            ctx.putImageData(imgData, 0, 0);
            frames[role][pose] = c;
          }
        }

        this.eliteSoldierSheetFrames = frames;
      } catch (_err) {
        // 로드/슬라이싱 실패 시 기본 buildEliteSoldierSpriteCache() 폴백 유지
      }
    };
    img.src = "./assets/soldiers/elite_soldiers_sheet.webp";
  }

  /**
   * 어사출두! 발동 시 마패 품계(1~5단계)별 정예 병졸 3종(궁수·창수·검수 1:1:1) 대규모 2파도 사방 포위 출두
   * - 1단계(목마패): 30명 / 2단계: 50명 / 3단계: 70명 / 4단계: 90명 / 5단계(옥마패): 110명
   * - 외곽 링: 궁수 부대(바람 화살 일제 사격) / 중간 링: 창수(찌르기·반월 휩쓸기) / 내부 링: 검수(검기 베기·역베기)
   * - 최대 10기(보스 우선) 포박 결박, 절전 모드(suppressVfx) 시 판정만 100% 유지
   */
  triggerChulduArrestSquad(hero, monsters = []) {
    const alive = (monsters || []).filter(
      (m) => !m.dead && Math.hypot(m.x - hero.x, m.y - hero.y) <= 420
    );
    alive.sort((a, b) => {
      if (a.isBoss !== b.isBoss) return a.isBoss ? -1 : 1;
      return Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y);
    });
    const targets = alive.slice(0, 10);

    for (const m of targets) {
      m.applyArrest(m.isBoss ? 2.4 : 2.2);
    }

    if (this.suppressVfx) {
      return targets;
    }

    const tier = Math.max(1, Math.min(5, Number(hero.getCurrentMapaeTier?.() || 1)));
    const soldierCount = 30 + (tier - 1) * 20; // 30 / 50 / 70 / 90 / 110명
    const wave1Count = Math.ceil(soldierCount * 0.55); // 전반 55%, 후반 45%(+0.14s)

    this.arrestSoldiers.length = 0;
    this.arrestArrows.length = 0;
    this.arrestActionFx.length = 0;

    const roles = ["archer", "spearman", "swordsman"];

    for (let i = 0; i < soldierCount; i++) {
      const role = roles[i % 3]; // 1:1:1 균등 분배
      const isWave2 = i >= wave1Count;
      const delay = isWave2 ? 0.14 + Math.random() * 0.05 : Math.random() * 0.04;

      // 상·하·좌·우 4방위 외곽 스폰 좌표
      const side = i % 4;
      let startX = hero.x;
      let startY = hero.y;
      if (side === 0) {
        startX = hero.x + (Math.random() * 2 - 1) * 460;
        startY = hero.y - (270 + Math.random() * 110);
      } else if (side === 1) {
        startX = hero.x + (Math.random() * 2 - 1) * 460;
        startY = hero.y + (270 + Math.random() * 110);
      } else if (side === 2) {
        startX = hero.x - (380 + Math.random() * 130);
        startY = hero.y + (Math.random() * 2 - 1) * 310;
      } else {
        startX = hero.x + (380 + Math.random() * 130);
        startY = hero.y + (Math.random() * 2 - 1) * 310;
      }

      const target = targets.length > 0 ? targets[i % targets.length] : null;
      const centerX = target ? target.x : hero.x;
      const centerY = target ? target.y : hero.y;
      const encAng = (Math.PI * 2 * i) / soldierCount + (Math.random() - 0.5) * 0.32;

      // 병종별 3중 포위 진형 반경 (외곽: 궁수 / 중간: 창수 / 내부: 검수)
      let ringDist;
      if (role === "archer") {
        ringDist = (target ? target.radius : 20) + 155 + Math.random() * 65;
      } else if (role === "spearman") {
        ringDist = (target ? target.radius : 18) + 64 + Math.random() * 40;
      } else {
        ringDist = (target ? target.radius : 16) + 28 + Math.random() * 28;
      }

      const goalX = centerX + Math.cos(encAng) * ringDist;
      const goalY = centerY + Math.sin(encAng) * (ringDist * 0.76);

      // 포박 붉은 밧줄 연결 (중간/내부 링 병졸 중 일정 비율)
      const hasRope = Boolean(target) && role !== "archer" && (i < targets.length * (1 + Math.min(4, tier)));

      this.arrestSoldiers.push({
        role,
        x: startX,
        y: startY,
        startX,
        startY,
        goalX,
        goalY,
        aimX: centerX,
        aimY: centerY,
        target,
        hasRope,
        facingRight: centerX >= goalX,
        delay,
        rushDur: role === "swordsman" ? 0.22 + Math.random() * 0.06 : 0.26 + Math.random() * 0.08,
        actionTimer: 0.14 + Math.random() * 0.28,
        actionCount: 0,
        swingPulse: 0,
        age: 0,
        maxLife: 4.75 + delay + Math.random() * 0.15
      });
    }

    this.spawnFloatingText(
      hero.x,
      hero.y - 88,
      `🪢 어사출두! 정예 관군 ${soldierCount}명 (궁·창·검) 포위 포박!`,
      "#FFD166",
      18,
      true
    );
    this.spawnShockwave(hero.x, hero.y, 290, "#FF4D6D", 0.38);
    this.addCameraShake(10.5, 0.32, { dirX: 0, dirY: 1 });
    return targets;
  }

  /**
   * 명중 vs 회피 공식:
   * hitChance = clamp(0.25, 1.0, 0.85 + (heroAccuracy - monsterEvasion) * 0.015)
   */
  computeHitChance(heroAccuracy, monsterEvasion) {
    return clamp(0.25, 1.0, 0.85 + (heroAccuracy - monsterEvasion) * 0.015);
  }

  resolveHeroAttack(hero, monster, opts = {}) {
    if (!monster || monster.dead) return false;

    const baseAcc = hero.stats ? hero.stats.accuracy : HERO_CONFIG.baseStats.accuracy;
    const hitChance = this.computeHitChance(baseAcc, monster.evasion);

    // MISS 판정
    if (Math.random() > hitChance) {
      this.spawnFloatingText(
        monster.x + (Math.random() * 18 - 9),
        monster.y - monster.radius * 1.8,
        "빗나감 (MISS)",
        "#94A3B8",
        13,
        false
      );
      return false;
    }

    // 데미지 및 치명타 연산
    const atk = hero.stats ? hero.stats.atk : HERO_CONFIG.baseStats.atk;
    const critRate = hero.stats ? hero.stats.critRate : HERO_CONFIG.baseStats.critRate;
    const critDmg = hero.stats ? hero.stats.critDamage : HERO_CONFIG.baseStats.critDamage;
    const dmgMult = opts.dmgMult || 1.0;

    const isCrit = Math.random() < critRate;
    const variance = 0.93 + Math.random() * 0.14;
    let rawDmg = atk * dmgMult * variance;
    if (isCrit) {
      rawDmg *= critDmg;
      if (typeof this.callbacks.onCritHit === "function") {
        this.callbacks.onCritHit();
      }
    }
    if (monster.isBoss === true) {
      rawDmg *= (1 + (hero.stats?.bossDmgMult || 0));
    }

    const wasVulnerable = monster.vulnerableTimer > 0;
    const dealt = monster.takeDamage(rawDmg);
    hero.addMapaeGauge(HERO_CONFIG.mapaeSystem.gainPerHit);

    // 넉백 및 피격 탄성 반동(Hit React & Squash-Stretch) 적용
    const dx = monster.x - hero.x;
    const dy = monster.y - hero.y;
    const dist = Math.hypot(dx, dy) || 1;
    monster.applyKnockback(dx / dist, dy / dist, opts.knockback || 6);
    if (typeof monster.triggerHitReact === "function") {
      monster.triggerHitReact(dx / dist, dy / dist, isCrit);
    }

    // 일일 던전 보너스 몬스터(엽전 궤짝 도깨비): 타격당 대량 엽전 파티클 및 실물 엽전 산란
    if (monster.isMimic) {
      this.scatterMimicHitCoins(monster);
    }

    // 타격 스파크 & 플로팅 데미지
    this.spawnHitSparks(monster.x, monster.y - 14, isCrit ? "#FFD166" : (opts.hitColor || "#38E4AE"), isCrit ? 9 : 5);
    const dmgPrefix = isCrit ? "치명! " : (wasVulnerable ? "약점! " : "");
    this.spawnFloatingText(
      monster.x + (Math.random() * 20 - 10),
      monster.y - monster.radius * 1.9,
      `${dmgPrefix}${dealt.toLocaleString()}`,
      isCrit || wasVulnerable ? "#FFD166" : "#F8FAFC",
      isCrit ? 17 : 14,
      isCrit || wasVulnerable
    );

    // 35ms 히트스톱 & 강도별·방향성 감쇠 카메라 쉐이크
    const dirX = dx / dist;
    const dirY = dy / dist;
    const isHeavyBlow = Boolean(isCrit || opts.isSkill || opts.step === 3 || monster.dead);
    if (isHeavyBlow && this.hitstopCooldown <= 0) {
      this.hitstopTimer = 0.035;
      this.hitstopCooldown = 0.22;
      const shakePower = isCrit ? 5.2 : (opts.isSkill ? 4.8 : (opts.step === 3 ? 4.4 : 3.2));
      this.addCameraShake(shakePower, isCrit || opts.isSkill ? 0.14 : 0.11, { dirX, dirY });
    } else {
      this.addCameraShake(opts.step === 3 ? 3.2 : 1.7, 0.075, { dirX, dirY });
    }

    if (monster.dead) {
      this.handleMonsterDeath(hero, monster);
    }

    return true;
  }

  scatterMimicHitCoins(monster) {
    const [minG, maxG] = monster.def.hitGold || [16, 30];
    const totalGold = Math.floor(minG + Math.random() * (maxG - minG + 1));
    const pieces = 3;
    const perPiece = Math.max(1, Math.round(totalGold / pieces));

    this.spawnHitSparks(monster.x, monster.y - 18, "#FFD166", 12);
    for (let i = 0; i < pieces; i++) {
      this.spawnLootObject(monster.x, monster.y - 8, {
        kind: "gold",
        amount: i === pieces - 1 ? Math.max(1, totalGold - perPiece * (pieces - 1)) : perPiece
      });
    }
  }

  handleMonsterDeath(hero, monster) {
    hero.addMapaeGauge(HERO_CONFIG.mapaeSystem.gainPerKill);
    this.spawnHitSparks(monster.x, monster.y - 12, monster.accent || "#FFD166", monster.isBoss ? 22 : 11);
    if (monster.isBoss) {
      this.spawnShockwave(monster.x, monster.y, 145, "#FFD166", 0.45);
      this.addCameraShake(8, 0.26);
    }

    const drops = monster.rollDrops();

    // 엽전 드랍 생성
    const coinStacks = monster.isBoss || monster.isMimic ? 5 : 1;
    const perStack = Math.max(1, Math.round(drops.goldAmount / coinStacks));
    for (let i = 0; i < coinStacks; i++) {
      this.spawnLootObject(monster.x, monster.y, {
        kind: "gold",
        amount: i === coinStacks - 1 ? Math.max(1, drops.goldAmount - perStack * (coinStacks - 1)) : perStack
      });
    }

    // 포박 상태 또는 어사출두! 피버 중 처치 시 은닉 엽전 색출 보너스 (+25% 추가 지급)
    if (monster.arrestTimer > 0 || monster.isArrested || hero.isFever) {
      const hiddenGold = Math.max(2, Math.round(drops.goldAmount * 0.25));
      this.spawnLootObject(monster.x, monster.y - 8, {
        kind: "gold",
        amount: hiddenGold
      });
      this.spawnHitSparks(monster.x, monster.y - 16, "#FFD166", 8);
      if (monster.isBoss || Math.random() < 0.35) {
        this.spawnFloatingText(
          monster.x,
          monster.y - monster.radius * 2.2,
          `🪙 은닉 엽전 색출 +${hiddenGold}`,
          "#FFD166",
          13,
          monster.isBoss
        );
      }
    }

    // 도깨비 혼불 드랍
    for (let i = 0; i < drops.soulCount; i++) {
      this.spawnLootObject(monster.x, monster.y, {
        kind: "soul",
        amount: 1
      });
    }

    // 도감 특산물/전리품 드랍
    for (const itemId of drops.codexDrops) {
      const meta = CODEX_ITEMS.find((c) => c.id === itemId);
      this.spawnLootObject(monster.x, monster.y, {
        kind: "codex",
        itemId,
        emoji: meta ? meta.emoji : "📜",
        label: meta ? meta.name : itemId
      });
    }

    if (typeof this.callbacks.onMonsterKilled === "function") {
      this.callbacks.onMonsterKilled(monster, drops.exp);
    }
  }

  // ===== 보스 및 원거리 몬스터 기믹 스폰 API =====

  requestMinionSummon(templateKey, x, y, count) {
    if (typeof this.callbacks.onSpawnMinions === "function") {
      this.callbacks.onSpawnMinions(templateKey, x, y, count);
    }
  }

  spawnEnemyProjectile(cfg) {
    const dx = cfg.targetX - cfg.x;
    const dy = cfg.targetY - cfg.y;
    const dist = Math.hypot(dx, dy) || 1;
    const spd = cfg.speed || 250;
    this.enemyProjectiles.push({
      x: cfg.x,
      y: cfg.y,
      vx: (dx / dist) * spd,
      vy: (dy / dist) * spd,
      dmg: cfg.dmg || 18,
      color: cfg.color || "#C77DFF",
      life: 2.2
    });
  }

  spawnPoisonMistZone(cfg) {
    this.poisonZones.push({
      x: cfg.x,
      y: cfg.y,
      radius: cfg.radius || 130,
      dps: cfg.dps || 25,
      life: cfg.duration || 5.0,
      maxLife: cfg.duration || 5.0,
      tickAccum: 0.4
    });
  }

  spawnSealStrikeHazard(cfg) {
    this.groundHazards.push({
      kind: "seal",
      x: cfg.x,
      y: cfg.y,
      radius: cfg.radius || 86,
      delay: cfg.delay || 0.88,
      maxDelay: cfg.delay || 0.88,
      dmg: cfg.dmg || 80,
      stunSec: cfg.stunSec || 1.2,
      impactLife: 0,
      triggered: false
    });
  }

  spawnPagodaDropHazard(cfg) {
    this.groundHazards.push({
      kind: "pagoda",
      x: cfg.x,
      y: cfg.y,
      radius: cfg.radius || 74,
      delay: cfg.delay || 0.9,
      maxDelay: cfg.delay || 0.9,
      dmg: cfg.dmg || 110,
      stunSec: cfg.stunSec || 1.0,
      impactLife: 0,
      triggered: false
    });
  }

  spawnThunderWaveHazard(cfg) {
    this.groundHazards.push({
      kind: "thunder_wave",
      x: cfg.x,
      y: cfg.y,
      radius: cfg.radius || 215,
      delay: cfg.delay || 0.85,
      maxDelay: cfg.delay || 0.85,
      dmg: cfg.dmg || 120,
      stunSec: 0,
      impactLife: 0,
      triggered: false
    });
  }

  spawnLootObject(x, y, payload) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 45 + Math.random() * 70;
    this.lootDrops.push({
      x,
      y,
      z: 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.65,
      vz: 115 + Math.random() * 50,
      age: 0,
      magnetized: false,
      ...payload
    });
  }

  /**
   * 강도별·방향성 감쇠 화면 흔들림 (절전 모드 suppressVfx 시 생략, 최대 진폭 12.5px 상한 클램핑)
   */
  addCameraShake(intensity, duration = 0.12, opts = {}) {
    if (this.suppressVfx) return;
    const MAX_SHAKE = 12.5;
    const clamped = Math.min(MAX_SHAKE, Math.max(0.5, Number(intensity) || 0));
    if (clamped >= this.shakeIntensity * 0.85) {
      this.shakeIntensity = Math.min(MAX_SHAKE, Math.max(this.shakeIntensity, clamped));
      this.shakeMaxDuration = Math.max(0.06, duration);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
      const len = Math.hypot(opts.dirX || 0, opts.dirY || 0);
      if (len > 0.01) {
        this.shakeDirX = opts.dirX / len;
        this.shakeDirY = opts.dirY / len;
      } else {
        this.shakeDirX = 0;
        this.shakeDirY = 0;
      }
    }
  }

  spawnFloatingText(x, y, text, color = "#FFFFFF", size = 14, boldPop = false) {
    if (this.suppressVfx) return;
    if (this.floatingTexts.length > 55) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 24,
      vy: boldPop ? -58 : -42,
      text,
      color,
      size,
      boldPop,
      life: boldPop ? 0.85 : 0.72,
      maxLife: boldPop ? 0.85 : 0.72
    });
  }

  spawnSlashArc(cfg) {
    if (this.suppressVfx) return;
    const step = cfg.step || 1;
    const baseDur = cfg.isCrescentSkill
      ? 0.34
      : step === 3
        ? (cfg.weaponRarity === "legendary" ? 0.28 : 0.25)
        : step === 2
          ? 0.21
          : 0.19;
    this.slashArcs.push({
      x: cfg.x,
      y: cfg.y,
      angle: cfg.angle,
      radius: cfg.radius,
      arcRad: (cfg.arcDeg * Math.PI) / 180,
      color: cfg.color || "#38E4AE",
      outerColor: cfg.outerColor || null,
      weaponRarity: cfg.weaponRarity || "common",
      isCrescentSkill: Boolean(cfg.isCrescentSkill),
      swordSprite: cfg.swordSprite || null,
      step,
      life: baseDur,
      maxLife: baseDur
    });
  }

  spawnShockwave(x, y, maxRadius, color = "#38E4AE", duration = 0.35) {
    if (this.suppressVfx) return;
    this.shockwaves.push({
      x,
      y,
      maxRadius,
      color,
      life: duration,
      maxLife: duration
    });
  }

  spawnLightningBolt(x, y) {
    if (this.suppressVfx) return;
    const segments = [];
    let curX = x + (Math.random() * 30 - 15);
    let curY = y - 280;
    const steps = 7;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const nextX = i === steps ? x : x + (Math.random() * 36 - 18);
      const nextY = y - 280 * (1 - t);
      segments.push({ x0: curX, y0: curY, x1: nextX, y1: nextY });
      curX = nextX;
      curY = nextY;
    }
    this.lightningBolts.push({
      x,
      y,
      segments,
      life: 0.28,
      maxLife: 0.28
    });
    this.spawnShockwave(x, y, 42, "#FFD166", 0.24);
    this.spawnHitSparks(x, y - 6, "#FFD166", 10);
  }

  spawnHitSparks(x, y, color, count = 6) {
    if (this.suppressVfx) return;
    if (this.particles.length > 170) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 2.2 + Math.random() * 2.8,
        color,
        life: 0.24 + Math.random() * 0.16,
        maxLife: 0.40
      });
    }
  }

  spawnFootDust(x, y, color = "#38E4AE") {
    if (this.suppressVfx) return;
    if (this.particles.length > 170) return;
    this.particles.push({
      x: x + (Math.random() * 12 - 6),
      y: y + (Math.random() * 6 - 3),
      vx: (Math.random() - 0.5) * 20,
      vy: -14 - Math.random() * 16,
      size: 2.5 + Math.random() * 2,
      color,
      life: 0.26,
      maxLife: 0.26
    });
  }

  updateTimers(rawDt) {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
    }
    if (this.hitstopCooldown > 0) {
      this.hitstopCooldown = Math.max(0, this.hitstopCooldown - rawDt);
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      if (this.shakeTimer === 0 || this.suppressVfx) {
        this.shakeIntensity = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
        this.shakeDirX = 0;
        this.shakeDirY = 0;
      } else {
        const ratio = Math.min(1, this.shakeTimer / Math.max(0.06, this.shakeMaxDuration));
        const damped = this.shakeIntensity * Math.pow(ratio, 1.55);
        this.shakePhase += rawDt * 68;
        const osc = Math.sin(this.shakePhase);
        const jitterX = (Math.random() * 2 - 1) * damped * 0.48;
        const jitterY = (Math.random() * 2 - 1) * damped * 0.48;
        const hasDir = Math.abs(this.shakeDirX) > 0.01 || Math.abs(this.shakeDirY) > 0.01;
        if (hasDir) {
          this.shakeOffsetX = this.shakeDirX * damped * 0.85 * osc + jitterX;
          this.shakeOffsetY = this.shakeDirY * damped * 0.85 * osc + jitterY;
        } else {
          this.shakeOffsetX = osc * damped * 0.72 + jitterX;
          this.shakeOffsetY = Math.cos(this.shakePhase * 1.17) * damped * 0.72 + jitterY;
        }
      }
    }
  }

  /**
   * 일일 던전 종료/퇴장 시 바닥에 남은 미회수 엽전·혼불·전리품 즉시 전량 회수
   */
  collectAllRemainingLoot() {
    if (this.lootDrops.length === 0) return { gold: 0, soul: 0 };
    let gold = 0;
    let soul = 0;
    while (this.lootDrops.length > 0) {
      const item = this.lootDrops.pop();
      if (item.kind === "gold") gold += item.amount || 0;
      else if (item.kind === "soul") soul += item.amount || 0;
      if (typeof this.callbacks.onLootCollected === "function") {
        this.callbacks.onLootCollected(item);
      }
    }
    return { gold, soul };
  }

  updateWorldEffects(dt, hero, extraFieldDropCount = 0) {
    // 1. 적 원거리 투사체(자색 도깨비불) 업데이트
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      if (ep.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (Math.hypot(ep.x - hero.x, ep.y - (hero.y - 16)) <= hero.hurtboxRadius + 10) {
        const dealt = hero.takeDamage(ep.dmg);
        if (dealt > 0) {
          this.spawnFloatingText(hero.x, hero.y - 48, `-${dealt}`, "#E0AAFF", 13, false);
          this.spawnHitSparks(ep.x, ep.y, ep.color, 5);
        }
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // 2. 용담 흑린 이무기 '수몰 독안개 장판' 업데이트 (초당 25 지속 피해 + 5초간 명중 -30 디버프)
    for (let i = this.poisonZones.length - 1; i >= 0; i--) {
      const pz = this.poisonZones[i];
      pz.life -= dt;
      if (pz.life <= 0) {
        this.poisonZones.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(hero.x - pz.x, hero.y - pz.y);
      if (dist <= pz.radius) {
        const newlyDebuffed = hero.applyAccDebuff(30, 5.0);
        if (newlyDebuffed) {
          this.spawnFloatingText(hero.x, hero.y - 66, "수몰 독안개! 명중 -30 (5초)", "#FF758F", 14, true);
        }
        pz.tickAccum += dt;
        if (pz.tickAccum >= 0.5) {
          pz.tickAccum -= 0.5;
          const dealt = hero.takeDamage(pz.dps * 0.5, true); // 초당 25 독 피해 고정(0.5초당 12~13)
          if (dealt > 0) {
            this.spawnFloatingText(hero.x + (Math.random() * 16 - 8), hero.y - 50, `독 -${dealt}`, "#FF4D6D", 13, false);
          }
        }
      }
    }

    // 3. 흑사또 관인 낙하 / 대도깨비 왕 천지 돌탑 낙하 & 금척 뇌전 파동 업데이트
    for (let i = this.groundHazards.length - 1; i >= 0; i--) {
      const hz = this.groundHazards[i];
      if (!hz.triggered) {
        hz.delay -= dt;
        if (hz.delay <= 0) {
          hz.triggered = true;
          hz.impactLife = 0.42;

          if (hz.kind === "thunder_wave") {
            this.spawnShockwave(hz.x, hz.y, hz.radius, "#FFD166", 0.44);
            this.spawnShockwave(hz.x, hz.y, hz.radius * 0.58, "#FFFFFF", 0.28);
            this.spawnHitSparks(hz.x, hz.y, "#FFD166", 18);
            for (let k = 0; k < 5; k++) {
              const a = (Math.PI * 2 * k) / 5 + Math.random() * 0.4;
              this.spawnLightningBolt(hz.x + Math.cos(a) * (hz.radius * 0.78), hz.y + Math.sin(a) * (hz.radius * 0.55));
            }
          } else {
            const impactColor = hz.kind === "seal" ? "#FF3B30" : "#FFD166";
            this.spawnShockwave(hz.x, hz.y, hz.radius * 1.12, "#FF4D6D", 0.38);
            this.spawnShockwave(hz.x, hz.y, hz.radius * 0.65, impactColor, 0.26);
            this.spawnHitSparks(hz.x, hz.y, impactColor, 18);
          }
          this.addCameraShake(hz.kind === "thunder_wave" ? 10.5 : 8.5, 0.26, { dirX: 0, dirY: 1 });
          if (typeof this.callbacks.onBossImpact === "function") {
            this.callbacks.onBossImpact(hz.kind === "thunder_wave" ? "thunder" : "heavy");
          }

          const dist = Math.hypot(hero.x - hz.x, hero.y - hz.y);
          if (dist <= hz.radius + hero.hurtboxRadius) {
            const dealt = hero.takeDamage(hz.dmg);
            if (hz.stunSec > 0) {
              hero.applyStun(hz.stunSec);
            }
            if (dealt > 0) {
              const label = hz.kind === "seal" ? `관인! -${dealt}` : hz.kind === "pagoda" ? `돌탑! -${dealt}` : `금척뇌전! -${dealt}`;
              this.spawnFloatingText(hero.x, hero.y - 60, label, "#FF595E", 16, true);
            }
          }
        }
      } else {
        hz.impactLife -= dt;
        if (hz.impactLife <= 0) {
          this.groundHazards.splice(i, 1);
        }
      }
    }

    // 4. 자석 루팅 업데이트 (스폰 후 1.1초 / 피버 중 0.35초 경과 또는 필드 드랍 35개 초과 시 거리 무관 전체 맵 가속 흡수)
    const totalFieldDrops = this.lootDrops.length + extraFieldDropCount;
    const globalMagnetDelay = hero.isFever ? 0.35 : 1.1;

    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const item = this.lootDrops[i];
      item.age += dt;

      if (!item.magnetized) {
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.vx *= Math.pow(0.02, dt);
        item.vy *= Math.pow(0.02, dt);

        if (item.z > 0 || item.vz !== 0) {
          item.z += item.vz * dt;
          item.vz -= 460 * dt;
          if (item.z <= 0) {
            item.z = 0;
            item.vz = 0;
          }
        }

        const dist = Math.hypot(hero.x - item.x, hero.y - item.y);
        if (
          (item.age > 0.22 && dist < 350) ||
          item.age >= globalMagnetDelay ||
          totalFieldDrops > 35
        ) {
          item.magnetized = true;
        }
      } else {
        const dx = hero.x - item.x;
        const dy = (hero.y - 16) - item.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pullSpeed = Math.min(980, 540 + item.age * 340);
        const stepDist = pullSpeed * dt;
        if (dist <= Math.max(24, stepDist)) {
          if (typeof this.callbacks.onLootCollected === "function") {
            this.callbacks.onLootCollected(item);
          }
          if (item.kind === "codex") {
            this.spawnFloatingText(hero.x, hero.y - 62, `${item.emoji} ${item.label} 획득!`, "#FFD166", 13, true);
          }
          this.lootDrops.splice(i, 1);
          continue;
        }
        item.x += (dx / dist) * stepDist;
        item.y += (dy / dist) * stepDist;
        item.z *= Math.pow(0.01, dt);
      }
    }

    // 4.5. 어사출두 정예 관군 3종(궁수·창수·검수) 2파도 포위 집결 + 사격/찌르기/베기 행동 업데이트
    const dustProb = this.arrestSoldiers.length > 60 ? dt * 3.0 : dt * 7;
    for (let i = this.arrestSoldiers.length - 1; i >= 0; i--) {
      const s = this.arrestSoldiers[i];
      s.age += dt;
      if (s.age >= s.maxLife) {
        this.arrestSoldiers.splice(i, 1);
        continue;
      }
      const activeAge = s.age - (s.delay || 0);
      if (activeAge <= 0) continue;

      if (s.swingPulse > 0) {
        s.swingPulse = Math.max(0, s.swingPulse - dt * 5.2);
      }

      if (activeAge <= s.rushDur) {
        const p = Math.min(1, activeAge / s.rushDur);
        const ease = 1 - Math.pow(1 - p, 3);
        s.x = s.startX + (s.goalX - s.startX) * ease;
        s.y = s.startY + (s.goalY - s.startY) * ease;
        if (Math.random() < dustProb) {
          this.spawnFootDust(s.x, s.y + 3, "#CBD5E1");
        }
      } else {
        s.x = s.goalX;
        s.y = s.goalY;

        // 포위 완료 후 병종별 고유 공격 모션 (유지시간 3초 증가에 맞춰 최대 6회 발동)
        if (!this.suppressVfx && s.actionCount < 6) {
          s.actionTimer -= dt;
          if (s.actionTimer <= 0) {
            s.actionCount += 1;
            s.actionTimer = 0.55 + Math.random() * 0.28;
            s.swingPulse = 1.0;

            const tx = s.target && !s.target.dead ? s.target.x : s.aimX;
            const ty = s.target && !s.target.dead ? (s.target.y - 16) : s.aimY;
            const ang = Math.atan2(ty - (s.y - 18), tx - s.x);

            if (s.role === "archer" && this.arrestArrows.length < 75) {
              // 궁수: 청록색 바람 화살 투사체 발사
              const spd = 620;
              this.arrestArrows.push({
                x: s.x + Math.cos(ang) * 14,
                y: s.y - 18 + Math.sin(ang) * 10,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                angle: ang,
                life: 0.36,
                maxLife: 0.36
              });
            } else if (s.role === "spearman" && this.arrestActionFx.length < 65) {
              // 창수: 찌르기 & 반월 궤적 휩쓸기
              this.arrestActionFx.push({
                kind: "thrust",
                x: s.x + Math.cos(ang) * 16,
                y: s.y - 16 + Math.sin(ang) * 12,
                angle: ang,
                flip: s.actionCount % 2 === 0 ? -1 : 1,
                life: 0.22,
                maxLife: 0.22
              });
            } else if (s.role === "swordsman" && this.arrestActionFx.length < 65) {
              // 검수: 전방 검기 베기 & 역베기
              this.arrestActionFx.push({
                kind: "slash",
                x: s.x + Math.cos(ang) * 14,
                y: s.y - 16 + Math.sin(ang) * 10,
                angle: ang,
                flip: s.actionCount % 2 === 0 ? -1 : 1,
                life: 0.22,
                maxLife: 0.22
              });
            }
          }
        }
      }
    }

    // 궁수 바람 화살 & 창수/검수 베기 이펙트 업데이트
    for (let i = this.arrestArrows.length - 1; i >= 0; i--) {
      const ar = this.arrestArrows[i];
      ar.life -= dt;
      ar.x += ar.vx * dt;
      ar.y += ar.vy * dt;
      if (ar.life <= 0) this.arrestArrows.splice(i, 1);
    }
    for (let i = this.arrestActionFx.length - 1; i >= 0; i--) {
      const fx = this.arrestActionFx[i];
      fx.life -= dt;
      if (fx.life <= 0) this.arrestActionFx.splice(i, 1);
    }

    // 5. 검기 / 충격파 / 번개 / 파티클 / 플로팅 텍스트 수명 차감
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life -= dt;
      if (this.slashArcs[i].life <= 0) this.slashArcs.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life -= dt;
      if (this.lightningBolts[i].life <= 0) this.lightningBolts.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.x += ft.vx * dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.25, dt);
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  renderGroundEffects(ctx) {
    this.renderGroundLootAndWaves(ctx);
    this.renderHazardZones(ctx);
  }

  /**
   * 야행 광원(LightingSystem) 위쪽에 그려져 어둠에 가리지 않는 보스 붉은 공격 예고 장판 & 독안개 테두리
   */
  renderHazardZones(ctx) {
    // 1. 이무기 수몰 독안개 장판 렌더링
    for (const pz of this.poisonZones) {
      const alpha = Math.min(1, pz.life / 0.8) * 0.44;
      ctx.save();
      ctx.translate(pz.x, pz.y);
      ctx.scale(1, 0.62);
      const grad = ctx.createRadialGradient(0, 0, 18, 0, 0, pz.radius);
      grad.addColorStop(0, `rgba(185, 28, 72, ${alpha})`);
      grad.addColorStop(0.7, `rgba(98, 22, 68, ${alpha * 0.8})`);
      grad.addColorStop(1, "rgba(40, 12, 36, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, pz.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 77, 109, ${Math.min(1, alpha * 1.65)})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }

    // 2. 보스 낙하물/파동 바닥 예고 원 (관인 도장 예고 / 돌탑 예고 / 금척 뇌전 예고)
    for (const hz of this.groundHazards) {
      if (hz.triggered) continue;
      const progress = 1 - Math.max(0, hz.delay / hz.maxDelay);
      ctx.save();
      ctx.translate(hz.x, hz.y);
      ctx.scale(1, 0.6);

      const isThunder = hz.kind === "thunder_wave";
      ctx.fillStyle = isThunder ? "rgba(255, 209, 102, 0.18)" : "rgba(220, 38, 38, 0.25)";
      ctx.strokeStyle = isThunder ? "rgba(255, 209, 102, 0.94)" : "rgba(255, 75, 75, 0.98)";
      ctx.lineWidth = 2.6;

      ctx.beginPath();
      ctx.arc(0, 0, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 차오르는 내부 예고 원
      ctx.fillStyle = isThunder ? "rgba(255, 209, 102, 0.34)" : "rgba(255, 59, 48, 0.38)";
      ctx.beginPath();
      ctx.arc(0, 0, hz.radius * progress, 0, Math.PI * 2);
      ctx.fill();

      // 흑사또 관인 낙하는 붉은 사각 옥새 인장 테두리 표시
      if (hz.kind === "seal") {
        const sq = hz.radius * 1.05;
        ctx.strokeRect(-sq * 0.5, -sq * 0.5, sq, sq);
      }
      ctx.restore();
    }
  }

  /**
   * 야행 광원 아래쪽(월드 바닥)에 자연스럽게 묻히는 충격파 & 바닥 루팅 아이템
   */
  renderGroundLootAndWaves(ctx) {

    // 3. 2.5D 타원 충격파
    for (const sw of this.shockwaves) {
      const progress = 1 - sw.life / sw.maxLife;
      const r = sw.maxRadius * progress;
      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.scale(1, 0.55);
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4 * (1 - progress * 0.6);
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, r), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. 바닥 루팅 아이템
    for (const item of this.lootDrops) {
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.beginPath();
      ctx.ellipse(item.x, item.y + 3, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawY = item.y - item.z;
      if (item.kind === "gold") {
        ctx.shadowColor = "#FFD166";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "#FFD166";
        ctx.beginPath();
        ctx.arc(item.x, drawY - 5, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2b1d03";
        ctx.fillRect(item.x - 2, drawY - 7, 4, 4);
      } else if (item.kind === "soul") {
        ctx.shadowColor = "#38E4AE";
        ctx.shadowBlur = 12;
        ctx.fillStyle = "#38E4AE";
        ctx.beginPath();
        ctx.arc(item.x, drawY - 7, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#E2FCEF";
        ctx.beginPath();
        ctx.arc(item.x, drawY - 7, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.kind === "codex") {
        ctx.shadowColor = "#FFD166";
        ctx.shadowBlur = 14;
        ctx.strokeStyle = "#FFD166";
        ctx.fillStyle = "rgba(27, 38, 59, 0.9)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(item.x, drawY - 9, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.font = "14px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.emoji || "📜", item.x, drawY - 9);
      }
      ctx.restore();
    }
  }

  renderOverlayEffects(ctx) {
    this.renderCombatVfx(ctx);
    this.renderFloatingTexts(ctx);
  }

  renderCombatVfx(ctx) {
    // 1. 적 원거리 투사체 (자색 도깨비불)
    for (const ep of this.enemyProjectiles) {
      ctx.save();
      ctx.shadowColor = ep.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = ep.color;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. 흑사또 거대 옥새(관인) 낙하 & 대도깨비 왕 천지 돌탑 낙하 연출
    for (const hz of this.groundHazards) {
      if (hz.kind === "thunder_wave") continue;

      let fallY = 0;
      let alpha = 1;
      if (!hz.triggered) {
        if (hz.delay > 0.28) continue;
        const t = 1 - hz.delay / 0.28;
        fallY = -220 * (1 - t);
        alpha = t;
      } else {
        alpha = Math.max(0, hz.impactLife / 0.42);
      }

      ctx.save();
      ctx.globalAlpha = alpha;

      // 관인 / 천지 돌탑 착지 순간 방사형 지면 균열 연출
      if (hz.triggered && !this.suppressVfx) {
        ctx.save();
        ctx.translate(hz.x, hz.y);
        ctx.scale(1, 0.58);
        ctx.strokeStyle = hz.kind === "seal" ? "rgba(255, 77, 109, 0.85)" : "rgba(255, 209, 102, 0.85)";
        ctx.lineWidth = 2.4;
        for (let c = 0; c < 6; c++) {
          const ca = (Math.PI * 2 * c) / 6 + 0.25;
          const rIn = 10;
          const rOut = hz.radius * 0.92;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ca) * rIn, Math.sin(ca) * rIn);
          ctx.lineTo(Math.cos(ca + 0.12) * (rOut * 0.52), Math.sin(ca + 0.12) * (rOut * 0.52));
          ctx.lineTo(Math.cos(ca - 0.06) * rOut, Math.sin(ca - 0.06) * rOut);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.translate(hz.x, hz.y + fallY);

      if (hz.kind === "seal") {
        // 거대 붉은 관인(옥새) 도장
        ctx.shadowColor = "#FF3B30";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#C1121F";
        ctx.strokeStyle = "#FFD166";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-34, -56, 68, 52, 8);
        ctx.fill();
        ctx.stroke();

        // 옥새 손잡이
        ctx.fillStyle = "#780000";
        ctx.beginPath();
        ctx.roundRect(-16, -78, 32, 24, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#FFD166";
        ctx.font = "900 24px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("官印", 0, -30);
      } else if (hz.kind === "pagoda") {
        // 천지 돌탑 낙하
        for (let tier = 0; tier < 5; tier++) {
          const w = 34 - tier * 5.5;
          const ty = -8 - tier * 14;
          ctx.fillStyle = tier % 2 === 0 ? "#5C5470" : "#7C7394";
          ctx.strokeStyle = "#1F1B2C";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, ty, w, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. 사인검 베기 궤적 & 단계별(1·2·3타) 두께·잔상 꼬리·내부 섬광 + 무기 등급별 검기
    for (const s of this.slashArcs) {
      const t = 1 - s.life / s.maxLife;
      const alpha = Math.max(0, s.life / s.maxLife);
      const step = s.step || 1;
      const isStep3 = step === 3;
      const dir = step === 2 ? -1 : 1;
      // 단계별 베기 각도 편차 및 진행 스윕(1타 가로 후리기 / 2타 역베기 / 3타 묵직한 풀아크 마무리)
      const angleTilt = step === 1 ? -0.08 : step === 2 ? 0.10 : 0;
      const arcSpan = isStep3 ? s.arcRad * 1.12 : s.arcRad;
      const startA = s.angle + angleTilt - arcSpan * 0.5;
      const endA = s.angle + angleTilt + arcSpan * 0.5;
      const mainWidth = s.isCrescentSkill ? 22 : isStep3 ? 16 : step === 2 ? 12.5 : 10.5;
      const coreWidth = s.isCrescentSkill ? 7.5 : isStep3 ? 5.5 : 3.6;

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";

      // 3타 및 반월참 전용: 길고 두꺼운 잔상 꼬리 아크 (후광)
      if (isStep3 || s.isCrescentSkill) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.42;
        ctx.shadowColor = s.outerColor || s.color;
        ctx.shadowBlur = 24;
        ctx.strokeStyle = s.outerColor || s.color;
        ctx.lineWidth = (s.isCrescentSkill ? 32 : 24) * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.82 + t * 0.22), startA - 0.14, endA + 0.14);
        ctx.stroke();
        ctx.restore();
      }

      // 영웅(#C77DFF) / 전설(#FFD166) 외곽 2중 아크 렌더링
      if (s.outerColor && !s.isCrescentSkill) {
        ctx.save();
        ctx.shadowColor = s.outerColor;
        ctx.shadowBlur = s.weaponRarity === "legendary" ? 22 : 16;
        ctx.strokeStyle = s.outerColor;
        ctx.lineWidth = (s.weaponRarity === "legendary" ? 16 : 12.5) * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.94 + t * 0.18), startA - 0.06, endA + 0.06);
        ctx.stroke();

        // 전설 무기: 청염과 천명 황금이 교차하는 내부 역방향 반월 궤적 추가
        if (s.weaponRarity === "legendary") {
          ctx.strokeStyle = "#FFD166";
          ctx.lineWidth = 6.5 * alpha;
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * (0.74 + t * 0.14), startA + 0.08, endA - 0.04);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 메인 검기 아크
      ctx.shadowColor = s.color;
      ctx.shadowBlur = s.isCrescentSkill ? 24 : isStep3 ? 20 : 14;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = mainWidth * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.86 + t * 0.17), startA, endA);
      ctx.stroke();

      // 내부 백열 섬광(Flash Core)
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = coreWidth * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.88 + t * 0.17), startA + 0.10, endA - 0.10);
      ctx.stroke();

      // 사인검 스윕 잔상 (3타는 더 크고 선명한 잔상 꼬리)
      if (s.swordSprite) {
        const sweepAngle = s.angle + angleTilt + dir * (-arcSpan * 0.46 + arcSpan * 0.92 * t);
        const swSize = s.isCrescentSkill ? 78 : isStep3 ? 66 : (s.weaponRarity === "legendary" ? 62 : 54);
        if (isStep3 || s.isCrescentSkill) {
          ctx.save();
          ctx.globalAlpha = alpha * 0.35;
          ctx.rotate(sweepAngle - dir * 0.32 + Math.PI * 0.25);
          ctx.drawImage(s.swordSprite, 10, -swSize + 10, swSize, swSize);
          ctx.restore();
        }
        ctx.rotate(sweepAngle + Math.PI * 0.25);
        ctx.drawImage(s.swordSprite, 10, -swSize + 10, swSize, swSize);
      }
      ctx.restore();
    }

    // 4. 천벌 사인뢰 & 금척 뇌전 황금 벼락
    for (const b of this.lightningBolts) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = "#FFD166";
      ctx.shadowBlur = 18;
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (const seg of b.segments) {
        ctx.moveTo(seg.x0, seg.y0);
        ctx.lineTo(seg.x1, seg.y1);
      }
      ctx.stroke();

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 4.5. 어사출두 정예 관군 3종(궁수·창수·검수) 스프라이트 캐시 기반 대규모 60FPS 포위 렌더링
    if (!this.suppressVfx && (this.arrestSoldiers.length > 0 || this.arrestArrows.length > 0 || this.arrestActionFx.length > 0)) {
      ctx.save();

      // 1패스: 붉은 포승줄 격자 결박선 일괄 드로잉
      ctx.strokeStyle = "rgba(255, 77, 109, 0.84)";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      for (let i = 0; i < this.arrestSoldiers.length; i++) {
        const s = this.arrestSoldiers[i];
        const activeAge = s.age - (s.delay || 0);
        if (activeAge < s.rushDur * 0.5 || !s.hasRope || !s.target || s.target.dead) continue;
        ctx.moveTo(s.x, s.y - 16);
        ctx.lineTo(s.target.x, s.target.y - 16);
      }
      ctx.stroke();

      // 2패스: 정예 병졸 3종 실제 시트 애니메이션 프레임(로딩 전 프로시저럴 폴백) 60FPS 렌더링
      const sheetFrames = this.eliteSoldierSheetFrames;
      const fallbackCache = this.eliteSoldierSprites;
      for (let i = 0; i < this.arrestSoldiers.length; i++) {
        const s = this.arrestSoldiers[i];
        const activeAge = s.age - (s.delay || 0);
        if (activeAge <= 0) continue;

        const fadeOut = s.age > s.maxLife - 0.35 ? Math.max(0, (s.maxLife - s.age) / 0.35) : 1;
        const isRushing = activeAge <= s.rushDur;
        const rushBob = isRushing ? Math.abs(Math.sin(activeAge * 36)) * 5 : 0;
        const tx = s.target && !s.target.dead ? s.target.x : s.aimX;
        const ty = s.target && !s.target.dead ? s.target.y : s.aimY;
        const dir = tx >= s.x ? 1 : -1;
        const lungePx = s.swingPulse > 0 ? Math.sin(s.swingPulse * Math.PI) * (s.role === "archer" ? -3 : 8) : 0;

        const roleFrames = sheetFrames ? sheetFrames[s.role] : null;
        if (roleFrames) {
          let pose = "idle";
          if (isRushing) {
            pose = "run";
          } else if (s.swingPulse > 0.12) {
            if (s.actionCount % 2 === 1) {
              pose = s.swingPulse > 0.52 ? "attack1" : "attack2";
            } else {
              pose = s.swingPulse > 0.45 ? "attack2" : "attack3";
            }
          }
          const frame = roleFrames[pose] || roleFrames.idle;
          if (frame) {
            ctx.save();
            ctx.globalAlpha = fadeOut * 0.98;
            // 발밑 경량 그림자
            ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
            ctx.beginPath();
            ctx.ellipse(s.x + dir * lungePx, s.y + 1, 14, 5, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(s.x + dir * lungePx, s.y - rushBob);
            if (dir < 0) ctx.scale(-1, 1);
            ctx.drawImage(frame, -31, -58, 62, 66);
            ctx.restore();
            continue;
          }
        }

        const sp = fallbackCache ? fallbackCache[s.role] : null;
        if (sp) {
          ctx.save();
          ctx.globalAlpha = fadeOut * 0.96;
          ctx.translate(s.x + dir * lungePx, s.y - rushBob);
          if (dir < 0) ctx.scale(-1, 1);
          if (s.swingPulse > 0 && s.role !== "archer") {
            ctx.rotate(s.swingPulse * 0.16);
          }
          ctx.drawImage(sp, -28, -50, 56, 56);
          ctx.restore();
        }
      }

      // 3패스: 궁수 청록색 바람 화살 투사체 일괄 드로잉
      if (this.arrestArrows.length > 0) {
        ctx.lineCap = "round";
        for (let i = 0; i < this.arrestArrows.length; i++) {
          const ar = this.arrestArrows[i];
          const a = Math.max(0, ar.life / ar.maxLife);
          const cosA = Math.cos(ar.angle);
          const sinA = Math.sin(ar.angle);
          ctx.globalAlpha = a * 0.92;
          ctx.strokeStyle = "#38E4AE";
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(ar.x - cosA * 22, ar.y - sinA * 22);
          ctx.lineTo(ar.x + cosA * 8, ar.y + sinA * 8);
          ctx.stroke();

          ctx.strokeStyle = "#E2FCEF";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(ar.x - cosA * 10, ar.y - sinA * 10);
          ctx.lineTo(ar.x + cosA * 10, ar.y + sinA * 10);
          ctx.stroke();
        }
      }

      // 4패스: 창수 찌르기/반월 휩쓸기 & 검수 검기 베기/역베기 이펙트
      if (this.arrestActionFx.length > 0) {
        ctx.lineCap = "round";
        for (let i = 0; i < this.arrestActionFx.length; i++) {
          const fx = this.arrestActionFx[i];
          const a = Math.max(0, fx.life / fx.maxLife);
          const t = 1 - a;
          ctx.save();
          ctx.globalAlpha = a * 0.88;
          ctx.translate(fx.x, fx.y);
          ctx.rotate(fx.angle);

          if (fx.kind === "thrust") {
            // 창수: 전방 찌르기 섬광 + 반월 휩쓸기
            ctx.strokeStyle = "#F8FAFC";
            ctx.lineWidth = 3.2 * a;
            ctx.beginPath();
            ctx.moveTo(-6, 0);
            ctx.lineTo(28 + t * 14, 0);
            ctx.stroke();

            ctx.strokeStyle = "#FF6B35";
            ctx.lineWidth = 4 * a;
            ctx.beginPath();
            ctx.arc(4, 0, 22 + t * 8, -0.75 * fx.flip, 0.75 * fx.flip, fx.flip < 0);
            ctx.stroke();
          } else {
            // 검수: 전방 검기 베기 & 역베기 초승달
            ctx.strokeStyle = "#38E4AE";
            ctx.lineWidth = 6 * a;
            ctx.beginPath();
            ctx.arc(0, 0, 24 + t * 8, -0.95, 0.95);
            ctx.stroke();

            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = 2.2 * a;
            ctx.beginPath();
            ctx.arc(0, 0, 25 + t * 8, -0.7, 0.7);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      ctx.restore();
    }

    // 5. 타격 파티클
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * 야행 광원(LightingSystem) 위쪽에 그려져 빗나감(MISS) / 치명! 숫자가 어둠에 가리지 않고 선명하게 튀는 레이어
   */
  renderFloatingTexts(ctx) {
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.5);
      const popScale = ft.boldPop && ft.life > ft.maxLife * 0.7 ? 1.18 : 1.0;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(ft.x, ft.y);
      ctx.scale(popScale, popScale);
      ctx.font = `900 ${ft.size}px "Pretendard", "Malgun Gothic", sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(8, 12, 20, 0.92)";
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }
}
