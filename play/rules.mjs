// v1 links are permanent. This is the Java Random algorithm used by Android's Innings.
const mask = (1n << 48n) - 1n;
const multiplier = 0x5deece66dn;
const stride = 0x9e3779b97f4a7c15n;
export const legalCard = /^[W01246]{6}$/;
export function delivery(seed, index) {
  const mixed = BigInt('0x' + seed) ^ (BigInt(index + 1) * stride);
  let state = (mixed ^ multiplier) & mask;
  const advance = bits => {
    state = (state * multiplier + 11n) & mask;
    return Number(state >> BigInt(48 - bits));
  };
  let sample, remainder;
  do {
    sample = advance(31);
    remainder = sample % 590;
  } while (sample - remainder + 589 > 2147483647);
  state = (mixed ^ 7649n ^ multiplier) & mask;
  return {arrival: 1540 + remainder, bend: advance(24) / 8388608 - 1};
}
export function judge(aim, error) {
  const dt = Math.abs(Math.trunc(error));
  if (dt > 260) return '0';
  const x = Math.fround(aim);
  if (x > Math.fround(.56)) return 'W';
  if (x < Math.fround(-.39) && dt <= 135) return '6';
  if (x >= Math.fround(-.39) && x < Math.fround(.04) && dt <= 195) return '4';
  if (x >= Math.fround(.04) && x <= Math.fround(.56)) return '2';
  return '1';
}
export function dailySeed(now = Date.now()) {
  return Math.floor(now / 86400000).toString(16).padStart(16, '0');
}
export function readChallenge(hash) {
  if (!hash) return {seed: dailySeed(), target: null};
  const match = /^#v1\/([0-9a-f]{16})\/([W01246]{6})$/.exec(hash);
  return match ? {seed: match[1], target: match[2]} : null;
}
export function score(card) {
  let runs = 0, wickets = 0;
  for (const ball of card) {
    if (ball === 'W') wickets++;
    else runs += Number(ball);
  }
  return {runs, wickets};
}
export function compare(a, b) {
  return a.runs - b.runs || b.wickets - a.wickets;
}
export function lastBall(card, target) {
  if (!target) return 'Last ball · can you hit the tank for six?';
  const current = score(card), goal = score(target);
  if (current.runs > goal.runs) return 'Already ahead · finish in style';
  let tie = '';
  for (const shot of [0, 1, 2, 4, 6]) {
    const order = compare({runs: current.runs + shot, wickets: current.wickets}, goal);
    if (!order) tie = shot ? shot + ' to tie' : 'Level on runs and wickets';
    if (order > 0) {
      if (!shot) return 'Ahead on wickets · protect your lead';
      return (tie ? tie + ' · ' : '') + shot + ' to win';
    }
  }
  return tie ? tie + ' on the last ball' : 'Last ball · finish with a boundary';
}
