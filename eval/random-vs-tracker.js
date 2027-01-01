import { createSim } from "../pong/sim.js";
import { createRandomPolicy } from "../policies/random.js";
import { createYAxisTracker } from "../policies/y-axis-tracker.js";

const GAMES_PER_SEATING = 50;
const MAX_STEPS = 60 * 60 * 10;

// Same observe → act → step loop as Tracker vs Tracker; policies are the only swap.
function playGame(seed, left, right) {
  const sim = createSim();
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

function runSeating({ randomSide, seedOffset }) {
  let trackerWins = 0;
  let randomWins = 0;
  let trackerPoints = 0;
  let randomPoints = 0;

  for (let i = 0; i < GAMES_PER_SEATING; i++) {
    const seed = seedOffset + i + 1;
    // Separate RNG stream from the sim so Random's choices stay independent of serves.
    const random = createRandomPolicy(randomSide, seed + 10_000);
    const trackerSide = randomSide === "left" ? "right" : "left";
    const tracker = createYAxisTracker(trackerSide);
    const left = randomSide === "left" ? random : tracker;
    const right = randomSide === "right" ? random : tracker;
    const obs = playGame(seed, left, right);

    if (obs.winner === trackerSide) trackerWins += 1;
    else randomWins += 1;
    trackerPoints += trackerSide === "left" ? obs.score.left : obs.score.right;
    randomPoints += randomSide === "left" ? obs.score.left : obs.score.right;
  }

  return { trackerWins, randomWins, trackerPoints, randomPoints };
}

function printSeating(label, result) {
  const avgTracker = (result.trackerPoints / GAMES_PER_SEATING).toFixed(2);
  const avgRandom = (result.randomPoints / GAMES_PER_SEATING).toFixed(2);
  console.log(label);
  console.log(`  Tracker wins: ${result.trackerWins}`);
  console.log(`  Random wins: ${result.randomWins}`);
  console.log(`  Average score: Tracker ${avgTracker}–${avgRandom} Random`);
}

const randomLeft = runSeating({ randomSide: "left", seedOffset: 0 });
const randomRight = runSeating({
  randomSide: "right",
  seedOffset: GAMES_PER_SEATING,
});

const games = GAMES_PER_SEATING * 2;
const trackerWins = randomLeft.trackerWins + randomRight.trackerWins;
const randomWins = randomLeft.randomWins + randomRight.randomWins;
const avgTracker = (
  (randomLeft.trackerPoints + randomRight.trackerPoints) /
  games
).toFixed(2);
const avgRandom = (
  (randomLeft.randomPoints + randomRight.randomPoints) /
  games
).toFixed(2);

console.log(`Random vs Tracker (${games} games, both seatings)`);
printSeating("Random left vs Tracker right", randomLeft);
printSeating("Tracker left vs Random right", randomRight);
console.log("Combined");
console.log(`  Tracker wins: ${trackerWins}`);
console.log(`  Random wins: ${randomWins}`);
console.log(`  Average score: Tracker ${avgTracker}–${avgRandom} Random`);
