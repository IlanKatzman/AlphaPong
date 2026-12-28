import "./style.css";
import { createController, createInput, modes } from "./controllers.js";
import { createGame } from "./game.js";

const canvas = document.querySelector("#court");
const overlay = document.querySelector("#overlay");
const resultEl = document.querySelector("#result");
const leftMode = document.querySelector("#left-mode");
const rightMode = document.querySelector("#right-mode");
const startBtn = document.querySelector("#start");

const input = createInput();

for (const mode of modes) {
  leftMode.add(new Option(mode.label, mode.id));
  rightMode.add(new Option(mode.label, mode.id));
}

rightMode.value = "y-axis-tracker";

const game = createGame(canvas, {
  onRoundEnd(score) {
    const winner = score.left > score.right ? "Left" : "Right";
    resultEl.hidden = false;
    resultEl.textContent = `${winner} wins ${score.left}–${score.right}`;
    overlay.hidden = false;
    input.setCaptureArrows(false);
  },
});

startBtn.addEventListener("click", () => {
  resultEl.hidden = true;
  overlay.hidden = true;
  input.setCaptureArrows(true);
  game.start({
    left: createController(leftMode.value, "left", input),
    right: createController(rightMode.value, "right", input),
  });
});
