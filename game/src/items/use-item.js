// Firing an item: Starfruit Boost (longer as a comeback item), Banana Peel
// dropped behind you, Bubble Shield that eats exactly one peel.
'use strict';

function useItem(k) {
  if (!k.item || k.finished) return;
  const item = k.item; k.item = null;
  if (k.isPlayer) stats.itemsUsed++;
  if (item === 'boost') {
    k.boostT = k.comeback ? 2.3 : 1.7;
    if (k.isPlayer) { Sfx.boost(); addFloater(k.x, k.y - 64, 'STARFRUIT BOOST!', '#ffe14d'); }
  } else if (item === 'shield') {
    k.shieldT = 7;
    if (k.isPlayer) { Sfx.shield(); addFloater(k.x, k.y - 64, 'BUBBLE SHIELD UP', '#4de8ff'); }
  } else if (item === 'banana') {
    bananas.push({
      x: k.x - Math.cos(k.angle) * 58, y: k.y - Math.sin(k.angle) * 58,
      owner: k.i, age: 0, rot: rnd() * 6.283,
    });
    if (k.isPlayer) addFloater(k.x, k.y - 64, 'BANANA PEEL DROPPED', '#ffd166');
  }
  k.comeback = false;
}
