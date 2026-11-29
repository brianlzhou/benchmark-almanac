import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "xunyiljg";
const SLUG = "agentark-bench";

const board: Leaderboard = {
  benchmark: "agentark-bench",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "agentarkMarbleStop": "Agentark-marble-stop",
    "agentarkPushbox": "Agentark-pushbox",
    "agentarkSnake": "Agentark-snake",
    "agentarkStarterRouteJump3d": "Agentark-starter-route-jump3d",
    "agentarkColorFovCount": "Agentark-color-fov-count",
    "agentarkObjectRotationMatch": "Agentark-object-rotation-match",
    "agentarkDelayTrain": "Agentark-delay-train",
    "agentarkGoldMiner2d": "Agentark-gold-miner2d",
    "agentarkFishingJoy2d": "Agentark-fishing-joy2d",
    "agentarkZigzagPillarJump3d": "Agentark-zigzag-pillar-jump3d",
    "agentarkStickBridgeEstimate2d": "Agentark-stick-bridge-estimate2d",
    "agentarkTetrisHard": "Agentark-tetris-hard",
    "agentarkTetris": "Agentark-tetris",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "agentarkMarbleStop": { task: "agentark-marble-stop", scale: 1 },
      "agentarkPushbox": { task: "agentark-pushbox", scale: 1 },
      "agentarkSnake": { task: "agentark-snake", scale: 1 },
      "agentarkStarterRouteJump3d": { task: "agentark-starter-route-jump3d", scale: 1 },
      "agentarkColorFovCount": { task: "agentark-color-fov-count", scale: 1 },
      "agentarkObjectRotationMatch": { task: "agentark-object-rotation-match", scale: 1 },
      "agentarkDelayTrain": { task: "agentark-delay-train", scale: 1 },
      "agentarkGoldMiner2d": { task: "agentark-gold-miner2d", scale: 1 },
      "agentarkFishingJoy2d": { task: "agentark-fishing-joy2d", scale: 1 },
      "agentarkZigzagPillarJump3d": { task: "agentark-zigzag-pillar-jump3d", scale: 1 },
      "agentarkStickBridgeEstimate2d": { task: "agentark-stick-bridge-estimate2d", scale: 1 },
      "agentarkTetrisHard": { task: "agentark-tetris-hard", scale: 1 },
      "agentarkTetris": { task: "agentark-tetris", scale: 1 },
    }),
};
export default board;
