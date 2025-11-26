// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const Redis = require("ioredis");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
  transports: ["websocket", "polling"]
});

// Serve static frontend files
app.use(express.static("public"));

// Redis config
const redisHost = process.env.REDIS_HOST || "127.0.0.1";
console.log("Connecting to Redis at:", redisHost);

const pub = new Redis({ host: redisHost });
const sub = new Redis({ host: redisHost });

sub.subscribe("whiteboard-channel");

// Store board state for new users
let boardState = [];

// Receive pub/sub events from other pods
sub.on("message", (channel, message) => {
  const event = JSON.parse(message);
  boardState.push(event);

  // Send event to users on THIS pod
  io.emit(event.type, event.data);
});

// Handle new client connections
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.emit("init-state", boardState);

  // Line drawing
  socket.on("draw-line", (data) => {
    const event = { type: "draw-line", data };
    boardState.push(event);

    pub.publish("whiteboard-channel", JSON.stringify(event));
    socket.broadcast.emit("draw-line", data);
  });

  // Text on board
  socket.on("add-text", (data) => {
    const event = { type: "add-text", data };
    boardState.push(event);

    pub.publish("whiteboard-channel", JSON.stringify(event));
    socket.broadcast.emit("add-text", data);
  });

  // Clear board
  socket.on("clear-board", () => {
    boardState = [];

    const event = { type: "clear-board", data: {} };
    pub.publish("whiteboard-channel", JSON.stringify(event));

    io.emit("clear-board");
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log("Whiteboard backend running on port", PORT);
});

