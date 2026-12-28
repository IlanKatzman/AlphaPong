const WIN_SCORE = 7;
const PADDLE_W = 12;
const PADDLE_H = 90;
const PADDLE_SPEED = 420;
const BALL_SIZE = 12;
const BALL_SPEED = 340;
const BALL_SPEED_MAX = 680;
const SERVE_DELAY = 0.6;
const MIN_BOUNCE_ANGLE = 0.28;
const LEFT_COLOR = "#ef4444";
const RIGHT_COLOR = "#3b82f6";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createPaddle(x, height) {
  return {
    x,
    y: (height - PADDLE_H) / 2,
    w: PADDLE_W,
    h: PADDLE_H,
    vy: 0,
    speed: PADDLE_SPEED,
  };
}

export function createGame(canvas, { onRoundEnd }) {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;

  let left;
  let right;
  let ball;
  let score;
  let controllers;
  let running = false;
  let frameId = 0;
  let lastTime = 0;
  let serveIn = 0;
  let serveDir = 1;

  function resetBall(direction) {
    ball = {
      x: width / 2,
      y: height / 2,
      size: BALL_SIZE,
      vx: 0,
      vy: 0,
      speed: BALL_SPEED,
    };
    serveDir = direction;
    serveIn = SERVE_DELAY;
  }

  function launchBall() {
    const angle = (Math.random() * 0.6 - 0.3) * Math.PI;
    ball.vx = Math.cos(angle) * ball.speed * serveDir;
    ball.vy = Math.sin(angle) * ball.speed;
  }

  function start(nextControllers) {
    controllers = nextControllers;
    left = createPaddle(24, height);
    right = createPaddle(width - 24 - PADDLE_W, height);
    score = { left: 0, right: 0 };
    resetBall(Math.random() < 0.5 ? -1 : 1);
    running = true;
    lastTime = 0;
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frameId);
  }

  function movePaddle(paddle, dt) {
    paddle.y = clamp(paddle.y + paddle.vy * dt, 0, height - paddle.h);
  }

  function bounceWalls() {
    if (ball.y - ball.size / 2 <= 0 && ball.vy < 0) {
      ball.y = ball.size / 2;
      ball.vy *= -1;
    } else if (ball.y + ball.size / 2 >= height && ball.vy > 0) {
      ball.y = height - ball.size / 2;
      ball.vy *= -1;
    }
  }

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

    const offset = (ball.y - (paddle.y + paddle.h / 2)) / (paddle.h / 2);
    let angle = offset * 0.75;
    if (Math.abs(angle) < MIN_BOUNCE_ANGLE) {
      const direction =
        offset === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(offset);
      angle = direction * MIN_BOUNCE_ANGLE;
    }
    ball.speed = Math.min(BALL_SPEED_MAX, ball.speed * 1.06);
    ball.vx = (fromLeft ? 1 : -1) * Math.cos(angle) * ball.speed;
    ball.vy = Math.sin(angle) * ball.speed;
    ball.x = fromLeft ? paddle.x + paddle.w + half : paddle.x - half;
    return true;
  }

  function update(dt) {
    const state = { ball, left, right, score, width, height };
    controllers.left.update(left, state);
    controllers.right.update(right, state);
    movePaddle(left, dt);
    movePaddle(right, dt);

    if (serveIn > 0) {
      serveIn -= dt;
      if (serveIn <= 0) launchBall();
      return;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    bounceWalls();
    hitPaddle(left, true);
    hitPaddle(right, false);

    if (ball.x < -ball.size) {
      score.right += 1;
      afterPoint(-1);
    } else if (ball.x > width + ball.size) {
      score.left += 1;
      afterPoint(1);
    }
  }

  function afterPoint(direction) {
    if (score.left >= WIN_SCORE || score.right >= WIN_SCORE) {
      running = false;
      draw();
      onRoundEnd({ ...score });
      return;
    }
    left.y = (height - PADDLE_H) / 2;
    right.y = (height - PADDLE_H) / 2;
    left.vy = 0;
    right.vy = 0;
    resetBall(direction);
  }

  function draw() {
    ctx.fillStyle = "#11151a";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#3f3f46";
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = LEFT_COLOR;
    ctx.fillRect(left.x, left.y, left.w, left.h);
    ctx.fillStyle = RIGHT_COLOR;
    ctx.fillRect(right.x, right.y, right.w, right.h);
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(
      ball.x - ball.size / 2,
      ball.y - ball.size / 2,
      ball.size,
      ball.size,
    );

    ctx.font = "32px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = LEFT_COLOR;
    ctx.fillText(String(score.left), width * 0.25, 48);
    ctx.fillStyle = RIGHT_COLOR;
    ctx.fillText(String(score.right), width * 0.75, 48);
  }

  function tick(time) {
    if (!running) return;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.033) : 0;
    lastTime = time;
    update(dt);
    draw();
    if (running) frameId = requestAnimationFrame(tick);
  }

  return { start, stop };
}
