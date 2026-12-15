(function attachEnemyCombat(global) {
  function createEnemyController(deps) {
    const { getState, types: ENEMY_TYPES, targeting: targets, gridSize: GRID_SIZE,
      worldWidth: WORLD_WIDTH, worldHeight: WORLD_HEIGHT,
      ensureLegacyState, ensureSupportState, ensureUniversityState, fallback,
      resolveEntityAgainstWalls, clamp, distance, normalize, angleTo,
      moveToward, moveAway, moveByDirection, getPathDistance, safeNearestTowerTarget, safeNearestBarrierTarget,
      hasLineOfSight, searchNearestOpenPosition, clearEnemyRoute,
      damagePlayer, damageBase, damageStructure, damageTower, damageBarrier, damageTorch, damageUniversity,
      fireProjectile, spawnEnemy, rand, createBanner, logMessage } = deps;
    const TAU = Math.PI * 2;
    function noTownPath(enemy) {
      const value=typeof getPathDistance==='function'?getPathDistance(enemy.x,enemy.y,enemy.radius||10):Infinity;
      // A queued distance field is unknown, rather than a sealed-off town.
      return !Number.isNaN(value)&&!Number.isFinite(value);
    }
    function tickLegacy(enemy, dt) {
      const state = getState();
      enemy.attackCooldown -= dt;
      enemy.wobble += dt * 3;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 4);
      enemy.telegraph = Math.max(0, enemy.telegraph - dt * 3);
      enemy.x += enemy.kbX * dt;
      enemy.y += enemy.kbY * dt;
      enemy.kbX *= Math.exp(-7 * dt);
      enemy.kbY *= Math.exp(-7 * dt);
      resolveEntityAgainstWalls(enemy, 0, { padding: 0 });
    }

    function tickDirect(enemy, dt) {
      const state = getState();
      enemy.attackCooldown = Math.max(0, (enemy.attackCooldown || 0) - Math.max(0, dt || 0));
      enemy.wobble = (enemy.wobble || 0) + Math.max(0, dt || 0) * 3;
      enemy.hitFlash = Math.max(0, (enemy.hitFlash || 0) - Math.max(0, dt || 0) * 4);
      enemy.telegraph = Math.max(0, (enemy.telegraph || 0) - Math.max(0, dt || 0) * 3);
      enemy.x += (enemy.kbX || 0) * Math.max(0, dt || 0);
      enemy.y += (enemy.kbY || 0) * Math.max(0, dt || 0);
      enemy.kbX = (enemy.kbX || 0) * Math.exp(-7 * Math.max(0, dt || 0));
      enemy.kbY = (enemy.kbY || 0) * Math.exp(-7 * Math.max(0, dt || 0));
      if (typeof resolveEntityAgainstWalls === 'function') resolveEntityAgainstWalls(enemy, 0);
      enemy.x = clamp(enemy.x, enemy.radius || 8, WORLD_WIDTH - (enemy.radius || 8));
      enemy.y = clamp(enemy.y, enemy.radius || 8, WORLD_HEIGHT - (enemy.radius || 8));
    }

    function enemyTouchDistance(enemy, targetRadius) {
      return enemy.radius + targetRadius + 2;
    }

    function fireEnemyShot(enemy, type, target) {
      const state = getState();
      enemy.attackCooldown = enemy.attackRate;
      enemy.telegraph = 1;
      fireProjectile({
        x: enemy.x,
        y: enemy.y,
        targetX: target.x,
        targetY: target.y,
        speed: type.projectileSpeed,
        damage: enemy.damage,
        radius: type.behavior === 'bossRanged' ? 6 : 4,
        color: type.behavior === 'bossRanged' ? '#ffb670' : '#f0b3a1',
        kind: type.behavior === 'bossRanged' ? 'boulder' : 'enemyArrow',
        life: type.behavior === 'bossRanged' ? 2.2 : 1.8,
        team: 'enemy',
        source: enemy.type,
        knockback: 0,
        impactColor: type.behavior === 'bossRanged' ? 'rgba(255, 182, 112, 0.65)' : 'rgba(240, 179, 161, 0.55)',
        targetKind: target.kind || ''
      });
    }

    function summonPack(enemy, type) {
      const state = getState();
      enemy.summonCooldown -= enemy._dtForSummon || 0;
      if (enemy.summonCooldown > 0) return;
      const summonCycleCap = enemy && enemy.boss ? 15 : Number.POSITIVE_INFINITY;
      enemy.summonCycles = enemy.summonCycles || 0;
      if (enemy.summonCycles >= summonCycleCap) {
        enemy.summonCooldown = 9999;
        if (!enemy._summonCapAnnounced) {
          enemy._summonCapAnnounced = true;
          logMessage(`${type.label} has exhausted its reinforcements.`, 'good');
        }
        return;
      }
      enemy.summonCooldown = (type.summonCooldown || (type.behavior === 'bossRanged' ? 8.4 : 6.5)) * rand(0.92, 1.08);
      type.summonPack.forEach((pack, packIndex) => {
        for (let i = 0; i < pack.count; i += 1) {
          const angleOff = ((packIndex + i) / Math.max(1, pack.count + type.summonPack.length)) * TAU + rand(-0.2, 0.2);
          spawnEnemy(pack.type, {
            position: {
              x: enemy.x + Math.cos(angleOff) * (enemy.radius + 22),
              y: enemy.y + Math.sin(angleOff) * (enemy.radius + 22)
            },
            waveNumber: enemy.waveNumber,
            quiet: true, reason:'reinforcement', summonerType:enemy.type
          });
        }
      });
      enemy.summonCycles += 1;
      createBanner(type.behavior === 'bossRanged' ? `${type.label} launches another push` : `${type.label} calls reinforcements`, type.telegraphColor);
      logMessage(type.behavior === 'bossRanged' ? `${type.label} sends a fresh escort forward.` : `${type.label} calls fresh raiders into the field.`, 'bad');
    }

    function updateLegacy(enemy, dt) {
      const state = getState();
      ensureLegacyState();
      const type = ENEMY_TYPES[enemy.type];
      if (!type) return fallback(enemy, dt);
      const player = state.player;
      const playerAlive = !!player.alive;
      const slowMultiplier = state.heroAbilities.slow.active > 0 && distance(enemy.x, enemy.y, player.x, player.y) <= 170 ? 0.55 : 1;
      enemy._dtForSummon = dt;
      tickLegacy(enemy, dt);

      if (enemy.type === 'wolf') {
        const target = playerAlive ? player : state.base;
        const targetRadius = playerAlive ? player.radius : state.base.radius;
        const dist = distance(enemy.x, enemy.y, target.x, target.y);
        if (dist > enemyTouchDistance(enemy, targetRadius)) {
          moveToward(enemy, target.x, target.y, dt, slowMultiplier, { goalRadiusCells: 0, routeMode: 'wolf' });
        } else if (enemy.attackCooldown <= 0) {
          enemy.attackCooldown = enemy.attackRate;
          enemy.telegraph = 1;
          if (playerAlive) damagePlayer(enemy.damage);
          else damageBase(enemy.damage * 0.75);
        }
        return;
      }

      if (type.behavior === 'melee' || type.behavior === 'summoner') {
        const target = targets.melee(enemy);
        const targetRadius = target.radius;
        if (target.kind === 'player') {
          const dist = distance(enemy.x, enemy.y, target.x, target.y);
          if (dist <= enemyTouchDistance(enemy, targetRadius) && hasLineOfSight(enemy.x, enemy.y, target.x, target.y, enemy.radius * 0.2)) {
            if (enemy.attackCooldown <= 0) {
              enemy.attackCooldown = enemy.attackRate;
              enemy.telegraph = 1;
              damagePlayer(enemy.damage);
            }
          } else {
            moveToward(enemy, target.x, target.y, dt, slowMultiplier, { goalRadiusCells: 0, routeMode: 'melee-player' });
          }
        } else {
          const towerBlocker = safeNearestTowerTarget(enemy.x, enemy.y, 160);
          const barrier = safeNearestBarrierTarget(enemy.x, enemy.y, 180);
          const blockerTarget = towerBlocker || barrier;
          const blockerRadius = blockerTarget ? (towerBlocker ? towerBlocker.radius : (blockerTarget.blockRadius || blockerTarget.radius || 20)) : 0;
          const softBarrier = !!(barrier && (barrier.kind === 'wall' || barrier.kind === 'gate'));
          const shouldBreakBarrier = !!(
            towerBlocker
            || (barrier && (
              (!softBarrier && distance(enemy.x, enemy.y, barrier.x, barrier.y) < 110)
              || (distance(enemy.x, enemy.y, barrier.x, barrier.y) < 170 && noTownPath(enemy))
            ))
          );
          if (shouldBreakBarrier) {
            if (distance(enemy.x, enemy.y, blockerTarget.x, blockerTarget.y) > enemyTouchDistance(enemy, blockerRadius)) {
              moveToward(enemy, blockerTarget.x, blockerTarget.y, dt, slowMultiplier, { goalRadiusCells: 1, routeMode: towerBlocker ? 'tower-blocker' : 'barrier' });
            } else if (enemy.attackCooldown <= 0) {
              enemy.attackCooldown = enemy.attackRate;
              enemy.telegraph = 1;
              if (towerBlocker && typeof damageTower === 'function') damageTower(towerBlocker, enemy.damage, { ringColor: type.telegraphColor });
              else if (typeof damageBarrier === 'function') damageBarrier(blockerTarget, enemy.damage, { ringColor: type.telegraphColor });
            }
          } else {
            const dist = distance(enemy.x, enemy.y, state.base.x, state.base.y);
            if (dist > enemyTouchDistance(enemy, state.base.radius)) {
              moveToward(enemy, state.base.x, state.base.y, dt, slowMultiplier, { goalRadiusCells: 1, routeMode: 'base' });
            } else if (enemy.attackCooldown <= 0) {
              enemy.attackCooldown = enemy.attackRate;
              enemy.telegraph = 1;
              damageBase(enemy.damage);
            }
          }
        }

        if (type.behavior === 'summoner' && type.summonPack) summonPack(enemy, type);
        return;
      }

      if (type.behavior === 'artillerySiege') {
        const target = targets.artillery(enemy, type);
        const idealRange = type.attackRange;
        const angle = angleTo(enemy.x, enemy.y, target.x, target.y);
        enemy.facing = angle;
        if (target.dist > idealRange - 12) {
          moveToward(enemy, target.x, target.y, dt, slowMultiplier * 0.88, { goalRadiusCells: 2, routeMode: 'trebuchet' });
        } else if (enemy.attackCooldown <= 0) {
          enemy.attackCooldown = enemy.attackRate;
          enemy.telegraph = 1;
          fireProjectile({
            x: enemy.x,
            y: enemy.y,
            targetX: target.x,
            targetY: target.y,
            impactX: target.x,
            impactY: target.y,
            speed: type.projectileSpeed,
            damage: enemy.damage,
            radius: type.projectileRadius || 8,
            color: '#c28a52',
            kind: 'boulder',
            life: 2.7,
            team: 'enemy',
            source: enemy.type,
            knockback: 0,
            impactColor: 'rgba(255, 164, 86, 0.72)',
            canHitPlayer: false,
            canHitBase: true,
            blockedByWalls: false,
            arcingStructureShot: true,
            impactRadius: type.impactSize || type.splashRadius || 56,
            structureSplashRadius: type.splashRadius || 48,
            targetKind: target.kind
          });
        }
        return;
      }

      if (type.behavior === 'ranged' || type.behavior === 'bossRanged' || type.behavior === 'siege') {
        const target = targets.ranged(enemy, type);
        const idealRange = type.attackRange;
        const angle = angleTo(enemy.x, enemy.y, target.x, target.y);
        enemy.facing = angle;

        if (target.visible && target.dist <= idealRange && !(target.kind === 'player' && target.dist < idealRange * 0.55)) {
          if (enemy.attackCooldown <= 0) fireEnemyShot(enemy, type, target);
        } else if (target.kind === 'player' && target.visible && target.dist < idealRange * 0.55) {
          moveAway(enemy, target.x, target.y, dt, slowMultiplier * 0.6, 88);
        } else {
          moveToward(enemy, target.x, target.y, dt, slowMultiplier, { goalRadiusCells: 1, routeMode: target.kind === 'player' ? 'ranged-player' : 'ranged-base' });
        }

        if (enemy.type === 'hunter') {
          enemy.hunterLeapCooldown = Math.max(0, (enemy.hunterLeapCooldown || 0) - dt);
          const barrier = safeNearestBarrierTarget(enemy.x, enemy.y, 56);
          if (barrier && !hasLineOfSight(enemy.x, enemy.y, target.x, target.y, 2) && enemy.hunterLeapCooldown <= 0 && typeof searchNearestOpenPosition === 'function') {
            const dir = normalize(target.x - enemy.x, target.y - enemy.y);
            const leap = searchNearestOpenPosition(enemy.x + dir.x * 42, enemy.y + dir.y * 42, enemy.radius, { mode: 'unit' });
            if (leap) {
              enemy.x = leap.x;
              enemy.y = leap.y;
              enemy.hunterLeapCooldown = 2.6;
              clearEnemyRoute(enemy);
            }
          }
        }

        if (type.behavior === 'bossRanged' && type.summonPack) summonPack(enemy, type);
        return;
      }

      fallback(enemy, dt);
    }

    function drive(enemy, dt, target, routeMode, speed) {
      if (!target) return false;
      if (global.TowerDefenseNavigationGeometry.targetDistance(enemy.x, enemy.y, target, GRID_SIZE) > (enemy.radius || 0) + 2) {
        moveToward(enemy, target.x, target.y, dt, speed, { targetRadius: target.radius, targetRef: target.ref, routeMode });
      } else if (enemy.attackCooldown <= 0) {
        enemy.attackCooldown = enemy.attackRate;
        enemy.telegraph = 1;
        if (target.kind === 'player') damagePlayer(enemy.damage);
        else if (target.kind === 'base') damageBase(enemy.damage);
        else if (target.ref) damageStructure(target.ref, enemy.damage, enemy.type || 'enemy');
      }
      return true;
    }
    function update(enemy, dt) {
      const state = getState(), type = enemy && ENEMY_TYPES[enemy.type];
      if (!enemy || !type) return fallback(enemy, dt);
      const player = state.player;
      const speed = state.heroAbilities && state.heroAbilities.slow && state.heroAbilities.slow.active > 0 && player && distance(enemy.x, enemy.y, player.x, player.y) <= 170 ? 0.55 : 1;
      // The v91 rules have explicit precedence; no historical behavior wrapper chain.
      if (['raider', 'rat', 'brute', 'splitter'].includes(enemy.type)) {
        tickDirect(enemy, dt);
        if (enemy.type === 'raider') return drive(enemy, dt, targets.town(), 'raider-base', speed);
        if (enemy.type === 'rat') return drive(enemy, dt, targets.rat(enemy), 'rat-random', speed);
        return drive(enemy, dt, targets.closest(enemy), enemy.type === 'brute' ? 'brute-closest' : 'packleader-closest', speed);
      }
      ensureUniversityState();
      const university = targets.university(enemy);
      if (university) {
        const u = university.ref, reach = (enemy.radius || 12) + 2;
        enemy.attackCooldown = Math.max(0, (enemy.attackCooldown || 0) - dt);
        const edgeDistance=global.TowerDefenseNavigationGeometry.targetDistance(enemy.x,enemy.y,{x:u.x,y:u.y,ref:u},GRID_SIZE);
        if (edgeDistance > reach) {
          moveToward(enemy,u.x,u.y,dt,1,{targetRef:u,stopDistance:reach,routeMode:'university'});
        } else if (enemy.attackCooldown <= 0) {
          enemy.attackCooldown = enemy.attackRate || type.attackRate || 1;
          enemy.telegraph = 1;
          damageUniversity(enemy.damage || type.damage || 10);
        }
        return;
      }
      ensureSupportState();
      if (state.phase === 'wave' && enemy.hp > 0) {
        const torch = targets.nearestTorch(enemy, enemy.type === 'wolf' ? 130 : 170);
        if (torch) {
          const d = distance(enemy.x, enemy.y, torch.x, torch.y), touch = (enemy.radius || 12) + (torch.radius || 12) + 5;
          if (d <= touch) {
            enemy.attackCooldown = Math.max(0, (enemy.attackCooldown || 0) - dt);
            if (enemy.attackCooldown <= 0) {
              enemy.attackCooldown = enemy.attackRate || 1;
              enemy.telegraph = 1;
              damageTorch(torch, (enemy.damage || 8) * 0.95, { ringColor: 'rgba(255, 176, 74, 0.42)' });
            }
            return;
          }
          if (d < 115 || (enemy.type === 'brute' && d < 190)) {
            moveByDirection(enemy, normalize(torch.x - enemy.x, torch.y - enemy.y), dt, 1);
            return;
          }
        }
      }
      return updateLegacy(enemy, dt);
    }
    return { update };
  }
  global.TowerDefenseEnemyCombat = { createEnemyController };
})(typeof window !== 'undefined' ? window : globalThis);
