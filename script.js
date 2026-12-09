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

