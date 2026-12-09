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
