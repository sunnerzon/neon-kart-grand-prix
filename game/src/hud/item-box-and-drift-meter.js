// Item box (roulette spin, landed icon, COMEBACK ITEM tag) stacked over the
// DRIFT meter that fills while sliding and flashes READY at payout charge.
'use strict';

function drawItemBoxAndDrift(p, now) {
  const x = 18, y = H - 176, w = 344, h = 158;
  hudBox(x, y, w, h);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#bdb4ff'; g.font = '800 15px "Trebuchet MS", sans-serif';
  g.fillText(p.rouletteT > 0 ? 'ITEM ROULETTE…' : 'ITEM  [SPACE]', x + 18, y + 28);

  if (p.rouletteT > 0) {
    drawSprite(rouletteIcon(p, now), x + 52, y + 72, 62);
    g.fillStyle = '#ffffff'; g.font = '900 24px "Trebuchet MS", sans-serif';
    g.fillText('? ? ?', x + 96, y + 82);
  } else if (p.item) {
    const pulse = 1 + Math.sin(now * 6) * 0.05;
    drawSprite(ITEM_ICON[p.item], x + 52, y + 72, 64 * pulse);
    g.fillStyle = '#ffffff'; g.font = '900 23px "Trebuchet MS", sans-serif';
    g.fillText(ITEM_LABEL[p.item], x + 96, y + 66);
    if (p.comeback) {
      g.fillStyle = '#ff7ac8'; g.font = '900 17px "Trebuchet MS", sans-serif';
      g.fillText('★ COMEBACK ITEM', x + 96, y + 92);
    } else {
      g.fillStyle = '#bdb4ff'; g.font = '700 16px "Trebuchet MS", sans-serif';
      g.fillText('press SPACE to fire', x + 96, y + 92);
    }
  } else {
    drawSprite('crate', x + 52, y + 72, 56, -Math.PI / 2, 0.55);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '700 19px "Trebuchet MS", sans-serif';
    g.fillText('drive through a ? crate', x + 96, y + 80);
  }
  if (p.shieldT > 0) {
    g.fillStyle = '#4de8ff'; g.font = '800 16px "Trebuchet MS", sans-serif';
    g.fillText('BUBBLE SHIELD ' + p.shieldT.toFixed(0) + 's', x + 196, y + 28);
  }

  // Drift meter.
  const mx = x + 18, my = y + 116, mw = w - 36;
  g.fillStyle = '#bdb4ff'; g.font = '800 15px "Trebuchet MS", sans-serif';
  g.fillText('DRIFT BOOST  [SHIFT]', mx, my - 6);
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.beginPath(); g.roundRect(mx, my, mw, 18, 9); g.fill();
  const charge = clamp(p.driftCharge, 0, 1);
  if (charge > 0.01) {
    g.fillStyle = charge >= 0.35 ? '#4de8ff' : '#7a2bd6';
    g.beginPath(); g.roundRect(mx, my, mw * charge, 18, 9); g.fill();
  }
  // Payout threshold tick at 35%.
  g.fillStyle = '#ffffff';
  g.fillRect(mx + mw * 0.35 - 1, my - 3, 3, 24);
  if (charge >= 0.35) {
    g.fillStyle = '#20103a'; g.font = '900 14px "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.fillText('RELEASE FOR BOOST!', mx + mw / 2, my + 14);
    g.textAlign = 'left';
  }
}
