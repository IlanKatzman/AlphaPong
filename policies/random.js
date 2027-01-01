import { createRng } from "../pong/rng.js";

/**
 * Baseline player: each act() ignores the ball and picks up, stay, or down
 * at full paddle speed. Seeded so Random vs Tracker evals can be replayed.
 */
export function createRandomPolicy(side, seed = 1) {
  const rng = createRng(seed);

  return {
    act(obs) {
      // Speed lives on the paddle snapshot; Random does not need ball position.
      const paddle = side === "left" ? obs.left : obs.right;
      const pick = Math.floor(rng() * 3);
      if (pick === 0) return -paddle.speed;
      if (pick === 1) return 0;
      return paddle.speed;
    },
  };
}
