import { HERO_CONFIG, HERO_SKILLS } from "../config/heroConfig.js";
import { WORLD_CONFIG } from "../config/gameData.js";

const BAGUA_TRIGRAMS = ["☰", "☱", "☲", "☳", "☴", "☵", "☶", "☷"];

export class Hero {
  constructor(spriteBank) {
    this.spriteBank = spriteBank;
    this.x = WORLD_CONFIG.width * 0.5;
    this.y = WORLD_CONFIG.height * 0.5;
    this.hurtboxRadius = HERO_CONFIG.combat.hurtboxRadius;

    // 4방향 & 상태 머신: IDLE | CHASE | ATTACK | SKILL_CAST | FEVER_CHULDU
    this.state = "IDLE";
    this.facing = "down"; // down | up | left | right
    this.aimAngle = Math.PI * 0.5;

    // 스탯 및 체력
    this.stats = null;
    this.hp = HERO_CONFIG.baseStats.maxHp;
    this.maxHp = HERO_CONFIG.baseStats.maxHp;

    // 평타 3연격 & 쿨타임
    this.comboIndex = 0;
    this.lastAttackStep = 1;
    this.comboResetTimer = 0;
    this.attackCooldown = 0;
    this.attackAnimTimer = 0;
    this.maxAttackAnimDur = 0.24;
    this.skillCastTimer = 0;
    this.maxSkillCastDur = 0.42;
    this.activeSkillId = null;

    // 피격 화이트 플래시 (경직 없음!) & 후퇴 직후 정비 무적 타이머 & 보스 기믹 상태이상
    this.hitFlashTimer = 0;
    this.invincibleTimer = 0;
    this.stunTimer = 0;
    this.accDebuffTimer = 0;
    this.accDebuffValue = 0;

    // 물약 쿨타임
    this.potionCooldown = 0;

    // 도술 스킬 쿨타임
    this.skillCooldowns = {
      crescent: 0,
      talisman: 0,
      thunder: 0
    };

    // 마패 게이지 & 어사출두 피버
    this.mapaeGauge = 0;
    this.feverTimer = 0;
    this.baguaAngle = 0;

    // 이동 바운스 & 잔상 타이머
    this.walkTime = 0;
    this.isMoving = false;
    this.afterimageTimer = 0;
    this.afterimages = [];

    // 오방 부적 투사체 배열 & 전설 무기 3타 북두칠성 별빛 입자
    this.projectiles = [];
    this.dipperStars = [];
    this.visualTime = 0;

    // GuardianSystem, EquipmentSystem & AudioSystem 참조 (옵셔널 체이닝 폴백 지원)
    this.guardianSystem = null;
    this.equipmentSystem = null;
    this.audioSystem = null;
  }

  getCurrentMapaeTier() {
    return (
      this.stats?.tierInfo?.tier ??
      this.guardianSystem?.game?.state?.tier ??
      HERO_CONFIG.tier ??
      1
    );
  }

  getEquippedWeaponRarity() {
    return (
      this.equipmentSystem?.game?.state?.equipment?.equipped?.weapon?.rarity ??
      this.guardianSystem?.game?.state?.equipment?.equipped?.weapon?.rarity ??
      "common"
    );
  }

  syncStats(computedStats, healRatioKeep = true) {
    const prevMax = this.maxHp || computedStats.maxHp;
    this.stats = computedStats;
    this.maxHp = computedStats.maxHp;
    if (healRatioKeep) {
      const ratio = prevMax > 0 ? this.hp / prevMax : 1;
      this.hp = Math.min(this.maxHp, Math.max(1, Math.round(this.maxHp * ratio)));
    } else {
      this.hp = this.maxHp;
    }
  }

  get isFever() {
    return this.feverTimer > 0;
  }

  updateFacingFromVector(dx, dy) {
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return;
    this.aimAngle = Math.atan2(dy, dx);
    if (Math.abs(dx) >= Math.abs(dy) * 0.85) {
      this.facing = dx < 0 ? "left" : "right";
    } else {
      this.facing = dy < 0 ? "up" : "down";
    }
  }

  grantInvincibility(seconds = 2.5) {
    this.invincibleTimer = Math.max(this.invincibleTimer, seconds);
    this.hitFlashTimer = 0;
    this.stunTimer = 0;
  }

  applyStun(seconds) {
    if (this.invincibleTimer > 0) return;
    this.stunTimer = Math.max(this.stunTimer, seconds);
  }

  applyAccDebuff(amount = 30, seconds = 5.0) {
    if (this.invincibleTimer > 0) return false;
    const wasActive = this.accDebuffTimer > 0;
    this.accDebuffValue = amount;
    this.accDebuffTimer = Math.max(this.accDebuffTimer, seconds);
    return !wasActive;
  }

  get activeAccDebuff() {
    return this.accDebuffTimer > 0 ? this.accDebuffValue : 0;
  }

  /**
   * 주인공 피격 처리: 공격이나 이동이 절대 끊기지 않으며(No Hit Stun) 0.08초 화이트 플래시만 점멸
   * 도감 방어력(def) 차감 및 후퇴 정비 무적(invincibleTimer > 0) 무시 적용
   */
  takeDamage(amount, ignoreDef = false) {
    if (this.invincibleTimer > 0) return 0;
    const def = ignoreDef ? 0 : (this.stats ? this.stats.def || 0 : 0);
    const dmg = Math.max(1, Math.round(amount - def));
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlashTimer = 0.08;
    return dmg;
  }

  addMapaeGauge(amount) {
    if (this.isFever) return;
    this.mapaeGauge = Math.min(HERO_CONFIG.mapaeSystem.maxGauge, this.mapaeGauge + amount);
  }

  tryTriggerFever(combatSystem, onFeverBanner, monsters = []) {
    if (this.isFever || this.mapaeGauge < HERO_CONFIG.mapaeSystem.maxGauge) return false;
    this.mapaeGauge = 0;
    this.feverTimer = HERO_CONFIG.mapaeSystem.feverDurationSec;
    this.state = "FEVER_CHULDU";

    // 1. 야행청 병졸 우르르 진입 & 붉은 포승줄 포박 (최대 8기, 보스 우선)
    const arrestedTargets = combatSystem
      ? combatSystem.triggerChulduArrestSquad(this, monsters)
      : [];

    // 2. 동행 수호령(힙망 / 효비) 어사출두 포박 연계 합동기 트리거
    if (this.guardianSystem) {
      this.guardianSystem.onFeverTriggered(arrestedTargets);
    }

    if (combatSystem) {
      combatSystem.spawnShockwave(this.x, this.y, 210, "#FFD166", 0.45);
      combatSystem.addCameraShake(9, 0.28);
    }
    if (typeof onFeverBanner === "function") {
      onFeverBanner();
    }
    return true;
  }

