(function attachCombat(global) {
  function createDamageCore(deps) {
    const {getState, resources, types:ENEMY_TYPES, worldWidth:WORLD_WIDTH, worldHeight:WORLD_HEIGHT,
      outerFieldRadius:OUTER_FIELD_RADIUS, getEconomyTuning, normalize, distance, clamp, rand,
      createFloater, createRing, createSplat, createBanner, logMessage, playSfx, markUiDirty,
      getRunLog, killEnemy, spawnEnemy, setGamePhase, phases:PHASES, finalizeRunScore, shakeBaseHit} = deps;
    const TAU = Math.PI * 2;
    const getFloaterLane = (seed, spread = 20) => ((seed % 5) - 2) * spread;
    function damageEnemy(enemy, amount, hitInfo = {}) {
      const state = getState();
      if (!enemy || enemy.hp <= 0) return;
      getRunLog?.()?.damage(enemy,amount,hitInfo.source,hitInfo.sourceId);
      enemy.hp -= amount;
      enemy.hitFlash = 0.14;
      const knock = hitInfo.knockback || 0;
      if (knock > 0) {
        const dir = normalize(enemy.x - hitInfo.fromX, enemy.y - hitInfo.fromY);
        enemy.kbX += (dir.x * knock) / enemy.mass;
        enemy.kbY += (dir.y * knock) / enemy.mass;
      }
      const laneX = getFloaterLane(enemy.id, 9);
      createFloater(`-${Math.round(amount)}`, enemy.x + laneX, enemy.y - enemy.radius - 20, hitInfo.floaterColor || '#f2ddd2', hitInfo.floaterSize || 13, { driftX: laneX * 0.15, driftY: -34, life: 0.78 });
      createRing(enemy.x, enemy.y, hitInfo.ringColor || 'rgba(239, 174, 156, 0.5)', 4, enemy.radius + 9, 0.18);
      playSfx('hit');
      if (enemy.hp <= 0) killEnemy(enemy, hitInfo.source || 'unknown');
    }

    function applyKill(enemy, source) {
      const state = getState();
      const ECONOMY_TUNING = getEconomyTuning();
      const scale=global.TowerDefenseBalance?.goldReward||((n)=>n),wave=enemy.waveNumber||state.activeWave?.waveNumber||state.nextWave+1;
      const scaledReward = scale(Math.max(1, Math.round(enemy.reward * ECONOMY_TUNING.enemyGoldScale)),wave);
      const farBonus = scale(Math.max(0, Math.round(calculateFarKillBonus(enemy) * ECONOMY_TUNING.farGoldScale)),wave);
      const totalReward = scaledReward + farBonus;
      resources.gain({gold:totalReward});
      state.score.killGold += scaledReward;
      state.score.farBonusGold += farBonus;
      if (enemy.boss) {
        state.score.bossBonus += Math.round(scaledReward * 0.6);
      }
      const laneX = getFloaterLane(enemy.id + 2, 11);
      createFloater(`+${totalReward}g`, enemy.x + 18 + laneX, enemy.y - enemy.radius - 30, '#f0cd73', 15, { driftY: -28, driftX: 12 + laneX * 0.15 });
      if (farBonus > 0) {
        createFloater(`far +${farBonus}`, enemy.x - 18 - laneX, enemy.y + enemy.radius + 22, '#9ee0ff', 12, { driftY: 8, driftX: -10 - laneX * 0.1, life: 1.0 });
      }
      createRing(enemy.x, enemy.y, enemy.boss ? 'rgba(240, 194, 107, 0.55)' : 'rgba(240, 205, 115, 0.55)', 6, enemy.radius + 14, 0.32);
      createSplat(enemy.x, enemy.y, enemy.boss ? 'rgba(168, 91, 26, 0.3)' : 'rgba(112, 47, 34, 0.24)', enemy.radius * (enemy.boss ? 1.8 : 1.2));
      playSfx(enemy.boss ? 'boss' : 'kill');
      const enemyType = ENEMY_TYPES[enemy.type];
      if (enemyType.spawnOnDeath) {
        enemyType.spawnOnDeath.forEach((pack) => {
          for (let i = 0; i < pack.count; i += 1) {
            const angle = (i / pack.count) * TAU + rand(-0.2, 0.2);
            const offset = pack.spread || 12;
            spawnEnemy(pack.type, {
              position: {
                x: enemy.x + Math.cos(angle) * offset,
                y: enemy.y + Math.sin(angle) * offset
              },
              waveNumber: enemy.waveNumber,
              quiet: true, reason:'death-spawn'
            });
          }
        });
        logMessage(`${enemyType.label} breaks apart into fresh attackers.`, 'bad');
      }
      state.enemies = state.enemies.filter((entry) => entry !== enemy);
      markUiDirty();
      if (enemy.boss) {
        createBanner(`${enemyType.label} defeated`, 'rgba(121, 201, 140, 0.55)');
        logMessage(`${enemyType.label} falls. The field opens.`, 'good');
      }
    }

    function calculateFarKillBonus(enemy) {
      const state = getState();
      const dist = distance(enemy.x, enemy.y, state.base.x, state.base.y);
      const threshold = state.base.noBuildRadius + 50;
      if (dist <= threshold) return 0;
      const farthestTownEdge = Math.max(
        distance(state.base.x, state.base.y, 0, 0),
        distance(state.base.x, state.base.y, WORLD_WIDTH, 0),
        distance(state.base.x, state.base.y, 0, WORLD_HEIGHT),
        distance(state.base.x, state.base.y, WORLD_WIDTH, WORLD_HEIGHT),
        OUTER_FIELD_RADIUS
      );
      const ratio = clamp((dist - threshold) / Math.max(1, farthestTownEdge - threshold), 0, 1);
      return Math.round(enemy.reward * 0.75 * ratio);
    }

    function damageBase(amount) {
      const state = getState();
      if (state.phase !== "wave") return;
      getRunLog?.()?.taken('town',amount,state.base.hp);
      state.base.hp -= amount;
      createFloater(`-${Math.round(amount)}`, state.base.x + rand(-26, 26), state.base.y - 100, "#ffbcac");
      createRing(state.base.x, state.base.y, "rgba(221, 114, 96, 0.45)", 38, 132, 0.28);
      shakeBaseHit();
      playSfx("baseHit");
      if (state.base.hp <= 0) {
        state.base.hp = 0;
        setGamePhase(state, PHASES.DEFEAT);
        state.activeWave = null;
        state.menu = null;
        createBanner("Village overrun", "rgba(221, 114, 96, 0.65)");
        logMessage("The village falls. Press restart to try again.", "bad");
        finalizeRunScore("defeat");
      }
      markUiDirty();
    }

    function damagePlayer(amount) {
      const state = getState();
      if (state.phase !== "wave") return;
      const player = state.player;
      if (!player.alive || player.invuln > 0) return;
      getRunLog?.()?.taken('knight',amount,player.hp);
      player.hp -= amount;
      player.invuln = 0.38;
      createFloater(`-${Math.round(amount)}`, player.x, player.y - 24, "#fdd8ca");
      createRing(player.x, player.y, "rgba(221, 114, 96, 0.45)", 6, 24, 0.22);
      if (player.hp <= 0) {
        player.hp = 0;
        player.alive = false;
        player.respawnTimer = 3.6;
        player.vx = 0;
        player.vy = 0;
        createRing(player.x, player.y, "rgba(221, 114, 96, 0.58)", 10, 56, 0.36);
        logMessage("The knight is unhorsed and will return in a moment.", "bad");
      }
      markUiDirty();
    }
    return {damageEnemy, damageBase, damagePlayer, killEnemy:applyKill, calculateFarKillBonus};
  }

  function createTowerCombat({getState, ensureState, chooseTarget, getTowerStats, nearestCamp,
    fireProjectile, playSfx, distance}) {
    function fireStandard(tower, target, def, canHitCamps) {
      const state = getState();
      fireProjectile({
        x: tower.x,
        y: tower.y,
        targetX: target.x,
        targetY: target.y,
        spawnOffset: 16,
        speed: def.projectileSpeed,
        damage: def.damage,
        radius: def.projectileRadius,
        color: def.color,
        kind: tower.type === 'ballista' ? 'bolt' : tower.type === 'sniper' ? 'sniper' : 'arrow',
        pierce: def.pierce || 0,
        life: tower.type === 'sniper' ? 1.1 : tower.type === 'ballista' ? 1.6 : 1.45,
        source: `tower:${tower.type}`, sourceId: `tower#${tower.id}`,
        knockback: def.knockback,
        impactColor: tower.type === 'sniper' ? 'rgba(215, 238, 255, 0.65)' : def.color,
        team: 'friendly',
        canHitCamps: !!canHitCamps
      });
      tower.cooldown = 1 / Math.max(0.08, def.fireRate || 0.08);
      tower.flash = 1;
      tower.lastShotAt = Date.now();
      tower.lastTargetKind = canHitCamps ? 'camp' : 'enemy';
      playSfx('tower');
    }

    function fireTower(tower, target, def, canHitCamps) {
      const state = getState();
      if (tower && tower.type === 'bombard') {
        fireProjectile({
          x: tower.x,
          y: tower.y,
          targetX: target.x,
          targetY: target.y,
          spawnOffset: 18,
          speed: def.projectileSpeed,
          damage: def.damage,
          radius: def.projectileRadius,
          splashRadius: def.splashRadius || 0,
          impactSize: Math.max((def.splashRadius || 0) * 1.1, (def.projectileRadius || 6) * 6),
          color: '#3d3228',
          kind: 'boulder',
          pierce: 0,
          life: 1.8,
          source: `tower:${tower.type}`, sourceId: `tower#${tower.id}`,
          knockback: def.knockback,
          impactColor: 'rgba(255, 152, 60, 0.78)',
          team: 'friendly',
          canHitCamps: !!canHitCamps
        });
        tower.cooldown = 1 / Math.max(0.08, def.fireRate);
        tower.flash = 1;
        tower.lastShotAt = Date.now();
        tower.lastTargetKind = canHitCamps ? 'camp' : 'enemy';
        playSfx('tower');
        return;
      }
      fireStandard(tower, target, def, canHitCamps);
    }

    function update(dt) {
      const state = getState();
      if (state.phase !== 'wave') return;
      ensureState();
      for (const tower of state.towers || []) {
        if (!tower || (tower.hp !== undefined && tower.hp <= 0)) continue;
        if (!Number.isFinite(tower.cooldown)) tower.cooldown = 0;
        tower.cooldown -= dt;
        tower.flash = Math.max(0, (tower.flash || 0) - dt * 5);
        if (!tower.priority) tower.priority = 'closest';
        const def = getTowerStats(tower);
        let target = chooseTarget(tower, def.range);
        let canHitCamps = false;
        if (typeof nearestCamp === 'function') {
          const campTarget = nearestCamp(tower.x, tower.y, def.range);
          if (campTarget) {
            const campDist = distance(tower.x, tower.y, campTarget.x, campTarget.y);
            const enemyDist = target ? distance(tower.x, tower.y, target.x, target.y) : Number.POSITIVE_INFINITY;
            if (!target || campDist <= enemyDist * 0.92) {
              target = campTarget;
              canHitCamps = true;
            }
          }
        }
        if (target && tower.cooldown <= 0) {
          if (typeof fireTower === 'function') fireTower(tower, target, def, canHitCamps);
          else {
            fireProjectile({
              x: tower.x, y: tower.y, targetX: target.x, targetY: target.y,
              spawnOffset: 16, speed: def.projectileSpeed, damage: def.damage,
              radius: def.projectileRadius, color: def.color, team: 'friendly',
              kind: tower.type === 'ballista' ? 'bolt' : tower.type === 'sniper' ? 'sniper' : 'arrow',
              pierce: def.pierce || 0, life: 1.45, source: tower.type, sourceId: `tower#${tower.id}`,
              knockback: def.knockback, impactColor: def.color
            });
            tower.cooldown = 1 / Math.max(0.08, def.fireRate || 0.08);
            tower.flash = 1;
            playSfx('tower');
          }
        }
      }
    }
    return {update, fireTower};
  }

  // Broad phase only: retain original array order and exact collision checks.
  // Rebuild after deaths/spawns; reset each frame because living enemies move.
  function createCollisionIndex(getEnemies) {
    let ref=null,length=-1,cells=new Map(),radius=0,dense=false;
    const size=96,stats={queries:0,candidates:0,fullScan:0};
    function reset(){ref=null;length=-1;dense=false;}
    function query(x0,y0,x1,y1){
      const list=getEnemies();
      stats.queries++;stats.fullScan+=list.length;
      if(dense||list.length<24){stats.candidates+=list.length;return list.slice();}
      if(list!==ref||list.length!==length){
        ref=list;length=list.length;cells=new Map();radius=0;
        list.forEach((enemy,order)=>{radius=Math.max(radius,enemy.radius||0);const key=Math.floor(enemy.x/size)+','+Math.floor(enemy.y/size);if(!cells.has(key))cells.set(key,[]);cells.get(key).push({enemy,order});});
      }
      if(cells.size<4){dense=true;stats.candidates+=list.length;return list.slice();}
      if(![x0,y0,x1,y1].every(Number.isFinite))return list.slice();
      const found=[];
      for(let x=Math.floor((Math.min(x0,x1)-radius)/size);x<=Math.floor((Math.max(x0,x1)+radius)/size);x++)
        for(let y=Math.floor((Math.min(y0,y1)-radius)/size);y<=Math.floor((Math.max(y0,y1)+radius)/size);y++)
          for(const entry of cells.get(x+','+y)||[])found.push(entry);
      if(found.length>list.length*.65){stats.candidates+=list.length;return list.slice();}
      found.sort((a,b)=>a.order-b.order);stats.candidates+=found.length;return found.map(entry=>entry.enemy);
    }
    return {reset,query,stats};
  }

  function createProjectileCombat({getState, worldWidth:WORLD_WIDTH, worldHeight:WORLD_HEIGHT,
    segmentHitsWall, segmentIntersectsCircle, distance, damageEnemy, damageCamp, damageBarrier,
    damageTower, damagePlayer, damageBase, damageTrebuchetImpact, createBombardImpact, createRing, createSplat, depsStructure, getSupportBuildings}) {
    const collisionIndex=createCollisionIndex(()=>getState().enemies);
    function update(dt) {
      collisionIndex.reset();
      const state = getState();
      const remaining = [];
      for (const projectile of state.projectiles) {
        projectile.life -= dt;
        const prevX = projectile.x;
        const prevY = projectile.y;
        projectile.x += projectile.vx * dt;
        projectile.y += projectile.vy * dt;
        let keep = projectile.life > 0;
        if (projectile.x < -40 || projectile.x > WORLD_WIDTH + 40 || projectile.y < -40 || projectile.y > WORLD_HEIGHT + 40) keep = false;
        if (keep && projectile.blockedByWalls !== false && segmentHitsWall(prevX, prevY, projectile.x, projectile.y, projectile.radius + 2, { friendly: projectile.team === 'friendly' })) {
          keep = false;
          if (projectile.kind === 'boulder') createBombardImpact(projectile.x, projectile.y, projectile.impactSize || projectile.splashRadius || 42);
          else createRing(projectile.x, projectile.y, projectile.team === 'enemy' ? 'rgba(255, 182, 112, 0.42)' : 'rgba(208, 225, 240, 0.32)', 2, projectile.radius + 10, 0.16);
        }
        if (keep && projectile.team === 'friendly') {
          for (const enemy of collisionIndex.query(Math.min(prevX,projectile.x)-projectile.radius,Math.min(prevY,projectile.y)-projectile.radius,Math.max(prevX,projectile.x)+projectile.radius,Math.max(prevY,projectile.y)+projectile.radius)) {
            if (projectile.hitIds.has(enemy.id)) continue;
            if (!segmentIntersectsCircle(prevX, prevY, projectile.x, projectile.y, enemy.x, enemy.y, enemy.radius + projectile.radius)) continue;
            projectile.hitIds.add(enemy.id);
            damageEnemy(enemy, projectile.damage, {
              fromX: projectile.x,
              fromY: projectile.y,
              knockback: projectile.knockback,
              source: projectile.source, sourceId:projectile.sourceId,
              ringColor: projectile.impactColor
            });
            if (projectile.splashRadius > 0) {
              createBombardImpact(projectile.x, projectile.y, projectile.impactSize || projectile.splashRadius);
              for (const splashEnemy of collisionIndex.query(projectile.x-projectile.splashRadius,projectile.y-projectile.splashRadius,projectile.x+projectile.splashRadius,projectile.y+projectile.splashRadius)) {
                if (!splashEnemy || splashEnemy.hp <= 0 || splashEnemy.id === enemy.id) continue;
                if (distance(projectile.x, projectile.y, splashEnemy.x, splashEnemy.y) > projectile.splashRadius + splashEnemy.radius) continue;
                damageEnemy(splashEnemy, projectile.damage * 0.65, {
                  fromX: projectile.x,
                  fromY: projectile.y,
                  knockback: projectile.knockback * 0.55,
                  source: projectile.source, sourceId:projectile.sourceId,
                  ringColor: 'rgba(255, 152, 60, 0.62)'
                });
              }
            }
            if (projectile.pierce > 0) projectile.pierce -= 1;
            else keep = false;
            break;
          }
          if (keep && projectile.canHitCamps) {
            for (const camp of state.camps) {
              if (camp.destroyed) continue;
              if (!segmentIntersectsCircle(prevX, prevY, projectile.x, projectile.y, camp.x, camp.y, camp.radius + projectile.radius)) continue;
              damageCamp(camp, projectile.damage, { fromX: projectile.x, fromY: projectile.y, ringColor: projectile.impactColor });
              if (projectile.splashRadius > 0) createBombardImpact(projectile.x, projectile.y, projectile.impactSize || projectile.splashRadius);
              keep = false;
              break;
            }
          }
        }
        if (keep && projectile.team === 'enemy' && projectile.arcingStructureShot) {
          if (segmentIntersectsCircle(prevX, prevY, projectile.x, projectile.y, projectile.impactX, projectile.impactY, Math.max(12, projectile.impactRadius * 0.28))) {
            damageTrebuchetImpact(projectile);
            keep = false;
          }
        }
        if (keep && projectile.team === 'enemy' && !projectile.arcingStructureShot) {
          const barrierHit = state.barriers.find((barrier) => barrier.hp > 0 && segmentIntersectsCircle(prevX, prevY, projectile.x, projectile.y, barrier.x, barrier.y, barrier.blockRadius + projectile.radius));
          if (barrierHit) {
            damageBarrier(barrierHit, projectile.damage, { ringColor: projectile.impactColor });
            keep = false;
          }
        }
        if (keep && projectile.team === 'enemy' && !projectile.arcingStructureShot) {
          const towerHit = state.towers.find((tower) => tower.hp > 0 && segmentIntersectsCircle(prevX, prevY, projectile.x, projectile.y, tower.x, tower.y, tower.radius + projectile.radius));
          if (towerHit) {
            damageTower(towerHit, projectile.damage, { ringColor: projectile.impactColor });
            keep = false;
          }
        }
        if (keep && projectile.team === 'enemy') {
          const player = state.player;
          if (projectile.canHitPlayer && player.alive && segmentIntersectsCircle(prevX, prevY, projectile.x, projectile.y, player.x, player.y, player.radius + projectile.radius)) {
            damagePlayer(projectile.damage);
            keep = false;
          } else if (projectile.canHitBase && segmentIntersectsCircle(prevX, prevY, projectile.x, projectile.y, state.base.x, state.base.y, state.base.radius + projectile.radius)) {
            damageBase(projectile.damage);
            keep = false;
          }
        }
        if (keep) remaining.push(projectile);
      }
      state.projectiles = remaining;
    }

    function impact(projectile) {
      const state = getState();
      if (!projectile || !state) return false;
      const splash = Math.max(0, projectile.structureSplashRadius || projectile.splashRadius || projectile.impactRadius || 48);
      const impactX = Number.isFinite(projectile.impactX) ? projectile.impactX : projectile.x;
      const impactY = Number.isFinite(projectile.impactY) ? projectile.impactY : projectile.y;
      try {
        if (typeof createRing === 'function') createRing(impactX, impactY, projectile.impactColor || 'rgba(255, 182, 112, 0.65)', 10, Math.max(36, splash), 0.28);
        if (typeof createSplat === 'function') createSplat(impactX, impactY, 'rgba(180, 105, 52, 0.18)', Math.max(42, splash * 0.9));
      } catch (_) {}

      const supportBuildings = typeof getSupportBuildings === 'function'
        ? getSupportBuildings()
        : [].concat(state.stablesBuildings || [], state.archeryRangeBuildings || []).filter((building) => building && building.hp > 0);
      const structures = []
        .concat((state.barriers || []).filter((barrier) => barrier && barrier.hp > 0))
        .concat((state.towers || []).filter((tower) => tower && tower.hp > 0))
        .concat((state.houses || []).filter((house) => house && house.hp > 0))
        .concat(supportBuildings)
        .concat((state.torches || []).filter((torch) => torch && torch.hp > 0));
      if (state.university && state.university.hp > 0) structures.push(state.university);

      structures.forEach((obstacle) => {
        const hitRadius = Math.max(16, obstacle.blockRadius || obstacle.radius || Math.max(obstacle.w || 0, obstacle.h || 0) * 0.35 || 20);
        const dist = distance(impactX, impactY, obstacle.x, obstacle.y);
        if (dist > splash + hitRadius) return;
        const falloff = dist <= hitRadius * 0.7 ? 1 : 0.78;
        const applied = (projectile.damage || 1) * falloff;
        if (state.barriers && state.barriers.includes(obstacle) && typeof damageBarrier === 'function') {
          damageBarrier(obstacle, applied, { source: projectile.source || 'trebuchet', ringColor: projectile.impactColor });
        } else if (state.towers && state.towers.includes(obstacle) && typeof damageTower === 'function') {
          damageTower(obstacle, applied, { source: projectile.source || 'trebuchet', ringColor: projectile.impactColor });
        } else {
          const v43Scope = depsStructure();
          if (v43Scope && typeof v43Scope.damageBuildableObstacle === 'function') {
            v43Scope.damageBuildableObstacle(obstacle, applied, projectile.source || 'trebuchet');
          } else {
            obstacle.hp = Math.max(0, (obstacle.hp || 0) - Math.max(1, applied));
          }
        }
      });

      if (projectile.canHitBase && state.base && distance(impactX, impactY, state.base.x, state.base.y) <= splash + state.base.radius) {
        const baseDist = distance(impactX, impactY, state.base.x, state.base.y);
        const baseApplied = (projectile.damage || 1) * (baseDist <= state.base.radius * 0.6 ? 1 : 0.82);
        damageBase(baseApplied);
      }
      return true;
    }
    return {update, impact,collisionStats:collisionIndex.stats};
  }
  global.TowerDefenseCombat = {createCollisionIndex,createDamageCore, createTowerCombat, createProjectileCombat};
})(typeof window !== 'undefined' ? window : globalThis);
