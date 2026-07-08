import React, { useState, useEffect, useRef, ChangeEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Keyboard,
  Trophy,
  Users,
  Play,
  RefreshCw,
  User,
  Copy,
  Check,
  ExternalLink,
  Volume2,
  VolumeX,
  Sparkles,
  ChevronRight,
  Trash2,
  Lock,
  ArrowRight
} from "lucide-react";
import { Score, Player, Room, VehicleType, VEHICLES } from "./types";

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

export default function App() {
  // Navigation / Tabs
  const [activeTab, setActiveTab] = useState<"singleplayer" | "multiplayer" | "leaderboard">("singleplayer");
  const [vercelUrl, setVercelUrl] = useState("https://typeracer-mongolia.vercel.app");
  const [isEditingUrl, setIsEditingUrl] = useState(false);

  // User Profile
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem("typeracer_name") || "Agar";
  });
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>(() => {
    return (localStorage.getItem("typeracer_vehicle") as VehicleType) || "car";
  });

  // Sound settings
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Score stats state
  const [leaderboard, setLeaderboard] = useState<Score[]>([]);
  const [isLoadingScores, setIsLoadingScores] = useState(false);

  // Singleplayer Game State
  const [spSentence, setSpSentence] = useState("");
  const [spInput, setSpInput] = useState("");
  const [spStartTime, setSpStartTime] = useState<number | null>(null);
  const [spEndTime, setSpEndTime] = useState<number | null>(null);
  const [spErrors, setSpErrors] = useState(0);
  const [spTotalPressed, setSpTotalPressed] = useState(0);
  const [spStatus, setSpStatus] = useState<"ready" | "countdown" | "playing" | "finished" | "failed">("ready");
  const [spCountdown, setSpCountdown] = useState(3);
  const [spTimeLeft, setSpTimeLeft] = useState(180);
  const [spMaxTime, setSpMaxTime] = useState(180);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [spWpm, setSpWpm] = useState(0);
  const [spAccuracy, setSpAccuracy] = useState(100);
  const [isScoreSaving, setIsScoreSaving] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);

  // Multiplayer State
  const [mpRoomCode, setMpRoomCode] = useState("");
  const [mpRoom, setMpRoom] = useState<Room | null>(null);
  const [mpTimeLeft, setMpTimeLeft] = useState(180);
  const [myPlayerId, setMyPlayerId] = useState("");
  const [mpInput, setMpInput] = useState("");
  const [mpStatusMessage, setMpStatusMessage] = useState("");
  const [isConnectingMp, setIsConnectingMp] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [mpDifficulty, setMpDifficulty] = useState<"easy" | "medium" | "hard">("medium");

  const spInputRef = useRef<HTMLInputElement>(null);
  const mpInputRef = useRef<HTMLInputElement>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const lastMpCountdownValue = useRef<number | null>(null);
  const lastMpStatus = useRef<string | null>(null);

  // Save profile changes
  const updatePlayerName = (name: string) => {
    setPlayerName(name);
    localStorage.setItem("typeracer_name", name);
  };

  const updateVehicle = (v: VehicleType) => {
    setSelectedVehicle(v);
    localStorage.setItem("typeracer_vehicle", v);
  };

  // Sound effect helper
  const playClickSound = (isCorrect: boolean) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (isCorrect) {
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
      } else {
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      }
    } catch (e) {
      // Ignore audio failure
    }
  };

  // Play satisfying synth beep for countdown timer (3, 2, 1, GO!)
  const playCountdownBeep = (isStart: boolean) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (isStart) {
        // Higher pitched beep for "GO!"
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
      } else {
        // Standard beep for ticking "3", "2", "1"
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
      }
    } catch (e) {
      // Ignore audio failure
    }
  };

  // Load leaderboard scores
  const fetchLeaderboard = async () => {
    setIsLoadingScores(true);
    try {
      const res = await fetch("/api/scores");
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data);
      }
    } catch (err) {
      console.error("Error loading scores:", err);
    } finally {
      setIsLoadingScores(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  // Singleplayer Countdown and Start logic
  const startSingleplayerGame = () => {
    // Select random sentence based on difficulty
    let sentenceList = MEDIUM_SENTENCES;
    let limit = 120;
    if (difficulty === "easy") {
      sentenceList = EASY_SENTENCES;
      limit = 180;
    } else if (difficulty === "hard") {
      sentenceList = HARD_SENTENCES;
      limit = 150;
    }

    const randomSentence = sentenceList[Math.floor(Math.random() * sentenceList.length)];
    setSpSentence(randomSentence);
    setSpInput("");
    setSpStartTime(null);
    setSpEndTime(null);
    setSpErrors(0);
    setSpTotalPressed(0);
    setSpWpm(0);
    setSpAccuracy(100);
    setScoreSaved(false);
    setSpTimeLeft(limit);
    setSpMaxTime(limit);
    setSpStatus("countdown");
    setSpCountdown(3);
    playCountdownBeep(false); // First countdown tick: 3

    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

    countdownTimerRef.current = setInterval(() => {
      setSpCountdown((prev) => {
        if (prev <= 1) {
          if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
          playCountdownBeep(true); // Game starts: GO!
          setSpStatus("playing");
          setSpStartTime(Date.now());
          setTimeout(() => {
            spInputRef.current?.focus();
          }, 10);
          return 0;
        }
        playCountdownBeep(false); // Ticking 2, 1
        return prev - 1;
      });
    }, 1000);
  };

  // Handle singleplayer text typing changes
  const handleSpInput = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (spStatus !== "playing" || !spStartTime) return;

    setSpTotalPressed((prev) => prev + 1);

    // Determine correctness of the character typed
    const currentIdx = val.length - 1;
    const isCorrect = val[currentIdx] === spSentence[currentIdx];
    playClickSound(isCorrect);

    if (!isCorrect && val.length > spInput.length) {
      setSpErrors((prev) => prev + 1);
    }

    setSpInput(val);

    // Calculate real-time metrics
    const charactersTyped = val.length;
    const secondsElapsed = (Date.now() - spStartTime) / 1000;
    const currentWpm = Math.round((charactersTyped / 5) / (secondsElapsed / 60)) || 0;
    setSpWpm(currentWpm);

    const accuracy = spTotalPressed > 0 ? Math.round(((charactersTyped - spErrors) / spTotalPressed) * 100) : 100;
    setSpAccuracy(Math.max(0, Math.min(100, accuracy)));

    // Game completed
    if (val === spSentence) {
      const finishTime = Date.now();
      setSpEndTime(finishTime);
      setSpStatus("finished");
      const finalSecs = (finishTime - spStartTime) / 1000;
      const finalWpm = Math.round((spSentence.length / 5) / (finalSecs / 60)) || 0;
      setSpWpm(finalWpm);
    }
  };

  // Save singleplayer score to local database (Express API)
  const saveSpScore = async () => {
    if (!playerName.trim() || scoreSaved || isScoreSaving) return;
    setIsScoreSaving(true);
    try {
      const res = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: difficulty === "medium" ? playerName : `${playerName} [${difficulty.toUpperCase()}]`,
          wpm: spWpm,
          accuracy: spAccuracy,
          errors: spErrors,
          vehicle: selectedVehicle,
        }),
      });
      if (res.ok) {
        setScoreSaved(true);
        fetchLeaderboard();
        // Switch to leaderboard tab to show off
        setTimeout(() => {
          setActiveTab("leaderboard");
        }, 800);
      }
    } catch (err) {
      console.error("Error saving score:", err);
    } finally {
      setIsScoreSaving(false);
    }
  };

  // Clear leaderboard scores
  const clearLeaderboard = async () => {
    setIsLoadingScores(true);
    try {
      const res = await fetch("/api/scores/clear", {
        method: "POST"
      });
      if (res.ok) {
        setLeaderboard([]);
      }
    } catch (err) {
      console.error("Error clearing scores:", err);
    } finally {
      setIsLoadingScores(false);
    }
  };

  // Auto-submit singleplayer score when finished and redirect to leaderboard
  useEffect(() => {
    if (spStatus === "finished" && !scoreSaved && !isScoreSaving && playerName.trim()) {
      const autoSave = async () => {
        setIsScoreSaving(true);
        try {
          const res = await fetch("/api/scores", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: difficulty === "medium" ? playerName : `${playerName} [${difficulty.toUpperCase()}]`,
              wpm: spWpm,
              accuracy: spAccuracy,
              errors: spErrors,
              vehicle: selectedVehicle,
            }),
          });
          if (res.ok) {
            setScoreSaved(true);
            fetchLeaderboard();
            // Automatically switch to leaderboard tab to show off
            setTimeout(() => {
              setActiveTab("leaderboard");
            }, 1000);
          }
        } catch (err) {
          console.error("Error auto-saving score:", err);
        } finally {
          setIsScoreSaving(false);
        }
      };
      autoSave();
    }
  }, [spStatus, scoreSaved, isScoreSaving, playerName, spWpm, spAccuracy, spErrors, selectedVehicle, difficulty]);

  // --- Multiplayer Logic ---

  // Connect Server-Sent Events for real-time room synchronization
  const connectToMpRoomLive = (code: string, myId: string) => {
    if (sseRef.current) sseRef.current.close();

    const sse = new EventSource(`/api/multiplayer/room/${code}/live?playerId=${myId}`);
    sseRef.current = sse;

    sse.onmessage = (event) => {
      try {
        const roomData: Room = JSON.parse(event.data);
        setMpRoom(roomData);

        // Auto-focus input when game switches to "playing"
        if (roomData.status === "playing") {
          setTimeout(() => {
            mpInputRef.current?.focus();
          }, 100);
        }
      } catch (err) {
        console.error("Failed to parse room data:", err);
      }
    };

    sse.onerror = (err) => {
      console.error("SSE Connection error:", err);
      setMpStatusMessage("Live connection lost. Reconnecting...");
    };
  };

  // Clean up SSE when leaving/destroying multiplayer components
  const disconnectMp = () => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    setMpRoom(null);
    setMyPlayerId("");
    setMpRoomCode("");
    setMpInput("");
    setMpStatusMessage("");
  };

  // Create new multiplayer room
  const createMpRoom = async () => {
    if (!playerName.trim()) {
      setMpStatusMessage("Please enter your name.");
      return;
    }
    setIsConnectingMp(true);
    setMpStatusMessage("Creating room...");
    try {
      const res = await fetch("/api/multiplayer/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName, vehicle: selectedVehicle, difficulty: mpDifficulty }),
      });
      if (res.ok) {
        const data = await res.json();
        setMpRoom(data.room);
        setMyPlayerId(data.myPlayerId);
        setMpRoomCode(data.room.code);
        setMpStatusMessage("");
        connectToMpRoomLive(data.room.code, data.myPlayerId);
      } else {
        const errData = await res.json();
        setMpStatusMessage(errData.error || "Failed to create room.");
      }
    } catch (err) {
      console.error("Create room error:", err);
      setMpStatusMessage("Failed to connect to the server.");
    } finally {
      setIsConnectingMp(false);
    }
  };

  // Join existing multiplayer room
  const joinMpRoom = async (code: string) => {
    if (!playerName.trim()) {
      setMpStatusMessage("Please enter your name.");
      return;
    }
    if (!code.trim()) {
      setMpStatusMessage("Please enter a room code.");
      return;
    }
    setIsConnectingMp(true);
    setMpStatusMessage("Connecting to room...");
    try {
      const cleanCode = code.trim().toUpperCase();
      const res = await fetch(`/api/multiplayer/room/${cleanCode}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName, vehicle: selectedVehicle }),
      });
      if (res.ok) {
        const data = await res.json();
        setMpRoom(data.room);
        setMyPlayerId(data.myPlayerId);
        setMpRoomCode(cleanCode);
        setMpStatusMessage("");
        connectToMpRoomLive(cleanCode, data.myPlayerId);
      } else {
        const errData = await res.json();
        setMpStatusMessage(errData.error || "Failed to join room.");
      }
    } catch (err) {
      console.error("Join room error:", err);
      setMpStatusMessage("Failed to connect. Please check if the room code is correct.");
    } finally {
      setIsConnectingMp(false);
    }
  };

  // Trigger multiplayer room start countdown
  const startMpGameTrigger = async () => {
    if (!mpRoomCode) return;
    try {
      await fetch(`/api/multiplayer/room/${mpRoomCode}/start`, {
        method: "POST",
      });
    } catch (err) {
      console.error("Error starting multiplayer:", err);
    }
  };

  // Handle multiplayer text typing updates
  const handleMpInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!mpRoom || mpRoom.status !== "playing" || !myPlayerId) return;

    const sentence = mpRoom.text;
    const currentIdx = val.length - 1;
    const isCorrect = val[currentIdx] === sentence[currentIdx];
    playClickSound(isCorrect);

    let calculatedErrors = mpRoom.players[myPlayerId]?.errors || 0;
    if (!isCorrect && val.length > mpInput.length) {
      calculatedErrors += 1;
    }

    setMpInput(val);

    // Calculate real-time metrics
    const progressPercent = Math.round((val.length / sentence.length) * 100);
    const timeElapsedSeconds = (Date.now() - (mpRoom.startTime || Date.now())) / 1000;
    const currentWpm = Math.round((val.length / 5) / (timeElapsedSeconds / 60)) || 0;

    const isCompleted = val === sentence;

    // Send update packet to Server
    try {
      await fetch(`/api/multiplayer/room/${mpRoomCode}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: myPlayerId,
          progress: progressPercent,
          wpm: currentWpm,
          errors: calculatedErrors,
          isCompleted,
        }),
      });
    } catch (err) {
      console.error("Error updating typing progress:", err);
    }
  };

  // Copy code helper
  const copyRoomCodeToClipboard = () => {
    navigator.clipboard.writeText(mpRoomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Cleanup EventSource on unmount
  useEffect(() => {
    return () => {
      if (sseRef.current) sseRef.current.close();
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  // Countdown Timer for active singleplayer game
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (spStatus === "playing") {
      interval = setInterval(() => {
        setSpTimeLeft((prev) => {
          if (prev <= 1) {
            setSpStatus("failed");
            if (interval) clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [spStatus]);

  // Countdown Timer for active multiplayer game
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (mpRoom && mpRoom.status === "playing") {
      const maxTime = mpRoom.difficulty === "easy" ? 180 : mpRoom.difficulty === "hard" ? 150 : 120;
      // Initialize immediately
      const initialElapsed = Math.floor((Date.now() - (mpRoom.startTime || Date.now())) / 1000);
      setMpTimeLeft(Math.max(0, maxTime - initialElapsed));

      interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - (mpRoom.startTime || Date.now())) / 1000);
        setMpTimeLeft(Math.max(0, maxTime - elapsed));
      }, 1000);
    } else {
      const maxTime = mpRoom?.difficulty === "easy" ? 180 : mpRoom?.difficulty === "hard" ? 150 : 120;
      setMpTimeLeft(maxTime);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [mpRoom?.status, mpRoom?.startTime, mpRoom?.difficulty]);

  // Synchronize audio countdown sounds for real-time multiplayer lobbies
  useEffect(() => {
    if (mpRoom) {
      if (mpRoom.status === "countdown" && mpRoom.countdownValue !== undefined) {
        if (mpRoom.countdownValue !== lastMpCountdownValue.current) {
          // Play standard tick or GO! sound
          playCountdownBeep(mpRoom.countdownValue === 0);
          lastMpCountdownValue.current = mpRoom.countdownValue;
        }
      } else if (mpRoom.status === "playing" && lastMpStatus.current === "countdown") {
        // Transitional GO! sound trigger
        playCountdownBeep(true);
      }
      lastMpStatus.current = mpRoom.status;
    } else {
      lastMpCountdownValue.current = null;
      lastMpStatus.current = null;
    }
  }, [mpRoom?.status, mpRoom?.countdownValue]);

  // Format characters rendering with visual color highlight
  const renderHighlightedSentence = (sentence: string, currentInput: string) => {
    return (
      <span className="font-mono text-xl md:text-2xl leading-relaxed tracking-wide text-gray-700">
        {sentence.split("").map((char, index) => {
          let colorClass = "text-gray-400"; // untyped
          let bgClass = "";

          if (index < currentInput.length) {
            if (currentInput[index] === char) {
              colorClass = "text-emerald-600 font-semibold"; // correct
              bgClass = "bg-emerald-50/50";
            } else {
              colorClass = "text-rose-600 font-semibold underline decoration-rose-400"; // incorrect
              bgClass = "bg-rose-100";
            }
          } else if (index === currentInput.length) {
            colorClass = "text-blue-600 border-b-2 border-blue-500 animate-pulse font-bold"; // current active character
          }

          return (
            <span key={index} className={`${colorClass} ${bgClass} rounded-sm px-[1px] transition-colors duration-150`}>
              {char}
            </span>
          );
        })}
      </span>
    );
  };

  // Calculate racetrack positions
  const getProgressTranslation = (progress: number) => {
    // Return value from 0% to 90% to avoid overflowing on the track
    return `${Math.min(92, Math.max(0, progress))}%`;
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 selection:bg-blue-100 selection:text-blue-900 pb-16">
      
      {/* Portfolio Header Wrapper */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo and User Profile Overview */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl text-white shadow-sm">
              <Keyboard size={24} className="animate-pulse" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight text-slate-900">
                ⌨️ Typeracer
              </h1>
              <p className="text-xs text-slate-500 font-mono">
                Test and improve your typing speed and accuracy
              </p>
            </div>
          </div>

          {/* Quick Profile Widget */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Nickname input */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1.5 border border-slate-200">
              <User size={14} className="text-slate-400 ml-1.5 mr-1" />
              <input
                type="text"
                value={playerName}
                onChange={(e) => updatePlayerName(e.target.value)}
                placeholder="Your name"
                className="bg-transparent border-none text-xs font-semibold focus:outline-none w-28 text-slate-700"
                maxLength={20}
                id="nickname-input"
              />
            </div>

            {/* Vehicle selection picker */}
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
              {(Object.keys(VEHICLES) as VehicleType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => updateVehicle(type)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    selectedVehicle === type
                      ? "bg-white text-slate-900 shadow-xs scale-105"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                  id={`vehicle-picker-${type}`}
                  title={VEHICLES[type].label}
                >
                  <span className="mr-1">{VEHICLES[type].icon}</span>
                </button>
              ))}
            </div>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-lg transition-colors border border-slate-200"
              title={soundEnabled ? "Mute sounds" : "Enable sounds"}
              id="sound-toggle-btn"
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container and Portfolio Tabs */}
      <main className="max-w-5xl mx-auto px-4 mt-8">
        
        {/* Navigation Tabs including requested Portfolio Link */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-px mb-8 gap-4">
          <div className="flex gap-2">
            
            <button
              onClick={() => {
                disconnectMp();
                setActiveTab("singleplayer");
              }}
              className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
                activeTab === "singleplayer"
                  ? "border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50 rounded-t-lg"
              }`}
              id="tab-singleplayer-btn"
            >
              <Play size={16} />
              Singleplayer
            </button>

            <button
              onClick={() => {
                disconnectMp();
                setActiveTab("multiplayer");
              }}
              className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all relative ${
                activeTab === "multiplayer"
                  ? "border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50 rounded-t-lg"
              }`}
              id="tab-multiplayer-btn"
            >
              <Users size={16} />
              Multiplayer
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </button>

            <button
              onClick={() => {
                disconnectMp();
                fetchLeaderboard();
                setActiveTab("leaderboard");
              }}
              className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
                activeTab === "leaderboard"
                  ? "border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50 rounded-t-lg"
              }`}
              id="tab-leaderboard-btn"
            >
              <Trophy size={16} />
              Top 10 Leaderboard
            </button>
          </div>

          {/* PORTFOLIO TAB REQUIREMENT - Clicking opens Vercel Link in a new window */}
          <div className="flex items-center gap-2">
            <a
              href={vercelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg shadow-sm transition-all hover:translate-y-[-1px]"
              id="portfolio-vercel-link"
            >
              <span>⌨️ Typeracer (Vercel)</span>
              <ExternalLink size={12} />
            </a>

            {/* Customizer for Vercel link to show professional flexibility */}
            <button
              onClick={() => setIsEditingUrl(!isEditingUrl)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors"
              title="Change Vercel link"
              id="customize-vercel-link-btn"
            >
              <Sparkles size={14} />
            </button>
          </div>
        </div>

        {/* Dynamic Vercel Link configuration block if clicked */}
        {isEditingUrl && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in">
            <div className="w-full">
              <label className="block text-xs font-bold text-blue-900 mb-1">
                ⚙️ Configure Portfolio Vercel Link:
              </label>
              <input
                type="text"
                value={vercelUrl}
                onChange={(e) => setVercelUrl(e.target.value)}
                className="w-full bg-white border border-blue-300 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="vercel-url-input"
              />
            </div>
            <button
              onClick={() => setIsEditingUrl(false)}
              className="w-full sm:w-auto px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 shrink-0 mt-4 sm:mt-5"
              id="save-vercel-url-btn"
            >
              Close
            </button>
          </div>
        )}

        {/* =========================================================================
            TAB CONTENT: SINGLEPLAYER
            ========================================================================= */}
        {activeTab === "singleplayer" && (
          <div className="space-y-8">
            
            {/* Visual racetrack lane */}
            <div className="bg-slate-900 rounded-2xl p-6 shadow-xl relative overflow-hidden border border-slate-800">
              <div className="absolute inset-0 bg-radial-at-t from-slate-800/50 to-transparent pointer-events-none"></div>
              
              <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-800">
                <span className="text-xs font-bold font-mono tracking-wider text-slate-400 uppercase">
                  🏎️ RACETRACK (Singleplayer)
                </span>
                <span className="text-xs font-bold font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                  SPEED: {spWpm} WPM
                </span>
              </div>

              {/* Lane */}
              <div className="h-20 bg-slate-950/80 rounded-xl relative border border-slate-800/80 flex items-center px-4">
                {/* Racetrack center dashed lines */}
                <div className="absolute inset-x-0 h-[2px] border-t-2 border-dashed border-slate-800"></div>

                {/* Horse/Rocket/Car vehicle indicator */}
                <div
                  className="absolute z-10 transition-all duration-300 ease-out text-4xl flex flex-col items-center"
                  style={{
                    left: getProgressTranslation(
                      spSentence ? (spInput.length / spSentence.length) * 100 : 0
                    ),
                  }}
                  id="single-player-vehicle"
                >
                  <span className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)] transform -scale-x-100 select-none animate-bounce">
                    {VEHICLES[selectedVehicle].icon}
                  </span>
                  <span className="text-[10px] font-bold font-mono text-white bg-slate-800/90 py-0.5 px-2 rounded-md border border-slate-700/80 whitespace-nowrap mt-1 shadow-sm">
                    {playerName}
                  </span>
                </div>

                {/* Finish Line */}
                <div className="absolute right-4 h-full flex flex-col justify-between py-2 items-center">
                  <div className="text-xl leading-none">🏁</div>
                  <div className="h-6 w-[2px] bg-white/20"></div>
                  <div className="text-xs font-bold font-mono text-slate-500">FINISH</div>
                </div>
              </div>
            </div>

            {/* Main Interactive Game Block */}
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 shadow-md">
              {spStatus === "ready" && (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto text-blue-600">
                    <Keyboard size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">
                      Ready to test your typing speed?
                    </h3>
                    <p className="text-slate-500 text-sm max-w-md mx-auto mt-1">
                      Select your desired difficulty level, then press the button to start. Type the sentence as fast and accurately as you can.
                    </p>
                  </div>

                  {/* Difficulty Selector Segmented Control */}
                  <div className="max-w-md mx-auto space-y-2">
                    <p className="text-xs font-bold font-mono tracking-wider text-slate-400 uppercase text-center">
                      Select Difficulty
                    </p>
                    <div className="bg-slate-50 p-1.5 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row gap-2">
                      <button
                        onClick={() => setDifficulty("easy")}
                        className={`flex-1 py-2.5 px-3 text-xs font-bold font-mono uppercase rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                          difficulty === "easy"
                            ? "bg-emerald-600 text-white shadow-md scale-[1.02]"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                        id="diff-easy-btn"
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        Easy (3m)
                      </button>
                      <button
                        onClick={() => setDifficulty("medium")}
                        className={`flex-1 py-2.5 px-3 text-xs font-bold font-mono uppercase rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                          difficulty === "medium"
                            ? "bg-amber-600 text-white shadow-md scale-[1.02]"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                        id="diff-medium-btn"
                      >
                        <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                        Medium (2m)
                      </button>
                      <button
                        onClick={() => setDifficulty("hard")}
                        className={`flex-1 py-2.5 px-3 text-xs font-bold font-mono uppercase rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                          difficulty === "hard"
                            ? "bg-rose-600 text-white shadow-md scale-[1.02]"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                        id="diff-hard-btn"
                      >
                        <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping"></span>
                        Hard (3m)
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={startSingleplayerGame}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all inline-flex items-center gap-2 hover:scale-[1.02]"
                    id="start-sp-game-btn"
                  >
                    <Play size={16} fill="currentColor" />
                    Start Race
                  </button>
                </div>
              )}

              {spStatus === "countdown" && (
                <div className="text-center py-16 flex flex-col items-center justify-center min-h-[250px] bg-slate-900 rounded-2xl text-white relative overflow-hidden border border-slate-800 shadow-xl">
                  {/* Glowing background circles */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>

                  <div className="relative z-10 space-y-6">
                    <p className="text-blue-400 font-mono text-xs font-black tracking-widest uppercase animate-pulse">
                      ⚡ THE RACE IS STARTING ⚡
                    </p>
                    
                    <div className="h-32 flex items-center justify-center">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={spCountdown}
                          initial={{ scale: 0.3, opacity: 0 }}
                          animate={{ scale: [1, 1.25, 1], opacity: 1 }}
                          exit={{ scale: 1.8, opacity: 0 }}
                          transition={{ duration: 0.85, ease: "easeOut" }}
                          className="text-8xl md:text-9xl font-black font-display text-transparent bg-clip-text bg-gradient-to-b from-blue-400 to-indigo-600 drop-shadow-[0_0_15px_rgba(59,130,246,0.3)] select-none"
                        >
                          {spCountdown}
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    <p className="text-slate-400 font-semibold text-xs tracking-wider uppercase">
                      Place your fingers on the keys...
                    </p>
                  </div>
                </div>
              )}

              {(spStatus === "playing" || spStatus === "finished" || spStatus === "failed") && (
                <div className="space-y-6">
                  
                  {/* Text panel to type */}
                  <div className="p-6 bg-slate-50 rounded-xl border border-slate-200/50 relative">
                    <span className="absolute -top-3 left-4 bg-white border border-slate-200 text-[10px] font-bold font-mono tracking-wider text-slate-500 px-2.5 py-0.5 rounded-full uppercase shadow-xs">
                      Sentence to Type
                    </span>
                    {spStatus === "playing" && (
                      <span className={`absolute -top-3 right-4 text-[10px] font-bold font-mono tracking-wider px-2.5 py-0.5 rounded-full uppercase shadow-xs flex items-center gap-1 transition-colors duration-300 ${
                        spTimeLeft < 30 ? "bg-rose-500 text-white animate-pulse" : spTimeLeft < 90 ? "bg-amber-500 text-white" : "bg-blue-600 text-white"
                      }`}>
                        ⏱️ {Math.floor(spTimeLeft / 60)}:{(spTimeLeft % 60).toString().padStart(2, "0")}
                      </span>
                    )}
                    <div className="text-justify select-none">
                      {renderHighlightedSentence(spSentence, spInput)}
                    </div>
                  </div>

                  {/* Timer Bar */}
                  {spStatus === "playing" && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                          {difficulty} Mode Time Limit
                        </span>
                        <span className={`font-bold ${spTimeLeft < 30 ? "text-rose-500 animate-pulse" : spTimeLeft < 90 ? "text-amber-500" : "text-blue-500"}`}>
                          {Math.floor(spTimeLeft / 60)}:{(spTimeLeft % 60).toString().padStart(2, "0")} remaining
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/50">
                        <div
                          className={`h-full transition-all duration-1000 ${
                            spTimeLeft < 30 ? "bg-rose-500 animate-pulse" : spTimeLeft < 90 ? "bg-amber-500" : "bg-blue-600"
                          }`}
                          style={{ width: `${(spTimeLeft / spMaxTime) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Input field */}
                  {spStatus === "playing" && (
                    <div className="space-y-2">
                      <div className="relative">
                        <input
                          ref={spInputRef}
                          type="text"
                          value={spInput}
                          onChange={handleSpInput}
                          placeholder="Start typing here..."
                          className="w-full bg-slate-50 border-2 border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-5 py-4 text-lg font-mono tracking-wide text-slate-800 transition-all focus:outline-none focus:ring-2 focus:ring-blue-100"
                          id="sp-text-input"
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck="false"
                        />
                      </div>
                      <p className="text-xs text-slate-400 font-mono italic">
                        Tip: Check your casing and punctuation carefully.
                      </p>
                    </div>
                  )}

                  {/* Summary & Stats overlay */}
                  {spStatus === "finished" && (
                    <div className="bg-slate-900 rounded-xl p-6 text-white space-y-6 animate-fade-in border border-slate-800 shadow-lg">
                      <div className="text-center">
                        <span className="text-xs font-bold font-mono text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-3 py-1 rounded-full">
                          🎉 Race completed successfully!
                        </span>
                        <h4 className="text-2xl font-bold font-display tracking-tight mt-2 text-white">
                          Your Results
                        </h4>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-slate-800/80 p-4 rounded-lg text-center border border-slate-700/50">
                          <p className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Speed</p>
                          <p className="text-2xl md:text-3xl font-black font-display text-blue-400 mt-1">{spWpm} <span className="text-sm font-normal">WPM</span></p>
                        </div>
                        <div className="bg-slate-800/80 p-4 rounded-lg text-center border border-slate-700/50">
                          <p className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Accuracy</p>
                          <p className="text-2xl md:text-3xl font-black font-display text-emerald-400 mt-1">{spAccuracy}%</p>
                        </div>
                        <div className="bg-slate-800/80 p-4 rounded-lg text-center border border-slate-700/50">
                          <p className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Errors</p>
                          <p className="text-2xl md:text-3xl font-black font-display text-rose-400 mt-1">{spErrors}</p>
                        </div>
                        <div className="bg-slate-800/80 p-4 rounded-lg text-center border border-slate-700/50">
                          <p className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Total Characters</p>
                          <p className="text-2xl md:text-3xl font-black font-display text-slate-200 mt-1">{spSentence.length}</p>
                        </div>
                      </div>

                      {/* Save panel */}
                      <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-bold text-slate-300 font-mono">📊 Save to Leaderboard</p>
                          <p className="text-xs text-slate-500 mt-0.5">Your name: <span className="text-slate-300 font-semibold">{playerName}</span></p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={saveSpScore}
                            disabled={scoreSaved || isScoreSaving}
                            className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                              scoreSaved
                                ? "bg-emerald-600 text-white cursor-default"
                                : "bg-blue-600 hover:bg-blue-500 text-white"
                            }`}
                            id="save-sp-score-btn"
                          >
                            {scoreSaved ? (
                              <>
                                <Check size={14} />
                                Saved!
                              </>
                            ) : isScoreSaving ? (
                              "Saving..."
                            ) : (
                              <>
                                <Trophy size={14} />
                                Submit to Leaderboard
                              </>
                            )}
                          </button>
                          
                          <button
                            onClick={startSingleplayerGame}
                            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg transition-all"
                            id="play-again-inner-btn"
                          >
                            Play Again
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Summary & Stats overlay for failure */}
                  {spStatus === "failed" && (
                    <div className="bg-rose-950 rounded-xl p-6 text-white space-y-6 animate-fade-in border border-rose-800 shadow-lg">
                      <div className="text-center">
                        <span className="text-xs font-bold font-mono text-rose-400 uppercase tracking-widest bg-rose-500/10 px-3 py-1 rounded-full border border-rose-500/20">
                          ⏱️ Time's Up! ({difficulty} Mode)
                        </span>
                        <h4 className="text-2xl font-bold font-display tracking-tight mt-2 text-white">
                          Race Failed
                        </h4>
                        <p className="text-rose-200 text-sm mt-1">
                          You couldn't finish the sentence within the {spMaxTime === 90 ? "1.5-minute" : spMaxTime === 150 ? "2.5-minute" : `${spMaxTime / 60}-minute`} time limit. Keep practicing to improve your speed!
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                        <div className="bg-rose-900/40 p-4 rounded-lg text-center border border-rose-800/30">
                          <p className="text-xs font-bold text-rose-300 font-mono uppercase tracking-wider">Progress</p>
                          <p className="text-2xl md:text-3xl font-black font-display text-rose-400 mt-1">
                            {Math.round((spInput.length / (spSentence.length || 1)) * 100)}%
                          </p>
                        </div>
                        <div className="bg-rose-900/40 p-4 rounded-lg text-center border border-rose-800/30">
                          <p className="text-xs font-bold text-rose-300 font-mono uppercase tracking-wider">Errors</p>
                          <p className="text-2xl md:text-3xl font-black font-display text-rose-400 mt-1">{spErrors}</p>
                        </div>
                      </div>

                      <div className="text-center">
                        <button
                          onClick={startSingleplayerGame}
                          className="px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-md transition-all inline-flex items-center gap-2 hover:scale-[1.02]"
                          id="play-again-failed-btn"
                        >
                          <RefreshCw size={16} />
                          Try Again
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Actions bar */}
                  {spStatus === "playing" && (
                    <div className="flex justify-between items-center border-t border-slate-100 pt-4">
                      <div className="flex gap-6">
                        <div className="text-xs text-slate-500">
                          Characters: <span className="font-mono font-bold text-slate-700">{spInput.length}/{spSentence.length}</span>
                        </div>
                        <div className="text-xs text-slate-500">
                          Errors: <span className="font-mono font-bold text-rose-600">{spErrors}</span>
                        </div>
                      </div>
                      <button
                        onClick={startSingleplayerGame}
                        className="px-3.5 py-2 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600 font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-all"
                        id="reset-sp-game-btn"
                      >
                        <RefreshCw size={12} />
                        Restart
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB CONTENT: MULTIPLAYER
            ========================================================================= */}
        {activeTab === "multiplayer" && (
          <div className="space-y-8">
            
            {!mpRoom ? (
              /* Setup Multiplayer Panel */
              <div className="grid md:grid-cols-2 gap-8">
                
                {/* Intro Card */}
                <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 shadow-md space-y-6">
                  <div className="p-3 bg-blue-100 text-blue-600 rounded-xl w-fit">
                    <Users size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 font-display">Real-Time Multiplayer</h3>
                    <p className="text-slate-500 text-sm mt-1 leading-relaxed">
                      Race with friends or other players in a real-time typing match! Create a room and share the code, or join using an existing room code.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/50 space-y-2">
                    <p className="text-xs font-bold text-slate-700">Current Profile Settings:</p>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Your Name:</span>
                      <span className="font-bold text-slate-800">{playerName}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Vehicle Choice:</span>
                      <span className="font-bold text-slate-800">{VEHICLES[selectedVehicle].label}</span>
                    </div>
                  </div>

                  {mpStatusMessage && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold">
                      ⚠️ {mpStatusMessage}
                    </div>
                  )}
                </div>

                {/* Connection Form Cards */}
                <div className="space-y-6">
                  
                  {/* Create Room Block */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md space-y-4">
                    <h4 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
                      Create New Room
                    </h4>
                    <p className="text-xs text-slate-500">Create a new room and choose a difficulty to invite your friends.</p>
                    
                    {/* Multiplayer Difficulty Selection */}
                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-bold text-slate-700">Race Difficulty:</p>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={() => setMpDifficulty("easy")}
                          type="button"
                          className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                            mpDifficulty === "easy"
                              ? "bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                          id="mp-diff-easy-btn"
                        >
                          Easy
                        </button>
                        <button
                          onClick={() => setMpDifficulty("medium")}
                          type="button"
                          className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                            mpDifficulty === "medium"
                              ? "bg-blue-50 border-blue-500 text-blue-700 shadow-sm"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                          id="mp-diff-medium-btn"
                        >
                          Medium
                        </button>
                        <button
                          onClick={() => setMpDifficulty("hard")}
                          type="button"
                          className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                            mpDifficulty === "hard"
                              ? "bg-rose-50 border-rose-500 text-rose-700 shadow-sm"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                          id="mp-diff-hard-btn"
                        >
                          Hard
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={createMpRoom}
                      disabled={isConnectingMp}
                      className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
                      id="create-mp-room-btn"
                    >
                      {isConnectingMp ? "Preparing..." : "Create Room"}
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  {/* Join Room Block */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md space-y-4">
                    <h4 className="font-display font-bold text-slate-900 text-base">Join Room</h4>
                    <p className="text-xs text-slate-500">Enter the 4-letter code shared by your friend to join.</p>
                    
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Code (e.g. ABCD)"
                        className="bg-slate-50 border-2 border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-4 py-2.5 text-sm font-mono tracking-wider text-slate-800 font-bold uppercase text-center focus:outline-none w-full"
                        id="mp-join-code-input"
                        maxLength={4}
                      />
                      <button
                        onClick={() => {
                          const codeInp = (document.getElementById("mp-join-code-input") as HTMLInputElement)?.value;
                          joinMpRoom(codeInp);
                        }}
                        disabled={isConnectingMp}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-sm transition-all shrink-0"
                        id="join-mp-room-action-btn"
                      >
                        Join
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            ) : (
              /* Active Multiplayer Game Room Layout */
              <div className="space-y-8">
                
                {/* Room Header and Meta Information */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
                      <h3 className="font-display font-bold text-lg text-slate-900">Multiplayer Game Room</h3>
                    </div>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1">
                      <p className="text-xs text-slate-500 font-mono">Connected players: {Object.keys(mpRoom.players).length}/20</p>
                      {mpRoom.difficulty && (
                        <span className={`text-[10px] font-black font-mono px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          mpRoom.difficulty === "easy"
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : mpRoom.difficulty === "medium"
                            ? "bg-blue-100 text-blue-800 border border-blue-200"
                            : "bg-rose-100 text-rose-800 border border-rose-200"
                        }`}>
                          {mpRoom.difficulty}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Room share code */}
                  <div className="flex items-center gap-2 bg-slate-900 text-white py-2 px-4 rounded-xl border border-slate-800 shadow-inner">
                    <div className="text-center">
                      <p className="text-[9px] font-bold font-mono tracking-wider text-slate-400 uppercase">Room Code</p>
                      <p className="text-lg font-black font-mono text-emerald-400 tracking-widest">{mpRoom.code}</p>
                    </div>
                    <button
                      onClick={copyRoomCodeToClipboard}
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors ml-2"
                      title="Copy Code"
                      id="copy-mp-code-btn"
                    >
                      {copiedCode ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    </button>
                  </div>

                  {/* Leave button */}
                  <button
                    onClick={disconnectMp}
                    className="px-4 py-2 border border-rose-200 hover:border-rose-300 hover:bg-rose-50 text-rose-600 font-bold text-xs rounded-xl transition-all"
                    id="leave-mp-room-btn"
                  >
                    Leave Room
                  </button>
                </div>

                {/* Real-time multi-lane race track */}
                <div className="bg-slate-900 rounded-2xl p-6 shadow-xl relative overflow-hidden border border-slate-800">
                  <div className="absolute inset-0 bg-radial-at-t from-slate-800/50 to-transparent pointer-events-none"></div>
                  
                  <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-800">
                    <span className="text-xs font-bold font-mono tracking-wider text-slate-400 uppercase">
                      🏎️ LEADER RACETRACK (REAL-TIME)
                    </span>
                    <span className="text-xs font-bold font-mono text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-md">
                      Status: {mpRoom.status === "lobby" ? "Lobby" : mpRoom.status === "countdown" ? "Countdown" : mpRoom.status === "playing" ? "Racing" : "Finished"}
                    </span>
                  </div>

                  {/* Multi-lanes container */}
                  <div className="space-y-4">
                    {(Object.values(mpRoom.players) as Player[]).map((p, idx) => {
                      const isMe = p.id === myPlayerId;
                      return (
                        <div
                          key={p.id}
                          className={`h-16 rounded-xl relative border flex items-center px-4 transition-all duration-300 ${
                            isMe
                              ? "bg-slate-950/90 border-blue-500/30"
                              : "bg-slate-950/50 border-slate-800/60"
                          }`}
                        >
                          {/* Lane numbering & identifier */}
                          <div className="absolute left-2 text-[10px] font-black font-mono text-slate-600">
                            #{(idx + 1)}
                          </div>

                          {/* Racetrack center lane dividers */}
                          <div className="absolute inset-x-8 h-[1px] border-t border-dashed border-slate-800/60"></div>

                          {/* Dynamic vehicle placement */}
                          <div
                            className="absolute z-10 transition-all duration-500 ease-out text-3xl flex flex-col items-center"
                            style={{ left: getProgressTranslation(p.progress) }}
                          >
                            <span className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)] transform -scale-x-100 select-none">
                              {VEHICLES[p.vehicle as VehicleType]?.icon || "🚗"}
                            </span>
                            <span className={`text-[9px] font-bold font-mono py-0.5 px-1.5 rounded-md whitespace-nowrap mt-0.5 shadow-sm border ${
                              isMe
                                ? "bg-blue-600 text-white border-blue-500"
                                : "bg-slate-800 text-slate-300 border-slate-700"
                            }`}>
                              {p.name} {isMe ? "(You)" : ""} • {p.wpm} WPM
                            </span>
                          </div>

                          {/* Finish line line */}
                          <div className="absolute right-4 h-full flex flex-col justify-between py-1.5 items-center">
                            <div className="text-base leading-none">🏁</div>
                            <div className="h-4 w-[1px] bg-white/10"></div>
                            <div className="text-[8px] font-black font-mono text-slate-600">
                              {p.isCompleted ? `FINISH (${p.completedTime || 0}s)` : "TYPING"}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Lobby controls or playing block */}
                <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 shadow-md">
                  
                  {/* Lobby state - waiting for players */}
                  {mpRoom.status === "lobby" && (
                    <div className="text-center py-10 space-y-6">
                      <div className="max-w-md mx-auto space-y-2">
                        <h4 className="text-lg font-bold text-slate-800">Waiting for players...</h4>
                        <p className="text-sm text-slate-500">
                          At least one other player needs to connect. Share your room code to invite a friend to race with you.
                        </p>
                      </div>

                      <div className="flex flex-wrap justify-center gap-4">
                        <button
                          onClick={startMpGameTrigger}
                          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2"
                          id="trigger-mp-countdown-btn"
                        >
                          <Play size={16} fill="currentColor" />
                          Start Game
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Countdown state */}
                  {mpRoom.status === "countdown" && (
                    <div className="text-center py-16 flex flex-col items-center justify-center min-h-[250px] bg-slate-900 rounded-2xl text-white relative overflow-hidden border border-slate-800 shadow-xl">
                      {/* Glowing background circles */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-teal-500/10 rounded-full blur-2xl pointer-events-none"></div>

                      <div className="relative z-10 space-y-6">
                        <p className="text-emerald-400 font-mono text-xs font-black tracking-widest uppercase animate-pulse">
                          🚦 MULTIPLAYER RACE STARTING 🚦
                        </p>
                        
                        <div className="h-32 flex items-center justify-center">
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={mpRoom.countdownValue}
                              initial={{ scale: 0.3, opacity: 0 }}
                              animate={{ scale: [1, 1.25, 1], opacity: 1 }}
                              exit={{ scale: 1.8, opacity: 0 }}
                              transition={{ duration: 0.85, ease: "easeOut" }}
                              className="text-8xl md:text-9xl font-black font-display text-transparent bg-clip-text bg-gradient-to-b from-emerald-400 to-teal-500 drop-shadow-[0_0_15px_rgba(16,185,129,0.3)] select-none"
                            >
                              {mpRoom.countdownValue}
                            </motion.div>
                          </AnimatePresence>
                        </div>

                        <p className="text-slate-400 font-semibold text-xs tracking-wider uppercase">
                          Ready, Set, Go!
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Playing state */}
                  {mpRoom.status === "playing" && (
                    <div className="space-y-6">
                      
                      {/* Active Sentence to type */}
                      <div className="p-6 bg-slate-50 rounded-xl border border-slate-200/50 relative">
                        <span className="absolute -top-3 left-4 bg-white border border-slate-200 text-[10px] font-bold font-mono tracking-wider text-slate-500 px-2.5 py-0.5 rounded-full uppercase shadow-xs">
                          Sentence to Type
                        </span>
                        <span className={`absolute -top-3 right-4 text-[10px] font-bold font-mono tracking-wider px-2.5 py-0.5 rounded-full uppercase shadow-xs flex items-center gap-1 transition-colors duration-300 ${
                          mpTimeLeft < 30 ? "bg-rose-500 text-white animate-pulse" : mpTimeLeft < 90 ? "bg-amber-500 text-white" : "bg-blue-600 text-white"
                        }`}>
                          ⏱️ {Math.floor(mpTimeLeft / 60)}:{(mpTimeLeft % 60).toString().padStart(2, "0")}
                        </span>
                        <div className="text-justify select-none">
                          {renderHighlightedSentence(mpRoom.text, mpInput)}
                        </div>
                      </div>

                      {/* Timer Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-mono">
                          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">{mpRoom.difficulty || "medium"} Mode Time Limit</span>
                          <span className={`font-bold ${mpTimeLeft < 30 ? "text-rose-500 animate-pulse" : mpTimeLeft < 90 ? "text-amber-500" : "text-blue-500"}`}>
                            {Math.floor(mpTimeLeft / 60)}:{(mpTimeLeft % 60).toString().padStart(2, "0")} remaining
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/50">
                          <div
                            className={`h-full transition-all duration-1000 ${
                              mpTimeLeft < 30 ? "bg-rose-500 animate-pulse" : mpTimeLeft < 90 ? "bg-amber-500" : "bg-blue-600"
                            }`}
                            style={{ width: `${(mpTimeLeft / (mpRoom.difficulty === "easy" ? 180 : mpRoom.difficulty === "hard" ? 150 : 120)) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Inputs */}
                      {!mpRoom.players[myPlayerId]?.isCompleted ? (
                        <div className="space-y-2">
                          <input
                            ref={mpInputRef}
                            type="text"
                            value={mpInput}
                            onChange={handleMpInput}
                            placeholder="Type here to race..."
                            className="w-full bg-slate-50 border-2 border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-5 py-4 text-lg font-mono tracking-wide text-slate-800 transition-all focus:outline-none focus:ring-2 focus:ring-blue-100"
                            id="mp-text-input"
                            autoComplete="off"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck="false"
                          />
                          <p className="text-xs text-slate-400 font-mono italic">
                            Other players are speeding up, type fast! 🚀
                          </p>
                        </div>
                      ) : (
                        <div className="p-6 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-center space-y-2">
                          <h5 className="font-bold text-lg">🎉 You reached the finish line!</h5>
                          <p className="text-xs">Please wait for other players to finish.</p>
                        </div>
                      )}

                      <div className="flex justify-between items-center border-t border-slate-100 pt-4">
                        <div className="flex gap-6 text-xs text-slate-500 font-mono">
                          <span>Typed: {mpInput.length}/{mpRoom.text.length}</span>
                          <span>Errors: {mpRoom.players[myPlayerId]?.errors || 0}</span>
                        </div>
                      </div>

                    </div>
                  )}

                  {/* Finished room scoreboard panel */}
                  {mpRoom.status === "finished" && (
                    <div className="space-y-6">
                      <div className="text-center">
                        <span className="text-xs font-bold font-mono text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-3 py-1 rounded-full">
                          🏁 RACE FINISHED!
                        </span>
                        <h4 className="text-2xl font-bold font-display mt-2 text-slate-900">Leaderboard Standings</h4>
                      </div>

                      <div className="overflow-hidden border border-slate-200 rounded-xl bg-slate-50">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-100 text-slate-500 font-mono text-[10px] uppercase font-bold">
                              <th className="py-3 px-4">Rank</th>
                              <th className="py-3 px-4">Name</th>
                              <th className="py-3 px-4 text-center">Speed (WPM)</th>
                              <th className="py-3 px-4 text-center">Errors</th>
                              <th className="py-3 px-4 text-center">Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {(Object.values(mpRoom.players) as Player[])
                              .sort((a, b) => {
                                if (a.isCompleted && b.isCompleted) {
                                  return (a.completedTime || 0) - (b.completedTime || 0);
                                }
                                return b.progress - a.progress;
                              })
                              .map((p, idx) => {
                                const medals = ["🥇", "🥈", "🥉"];
                                return (
                                  <tr key={p.id} className="text-xs text-slate-700">
                                    <td className="py-3 px-4 font-bold">
                                      {idx < 3 ? medals[idx] : `#${idx + 1}`}
                                    </td>
                                    <td className="py-3 px-4 font-semibold flex items-center gap-1.5">
                                      <span>{VEHICLES[p.vehicle as VehicleType]?.icon || "🚗"}</span>
                                      <span>{p.name}</span>
                                      {p.id === myPlayerId && <span className="text-[10px] text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded-md border border-blue-100 font-normal">You</span>}
                                    </td>
                                    <td className="py-3 px-4 text-center font-bold font-mono text-slate-900">
                                      {p.wpm}
                                    </td>
                                    <td className="py-3 px-4 text-center font-mono text-slate-500">
                                      {p.errors}
                                    </td>
                                    <td className="py-3 px-4 text-center font-mono font-semibold text-slate-800">
                                      {p.isCompleted ? `${p.completedTime}s` : "Unfinished"}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex justify-center gap-4">
                        <button
                          onClick={disconnectMp}
                          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all"
                          id="play-mp-again-btn"
                        >
                          Join / Create a New Room
                        </button>
                      </div>
                    </div>
                  )}

                </div>

              </div>
            )}

          </div>
        )}

        {/* =========================================================================
            TAB CONTENT: LEADERBOARD / SCOREBOARD
            ========================================================================= */}
        {activeTab === "leaderboard" && (
          <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 shadow-md space-y-6">
            
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1 text-center sm:text-left">
                <h3 className="font-display font-bold text-lg text-slate-900 flex items-center justify-center sm:justify-start gap-2">
                  <Trophy className="text-yellow-500" size={20} />
                  Top 10 Racers
                </h3>
                <p className="text-xs text-slate-500">Ranking of the fastest typists.</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={clearLeaderboard}
                  className="px-4 py-2 border border-rose-200 hover:border-rose-300 hover:bg-rose-50 text-rose-600 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
                  id="clear-scores-btn"
                >
                  <Trash2 size={12} />
                  Leaderboard устгах
                </button>

                <button
                  onClick={fetchLeaderboard}
                  disabled={isLoadingScores}
                  className="px-4 py-2 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
                  id="refresh-scores-btn"
                >
                  <RefreshCw size={12} className={isLoadingScores ? "animate-spin" : ""} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Scores list */}
            {isLoadingScores ? (
              <div className="text-center py-16 text-slate-400 font-mono text-xs">
                Loading, please wait...
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="text-center py-16 text-slate-400 space-y-2">
                <p className="text-sm font-semibold">No scores recorded yet.</p>
                <p className="text-xs">Play in Singleplayer mode to record your first score!</p>
              </div>
            ) : (
              <div className="overflow-hidden border border-slate-200 rounded-xl bg-slate-50">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100 text-slate-500 font-mono text-[10px] uppercase font-bold">
                      <th className="py-3 px-4">Rank</th>
                      <th className="py-3 px-4">Player</th>
                      <th className="py-3 px-4 text-center">Speed (WPM)</th>
                      <th className="py-3 px-4 text-center">Accuracy</th>
                      <th className="py-3 px-4 text-center">Errors</th>
                      <th className="py-3 px-4 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {leaderboard.map((item, idx) => {
                      const medals = ["🥇", "🥈", "🥉"];
                      return (
                        <tr key={item.id} className="hover:bg-slate-100/30 text-xs text-slate-700 transition-colors">
                          <td className="py-3.5 px-4 font-bold">
                            {idx < 3 ? (
                              <span className="text-lg">{medals[idx]}</span>
                            ) : (
                              <span className="text-slate-400">#{idx + 1}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-semibold flex items-center gap-1.5">
                            <span className="text-base" title={VEHICLES[item.vehicle as VehicleType]?.label}>
                              {VEHICLES[item.vehicle as VehicleType]?.icon || "🚗"}
                            </span>
                            <span>{item.name}</span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-black font-mono text-slate-900 text-sm">
                            {item.wpm}
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono font-semibold text-emerald-600">
                            {item.accuracy}%
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono text-slate-500">
                            {item.errors}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-slate-400 text-[10px]">
                            {item.date}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Motivation card */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3">
              <Sparkles className="text-blue-500 shrink-0" size={18} />
              <p className="text-xs text-blue-900 font-medium">
                Note: Practicing for 10-15 minutes daily is the most effective way to improve your typing speed. Keep practicing to level up!
              </p>
            </div>

          </div>
        )}

      </main>

    </div>
  );
}
