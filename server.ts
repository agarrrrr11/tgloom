import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

interface Score {
  id: string;
  name: string;
  wpm: number;
  accuracy: number;
  errors: number;
  vehicle: string;
  date: string;
}

interface Player {
  id: string;
  name: string;
  vehicle: string;
  progress: number; // percentage completed (0-100)
  wpm: number;
  errors: number;
  isReady: boolean;
  isCompleted: boolean;
  completedTime?: number; // seconds
}

interface Room {
  code: string;
  text: string;
  textId: number;
  players: Record<string, Player>;
  status: "lobby" | "countdown" | "playing" | "finished";
  countdownValue: number;
  startTime?: number;
  createdAt: number;
  difficulty?: "easy" | "medium" | "hard";
}

// In-memory rooms with cleanup
const rooms: Record<string, Room> = {};
const scoreFilePath = path.join(process.cwd(), "scores.json");

// Default scores if file doesn't exist
const DEFAULT_SCORES: Score[] = [];

// Helper to read scores from file
function readScores(): Score[] {
  try {
    if (fs.existsSync(scoreFilePath)) {
      const data = fs.readFileSync(scoreFilePath, "utf-8");
      return JSON.parse(data);
    } else {
      fs.writeFileSync(scoreFilePath, JSON.stringify(DEFAULT_SCORES, null, 2));
      return DEFAULT_SCORES;
    }
  } catch (err) {
    console.error("Error reading scores file:", err);
    return DEFAULT_SCORES;
  }
}

// Clear leaderboard on server startup to delete everything currently on it as requested
try {
  fs.writeFileSync(scoreFilePath, JSON.stringify([], null, 2));
  console.log("Leaderboard scores cleared on startup.");
} catch (err) {
  console.error("Error clearing scores on startup:", err);
}

// Helper to write scores to file
function writeScores(scores: Score[]) {
  try {
    fs.writeFileSync(scoreFilePath, JSON.stringify(scores, null, 2));
  } catch (err) {
    console.error("Error writing scores file:", err);
  }
}

// Real-time client connections for Server-Sent Events (SSE)
interface SSEClient {
  res: express.Response;
  playerId: string;
}
const roomSSEClients: Record<string, SSEClient[]> = {};

// Clean up old inactive rooms (older than 2 hours)
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach((code) => {
    if (now - rooms[code].createdAt > 2 * 60 * 60 * 1000) {
      delete rooms[code];
      delete roomSSEClients[code];
      console.log(`Cleaned up inactive room: ${code}`);
    }
  });
}, 15 * 60 * 1000);

// Broadcasting room updates to all connected clients in a room
function broadcastRoomUpdate(roomCode: string) {
  const room = rooms[roomCode];
  if (!room) return;

  const clients = roomSSEClients[roomCode] || [];
  const eventData = `data: ${JSON.stringify(room)}\n\n`;

  clients.forEach((client) => {
    try {
      client.res.write(eventData);
    } catch (err) {
      console.error(`Error sending update to player ${client.playerId} in room ${roomCode}:`, err);
    }
  });
}

const EASY_SENTENCES = [
  "the quick brown fox jumps over the lazy dog",
  "simple typing is fun and easy to learn daily",
  "we can go for a walk in the beautiful green park",
  "make sure to drink water and eat fresh fruits every day",
  "always do your best and never give up on your dreams",
  "the blue sky is clear and the warm sun is shining bright",
  "learning a new skill can open many doors for your future",
  "be kind to others and help them whenever you can"
];

const MEDIUM_SENTENCES = [
  "Although the path to master-level typing requires immense discipline, consistent daily practice of at least fifteen minutes can yield a massive improvement in speed (WPM) and absolute precision.",
  "Scientific studies indicate that cognitive muscle memory is enhanced significantly when players alternate between high-speed sprints and meticulous, error-free typing routines.",
  "Whether you are a professional software engineer drafting code, or a digital novelist crafting stories, your typing speed is a direct conduit of your creative and intellectual thoughts.",
  "Navigating through complex modern operating systems requires not only speed, but also a flawless familiarity with command-line arguments and nested directory paths.",
  "An exceptional typing posture—sitting straight, keeping elbows at ninety degrees, and maintaining soft keystrokes—is essential to prevent fatigue over long coding sessions."
];

