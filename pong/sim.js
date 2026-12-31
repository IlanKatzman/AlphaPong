import {
  BALL_SIZE,
  BALL_SPEED,
  BALL_SPEED_MAX,
  DT,
  HEIGHT,
  LEFT_PADDLE_X,
  MIN_BOUNCE_ANGLE,
  PADDLE_H,
  PADDLE_SPEED,
  PADDLE_W,
  RIGHT_PADDLE_X,
  SERVE_DELAY,
  WIDTH,
  WIN_SCORE,
} from "./constants.js";
import { createRng } from "./rng.js";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createPaddle(x) {
  return {
    x,
    y: (HEIGHT - PADDLE_H) / 2,
    w: PADDLE_W,
    h: PADDLE_H,
    vy: 0,
    speed: PADDLE_SPEED,
  };
}

// Copy so callers cannot mutate the live paddle through observe().
function snapshotPaddle(paddle) {
  return { ...paddle };
}

/**
 * Headless Pong sim with the same rules as webapp/src/game.js.
 * Fixed timestep; Math.random replaced by a seedable RNG.
 *
 * Loop: reset(seed) -> observe -> policies act -> step(leftVy, rightVy) until done.
 */
export function createSim({ dt = DT } = {}) {
  let rng = createRng(1);
  let left;
  let right;
  let ball;
  let score;
  let serveIn = 0; // seconds left before the ball launches
  let serveDir = 1; // -1 serves left, +1 serves right
  let time = 0; // game seconds; policies use this instead of wall clock
  let done = false;

  // Park the ball at center with zero velocity until SERVE_DELAY elapses.
  function resetBall(direction) {
    ball = {
      x: WIDTH / 2,
      y: HEIGHT / 2,
      size: BALL_SIZE,
      vx: 0,
      vy: 0,
      speed: BALL_SPEED,
    };
    serveDir = direction;
    serveIn = SERVE_DELAY;
  }

  // Random angle in about ±0.3π, then send the ball toward serveDir.
  function launchBall() {
    const angle = (rng() * 0.6 - 0.3) * Math.PI;
    ball.vx = Math.cos(angle) * ball.speed * serveDir;
    ball.vy = Math.sin(angle) * ball.speed;
  }

  // Top/bottom walls: snap inside and reverse vy only if still moving into the wall.
  function bounceWalls() {
    if (ball.y - ball.size / 2 <= 0 && ball.vy < 0) {
      ball.y = ball.size / 2;
      ball.vy *= -1;
    } else if (ball.y + ball.size / 2 >= HEIGHT && ball.vy > 0) {
      ball.y = HEIGHT - ball.size / 2;
      ball.vy *= -1;
    }
  }

  // fromLeft=true is the left paddle. Ignore hits unless the ball is moving into it.
  function hitPaddle(paddle, fromLeft) {
    const half = ball.size / 2;
    const overlapsX = fromLeft
      ? ball.x - half <= paddle.x + paddle.w && ball.x + half >= paddle.x
      : ball.x + half >= paddle.x && ball.x - half <= paddle.x + paddle.w;
    const overlapsY =
      ball.y + half >= paddle.y && ball.y - half <= paddle.y + paddle.h;

    if (!overlapsX || !overlapsY) return false;
    if (fromLeft && ball.vx >= 0) return false;
    if (!fromLeft && ball.vx <= 0) return false;

    // offset is -1 at paddle top, 0 at center, +1 at bottom; that sets bounce angle.
    const offset = (ball.y - (paddle.y + paddle.h / 2)) / (paddle.h / 2);
    let angle = offset * 0.75;
    if (Math.abs(angle) < MIN_BOUNCE_ANGLE) {
      // Dead-center hits would go too flat; force a minimum angle, random if exact center.
      const direction =
        offset === 0 ? (rng() < 0.5 ? -1 : 1) : Math.sign(offset);
      angle = direction * MIN_BOUNCE_ANGLE;
    }
    ball.speed = Math.min(BALL_SPEED_MAX, ball.speed * 1.06);
    ball.vx = (fromLeft ? 1 : -1) * Math.cos(angle) * ball.speed;
    ball.vy = Math.sin(angle) * ball.speed;
    // Push the ball out of the paddle so the next frame does not hit again.
    ball.x = fromLeft ? paddle.x + paddle.w + half : paddle.x - half;
    return true;
  }

  // After a point: end the match at WIN_SCORE, else recenter paddles and serve.
  function afterPoint(direction) {
    if (score.left >= WIN_SCORE || score.right >= WIN_SCORE) {
      done = true;
      return;
    }
    left.y = (HEIGHT - PADDLE_H) / 2;
    right.y = (HEIGHT - PADDLE_H) / 2;
    left.vy = 0;
    right.vy = 0;
    resetBall(direction);
  }

  function reset(seed = 1) {
    rng = createRng(seed);
    left = createPaddle(LEFT_PADDLE_X);
    right = createPaddle(RIGHT_PADDLE_X);
    score = { left: 0, right: 0 };
    resetBall(rng() < 0.5 ? -1 : 1);
    time = 0;
    done = false;
    return observe();
  }

  /** leftAction / rightAction are paddle vy (same as the webapp controllers). */
  function step(leftAction, rightAction) {
    if (done) return observe();

    // Policies choose vy; the sim owns position and clamping to the court.
    left.vy = leftAction;
    right.vy = rightAction;
    left.y = clamp(left.y + left.vy * dt, 0, HEIGHT - left.h);
    right.y = clamp(right.y + right.vy * dt, 0, HEIGHT - right.h);

    time += dt;

    // During serve delay, paddles can still move; the ball stays parked.
    if (serveIn > 0) {
      serveIn -= dt;
      if (serveIn <= 0) launchBall();
      return observe();
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    bounceWalls();
    hitPaddle(left, true);
    hitPaddle(right, false);

    // Ball fully past a side scores for the other side, then serve toward the player who conceded.
    if (ball.x < -ball.size) {
      score.right += 1;
      afterPoint(-1);
    } else if (ball.x > WIDTH + ball.size) {
      score.left += 1;
      afterPoint(1);
    }

    return observe();
  }

  function observe() {
    return {
      ball: { ...ball },
      left: snapshotPaddle(left),
      right: snapshotPaddle(right),
      score: { ...score },
      width: WIDTH,
      height: HEIGHT,
      time,
      serveIn,
      done,
      winner: done ? (score.left > score.right ? "left" : "right") : null,
    };
  }

  return { reset, step, observe };
}
