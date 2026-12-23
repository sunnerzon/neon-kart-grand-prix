// HUD core panels: position + lap, race clock with sector and best lap, speed.
'use strict';

function hudBox(x, y, w, h) {
  g.fillStyle = 'rgba(13,10,40,0.80)';
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(111,92,255,0.9)'; g.lineWidth = 2; g.stroke();
}

function drawPositionLap(p) {
  hudBox(18, 16, 246, 104);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffe14d'; g.font = 'italic 900 56px "Trebuchet MS", sans-serif';
  g.fillText(ORDINAL[p.rank - 1], 36, 74);
  g.fillStyle = '#bdb4ff'; g.font = '700 17px "Trebuchet MS", sans-serif';
  g.fillText('/ 8 racers', 156, 74);
  g.fillStyle = '#ffffff'; g.font = '800 26px "Trebuchet MS", sans-serif';
  g.fillText('LAP ' + clamp(p.lap, 1, LAPS) + '/' + LAPS, 36, 108);
}

function drawRaceClock(p) {
  hudBox(W / 2 - 168, 16, 336, 66);
  const sector = p.progress < 0 ? 1
    : 1 + Math.floor((p.progress % Track.N) / Track.N * 3);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffffff'; g.font = '800 30px "Trebuchet MS", sans-serif';
  g.fillText(fmtTime(raceTime), W / 2 - 62, 52);
  g.fillStyle = '#bdb4ff'; g.font = '700 16px "Trebuchet MS", sans-serif';
  g.fillText('BEST LAP ' + fmtTime(playerBestLap), W / 2 - 62, 74);
  g.fillStyle = '#4de8ff'; g.font = '900 21px "Trebuchet MS", sans-serif';
  g.fillText('SECTOR ' + sector + '/3', W / 2 + 96, 52);
  g.fillStyle = '#bdb4ff'; g.font = '700 15px "Trebuchet MS", sans-serif';
  g.fillText(p.onDirt ? 'ON THE DIRT!' : p.offroad ? 'OFFROAD!' : 'AURORA BAY', W / 2 + 96, 74);
}

function drawSpeedometer(p) {
  const kmh = Math.round(Math.abs(p.speed) * 0.42);
  hudBox(W - 196, H - 118, 178, 100);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = p.boostT > 0 ? '#ffe14d' : '#ffffff';
  g.font = 'italic 900 54px "Trebuchet MS", sans-serif';
  g.fillText(String(kmh), W - 107, H - 58);
  g.fillStyle = '#bdb4ff'; g.font = '800 16px "Trebuchet MS", sans-serif';
  g.fillText(p.boostT > 0 ? 'km/h  BOOST!' : 'km/h', W - 107, H - 32);
}
