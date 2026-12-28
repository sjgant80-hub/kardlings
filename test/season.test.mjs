// season.test.mjs — a month is a season: its rivals come from its name, ranked results move you by the arena's own rule,
// half of what you gained is carried over, and one deal a day is the same for everyone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RIVALS, SETS, seasonOf, dailyOf, rivalsOf, carried, ladderOf } from '../src/season.mjs';
import { expected, K, RATING } from '../src/arena.mjs';

const S = '2026-12', rivals = rivalsOf(S), beat = (k, won = true, season = S) => ({ season, rival: rivalsOf(season)[k].id, won });

test('a season is the month of a moment, a daily deal its day; text that is no date is neither', () => {
  assert.equal(seasonOf('2026-12-28T10:00:00Z'), '2026-12'); assert.equal(dailyOf('2026-12-28T10:00:00Z').words, 'daily/2026-12-28'); for (const bad of ['', 'yesterday', null, undefined, 5, '26-12-28']) { assert.equal(seasonOf(bad), null); assert.equal(dailyOf(bad), null); } assert.equal(dailyOf('2026-12'), null);
  const days = Array.from({ length: 28 }, (_, d) => dailyOf('2026-11-' + String(d + 1).padStart(2, '0'))); assert.deepEqual([...new Set(days.map((d) => d.set))].sort(), [...SETS].sort()); assert.ok(days.every((d) => d.level === 'sharp')); assert.deepEqual(dailyOf('2026-12-28'), dailyOf('2026-12-28T23:59:59Z'));
});

test('fifteen rivals, dealt from the season: rising ratings, five of each level, the last three with the edge', () => {
  assert.equal(rivals.length, RIVALS); assert.deepEqual(rivals, rivalsOf(S)); assert.notDeepEqual(rivals.map((v) => v.name), rivalsOf('2027-01').map((v) => v.name)); assert.equal(new Set(rivals.map((v) => v.name)).size, 15);
  assert.deepEqual(rivals.map((v) => v.level), [...Array(5).fill('rookie'), ...Array(5).fill('regular'), ...Array(5).fill('sharp')]); assert.deepEqual(rivals.map((v) => v.edge), [...Array(12).fill(false), ...Array(3).fill(true)]);
  for (const s of ['a', 'b', 'c', S]) rivalsOf(s).forEach((v, k, all) => { assert.ok(v.rating >= 800 + k * 45 && v.rating < 840 + k * 45); assert.ok(!k || all[k - 1].rating < v.rating); assert.ok(SETS.includes(v.set)); assert.equal(v.id, s + '/' + k); });
  assert.ok(new Set(['a', 'b', 'c'].flatMap((s) => rivalsOf(s).map((v) => v.rating % 45))).size > 12); assert.ok(new Set(rivals.map((v) => v.set)).size > 2);
});

test('a ranked match moves you by K times your score less the score expected of you', () => {
  const move = (won) => ladderOf([beat(7, won)], S), e = expected(RATING, rivals[7].rating); assert.equal(move(true).rating, RATING + Math.round((K * (1e6 - e)) / 1e6)); assert.equal(move(false).rating, RATING + Math.round((K * (0 - e)) / 1e6)); assert.equal(move(null).rating, RATING + Math.round((K * (5e5 - e)) / 1e6));
  const l = ladderOf([beat(0), beat(1), beat(2, false), beat(3), beat(4)], S); assert.deepEqual([l.played, l.won, l.streak, l.skipped], [5, 4, 2, 0]); assert.equal(ladderOf([beat(0), beat(1, null)], S).streak, 0, 'a tie ends a streak'); assert.equal(ladderOf([beat(0), beat(1, null)], S).won, 1);
  const up = ladderOf([beat(9), beat(9), beat(14, false), beat(0, false)], S); assert.ok(up.best > up.rating); assert.equal(up.best, ladderOf([beat(9), beat(9)], S).rating);
});

test('the table: you among the rivals, highest first, ahead of a rival you are level with; the next rival is the nearest you have not just played', () => {
  const l = ladderOf([], S); assert.deepEqual([l.season, l.rating, l.best, l.played], [S, 1000, 1000, 0]); assert.equal(l.table.length, 16); assert.deepEqual(l.table.map((v) => v.rating), l.table.map((v) => v.rating).sort((a, b) => b - a)); assert.equal(l.table[l.place - 1].you, true); assert.equal(l.table[l.place - 1].name, 'You');
  assert.equal(l.place, rivals.filter((v) => v.rating > 1000).length + 1); const near = (r, not) => rivals.filter((v) => v.id !== not).sort((a, b) => Math.abs(a.rating - r) - Math.abs(b.rating - r))[0]; assert.equal(l.next.id, near(1000).id);
  const k = rivals.findIndex((v) => v.id === l.next.id), m = ladderOf([beat(k)], S); assert.notEqual(m.next.id, l.next.id); assert.equal(m.next.id, near(m.rating, l.next.id).id); assert.equal(ladderOf([beat(k), beat(0)], S).next.id, near(ladderOf([beat(k), beat(0)], S).rating, rivals[0].id).id);
  let level = null; for (let y = 2000; y < 2600 && !level; y++) { const s = y + '-01', at = rivalsOf(s); if (at.some((v) => v.rating === 1000)) level = ladderOf([], s); } assert.equal(level.table[level.place - 1].you, true); assert.equal(level.table[level.place].rating, 1000, 'level with a rival, you stand first');
});

test('two rivals as near as each other: the lower one is next', () => {
  let seen = 0;
  for (let y = 2000; y < 2400 && seen < 5; y++) for (const k of [0, 5, 9, 14]) for (const won of [true, false]) {
    const s = y + '-01', all = rivalsOf(s), l = ladderOf([beat(k, won, s)], s), open = all.filter((v) => v.id !== all[k].id), far = open.map((v) => Math.abs(v.rating - l.rating)), near = open.filter((v, i) => far[i] === Math.min(...far));
    assert.ok(near.includes(open.find((v) => v.id === l.next.id))); if (near.length === 2) { seen++; assert.equal(l.next.id, near[0].id); }
  }
  assert.ok(seen >= 5, String(seen));
});

test('when the month turns, half of what you gained or lost is carried over, and the count starts again', () => {
  assert.deepEqual([carried(1000), carried(1200), carried(900)], [1000, 1100, 950]); const dec = ladderOf([beat(9), beat(10)], S), jan = ladderOf([beat(9), beat(10)], '2027-01');
  assert.deepEqual([jan.rating, jan.played, jan.won, jan.streak, jan.best], [carried(dec.rating), 0, 0, 0, carried(dec.rating)]); const back = ladderOf([beat(9), beat(10), beat(3, true, '2027-01')], '2027-01'); assert.equal(back.played, 1); assert.ok(back.rating > jan.rating);
});

test('a result that is not one is left out and counted; junk lists read as none', () => {
  const l = ladderOf([null, 4, {}, { season: S, rival: 'x', won: true }, { season: 5, rival: rivals[0].id }, beat(0)], S); assert.equal(l.skipped, 5); assert.equal(l.played, 1); for (const bad of [null, undefined, 'x', {}]) assert.equal(ladderOf(bad, S).played, 0);
});