const HARD_SENTENCES = [
  "According to the official RFC-7230 specification, HTTP/1.1 request headers must be parsed sequentially: 'GET /api/v1/auth?token=9x#F_2@qL' returned a success 'status: 200' with exactly 1,482ms of round-trip network latency!",
  "The majestic, silver-furred mountain lynx jumped 10.5 meters across the canyon over the lazy, sleepy dog; however, the guard dog's ultra-swift reaction time registered at a precise 0.0034 seconds on the digital stopwatch!",
  "Can you type this complex string of mathematical characters and keyboard shortcuts without making a single mistake? (1 + 2 * 3 / 4 - 5 ^ 6) & \"Ctrl+Shift+Esc\" - then immediately input 'Alpha_Bravo_99@gmail.com' with perfect precision!",
  "In 1969, the historic Apollo 11 guidance computer possessed a mere 72KB of ROM (Read-Only Memory) to navigate through space; by comparison, standard desktop systems in 2026 require over 128GB of high-frequency RAM!",
  "The massive international joint-venture (initially established in Tokyo, Japan with a capital of $9,876,543.21) merged key corporate assets—including 14 patents and experimental 3D rendering engines—under strict legal NDA guidelines.",
  "To decipher advanced cryptography securely, engineers must compute standard hashing functions recursively: 'SHA-256(x) = y' where the hash y starts with six zeros '000000' and x contains uppercase letters A-Z, numbers, and basic symbols!",
  "The custom high-precision automated robotic arm (Model: RX-900; serial number: #84,201-B) operates flawlessly at extreme atmospheric temperatures ranging from -40.5 to 125.0 degrees Celsius while assembling micro-circuitry!",
  "Please execute the administrative shell command 'systemctl restart nginx.service' immediately after modifying the server block configuration files inside the '/etc/nginx/conf.d/' directory to apply all routing changes!"
];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API - Get leaderboard scores
  app.get("/api/scores", (req, res) => {
    const scores = readScores();
    // Sort descending by WPM
    const sortedScores = [...scores].sort((a, b) => b.wpm - a.wpm).slice(0, 10);
    res.json(sortedScores);
  });

  // API - Clear all scores
  app.post("/api/scores/clear", (req, res) => {
    writeScores([]);
    res.json({ success: true, scores: [] });
  });

  // API - Save a score
  app.post("/api/scores", (req, res) => {
    const { name, wpm, accuracy, errors, vehicle } = req.body;
    if (!name || typeof wpm !== "number") {
      res.status(400).json({ error: "Name and WPM are required." });
      return;
    }

    const scores = readScores();
    const newScore: Score = {
      id: Math.random().toString(36).substring(2, 9),
      name: String(name).trim().substring(0, 20),
      wpm: Math.round(wpm),
      accuracy: typeof accuracy === "number" ? Math.round(accuracy) : 100,
      errors: typeof errors === "number" ? errors : 0,
      vehicle: String(vehicle || "car"),
      date: new Date().toLocaleDateString(),
    };

    scores.push(newScore);
    // Keep top 50 in the file to avoid size bloat, but API will return top 10
    const trimmedScores = [...scores].sort((a, b) => b.wpm - a.wpm).slice(0, 50);
    writeScores(trimmedScores);

    res.json({ success: true, score: newScore });
  });

  // API - Create multiplayer room
  app.post("/api/multiplayer/room", (req, res) => {
    const { playerName, vehicle, difficulty } = req.body;
    if (!playerName) {
      res.status(400).json({ error: "Player name is required." });
      return;
    }

    const diff: "easy" | "medium" | "hard" = (difficulty === "easy" || difficulty === "medium" || difficulty === "hard") ? difficulty : "medium";

    let sentenceList = MEDIUM_SENTENCES;
    if (diff === "easy") {
      sentenceList = EASY_SENTENCES;
    } else if (diff === "hard") {
      sentenceList = HARD_SENTENCES;
    }

    // Generate room code (4 letters uppercase)
    let code = "";
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    do {
      code = "";
      for (let i = 0; i < 4; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (rooms[code]);

    // Choose random sentence
    const textId = Math.floor(Math.random() * sentenceList.length);
    const text = sentenceList[textId];

    const hostPlayerId = "player_" + Math.random().toString(36).substring(2, 9);
    const hostPlayer: Player = {
      id: hostPlayerId,
      name: String(playerName).trim().substring(0, 20),
      vehicle: String(vehicle || "car"),
      progress: 0,
      wpm: 0,
      errors: 0,
      isReady: true,
      isCompleted: false,
    };

    const newRoom: Room = {
      code,
      text,
      textId,
      players: {
        [hostPlayerId]: hostPlayer,
      },
      status: "lobby",
      difficulty: diff,
      countdownValue: 5,
      createdAt: Date.now(),
    };

    rooms[code] = newRoom;
    res.json({ room: newRoom, myPlayerId: hostPlayerId });
  });

  // API - Join multiplayer room
  app.post("/api/multiplayer/room/:roomCode/join", (req, res) => {
    const { roomCode } = req.params;
    const { playerName, vehicle } = req.body;

    const code = String(roomCode).toUpperCase().trim();
    const room = rooms[code];

    if (!room) {
      res.status(404).json({ error: "Room not found. Please check your code." });
      return;
    }

    if (room.status !== "lobby") {
      res.status(400).json({ error: "Sorry, this game has already started." });
      return;
    }

    if (Object.keys(room.players).length >= 20) {
      res.status(400).json({ error: "Room is full (maximum 20 players)." });
      return;
    }

    if (!playerName) {
      res.status(400).json({ error: "Player name is required." });
      return;
    }

    const playerId = "player_" + Math.random().toString(36).substring(2, 9);
    const newPlayer: Player = {
      id: playerId,
      name: String(playerName).trim().substring(0, 20),
      vehicle: String(vehicle || "car"),
      progress: 0,
      wpm: 0,
      errors: 0,
      isReady: true,
      isCompleted: false,
    };

    room.players[playerId] = newPlayer;

    res.json({ room, myPlayerId: playerId });

    // Inform existing players
    broadcastRoomUpdate(code);
  });

  // API - Update player progress
  app.post("/api/multiplayer/room/:roomCode/update", (req, res) => {
    const { roomCode } = req.params;
    const { playerId, progress, wpm, errors, isCompleted } = req.body;

    const code = String(roomCode).toUpperCase().trim();
    const room = rooms[code];

    if (!room) {
      res.status(404).json({ error: "Room not found." });
      return;
    }

    const player = room.players[playerId];
    if (!player) {
      res.status(404).json({ error: "Player not found." });
      return;
    }

    player.progress = typeof progress === "number" ? Math.min(100, Math.max(0, progress)) : player.progress;
    player.wpm = typeof wpm === "number" ? Math.round(wpm) : player.wpm;
    player.errors = typeof errors === "number" ? errors : player.errors;

    if (isCompleted && !player.isCompleted) {
      player.isCompleted = true;
      player.completedTime = Math.round((Date.now() - (room.startTime || Date.now())) / 1000);

      // Save to global leaderboard when a real player wins/finishes in multiplayer
      const scores = readScores();
      const newScore: Score = {
        id: Math.random().toString(36).substring(2, 9),
        name: player.name,
        wpm: player.wpm,
        accuracy: Math.max(70, Math.round(100 - (player.errors / room.text.length) * 100)),
        errors: player.errors,
        vehicle: player.vehicle,
        date: new Date().toLocaleDateString(),
      };
      scores.push(newScore);
      writeScores([...scores].sort((a, b) => b.wpm - a.wpm).slice(0, 50));
    }

    // Check if all players are finished
    const allPlayers = Object.values(room.players);
    const allFinished = allPlayers.every((p) => p.isCompleted);
    if (allFinished && room.status === "playing") {
      room.status = "finished";
    }

    res.json({ success: true });

    broadcastRoomUpdate(code);
  });

  // API - Start countdown
  app.post("/api/multiplayer/room/:roomCode/start", (req, res) => {
    const { roomCode } = req.params;
    const code = String(roomCode).toUpperCase().trim();
    const room = rooms[code];

    if (!room) {
      res.status(404).json({ error: "Room not found." });
      return;
    }

    if (room.status !== "lobby") {
      res.status(400).json({ error: "Cannot start the game at this time." });
      return;
    }

    room.status = "countdown";
    room.countdownValue = 5;
    res.json({ success: true });

    broadcastRoomUpdate(code);

    // Active countdown timer
    const interval = setInterval(() => {
      const activeRoom = rooms[code];
      if (!activeRoom || activeRoom.status !== "countdown") {
        clearInterval(interval);
        return;
      }

      activeRoom.countdownValue -= 1;
      if (activeRoom.countdownValue <= 0) {
        activeRoom.status = "playing";
        activeRoom.startTime = Date.now();
        clearInterval(interval);

        // Force-finish the game after 3 minutes (180,000ms)
        setTimeout(() => {
          const playingRoom = rooms[code];
          if (playingRoom && playingRoom.status === "playing") {
            playingRoom.status = "finished";
            broadcastRoomUpdate(code);
          }
        }, 180000);
      }

      broadcastRoomUpdate(code);
    }, 1000);
  });

  // Server-Sent Events (SSE) route for real-time multiplayer updates
  app.get("/api/multiplayer/room/:roomCode/live", (req, res) => {
    const { roomCode } = req.params;
    const { playerId } = req.query;

    const code = String(roomCode).toUpperCase().trim();
    const room = rooms[code];

    if (!room) {
      res.status(404).send("Room not found");
      return;
    }

    // Setup Server-Sent Events headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders(); // Keep connection alive

    // Add this response to the clients array
    if (!roomSSEClients[code]) {
      roomSSEClients[code] = [];
    }

    const pId = String(playerId || "");
    const client: SSEClient = { res, playerId: pId };
    roomSSEClients[code].push(client);

    // Send immediate state
    res.write(`data: ${JSON.stringify(room)}\n\n`);

    // Clean up on connection close
    req.on("close", () => {
      if (roomSSEClients[code]) {
        roomSSEClients[code] = roomSSEClients[code].filter((c) => c.res !== res);
        // If a player disconnects from lobby, delete them from room
        if (room.status === "lobby" && pId && room.players[pId]) {
          delete room.players[pId];
          broadcastRoomUpdate(code);
        }
        // If room has no active connections and is lobby or finished, we can clean up
        if (roomSSEClients[code].length === 0 && (room.status === "lobby" || room.status === "finished")) {
          // Wait a bit then clean up if still empty
          setTimeout(() => {
            if (roomSSEClients[code] && roomSSEClients[code].length === 0) {
              delete rooms[code];
              delete roomSSEClients[code];
              console.log(`Auto deleted empty room: ${code}`);
            }
          }, 30000);
        }
      }
    });
  });

  // Serve static files and mount Vite
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
