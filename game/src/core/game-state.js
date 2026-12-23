// Mutable race state shared by every system (classic scripts, one global scope).
'use strict';

const cv = document.getElementById('game');
const g = cv.getContext('2d');

let state = 'title';            // title | countdown | racing | paused | finished
let karts = [], crates = [], pads = [], bananas = [], particles = [], floaters = [];
let raceTime = 0, countdownT = 0, lastBeep = 9;
let camX = 0, camY = 0, camZoom = 0.95;
let playerLapStart = 0, playerBestLap = Infinity, shake = 0;
const keys = {};
let aiDrivesPlayer = false;     // test hook / staged finish: AI drives YOU too
// Player race stats shown on the results panel.
let stats = { driftBoosts: 0, itemsUsed: 0, shortcutUses: 0 };
