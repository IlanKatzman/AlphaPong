const PADDLE_KEYS = {
  left: { up: ["KeyW"], down: ["KeyS"] },
  right: { up: ["ArrowUp"], down: ["ArrowDown"] },
};

const TRACK_DELAY_MS = 150;

export function createInput(target = window) {
  const down = new Set();
  let captureArrows = false;

  const onKeyDown = (event) => {
    down.add(event.code);
    if (
      captureArrows &&
      (event.code === "ArrowUp" || event.code === "ArrowDown")
    ) {
      event.preventDefault();
    }
  };

  const onKeyUp = (event) => {
    down.delete(event.code);
  };

  const onBlur = () => {
    down.clear();
  };

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);

  return {
    isDown(codes) {
      return codes.some((code) => down.has(code));
    },
    setCaptureArrows(value) {
      captureArrows = value;
    },
    destroy() {
      target.removeEventListener("keydown", onKeyDown);
      target.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("blur", onBlur);
    },
  };
}

function createHuman(side, input) {
  const keys = PADDLE_KEYS[side];

  return {
    update(paddle) {
      const up = input.isDown(keys.up);
      const down = input.isDown(keys.down);
      paddle.vy = up === down ? 0 : up ? -paddle.speed : paddle.speed;
    },
  };
}

function createYAxisTracker(side) {
  const samples = [];

  return {
    update(paddle, state) {
      const approaching =
        side === "left" ? state.ball.vx < 0 : state.ball.vx > 0;
      if (!approaching) {
        paddle.vy = 0;
        samples.length = 0;
        return;
      }

      const now = performance.now();
      samples.push({ t: now, y: state.ball.y });
      while (samples.length > 1 && now - samples[1].t >= TRACK_DELAY_MS) {
        samples.shift();
      }

      const targetY =
        now - samples[0].t >= TRACK_DELAY_MS ? samples[0].y : state.ball.y;
      const center = paddle.y + paddle.h / 2;
      const delta = targetY - center;
      if (Math.abs(delta) < 1) {
        paddle.vy = 0;
        return;
      }
      paddle.vy = Math.sign(delta) * paddle.speed;
    },
  };
}

export const modes = [
  { id: "human", label: "Human", create: createHuman },
  { id: "y-axis-tracker", label: "Y-Axis Tracker", create: createYAxisTracker },
];

export function createController(modeId, side, input) {
  const mode = modes.find((entry) => entry.id === modeId) ?? modes[0];
  return mode.create(side, input);
}
