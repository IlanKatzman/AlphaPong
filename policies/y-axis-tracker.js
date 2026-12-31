/** Matches webapp/src/controllers.js Y-Axis Tracker, using game time. */
export const TRACK_DELAY = 0.15;

export function createYAxisTracker(side) {
  const samples = [];

  return {
    act(obs) {
      // Left is threatened when the ball moves left (vx < 0); right when vx > 0.
      const approaching =
        side === "left" ? obs.ball.vx < 0 : obs.ball.vx > 0;
      const paddle = side === "left" ? obs.left : obs.right;

      // Ball going away: stop, and forget the delay buffer.
      if (!approaching) {
        samples.length = 0;
        return 0;
      }

      // Record ball y on game time, not wall clock.
      const now = obs.time;
      samples.push({ t: now, y: obs.ball.y });
      // Drop samples older than the delay window, keeping the one from ~150ms ago.
      while (samples.length > 1 && now - samples[1].t >= TRACK_DELAY) {
        samples.shift();
      }

      // Use the delayed y once 150ms of history exists; otherwise use current y.
      const targetY =
        now - samples[0].t >= TRACK_DELAY ? samples[0].y : obs.ball.y;
      const center = paddle.y + paddle.h / 2;
      const delta = targetY - center;
      // Already aligned: do not jitter around the target.
      if (Math.abs(delta) < 1) {
        return 0;
      }
      // Full speed up (negative y) or down (positive y).
      return Math.sign(delta) * paddle.speed;
    },
  };
}
