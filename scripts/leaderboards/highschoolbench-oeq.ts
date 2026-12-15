import type { Leaderboard } from './types.ts';
import { highSchoolRows } from '../lib/boards/highschoolbench.ts';

const board: Leaderboard = {
  "benchmark": "highschoolbench-oeq",
  "url": "https://huggingface.co/spaces/SciKnowOrg/HighSchoolBench-OEQ-Leaderboard",
  "feed": "https://huggingface.co/spaces/SciKnowOrg/HighSchoolBench-OEQ-Leaderboard/raw/main/data/leaderboard.json",
  "terms": "SciKnowOrg publishes the leaderboard JSON in its public MIT-licensed Hugging Face Space.",
  "headline": "The board averages the applicable metrics for each of 2,362 questions, then averages those scores. Each answer format shows its own main metric by subject. The reader excludes the smaller text-only track.",
  "parts": {
    "worked": {
      "name": "Worked solution, final answer match",
      "group": "Answer format"
    },
    "description": {
      "name": "Description, METEOR",
      "group": "Answer format"
    },
    "multi_part": {
      "name": "Multi-part, component correctness",
      "group": "Answer format"
    },
    "exact_short": {
      "name": "Short answer, exact match",
      "group": "Answer format"
    }
  },
  "aliases": {
    "Ministral-3 3B (R)": "ministral-3-3b-reasoning",
    "Ministral-3 14B (R)": "ministral-3-14b",
    "Qwen3-Omni-30B": "qwen3-omni-30b-a3b",
    "Qwen3.5-122B": "qwen3-5-122b-a10b",
    "Qwen3.5-397B": "qwen3-5-397b-a17b",
    "Mistral-3.5-128B": "mistral-medium-3-5",
    "Gemma-4 31B": "gemma-4-31b-it"
  },
  fetch: () => highSchoolRows(board.feed, 'oeq'),
};

export default board;
