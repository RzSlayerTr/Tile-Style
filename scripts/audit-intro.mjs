import { LEVELS } from '../src/game/catalog.ts';
import { buildBlockedSet, buildHoleSet, createInitialGrid, createInitialStones, findMatches, findValidMove } from '../src/game/matchEngine.ts';

function seeded(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; };
}

const samples = 100;
let failures = 0;
for (const level of LEVELS.slice(0, 10)) {
  let noMoves = 0;
  let preMatches = 0;
  const blocked = buildBlockedSet(buildHoleSet(level), createInitialStones(level));
  for (let i = 1; i <= samples; i++) {
    const grid = createInitialGrid(level, seeded(level.id * 10000 + i));
    if (findMatches(grid).length) preMatches++;
    if (!findValidMove(grid, blocked)) noMoves++;
  }
  failures += noMoves + preMatches;
  console.log(`Level ${level.id}: ${samples} starts, ${noMoves} without moves, ${preMatches} with initial matches`);
}
if (failures) process.exitCode = 1;
