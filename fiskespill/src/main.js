(function () {
  const App = (window.FjordFritert = window.FjordFritert || {});
  const { clamp } = App.utils;
  const fishermanSprite = new Image();
  fishermanSprite.src = App.SPRITES.fisherman;

  function createInputState() {
    return {
      held: new Set(),
      pressed: new Set(),
      released: new Set(),
      touchHeld: new Set(),
      touchPressed: new Set(),
      touchReleased: new Set(),
      moveX: 0,
      moveY: 0,
      virtualJoystick: {
        active: false,
        pointerId: null,
        originScreenX: 0,
        originScreenY: 0,
        knobScreenX: 0,
        knobScreenY: 0,
        x: 0,
        y: 0,
      },
      left: false,
      right: false,
      up: false,
      down: false,
      interactPressed: false,
      interactHeld: false,
      interactReleased: false,
    };
  }

  function installInput(game) {
    const keyMap = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      KeyA: "left",
      KeyD: "right",
      KeyW: "up",
      KeyS: "down",
      KeyE: "interact",
      ShiftLeft: "sprint",
      ShiftRight: "sprint",
      Space: "interact",
    };

    window.addEventListener("keydown", (event) => {
      if(event.code==="Escape"){ game.actions.closePanel();return; }
      if(event.target.matches?.("input,select,textarea")) return;
      if(event.code==="KeyE"&&!game.state.ui.activePanel&&game.state.fishing.mode==="idle"&&App.getNearbyResident?.(game.state)){event.preventDefault();game.actions.talkNearResident();return;}
      if(event.target.matches?.("button") && ["Space","Enter"].includes(event.code)) return;
      const action = keyMap[event.code];
      if (!action) {
        return;
      }
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
        event.preventDefault();
      }
      if (!game.input.held.has(action)) {
        game.input.pressed.add(action);
      }
      game.input.held.add(action);
    });

    window.addEventListener("keyup", (event) => {
      const action = keyMap[event.code];
      if (!action) {
        return;
      }
      game.input.held.delete(action);
      game.input.released.add(action);
    });

    const actionPointers=new Map();
    document.querySelectorAll("[data-touch-action]").forEach((button) => {
      const action = button.dataset.touchAction;
      if (!action) {
        return;
      }

      const release = (event) => {
        if(!actionPointers.has(event.pointerId))return;
        actionPointers.delete(event.pointerId);
        if (![...actionPointers.values()].includes(action)&&game.input.touchHeld.has(action)) {
          game.input.touchHeld.delete(action);
          if(event.type==="pointerup")game.input.touchReleased.add(action);
        }
      };

      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        actionPointers.set(event.pointerId,action);
        if (!game.input.touchHeld.has(action)) {
          game.input.touchPressed.add(action);
        }
        game.input.touchHeld.add(action);
        if (button.setPointerCapture) {
          button.setPointerCapture(event.pointerId);
        }
      });
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
      button.addEventListener("lostpointercapture", release);
    });

    const joystick = game.input.virtualJoystick;
    const showJoystick = () => {
      game.refs.virtualJoystick.classList.remove("hidden");
      game.refs.virtualJoystick.classList.add("active");
      game.refs.joystickBase.style.left = `${joystick.originScreenX}px`;
      game.refs.joystickBase.style.top = `${joystick.originScreenY}px`;
      game.refs.joystickKnob.style.left = `${joystick.knobScreenX}px`;
      game.refs.joystickKnob.style.top = `${joystick.knobScreenY}px`;
    };
    const hideJoystick = () => {
      joystick.active = false;
      joystick.pointerId = null;
      joystick.x = 0;
      joystick.y = 0;
      game.refs.virtualJoystick.classList.add("hidden");
      game.refs.virtualJoystick.classList.remove("active");
    };
    const updateJoystick = (clientX, clientY) => {
      const rect = game.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const dx = x - joystick.originScreenX;
      const dy = y - joystick.originScreenY;
      const distance = Math.hypot(dx, dy) || 1;
      const maxDistance = 34;
      const limited = Math.min(distance, maxDistance);
      const nx = dx / distance;
      const ny = dy / distance;
      joystick.x = (nx * limited) / maxDistance;
      joystick.y = (ny * limited) / maxDistance;
      joystick.knobScreenX = joystick.originScreenX + joystick.x * maxDistance;
      joystick.knobScreenY = joystick.originScreenY + joystick.y * maxDistance;
      showJoystick();
    };

    const joystickArea = game.canvas;
    joystickArea.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" || game.state.phase !== "day" || game.state.ui.activePanel || game.confirmEndDay) {
        return;
      }
      event.preventDefault();
      const rect = game.canvas.getBoundingClientRect();
      joystick.active = true;
      joystick.pointerId = event.pointerId;
      joystick.originScreenX = event.clientX - rect.left;
      joystick.originScreenY = event.clientY - rect.top;
      joystick.knobScreenX = joystick.originScreenX;
      joystick.knobScreenY = joystick.originScreenY;
      joystick.x = 0;
      joystick.y = 0;
      showJoystick();
      if (joystickArea.setPointerCapture) {
        joystickArea.setPointerCapture(event.pointerId);
      }
    });

    joystickArea.addEventListener("pointermove", (event) => {
      if (!joystick.active || joystick.pointerId !== event.pointerId) {
        return;
      }
      event.preventDefault();
      updateJoystick(event.clientX, event.clientY);
    });

    const endJoystick = (event) => {
      if (!joystick.active || joystick.pointerId !== event.pointerId) {
        return;
      }
      event.preventDefault();
      hideJoystick();
    };

    joystickArea.addEventListener("pointerup", endJoystick);
    joystickArea.addEventListener("pointercancel", endJoystick);
    joystickArea.addEventListener("lostpointercapture", endJoystick);

    window.addEventListener("blur", () => {
      game.input.held.clear();
      game.input.touchHeld.clear();
      actionPointers.clear();
      hideJoystick();
    });
  }

  function updateActionSnapshot(game) {
    const held = new Set([...game.input.held, ...game.input.touchHeld]);
    const pressed = new Set([...game.input.pressed, ...game.input.touchPressed]);
    const released = new Set([...game.input.released, ...game.input.touchReleased]);

    const digitalX = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    const digitalY = (held.has("down") ? 1 : 0) - (held.has("up") ? 1 : 0);
    const joystickX = Math.abs(game.input.virtualJoystick.x) > 0.14 ? game.input.virtualJoystick.x : 0;
    const joystickY = Math.abs(game.input.virtualJoystick.y) > 0.14 ? game.input.virtualJoystick.y : 0;
    game.input.sprintHeld=held.has("sprint")||Math.hypot(joystickX,joystickY)>.97;
    game.input.moveX = joystickX || digitalX;
    game.input.moveY = joystickY || digitalY;
    game.input.left = game.input.moveX < -0.1;
    game.input.right = game.input.moveX > 0.1;
    game.input.up = game.input.moveY < -0.1;
    game.input.down = game.input.moveY > 0.1;
    game.input.interactPressed = pressed.has("interact");
    game.input.interactHeld = held.has("interact");
    game.input.interactReleased = released.has("interact");
  }

  function clearTransientInput(game) {
    game.input.pressed.clear();
    game.input.released.clear();
    game.input.touchPressed.clear();
    game.input.touchReleased.clear();
  }

  function drawEllipse(ctx, body) {
    ctx.beginPath();
    ctx.ellipse(body.x, body.y, body.rx, body.ry, 0, 0, Math.PI * 2);
    ctx.closePath();
  }

  function drawRect(ctx, body) {
    ctx.beginPath();
    ctx.rect(body.x, body.y, body.w, body.h);
    ctx.closePath();
  }

  function drawWater(ctx, map, timeSeconds, view) {
    if (App.drawTerrain(ctx, map, timeSeconds, view)) return;
    // A quiet base while the embedded tiles finish decoding on first launch.
    ctx.save();
    map.waterBodies.forEach(body => {
      App.traceWaterBody(ctx,body);
      ctx.fillStyle=map.palette.water;ctx.fill();
    });
    ctx.restore();
  }

  function drawDecor(ctx, decor) {
    ctx.save();
    switch (decor.type) {
      case "tree":
        ctx.fillStyle = "#356044";
        ctx.beginPath();
        ctx.arc(decor.x, decor.y, 18 * decor.scale, 0, Math.PI * 2);
        ctx.arc(decor.x - 10 * decor.scale, decor.y + 10 * decor.scale, 14 * decor.scale, 0, Math.PI * 2);
        ctx.arc(decor.x + 12 * decor.scale, decor.y + 12 * decor.scale, 13 * decor.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#5f4430";
        ctx.fillRect(decor.x - 4, decor.y + 12 * decor.scale, 8, 16 * decor.scale);
        break;
      case "reed":
        ctx.strokeStyle = "#648b46";
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(decor.x + i * 6, decor.y + 12);
          ctx.lineTo(decor.x + i * 4, decor.y - 12 * decor.scale);
          ctx.stroke();
        }
        break;
      case "rock":
        ctx.fillStyle = "#7e817f";
        ctx.beginPath();
        ctx.ellipse(decor.x, decor.y, 14 * decor.scale, 10 * decor.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "dock":
        ctx.fillStyle = "#8a6243";
        ctx.fillRect(decor.x, decor.y, 86 * decor.scale, 18 * decor.scale);
        ctx.fillRect(decor.x + 10 * decor.scale, decor.y + 18 * decor.scale, 8, 24 * decor.scale);
        ctx.fillRect(decor.x + 56 * decor.scale, decor.y + 18 * decor.scale, 8, 24 * decor.scale);
        break;
      case "hut":
        ctx.fillStyle = "#c78652";
        ctx.fillRect(decor.x, decor.y, 52 * decor.scale, 34 * decor.scale);
        ctx.fillStyle = "#804f34";
        ctx.beginPath();
        ctx.moveTo(decor.x - 6, decor.y + 4);
        ctx.lineTo(decor.x + 26 * decor.scale, decor.y - 18 * decor.scale);
        ctx.lineTo(decor.x + 58 * decor.scale, decor.y + 4);
        ctx.closePath();
        ctx.fill();
        break;
      case "island":
        ctx.fillStyle = "#9fa56f";
        ctx.beginPath();
        ctx.ellipse(decor.x, decor.y, 44 * decor.scale, 26 * decor.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#557046";
        ctx.beginPath();
        ctx.arc(decor.x - 8, decor.y - 8, 10 * decor.scale, 0, Math.PI * 2);
        ctx.arc(decor.x + 10, decor.y + 2, 12 * decor.scale, 0, Math.PI * 2);
        ctx.fill();
        break;
      default:
        break;
    }
    ctx.restore();
  }

  function drawPlayer(ctx, state, map) {
    const player = state.player;
    ctx.save();
    if(state.onBoat)App.drawBoat?.(ctx,state);
    if(!App.drawFisherman(ctx,state,state.onBoat)&&fishermanSprite.complete&&fishermanSprite.naturalWidth){
      ctx.imageSmoothingEnabled=false;ctx.drawImage(fishermanSprite,player.x-23,player.y-46,46,56);
    }

    if(state.onBoat){App.drawBoat?.(ctx,state,true);App.drawFisherRod?.(ctx,state);}
    if (state.fishing.mode === "bite" || state.fishing.exclamationTimer > 0) {
      ctx.fillStyle = "#fff4de";
      ctx.beginPath();
      ctx.roundRect(player.x - 10, player.y - 83, 20, 28, 10);
      ctx.fill();
      ctx.fillStyle = "#de8540";
      ctx.font = "bold 20px Trebuchet MS";
      ctx.textAlign = "center";
      ctx.fillText("!", player.x, player.y - 62);
    }
    ctx.restore();
  }

  function drawFishingLine(ctx, state) {
    if (!state.fishing.castPoint) {
      return;
    }
    ctx.save();
    ctx.strokeStyle = "rgba(255, 248, 236, 0.8)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const rod=App.getRodPose(state),tip={x:rod.x+Math.cos(rod.angle)*rod.length,y:rod.y+Math.sin(rod.angle)*rod.length};
    const point=state.fishing.castPoint;
    const p=state.fishing.mode==="casting"?clamp(state.fishing.timer/.5,0,1):1;
    const t=1-(1-p)*(1-p),bait={x:tip.x+(point.x-tip.x)*t,y:tip.y+(point.y-tip.y)*t-Math.sin(p*Math.PI)*45};
    ctx.moveTo(tip.x,tip.y);ctx.lineTo(bait.x,bait.y);
    ctx.stroke();
    ctx.fillStyle = "#f7f5ef";
    ctx.beginPath();
    ctx.arc(bait.x, bait.y, 4, 0, Math.PI * 2);
    ctx.fill();
    if (state.fishing.mode === "bite") {
      ctx.fillStyle = "#ffe08b";
      ctx.beginPath();
      ctx.arc(state.fishing.castPoint.x, state.fishing.castPoint.y - 16, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function resizeGameSurface(game){
    const rect=game.canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const width=rect.width<600?480:960,scale=width/rect.width,height=Math.round(rect.height*scale);
    if(game.canvas.width!==width)game.canvas.width=width;
    if(game.canvas.height!==height)game.canvas.height=height;
    App.WORLD_WIDTH=width;App.WORLD_HEIGHT=height;
    const header=document.querySelector('.top-banner').getBoundingClientRect(),nav=document.querySelector('.bottom-nav').getBoundingClientRect();
    App.TOP_BANNER_HEIGHT=Math.ceil((header.bottom-rect.top)*scale);
    App.BOTTOM_BAR_HEIGHT=Math.ceil((rect.bottom-nav.top)*scale);
  }

  function updateCamera(game) {
    const map = App.getMapById(game.state.currentMapId);
    if (!map) {
      return;
    }
    const viewport = App.getPlayableViewport();
    const lookUp=App.getWorldInteraction(game.state)?.id==="workshop"?120:0;
    game.camera.lookUp=(game.camera.lookUp||0)+(lookUp-(game.camera.lookUp||0))*.12;
    game.camera.x = clamp(
      game.state.player.x - viewport.width / 2,
      0,
      Math.max(0, map.size.width - viewport.width)
    );
    game.camera.y = clamp(
      game.state.player.y - viewport.height / 2 - game.camera.lookUp,
      0,
      Math.max(0, map.size.height - viewport.height)
    );
  }

  function renderGame(game, timeMs) {
    const ctx = game.ctx;
    const state = game.state;
    const map = App.getMapById(state.currentMapId);
    const timeSeconds = state.worldTime || 0;
    const viewport = App.getPlayableViewport();

    ctx.clearRect(0, 0, App.WORLD_WIDTH, App.WORLD_HEIGHT);
    ctx.fillStyle = "#d6c6a5";
    ctx.fillRect(0, 0, App.WORLD_WIDTH, App.WORLD_HEIGHT);

    if (!map) {
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(viewport.x, viewport.y, viewport.width, viewport.height);
    ctx.clip();
    ctx.translate(viewport.x - game.camera.x, viewport.y - game.camera.y);

    ctx.fillStyle = map.palette.land;
    ctx.fillRect(0, 0, map.size.width, map.size.height);

    ctx.globalAlpha = 0.18;
    ctx.fillStyle = map.palette.landAlt;
    for (let x = 120; x < map.size.width; x += 220) {
      for (let y = 130; y < map.size.height; y += 210) {
        ctx.beginPath();
        ctx.ellipse(x, y, 92, 60, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    drawWater(ctx, map, timeSeconds, {...game.camera,width:viewport.width,height:viewport.height});
    map.decor.forEach((decor) => drawDecor(ctx, decor));
    App.drawWorld(ctx,state,timeSeconds);
    drawPlayer(ctx, state, map);
    drawFishingLine(ctx, state);
    ctx.restore();
    const target=game.refs.fisherActionButton;
    const left=((state.player.x-game.camera.x+viewport.x)/App.WORLD_WIDTH*100).toFixed(2)+"%";
    const top=((state.player.y-game.camera.y+viewport.y)/App.WORLD_HEIGHT*100).toFixed(2)+"%";
    if(target.style.left!==left)target.style.left=left;
    if(target.style.top!==top)target.style.top=top;
  }

  function update(game, deltaSeconds) {
    const state = game.state;
    const map = App.getMapById(state.currentMapId);
    updateActionSnapshot(game);

    App.ensureUnlockedMaps(state);
    App.ensurePlayerOnValidGround(state);
    if(state.phase==='day') App.revealWorld(state);

    if (state.phase === "evening" && App.updateEvening(state, deltaSeconds)) {
      App.saveGame(state, true);
    }
    if (map && state.phase === "day" && !state.ui.activePanel && !game.confirmEndDay) {
      state.worldTime=(state.worldTime||0)+deltaSeconds;
      App.updateFishSchools(state,deltaSeconds);
      state.dayTimeRemaining = Math.max(0, state.dayTimeRemaining - deltaSeconds);
      App.updateResidents?.(state,deltaSeconds);
      if (state.dayTimeRemaining <= 0 && !state.pendingCatch) {
        App.endDay(state);
        App.saveGame(state, true);
      }
      if (state.phase === "day" && !state.pendingCatch) {
        if (game.input.interactPressed && state.fishing.mode === "idle" && App.getWorldInteraction(state)) {
          game.actions.worldInteract(); game.input.interactPressed = false;
        }
        App.updatePlayer(state, game.input, deltaSeconds);
        App.handleFishingInput(state, map, game.input);
        App.updateFishing(state, game.input, deltaSeconds, map);
      }
    } else if (game.input.virtualJoystick.active) {
      game.input.virtualJoystick.active = false;
      game.input.virtualJoystick.pointerId = null;
      game.input.virtualJoystick.x = 0;
      game.input.virtualJoystick.y = 0;
      if (game.refs) {
        game.refs.virtualJoystick.classList.add("hidden");
        game.refs.virtualJoystick.classList.remove("active");
      }
    }

    updateCamera(game);
    clearTransientInput(game);
  }

  function createGame() {
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    const loadedRaw = App.loadGame();
    const loaded = loadedRaw ? App.migrateWorld(loadedRaw) : null;
    const state = loaded || App.createInitialState();
    const resumePhase = loaded?.phase === "title" ? "mapSelect" : loaded?.phase;
    state.phase = "title";
    App.ensureUnlockedMaps(state);
    App.ensurePlayerOnValidGround(state);
    if (!state.dailyDemand) {
      App.rollDailyDemand(state);
    }
    if (!state.dayStats) {
      App.resetDayStats(state);
    }
    App.syncQuests(state);

    return {
      canvas,
      ctx,
      state,
      hasSavedCareer: !!loaded,
      resumePhase,
      input: createInputState(),
      lastFrameTime: 0,
      lastUiRender: 0,
      lastAutosave: 0,
      refs: null,
      camera: { x: 0, y: 0 },
      actions: {},
    };
  }

  function attachActions(game) {
    game.actions = {
      talkNearResident(){
        const resident=App.getNearbyResident(game.state);
        if(resident&&App.startResidentConversation(game.state,resident.id))App.renderUI(game);
      },
      nextDialogue(){
        if(game.state.ui.activePanel!=="dialogue")return;
        App.startResidentConversation(game.state,game.state.dialogue.residentId);App.renderUI(game);
      },
      closePanel() {
        game.state.ui.activePanel=null;game.state.ui.shopBuildingId=null;game.state.dialogue=null;
        App.saveGame(game.state,true);App.renderUI(game);
      },
      closeRestaurant() {
        if(game.state.phase!=="restaurant" || !game.state.restaurantOpenedAt) return;
        game.state.phase="day";game.state.dayTimeRemaining=game.state.restaurantOpenedAt;
        App.saveGame(game.state,true);App.renderUI(game);
      },
      worldInteract() {
        const s=game.state, target=App.getWorldInteraction(s);
        if(!target || s.phase!=="day") return;
        if(target.action==="talk"){game.actions.talkNearResident();return;}
        if(target.action==="restaurant") { game.actions.endDay(); return; }
        if(target.action==="boat") {
          if(!s.equipment.boatLevel) { App.addMessage(s,"Kjøp båt hos båtbyggeren."); return; }
          s.onBoat=!s.onBoat;s.player.x=s.onBoat?App.BOAT_LAUNCH.x:App.DOCK.x;s.player.y=s.onBoat?App.BOAT_LAUNCH.y:3315;
          App.saveGame(s,true);return;
        }
        game.shopNotice="";
        s.ui.shopCategory=target.category;s.ui.shopBuildingId=target.id;s.ui.activePanel="shop";App.renderUI(game);
      },
      continueCareer() {
        if (!game.hasSavedCareer) return;
        game.state.phase = game.resumePhase || "day";
        App.migrateWorld(game.state);
        App.renderUI(game);
      },
      newCareer() {
        if (game.hasSavedCareer && !window.confirm("Starte en ny karriere? Den lagrede karrieren blir erstattet.")) return;
        game.state = App.createInitialState();
        App.rollDailyDemand(game.state);
        game.hasSavedCareer = false;
        game.state.phase = "welcome";
        App.saveGame(game.state, true);
        game.hasSavedCareer = true;
        game.resumePhase = "welcome";
        App.renderUI(game);
      },
      beginCareer() {
        App.beginCareer(game.state);
        game.hasSavedCareer = true;
        App.saveGame(game.state, true);
        App.renderUI(game);
      },
      nextDay() {
        if (game.state.phase !== "afterSkills") return;
        App.advanceToNextDay(game.state);
        App.saveGame(game.state, true);
        App.renderUI(game);
      },
      endDay() {
        if (game.state.phase !== "day") return;
        if (!App.nearHome(game.state)) { App.addMessage(game.state,"Gå hjem til restauranten for å åpne."); return; }
        game.confirmEndDay = true;
        App.renderUI(game);
      },
      cancelEndDay() {
        game.confirmEndDay = false;
        App.renderUI(game);
      },
      confirmEndDay() {
        game.confirmEndDay = false;
        if (App.endDay(game.state)) {
          App.saveGame(game.state, true);
        }
        App.renderUI(game);
      },
      toggleFullscreen() {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else (document.documentElement.requestFullscreen?.() || Promise.resolve()).catch(() => {});
      },
      serve() {
        if (App.runRestaurantService(game.state)) App.saveGame(game.state, true);
        App.renderUI(game);
      },
      chooseRecipe(fishId, choice) {
        if (App.setRestaurantChoice(game.state, fishId, choice)) App.saveGame(game.state, true);
        App.renderUI(game);
      },
      showDayReport() {
        if(game.state.phase!=="summary")return;
        game.state.phase="dayReport";App.saveGame(game.state,true);App.renderUI(game);
      },
      showSalesSummary() {
        if(game.state.phase!=="dayReport")return;
        game.state.phase="summary";App.saveGame(game.state,true);App.renderUI(game);
      },
      afterShop() {
        if (game.state.phase !== "dayReport") return;
        game.state.phase = "afterSkills";
        game.shopNotice = "";
        App.saveGame(game.state, true);
        App.renderUI(game);
      },
      backToDayReport() {
        if (game.state.phase !== "afterSkills") return;
        game.state.phase = "dayReport";
        App.saveGame(game.state, true);
        App.renderUI(game);
      },
      afterSkills() {
        if (game.state.phase !== "afterShop") return;
        game.state.phase = "afterSkills";
        App.saveGame(game.state, true);
        App.renderUI(game);
      },
      save(silent) {
        App.saveGame(game.state, !!silent);
        App.renderUI(game);
      },
      load() {
        const nextState = App.loadGame();
        if (!nextState) {
          App.addMessage(game.state, "Fant ingen lagring å hente.");
          App.renderUI(game);
          return;
        }
        game.state = nextState;
        App.migrateWorld(game.state);
        App.ensurePlayerOnValidGround(game.state);
        if (!game.state.dailyDemand) {
          App.rollDailyDemand(game.state);
        }
        App.renderUI(game);
      },
      reset() {
        App.clearSavedGame();
        game.state = App.createInitialState();
        game.hasSavedCareer = false;
        App.rollDailyDemand(game.state);
        App.renderUI(game);
      },
      changeMap(mapId) {
        if (game.state.phase !== "mapSelect") return;
        if (App.changeMap(game.state, mapId)) {
          App.saveGame(game.state, true);
        }
        App.renderUI(game);
      },
      purchase(type) {
        const result = App.purchaseItem(game.state, type);
        if (result.ok) {
          game.shopNotice = `${result.message}`;
          App.ensureUnlockedMaps(game.state);
          App.syncQuests(game.state);
          App.saveGame(game.state, true);
        } else {
          game.shopNotice = result.message;
          App.addMessage(game.state, result.message);
        }
        App.renderUI(game);
      },
      chooseShopCategory(category) {
        if (!["fishing", "boat", "bait", "restaurant"].includes(category)) return;
        if(game.state.phase==="day" && category!==App.BUILDINGS.find(b=>b.id===game.state.ui.shopBuildingId)?.category) return;
        game.state.ui.shopCategory = category;
        game.state.ui.shopView = "shop";
        game.shopNotice = "";
        App.renderUI(game);
        game.refs.afterShopPanel.scrollTop = 0;
        game.refs.shopPanel.scrollTop = 0;
      },
      toggleDev() {
        game.state.devFreeUpgrades = !game.state.devFreeUpgrades;
        App.addMessage(game.state, game.state.devFreeUpgrades ? "Utviklermodus: gratis oppgraderinger aktivert." : "Utviklermodus avslått.");
        App.saveGame(game.state, true);
        App.renderUI(game);
      },
      chooseBait(baitId) {
        const result = game.state.ui.activePanel==="equipment"
          ? {ok:App.setActiveBait(game.state,baitId)} : App.purchaseItem(game.state,"bait",baitId);
        game.shopNotice=result.message||"";
        if (result.ok) {
          App.saveGame(game.state, true);
        } else {
          App.addMessage(game.state, result.message);
        }
        App.renderUI(game);
      },
      spendSkill(skillId) {
        const result = App.spendSkillPoint(game.state, skillId);
        if (result.ok) {
          App.saveGame(game.state, true);
        } else {
          App.addMessage(game.state, result.message);
        }
        App.renderUI(game);
      },
      releaseBagFish(id) {
        if(App.releaseBagFish(game.state,id)){App.saveGame(game.state,true);App.renderUI(game);}
      },
      resolveCatch(action, replaceId) {
        if (App.resolvePendingCatch(game.state, action, replaceId)) {
          if (game.state.dayTimeRemaining <= 0) App.endDay(game.state);
          App.saveGame(game.state, true);
          App.renderUI(game);
        }
      },
      togglePanel(panelId) {
        if (game.state.phase !== "day") {
          return;
        }
        if(panelId==="achievements")panelId="quests";
        if(panelId==="shop")return; // Shops open only at their own building.
        if(panelId==="balance")game.balanceExport=App.exportBalanceLog(game.state);
        game.state.ui.activePanel = game.state.ui.activePanel === panelId ? null : panelId;
        App.renderUI(game);
      },
      toggleLog() {
        game.state.ui.logCollapsed = !game.state.ui.logCollapsed;
        App.renderUI(game);
      },
    };
  }

  function frame(timeMs, game) {
    if (!game.lastFrameTime) {
      game.lastFrameTime = timeMs;
    }
    const deltaSeconds = clamp((timeMs - game.lastFrameTime) / 1000, 0, 0.05);
    game.lastFrameTime = timeMs;

    update(game, deltaSeconds);
    renderGame(game, timeMs);
    if (!game.lastUiRender || timeMs - game.lastUiRender > 100) {
      App.renderUI(game);
      game.lastUiRender = timeMs;
    }
    App.renderFishingMotion(game);
    if (game.state.phase === "day" && timeMs - game.lastAutosave > 5000) {
      App.saveGame(game.state, true);
      game.lastAutosave = timeMs;
    }
    window.requestAnimationFrame((nextTime) => frame(nextTime, game));
  }

  window.addEventListener("DOMContentLoaded", () => {
    const game = createGame();
    attachActions(game);
    App.initializeUI(game);
    installInput(game);
    resizeGameSurface(game);
    window.addEventListener('resize',()=>{resizeGameSurface(game);updateCamera(game);});
    updateCamera(game);
    App.renderUI(game);
    window.requestAnimationFrame((timeMs) => frame(timeMs, game));
  });
})();
