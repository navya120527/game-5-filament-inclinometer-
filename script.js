/**
 * G1258: Filament Inclinometer
 * Phase 05: Load and Collision System
 */
(function (global) {
  "use strict";

  const CONFIG = Object.freeze({
    GAME_ID: "G1258",
    GAME_TITLE: "FILAMENT INCLINOMETER",
    SUBTITLE: "Vacuum Tube Balance & Switchback Calibration",
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DT: 0.05
  });

  const GAME_STATUS = Object.freeze({
    MENU: "menu",
    LEVEL_SELECT: "levelSelect",
    INSTRUCTIONS: "instructions",
    PLAYING: "playing",
    PAUSED: "paused",
    WON: "won",
    LOST: "lost"
  });

  const PALETTE = Object.freeze({
    charcoalDeep: "#101216",
    charcoalMid: "#1a1e25",
    steelDark: "#242933",
    steelLight: "#39414f",
    amber: "#ff9a2e",
    tungsten: "#ff6b1a",
    cyan: "#4dd0e1",
    green: "#4ade80",
    danger: "#f87171",
    glassTint: "rgba(165, 210, 235, 0.14)",
    glassRim: "rgba(210, 235, 250, 0.38)",
    wireCopper: "#7d4e2d",
    panelBg: "rgba(18, 22, 29, 0.9)",
    text: "#f3e8d2",
    textMuted: "#9aa5b5"
  });

  const gameState = {
    phase: 9,
    currentLevel: 1,
    gameStatus: GAME_STATUS.MENU,
    isPaused: false,
    muted: false,
    timer: 90,
    balanceAngle: 0,
    angularVelocity: 0,
    plumbBobOffset: 0,
    stability: 100,
    gradeOffset: 0,
    activeChute: "left",
    leftThroughput: 0,
    rightThroughput: 0,
    leftTarget: 2,
    rightTarget: 2,
    anodeTemp: 42,
    anodeCriticalTemp: 115,
    anodeCoolingActive: false,
    elapsedTime: 0,
    frameCount: 0,
    hoveredId: null,
    failureReason: "",
    collisionFlash: 0,
    tutorialMessages: [],
    tutorialIndex: 0,
    tutorialTimer: 0,
    ambientSparks: [],
    burstParticles: [],
    platforms: [],
    cargos: [],
    chutes: [],
    inclinometer: { cx: 640, cy: 560, beamHalfLen: 185, maxAngle: 28, safeAngle: 12 },
    uiButtons: {
      startGame: { id: "btn-start", x: 490, y: 330, width: 300, height: 52, label: "START GAME" },
      levelSelect: { id: "btn-levels", x: 490, y: 396, width: 300, height: 48, label: "LEVEL SELECTION" },
      instructions: { id: "btn-inst", x: 490, y: 458, width: 300, height: 48, label: "INSTRUCTIONS" },
      backMenu: { id: "btn-back", x: 515, y: 585, width: 250, height: 48, label: "MAIN MENU" },
      lvl1Btn: { id: "btn-lvl1", x: 350, y: 280, width: 260, height: 145, label: "LEVEL 1" },
      lvl2Btn: { id: "btn-lvl2", x: 670, y: 280, width: 260, height: 145, label: "LEVEL 2" },
      mute: { id: "btn-mute", x: 964, y: 18, width: 82, height: 34, label: "SOUND" },
      pause: { id: "btn-pause", x: 1054, y: 18, width: 92, height: 34, label: "PAUSE" },
      restart: { id: "btn-restart", x: 1156, y: 18, width: 96, height: 34, label: "RESTART" },
      routeLeft: { id: "btn-route-l", x: 210, y: 565, width: 145, height: 36, label: "[Q] ROUTE LEFT" },
      switchLane: { id: "btn-lane", x: 48, y: 565, width: 145, height: 36, label: "[TAB] LANE: L" },
      routeRight: { id: "btn-route-r", x: 925, y: 565, width: 145, height: 36, label: "[E] ROUTE RIGHT" },
      coolAnodes: { id: "btn-cool", x: 1095, y: 565, width: 145, height: 36, label: "[F] COOL ANODE" },
      resume: { id: "btn-resume", x: 515, y: 330, width: 250, height: 48, label: "RESUME" },
      nextLevel: { id: "btn-next", x: 515, y: 330, width: 250, height: 48, label: "NEXT LEVEL" },
      pauseRestart: { id: "btn-p-restart", x: 515, y: 392, width: 250, height: 48, label: "RESTART" },
      pauseMenu: { id: "btn-p-menu", x: 515, y: 454, width: 250, height: 48, label: "MAIN MENU" }
    }
  };

  function initAmbientSparks() {
    const sparks = [];
    for (let i = 0; i < 36; i++) {
      sparks.push({
        x: 60 + Math.random() * (CONFIG.LOGICAL_WIDTH - 120),
        y: 70 + Math.random() * (CONFIG.LOGICAL_HEIGHT - 140),
        vy: -10 - Math.random() * 14,
        vx: (Math.random() - 0.5) * 8,
        r: 1 + Math.random() * 1.8,
        alpha: 0.25 + Math.random() * 0.45
      });
    }
    gameState.ambientSparks = sparks;
  }

  const AudioFX = (function () {
    let ctx = null;
    function tone(f1, f2, dur, type, vol) {
      if (gameState.muted) return;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "triangle"; o.frequency.setValueAtTime(f1, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    return {
      click: function () { tone(520, 680, 0.06, "sine", 0.1); },
      deliver: function () { tone(440, 880, 0.16, "triangle", 0.16); },
      cool: function () { tone(720, 360, 0.12, "sine", 0.09); },
      warn: function () { tone(240, 180, 0.2, "sawtooth", 0.12); },
      win: function () { tone(523, 784, 0.28, "triangle", 0.18); },
      lose: function () { tone(180, 65, 0.35, "sawtooth", 0.2); }
    };
  })();

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
  }

  function startLevel(levelNum) {
    gameState.phase = 19;
    gameState.currentLevel = levelNum;
    gameState.score = 0;
    gameState.timer = levelNum === 1 ? 90 : 65;
    gameState.inclinometer.safeAngle = levelNum === 1 ? 12 : 9;
    gameState.balanceAngle = 0;
    gameState.angularVelocity = 0;
    gameState.plumbBobOffset = 0;
    gameState.stability = 100;
    gameState.gradeOffset = 0;
    gameState.laneGrades = [0, 0];
    gameState.activeLane = 0;
    gameState.activeChute = "left";
    gameState.leftThroughput = 0;
    gameState.rightThroughput = 0;
    gameState.leftTarget = levelNum === 1 ? 2 : 3;
    gameState.rightTarget = levelNum === 1 ? 2 : 3;
    gameState.anodeTemp = 42;
    gameState.failureReason = "";
    gameState.collisionFlash = 0;
    gameState.isPaused = false;
    gameState.tutorialIndex = 0;
    gameState.tutorialTimer = 0;
    gameState.tutorialMessages = levelNum === 1
      ? [
          "Guide: Balance the plumb-bob [A/D] to keep the beam steady.",
          "Guide: Grade switchbacks [W/S] to steer cargo safely without tipping.",
          "Guide: Toggle [Q] Left / [E] Right chute routing to meet 2/2 targets.",
          "Guide: Hold [F] or click COOL ANODE if Anode Temp approaches 85\u00B0C."
        ]
      : ["Level 2: Dual-Target Split Lanes \u2014 manage both lanes and cool anodes!"];

    if (levelNum === 1) {
      gameState.platforms = [
        { id: "P1", lane: 0, x: 250, y: 235, width: 340, height: 14, baseSlope: 7, slope: 7 },
        { id: "P2", lane: 0, x: 510, y: 340, width: 350, height: 14, baseSlope: -7, slope: -7 }
      ];
      gameState.cargos = [
        { id: "C1", lane: 0, x: 300, y: 175, vx: 0, vy: 0, width: 28, height: 28, weight: 1.0, tilt: 0, tipped: false, grounded: false }
      ];
    } else {
      gameState.platforms = [
        { id: "L1", lane: 0, x: 185, y: 215, width: 280, height: 14, baseSlope: 9, slope: 9 },
        { id: "L2", lane: 0, x: 235, y: 325, width: 260, height: 14, baseSlope: -9, slope: -9 },
        { id: "R1", lane: 1, x: 815, y: 215, width: 280, height: 14, baseSlope: -9, slope: -9 },
        { id: "R2", lane: 1, x: 785, y: 325, width: 260, height: 14, baseSlope: 9, slope: 9 }
      ];
      gameState.cargos = [
        { id: "C-L", lane: 0, x: 245, y: 155, vx: 0, vy: 0, width: 28, height: 28, weight: 1.05, tilt: 0, tipped: false, grounded: false },
        { id: "C-R", lane: 1, x: 965, y: 155, vx: 0, vy: 0, width: 28, height: 28, weight: 1.15, tilt: 0, tipped: false, grounded: false }
      ];
    }

    gameState.chutes = [
      { id: "left", label: "LEFT CHUTE", x: 215, y: 420, width: 130, height: 70 },
      { id: "right", label: "RIGHT CHUTE", x: 935, y: 420, width: 130, height: 70 }
    ];

    gameState.gameStatus = GAME_STATUS.PLAYING;
  }

  function createRuntime(canvas, stageContainer) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not acquire 2D rendering context.");
    initAmbientSparks();

    const mouse = { x: CONFIG.LOGICAL_WIDTH / 2, y: CONFIG.LOGICAL_HEIGHT / 2, isDown: false, justPressed: false };
    const keysDown = new Set();
    const keysJustPressed = new Set();

    function toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return { x: mouse.x, y: mouse.y };
      return {
        x: (clientX - rect.left) * (CONFIG.LOGICAL_WIDTH / rect.width),
        y: (clientY - rect.top) * (CONFIG.LOGICAL_HEIGHT / rect.height)
      };
    }

    canvas.addEventListener("mousemove", function (e) { const p = toLogical(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; });
    canvas.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      const p = toLogical(e.clientX, e.clientY);
      mouse.x = p.x; mouse.y = p.y; mouse.isDown = true; mouse.justPressed = true;
    });
    global.addEventListener("mouseup", function (e) { if (e.button === 0) mouse.isDown = false; });
    global.addEventListener("keydown", function (e) {
      if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowLeft" || e.code === "ArrowRight") e.preventDefault();
      if (!keysDown.has(e.code)) keysJustPressed.add(e.code);
      keysDown.add(e.code);
    });
    global.addEventListener("keyup", function (e) { keysDown.delete(e.code); });
    global.addEventListener("blur", function () { keysDown.clear(); keysJustPressed.clear(); mouse.isDown = false; });

    function handleResize() {
      const padding = 24;
      const availW = Math.max(320, global.innerWidth - padding);
      const availH = Math.max(180, global.innerHeight - padding);
      const scale = Math.min(availW / CONFIG.LOGICAL_WIDTH, availH / CONFIG.LOGICAL_HEIGHT);
      const displayW = Math.floor(CONFIG.LOGICAL_WIDTH * scale);
      const displayH = Math.floor(CONFIG.LOGICAL_HEIGHT * scale);
      stageContainer.style.width = displayW + "px";
      stageContainer.style.height = displayH + "px";
      canvas.style.width = displayW + "px";
      canvas.style.height = displayH + "px";
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(CONFIG.LOGICAL_WIDTH * dpr);
      canvas.height = Math.floor(CONFIG.LOGICAL_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function checkButtons(btnList) {
      for (let i = 0; i < btnList.length; i++) {
        if (pointInRect(mouse.x, mouse.y, btnList[i])) {
          gameState.hoveredId = btnList[i].id;
          if (mouse.justPressed) return btnList[i];
        }
      }
      return null;
    }

    function updateBalancing(dt) {
      const inc = gameState.inclinometer;
      let moveDir = 0;
      if (keysDown.has("KeyA") || keysDown.has("ArrowLeft")) moveDir -= 1;
      if (keysDown.has("KeyD") || keysDown.has("ArrowRight")) moveDir += 1;

      if (moveDir !== 0) {
        gameState.plumbBobOffset += moveDir * 1.35 * dt;
      } else if (mouse.isDown && mouse.y >= inc.cy - 90 && mouse.y <= inc.cy + 90) {
        const targetOffset = (mouse.x - inc.cx) / inc.beamHalfLen;
        gameState.plumbBobOffset += (targetOffset - gameState.plumbBobOffset) * Math.min(1, dt * 10);
      }
      gameState.plumbBobOffset = Math.max(-1, Math.min(1, gameState.plumbBobOffset));

      const ambientDisturbance = Math.sin(gameState.elapsedTime * 1.4) * 3.5;
      const torque = gameState.plumbBobOffset * 48 + ambientDisturbance - gameState.balanceAngle * 1.35;
      gameState.angularVelocity += torque * dt;
      gameState.angularVelocity *= Math.pow(0.22, dt);
      gameState.balanceAngle += gameState.angularVelocity * dt;
      gameState.balanceAngle = Math.max(-inc.maxAngle, Math.min(inc.maxAngle, gameState.balanceAngle));

      const absAngle = Math.abs(gameState.balanceAngle);
      if (absAngle <= inc.safeAngle) {
        gameState.stability = Math.min(100, gameState.stability + 20 * dt);
      } else {
        const excess = (absAngle - inc.safeAngle) / (inc.maxAngle - inc.safeAngle);
        gameState.stability = Math.max(0, gameState.stability - (18 + excess * 35) * dt);
      }
    }

    function updateSwitchbackGrading(dt) {
      let gradeDir = 0;
      if (keysDown.has("KeyW") || keysDown.has("ArrowUp")) gradeDir -= 1;
      if (keysDown.has("KeyS") || keysDown.has("ArrowDown")) gradeDir += 1;
      if (keysJustPressed.has("Tab") && gameState.currentLevel === 2) {
        gameState.activeLane = gameState.activeLane === 0 ? 1 : 0;
      }
      if (keysJustPressed.has("Digit1")) gameState.activeLane = 0;
      if (keysJustPressed.has("Digit2") && gameState.currentLevel === 2) gameState.activeLane = 1;

      if (gradeDir !== 0) {
        if (gameState.currentLevel === 2) {
          const lane = gameState.activeLane;
          gameState.laneGrades[lane] = Math.max(-10, Math.min(10, gameState.laneGrades[lane] + gradeDir * 14 * dt));
        } else {
          gameState.gradeOffset = Math.max(-10, Math.min(10, (gameState.gradeOffset || 0) + gradeDir * 14 * dt));
        }
      }
      for (let i = 0; i < gameState.platforms.length; i++) {
        const p = gameState.platforms[i];
        const offset = gameState.currentLevel === 2 ? gameState.laneGrades[p.lane] : (gameState.gradeOffset || 0);
        p.slope = Math.max(-18, Math.min(18, p.baseSlope + offset));
      }
    }

    function spawnCargo(lane) {
      const targetLane = typeof lane === "number" ? lane : (gameState.activeChute === "left" ? 0 : 1);
      const startX = gameState.currentLevel === 1
        ? (gameState.activeChute === "left" ? 300 : 770)
        : (targetLane === 0 ? 245 : 965);
      const startY = gameState.currentLevel === 1 ? 175 : 155;
      gameState.cargos.push({
        id: "C" + (gameState.leftThroughput + gameState.rightThroughput + 1),
        lane: targetLane,
        x: startX, y: startY, vx: 0, vy: 0, width: 28, height: 28, weight: 1.0 + targetLane * 0.1, tilt: 0, tipped: false, grounded: false
      });
    }

    function updateAnodeThermal(dt) {
      const heatRate = (gameState.currentLevel === 1 ? 2.8 : 5.2) + (100 - gameState.stability) * 0.14;
      const coolRate = gameState.anodeCoolingActive ? 16 : 0;
      gameState.anodeTemp = Math.max(25, gameState.anodeTemp + (heatRate - coolRate) * dt);
      gameState.anodeCoolingActive = false;

      if (gameState.anodeTemp >= 85) {
        gameState.collisionFlash = Math.max(gameState.collisionFlash, 0.35 + 0.25 * Math.sin(gameState.elapsedTime * 8));
      }
      if (gameState.anodeTemp >= gameState.anodeCriticalTemp) {
        gameState.collisionFlash = 1;
        gameState.failureReason = "Glass anode shattered from critical overheating!";
        gameState.gameStatus = GAME_STATUS.LOST;
      }
    }

    function updateCargoPhysics(dt) {
      const gravity = 380;
      if (gameState.collisionFlash > 0) gameState.collisionFlash = Math.max(0, gameState.collisionFlash - dt * 2);

      for (let i = gameState.cargos.length - 1; i >= 0; i--) {
        const c = gameState.cargos[i];
        const prevBottom = c.y + c.height;
        c.vy += gravity * c.weight * dt;
        c.grounded = false;

        for (let pIdx = 0; pIdx < gameState.platforms.length; pIdx++) {
          const p = gameState.platforms[pIdx];
          if (p.lane !== c.lane) continue;
          if (c.x + c.width > p.x && c.x < p.x + p.width) {
            const relX = (c.x + c.width / 2 - (p.x + p.width / 2)) / (p.width / 2);
            const surfaceY = p.y + relX * Math.tan((p.slope * Math.PI) / 180) * (p.width / 2);
            if (prevBottom <= surfaceY + 18 && c.y + c.height + c.vy * dt >= surfaceY && c.vy >= 0) {
              c.y = surfaceY - c.height;
              c.vy = 0;
              c.grounded = true;
              const effectiveSlope = p.slope + gameState.balanceAngle * 0.35;
              c.vx += Math.sin((effectiveSlope * Math.PI) / 180) * 165 * dt;
              c.vx *= Math.pow(0.55, dt);
              c.tilt = effectiveSlope;
              break;
            }
          }
        }

        c.x += c.vx * dt;
        if (!c.grounded) c.y += c.vy * dt;

        // Check chute delivery
        let delivered = false;
        for (let chIdx = 0; chIdx < gameState.chutes.length; chIdx++) {
          const ch = gameState.chutes[chIdx];
          if (c.x + c.width > ch.x && c.x < ch.x + ch.width && c.y + c.height > ch.y && c.y < ch.y + ch.height) {
            if (ch.id === "left") gameState.leftThroughput += 1;
            else gameState.rightThroughput += 1;
            AudioFX.deliver();
            for (let b = 0; b < 10; b++) {
              gameState.burstParticles.push({
                x: ch.x + ch.width / 2, y: ch.y + 20,
                vx: (Math.random() - 0.5) * 140, vy: -40 - Math.random() * 90,
                life: 0.6
              });
            }
            if (gameState.currentLevel === 2 && Math.abs(gameState.leftThroughput - gameState.rightThroughput) > 2) {
              gameState.failureReason = "Chute supply imbalance exceeded +/-2 units!";
              gameState.gameStatus = GAME_STATUS.LOST;
              return;
            }
            const respawnLane = c.lane;
            gameState.cargos.splice(i, 1);
            spawnCargo(respawnLane);
            delivered = true;
            break;
          }
        }
        if (delivered) continue;

        if (Math.abs(c.tilt) > 22) {
          c.tipped = true;
          gameState.collisionFlash = 1;
          gameState.failureReason = "Cargo load tipped over due to excessive inclination!";
          gameState.gameStatus = GAME_STATUS.LOST;
          return;
        }

        if (c.y > CONFIG.LOGICAL_HEIGHT - 54) {
          gameState.collisionFlash = 1;
          gameState.failureReason = "Cargo load fell off the switchback!";
          gameState.gameStatus = GAME_STATUS.LOST;
          return;
        }
      }
    }

    function update(dt) {
      gameState.elapsedTime += dt;
      gameState.frameCount += 1;
      gameState.hoveredId = null;

      if (!gameState.isPaused) {
        for (let i = 0; i < gameState.ambientSparks.length; i++) {
          const s = gameState.ambientSparks[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.y < 60) s.y = CONFIG.LOGICAL_HEIGHT - 70;
          if (s.x < 40) s.x = CONFIG.LOGICAL_WIDTH - 40;
          if (s.x > CONFIG.LOGICAL_WIDTH - 40) s.x = 40;
        }
      }

      const btns = gameState.uiButtons;
      switch (gameState.gameStatus) {
        case GAME_STATUS.MENU: {
          const hit = checkButtons([btns.startGame, btns.levelSelect, btns.instructions]);
          if (hit === btns.startGame || keysJustPressed.has("Enter") || keysJustPressed.has("Space")) startLevel(1);
          else if (hit === btns.levelSelect) gameState.gameStatus = GAME_STATUS.LEVEL_SELECT;
          else if (hit === btns.instructions) gameState.gameStatus = GAME_STATUS.INSTRUCTIONS;
          break;
        }
        case GAME_STATUS.LEVEL_SELECT: {
          const hit = checkButtons([btns.lvl1Btn, btns.lvl2Btn, btns.backMenu]);
          if (hit === btns.lvl1Btn) startLevel(1);
          else if (hit === btns.lvl2Btn) startLevel(2);
          else if (hit === btns.backMenu || keysJustPressed.has("Escape")) gameState.gameStatus = GAME_STATUS.MENU;
          break;
        }
        case GAME_STATUS.INSTRUCTIONS: {
          const hit = checkButtons([btns.backMenu]);
          if (hit === btns.backMenu || keysJustPressed.has("Escape") || keysJustPressed.has("Enter")) gameState.gameStatus = GAME_STATUS.MENU;
          break;
        }
        case GAME_STATUS.PLAYING: {
          const playingBtns = [btns.mute, btns.pause, btns.restart, btns.routeLeft, btns.routeRight, btns.coolAnodes];
          if (gameState.currentLevel === 2) playingBtns.push(btns.switchLane);
          const hit = checkButtons(playingBtns);
          if (hit === btns.mute || keysJustPressed.has("KeyM")) {
            gameState.muted = !gameState.muted;
          } else if (hit === btns.switchLane) {
            gameState.activeLane = gameState.activeLane === 0 ? 1 : 0;
            AudioFX.click();
          } else if (hit === btns.pause || keysJustPressed.has("KeyP") || keysJustPressed.has("Escape")) {
            gameState.isPaused = true; gameState.gameStatus = GAME_STATUS.PAUSED;
          } else if (hit === btns.restart || keysJustPressed.has("KeyR")) {
            startLevel(gameState.currentLevel);
          } else {
            if (hit === btns.routeLeft || keysJustPressed.has("KeyQ")) { gameState.activeChute = "left"; AudioFX.click(); }
            if (hit === btns.routeRight || keysJustPressed.has("KeyE")) { gameState.activeChute = "right"; AudioFX.click(); }
            if (hit === btns.coolAnodes || keysDown.has("KeyF")) { gameState.anodeCoolingActive = true; if (hit === btns.coolAnodes) AudioFX.cool(); }
            for (let bp = gameState.burstParticles.length - 1; bp >= 0; bp--) {
              const p = gameState.burstParticles[bp];
              p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
              if (p.life <= 0) gameState.burstParticles.splice(bp, 1);
            }
            gameState.timer = Math.max(0, gameState.timer - dt);
            updateBalancing(dt);
            updateSwitchbackGrading(dt);
            updateCargoPhysics(dt);
            if (gameState.gameStatus === GAME_STATUS.PLAYING) updateAnodeThermal(dt);
            if (gameState.gameStatus === GAME_STATUS.PLAYING) {
              if (gameState.tutorialMessages.length > 1) {
                gameState.tutorialTimer += dt;
                if (gameState.tutorialTimer >= 5) {
                  gameState.tutorialTimer = 0;
                  gameState.tutorialIndex = (gameState.tutorialIndex + 1) % gameState.tutorialMessages.length;
                }
              }
              if (gameState.leftThroughput >= gameState.leftTarget && gameState.rightThroughput >= gameState.rightTarget) {
                if (gameState.currentLevel === 2 && gameState.stability < 50) {
                  gameState.failureReason = "Chutes filled, but cargo stability dropped below 50%!";
                  gameState.gameStatus = GAME_STATUS.LOST;
                } else {
                  gameState.score = Math.round(
                    (gameState.leftThroughput + gameState.rightThroughput) * 200 +
                    gameState.timer * 15 +
                    gameState.stability * 5
                  );
                  gameState.gameStatus = GAME_STATUS.WON;
                }
              } else if (gameState.timer <= 0) {
                gameState.failureReason = "Time expired before reaching dual chute throughput targets!";
                gameState.gameStatus = GAME_STATUS.LOST;
              }
            }
          }
          break;
        }
        case GAME_STATUS.PAUSED: {
          const hit = checkButtons([btns.resume, btns.pauseRestart, btns.pauseMenu]);
          if (hit === btns.resume || keysJustPressed.has("KeyP") || keysJustPressed.has("Escape")) {
            gameState.isPaused = false; gameState.gameStatus = GAME_STATUS.PLAYING;
          } else if (hit === btns.pauseRestart || keysJustPressed.has("KeyR")) startLevel(gameState.currentLevel);
          else if (hit === btns.pauseMenu) { gameState.isPaused = false; gameState.gameStatus = GAME_STATUS.MENU; }
          break;
        }
        case GAME_STATUS.WON: {
          const btnsList = gameState.currentLevel < 2
            ? [btns.nextLevel, btns.pauseRestart, btns.pauseMenu]
            : [btns.pauseRestart, btns.pauseMenu];
          const hit = checkButtons(btnsList);
          if (gameState.currentLevel < 2 && (hit === btns.nextLevel || keysJustPressed.has("Enter"))) startLevel(2);
          else if (hit === btns.pauseRestart || keysJustPressed.has("KeyR")) startLevel(gameState.currentLevel);
          else if (hit === btns.pauseMenu || keysJustPressed.has("Escape")) gameState.gameStatus = GAME_STATUS.MENU;
          break;
        }
        case GAME_STATUS.LOST: {
          const hit = checkButtons([btns.pauseRestart, btns.pauseMenu]);
          if (hit === btns.pauseRestart || keysJustPressed.has("KeyR") || keysJustPressed.has("Enter")) startLevel(gameState.currentLevel);
          else if (hit === btns.pauseMenu || keysJustPressed.has("Escape")) gameState.gameStatus = GAME_STATUS.MENU;
          break;
        }
      }

      mouse.justPressed = false;
      keysJustPressed.clear();
    }

    function drawButton(btn, accent) {
      const isHover = gameState.hoveredId === btn.id;
      ctx.fillStyle = isHover ? (accent || "#3b4252") : PALETTE.steelDark;
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
      ctx.strokeStyle = isHover ? PALETTE.amber : PALETTE.steelLight;
      ctx.lineWidth = isHover ? 2.5 : 1.5;
      ctx.strokeRect(btn.x, btn.y, btn.width, btn.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold " + (btn.height > 40 ? 16 : 12) + "px 'Segoe UI', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);
    }

    function drawVacuumTube(x, y, w, h, phaseOffset) {
      const pulse = 0.72 + 0.28 * Math.sin(gameState.elapsedTime * 3.2 + phaseOffset);
      ctx.fillStyle = PALETTE.glassTint; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = PALETTE.glassRim; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = PALETTE.steelLight;
      ctx.fillRect(x - 4, y - 8, w + 8, 12); ctx.fillRect(x - 4, y + h - 4, w + 8, 12);
      ctx.save();
      ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 16 * pulse;
      ctx.strokeStyle = "rgba(255, 154, 46, " + (0.6 + 0.4 * pulse) + ")"; ctx.lineWidth = 3;
      ctx.beginPath(); const cx = x + w / 2; ctx.moveTo(cx, y + h - 12);
      for (let py = y + h - 22; py >= y + 20; py -= 14) ctx.lineTo(cx + (((py / 14) | 0) % 2 === 0 ? -1 : 1) * (w * 0.22), py);
      ctx.lineTo(cx, y + 12); ctx.stroke(); ctx.restore();
    }

    function drawLabEnvironment() {
      const w = CONFIG.LOGICAL_WIDTH, h = CONFIG.LOGICAL_HEIGHT;
      if (!drawLabEnvironment.cache && typeof document.createElement === "function") {
        const off = document.createElement("canvas");
        off.width = w; off.height = h;
        const octx = off.getContext("2d");
        if (octx) {
          const bg = octx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.75);
          bg.addColorStop(0, PALETTE.charcoalMid); bg.addColorStop(1, PALETTE.charcoalDeep);
          octx.fillStyle = bg; octx.fillRect(0, 0, w, h);
          octx.strokeStyle = "rgba(255, 255, 255, 0.035)"; octx.lineWidth = 1;
          for (let gx = 80; gx < w; gx += 80) { octx.beginPath(); octx.moveTo(gx, 0); octx.lineTo(gx, h); octx.stroke(); }
          for (let gy = 80; gy < h; gy += 80) { octx.beginPath(); octx.moveTo(0, gy); octx.lineTo(w, gy); octx.stroke(); }
          octx.strokeStyle = PALETTE.wireCopper; octx.lineWidth = 5;
          octx.beginPath(); octx.moveTo(40, 120); octx.lineTo(180, 120); octx.lineTo(220, 175);
          octx.moveTo(w - 40, 120); octx.lineTo(w - 180, 120); octx.lineTo(w - 220, 175); octx.stroke();
          octx.fillStyle = PALETTE.steelDark; octx.fillRect(0, h - 54, w, 54);
          octx.strokeStyle = PALETTE.steelLight; octx.lineWidth = 2; octx.strokeRect(20, 20, w - 40, h - 40);
          drawLabEnvironment.cache = off;
        }
      }
      if (drawLabEnvironment.cache) {
        ctx.drawImage(drawLabEnvironment.cache, 0, 0, w, h);
      } else {
        const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.75);
        bg.addColorStop(0, PALETTE.charcoalMid); bg.addColorStop(1, PALETTE.charcoalDeep);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      }
      drawVacuumTube(90, 150, 44, 150, 0.0); drawVacuumTube(155, 165, 38, 135, 1.4);
      drawVacuumTube(w - 134, 150, 44, 150, 0.7); drawVacuumTube(w - 193, 165, 38, 135, 2.1);
      for (let i = 0; i < gameState.ambientSparks.length; i++) {
        const s = gameState.ambientSparks[i];
        ctx.fillStyle = "rgba(255, 168, 76, " + s.alpha + ")";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    function drawChutes() {
      gameState.chutes.forEach(function (ch) {
        const isTarget = gameState.activeChute === ch.id;
        const val = ch.id === "left" ? gameState.leftThroughput : gameState.rightThroughput;
        const tgt = ch.id === "left" ? gameState.leftTarget : gameState.rightTarget;
        ctx.fillStyle = isTarget ? "rgba(77, 208, 225, 0.16)" : "rgba(36, 41, 51, 0.75)";
        ctx.fillRect(ch.x, ch.y, ch.width, ch.height);
        ctx.strokeStyle = val >= tgt ? PALETTE.green : isTarget ? PALETTE.cyan : PALETTE.steelLight;
        ctx.lineWidth = isTarget ? 2.5 : 1.5;
        ctx.strokeRect(ch.x, ch.y, ch.width, ch.height);

        ctx.fillStyle = PALETTE.text;
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ch.label, ch.x + ch.width / 2, ch.y + 24);
        ctx.fillStyle = val >= tgt ? PALETTE.green : PALETTE.amber;
        ctx.fillText(val + " / " + tgt + " UNITS", ch.x + ch.width / 2, ch.y + 42);
        const pct = Math.min(1, val / tgt);
        ctx.fillStyle = "rgba(255,255,255,0.1)";
        ctx.fillRect(ch.x + 10, ch.y + 54, ch.width - 20, 8);
        ctx.fillStyle = val >= tgt ? PALETTE.green : PALETTE.cyan;
        ctx.fillRect(ch.x + 10, ch.y + 54, (ch.width - 20) * pct, 8);
      });

      drawButton(gameState.uiButtons.routeLeft, gameState.activeChute === "left" ? "#1d5c6b" : "#2c3442");
      if (gameState.currentLevel === 2) {
        gameState.uiButtons.switchLane.label = "[TAB] LANE: " + (gameState.activeLane === 0 ? "L" : "R");
        drawButton(gameState.uiButtons.switchLane, "#3b4252");
      }
      drawButton(gameState.uiButtons.routeRight, gameState.activeChute === "right" ? "#1d5c6b" : "#2c3442");
      drawButton(gameState.uiButtons.coolAnodes, gameState.anodeTemp >= 85 ? "#8a2c2c" : "#244d5c");

      // Glass Anode Thermal Bar
      const ax = 1110, ay = 340, aw = 26, ah = 150;
      const pct = Math.min(1, Math.max(0, gameState.anodeTemp / gameState.anodeCriticalTemp));
      ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(ax, ay, aw, ah);
      ctx.fillStyle = gameState.anodeTemp >= 85 ? PALETTE.danger : PALETTE.amber;
      ctx.fillRect(ax + 3, ay + ah * (1 - pct), aw - 6, ah * pct);
      ctx.strokeStyle = PALETTE.glassRim; ctx.lineWidth = 1.5; ctx.strokeRect(ax, ay, aw, ah);
      ctx.fillStyle = gameState.anodeTemp >= 85 ? PALETTE.danger : PALETTE.textMuted;
      ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("ANODE", ax + aw / 2, ay - 10);

      // Tutorial / Guidance Banner
      const msg = gameState.tutorialMessages[gameState.tutorialIndex] || "";
      if (msg) {
        ctx.fillStyle = PALETTE.panelBg;
        ctx.fillRect(20, CONFIG.LOGICAL_HEIGHT - 44, CONFIG.LOGICAL_WIDTH - 40, 30);
        ctx.fillStyle = PALETTE.amber;
        ctx.font = "13px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(msg, CONFIG.LOGICAL_WIDTH / 2, CONFIG.LOGICAL_HEIGHT - 29);
      }
    }

    function drawPlatformsAndCargos() {
      gameState.platforms.forEach(function (p) {
        ctx.save();
        ctx.translate(p.x + p.width / 2, p.y);
        ctx.rotate((p.slope * Math.PI) / 180);
        const safeGrade = Math.abs(p.slope) <= 12;
        ctx.fillStyle = PALETTE.steelLight;
        ctx.fillRect(-p.width / 2, 0, p.width, p.height);
        ctx.strokeStyle = safeGrade ? PALETTE.green : PALETTE.danger;
        ctx.lineWidth = 2;
        ctx.strokeRect(-p.width / 2, 0, p.width, p.height);
        ctx.restore();

        ctx.fillStyle = safeGrade ? PALETTE.green : PALETTE.danger;
        ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p.id + " GRADE: " + p.slope.toFixed(1) + "\u00B0", p.x + p.width / 2, p.y - 12);
      });

      gameState.cargos.forEach(function (c) {
        ctx.save();
        ctx.translate(c.x + c.width / 2, c.y + c.height / 2);
        ctx.rotate((c.tilt * Math.PI) / 180);
        ctx.fillStyle = c.tipped ? PALETTE.danger : PALETTE.amber;
        ctx.fillRect(-c.width / 2, -c.height / 2, c.width, c.height);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-c.width / 2, -c.height / 2, c.width, c.height);
        ctx.restore();
      });
    }

    function drawInclinometer() {
      const inc = gameState.inclinometer;
      const rad = (gameState.balanceAngle * Math.PI) / 180;
      const isSafe = Math.abs(gameState.balanceAngle) <= inc.safeAngle;

      ctx.fillStyle = PALETTE.steelDark; ctx.fillRect(inc.cx - 46, inc.cy + 14, 92, 56);
      ctx.strokeStyle = PALETTE.steelLight; ctx.lineWidth = 2; ctx.strokeRect(inc.cx - 46, inc.cy + 14, 92, 56);

      ctx.save();
      ctx.strokeStyle = "rgba(255, 154, 46, 0.25)"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(inc.cx, inc.cy, 88, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.strokeStyle = isSafe ? "rgba(74, 222, 128, 0.55)" : "rgba(248, 113, 113, 0.65)";
      ctx.beginPath(); ctx.arc(inc.cx, inc.cy, 88, Math.PI * 1.4, Math.PI * 1.6); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(inc.cx, inc.cy); ctx.rotate(rad);
      ctx.shadowColor = isSafe ? PALETTE.amber : PALETTE.danger; ctx.shadowBlur = 12;
      ctx.fillStyle = PALETTE.steelLight; ctx.fillRect(-inc.beamHalfLen, -7, inc.beamHalfLen * 2, 14);
      ctx.strokeStyle = isSafe ? PALETTE.amber : PALETTE.danger; ctx.lineWidth = 2;
      ctx.strokeRect(-inc.beamHalfLen, -7, inc.beamHalfLen * 2, 14);

      const bobX = gameState.plumbBobOffset * (inc.beamHalfLen - 18);
      ctx.fillStyle = PALETTE.amber; ctx.beginPath(); ctx.arc(bobX, 0, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = PALETTE.glassRim; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bobX, 13); ctx.lineTo(bobX, 46); ctx.stroke();
      ctx.fillStyle = PALETTE.tungsten;
      ctx.beginPath(); ctx.moveTo(bobX - 8, 46); ctx.lineTo(bobX + 8, 46); ctx.lineTo(bobX, 62); ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.fillStyle = PALETTE.amber; ctx.beginPath(); ctx.arc(inc.cx, inc.cy, 10, 0, Math.PI * 2); ctx.fill();
    }

    function drawHud() {
      const w = CONFIG.LOGICAL_WIDTH;
      ctx.fillStyle = PALETTE.panelBg; ctx.fillRect(20, 12, w - 40, 46);
      ctx.strokeStyle = PALETTE.steelLight; ctx.lineWidth = 1.5; ctx.strokeRect(20, 12, w - 40, 46);
      ctx.fillStyle = PALETTE.amber; ctx.font = "bold 15px 'Segoe UI', sans-serif";
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText("LEVEL " + gameState.currentLevel, 36, 35);
      ctx.fillStyle = gameState.timer <= 15 ? PALETTE.danger : PALETTE.text;
      ctx.fillText("TIMER: " + gameState.timer.toFixed(1) + "s", 145, 35);
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText("BALANCE: " + gameState.balanceAngle.toFixed(1) + "\u00B0", 290, 35);
      ctx.fillStyle = PALETTE.green;
      ctx.fillText("THROUGHPUT L/R: " + gameState.leftThroughput + " / " + gameState.rightThroughput, 465, 35);
      ctx.fillStyle = gameState.anodeTemp >= 85 ? PALETTE.danger : PALETTE.amber;
      ctx.fillText("ANODE TEMP: " + Math.round(gameState.anodeTemp) + "\u00B0C", 735, 35);
      gameState.uiButtons.mute.label = gameState.muted ? "MUTED" : "SOUND";
      drawButton(gameState.uiButtons.mute, gameState.muted ? "#4a3333" : "#244d5c");
      drawButton(gameState.uiButtons.pause, "#3b4252");
      drawButton(gameState.uiButtons.restart, "#6e2c2c");
      for (let bp = 0; bp < gameState.burstParticles.length; bp++) {
        const p = gameState.burstParticles[bp];
        ctx.fillStyle = "rgba(74, 222, 128, " + Math.max(0, p.life * 1.5) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
      }

      if (gameState.collisionFlash > 0) {
        ctx.fillStyle = "rgba(248, 113, 113, " + gameState.collisionFlash * 0.25 + ")";
        ctx.fillRect(0, 0, w, CONFIG.LOGICAL_HEIGHT);
      }
    }

    function drawMenu() {
      const cx = CONFIG.LOGICAL_WIDTH / 2;
      ctx.fillStyle = PALETTE.amber; ctx.font = "bold 46px 'Segoe UI', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(CONFIG.GAME_ID + ": " + CONFIG.GAME_TITLE, cx, 185);
      ctx.fillStyle = PALETTE.textMuted; ctx.font = "18px 'Segoe UI', sans-serif";
      ctx.fillText(CONFIG.SUBTITLE, cx, 236);
      drawButton(gameState.uiButtons.startGame, "#5c3614");
      drawButton(gameState.uiButtons.levelSelect, "#2c3442");
      drawButton(gameState.uiButtons.instructions, "#2c3442");
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "13px 'Segoe UI', sans-serif";
      ctx.fillText(
        "Controls: [A/D] Balance  |  [W/S] Grade  |  [Q/E] Chutes  |  [F] Cool Anode  |  [P] Pause  |  [R] Restart",
        cx,
        548
      );
    }

    function drawLevelSelect() {
      const cx = CONFIG.LOGICAL_WIDTH / 2;
      ctx.fillStyle = PALETTE.amber; ctx.font = "bold 34px 'Segoe UI', sans-serif";
      ctx.textAlign = "center"; ctx.fillText("SELECT LABORATORY STAGE", cx, 195);
      drawButton(gameState.uiButtons.lvl1Btn, "#5c3614");
      drawButton(gameState.uiButtons.lvl2Btn, "#423226");
      drawButton(gameState.uiButtons.backMenu);
    }

    function drawInstructions() {
      const cx = CONFIG.LOGICAL_WIDTH / 2;
      ctx.fillStyle = PALETTE.panelBg; ctx.fillRect(230, 105, 820, 445);
      ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2; ctx.strokeRect(230, 105, 820, 445);
      ctx.fillStyle = PALETTE.amber; ctx.font = "bold 30px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("LABORATORY CALIBRATION MANUAL", cx, 155);
      ctx.fillStyle = PALETTE.text; ctx.font = "16px 'Segoe UI', sans-serif";
      [
        "• Balance the tungsten-glow inclinometer plumb-bob to steady loads.",
        "• Grade steep switchbacks carefully to prevent cargo from tipping.",
        "• Distribute supply between the Left and Right output chutes.",
        "• Monitor glass anode temperatures and cool before overheating.",
        "• Controls: A/D or Left/Right (Balance), W/S (Grade), P (Pause), R (Restart)."
      ].forEach(function (l, i) { ctx.fillText(l, cx, 225 + i * 48); });
      drawButton(gameState.uiButtons.backMenu);
    }

    function drawModal(title, subtitle, btns, accent) {
      ctx.fillStyle = "rgba(10, 12, 16, 0.72)"; ctx.fillRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      ctx.fillStyle = PALETTE.panelBg; ctx.fillRect(390, 200, 500, 330);
      ctx.strokeStyle = accent || PALETTE.amber; ctx.lineWidth = 2.5; ctx.strokeRect(390, 200, 500, 330);
      ctx.fillStyle = accent || PALETTE.amber; ctx.font = "bold 30px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(title, CONFIG.LOGICAL_WIDTH / 2, 255);
      ctx.fillStyle = PALETTE.textMuted; ctx.font = "15px 'Segoe UI', sans-serif";
      ctx.fillText(subtitle, CONFIG.LOGICAL_WIDTH / 2, 295);
      btns.forEach(function (b) { drawButton(b); });
    }

    function render() {
      drawLabEnvironment();
      if (gameState.gameStatus === GAME_STATUS.MENU) drawMenu();
      else if (gameState.gameStatus === GAME_STATUS.LEVEL_SELECT) drawLevelSelect();
      else if (gameState.gameStatus === GAME_STATUS.INSTRUCTIONS) drawInstructions();
      else {
        drawChutes();
        drawPlatformsAndCargos();
        drawInclinometer();
        drawHud();
        if (gameState.gameStatus === GAME_STATUS.PAUSED) {
          drawModal("SIMULATION PAUSED", "Timer: " + gameState.timer.toFixed(1) + "s", [gameState.uiButtons.resume, gameState.uiButtons.pauseRestart, gameState.uiButtons.pauseMenu], PALETTE.amber);
        } else if (gameState.gameStatus === GAME_STATUS.WON) {
          const btnsWon = gameState.currentLevel < 2
            ? [gameState.uiButtons.nextLevel, gameState.uiButtons.pauseRestart, gameState.uiButtons.pauseMenu]
            : [gameState.uiButtons.pauseRestart, gameState.uiButtons.pauseMenu];
          const winTitle = gameState.currentLevel === 2 ? "ALL LABORATORIES CALIBRATED!" : "CALIBRATION COMPLETE!";
          drawModal(winTitle, "Level " + gameState.currentLevel + " Score: " + (gameState.score || 0) + "  |  Chutes: " + gameState.leftThroughput + "/" + gameState.rightThroughput, btnsWon, PALETTE.green);
        } else if (gameState.gameStatus === GAME_STATUS.LOST) {
          drawModal("CALIBRATION FAILED", gameState.failureReason, [gameState.uiButtons.pauseRestart, gameState.uiButtons.pauseMenu], PALETTE.danger);
        }
      }
    }

    let lastTimestamp = 0;
    function frameLoop(timestamp) {
      if (lastTimestamp === 0) lastTimestamp = timestamp;
      const rawDt = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DT);
      update(dt);
      render();
      global.requestAnimationFrame(frameLoop);
    }

    global.addEventListener("resize", handleResize);
    handleResize();
    global.requestAnimationFrame(frameLoop);

    return {
      CONFIG: CONFIG, GAME_STATUS: GAME_STATUS, gameState: gameState,
      startLevel: startLevel, update: update, render: render,
      _testClick: function (x, y) { mouse.x = x; mouse.y = y; mouse.justPressed = true; }
    };
  }

  function init() {
    const canvas = document.getElementById("game-canvas");
    const stageContainer = document.getElementById("stage-container");
    if (!canvas || !stageContainer) throw new Error("Required canvas or stage container element not found.");
    global.FilamentInclinometer = createRuntime(canvas, stageContainer);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
