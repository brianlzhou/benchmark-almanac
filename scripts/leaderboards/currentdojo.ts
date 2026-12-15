import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Figure 3 ranks complete runs by full success rate across 18 equally weighted tasks. Tables 2–5 give success and progress by task. Mobile tasks include retries within each goal.
const digest = '605d0814576b688c8919a0204161ec6fb8724988e2cbcabe87ac9d474317cb89';
const rows: LeaderboardRow[] = [
  {"model": "GPT-6.2 Astra", "score": 45.6, "metrics": {"progress": 70.5, "fixed1": 50.0, "fixed1Progress": 75.0, "fixed2": 50.0, "fixed2Progress": 75.0, "fixed3": 0.0, "fixed3Progress": 52.0, "fixed4": 30.0, "fixed4Progress": 50.0, "fixed5": 0.0, "fixed5Progress": 30.0, "fixed6": 30.0, "fixed6Progress": 52.5, "fixed7": 20.0, "fixed7Progress": 55.0, "fixed8": 20.0, "fixed8Progress": 62.5, "fixed": 25.0, "fixedProgress": 56.5, "mobile1": 100.0, "mobile1Progress": 100.0, "mobile2": 40.0, "mobile2Progress": 80.0, "mobile3": 80.0, "mobile3Progress": 95.0, "mobile4": 20.0, "mobile4Progress": 45.0, "mobile": 60.0, "mobileProgress": 80.0, "humanoid1": 80.0, "humanoid1Progress": 95.0, "humanoid2": 60.0, "humanoid2Progress": 92.0, "humanoid3": 40.0, "humanoid3Progress": 75.0, "humanoid": 60.0, "humanoidProgress": 87.3, "hands1": 80.0, "hands1Progress": 80.0, "hands2": 80.0, "hands2Progress": 80.0, "hands3": 40.0, "hands3Progress": 75.0, "hands": 66.7, "handsProgress": 78.3}},
  {"model": "Gemini 4 Neon", "score": 34.4, "metrics": {"progress": 57.8, "fixed1": 90.0, "fixed1Progress": 95.0, "fixed2": 60.0, "fixed2Progress": 80.0, "fixed3": 0.0, "fixed3Progress": 68.0, "fixed4": 50.0, "fixed4Progress": 57.5, "fixed5": 20.0, "fixed5Progress": 55.0, "fixed6": 20.0, "fixed6Progress": 45.0, "fixed7": 20.0, "fixed7Progress": 52.5, "fixed8": 40.0, "fixed8Progress": 62.5, "fixed": 37.5, "fixedProgress": 64.4, "mobile1": 100.0, "mobile1Progress": 100.0, "mobile2": 40.0, "mobile2Progress": 75.0, "mobile3": 40.0, "mobile3Progress": 70.0, "mobile4": 0.0, "mobile4Progress": 35.0, "mobile": 45.0, "mobileProgress": 70.0, "humanoid1": 0.0, "humanoid1Progress": 10.0, "humanoid2": 40.0, "humanoid2Progress": 64.0, "humanoid3": 0.0, "humanoid3Progress": 35.0, "humanoid": 13.3, "humanoidProgress": 36.3, "hands1": 60.0, "hands1Progress": 60.0, "hands2": 0.0, "hands2Progress": 20.0, "hands3": 40.0, "hands3Progress": 55.0, "hands": 33.3, "handsProgress": 45.0}},
  {"model": "Claude Fable 5.2", "score": 27.2, "metrics": {"progress": 50.9, "fixed1": 80.0, "fixed1Progress": 90.0, "fixed2": 70.0, "fixed2Progress": 85.0, "fixed3": 10.0, "fixed3Progress": 51.0, "fixed4": 20.0, "fixed4Progress": 37.5, "fixed5": 0.0, "fixed5Progress": 30.0, "fixed6": 10.0, "fixed6Progress": 50.0, "fixed7": 0.0, "fixed7Progress": 37.5, "fixed8": 20.0, "fixed8Progress": 20.0, "fixed": 26.3, "fixedProgress": 50.1, "mobile1": 100.0, "mobile1Progress": 100.0, "mobile2": 40.0, "mobile2Progress": 80.0, "mobile3": 40.0, "mobile3Progress": 45.0, "mobile4": 20.0, "mobile4Progress": 70.0, "mobile": 50.0, "mobileProgress": 73.8, "humanoid1": 0.0, "humanoid1Progress": 5.0, "humanoid2": 20.0, "humanoid2Progress": 56.0, "humanoid3": 0.0, "humanoid3Progress": 25.0, "humanoid": 6.7, "humanoidProgress": 28.7, "hands1": 40.0, "hands1Progress": 70.0, "hands2": 20.0, "hands2Progress": 40.0, "hands3": 0.0, "hands3Progress": 25.0, "hands": 20.0, "handsProgress": 45.0}},
];

