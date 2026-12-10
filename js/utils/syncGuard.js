/**
 * 50인 초기 운영 대비 클라우드 동기화 호출 절약 가드 (Dirty-Flag + 15초 쿨타임 + 타이틀 대기 차단)
 * - 추후 CloudRankingSystem 연결 시 불필요한 주기적 Supabase RPC 호출을 원천 억제합니다.
 */

export class CloudSyncGuard {
  constructor(options = {}) {
    this.minCooldownMs = options.minCooldownMs ?? 15000;
    this.cpDeltaThreshold = options.cpDeltaThreshold ?? 0.01; // 전투력 1% 이상 변동 시 Dirty
    this.lastSyncedSnapshot = null;
    this.lastSyncTimestamp = 0;
  }

  /**
   * 현재 게임 상태로부터 비교용 경량 스냅샷 추출
   */
  extractSnapshot(game) {
    const st = game?.state || {};
    const bestStage = Math.max(st.stageIndex || 0, st.quest?.maxStageIndex || 0);
    return {
      level: Number(st.level) || 1,
      mapaeTier: Number(st.tier) || 1,
      bestStage,
      combatPower: Number(game?.hero?.stats?.combatPower) || 0
    };
  }

  /**
   * 직전 동기화 시점 대비 의미 있는 성장 변화가 있었는지 판별
   */
  isDirty(snapshot) {
    const prev = this.lastSyncedSnapshot;
    if (!prev) return true;

    if (snapshot.level !== prev.level) return true;
    if (snapshot.mapaeTier !== prev.mapaeTier) return true;
    if (snapshot.bestStage !== prev.bestStage) return true;

    const baseCp = Math.max(1, prev.combatPower);
    const cpRatioDiff = Math.abs(snapshot.combatPower - prev.combatPower) / baseCp;
    return cpRatioDiff >= this.cpDeltaThreshold;
  }

  /**
   * 동기화 실행 가능 여부 검사
   * @param {object} game - EosaGame 인스턴스
   * @param {"periodic"|"boss_kill"|"manual"|"visibility_hidden"} reason - 호출 사유
   */
  canSyncNow(game, reason = "periodic") {
    // 1. 오프닝 타이틀 대기 중(isPausedInTitle)에는 주기적 API 호출 완전 중단
    if (game?.isPausedInTitle && reason === "periodic") {
      return false;
    }

    const now = Date.now();
    // 2. 보스 처치 / 수동 저장 / 탭 숨김 포함 최소 15초 쿨타임 적용
    if (now - this.lastSyncTimestamp < this.minCooldownMs) {
      return false;
    }

    const snap = this.extractSnapshot(game);
    if (reason === "manual") {
      return true;
    }

    // 3. 주기적 동기화 및 자동 이벤트는 실제 스탯/관문 변경분이 있을 때만 허용
    if (reason === "boss_kill") {
      return true;
    }
    return this.isDirty(snap);
  }

  markSynced(game) {
    this.lastSyncedSnapshot = this.extractSnapshot(game);
    this.lastSyncTimestamp = Date.now();
  }
}
