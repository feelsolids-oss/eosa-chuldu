import { STAGES, CODEX_ITEMS } from "../config/gameData.js";
import { getExpRequired } from "../config/heroConfig.js";

/**
 * 재접속 오프라인 방치 순찰 정산 시스템 (최소 60초 ~ 최대 12시간 상한)
 */

const MIN_OFFLINE_SEC = 60;
const MAX_OFFLINE_SEC = 43200; // 12시간

function clamp(min, max, val) {
  return Math.max(min, Math.min(max, val));
}

export function formatPatrolDuration(totalSec) {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = Math.floor(totalSec % 60);
  if (hrs > 0) {
    return `${hrs}시간 ${mins}분 야행 순찰 완료`;
  }
  return `${mins}분 ${secs}초 야행 순찰 완료`;
}

export class OfflineSystem {
  constructor(game, initialLastActiveAt = 0, initialLastStageId = null) {
    this.game = game;
    this.pendingReport = null;
    this.saveTimerAccum = 0;

    this.evaluateOfflineProgress(initialLastActiveAt, initialLastStageId);
    this.bindLifecycleListeners();
  }

  getNowMs() {
    return this.game && typeof this.game.getTrustedNow === "function"
      ? this.game.getTrustedNow()
      : Date.now();
  }

  stampCurrentActivity() {
    const st = this.game.state;
    const curStage = STAGES[st.stageIndex] || STAGES[0];
    st.lastActiveAt = this.getNowMs();
    st.lastStageId = curStage.id;
  }

  reverifyWithTrustedTime(prevLastActiveAt, prevStageId) {
    // 서버 기준 시각 수신 후 오프라인 경과 시간을 재검증하여 기기 시계 조작 치트를 원천 차단
    this.pendingReport = null;
    return this.evaluateOfflineProgress(prevLastActiveAt, prevStageId);
  }

