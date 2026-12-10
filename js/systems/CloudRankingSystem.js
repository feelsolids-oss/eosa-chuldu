import { SUPABASE_CONFIG, JINAN_REGIONS } from "../config/supabaseConfig.js";
import { STAGES } from "../config/gameData.js";
import { getMapaeSpec } from "./GuardianSystem.js";
import { CloudSyncGuard } from "../utils/syncGuard.js";

/**
 * 50인 운영 최적화 클라우드 세이브 & 서열 보드 시스템
 * - 외부 Supabase SDK 없이 브라우저 기본 fetch 사용
 * - HTTP 로컬 Wi-Fi 스마트폰 테스트 호환용 순수 JS 표준 SHA-256 내장 (crypto.subtle 비의존)
 * - Dirty-Flag + 15초 쿨타임 기반 할당량 절약형 자동 동기화
 */

const MAX_COMBAT_POWER_CAP = 50000000;

// ===== 순수 JS 표준 FIPS 180-4 SHA-256 구현 (HTTP 비보안 컨텍스트 100% 동작) =====
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr32(x, n) {
  return (x >>> n) | (x << (32 - n));
}

function utf8ToBytes(str) {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(str);
  }
  const out = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) {
      out.push(c);
    } else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return new Uint8Array(out);
}

export function sha256Hex(input) {
  const msg = utf8ToBytes(String(input));
  const bitLenHi = Math.floor((msg.length * 8) / 0x100000000);
  const bitLenLo = (msg.length * 8) >>> 0;

  const paddedLen = (((msg.length + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(paddedLen);
  buf.set(msg);
  buf[msg.length] = 0x80;

  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, "0"))
    .join("");
}

export function hashPin(pin) {
  return sha256Hex(String(pin ?? "").trim());
}

/**
 * 호패(프로필) 저장 데이터 구조 보장
 */
export function ensureProfileSaveState(saveState) {
  if (!saveState.profile || typeof saveState.profile !== "object") {
    saveState.profile = {
      nickname: "",
      pinHash: "",
      region: JINAN_REGIONS[0],
      isTempHopae: false,
      lastSyncedAt: 0
    };
  } else {
    const p = saveState.profile;
    p.nickname = typeof p.nickname === "string" ? p.nickname.trim() : "";
    p.pinHash = typeof p.pinHash === "string" ? p.pinHash : "";
    p.region = JINAN_REGIONS.includes(p.region) ? p.region : JINAN_REGIONS[0];
    p.isTempHopae = Boolean(p.isTempHopae);
    p.lastSyncedAt = Number(p.lastSyncedAt) || 0;
  }
  return saveState;
}

/**
 * 통합 전투력 산출 및 변조 상한(50,000,000) 가드
 * combatPower = Math.floor(atk * 4.5 + maxHp * 0.35 + accuracy * 12 + critRate * 800 + critDamage * 250 + mapaeTier * 600)
 */
export function computeUnifiedCombatPower(heroStats, mapaeTier = 1) {
  if (!heroStats) return 600;
  const atk = Number(heroStats.atk) || 45;
  const maxHp = Number(heroStats.maxHp) || 500;
  const accuracy = Number(heroStats.accuracy) || 100;
  const critRate = Number(heroStats.critRate) || 0.1;
  const critDamage = Number(heroStats.critDamage) || 1.5;
  const bossDmgMult = Number(heroStats.bossDmgMult) || 0;
  const skillCdMult = Number(heroStats.skillCdMult) || 0;
  const goldGainMult = Number(heroStats.goldGainMult) || 0;
  const tier = Math.max(1, Math.min(5, Number(mapaeTier) || 1));

  const raw = Math.floor(
    atk * 4.5 +
    maxHp * 0.35 +
    accuracy * 12 +
    critRate * 800 +
    critDamage * 250 +
    tier * 600 +
    bossDmgMult * 1200 +
    skillCdMult * 1800 +
    goldGainMult * 400
  );
  if (!Number.isFinite(raw)) return 600;
  return Math.max(0, Math.min(MAX_COMBAT_POWER_CAP, raw));
}

// UTF-8 안전 Base64 세이브 인코딩/디코딩
export function encodeSaveToBase64(stateObj) {
  const json = JSON.stringify(stateObj);
  const bytes = utf8ToBytes(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return "EOSA1:" + btoa(binary);
}

export function decodeSaveFromBase64(codeStr) {
  const trimmed = String(codeStr || "").trim();
  const payload = trimmed.startsWith("EOSA1:") ? trimmed.slice(6) : trimmed;
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder("utf-8").decode(bytes);
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== "object" || typeof parsed.level !== "number") {
    throw new Error("유효하지 않은 세이브 백업 코드입니다.");
  }
  return parsed;
}

export class CloudRankingSystem {
  constructor(game) {
    this.game = game;
    ensureProfileSaveState(this.game.state);

    this.syncGuard = this.game.syncGuard || new CloudSyncGuard({ minCooldownMs: 15000, cpDeltaThreshold: 0.01 });
    this.activeTab = "personal"; // "personal" | "region" | "hopae"
    this.leaderboardRows = [];
    this.lastFetchAt = 0;
    this.isFetching = false;
    this.isSyncing = false;
    this.statusMsg = "";

    this.syncAccumMs = 0;
    this.bindLifecycleSync();
  }

  isCloudConfigured() {
    const u = (SUPABASE_CONFIG.url || "").trim().toLowerCase();
    const k = (SUPABASE_CONFIG.anonKey || "").trim();
    return Boolean(u && k && (u.startsWith("https://") || u.startsWith("http://")));
  }

  getCleanBaseUrl() {
    let u = (SUPABASE_CONFIG.url || "").trim();
    while (u.endsWith("/")) u = u.slice(0, -1);
    return u;
  }

  getSupabaseHeaders() {
    const key = (SUPABASE_CONFIG.anonKey || "").trim();
    return {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${key}`
    };
  }

  hasRegisteredHopae() {
    const p = this.game.state.profile;
    return Boolean(p && p.nickname && p.nickname.length >= 2);
  }

  hasCloudBoundHopae() {
    const p = this.game.state.profile;
    return Boolean(p && p.nickname && p.nickname.length >= 2 && p.pinHash && p.pinHash.length === 64);
  }

  getPlayerRecordSummary() {
    const st = this.game.state;
    const p = st.profile;
    const bestIdx = Math.max(st.stageIndex || 0, st.quest?.maxStageIndex || 0);
    const bestStageObj = STAGES[Math.min(STAGES.length - 1, bestIdx)] || STAGES[0];
    const maxFloor = st.tower?.maxClearedFloor || 0;
    const bestStageLabel = maxFloor > 0 ? `${bestStageObj.id} · 탑${maxFloor}층` : bestStageObj.id;
    const tier = st.tier || 1;
    const cp = computeUnifiedCombatPower(this.game.hero?.stats, tier);

    return {
      nickname: p.nickname || "무명 야행어사",
      region: p.region || JINAN_REGIONS[0],
      level: st.level || 1,
      mapae_tier: tier,
      best_stage: bestStageLabel,
      best_stage_index: bestIdx,
      combat_power: cp
    };
  }

  bindLifecycleSync() {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        this.tryAutoSync("visibility_hidden");
      } else if (document.visibilityState === "visible" && this.isCloudConfigured()) {
        this.fetchServerTime(1500);
      }
    });
  }

  /**
   * 서버 기준 시각(server_epoch_ms) 수신 시 로컬 시계 오차 보정값 갱신
   */
  applyServerEpoch(serverEpochMs) {
    const num = Number(serverEpochMs);
    if (!Number.isFinite(num) || num < 1600000000000) return false;
    this.game.serverTimeOffsetMs = num - Date.now();
    this.game.hasServerTime = true;
    return true;
  }

  /**
   * POST /rest/v1/rpc/get_eosa_server_time 호출 (최대 1.5초 타임아웃 폴백)
   */
  async fetchServerTime(timeoutMs = 1500) {
    if (!this.isCloudConfigured()) return false;
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timerId = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(`${this.getCleanBaseUrl()}/rest/v1/rpc/get_eosa_server_time`, {
        method: "POST",
        headers: this.getSupabaseHeaders(),
        body: "{}",
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) return false;
      const data = await res.json();
      const epoch = typeof data === "number" ? data : data?.server_epoch_ms;
      return this.applyServerEpoch(epoch);
    } catch (_) {
      return false;
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  update(dt) {
    // 오프닝 타이틀 대기 중에는 주기적 동기화 타이머 중단
    if (this.game.isPausedInTitle) return;
    if (!this.isCloudConfigured() || !this.hasCloudBoundHopae()) return;

    const intervalMs = Math.max(15000, Number(SUPABASE_CONFIG.syncIntervalMs) || 60000);
    this.syncAccumMs += dt * 1000;
    if (this.syncAccumMs >= intervalMs) {
      this.syncAccumMs = 0;
      this.tryAutoSync("periodic");
    }
  }

  /**
   * 관문 보스 평정 또는 마패 승급 시 15초 쿨타임 내 즉시 동기화 트리거
   */
  notifyMilestoneReached() {
    this.tryAutoSync("boss_kill");
  }

  async tryAutoSync(reason = "periodic") {
    if (!this.isCloudConfigured() || !this.hasCloudBoundHopae()) return false;
    if (this.isSyncing) return false;
    if (!this.syncGuard.canSyncNow(this.game, reason)) return false;
    return this.syncNowToCloud(true);
  }

  /**
   * 호패 발급/정보 수정 등록
   */
  registerOrUpdateHopae({ nickname, pin, region, isTemp = false }) {
    const cleanName = String(nickname || "").trim();
    if (!isTemp && (cleanName.length < 2 || cleanName.length > 10)) {
      return { ok: false, message: "어사 호칭은 2~10자 사이로 입력해 주세요." };
    }

    const p = this.game.state.profile;
    if (isTemp) {
      if (!p.nickname) {
        const randNum = Math.floor(1000 + Math.random() * 9000);
        p.nickname = `야행어사${randNum}`;
      }
      p.isTempHopae = true;
      p.region = JINAN_REGIONS.includes(region) ? region : JINAN_REGIONS[0];
      this.game.saveGame();
      if (this.game.openingSystem) this.game.openingSystem.refreshTitleSummary();
      return { ok: true, message: `임시 호패 [${p.nickname}] 발급 완료! 언제든 [서열·호패]에서 정식 등록할 수 있습니다.` };
    }

    const pinStr = String(pin || "").trim();
    if (pinStr) {
      if (!/^\d{4}$/.test(pinStr)) {
        return { ok: false, message: "보안 PIN은 숫자 4자리(예: 1234)로 입력해 주세요." };
      }
      p.pinHash = hashPin(pinStr);
    } else if (!p.pinHash) {
      return { ok: false, message: "최초 호패 등록 시 숫자 4자리 보안 PIN이 필요합니다." };
    }

    p.nickname = cleanName;
    p.region = JINAN_REGIONS.includes(region) ? region : JINAN_REGIONS[0];
    p.isTempHopae = false;
    this.game.saveGame();
    if (this.game.openingSystem) this.game.openingSystem.refreshTitleSummary();

    return { ok: true, message: `🎖️ [${p.region}] 야행어사 '${p.nickname}' 호패가 등록되었습니다!` };
  }

  /**
   * POST /rest/v1/rpc/sync_eosa_player 호출
   */
  async syncNowToCloud(silent = false) {
    if (!this.hasCloudBoundHopae()) {
      if (!silent && this.game.ui) {
        this.game.ui.showToast("먼저 어사 호칭과 숫자 4자리 PIN으로 호패를 등록해 주세요.");
      }
      return false;
    }

    if (!this.isCloudConfigured()) {
      this.game.saveGame();
      if (!silent && this.game.ui) {
        this.game.ui.showToast("💾 로컬 호패 저장 완료! (supabaseConfig.js 연결 시 클라우드와 동기화됩니다)");
      }
      return false;
    }

    if (this.isSyncing) return false;
    this.isSyncing = true;

    try {
      this.lastSyncError = "";
      const rec = this.getPlayerRecordSummary();
      const st = this.game.state;
      // 클라우드 업로드 시 민감 pinHash는 인증용 p_pin_hash 파라미터로만 전달하고 save_data 사본 내부에서는 제거
      const saveCopy = JSON.parse(JSON.stringify(st));
      if (saveCopy.profile) {
        saveCopy.profile.pinHash = "";
      }

      const res = await fetch(`${this.getCleanBaseUrl()}/rest/v1/rpc/sync_eosa_player`, {
        method: "POST",
        headers: this.getSupabaseHeaders(),
        body: JSON.stringify({
          p_nickname: rec.nickname,
          p_pin_hash: st.profile.pinHash,
          p_region: rec.region,
          p_level: rec.level,
          p_mapae_tier: rec.mapae_tier,
          p_best_stage: rec.best_stage,
          p_best_stage_index: rec.best_stage_index,
          p_combat_power: rec.combat_power,
          p_save_data: saveCopy
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json().catch(() => ({ ok: true }));
      if (data && data.server_epoch_ms) {
        this.applyServerEpoch(data.server_epoch_ms);
      }
      if (data && data.ok === false) {
        this.lastSyncError = data.message || "호칭 중복 또는 PIN 불일치로 동기화에 실패했습니다.";
        if (!silent && this.game.ui) {
          this.game.ui.showToast(`⚠️ ${this.lastSyncError}`);
        }
        return false;
      }

      st.profile.lastSyncedAt = this.game.getTrustedNow ? this.game.getTrustedNow() : Date.now();
      this.syncGuard.markSynced(this.game);
      this.game.saveGame();

      if (!silent && this.game.ui) {
        this.game.ui.showToast("☁️ 클라우드 세이브 & 서열 동기화가 완료되었습니다!");
      }
      return true;
    } catch (_) {
      this.lastSyncError = "클라우드 서버 응답 지연 — 로컬 세이브에 안전하게 보관되었습니다.";
      if (!silent && this.game.ui) {
        this.game.ui.showToast(`⚠️ ${this.lastSyncError}`);
      }
      return false;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * POST /rest/v1/rpc/restore_eosa_player 호출로 다른 기기 세이브 복원
   */
  async restoreFromCloud(nickname, pin) {
    const cleanName = String(nickname || "").trim();
    const cleanPin = String(pin || "").trim();
    if (cleanName.length < 2) {
      return { ok: false, message: "복원할 어사 호칭을 정확히 입력해 주세요." };
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      return { ok: false, message: "보안 PIN 숫자 4자리를 입력해 주세요." };
    }
    if (!this.isCloudConfigured()) {
      return {
        ok: false,
        message: "현재 로컬 전용 모드입니다. 하단 [로컬 세이브 백업 코드 복원] 기능을 이용해 주세요."
      };
    }

    try {
      const pHash = hashPin(cleanPin);
      const res = await fetch(`${this.getCleanBaseUrl()}/rest/v1/rpc/restore_eosa_player`, {
        method: "POST",
        headers: this.getSupabaseHeaders(),
        body: JSON.stringify({
          p_nickname: cleanName,
          p_pin_hash: pHash
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data && data.server_epoch_ms) {
        this.applyServerEpoch(data.server_epoch_ms);
      }
      if (!data || data.ok === false || !data.save_data) {
        return {
          ok: false,
          message: data?.message || "일치하는 호패 기록이 없거나 보안 PIN이 다릅니다."
        };
      }

      const restoredState = data.save_data;
      ensureProfileSaveState(restoredState);
      restoredState.profile.nickname = cleanName;
      restoredState.profile.pinHash = pHash;
      restoredState.profile.region = JINAN_REGIONS.includes(data.region)
        ? data.region
        : restoredState.profile.region;
      restoredState.profile.isTempHopae = false;

      this.game.applyRestoredSaveState(restoredState);
      this.syncGuard.markSynced(this.game);
      return { ok: true, message: `☁️ [${cleanName}] 어사의 순찰 기록(Lv.${restoredState.level})을 성공적으로 불러왔습니다!` };
    } catch (_) {
      return { ok: false, message: "클라우드 복원 통신 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
    }
  }

  /**
   * GET /rest/v1/eosa_leaderboard?select=*&order=combat_power.desc&limit=100 조회
   */
  async fetchLeaderboard(force = false) {
    if (!this.isCloudConfigured()) {
      this.leaderboardRows = [];
      return [];
    }
    if (this.isFetching) return this.leaderboardRows;
    if (!force && Date.now() - this.lastFetchAt < 12000 && this.leaderboardRows.length > 0) {
      return this.leaderboardRows;
    }

    this.isFetching = true;
    try {
      const url = `${this.getCleanBaseUrl()}/rest/v1/eosa_leaderboard?select=*&order=combat_power.desc&limit=100`;
      const res = await fetch(url, {
        method: "GET",
        headers: this.getSupabaseHeaders()
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (Array.isArray(rows)) {
        this.leaderboardRows = rows.map((r) => ({
          nickname: String(r.nickname || r.player_name || "무명어사"),
          region: JINAN_REGIONS.includes(r.region) ? r.region : (r.region || "진안읍"),
          level: Number(r.level) || 1,
          mapae_tier: Math.max(1, Math.min(5, Number(r.mapae_tier ?? r.tier) || 1)),
          best_stage: String(r.best_stage || "1-1"),
          combat_power: Math.max(0, Math.min(MAX_COMBAT_POWER_CAP, Number(r.combat_power) || 0))
        }));
        this.lastFetchAt = Date.now();
      }
    } catch (_) {
      // 오프라인 또는 테이블 미생성 시 로컬 행만 안전하게 표시
    } finally {
      this.isFetching = false;
    }
    return this.leaderboardRows;
  }

  /**
   * 클라우드 행 + 내 실시간 기록을 병합하여 정렬된 개인 서열 목록 반환
   */
  getMergedPersonalRows() {
    const myRec = this.getPlayerRecordSummary();
    const map = new Map();

    for (const r of this.leaderboardRows) {
      map.set(r.nickname, { ...r, isMe: r.nickname === myRec.nickname && this.hasRegisteredHopae() });
    }

    // 내 현재 실시간 데이터 병합 (더 높은 전투력 기준 즉시 반영)
    const myKey = this.hasRegisteredHopae() ? myRec.nickname : "__LOCAL_ME__";
    const existingMe = map.get(myKey);
    map.set(myKey, {
      ...myRec,
      combat_power: existingMe ? Math.max(existingMe.combat_power, myRec.combat_power) : myRec.combat_power,
      isMe: true
    });

    return Array.from(map.values())
      .sort((a, b) => b.combat_power - a.combat_power)
      .slice(0, 100);
  }

  /**
   * 관할 구역 대항전: 12개 구역별 상위 3명(Top-3) 평균 전투력 집계 및 정렬
   */
  getRegionTop3Competition() {
    const allRows = this.getMergedPersonalRows();
    const grouped = new Map();
    for (const reg of JINAN_REGIONS) {
      grouped.set(reg, []);
    }

    for (const r of allRows) {
      const reg = grouped.has(r.region) ? r.region : JINAN_REGIONS[JINAN_REGIONS.length - 1];
      grouped.get(reg).push(r);
    }

    const results = [];
    for (const reg of JINAN_REGIONS) {
      const members = grouped.get(reg).sort((a, b) => b.combat_power - a.combat_power);
      const top3 = members.slice(0, 3);
      const avgCp = top3.length > 0
        ? Math.round(top3.reduce((acc, cur) => acc + cur.combat_power, 0) / top3.length)
        : 0;

      results.push({
        region: reg,
        memberCount: members.length,
        top3AvgCp: avgCp,
        topRepresentative: top3[0] ? top3[0].nickname : "-",
        isMyRegion: reg === (this.game.state.profile.region || JINAN_REGIONS[0])
      });
    }

    results.sort((a, b) => b.top3AvgCp - a.top3AvgCp || b.memberCount - a.memberCount);
    return results;
  }
}
