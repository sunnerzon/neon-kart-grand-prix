// Live rankings by track progress, plus the gap-to-leader in seconds that the
// standings panel shows (sample distance converted at pack pace).
'use strict';

function updateRanks() {
  const sorted = [...karts].sort((a, b) =>
    (a.finished && b.finished) ? a.finishTime - b.finishTime : b.progress - a.progress);
  sorted.forEach((k, i) => k.rank = i + 1);
  return sorted;
}

// Seconds behind the leader (0 for the leader), from progress samples.
function gapToLeader(k, leader) {
  if (k === leader) return 0;
  const metres = (leader.progress - k.progress) / Track.N * Track.LENGTH;
  return Math.max(0, metres / (MAX_SPEED * 0.86));
}
