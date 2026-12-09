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