  bindLifecycleListeners() {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        this.stampCurrentActivity();
        this.game.saveGame();
      } else if (document.visibilityState === "visible" && !this.pendingReport) {
        const last = this.game.state.lastActiveAt || 0;
        if (last > 0 && this.getNowMs() - last >= MIN_OFFLINE_SEC * 1000) {
          this.evaluateOfflineProgress(last, this.game.state.lastStageId);
          if (this.pendingReport && this.game.ui && !this.game.isPausedInTitle) {
            this.game.ui.openModal("modal-offline");
          }
        }
      }
    });

    window.addEventListener("pagehide", () => {
      this.stampCurrentActivity();
      this.game.saveGame();
    });
  }

  update(dt) {
    // 5초 주기 마지막 활동 시각 갱신 및 저장
    this.saveTimerAccum += dt;
    if (this.saveTimerAccum >= 5.0) {
      this.saveTimerAccum = 0;
      if (!this.pendingReport) {
        this.stampCurrentActivity();
        this.game.saveGame();
      }
    }
  }

  evaluateOfflineProgress(prevLastActiveAt, prevStageId) {
    if (!prevLastActiveAt || prevLastActiveAt <= 0) {
      this.stampCurrentActivity();
      return null;
    }

    const nowMs = this.getNowMs();
    // 저장된 시각이 현재 신뢰 시각보다 미래인 경우(시계 조작 흔적): 보상 없이 타임스탬프만 정상화
    if (prevLastActiveAt > nowMs) {
      this.pendingReport = null;
      this.stampCurrentActivity();
      this.game.saveGame();
      return null;
    }

    const rawElapsedSec = Math.floor((nowMs - prevLastActiveAt) / 1000);
    if (rawElapsedSec < MIN_OFFLINE_SEC) {
      this.pendingReport = null;
      this.stampCurrentActivity();
      return null;
    }

    const offlineSec = Math.min(MAX_OFFLINE_SEC, rawElapsedSec);
    const wasCapped = rawElapsedSec > MAX_OFFLINE_SEC;

    const stage =
      STAGES.find((s) => s.id === prevStageId) ||
      STAGES[this.game.state.stageIndex] ||
      STAGES[0];

    const heroStats = this.game.hero.stats;
    const heroAcc = heroStats ? heroStats.accuracy : 100;
    const heroCp = heroStats ? heroStats.combatPower : 600;

    // 명중 보정치: clamp(0.35, 1.0, heroAccuracy / stageReqAccuracy)
    const efficiency = clamp(0.35, 1.0, heroAcc / stage.recAccuracy);

    // 사냥터 평균 몬스터 스펙 산출
    let avgHp = 180;
    let avgGold = 18;
    let avgExp = 18;
    let avgSoulChance = 0.12;
    const stageCodexIds = new Set();

    if (stage.monsters && stage.monsters.length > 0) {
      let hpSum = 0;
      let goldSum = 0;
      let expSum = 0;
      let soulSum = 0;
      for (const m of stage.monsters) {
        hpSum += m.hp;
        goldSum += ((m.gold[0] + m.gold[1]) * 0.5);
        expSum += (m.exp || 18);
        soulSum += m.soulChance || 0.1;
        if (Array.isArray(m.drops)) {
          for (const dr of m.drops) stageCodexIds.add(dr.itemId);
        }
      }
      avgHp = hpSum / stage.monsters.length;
      avgGold = goldSum / stage.monsters.length;
      avgExp = expSum / stage.monsters.length;
      avgSoulChance = soulSum / stage.monsters.length;
    }

    // 전투력 및 명중 보정 기반 분당 처치 수 산출
    const rawKillsPerMin = ((heroCp * 1.15) / Math.max(100, avgHp)) * 9.5 * efficiency;
    const killsPerMin = clamp(10, 56, rawKillsPerMin);
    const totalKills = Math.max(1, Math.round((offlineSec / 60) * killsPerMin));

    // 보상 산출: 경험치, 엽전(엽전 획득량 부옵션 반영), 도깨비 혼불, 장비 강화석(자동 분해 환산분), 낮은 확률 도감 전리품(1~2종)
    const goldGainMult = 1 + (heroStats?.goldGainMult || 0);
    const expReward = Math.max(20, Math.round(totalKills * avgExp * 0.82));
    const goldReward = Math.max(25, Math.round(totalKills * avgGold * 0.85 * goldGainMult));
    const soulReward = Math.max(1, Math.floor(totalKills * avgSoulChance * 0.72));
    const stoneReward = Math.max(1, Math.floor(totalKills * 0.14 * (1 + stage.index * 0.35)));

    const codexRewards = [];
    const candidateIds = Array.from(stageCodexIds);
    for (const cid of candidateIds) {
      if (codexRewards.length >= 2) break;
      // 경과 시간에 비례한 낮은 확률 드랍 (최대 65%)
      const dropProb = Math.min(0.65, 0.10 + (offlineSec / 3600) * 0.18) * efficiency;
      if (Math.random() < dropProb) {
        const meta = CODEX_ITEMS.find((c) => c.id === cid);
        if (meta) {
          const cnt = offlineSec >= 7200 && Math.random() < 0.45 ? 2 : 1;
          codexRewards.push({
            itemId: cid,
            name: meta.name,
            emoji: meta.emoji,
            count: cnt
          });
        }
      }
    }

    this.pendingReport = {
      offlineSec,
      wasCapped,
      durationText: formatPatrolDuration(offlineSec),
      stageName: stage.name,
      efficiencyPct: Math.round(efficiency * 100),
      totalKills,
      expReward,
      goldReward,
      soulReward,
      stoneReward,
      codexRewards
    };

    return this.pendingReport;
  }

  claimPendingRewards() {
    if (!this.pendingReport) return null;
    const rep = this.pendingReport;
    const st = this.game.state;

    st.gold += rep.goldReward;
    st.soul += rep.soulReward;
    st.equipment.enhanceStones += rep.stoneReward;

    // 오프라인 경험치 및 다중 레벨업 정산
    st.exp += (rep.expReward || 0);
    let gainedLevels = 0;
    while (st.exp >= getExpRequired(st.level)) {
      st.exp -= getExpRequired(st.level);
      st.level += 1;
      gainedLevels += 1;
    }
    rep.gainedLevels = gainedLevels;
    if (gainedLevels > 0) {
      this.game.recalculateHeroStats(false);
    }

    for (const cr of rep.codexRewards) {
      st.codexInventory[cr.itemId] = (st.codexInventory[cr.itemId] || 0) + cr.count;
    }

    this.pendingReport = null;
    this.stampCurrentActivity();
    this.game.saveGame();

    // 시각 및 청각 보상 피드백
    const hero = this.game.hero;
    const combat = this.game.combat;
    combat.spawnShockwave(hero.x, hero.y, 175, "#FFD166", 0.45);
    combat.spawnHitSparks(hero.x, hero.y - 18, "#FFD166", 20);
    const lvText = gainedLevels > 0 ? ` · Lv+${gainedLevels}!` : "";
    combat.spawnFloatingText(
      hero.x,
      hero.y - 72,
      `순찰 정산 +🪙${rep.goldReward.toLocaleString()} · +✨${(rep.expReward || 0).toLocaleString()} EXP${lvText}`,
      "#FFD166",
      16,
      true
    );

    if (this.game.audioSystem) {
      this.game.audioSystem.playRareDrop();
    }

    return rep;
  }
}
