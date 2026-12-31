import { createSim } from "../pong/sim.js";
import { createYAxisTracker } from "../policies/y-axis-tracker.js";

const GAMES = 100;
const MAX_STEPS = 60 * 60 * 10;

function playGame(seed) {
  const sim = createSim();
  const left = createYAxisTracker("left");
  const right = createYAxisTracker("right");
  let obs = sim.reset(seed);

  for (let i = 0; i < MAX_STEPS && !obs.done; i++) {
    obs = sim.step(left.act(obs), right.act(obs));
  }

  if (!obs.done) {
    throw new Error(
      `Game seed=${seed} did not finish after ${MAX_STEPS} steps (score ${obs.score.left}-${obs.score.right})`,
    );
  }
  return obs;
}

let leftWins = 0;
let rightWins = 0;
let leftPoints = 0;
let rightPoints = 0;

for (let i = 0; i < GAMES; i++) {
  const obs = playGame(i + 1);
  if (obs.winner === "left") leftWins += 1;
  else rightWins += 1;
  leftPoints += obs.score.left;
  rightPoints += obs.score.right;
}

const avgLeft = (leftPoints / GAMES).toFixed(2);
const avgRight = (rightPoints / GAMES).toFixed(2);

console.log(`Tracker vs Tracker (${GAMES} games)`);
console.log(`Left wins: ${leftWins}`);
console.log(`Right wins: ${rightWins}`);
console.log(`Average score: ${avgLeft}–${avgRight}`);
