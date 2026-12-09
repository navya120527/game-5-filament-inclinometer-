/**
 * G1258: Filament Inclinometer — Full Game Verification Suite (Phase 18)
 */
"use strict";

const noop = function () {};
const mockGrad = { addColorStop: noop };
const mockCtx = {
  fillRect: noop, strokeRect: noop, fillText: noop, setTransform: noop,
  beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, fill: noop, stroke: noop,
  save: noop, restore: noop, translate: noop, rotate: noop, createRadialGradient: function () { return mockGrad; }
};
const listeners = {};
const mockCanvas = {
  width: 1280, height: 720, style: {},
  getContext: function () { return mockCtx; },
  addEventListener: function (ev, fn) { listeners["c_" + ev] = fn; },
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 1280, height: 720 }; }
};
global.window = global;
global.innerWidth = 1440;
global.innerHeight = 900;
global.devicePixelRatio = 1;
global.requestAnimationFrame = function () { return 1; };
global.addEventListener = function (ev, fn) { listeners["w_" + ev] = fn; };
global.document = {
  readyState: "interactive",
  getElementById: function (id) { return id === "game-canvas" ? mockCanvas : id === "stage-container" ? { style: {} } : null; },
  addEventListener: noop
};

require("./script.js");
const rt = global.FilamentInclinometer;
const assert = function (cond, msg) { if (!cond) throw new Error("TEST FAILED: " + msg); };

// 1. Menu, Level Select & Instructions
assert(rt.gameState.gameStatus === "menu", "Starts on menu");
rt._testClick(600, 415); rt.update(0.016);
assert(rt.gameState.gameStatus === "levelSelect", "Level select opens");
rt._testClick(600, 605); rt.update(0.016);
assert(rt.gameState.gameStatus === "menu", "Back to menu");
rt._testClick(600, 475); rt.update(0.016);
assert(rt.gameState.gameStatus === "instructions", "Instructions screen opens");
rt._testClick(600, 605); rt.update(0.016);

// 2. Level 1 Systems
rt.startLevel(1);
for (let i = 0; i < 15; i++) rt.update(0.05);
assert(rt.gameState.cargos[0].grounded, "L1 cargo grounded");

listeners.w_keydown({ code: "KeyD", preventDefault: noop });
for (let i = 0; i < 8; i++) rt.update(0.05);
listeners.w_keyup({ code: "KeyD" });
assert(rt.gameState.plumbBobOffset > 0.2, "Plumb-bob responds to KeyD");

listeners.w_keydown({ code: "KeyW", preventDefault: noop });
for (let i = 0; i < 4; i++) rt.update(0.05);
listeners.w_keyup({ code: "KeyW" });
assert(rt.gameState.platforms[0].slope !== 7, "Switchback slope grading works");

// Mute toggle
rt._testClick(1000, 32); rt.update(0.016);
assert(rt.gameState.muted === true, "Mute toggle works");

// Pause, Resume & Restart
rt._testClick(1100, 32); rt.update(0.016);
assert(rt.gameState.gameStatus === "paused", "Pause works");
rt._testClick(600, 350); rt.update(0.016);
assert(rt.gameState.gameStatus === "playing", "Resume works");
rt._testClick(1200, 32); rt.update(0.016);
assert(rt.gameState.timer === 90 && rt.gameState.leftThroughput === 0, "Restart resets L1");

// L1 Win & Loss
rt.gameState.leftThroughput = 2;
rt.gameState.rightThroughput = 2;
rt.update(0.05);
assert(rt.gameState.gameStatus === "won", "L1 win triggers");

rt.startLevel(1);
rt.gameState.anodeTemp = 116;
rt.update(0.05);
assert(rt.gameState.gameStatus === "lost", "Anode overheating triggers loss");

// 3. Level 2 Split-Lane, Chute Imbalance, Stability & Win
rt.startLevel(2);
assert(rt.gameState.timer === 65 && rt.gameState.inclinometer.safeAngle === 9, "L2 stricter limits");
for (let i = 0; i < 12; i++) rt.update(0.05);
assert(rt.gameState.cargos[0].grounded && rt.gameState.cargos[1].grounded, "L2 both cargos grounded");

rt._testClick(100, 580); rt.update(0.016);
assert(rt.gameState.activeLane === 1, "L2 lane toggle button works");

rt.gameState.leftThroughput = 3;
rt.gameState.rightThroughput = 3;
rt.gameState.stability = 88;
rt.update(0.05);
assert(rt.gameState.gameStatus === "won" && rt.gameState.score > 0, "L2 win & score verified");

rt.render();
console.log("ALL PHASE 18 FULL GAME TESTS PASSED!");
