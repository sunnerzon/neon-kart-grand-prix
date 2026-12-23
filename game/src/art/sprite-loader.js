// AI-generated sprite art (game/assets/): terrain, 8 kart liveries, item icons,
// trackside decor. Everything visible is generated imagery; code only moves it.
'use strict';

const SPRITES = {};
let spritesLoaded = 0;
const SPRITE_NAMES = [
  'terrain', 'kart-red', 'kart-purple', 'kart-pink', 'kart-blue', 'kart-green',
  'kart-orange', 'kart-silver', 'kart-yellow', 'crate', 'banana', 'shield',
  'starfruit', 'boost-pad', 'tree', 'pine', 'tires', 'pennants',
];
for (const name of SPRITE_NAMES) {
  const img = new Image();
  img.onload = () => { spritesLoaded++; };
  img.src = 'assets/' + name + (name === 'terrain' ? '.jpg' : '.png');
  SPRITES[name] = img;
}
const spritesReady = () => spritesLoaded >= SPRITE_NAMES.length;

// Draw a sprite centred at (x,y), fitted into a box of `size` (longest side),
// rotated so sprite-up points along `angle` (kart noses / pad chevrons point up).
function drawSprite(name, x, y, size, angle = -Math.PI / 2, alpha = 1) {
  const img = SPRITES[name];
  if (!img || !img.complete || !img.naturalWidth) return false;
  const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  g.save();
  g.translate(x, y);
  g.rotate(angle + Math.PI / 2);
  g.globalAlpha = alpha;
  g.drawImage(img, -w / 2, -h / 2, w, h);
  g.restore();
  return true;
}
