// Item roulette with comeback weighting: driving through a ? crate spins the
// roulette for ~0.9s. Leaders draw peels/shields; racers in 6th-8th mostly
// draw the Starfruit Boost and get the COMEBACK ITEM tag (and a longer boost).
'use strict';

function rollItem(k) {
  const roll = rnd();
  k.comeback = k.rank >= 6;
  if (k.rank >= 6) return roll < 0.62 ? 'boost' : roll < 0.84 ? 'shield' : 'banana';
  if (k.rank <= 2) return roll < 0.45 ? 'banana' : roll < 0.8 ? 'shield' : 'boost';
  return ITEMS[Math.floor(rnd() * 3)];
}

function startRoulette(k) {
  k.pendingItem = rollItem(k);
  k.rouletteT = 0.9;
  if (k.isPlayer) Sfx.pickup();
}

// Ticked every world step; lands the item and announces it for the player.
function stepRoulette(k, dt) {
  if (k.rouletteT <= 0) return;
  const before = k.rouletteT;
  k.rouletteT -= dt;
  if (k.isPlayer && Math.floor(before * 9) !== Math.floor(Math.max(0, k.rouletteT) * 9)) {
    Sfx.roulette();
  }
  if (k.rouletteT <= 0 && k.pendingItem) {
    k.item = k.pendingItem;
    k.pendingItem = null;
    if (k.isPlayer) {
      addFloater(k.x, k.y - 72,
        (k.comeback ? 'COMEBACK ITEM: ' : '') + ITEM_LABEL[k.item],
        k.comeback ? '#ff7ac8' : '#ffffff');
    }
  }
}

// Icon the roulette is flashing right now (cycles while it spins).
function rouletteIcon(k, now) {
  const n = Math.floor(now * 9) % 3;
  return ITEM_ICON[ITEMS[n]];
}
