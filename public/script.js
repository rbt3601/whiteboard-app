const socket = io();

// Canvas setup
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// Tools
let mode = "draw";
let drawing = false;
let lastX = 0;
let lastY = 0;

// UI elements
const modeDrawBtn = document.getElementById("mode-draw");
const modeTextBtn = document.getElementById("mode-text");
const colorPicker = document.getElementById("color-picker");
const lineWidth = document.getElementById("line-width");
const clearBtn = document.getElementById("clear-btn");
const textWrapper = document.getElementById("text-input-wrapper");
const textInput = document.getElementById("text-input");

// Switch mode
modeDrawBtn.onclick = () => {
  mode = "draw";
  modeDrawBtn.classList.add("active");
  modeTextBtn.classList.remove("active");
  textWrapper.style.display = "none";
};

modeTextBtn.onclick = () => {
  mode = "text";
  modeTextBtn.classList.add("active");
  modeDrawBtn.classList.remove("active");
  textWrapper.style.display = "inline-block";
};

// Drawing events
canvas.onmousedown = (e) => {
  const pos = getPos(e);
  if (mode === "draw") {
    drawing = true;
    lastX = pos.x;
    lastY = pos.y;
  } else if (mode === "text") {
    const text = textInput.value || prompt("Enter text:");
    if (!text) return;

    const event = {
      x: pos.x, y: pos.y,
      text,
      color: colorPicker.value,
      fontSize: 20
    };

    drawText(event);
    socket.emit("add-text", event);
  }
};

canvas.onmousemove = (e) => {
  if (!drawing || mode !== "draw") return;

  const pos = getPos(e);
  const line = {
    x1: lastX, y1: lastY,
    x2: pos.x, y2: pos.y,
    color: colorPicker.value,
    width: lineWidth.value
  };

  drawLine(line);
  socket.emit("draw-line", line);
  lastX = pos.x;
  lastY = pos.y;
};

canvas.onmouseup = () => (drawing = false);
canvas.onmouseleave = () => (drawing = false);

// Helpers
function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function drawLine(d) {
  ctx.strokeStyle = d.color;
  ctx.lineWidth = d.width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(d.x1, d.y1);
  ctx.lineTo(d.x2, d.y2);
  ctx.stroke();
}

function drawText(d) {
  ctx.fillStyle = d.color;
  ctx.font = `${d.fontSize}px Arial`;
  ctx.fillText(d.text, d.x, d.y);
}

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// Socket events
socket.on("init-state", (state) => {
  clearCanvas();
  state.forEach((ev) => {
    if (ev.type === "draw-line") drawLine(ev.data);
    else if (ev.type === "add-text") drawText(ev.data);
  });
});

socket.on("draw-line", drawLine);
socket.on("add-text", drawText);
socket.on("clear-board", clearCanvas);

// Clear board
clearBtn.onclick = () => socket.emit("clear-board");
