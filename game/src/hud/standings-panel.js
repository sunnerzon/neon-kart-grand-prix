// Standings tower: all 8 racers with livery dots and gap-to-leader seconds.
'use strict';

function drawStandings() {
  const sorted = updateRanks();
  const leader = sorted[0];
  hudBox(18, 132, 226, 8 * 26 + 38);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#bdb4ff'; g.font = '800 14px "Trebuchet MS", sans-serif';
  g.fillText('STANDINGS · GAP', 34, 156);
  sorted.forEach((k, i) => {
    const y = 182 + i * 26;
    if (k.isPlayer) {
      g.fillStyle = 'rgba(255,225,77,0.18)';
      g.beginPath(); g.roundRect(26, y - 18, 210, 24, 7); g.fill();
    }
    g.fillStyle = k.body;
    g.beginPath(); g.arc(44, y - 5, 8, 0, 6.283); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = k.isPlayer ? '#ffe14d' : '#e8e4ff';
    g.font = '800 17px "Trebuchet MS", sans-serif';
    g.fillText((i + 1) + '. ' + k.name + (k.finished ? ' 🏁' : ''), 60, y);
    g.textAlign = 'right';
    g.fillStyle = i === 0 ? '#1fbf75' : '#bdb4ff';
    g.font = '700 15px "Trebuchet MS", sans-serif';
    g.fillText(i === 0 ? 'LEADER' : '+' + gapToLeader(k, leader).toFixed(1) + 's', 232, y);
    g.textAlign = 'left';
  });
}
