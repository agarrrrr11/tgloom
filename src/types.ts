export interface Score {
  id: string;
  name: string;
  wpm: number;
  accuracy: number;
  errors: number;
  vehicle: string;
  date: string;
}

export interface Player {
  id: string;
  name: string;
  vehicle: string;
  progress: number;
  wpm: number;
  errors: number;
  isReady: boolean;
  isCompleted: boolean;
  completedTime?: number;
}

export interface Room {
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

export type VehicleType = "car" | "rocket" | "horse";

export const VEHICLES: Record<VehicleType, { label: string; icon: string; speedClass: string }> = {
  car: { label: "Car 🚗", icon: "🚗", speedClass: "transition-all duration-300 ease-out" },
  rocket: { label: "Rocket 🚀", icon: "🚀", speedClass: "transition-all duration-300 ease-out" },
  horse: { label: "Horse 🐎", icon: "🐎", speedClass: "transition-all duration-300 ease-out" },
};
