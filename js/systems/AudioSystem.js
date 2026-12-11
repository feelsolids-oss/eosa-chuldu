/**
 * 무외부파일 순수 Web Audio API 사운드 시스템
 * - 마스터 DynamicsCompressorNode + 45ms/60ms 스로틀링으로 다중 타격 시 클리핑 완전 방지
 * - 프로시저럴 타격/도술/대고·징 출두 효과음 7종
 * - 한국 전통 단조 5음계(C, Eb, F, G, Bb) 가야금 탄현 · 대금 비브라토 · 장구 야행 BGM 시퀀서 (보스/던전 긴장 모드 전환 지원)
 */

const AUDIO_SAVE_KEY = "eosa_chuldu_audio_v1";

// 한국 단조 5음계(계면조 느낌: C, Eb, F, G, Bb) 주파수 테이블
const PENTA_LOW = [130.81, 155.56, 174.61, 196.00, 233.08];   // C3 ~ Bb3 (거문고 저음)
const PENTA_MID = [261.63, 311.13, 349.23, 392.00, 466.16];   // C4 ~ Bb4 (가야금 탄현)
const PENTA_HIGH = [523.25, 622.25, 698.46, 783.99, 932.33];  // C5 ~ Bb5 (대금 선율 / 풍경)

const ARPEGGIO_PATTERN = [0, 2, 3, 2, 1, 3, 4, 3, 0, 1, 3, 2, 4, 3, 1, 0];
const DAEGEUM_MELODY = [
  0, -1, -1, 2, -1, 3, -1, -1,
  4, -1, 3, -1, 2, -1, -1, -1,
  3, -1, -1, 1, -1, 0, -1, -1,
  1, -1, 2, -1, 0, -1, -1, -1
];

