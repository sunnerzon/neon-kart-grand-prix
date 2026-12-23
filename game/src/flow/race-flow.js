// Race flow: countdown start and the finish — podium, full results table with
// gaps, and the player's drift/item/shortcut stats.
'use strict';

const titleEl = document.getElementById('title');
const resultsEl = document.getElementById('results');

function startRace() {
  Sfx.unlock();
  resetRace();
  titleEl.classList.add('hidden');
  resultsEl.classList.add('hidden');
  state = 'countdown';
  countdownT = 3.6; lastBeep = 9;
}

function finishRace() {
  state = 'finished';
  Sfx.fanfare();
  Sfx.engine(0, false);
  // Project unfinished rivals' times from their remaining distance.
  for (const k of karts) {
    if (!k.finished) {
      const remain = (LAPS * Track.N - k.progress) / Track.N * Track.LENGTH;
      k.finishTime = raceTime + remain / (MAX_SPEED * k.skill * 0.82);
      k.projected = true;
    }
  }
  const sorted = [...karts].sort((a, b) => a.finishTime - b.finishTime);
  const p = karts[0];
  const place = sorted.indexOf(p) + 1;
  const headline = place === 1 ? '🏆 YOU WIN AURORAVELOCITY!'
    : place <= 3 ? '🏁 PODIUM FINISH — ' + ORDINAL[place - 1] + '!'
    : '🏁 FINISHED ' + ORDINAL[place - 1];
  const podium = sorted.slice(0, 3).map((k, i) =>
    `<div class="podium-step p${i + 1}"><div class="podium-kart" style="color:${k.body}">●</div>` +
    `<div>${['🥇', '🥈', '🥉'][i]} ${k.name}</div><div class="podium-time">${fmtTime(k.finishTime)}</div></div>`
  ).join('');
  let rows = '';
  sorted.forEach((k, i) => {
    const gap = i === 0 ? '—' : '+' + (k.finishTime - sorted[0].finishTime).toFixed(1) + 's';
    rows += `<tr class="${k.isPlayer ? 'me' : ''}"><td>${ORDINAL[i]}</td>` +
      `<td><span style="color:${k.body}">●</span> ${k.name}</td>` +
      `<td>${fmtTime(k.finishTime)}${k.projected ? ' *' : ''}</td><td>${gap}</td></tr>`;
  });
  resultsEl.innerHTML =
    `<h2>${headline}</h2>` +
    `<div class="podium">${podium}</div>` +
    `<p class="tag">Your time ${fmtTime(p.finishTime)} · best lap ${fmtTime(playerBestLap)}` +
    ` · drift boosts ${stats.driftBoosts} · items fired ${stats.itemsUsed}` +
    ` · shortcut taken ${stats.shortcutUses}× · * projected</p>` +
    `<table>${rows}</table>` +
    `<button id="againBtn" class="big">↻ RACE AGAIN</button>`;
  resultsEl.classList.remove('hidden');
  document.getElementById('againBtn').addEventListener('click', startRace);
  for (let i = 0; i < 5; i++) {
    setTimeout(() => burst(p.x + (Math.random() - 0.5) * 300, p.y - 120 - Math.random() * 120,
      ['#ffe14d', '#4de8ff', '#ff7ac8', '#1fbf75'][i % 4], 26), i * 220);
  }
}
