import { WORLD_CONFIG } from "../config/gameData.js";

/**
 * 진안고원 5대 설화 사냥터 & 일일 던전 전용 2.5D 테마 월드 렌더러
 * - 오프스크린 캔버스 지형 베이킹으로 60FPS 고정 성능 유지
 * - 단조로운 체스판 바닥을 제거하고 굽이진 고갯길·수몰 나루 판자·화강암 협곡·돌탑 마당 및 환경 파티클 구현
 */

function createSeededRandom(seedValue) {
  let s = (seedValue >>> 0) || 1234567;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ROAD_OUTER_WIDTH = 124;
const ROAD_INNER_WIDTH = 80;
const ROAD_HALF_WIDTH = ROAD_OUTER_WIDTH * 0.5;
const PROP_ROAD_CLEARANCE = ROAD_HALF_WIDTH + 38; // 도로 중심선으로부터 도로 반폭 + 38px 이내 오브젝트 스폰 금지

function evalCubicBezier(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return (
    mt2 * mt * p0 +
    3 * mt2 * t * p1 +
    3 * mt * t2 * p2 +
    t2 * t * p3
  );
}

export class WorldRenderer {
  constructor() {
    this.groundCanvas = document.createElement("canvas");
    this.groundCanvas.width = WORLD_CONFIG.width;
    this.groundCanvas.height = WORLD_CONFIG.height;
    this.groundCtx = this.groundCanvas.getContext("2d");

    this.currentThemeKey = "";
    this.roadSamples = [];
    this.props = [];
    this.puddles = [];
    this.particles = [];
    this.cloudBands = [];
    this.time = 0;
  }

  getRoadCurves(W, H) {
    return [
      // 동서 고갯길
      {
        x0: 36, y0: H * 0.52,
        x1: W * 0.28, y1: H * 0.34,
        x2: W * 0.68, y2: H * 0.68,
        x3: W - 36, y3: H * 0.46
      },
      // 남북 오솔길
      {
        x0: W * 0.46, y0: 36,
        x1: W * 0.64, y1: H * 0.32,
        x2: W * 0.34, y2: H * 0.68,
        x3: W * 0.54, y3: H - 36
      }
    ];
  }

  buildRoadSamples() {
    const W = WORLD_CONFIG.width;
    const H = WORLD_CONFIG.height;
    const curves = this.getRoadCurves(W, H);
    this.roadSamples = [];
    const steps = 90;
    for (const c of curves) {
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        this.roadSamples.push({
          x: evalCubicBezier(c.x0, c.x1, c.x2, c.x3, t),
          y: evalCubicBezier(c.y0, c.y1, c.y2, c.y3, t)
        });
      }
    }
  }

  getDistanceToRoadCenterline(x, y) {
    let minD2 = Infinity;
    for (let i = 0; i < this.roadSamples.length; i++) {
      const pt = this.roadSamples[i];
      const dx = x - pt.x;
      const dy = y - pt.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minD2) minD2 = d2;
    }
    return Math.sqrt(minD2);
  }

  /**
   * 사냥터 변경 시 시드 기반으로 오프스크린 바닥 텍스처, Y-Sorting 랜드마크 오브젝트, 환경 파티클을 구축합니다.
   */
  buildStage(stageDef, isDungeon = false) {
    const propType = stageDef.theme.propType || "market";
    this.currentThemeKey = isDungeon ? "vault" : `${stageDef.id}_${propType}`;
    const seedNum = isDungeon ? 7777 : (stageDef.index + 1) * 9173;
    const rand = createSeededRandom(seedNum);

    this.buildRoadSamples();
    this.bakeOffscreenGround(propType, rand);
    this.generateProps(propType, rand);
    this.initAmbientParticles(propType, rand);
  }

  bakeOffscreenGround(propType, rand) {
    const ctx = this.groundCtx;
    const W = WORLD_CONFIG.width;
    const H = WORLD_CONFIG.height;

    const palettes = {
      market: {
        base: "#171c18",
        patchA: "rgba(58, 46, 32, 0.36)",
        patchB: "rgba(32, 46, 34, 0.32)",
        roadOuter: "#2b2419",
        roadInner: "#3b3021",
        roadVerge: "#232118",
        pebble: "rgba(176, 154, 122, 0.28)",
        border: "#e09f3e"
      },
      forest: {
        base: "#121a16",
        patchA: "rgba(78, 38, 26, 0.38)",
        patchB: "rgba(22, 52, 40, 0.38)",
        roadOuter: "#2d1d17",
        roadInner: "#3d271e",
        roadVerge: "#1e2119",
        pebble: "rgba(168, 96, 62, 0.30)",
        border: "#c77dff"
      },
      river: {
        base: "#101c24",
        patchA: "rgba(22, 56, 66, 0.40)",
        patchB: "rgba(36, 52, 68, 0.36)",
        roadOuter: "#1c2b35",
        roadInner: "#263946",
        roadVerge: "#16242d",
        pebble: "rgba(130, 162, 178, 0.26)",
        border: "#4ea8de"
      },
      cliff: {
        base: "#1e222b",
        patchA: "rgba(64, 72, 86, 0.42)",
        patchB: "rgba(44, 50, 62, 0.42)",
        roadOuter: "#2c323f",
        roadInner: "#384050",
        roadVerge: "#252a35",
        pebble: "rgba(182, 192, 206, 0.24)",
        border: "#f4a261"
      },
      pagoda: {
        base: "#191622",
        patchA: "rgba(54, 46, 72, 0.38)",
        patchB: "rgba(42, 36, 56, 0.36)",
        roadOuter: "#292338",
        roadInner: "#362f49",
        roadVerge: "#211c2e",
        pebble: "rgba(218, 186, 112, 0.25)",
        border: "#ffd166"
      },
      vault: {
        base: "#1f170c",
        patchA: "rgba(74, 52, 22, 0.40)",
        patchB: "rgba(52, 36, 16, 0.38)",
        roadOuter: "#362712",
        roadInner: "#4a3518",
        roadVerge: "#2a1e0e",
        pebble: "rgba(255, 209, 102, 0.30)",
        border: "#ffd166"
      }
    };

    const pal = palettes[propType] || palettes.market;

    // 1. 바탕 지형 채우기
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, W, H);

    // 2. 불규칙한 흙·이끼·암반 질감 패치 (체스판 격자 완전 배제)
    for (let i = 0; i < 150; i++) {
      const px = rand() * W;
      const py = rand() * H;
      const rx = 38 + rand() * 115;
      const ry = (24 + rand() * 72) * 0.72;
      const rot = (rand() - 0.5) * 1.2;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      grad.addColorStop(0, i % 2 === 0 ? pal.patchA : pal.patchB);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. 십자 교차로 반투명 겹침 제거: globalAlpha = 1.0 불투명 상태로
    //    [1차 전체 도로 외곽 흙테두리] -> [2차 전체 도로 안쪽 다져진 산길] 순서로 일괄 합성
    const curves = this.getRoadCurves(W, H);
    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const strokeAllRoadsOpaque = (width, solidHex) => {
      ctx.strokeStyle = solidHex;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const c of curves) {
        ctx.moveTo(c.x0, c.y0);
        ctx.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.x3, c.y3);
      }
      ctx.stroke();
    };

    strokeAllRoadsOpaque(ROAD_OUTER_WIDTH, pal.roadOuter);
    strokeAllRoadsOpaque(ROAD_INNER_WIDTH, pal.roadInner);

    // 도로 가장자리 잔자갈·풀 점묘로 자연스러운 경계 블렌딩
    for (let i = 0; i < this.roadSamples.length; i++) {
      const pt = this.roadSamples[i];
      for (let s = 0; s < 3; s++) {
        const side = rand() < 0.5 ? -1 : 1;
        const offset = (ROAD_INNER_WIDTH * 0.44) + rand() * 26;
        const ang = rand() * Math.PI * 2;
        const sx = pt.x + Math.cos(ang) * offset * side;
        const sy = pt.y + Math.sin(ang) * offset * 0.85;
        ctx.fillStyle = s === 0 ? pal.roadVerge : (s === 1 ? pal.roadOuter : pal.pebble);
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2.2 + rand() * 4.2, 1.5 + rand() * 2.8, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 4. 사냥터별 고유 바닥 디테일 베이킹
    this.puddles = [];

    if (propType === "forest") {
      // 1-2 하늘 삼나무 숲길: 드리워진 거대 삼나무 숲 그림자 & 붉은 낙엽 더미
      ctx.fillStyle = "rgba(7, 14, 12, 0.28)";
      for (let i = 0; i < 20; i++) {
        ctx.save();
        ctx.translate(rand() * W, rand() * H);
        ctx.rotate(-0.55);
        ctx.fillRect(-160, -18, 320, 36);
        ctx.restore();
      }
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = i % 3 === 0 ? "rgba(182, 84, 46, 0.42)" : "rgba(138, 62, 34, 0.36)";
        ctx.beginPath();
        ctx.ellipse(rand() * W, rand() * H, 4 + rand() * 5, 2 + rand() * 2.5, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (propType === "river") {
      // 1-3 물안개 수몰 나루: 물웅덩이 & 낡은 목재 나루터 판자 패치
      for (let i = 0; i < 14; i++) {
        const wx = 150 + rand() * (W - 300);
        const wy = 150 + rand() * (H - 300);
        const wr = 46 + rand() * 48;
        this.puddles.push({ x: wx, y: wy, r: wr, phase: rand() * Math.PI * 2 });

        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(1, 0.58);
        const wGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, wr);
        wGrad.addColorStop(0, "rgba(24, 88, 108, 0.52)");
        wGrad.addColorStop(0.8, "rgba(16, 52, 72, 0.36)");
        wGrad.addColorStop(1, "rgba(16, 52, 72, 0)");
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(0, 0, wr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 낡은 목재 나루터 판자 다리 패치
      for (let b = 0; b < 9; b++) {
        const bx = 220 + rand() * (W - 440);
        const by = 220 + rand() * (H - 440);
        const ang = (rand() - 0.5) * 0.8;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ang);
        for (let k = -3; k <= 3; k++) {
          ctx.fillStyle = k % 2 === 0 ? "rgba(78, 56, 38, 0.68)" : "rgba(64, 46, 32, 0.65)";
          ctx.strokeStyle = "rgba(20, 16, 12, 0.6)";
          ctx.lineWidth = 1.2;
          ctx.fillRect(k * 13 - 5, -24, 10, 48);
          ctx.strokeRect(k * 13 - 5, -24, 10, 48);
        }
        ctx.restore();
      }
    } else if (propType === "cliff") {
      // 1-4 구름 벼랑 바위골: 화강암 협곡 암반 균열선과 이끼 패치
      ctx.strokeStyle = "rgba(18, 22, 30, 0.55)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 45; i++) {
        let cx = rand() * W;
        let cy = rand() * H;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 4; s++) {
          cx += (rand() - 0.5) * 70;
          cy += (rand() - 0.5) * 45;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(76, 118, 72, 0.22)";
      for (let i = 0; i < 80; i++) {
        ctx.beginPath();
        ctx.ellipse(rand() * W, rand() * H, 10 + rand() * 18, 6 + rand() * 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (propType === "pagoda" || propType === "vault") {
      // 1-5 천년 돌탑 봉우리 / 비밀 내아: 고대 영산 자연 석조 마당 판석 & 중앙 지맥 원진
      for (let i = 0; i < 110; i++) {
        const sx = 80 + rand() * (W - 160);
        const sy = 80 + rand() * (H - 160);
        const sw = 34 + rand() * 38;
        const sh = 20 + rand() * 22;
        ctx.fillStyle = propType === "vault" ? "rgba(96, 72, 32, 0.30)" : "rgba(68, 60, 88, 0.34)";
        ctx.strokeStyle = "rgba(18, 14, 28, 0.48)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(sx, sy, sw, sh, 6);
        ctx.fill();
        ctx.stroke();
      }

      // 중앙 영산 지맥 문양
      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(1, 0.58);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.20)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 175, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 125, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 공통 자갈·풀포기 디테일 산포
    ctx.fillStyle = pal.pebble;
    for (let i = 0; i < 320; i++) {
      const gx = rand() * W;
      const gy = rand() * H;
      const gr = 2 + rand() * 4.5;
      ctx.beginPath();
      ctx.ellipse(gx, gy, gr, gr * 0.62, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. 월드 외곽 경계 결계선
    ctx.strokeStyle = pal.border;
    ctx.globalAlpha = 0.36;
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.globalAlpha = 1;
  }

  generateProps(propType, rand) {
    this.props = [];
    const W = WORLD_CONFIG.width;
    const H = WORLD_CONFIG.height;
    const targetCount = propType === "pagoda" ? 40 : 36;

    for (let i = 0; i < targetCount; i++) {
      let placedX = -1;
      let placedY = -1;

      // 도로 중심선으로부터 (도로 반폭 + 38px) 이내 및 중앙 스폰 구역은 제외하여 길 위 나무/바위 스폰 원천 차단
      for (let attempt = 0; attempt < 22; attempt++) {
        const cx = 85 + rand() * (W - 170);
        const cy = 90 + rand() * (H - 180);
        if (Math.hypot(cx - W * 0.5, cy - H * 0.5) < 125) continue;
        if (this.getDistanceToRoadCenterline(cx, cy) < PROP_ROAD_CLEARANCE) continue;
        placedX = cx;
        placedY = cy;
        break;
      }

      if (placedX < 0) continue;

      this.props.push({
        x: placedX,
        y: placedY,
        type: propType,
        scale: 0.82 + rand() * 0.46,
        variant: i % 3,
        seed: rand() * 10
      });
    }
  }

  initAmbientParticles(propType, rand) {
    this.particles = [];
    this.cloudBands = [];
    const W = WORLD_CONFIG.width;
    const H = WORLD_CONFIG.height;

    const pCount = 46;
    for (let i = 0; i < pCount; i++) {
      this.particles.push({
        x: rand() * W,
        y: rand() * H,
        vx: propType === "forest" ? 18 + rand() * 22 : (rand() - 0.5) * 16,
        vy: propType === "pagoda" || propType === "vault" ? -(12 + rand() * 18) : (propType === "forest" ? 10 + rand() * 14 : (rand() - 0.5) * 10),
        size: 2 + rand() * 3.5,
        phase: rand() * Math.PI * 2,
        alt: i % 3 === 0
      });
    }

    if (propType === "river" || propType === "cliff" || propType === "market") {
      const bandCount = propType === "market" ? 5 : 8;
      for (let i = 0; i < bandCount; i++) {
        this.cloudBands.push({
          x: rand() * W,
          y: 120 + rand() * (H - 240),
          rx: 190 + rand() * 180,
          ry: 65 + rand() * 55,
          speed: (propType === "cliff" ? 26 : 16) + rand() * 14
        });
      }
    }
  }

  update(dt) {
    this.time += dt;
    const W = WORLD_CONFIG.width;
    const H = WORLD_CONFIG.height;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 3.2;
      if (p.x < 0) p.x += W;
      else if (p.x > W) p.x -= W;
      if (p.y < 0) p.y += H;
      else if (p.y > H) p.y -= H;
    }

    for (const cb of this.cloudBands) {
      cb.x += cb.speed * dt;
      if (cb.x - cb.rx > W) {
        cb.x = -cb.rx;
      }
    }
  }

  /**
   * 오프스크린 베이킹 지형 + 실시간 수면 파문 / 고원 구름 그림자 렌더링
   */
  renderGround(ctx, camX, camY, visW, visH) {
    const sx = Math.max(0, Math.floor(camX));
    const sy = Math.max(0, Math.floor(camY));
    const sw = Math.min(WORLD_CONFIG.width - sx, Math.ceil(visW) + 2);
    const sh = Math.min(WORLD_CONFIG.height - sy, Math.ceil(visH) + 2);

    if (sw > 0 && sh > 0) {
      ctx.drawImage(this.groundCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
    }

    // 1-3 용담호 수몰 나루: 실시간 물웅덩이 파문 애니메이션
    if (this.puddles.length > 0) {
      ctx.save();
      for (const pd of this.puddles) {
        if (pd.x + pd.r < camX || pd.x - pd.r > camX + visW || pd.y + pd.r < camY || pd.y - pd.r > camY + visH) {
          continue;
        }
        const wave = ((this.time * 0.55 + pd.phase) % 1);
        const rr = pd.r * (0.25 + wave * 0.72);
        ctx.save();
        ctx.translate(pd.x, pd.y);
        ctx.scale(1, 0.58);
        ctx.strokeStyle = `rgba(144, 224, 239, ${(1 - wave) * 0.34})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 1-4 운일암반일암: 바닥 위로 드리워지며 흘러가는 거대한 고원 구름 그림자
    if (this.currentThemeKey.includes("cliff")) {
      ctx.save();
      for (const cb of this.cloudBands) {
        if (cb.x + cb.rx < camX || cb.x - cb.rx > camX + visW) continue;
        const grad = ctx.createRadialGradient(cb.x, cb.y, cb.rx * 0.15, cb.x, cb.y, cb.rx);
        grad.addColorStop(0, "rgba(6, 9, 16, 0.34)");
        grad.addColorStop(1, "rgba(6, 9, 16, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cb.x, cb.y, cb.rx, cb.ry, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Y-Sorting 큐에 사냥터 랜드마크 오브젝트 등록 (충돌 없음, 깊이감만 부여)
   */
  enqueueProps(renderQueue, ctx, camX, camY, visW, visH) {
    for (const p of this.props) {
      if (p.x < camX - 120 || p.x > camX + visW + 120 || p.y < camY - 140 || p.y > camY + visH + 110) {
        continue;
      }
      renderQueue.push({
        y: p.y,
        draw: () => this.drawThemedProp(ctx, p)
      });
    }
  }

  drawThemedProp(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.scale, p.scale);

    // 공통 바닥 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.40)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 25, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.type === "market") {
      if (p.variant === 0) {
        // 나무 이정표 (진안 장터 고개)
        ctx.fillStyle = "#5C4028";
        ctx.fillRect(-3.5, -54, 7, 56);
        ctx.fillStyle = "#7C5634";
        ctx.beginPath();
        ctx.moveTo(-24, -48);
        ctx.lineTo(18, -48);
        ctx.lineTo(26, -41);
        ctx.lineTo(18, -34);
        ctx.lineTo(-24, -34);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#2A1B10";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        // 전통 장승 & 은은한 주황빛 청사초롱
        ctx.fillStyle = "#6A492B";
        ctx.beginPath();
        ctx.roundRect(-8, -66, 16, 68, 5);
        ctx.fill();
        ctx.strokeStyle = "#26180D";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // 장승 눈·이빨 조각
        ctx.fillStyle = "#E9C46A";
        ctx.beginPath();
        ctx.arc(-3.5, -52, 2, 0, Math.PI * 2);
        ctx.arc(3.5, -52, 2, 0, Math.PI * 2);
        ctx.fill();

        // 걸려 있는 주황빛 청사초롱
        ctx.fillStyle = "#4A321F";
        ctx.fillRect(6, -58, 16, 3.5);
        const glow = ctx.createRadialGradient(19, -46, 2, 19, -46, 26);
        glow.addColorStop(0, "rgba(255, 168, 52, 0.55)");
        glow.addColorStop(1, "rgba(255, 140, 24, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(19, -46, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#D94E34";
        ctx.beginPath();
        ctx.roundRect(13, -53, 12, 15, 4);
        ctx.fill();
        ctx.fillStyle = "#26547C";
        ctx.fillRect(13, -45, 12, 7);
        ctx.fillStyle = "#FFD166";
        ctx.beginPath();
        ctx.arc(19, -46, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.type === "forest") {
      // 1-2 부귀 하늘 삼나무(메타세콰이어): 음영이 진 적갈색 줄기 + 3단 겹침 원뿔형 침엽 수관
      // 수관 드리움 바닥 큰 그늘
      ctx.fillStyle = "rgba(6, 14, 11, 0.34)";
      ctx.beginPath();
      ctx.ellipse(0, 3, 34, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // 뿌리 및 나무줄기 (좌측 밝은 적갈색 / 우측 깊은 음영)
      const trunkGrad = ctx.createLinearGradient(-14, 0, 14, 0);
      trunkGrad.addColorStop(0, "#6A3823");
      trunkGrad.addColorStop(0.52, "#4B2516");
      trunkGrad.addColorStop(1, "#2A130B");
      ctx.fillStyle = trunkGrad;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.quadraticCurveTo(-9, -12, -8, -48);
      ctx.lineTo(8, -48);
      ctx.quadraticCurveTo(9, -12, 16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1E0D07";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 줄기 세로 수피 골
      ctx.strokeStyle = "rgba(132, 74, 48, 0.45)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-3, -44); ctx.lineTo(-5, 2);
      ctx.moveTo(2, -44); ctx.lineTo(4, 2);
      ctx.stroke();

      // 3단 겹침 원뿔형 메타세콰이어 침엽 수관
      const tiers = [
        { baseY: -28, apexY: -74, halfW: 38 },
        { baseY: -54, apexY: -98, halfW: 30 },
        { baseY: -78, apexY: -122, halfW: 21 }
      ];

      for (let t = 0; t < tiers.length; t++) {
        const tr = tiers[t];
        const coneGrad = ctx.createLinearGradient(-tr.halfW * 0.6, tr.apexY, tr.halfW * 0.7, tr.baseY);
        coneGrad.addColorStop(0, "#2D6A4F");
        coneGrad.addColorStop(0.55, "#1B4332");
        coneGrad.addColorStop(1, "#0D231A");

        ctx.fillStyle = coneGrad;
        ctx.strokeStyle = "#091912";
        ctx.lineWidth = 1.6;

        ctx.beginPath();
        ctx.moveTo(0, tr.apexY);
        ctx.lineTo(tr.halfW * 0.58, (tr.apexY + tr.baseY) * 0.5 + 2);
        ctx.lineTo(tr.halfW * 0.44, (tr.apexY + tr.baseY) * 0.5 + 1);
        ctx.lineTo(tr.halfW, tr.baseY);
        ctx.quadraticCurveTo(0, tr.baseY + 8, -tr.halfW, tr.baseY);
        ctx.lineTo(-tr.halfW * 0.44, (tr.apexY + tr.baseY) * 0.5 + 1);
        ctx.lineTo(-tr.halfW * 0.58, (tr.apexY + tr.baseY) * 0.5 + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 좌측 상단 솔잎 하이라이트 결
        ctx.strokeStyle = "rgba(82, 183, 136, 0.25)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-2, tr.apexY + 6);
        ctx.lineTo(-tr.halfW * 0.62, tr.baseY - 3);
        ctx.stroke();
      }
    } else if (p.type === "river") {
      if (p.variant === 0) {
        // 수몰 나루 낡은 배 묶음 말뚝 & 밧줄
        ctx.fillStyle = "#4B3B2B";
        ctx.beginPath();
        ctx.roundRect(-6, -42, 12, 44, 3);
        ctx.fill();
        ctx.strokeStyle = "#A68A64";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-7, -28); ctx.lineTo(7, -25);
        ctx.moveTo(-7, -22); ctx.lineTo(7, -19);
        ctx.stroke();
      } else {
        // 습지 바위와 바람에 흔들리는 물억새
        ctx.fillStyle = "#2F4550";
        ctx.beginPath();
        ctx.ellipse(0, -7, 20, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        const sway = Math.sin(this.time * 2.4 + p.seed) * 5;
        ctx.strokeStyle = "#74A892";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, -10); ctx.quadraticCurveTo(-14, -30, -10 + sway, -48);
        ctx.moveTo(2, -10); ctx.quadraticCurveTo(6, -32, 8 + sway, -52);
        ctx.moveTo(10, -8); ctx.quadraticCurveTo(16, -26, 18 + sway, -42);
        ctx.stroke();
      }
    } else if (p.type === "cliff") {
      // 1-4 운일암반일암: 이끼 낀 묵직한 화강암 기암괴석 바위 더미
      ctx.fillStyle = "#6C7582";
      ctx.strokeStyle = "#282D36";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 3);
      ctx.lineTo(-22, -32);
      ctx.lineTo(-4, -52);
      ctx.lineTo(18, -38);
      ctx.lineTo(26, -12);
      ctx.lineTo(22, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 암석 상단 푸른 고원 이끼
      ctx.fillStyle = "rgba(82, 132, 78, 0.75)";
      ctx.beginPath();
      ctx.ellipse(-3, -40, 13, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "pagoda") {
      // 1-5 마이산 탑사: 자연석으로 촘촘히 쌓아 올린 원뿔형 마이산 돌탑(천지탑)
      const levels = p.variant === 0 ? 7 : 5;
      for (let lv = 0; lv < levels; lv++) {
        const halfW = (levels === 7 ? 24 : 19) - lv * 2.7;
        const py = -5 - lv * 10.5;
        const stonesInRow = Math.max(2, Math.round(halfW / 5.5));
        for (let s = 0; s < stonesInRow; s++) {
          const t = stonesInRow === 1 ? 0 : (s / (stonesInRow - 1)) * 2 - 1;
          const sx = t * (halfW - 4);
          ctx.fillStyle = (lv + s) % 2 === 0 ? "#6D6875" : "#8A817C";
          ctx.strokeStyle = "#2B2635";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(sx, py, 6.8, 4.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      // 꼭대기 솟대석
      ctx.fillStyle = "#D4A359";
      ctx.fillRect(-2, -8 - levels * 10.5, 4, 11);
    } else if (p.type === "vault") {
      // 탐관의 비밀 내아 금고 보물 항아리
      ctx.fillStyle = "#9C6B24";
      ctx.strokeStyle = "#2B1B06";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -12, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFD166";
      ctx.beginPath();
      ctx.arc(-5, -21, 5, 0, Math.PI * 2);
      ctx.arc(5, -20, 5, 0, Math.PI * 2);
      ctx.arc(0, -25, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * 월드 상공 환경 파티클(반딧불, 낙엽·보랏빛 귀화, 새벽 물안개 구름, 황금 지맥 입자) 렌더링
   */
  renderWorldAtmosphere(ctx, propType, camX, camY, visW, visH) {
    // 1-1 밤안개 / 1-3 새벽 물안개 반투명 구름 레이어
    if (propType === "river" || propType === "market") {
      ctx.save();
      const fogAlpha = propType === "river" ? 0.16 : 0.09;
      for (const cb of this.cloudBands) {
        if (cb.x + cb.rx < camX || cb.x - cb.rx > camX + visW) continue;
        const grad = ctx.createRadialGradient(cb.x, cb.y, 12, cb.x, cb.y, cb.rx);
        grad.addColorStop(0, propType === "river" ? `rgba(176, 224, 238, ${fogAlpha})` : `rgba(200, 214, 230, ${fogAlpha})`);
        grad.addColorStop(1, "rgba(176, 224, 238, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cb.x, cb.y, cb.rx, cb.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 사냥터별 부유 환경 입자
    ctx.save();
    for (const p of this.particles) {
      if (p.x < camX - 20 || p.x > camX + visW + 20 || p.y < camY - 20 || p.y > camY + visH + 20) {
        continue;
      }
      const pulse = 0.45 + 0.5 * Math.sin(p.phase);

      if (propType === "market") {
        // 은은한 반딧불
        ctx.globalAlpha = pulse * 0.85;
        ctx.fillStyle = "#FFE066";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else if (propType === "forest") {
        if (p.alt) {
          // 보랏빛 귀화 불티
          ctx.globalAlpha = pulse * 0.9;
          ctx.fillStyle = "#C77DFF";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 바람에 흩날리는 적갈색 낙엽
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = "#C86D44";
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (propType === "pagoda" || propType === "vault") {
        // 땅에서 피어오르는 황금빛 지맥 입자
        ctx.globalAlpha = pulse * 0.88;
        ctx.fillStyle = "#FFD166";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 물안개 / 고원 바람 먼지 입자
        ctx.globalAlpha = pulse * 0.45;
        ctx.fillStyle = "#CFE8F3";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * 화면 가장자리 암전 안개 비네팅 (스크린 좌표계)
   */
  renderScreenVignette(ctx, vw, vh, isFever) {
    const grad = ctx.createRadialGradient(
      vw * 0.5,
      vh * 0.5,
      Math.min(vw, vh) * 0.30,
      vw * 0.5,
      vh * 0.5,
      Math.max(vw, vh) * 0.74
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, "rgba(6, 9, 16, 0.56)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);

    if (isFever) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 209, 102, 0.48)";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, vw - 8, vh - 8);
      ctx.restore();
    }
  }
}