  update(dt, context) {
    const {
      manualInput,
      autoHunt,
      skillAutoMap,
      ultAuto,
      monsters,
      combatSystem,
      onUsePotion,
      onFeverBanner
    } = context;

    // 타이머 감소 & 외형 애니메이션 시간 누적
    this.visualTime += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.invincibleTimer > 0) this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    if (this.accDebuffTimer > 0) {
      this.accDebuffTimer = Math.max(0, this.accDebuffTimer - dt);
      if (this.accDebuffTimer === 0) this.accDebuffValue = 0;
    }
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    if (this.skillCastTimer > 0) this.skillCastTimer = Math.max(0, this.skillCastTimer - dt);
    if (this.potionCooldown > 0) this.potionCooldown = Math.max(0, this.potionCooldown - dt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboIndex = 0;
    }

    for (const key of Object.keys(this.skillCooldowns)) {
      if (this.skillCooldowns[key] > 0) {
        this.skillCooldowns[key] = Math.max(0, this.skillCooldowns[key] - dt);
      }
    }

    // 피버 지속시간 & 팔괘진 회전
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      this.baguaAngle += dt * 2.2;
    }

    // 자동 물약 체크
    if (typeof onUsePotion === "function") {
      onUsePotion(false);
    }

    // 마패 궁극기 자동 발동
    if (ultAuto && !this.isFever && this.mapaeGauge >= HERO_CONFIG.mapaeSystem.maxGauge && monsters.length > 0) {
      this.tryTriggerFever(combatSystem, onFeverBanner, monsters);
    }

    // 보스 패턴 기절(관인 낙하 / 돌탑 낙하) 중에는 이동·평타만 잠시 멈추고 물약·수호령·투사체는 계속 동작
    const isStunned = this.stunTimer > 0;

    // 최근접 적 탐색
    const nearest = this.findNearestMonster(monsters);
    const hasManual = !isStunned && Math.hypot(manualInput.x, manualInput.y) > 0.08;

    let moveX = 0;
    let moveY = 0;

    if (!isStunned) {
      if (hasManual) {
        const len = Math.hypot(manualInput.x, manualInput.y) || 1;
        moveX = manualInput.x / len;
        moveY = manualInput.y / len;
        this.updateFacingFromVector(moveX, moveY);
      } else if (autoHunt && nearest) {
        const dx = nearest.x - this.x;
        const dy = nearest.y - this.y;
        const dist = Math.hypot(dx, dy);
        const stopDist = HERO_CONFIG.combat.comboSteps[0].range * 0.76;

        this.updateFacingFromVector(dx, dy);
        if (dist > stopDist) {
          moveX = dx / dist;
          moveY = dy / dist;
        }
      }
    }

    // 위치 이동 및 경계 클램핑
    const spd = this.stats ? this.stats.moveSpeed : HERO_CONFIG.baseStats.moveSpeed;
    if (Math.abs(moveX) > 0.001 || Math.abs(moveY) > 0.001) {
      this.isMoving = true;
      this.walkTime += dt;
      this.x += moveX * spd * dt;
      this.y += moveY * spd * dt;
      const pad = 48;
      this.x = Math.max(pad, Math.min(WORLD_CONFIG.width - pad, this.x));
      this.y = Math.max(pad, Math.min(WORLD_CONFIG.height - pad, this.y));

      // 푸른 잔상 파티클 생성
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = this.isFever ? 0.055 : 0.095;
        this.afterimages.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          isFever: this.isFever,
          life: 0.26,
          maxLife: 0.26
        });
        combatSystem.spawnFootDust(this.x, this.y + 4, this.isFever ? "#38E4AE" : "#56CFE1");
      }

      // 2단계(구리 1마패) 이상 승급 시 이동 중 청염 불티 증가 연출
      if (this.getCurrentMapaeTier() >= 2 && Math.random() < dt * 16) {
        combatSystem.spawnFootDust(
          this.x + (Math.random() * 18 - 9),
          this.y - 6 - Math.random() * 14,
          "#38E4AE"
        );
      }
    } else {
      this.isMoving = false;
    }

    // 자동 스킬 & 평타 판정 (수동 이동 중에도 사거리 내 적이 있으면 쾌적하게 베면서 이동)
    if (!isStunned && nearest) {
      const dist = Math.hypot(nearest.x - this.x, nearest.y - this.y);
      if (!hasManual) {
        this.updateFacingFromVector(nearest.x - this.x, nearest.y - this.y);
      }

      // 자동 도술 스킬 시전 체크
      if (autoHunt || hasManual) {
        if (skillAutoMap.thunder && this.skillCooldowns.thunder <= 0 && dist <= 280) {
          this.castSkill("thunder", monsters, combatSystem);
        } else if (skillAutoMap.crescent && this.skillCooldowns.crescent <= 0 && dist <= 165) {
          this.castSkill("crescent", monsters, combatSystem);
        } else if (skillAutoMap.talisman && this.skillCooldowns.talisman <= 0 && dist <= 320) {
          this.castSkill("talisman", monsters, combatSystem);
        }
      }

      // 기본 3연격 평타 (4단계 이상 마패 승급 시 평타 범위 15% 확대 반영)
      const stepCfg = HERO_CONFIG.combat.comboSteps[this.comboIndex];
      const rangeMult = this.stats ? (this.stats.comboRangeMult || 1.0) : 1.0;
      const effectiveRange = stepCfg.range * rangeMult;
      if ((autoHunt || hasManual) && this.attackCooldown <= 0 && dist <= effectiveRange + nearest.radius) {
        this.performComboAttack(stepCfg, monsters, combatSystem);
      }
    }

    // 상태 머신 결정
    if (this.isFever) {
      this.state = "FEVER_CHULDU";
    } else if (this.skillCastTimer > 0) {
      this.state = "SKILL_CAST";
    } else if (this.attackAnimTimer > 0) {
      this.state = "ATTACK";
    } else if (this.isMoving) {
      this.state = "CHASE";
    } else {
      this.state = "IDLE";
    }

    // 잔상 업데이트
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) {
        this.afterimages.splice(i, 1);
      }
    }

    // 전설 무기 3타 북두칠성 7성 입자 업데이트
    for (let i = this.dipperStars.length - 1; i >= 0; i--) {
      const ds = this.dipperStars[i];
      ds.life -= dt;
      ds.x += ds.vx * dt;
      ds.y += ds.vy * dt;
      if (ds.life <= 0) {
        this.dipperStars.splice(i, 1);
      }
    }

    // 부적 투사체 업데이트
    this.updateProjectiles(dt, monsters, combatSystem);
  }

  findNearestMonster(monsters) {
    let best = null;
    let bestDist = Infinity;
    for (const m of monsters) {
      if (m.dead) continue;
      const d = Math.hypot(m.x - this.x, m.y - this.y);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  performComboAttack(stepCfg, monsters, combatSystem) {
    const aspd = this.stats ? this.stats.atkSpeed : HERO_CONFIG.baseStats.atkSpeed;
    this.attackCooldown = 1 / Math.max(0.4, aspd);
    this.lastAttackStep = stepCfg.step || 1;
    this.maxAttackAnimDur = Math.max(0.14, Math.min(0.28, this.attackCooldown * 0.78));
    this.attackAnimTimer = this.maxAttackAnimDur;
    this.comboResetTimer = 1.8;

    // 콤보 1·2·3타 단계별 전진 도약 스텝 (1타 6px, 2타 8px, 3타 14px — 월드 경계 클램핑 준수)
    const lungePx = stepCfg.step === 3 ? 14 : stepCfg.step === 2 ? 8 : 6;
    const pad = 48;
    const prevX = this.x;
    const prevY = this.y;
    this.x = Math.max(pad, Math.min(WORLD_CONFIG.width - pad, this.x + Math.cos(this.aimAngle) * lungePx));
    this.y = Math.max(pad, Math.min(WORLD_CONFIG.height - pad, this.y + Math.sin(this.aimAngle) * lungePx));

    // 3타 마무리 일격 도약 잔상 (절전 모드 suppressVfx 시 생성 생략)
    if (stepCfg.step === 3 && !combatSystem.suppressVfx) {
      this.afterimages.push({
        x: prevX,
        y: prevY,
        facing: this.facing,
        isFever: true,
        life: 0.24,
        maxLife: 0.24
      });
    }

    const rangeMult = this.stats ? (this.stats.comboRangeMult || 1.0) : 1.0;
    const effectiveRange = Math.round(stepCfg.range * rangeMult);
    const halfArcRad = ((stepCfg.arcDeg * 0.5) * Math.PI) / 180;
    const candidates = [];

    for (const m of monsters) {
      if (m.dead) continue;
      const dx = m.x - this.x;
      const dy = m.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= effectiveRange + m.radius) {
        const ang = Math.atan2(dy, dx);
        const diff = Math.abs(normalizeAngle(ang - this.aimAngle));
        if (diff <= halfArcRad || dist < m.radius + 26) {
          candidates.push({ monster: m, dist });
        }
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);
    const targets = candidates.slice(0, stepCfg.maxTargets);

    if (this.audioSystem) {
      this.audioSystem.playSlash(stepCfg.step);
    }

    // 장착 무기 등급(EquipmentSystem 무기 슬롯 등급) 및 마패 품계 연동 평타 검기 진화
    const weaponRarity = this.getEquippedWeaponRarity();
    const baseSlash = this.stats ? this.stats.slashColor : "#38E4AE";
    const thirdSlash = this.stats ? this.stats.slash3rdColor : "#FFD166";

    let slashColor = (stepCfg.step === 3 || this.isFever) ? thirdSlash : baseSlash;
    let outerArcColor = null;
    let visualArcRadius = effectiveRange;

    if (weaponRarity === "epic") {
      // 영웅(자색): 청염 중심선 바깥으로 자색 요기(#C77DFF)가 겹쳐지는 2중 아크 베기
      slashColor = "#38E4AE";
      outerArcColor = "#C77DFF";
      visualArcRadius = Math.round(effectiveRange * 1.06);
    } else if (weaponRarity === "legendary") {
      // 전설(황금): 청염(#38E4AE)과 천명 황금(#FFD166)이 교차하는 대형 2중 반월 검기
      slashColor = "#38E4AE";
      outerArcColor = "#FFD166";
      visualArcRadius = Math.round(effectiveRange * 1.14);
    }

    combatSystem.spawnSlashArc({
      x: this.x,
      y: this.y - 18,
      angle: this.aimAngle,
      radius: visualArcRadius,
      arcDeg: weaponRarity === "legendary" ? stepCfg.arcDeg + 14 : stepCfg.arcDeg,
      color: slashColor,
      outerColor: outerArcColor,
      weaponRarity,
      step: stepCfg.step,
      swordSprite: this.spriteBank?.sprites?.sword || null
    });

    // 전설 무기 전용: 평타 3타째마다 검기 궤적을 따라 북두칠성 7개 황금 별빛 입자가 반짝이며 소멸
    if (weaponRarity === "legendary" && stepCfg.step === 3) {
      this.spawnBigDipperSlashStars(visualArcRadius, stepCfg.arcDeg + 14);
    }

    for (const t of targets) {
      const hitColor =
        weaponRarity === "legendary"
          ? "#FFD166"
          : weaponRarity === "epic"
            ? "#C77DFF"
            : slashColor;
      combatSystem.resolveHeroAttack(this, t.monster, {
        dmgMult: stepCfg.dmgMult,
        knockback: stepCfg.knockback,
        isSkill: false,
        step: stepCfg.step,
        hitColor
      });
      // 영웅 무기 타격 시 보랏빛 요기 스파크 추가
      if (weaponRarity === "epic") {
        combatSystem.spawnHitSparks(t.monster.x, t.monster.y - 16, "#C77DFF", 5);
      }
    }

    // 3타 마무리 일격 지면 파동 피드백 (절전 모드 시 suppressVfx로 자동 생략)
    if (stepCfg.step === 3) {
      combatSystem.spawnShockwave(this.x, this.y, 68, outerArcColor || slashColor, 0.22);
    }

    // 3타째 오방 부적 투사체 2개 사출
    if (stepCfg.spawnTalismans && monsters.length > 0) {
      this.spawnHomingTalismans(stepCfg.spawnTalismans, 0.95, monsters);
    }

    // 5단계 신화 옥마패: 평타 3타마다 추가 관통 검기 발사
    if (stepCfg.step === 3 && this.stats && this.stats.piercingWave3rd && this.guardianSystem) {
      this.guardianSystem.spawnMythicPiercingWave(this.x, this.y, this.aimAngle);
    }

    this.comboIndex = (this.comboIndex + 1) % HERO_CONFIG.combat.comboSteps.length;
  }

  castSkill(skillId, monsters, combatSystem) {
    const def = HERO_SKILLS.find((s) => s.id === skillId);
    if (!def || this.skillCooldowns[skillId] > 0) return false;

    const nearest = this.findNearestMonster(monsters);
    if (nearest) {
      this.updateFacingFromVector(nearest.x - this.x, nearest.y - this.y);
    }

    const cdReduce = Math.min(0.35, Number(this.stats?.skillCdMult) || 0);
    this.skillCooldowns[skillId] = Math.max(0.8, Number((def.cooldown * (1 - cdReduce)).toFixed(2)));
    this.activeSkillId = skillId;
    this.maxSkillCastDur = 0.42;
    this.skillCastTimer = 0.42;

    const skillLv = Math.max(1, Number(this.stats?.skillLevels?.[skillId]) || 1);
    const skillDmgScale = 1 + (skillLv - 1) * 0.14;
    const effectiveDmgMult = Number((def.dmgMult * skillDmgScale).toFixed(3));

    if (this.audioSystem) {
      if (skillId === "thunder") this.audioSystem.playThunder();
      else if (skillId === "crescent") this.audioSystem.playCrescent();
      else this.audioSystem.playTalisman();
    }

    if (skillId === "crescent") {
      // 1. 청염 반월참: 전방으로 검을 크게 휘두르며 넓은 초승달 청염 검기 폭발 + 발밑 바람 링
      const pad = 48;
      this.x = Math.max(pad, Math.min(WORLD_CONFIG.width - pad, this.x + Math.cos(this.aimAngle) * 14));
      this.y = Math.max(pad, Math.min(WORLD_CONFIG.height - pad, this.y + Math.sin(this.aimAngle) * 14));
      const halfArc = ((def.arcDeg * 0.5) * Math.PI) / 180;
      combatSystem.spawnSlashArc({
        x: this.x,
        y: this.y - 18,
        angle: this.aimAngle,
        radius: def.range,
        arcDeg: def.arcDeg,
        color: "#38E4AE",
        outerColor: "#A8FFDB",
        step: 3,
        isCrescentSkill: true,
        swordSprite: this.spriteBank.sprites.sword
      });
      combatSystem.spawnShockwave(this.x, this.y, 135, "#38E4AE", 0.30);
      combatSystem.spawnShockwave(this.x, this.y, 76, "#E2FCEF", 0.22);
      combatSystem.addCameraShake(6.5, 0.20);

      for (const m of monsters) {
        if (m.dead) continue;
        const dx = m.x - this.x;
        const dy = m.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= def.range + m.radius) {
          const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - this.aimAngle));
          if (diff <= halfArc || dist < 38) {
            combatSystem.resolveHeroAttack(this, m, {
              dmgMult: effectiveDmgMult,
              knockback: def.knockback,
              isSkill: true,
              hitColor: "#38E4AE"
            });
          }
        }
      }
    } else if (skillId === "talisman") {
      // 2. 오방 부적진: 팔괘·부적 기운 파동이 감돌며 주변 적 최대 6기에게 추적 부적 연속 사출
      this.spawnHomingTalismans(def.maxTargets, effectiveDmgMult, monsters);
      combatSystem.spawnShockwave(this.x, this.y, 132, "#38E4AE", 0.36);
      combatSystem.spawnShockwave(this.x, this.y, 82, "#FFD166", 0.28);
      combatSystem.spawnHitSparks(this.x, this.y - 22, "#38E4AE", 10);
    } else if (skillId === "thunder") {
      // 3. 천벌 사인뢰: 검을 하늘로 치켜드는 낙뢰 소환 포즈 + 강화된 지면 낙뢰 진동
      const inRange = monsters
        .filter((m) => !m.dead && Math.hypot(m.x - this.x, m.y - this.y) <= def.range)
        .sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))
        .slice(0, def.maxTargets);

      combatSystem.spawnShockwave(this.x, this.y, def.range * 0.82, "#FFD166", 0.40);
      combatSystem.spawnShockwave(this.x, this.y, 92, "#FFFFFF", 0.24);
      combatSystem.addCameraShake(10, 0.26);

      if (inRange.length === 0) {
        // 주변 적이 없을 때도 시각 연출 제공
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 2 * i) / 4;
          combatSystem.spawnLightningBolt(this.x + Math.cos(a) * 110, this.y + Math.sin(a) * 80);
        }
      } else {
        for (const m of inRange) {
          combatSystem.spawnLightningBolt(m.x, m.y);
          const landed = combatSystem.resolveHeroAttack(this, m, {
            dmgMult: effectiveDmgMult,
            knockback: 6,
            isSkill: true,
            hitColor: "#FFD166"
          });
          if (landed && !m.dead) {
            m.applyStun(def.stunSec);
          }
        }
      }
    }

    return true;
  }

  spawnHomingTalismans(count, dmgMult, monsters) {
    const alive = monsters.filter((m) => !m.dead);
    for (let i = 0; i < count; i++) {
      const spreadAngle = this.aimAngle + (i - (count - 1) * 0.5) * 0.42;
      const target = alive.length > 0 ? alive[i % alive.length] : null;
      this.projectiles.push({
        x: this.x + Math.cos(spreadAngle) * 18,
        y: this.y - 20 + Math.sin(spreadAngle) * 14,
        vx: Math.cos(spreadAngle) * 240,
        vy: Math.sin(spreadAngle) * 240,
        speed: 420,
        rot: spreadAngle,
        dmgMult,
        target,
        life: 1.6
      });
    }
  }

  updateProjectiles(dt, monsters, combatSystem) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (!p.target || p.target.dead) {
        p.target = this.findNearestMonster(monsters);
      }

      if (p.target && !p.target.dead) {
        const dx = p.target.x - p.x;
        const dy = (p.target.y - 14) - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const desiredVx = (dx / dist) * p.speed;
        const desiredVy = (dy / dist) * p.speed;
        p.vx += (desiredVx - p.vx) * Math.min(1, dt * 11);
        p.vy += (desiredVy - p.vy) * Math.min(1, dt * 11);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += dt * 12;

      // 충돌 판정
      let hit = false;
      for (const m of monsters) {
        if (m.dead) continue;
        if (Math.hypot(m.x - p.x, (m.y - 12) - p.y) <= m.radius + 16) {
          combatSystem.resolveHeroAttack(this, m, {
            dmgMult: p.dmgMult,
            knockback: 6,
            isSkill: true,
            hitColor: "#38E4AE"
          });
          combatSystem.spawnHitSparks(p.x, p.y, "#38E4AE", 7);
          hit = true;
          break;
        }
      }
      if (hit) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  /**
   * 수호령 '검은 망아지 영물 (힙망)' 화면 내 적 관통 돌격 AI
   */
  updateGuardian(dt, monsters, combatSystem) {
    const g = this.guardian;
    g.dashTimer -= dt;

    if (g.dashTimer <= 0) {
      g.hitSet.clear();
      const alive = monsters.filter((m) => !m.dead && Math.hypot(m.x - this.x, m.y - this.y) < 430);
      let tx = this.x + Math.cos(this.baguaAngle * 2) * 150;
      let ty = this.y + Math.sin(this.baguaAngle * 2) * 120;

      if (alive.length > 0) {
        const pick = alive[Math.floor(Math.random() * alive.length)];
        const ang = Math.atan2(pick.y - g.y, pick.x - g.x);
        // 적을 꿰뚫고 지나가도록 목표 지점을 적 너머 +95px로 설정
        tx = pick.x + Math.cos(ang) * 95;
        ty = pick.y + Math.sin(ang) * 95;
      }

      const dx = tx - g.x;
      const dy = ty - g.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dashSpeed = 620;
      g.vx = (dx / dist) * dashSpeed;
      g.vy = (dy / dist) * dashSpeed;
      g.facingLeft = g.vx < 0;
      g.dashTimer = Math.max(0.32, Math.min(0.62, dist / dashSpeed));
    }

    g.x += g.vx * dt;
    g.y += g.vy * dt;

    g.trail.push({ x: g.x, y: g.y, life: 0.22 });
    if (g.trail.length > 10) g.trail.shift();
    for (let i = g.trail.length - 1; i >= 0; i--) {
      g.trail[i].life -= dt;
      if (g.trail[i].life <= 0) g.trail.splice(i, 1);
    }

    // 돌격 경로 상의 적 관통 타격
    for (const m of monsters) {
      if (m.dead || g.hitSet.has(m.uid)) continue;
      if (Math.hypot(m.x - g.x, m.y - g.y) <= m.radius + 26) {
        g.hitSet.add(m.uid);
        combatSystem.resolveHeroAttack(this, m, {
          dmgMult: 1.35,
          knockback: 10,
          isSkill: true,
          hitColor: "#38E4AE"
        });
        combatSystem.spawnHitSparks(m.x, m.y - 12, "#38E4AE", 8);
      }
    }
  }

  selectSpriteKey() {
    if (this.isFever || this.skillCastTimer > 0 || this.attackAnimTimer > 0) {
      return "action";
    }
    if (this.facing === "up") return "back";
    if (this.facing === "left" || this.facing === "right") return "side";
    return "front";
  }

  /**
   * 전설 무기 평타 3타 전용: 검기 궤적을 따라 북두칠성(7성 국자 배열) 황금 별빛 입자 생성
   */
  spawnBigDipperSlashStars(radius, arcDeg) {
    const arcRad = (arcDeg * Math.PI) / 180;
    const startA = this.aimAngle - arcRad * 0.45;
    // 북두칠성 특유의 국자 굴곡 반경 편차
    const dipperRadialOffsets = [-8, -2, 6, 2, 7, 13, 4];
    for (let i = 0; i < 7; i++) {
      const frac = i / 6;
      const ang = startA + arcRad * 0.9 * frac;
      const r = radius * 0.92 + dipperRadialOffsets[i];
      this.dipperStars.push({
        x: this.x + Math.cos(ang) * r,
        y: this.y - 18 + Math.sin(ang) * r,
        vx: Math.cos(ang) * 14,
        vy: Math.sin(ang) * 10 - 12,
        size: i === 0 || i === 6 ? 6.5 : 5.2,
        phase: i * 0.85,
        life: 0.56 + i * 0.03,
        maxLife: 0.56 + i * 0.03
      });
    }
  }

  render(ctx) {
    this.renderBody(ctx);
    this.renderStatusOverlay(ctx);
  }

  renderBody(ctx) {
    const mapaeTier = this.getCurrentMapaeTier();

    // 1. 마패 품계 진화 발밑 오라 (2~5단계) + 3단계 은빛 팔괘 마법진 회전 + 어사출두 황금 팔괘진
    if (this.guardianSystem && this.stats && this.stats.tierInfo) {
      this.guardianSystem.renderHeroMapaeAura(ctx, this.x, this.y, mapaeTier);
    }
    if (mapaeTier === 3 && !this.isFever) {
      this.renderSilverBaguaRing(ctx);
    }
    if (this.isFever) {
      this.renderBaguaArray(ctx);
    }

    // 2. 발밑 2.5D 반투명 검은 타원 그림자
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.46)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2.5. 5단계 신화 옥마패: 등 뒤 은은한 북두칠성 별자리 잔상 & 후방 궤도 호위 부적
    if (mapaeTier >= 5) {
      this.renderMythicDipperBackAura(ctx);
    }
    if (mapaeTier >= 4) {
      this.renderOrbitingEscortTalismans(ctx, mapaeTier, false);
    }

    // 3. 이동 푸른 잔상 렌더링
    for (const ai of this.afterimages) {
      const alpha = (ai.life / ai.maxLife) * 0.34;
      const key = ai.isFever ? "action" : ai.facing === "up" ? "back" : (ai.facing === "left" || ai.facing === "right") ? "side" : "front";
      const sp = this.spriteBank?.sprites?.[key];
      if (!sp) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ai.x, ai.y);
      if (ai.facing === "right") ctx.scale(-1, 1);
      const drawH = key === "action" ? 96 : 92;
      const drawW = (sp.width / sp.height) * drawH;
      ctx.filter = "hue-rotate(150deg) brightness(1.5)";
      ctx.drawImage(sp, -drawW * 0.5, -drawH + 8, drawW, drawH);
      ctx.restore();
    }

    // 4. 본체 스프라이트 (이동 바운스 5px + 콤보 1·2·3타 단계별 체형 모션 + 도술 스킬 3종 시전 포즈)
    const spriteKey = this.selectSpriteKey();
    const useWhite = this.hitFlashTimer > 0;
    const img = useWhite
      ? this.spriteBank?.whiteFlashes?.[spriteKey]
      : this.spriteBank?.sprites?.[spriteKey];

    const bounceY = this.isMoving ? Math.abs(Math.sin(this.walkTime * 12)) * 5 : 0;

    // 도술 스킬 시전 중 중심 파동·팔괘 기운·천벌 빛기둥 보조 연출
    if (this.skillCastTimer > 0 && this.activeSkillId) {
      const sp = Math.max(0, Math.min(1, 1 - this.skillCastTimer / Math.max(0.05, this.maxSkillCastDur)));
      const fade = 1 - sp;
      if (this.activeSkillId === "talisman") {
        // 오방 부적진: 팔괘·부적 기운이 주인공 주위를 한 번 감돌며 확산
        ctx.save();
        ctx.translate(this.x, this.y - 16);
        ctx.scale(1, 0.56);
        ctx.rotate(sp * Math.PI * 1.6);
        ctx.globalAlpha = fade * 0.85;
        ctx.strokeStyle = "#38E4AE";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#38E4AE";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 34 + sp * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#FFD166";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 24 + sp * 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (this.activeSkillId === "thunder") {
        // 천벌 사인뢰: 하늘로 치켜든 검 주변 황금 낙뢰 빛기둥
        ctx.save();
        const beamH = 160;
        const grad = ctx.createLinearGradient(this.x, this.y - 10, this.x, this.y - 10 - beamH);
        grad.addColorStop(0, `rgba(255, 209, 102, ${(fade * 0.55).toFixed(2)})`);
        grad.addColorStop(0.55, `rgba(255, 243, 196, ${(fade * 0.26).toFixed(2)})`);
        grad.addColorStop(1, "rgba(255, 209, 102, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(this.x - 16, this.y - 10 - beamH, 32, beamH);
        ctx.restore();
      }
    }

    if (img) {
      const tiltRad = this.isMoving
        ? Math.sin(this.walkTime * 12) * ((4 * Math.PI) / 180)
        : 0;

      let motionRot = 0;
      let motionOffsetX = 0;
      let motionOffsetY = 0;
      let motionScaleX = 1;
      let motionScaleY = 1;

      if (this.skillCastTimer > 0 && this.activeSkillId) {
        const sp = Math.max(0, Math.min(1, 1 - this.skillCastTimer / Math.max(0.05, this.maxSkillCastDur)));
        const arcPulse = Math.sin(sp * Math.PI);
        if (this.activeSkillId === "crescent") {
          // 청염 반월참: 전방 크게 휘두르기
          motionRot = -0.24 + sp * 0.44;
          motionOffsetX = -arcPulse * 7;
          motionOffsetY = -arcPulse * 5;
          motionScaleX = 1 + arcPulse * 0.08;
          motionScaleY = 1 + arcPulse * 0.05;
        } else if (this.activeSkillId === "talisman") {
          // 오방 부적진: 가볍게 떠오르며 부적 전개
          motionRot = Math.sin(sp * Math.PI * 2) * 0.08;
          motionOffsetY = -arcPulse * 8;
          motionScaleX = 1 + arcPulse * 0.04;
          motionScaleY = 1 + arcPulse * 0.06;
        } else if (this.activeSkillId === "thunder") {
          // 천벌 사인뢰: 검을 하늘로 치켜드는 소환 포즈
          motionRot = 0.22 * arcPulse;
          motionOffsetY = -arcPulse * 11;
          motionScaleX = 1 - arcPulse * 0.03;
          motionScaleY = 1 + arcPulse * 0.10;
        }
      } else if (this.attackAnimTimer > 0) {
        const swingProgress = Math.max(0, Math.min(1, 1 - this.attackAnimTimer / Math.max(0.05, this.maxAttackAnimDur)));
        const arcPulse = Math.sin(swingProgress * Math.PI);
        if (this.lastAttackStep === 1) {
          // 1타: 정면/측면 빠른 가로 후리기 (기울기 반전 + 가벼운 상체 전경)
          motionRot = -0.22 + swingProgress * 0.36;
          motionOffsetX = -arcPulse * 5;
          motionOffsetY = -arcPulse * 2;
          motionScaleX = 1 + arcPulse * 0.04;
          motionScaleY = 1 - arcPulse * 0.02;
        } else if (this.lastAttackStep === 2) {
          // 2타: 반대 방향 역베기 스냅 (반대 각도 회전 + 탄력 바운스)
          motionRot = 0.26 - swingProgress * 0.44;
          motionOffsetX = -arcPulse * 6;
          motionOffsetY = -arcPulse * 6;
          motionScaleX = 1 + arcPulse * 0.05;
          motionScaleY = 1 - arcPulse * 0.03;
        } else {
          // 3타(마무리 일격): 1.08배 순간 확대 팝 + 묵직한 하향 내리치기
          motionRot = swingProgress < 0.32
            ? 0.22 * (swingProgress / 0.32)
            : 0.22 - ((swingProgress - 0.32) / 0.68) * 0.54;
          motionOffsetX = -arcPulse * 9;
          motionOffsetY = -arcPulse * 9;
          const pop = 1 + arcPulse * 0.08;
          motionScaleX = pop;
          motionScaleY = pop;
        }
      }

      // action 시트는 가로폭이 넓고 역동적이므로 자연스러운 크기로 보정
      const targetH = spriteKey === "action" ? 102 : 94;
      const targetW = (img.width / img.height) * targetH;

      // side 및 action 원본 시트는 모두 왼쪽을 바라보므로 오른쪽일 때 scaleX = -1 반전
      const flipRight =
        (spriteKey === "side" && this.facing === "right") ||
        (spriteKey === "action" && Math.cos(this.aimAngle) > 0.15);

      ctx.save();
      if (this.invincibleTimer > 0) {
        ctx.globalAlpha = Math.floor(this.invincibleTimer * 12) % 2 === 0 ? 0.38 : 0.85;
      }
      ctx.translate(this.x, this.y - bounceY + motionOffsetY);
      if (flipRight) ctx.scale(-1, 1);
      ctx.translate(motionOffsetX, 0);
      ctx.rotate(tiltRad + motionRot);
      ctx.scale(motionScaleX, motionScaleY);

      if ((this.isFever || (this.skillCastTimer > 0 && this.activeSkillId === "thunder")) && !useWhite) {
        ctx.shadowColor = "#FFD166";
        ctx.shadowBlur = 16;
      } else if (this.skillCastTimer > 0 && !useWhite) {
        ctx.shadowColor = "#38E4AE";
        ctx.shadowBlur = 14;
      }

      ctx.drawImage(img, -targetW * 0.5, -targetH + 8, targetW, targetH);
      ctx.restore();
    }

    // 4.5. 어깨 뒤 상하 부유 마패(FloatingMapae, 1~5단계 진화) & 전방 궤도 호위 부적(4단계 2매 / 5단계 4매)
    this.renderFloatingShoulderMapae(ctx, mapaeTier, bounceY);
    if (mapaeTier >= 4) {
      this.renderOrbitingEscortTalismans(ctx, mapaeTier, true);
    }

    // 5. 오방 부적 투사체 렌더링
    const talismanSprite = this.spriteBank?.sprites?.talisman;
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 10;
      if (talismanSprite) {
        ctx.drawImage(talismanSprite, -17, -17, 34, 34);
      } else {
        ctx.fillStyle = "#38E4AE";
        ctx.fillRect(-8, -12, 16, 24);
      }
      ctx.restore();
    }

    // 6. 전설 무기 3타 북두칠성 7개 황금 별빛 입자 렌더링
    if (this.dipperStars.length > 0) {
      this.renderDipperSlashStars(ctx);
    }
  }

  /**
   * 야행 광원(LightingSystem) 위쪽에 그려져 가독성을 보장하는 주인공 머리 위 상태이상 텍스트
   */
  renderStatusOverlay(ctx) {
    if (this.stunTimer > 0) {
      ctx.save();
      ctx.font = "900 12px sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      ctx.strokeText("✦ 기절 ✦", this.x, this.y - 96);
      ctx.fillStyle = "#FFD166";
      ctx.fillText("✦ 기절 ✦", this.x, this.y - 96);
      ctx.restore();
    } else if (this.accDebuffTimer > 0) {
      ctx.save();
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      ctx.strokeText(`독안개 (명중 -${this.accDebuffValue})`, this.x, this.y - 95);
      ctx.fillStyle = "#FF758F";
      ctx.fillText(`독안개 (명중 -${this.accDebuffValue})`, this.x, this.y - 95);
      ctx.restore();
    }
  }

  /**
   * 어깨 뒤 공중에 상하 부유(Math.sin(t * 4) * 4px)하는 1~5단계 진화 마패 렌더링
   */
  renderFloatingShoulderMapae(ctx, tier, bounceY = 0) {
    const mapaeImg = this.spriteBank?.sprites?.mapae;
    if (!mapaeImg) return;

    const t = this.visualTime;
    const isFacingRight = this.facing === "right" || (this.facing !== "left" && Math.cos(this.aimAngle) > 0.25);
    const offsetX = isFacingRight ? -30 : 30;
    const floatY = Math.sin(t * 4) * 4;
    const mx = this.x + offsetX;
    const my = this.y - 58 - bounceY * 0.45 + floatY;

    const tierScaleMap = { 1: 0.75, 2: 0.84, 3: 0.92, 4: 1.0, 5: 1.08 };
    const sc = tierScaleMap[tier] || 0.75;
    const baseSize = 30 * sc;

    ctx.save();
    ctx.translate(mx, my);

    if (tier === 1) {
      // 1단계 목마패: 은은한 황토·나무빛 테두리, 소형(0.75x)
      ctx.strokeStyle = "rgba(198, 156, 109, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.56, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tier === 2) {
      // 2단계 구리 1마패: 적동색(#D97736) 발광 링
      ctx.shadowColor = "#D97736";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "rgba(217, 119, 54, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tier === 3) {
      // 3단계 은 3마패: 백은색(#E2E8F0) 발광 링
      ctx.shadowColor = "#E2E8F0";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = "rgba(226, 232, 240, 0.92)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tier === 4) {
      // 4단계 순금 5마패: 찬란한 황금색(#FFD166) 후광
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, baseSize * 0.95);
      halo.addColorStop(0, "rgba(255, 209, 102, 0.55)");
      halo.addColorStop(1, "rgba(255, 209, 102, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.95, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = "#FFD166";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.68, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tier >= 5) {
      // 5단계 신화 옥마패: 청염 비취색(#38E4AE)과 황금색(#FFD166) 이중 회전 결계
      ctx.save();
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = "#38E4AE";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-t * 1.6);
      ctx.strokeStyle = "#FFD166";
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.shadowColor = "#38E4AE";
      ctx.shadowBlur = 16;
    }

    ctx.drawImage(mapaeImg, -baseSize * 0.5, -baseSize * 0.5, baseSize, baseSize);
    ctx.restore();
  }

  /**
   * 3단계 은 3마패: 발밑 백은색(#E2E8F0) 회전 팔괘 마법진 보강 연출
   */
  renderSilverBaguaRing(ctx) {
    const t = this.visualTime;
    ctx.save();
    ctx.translate(this.x, this.y + 3);
    ctx.scale(1, 0.5);
    ctx.rotate(-t * 1.1);
    ctx.strokeStyle = "rgba(226, 232, 240, 0.52)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(226, 232, 240, 0.68)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.fillText(BAGUA_TRIGRAMS[i], Math.cos(a) * 45, Math.sin(a) * 45);
    }
    ctx.restore();
  }

  /**
   * 4단계(2매) / 5단계(4매) 주인공 주변 공전 소형 호위 오방 부적 (전후 깊이 분리 렌더링)
   */
  renderOrbitingEscortTalismans(ctx, tier, frontHalf = true) {
    const count = tier >= 5 ? 4 : 2;
    const talismanSprite = this.spriteBank?.sprites?.talisman;
    const t = this.visualTime;
    const rx = 44;
    const ry = 18;

    for (let i = 0; i < count; i++) {
      const ang = t * 1.85 + (Math.PI * 2 * i) / count;
      const sinA = Math.sin(ang);
      const isFront = sinA >= 0;
      if (isFront !== frontHalf) continue;

      const ox = this.x + Math.cos(ang) * rx;
      const oy = this.y - 34 + sinA * ry + Math.sin(t * 4 + i) * 2.5;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(Math.sin(t * 2.5 + i) * 0.25);
      ctx.globalAlpha = isFront ? 0.92 : 0.66;
      ctx.shadowColor = tier >= 5 && i % 2 === 1 ? "#FFD166" : "#38E4AE";
      ctx.shadowBlur = 9;
      if (talismanSprite) {
        ctx.drawImage(talismanSprite, -11, -11, 22, 22);
      } else {
        ctx.fillStyle = "#38E4AE";
        ctx.fillRect(-5, -8, 10, 16);
      }
      ctx.restore();
    }
  }

  /**
   * 5단계 신화 옥마패: 등 뒤 은은하게 빛나는 북두칠성(7성) 별자리 잔상
   */
  renderMythicDipperBackAura(ctx) {
    const t = this.visualTime;
    const pts = [
      { x: -34, y: -74 },
      { x: -21, y: -81 },
      { x: -12, y: -68 },
      { x: -1,  y: -73 },
      { x: 11,  y: -78 },
      { x: 24,  y: -75 },
      { x: 36,  y: -84 }
    ];
    const pulse = 0.45 + 0.25 * Math.sin(t * 2.6);

    ctx.save();
    ctx.translate(this.x, this.y + Math.sin(t * 3) * 2.5);
    ctx.strokeStyle = `rgba(56, 228, 174, ${(pulse * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    // 국자 사발 연결선 (4번째 별 -> 1번째 별)
    ctx.moveTo(pts[3].x, pts[3].y);
    ctx.lineTo(pts[0].x, pts[0].y);
    ctx.stroke();

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const tw = 0.55 + 0.45 * Math.sin(t * 4.2 + i * 0.9);
      this.drawFourPointStar(ctx, p.x, p.y, 3.6 * tw + 1.2, i % 2 === 0 ? "#FFD166" : "#38E4AE", pulse + 0.25);
    }
    ctx.restore();
  }

  renderDipperSlashStars(ctx) {
    // 7개 별이 모두 살아 있을 때는 은은한 별자리 선도 연결
    if (this.dipperStars.length >= 2) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 209, 102, 0.38)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < Math.min(7, this.dipperStars.length); i++) {
        const s = this.dipperStars[i];
        if (i === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.dipperStars) {
      const ratio = Math.max(0, s.life / s.maxLife);
      const twinkle = 0.65 + 0.35 * Math.sin(this.visualTime * 22 + s.phase);
      this.drawFourPointStar(ctx, s.x, s.y, s.size * ratio * twinkle, "#FFD166", Math.min(1, ratio * 1.3));
    }
  }

  drawFourPointStar(ctx, x, y, radius, color, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    const inner = radius * 0.28;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? radius : inner;
      const a = (Math.PI * i) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderBaguaArray(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y + 2);
    ctx.scale(1, 0.52); // 2.5D 원근 타원 투영
    ctx.rotate(this.baguaAngle);

    ctx.strokeStyle = "rgba(255, 209, 102, 0.82)";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#FFD166";
    ctx.shadowBlur = 14;

    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(56, 228, 174, 0.75)";
    ctx.stroke();

    ctx.fillStyle = "#FFD166";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      const rx = Math.cos(a) * 64;
      const ry = Math.sin(a) * 64;
      ctx.fillText(BAGUA_TRIGRAMS[i], rx, ry);
    }
    ctx.restore();
  }

  /**
   * 동행 수호령 '검은 망아지 영물 (힙망)' 렌더링 (Y-Sorting 참여 가능)
   */
  renderGuardian(ctx) {
    if (!this.guardian.active) return;
    const g = this.guardian;

    // 푸른 도깨비불 잔상 꼬리
    for (const tr of g.trail) {
      const a = Math.max(0, tr.life / 0.22) * 0.45;
      ctx.save();
      ctx.fillStyle = `rgba(56, 228, 174, ${a})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y - 14, 14 * (tr.life / 0.22 + 0.3), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(g.x, g.y);

    // 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (g.facingLeft) ctx.scale(-1, 1);

    const gallop = Math.sin(performance.now() * 0.025) * 4;
    ctx.translate(0, -14 + gallop);

    // 푸른 영물 화염 오라
    ctx.shadowColor = "#38E4AE";
    ctx.shadowBlur = 18;

    // 청염 갈기 & 꼬리
    ctx.fillStyle = "#38E4AE";
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.quadraticCurveTo(-34, -12, -30, 6);
    ctx.quadraticCurveTo(-22, 10, -14, 4);
    ctx.fill();

    // 검은 망아지 몸통 & 목/머리
    ctx.fillStyle = "#121624";
    ctx.strokeStyle = "#38E4AE";
    ctx.lineWidth = 2;

    // 몸통
    ctx.beginPath();
    ctx.ellipse(-2, 2, 17, 10, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 앞뒷다리 질주 포즈
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#141a2b";
    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.lineTo(20, 17 - gallop * 0.6);
    ctx.moveTo(5, 9);
    ctx.lineTo(12, 19 + gallop * 0.6);
    ctx.moveTo(-11, 8);
    ctx.lineTo(-21, 17 + gallop * 0.6);
    ctx.stroke();

    // 머리 & 귀
    ctx.fillStyle = "#121624";
    ctx.strokeStyle = "#38E4AE";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(14, -9, 10, 7, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 쫑긋한 망아지 귀
    ctx.beginPath();
    ctx.moveTo(11, -15);
    ctx.lineTo(14, -24);
    ctx.lineTo(17, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 황금빛 영물 안광
    ctx.fillStyle = "#FFD166";
    ctx.beginPath();
    ctx.arc(17, -10, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function normalizeAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
