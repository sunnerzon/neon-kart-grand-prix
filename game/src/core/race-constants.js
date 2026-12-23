// AURORAVELOCITY — shared race constants: field, items, kart liveries.
// 8 racers · 3 laps · 3 items · 12 boost pads · 1 dirt shortcut.
'use strict';

const W = 1280, H = 720;
const LAPS = 3;
const MAX_SPEED = 430;                    // world units / second on asphalt
const ITEMS = ['boost', 'banana', 'shield'];
const ITEM_LABEL = {
  boost: 'STARFRUIT BOOST',
  banana: 'BANANA PEEL',
  shield: 'BUBBLE SHIELD',
};
const ITEM_ICON = { boost: 'starfruit', banana: 'banana', shield: 'shield' };
const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

// One AI-generated kart sprite, hue-shifted into eight liveries (assets/).
const RACERS = [
  { name: 'YOU',     sprite: 'kart-red',    body: '#ff4757', skill: 1.0 },
  { name: 'VEX',     sprite: 'kart-purple', body: '#8b3dff', skill: 0.993 },
  { name: 'MIRA',    sprite: 'kart-pink',   body: '#ff4fa3', skill: 0.984 },
  { name: 'ORION',   sprite: 'kart-blue',   body: '#2277ff', skill: 0.974 },
  { name: 'JUNIPER', sprite: 'kart-green',  body: '#1fbf75', skill: 0.955 },
  { name: 'BLAZE',   sprite: 'kart-orange', body: '#ff7a1a', skill: 0.945 },
  { name: 'NOVA',    sprite: 'kart-silver', body: '#e8e4ff', skill: 0.935 },
  { name: 'PEPPER',  sprite: 'kart-yellow', body: '#ffd166', skill: 0.925 },
];