// 오프닝 전용 장중한 대금 독주 선율 & 여백 있는 가야금 복현(5도 화음) 시퀀스 (16스텝 느린 호흡)
const TITLE_DAEGEUM_SOLO = [
  0, -1, -1, 1, -1, 2, -1, -1,
  3, -1, 4, -1, 3, -1, 2, -1,
  1, -1, -1, 0, -1, -1, 3, -1,
  2, -1, 1, -1, 0, -1, -1, -1
];
const TITLE_CHORD_ROOTS = [
  [0, 3], null, null, null,
  [1, 4], null, null, null,
  [2, 0], null, null, null,
  [3, 0], null, [1, 3], null
];

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.titleGain = null;
    this.fieldBgmGain = null;
    this.noiseBuffer = null;

    const saved = this.loadPrefs();
    this.bgmOn = saved.bgmOn;
    this.sfxOn = saved.sfxOn;

    this.bgmMode = "title"; // "title" (오프닝·서막) | "field" (인게임 사냥터)
    this.crossfadeUntilMs = 0;
    this.intenseMode = false; // 보스전 또는 일일 던전 시 true
    this.lastPlayed = new Map();
    this.lootPitchIdx = 0;
    this.activeVoices = 0;
    this.maxConcurrentVoices = 14;

    // BGM 시퀀서 상태
    this.seqStep = 0;
    this.nextNoteTime = 0;
    this.seqIntervalId = null;

    this.titleSeqStep = 0;
    this.nextTitleNoteTime = 0;
    this.titleSeqIntervalId = null;

    this.bindFirstGestureUnlock();
  }

  loadPrefs() {
    try {
      const raw = localStorage.getItem(AUDIO_SAVE_KEY);
      if (!raw) return { bgmOn: true, sfxOn: true };
      const p = JSON.parse(raw);
      return {
        bgmOn: typeof p.bgmOn === "boolean" ? p.bgmOn : true,
        sfxOn: typeof p.sfxOn === "boolean" ? p.sfxOn : true
      };
    } catch (_) {
      return { bgmOn: true, sfxOn: true };
    }
  }

  savePrefs() {
    try {
      localStorage.setItem(AUDIO_SAVE_KEY, JSON.stringify({ bgmOn: this.bgmOn, sfxOn: this.sfxOn }));
    } catch (_) {
      // 저장 제한 무시
    }
  }

  bindFirstGestureUnlock() {
    const unlock = () => {
      this.ensureContext();
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });

    // 모바일 앱 전환·화면 잠금 후 복귀 시 suspended 상태 자동 복구
    const tryResumeAudio = () => {
      if ((this.bgmOn || this.sfxOn) && this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        tryResumeAudio();
      }
    });
    window.addEventListener("pageshow", tryResumeAudio);
    window.addEventListener("focus", tryResumeAudio);
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();

      // 마스터 DynamicsCompressorNode (다수 몬스터 타격 시 피크 클리핑 억제)
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(8, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);
      this.compressor.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxOn ? 0.52 : 0;
      this.sfxGain.connect(this.compressor);

      // BGM은 사냥 피로감이 없도록 효과음보다 은은하게 믹싱
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmOn ? 0.19 : 0;
      this.bgmGain.connect(this.compressor);

      // 오프닝 타이틀 국악 채널 vs 인게임 사냥터 국악 채널 (크로스페이드용)
      this.titleGain = this.ctx.createGain();
      this.titleGain.gain.value = this.bgmMode === "title" ? 1.0 : 0.0001;
      this.titleGain.connect(this.bgmGain);

      this.fieldBgmGain = this.ctx.createGain();
      this.fieldBgmGain.gain.value = this.bgmMode === "field" ? 1.0 : 0.0001;
      this.fieldBgmGain.connect(this.bgmGain);

      this.noiseBuffer = this.createWhiteNoiseBuffer(2.0);
      this.startNightWindAmbience();
      this.startTitleBgmScheduler();
      this.startBgmScheduler();
      return true;
    } catch (_) {
      return false;
    }
  }

  createWhiteNoiseBuffer(durationSec) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  toggleBgm() {
    this.bgmOn = !this.bgmOn;
    this.savePrefs();
    this.ensureContext();
    if (this.ctx && this.bgmGain) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.setTargetAtTime(this.bgmOn ? 0.19 : 0, now, 0.06);
      if (this.bgmOn && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }
    return this.bgmOn;
  }

  /**
   * 오프닝 전용 장중한 국악 테마("title") <-> 사냥터 야행 전투 BGM("field") 부드러운 크로스페이드
   */
  setBgmMode(mode, fadeSec = 1.15) {
    if (mode !== "title" && mode !== "field") return;
    if (this.bgmMode === mode && (!this.ctx || this.crossfadeUntilMs === 0)) {
      this.bgmMode = mode;
    }
    this.bgmMode = mode;
    this.crossfadeUntilMs = performance.now() + fadeSec * 1300;
    if (this.ctx && this.titleGain && this.fieldBgmGain) {
      const now = this.ctx.currentTime;
      const tau = Math.max(0.12, fadeSec * 0.34);
      this.titleGain.gain.cancelScheduledValues(now);
      this.fieldBgmGain.gain.cancelScheduledValues(now);
      this.titleGain.gain.setTargetAtTime(mode === "title" ? 1.0 : 0.0001, now, tau);
      this.fieldBgmGain.gain.setTargetAtTime(mode === "field" ? 1.0 : 0.0001, now, tau);
    }
  }

  /**
   * 수묵 운무 전환 / 두루마리 막 전환 시 은은한 먹바람 효과음
   */
  playMistTransition() {
    if (!this.canPlaySfx("mist", 140)) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(620, t);
    filter.frequency.exponentialRampToValueAtTime(195, t + 0.42);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.48);
  }

  toggleSfx() {
    this.sfxOn = !this.sfxOn;
    this.savePrefs();
    this.ensureContext();
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.setTargetAtTime(this.sfxOn ? 0.52 : 0, now, 0.03);
      if (this.sfxOn && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }
    return this.sfxOn;
  }

  setIntenseMode(isIntense) {
    this.intenseMode = Boolean(isIntense);
  }

  canPlaySfx(key, throttleMs = 45, priority = false) {
    if (!this.sfxOn) return false;
    if (!this.ctx || this.ctx.state !== "running") return false;
    if (!priority && this.activeVoices >= this.maxConcurrentVoices) return false;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < throttleMs) return false;
    this.lastPlayed.set(key, now);
    this.claimVoice(0.24);
    return true;
  }

  claimVoice(durationSec = 0.24) {
    this.activeVoices += 1;
    setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, Math.max(80, Math.round(durationSec * 1000)));
  }

  // ===== 프로시저럴 효과음(SFX) 고도화 =====

  /**
   * 1. 평타 1·2·3타 청염검 바람 베기음 (1~2타: 날카로운 베기 / 3타: 저음 바디 펀치가 섞인 묵직한 마무리)
   */
  playSlash(step = 1) {
    if (!this.canPlaySfx("slash", 45)) return;
    const t = this.ctx.currentTime;
    const isThird = step === 3;

    // 바람 가르는 노이즈 스윕
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = isThird ? 2.6 : 2.2;
    filter.frequency.setValueAtTime(isThird ? 1620 : 1240 + step * 160, t);
    filter.frequency.exponentialRampToValueAtTime(isThird ? 320 : 480, t + (isThird ? 0.17 : 0.10));

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, t);
    nGain.gain.linearRampToValueAtTime(isThird ? 0.36 : 0.23, t + 0.012);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + (isThird ? 0.18 : 0.11));

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.20);

    // 청염 검기 배음
    const osc = this.ctx.createOscillator();
    osc.type = isThird ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(isThird ? 420 : 540 + step * 55, t);
    osc.frequency.exponentialRampToValueAtTime(isThird ? 145 : 225, t + (isThird ? 0.16 : 0.095));

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isThird ? 0.20 : 0.11, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + (isThird ? 0.17 : 0.10));

    osc.connect(oGain);
    oGain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.18);

    // 3타 마무리: 묵직한 저음 바디(Sub Thump) 레이어 추가
    if (isThird) {
      const sub = this.ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.setValueAtTime(142, t);
      sub.frequency.exponentialRampToValueAtTime(44, t + 0.16);

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.32, t);
      sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

      sub.connect(sGain);
      sGain.connect(this.sfxGain);
      sub.start(t);
      sub.stop(t + 0.18);
    }
  }

  /**
   * 1-B. 청염 반월참 전용 광역 검기 파동음 (묵직한 저음 폭발 + 넓은 바람 궤적)
   */
  playCrescent() {
    if (!this.canPlaySfx("crescent", 80, true)) return;
    const t = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.9;
    filter.frequency.setValueAtTime(1750, t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.28);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, t);
    nGain.gain.linearRampToValueAtTime(0.38, t + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.30);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.32);

    const sub = this.ctx.createOscillator();
    sub.type = "triangle";
    sub.frequency.setValueAtTime(165, t);
    sub.frequency.exponentialRampToValueAtTime(46, t + 0.24);

    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.34, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(t);
    sub.stop(t + 0.28);
  }

  /**
   * 2. 오방 부적 사출 도술 발동음
   */
  playTalisman() {
    if (!this.canPlaySfx("talisman", 45)) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(698.46, t); // F5
    osc.frequency.exponentialRampToValueAtTime(1046.5, t + 0.13); // C6

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.20, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  /**
   * 3. 천벌 사인뢰 낙뢰 타격음 (묵직한 저음 럼블 + 크랙)
   */
  playThunder() {
    if (!this.canPlaySfx("thunder", 55, true)) return;
    const t = this.ctx.currentTime;

    // 고역 낙뢰 파열음
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + 0.34);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.42, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.38);

    // 묵직한 천둥 서브 럼블
    const sub = this.ctx.createOscillator();
    sub.type = "triangle";
    sub.frequency.setValueAtTime(125, t);
    sub.frequency.exponentialRampToValueAtTime(36, t + 0.38);

    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.40, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.40);

    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(t);
    sub.stop(t + 0.42);
  }

  /**
   * 4. 치명타 적중 시 쾌감 있는 금속성 임팩트음 + 저음 펀치 바디
   */
  playCrit() {
    if (!this.canPlaySfx("crit", 55)) return;
    const t = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "square";
    osc1.frequency.setValueAtTime(932.33, t);
    osc1.frequency.exponentialRampToValueAtTime(466.16, t + 0.09);
    osc2.frequency.setValueAtTime(1396.91, t);
    osc2.frequency.exponentialRampToValueAtTime(783.99, t + 0.07);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.10);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.11);
    osc2.stop(t + 0.11);

    // 치명타 저음 타격 바디(Punch)
    const punch = this.ctx.createOscillator();
    punch.type = "sine";
    punch.frequency.setValueAtTime(155, t);
    punch.frequency.exponentialRampToValueAtTime(48, t + 0.12);

    const pGain = this.ctx.createGain();
    pGain.gain.setValueAtTime(0.30, t);
    pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

    punch.connect(pGain);
    pGain.connect(this.sfxGain);
    punch.start(t);
    punch.stop(t + 0.14);
  }

  /**
   * 4-B. 보스 등장 경고 대고 & 저음 징 울림
   */
  playBossEntrance() {
    if (!this.canPlaySfx("bossEntrance", 400, true)) return;
    const t = this.ctx.currentTime;

    // 묵직한 심연 대고 1타
    const drum = this.ctx.createOscillator();
    drum.type = "sine";
    drum.frequency.setValueAtTime(84, t);
    drum.frequency.exponentialRampToValueAtTime(28, t + 0.55);

    const dGain = this.ctx.createGain();
    dGain.gain.setValueAtTime(0.56, t);
    dGain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);

    drum.connect(dGain);
    dGain.connect(this.sfxGain);
    drum.start(t);
    drum.stop(t + 0.62);

    // 불길한 저역 금속 배음 (경고 징)
    const freqs = [130.81, 185.0, 277.18];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(f, t + 0.04);
      osc.frequency.linearRampToValueAtTime(f * 0.96, t + 0.85);

      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(620, t + 0.04);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + 0.04);
      g.gain.linearRampToValueAtTime(0.16 / (idx + 1), t + 0.10);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.88);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + 0.04);
      osc.stop(t + 0.92);
    });
  }

  /**
   * 4-C. 보스 광역 낙하·돌진 충격음 (관인 낙하 / 천지 돌탑 / 들배지기)
   */
  playBossImpact(kind = "heavy") {
    if (!this.canPlaySfx("bossImpact", 90, true)) return;
    const t = this.ctx.currentTime;
    const isHeavy = kind !== "light";

    const sub = this.ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(isHeavy ? 112 : 138, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + (isHeavy ? 0.34 : 0.20));

    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(isHeavy ? 0.48 : 0.30, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + (isHeavy ? 0.36 : 0.22));

    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(t);
    sub.stop(t + 0.38);

    // 지면 파열/암석 크랙 노이즈
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(isHeavy ? 920 : 1200, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + 0.24);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isHeavy ? 0.32 : 0.20, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.28);
  }

  /**
   * 4-D. 수호령(힙망·효비) 보조기 및 합동기 고유 효과음
   */
  playGuardianSkill(guardianId = "guardian_hipmang") {
    if (!this.canPlaySfx("guardian", 110)) return;
    const t = this.ctx.currentTime;
    const isHyobi = guardianId === "guardian_hyobi";

    if (isHyobi) {
      // 효비: 황금 번개 발톱 할퀴기 + 호랑이 포효 저음
      const roar = this.ctx.createOscillator();
      roar.type = "sawtooth";
      roar.frequency.setValueAtTime(190, t);
      roar.frequency.exponentialRampToValueAtTime(62, t + 0.24);

      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(680, t);

      const rGain = this.ctx.createGain();
      rGain.gain.setValueAtTime(0.24, t);
      rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

      roar.connect(lp);
      lp.connect(rGain);
      rGain.connect(this.sfxGain);
      roar.start(t);
      roar.stop(t + 0.28);
    } else {
      // 힙망: 청염 불꽃 질주 바람 + 발굽 충격
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(980, t);
      bp.frequency.exponentialRampToValueAtTime(340, t + 0.22);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.26, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.sfxGain);
      noise.start(t);
      noise.stop(t + 0.25);
    }
  }

  /**
   * 5. 엽전·혼불 자석 흡수 시 맑고 짧은 국악 풍경/엽전 소리 (60ms 스로틀링)
   */
  playLoot() {
    if (!this.canPlaySfx("loot", 60)) return;
    const t = this.ctx.currentTime;
    const baseFreq = PENTA_HIGH[this.lootPitchIdx % PENTA_HIGH.length] * 2;
    this.lootPitchIdx = (this.lootPitchIdx + 1) % PENTA_HIGH.length;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.setValueAtTime(baseFreq * 1.25, t + 0.022);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  /**
   * 6. 영웅·전설 장비 빛기둥 드랍 시 화사한 3화음 종소리 징글
   */
  playRareDrop() {
    if (!this.canPlaySfx("rareDrop", 90)) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 783.99, 1046.50]; // C5 -> G5 -> C6

    notes.forEach((freq, idx) => {
      const st = t + idx * 0.07;
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, st);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(0.24, st + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.42);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(st);
      osc.stop(st + 0.44);
    });
  }

  /**
   * 7. 암행어사 출두야! 발동 시 전통 대고(큰북) 2연타 울림 + 황금 징(Gong) 여운 + 병졸 집결·포박 결박음
   */
  playChuldu() {
    if (!this.canPlaySfx("chuldu", 250, true)) return;
    const t = this.ctx.currentTime;

    // 전통 대고(큰북) 2연타 (쿵- 쿵!)
    [0, 0.17].forEach((offset, idx) => {
      const st = t + offset;
      const drum = this.ctx.createOscillator();
      drum.type = "sine";
      drum.frequency.setValueAtTime(idx === 1 ? 106 : 92, st);
      drum.frequency.exponentialRampToValueAtTime(34, st + 0.36);

      const dGain = this.ctx.createGain();
      dGain.gain.setValueAtTime(idx === 1 ? 0.56 : 0.44, st);
      dGain.gain.exponentialRampToValueAtTime(0.001, st + 0.40);

      drum.connect(dGain);
      dGain.connect(this.sfxGain);
      drum.start(st);
      drum.stop(st + 0.42);
    });

    // 황금 징(Gong) 웅장한 금속 배음 여운
    const gongStart = t + 0.18;
    const partials = [196.0, 293.66, 466.16, 612.0];
    partials.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, gongStart);
      osc.frequency.linearRampToValueAtTime(freq * 0.985, gongStart + 1.45);

      const gGain = this.ctx.createGain();
      const peak = 0.22 / (i + 1);
      gGain.gain.setValueAtTime(0.001, gongStart);
      gGain.gain.linearRampToValueAtTime(peak, gongStart + 0.035);
      gGain.gain.exponentialRampToValueAtTime(0.001, gongStart + 1.55);

      osc.connect(gGain);
      gGain.connect(this.sfxGain);
      osc.start(gongStart);
      osc.stop(gongStart + 1.6);
    });

    // 병졸 집결 & 붉은 포승줄 결박 스냅음 (타닥-탁!)
    [0.24, 0.33].forEach((offset, idx) => {
      const st = t + offset;
      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 3.2;
      bp.frequency.setValueAtTime(idx === 0 ? 1400 : 1950, st);
      bp.frequency.exponentialRampToValueAtTime(520, st + 0.08);

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.28, st);
      sGain.gain.exponentialRampToValueAtTime(0.001, st + 0.09);

      snap.connect(bp);
      bp.connect(sGain);
      sGain.connect(this.sfxGain);
      snap.start(st);
      snap.stop(st + 0.10);
    });
  }

  // ===== 오프닝 전용 장중한 국악 테마 (깊은 대금 독주 + 여백 가야금 화음 + 밤바람 앰비언스) =====

  startNightWindAmbience() {
    if (!this.ctx || !this.noiseBuffer || !this.titleGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 310;
    filter.Q.value = 1.9;

    // 진안고원 밤바람처럼 천천히 일렁이는 LFO
    const windLfo = this.ctx.createOscillator();
    const windLfoGain = this.ctx.createGain();
    windLfo.frequency.value = 0.12;
    windLfoGain.gain.value = 125;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(filter.frequency);

    const wGain = this.ctx.createGain();
    wGain.gain.value = 0.085;

    src.connect(filter);
    filter.connect(wGain);
    wGain.connect(this.titleGain);

    src.start();
    windLfo.start();
  }

  startTitleBgmScheduler() {
    if (this.titleSeqIntervalId) return;
    this.nextTitleNoteTime = this.ctx.currentTime + 0.1;

    this.titleSeqIntervalId = setInterval(() => {
      if (!this.ctx || !this.bgmOn || this.ctx.state !== "running") {
        if (this.ctx) this.nextTitleNoteTime = this.ctx.currentTime + 0.12;
        return;
      }
      const inCrossfade = performance.now() < this.crossfadeUntilMs;
      if (this.bgmMode !== "title" && !inCrossfade) {
        this.nextTitleNoteTime = this.ctx.currentTime + 0.15;
        return;
      }

      // 백그라운드 복귀 직후 밀린 음표 폭주 방지
      if (this.nextTitleNoteTime < this.ctx.currentTime - 0.05) {
        this.nextTitleNoteTime = this.ctx.currentTime + 0.05;
      }

      const lookahead = 0.24;
      while (this.nextTitleNoteTime < this.ctx.currentTime + lookahead) {
        this.scheduleTitleStep(this.titleSeqStep, this.nextTitleNoteTime);
        // 느리고 장중한 호흡 (스텝당 0.46초)
        this.nextTitleNoteTime += 0.46;
        this.titleSeqStep = (this.titleSeqStep + 1) % 32;
      }
    }, 85);
  }

  scheduleTitleStep(step, time) {
    // 1. 여백 있는 가야금·거문고 5도 화음 탄현
    const chord = TITLE_CHORD_ROOTS[step % TITLE_CHORD_ROOTS.length];
    if (chord) {
      const lowRoot = PENTA_LOW[chord[0]];
      const midHarmony = PENTA_MID[chord[1]];
      this.triggerGayageumPluck(lowRoot, time, 0.26, this.titleGain, 0.85);
      this.triggerGayageumPluck(midHarmony, time + 0.055, 0.18, this.titleGain, 0.78);
    }

    // 2. 깊은 대금 독주 멜로디 (긴 호흡 + 농현 비브라토)
    const soloIdx = TITLE_DAEGEUM_SOLO[step];
    if (soloIdx >= 0) {
      const baseFreq = PENTA_MID[soloIdx];
      this.triggerTitleDaegeum(baseFreq, time, 1.15);
    }

    // 3. 16스텝마다 은은하게 울리는 장중한 좌고(큰북) 저음 맥박
    if (step % 16 === 0) {
      this.triggerJangguLow(time, 0.22, this.titleGain);
    }
  }

  triggerTitleDaegeum(freq, time, dur) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    // 대금 특유의 살짝 아래에서 밀어 올리는 추성 어택
    osc.frequency.setValueAtTime(freq * 0.985, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.14);

    // 은은한 배음(2배음)을 소량 섞어 따뜻한 대나무 관악기 질감 구현
    const overtone = this.ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, time);
    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.032;

    // 깊은 요성(비브라토)
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(4.6, time);
    lfoGain.gain.setValueAtTime(0.001, time);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.016, time + 0.32);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.16);
    gain.gain.setValueAtTime(0.19, time + dur * 0.68);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.titleGain);

    osc.start(time);
    overtone.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.04);
    overtone.stop(time + dur + 0.04);
    lfo.stop(time + dur + 0.04);
  }

  // ===== 국악 다크 판타지 야행 BGM 루프 시퀀서 =====

  startBgmScheduler() {
    if (this.seqIntervalId) return;
    this.nextNoteTime = this.ctx.currentTime + 0.08;

    this.seqIntervalId = setInterval(() => {
      if (!this.ctx || !this.bgmOn || this.ctx.state !== "running") {
        if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.1;
        return;
      }
      const inCrossfade = performance.now() < this.crossfadeUntilMs;
      if (this.bgmMode !== "field" && !inCrossfade) {
        this.nextNoteTime = this.ctx.currentTime + 0.12;
        return;
      }

      // 백그라운드 복귀 직후 밀린 음표 폭주 방지
      if (this.nextNoteTime < this.ctx.currentTime - 0.05) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }

      const lookahead = 0.18;
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        this.scheduleBgmStep(this.seqStep, this.nextNoteTime);
        // 평상시 은은한 템포(0.24s/step) -> 보스전/일일던전 긴장 템포(0.165s/step)
        const stepDur = this.intenseMode ? 0.165 : 0.24;
        this.nextNoteTime += stepDur;
        this.seqStep = (this.seqStep + 1) % 32;
      }
    }, 60);
  }

  scheduleBgmStep(step, time) {
    // 1. 가야금/거문고 탄현 아르페지오
    const arpIdx = ARPEGGIO_PATTERN[step % ARPEGGIO_PATTERN.length];
    const pluckFreq = step % 4 === 0 ? PENTA_LOW[arpIdx] : PENTA_MID[arpIdx];
    this.triggerGayageumPluck(pluckFreq, time, step % 4 === 0 ? 0.24 : 0.16, this.fieldBgmGain, 0.34);

    // 2. 밤안개 대금 선율 (평상시 서정적 롱톤 + 비브라토)
    const melNote = DAEGEUM_MELODY[step];
    if (melNote >= 0 && (!this.intenseMode || step % 4 === 0)) {
      const fluteFreq = PENTA_HIGH[melNote] * 0.5;
      this.triggerDaegeumNote(fluteFreq, time, this.intenseMode ? 0.34 : 0.58);
    }

    // 3. 장구 박자 (평상시 은은한 궁편 저음 -> 보스/던전 시 궁편 + 열편 긴박한 타격)
    if (step % 4 === 0 || (this.intenseMode && step % 4 === 2)) {
      this.triggerJangguLow(time, this.intenseMode ? 0.30 : 0.18, this.fieldBgmGain);
    }
    if (this.intenseMode && (step % 4 === 1 || step % 8 === 7)) {
      this.triggerJangguRim(time, 0.14);
    }
  }

  triggerGayageumPluck(freq, time, level, destNode = this.fieldBgmGain, decaySec = 0.34) {
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq * 1.012, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.025);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 4.2, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.3, time + decaySec * 0.85);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decaySec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destNode || this.bgmGain);
    osc.start(time);
    osc.stop(time + decaySec + 0.03);
  }

  triggerDaegeumNote(freq, time, dur) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    // 은은한 대금 요성(비브라토 LFO)
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(5.2, time);
    lfoGain.gain.setValueAtTime(freq * 0.012, time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.15, time + 0.07);
    gain.gain.setValueAtTime(0.13, time + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.fieldBgmGain || this.bgmGain);
    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.02);
    lfo.stop(time + dur + 0.02);
  }

  triggerJangguLow(time, level, destNode = this.fieldBgmGain) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(98, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.16);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(gain);
    gain.connect(destNode || this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.20);
  }

  triggerJangguRim(time, level) {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1900, time);
    filter.Q.value = 4.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.fieldBgmGain || this.bgmGain);
    noise.start(time);
    noise.stop(time + 0.065);
  }
}