const board: Leaderboard = {
  "benchmark": "currentdojo",
  "url": "https://arxiv.org/pdf/2612.19531",
  "feed": "https://arxiv.org/pdf/2612.19531",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Figure 3 ranks complete runs by full success rate across 18 equally weighted tasks. Tables 2–5 give success and progress by task. Mobile tasks include retries within each goal.",
  "parts": {
    "fixed": {
      "group": "Platform",
      "name": "Fixed-base bimanual"
    },
    "fixed1": {
      "name": "Bowl stacking",
      "group": "Fixed-base bimanual"
    },
    "fixed2": {
      "name": "Button pressing",
      "group": "Fixed-base bimanual"
    },
    "fixed3": {
      "name": "Pack-and-pour",
      "group": "Fixed-base bimanual"
    },
    "fixed4": {
      "name": "Towel folding",
      "group": "Fixed-base bimanual"
    },
    "fixed5": {
      "name": "Toaster loading",
      "group": "Fixed-base bimanual"
    },
    "fixed6": {
      "name": "Xylophone sequence",
      "group": "Fixed-base bimanual"
    },
    "fixed7": {
      "name": "Triangle drawing",
      "group": "Fixed-base bimanual"
    },
    "fixed8": {
      "name": "Color memory",
      "group": "Fixed-base bimanual"
    },
    "mobile": {
      "group": "Platform",
      "name": "Mobile bimanual"
    },
    "mobile1": {
      "name": "Panda search",
      "group": "Mobile bimanual"
    },
    "mobile2": {
      "name": "Cabinet wiping",
      "group": "Mobile bimanual"
    },
    "mobile3": {
      "name": "Apple transfer",
      "group": "Mobile bimanual"
    },
    "mobile4": {
      "name": "Shark delivery",
      "group": "Mobile bimanual"
    },
    "humanoid": {
      "group": "Platform",
      "name": "Whole-body humanoid"
    },
    "humanoid1": {
      "name": "Paper to bin",
      "group": "Whole-body humanoid"
    },
    "humanoid2": {
      "name": "Towel to washer",
      "group": "Whole-body humanoid"
    },
    "humanoid3": {
      "name": "Obstacle crossing",
      "group": "Whole-body humanoid"
    },
    "hands": {
      "group": "Platform",
      "name": "Dexterous hands"
    },
    "hands1": {
      "name": "Upright bottle",
      "group": "Dexterous hands"
    },
    "hands2": {
      "name": "Pen insertion",
      "group": "Dexterous hands"
    },
    "hands3": {
      "name": "Screw in bulb",
      "group": "Dexterous hands"
    }
  },
  "stats": {
    "progress": {
      "name": "Mean task progress",
      "unit": "%",
      "better": "higher"
    },
    "fixedProgress": {
      "name": "Fixed-base bimanual mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed1Progress": {
      "name": "Bowl stacking mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed2Progress": {
      "name": "Button pressing mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed3Progress": {
      "name": "Pack-and-pour mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed4Progress": {
      "name": "Towel folding mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed5Progress": {
      "name": "Toaster loading mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed6Progress": {
      "name": "Xylophone sequence mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed7Progress": {
      "name": "Triangle drawing mean progress",
      "unit": "%",
      "better": "higher"
    },
    "fixed8Progress": {
      "name": "Color memory mean progress",
      "unit": "%",
      "better": "higher"
    },
    "mobileProgress": {
      "name": "Mobile bimanual mean progress",
      "unit": "%",
      "better": "higher"
    },
    "mobile1Progress": {
      "name": "Panda search mean progress",
      "unit": "%",
      "better": "higher"
    },
    "mobile2Progress": {
      "name": "Cabinet wiping mean progress",
      "unit": "%",
      "better": "higher"
    },
    "mobile3Progress": {
      "name": "Apple transfer mean progress",
      "unit": "%",
      "better": "higher"
    },
    "mobile4Progress": {
      "name": "Shark delivery mean progress",
      "unit": "%",
      "better": "higher"
    },
    "humanoidProgress": {
      "name": "Whole-body humanoid mean progress",
      "unit": "%",
      "better": "higher"
    },
    "humanoid1Progress": {
      "name": "Paper to bin mean progress",
      "unit": "%",
      "better": "higher"
    },
    "humanoid2Progress": {
      "name": "Towel to washer mean progress",
      "unit": "%",
      "better": "higher"
    },
    "humanoid3Progress": {
      "name": "Obstacle crossing mean progress",
      "unit": "%",
      "better": "higher"
    },
    "handsProgress": {
      "name": "Dexterous hands mean progress",
      "unit": "%",
      "better": "higher"
    },
    "hands1Progress": {
      "name": "Upright bottle mean progress",
      "unit": "%",
      "better": "higher"
    },
    "hands2Progress": {
      "name": "Pen insertion mean progress",
      "unit": "%",
      "better": "higher"
    },
    "hands3Progress": {
      "name": "Screw in bulb mean progress",
      "unit": "%",
      "better": "higher"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
