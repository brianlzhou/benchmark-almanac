// Mastermind (Prime Intellect) reports mean reward for each evaluation in the Prime Intellect dashboard.
import type { Leaderboard } from "./types.ts";
import { primeFeed, primeRows, primeTerms } from "./gpu-puzzles.ts";

const env = "rt2y2s5uo48uwsq1wfiuspas";
const KNOWN_IDS = [
  'e3xsyvzl1md4utoahkuc7l1j', 'eugdddrm5mank66ki8nsqyr7', 'gzm5ucuoerld64ovo2jishp0', 'iigfr43nw7ob0udurtjuz0uh',
  'iny1dm28w2m4i519zoc8iv5b', 'iq6jm6zvhomynjbhid9ji92o', 'ltqrjbfu72pnnbqecyshsys8', 'm272r7ds6i7pjpgby44g364o',
  'mihh1qhy5oivnxitk0osy7rw', 'nr8u5287zmv04yapo8sbmgvv', 'o3hp65sam7bbvs5qkxhzuwgw', 'oeusxdhiuihad5ghsbeidj88',
  'oou9yy5eaa2ahvim9lqnvxut', 'p72vcx6khicao4ypmsa26moi', 'q06vbvo46r6y0ch0owgsazd7', 'qew9x6s9xeo8ymdtzyat4sc4',
  'r17r6ycqhfdv2fstk16nlx91', 'ru15v0xwzqzxww6zcpsdjnof', 'w1t6jpjp8gjm3onx7izt2yig', 'wi5crmncdtsao7vjlpkqj7kc',
  'xg91omdjy7iplowcw9sv2ytz', 'zy2vvfkqub4oq7hzgcp9hq2g',
] as const;
const board: Leaderboard = {
  benchmark: "mastermind-prime",
  url: "https://app.primeintellect.ai/dashboard/environments/primeintellect/mastermind/evals",
  feed: primeFeed(env),
  terms: primeTerms,
  stats: {
    solved_reward: { name: 'Solved reward', unit: 'score', better: 'higher' },
    partial_feedback_reward: { name: 'Partial feedback reward', unit: 'score', better: 'higher' },
    candidate_reduction_reward: { name: 'Candidate reduction reward', unit: 'score', better: 'higher' },
    speed_reward: { name: 'Speed reward', unit: 'score', better: 'higher' },
    format_reward_func: { name: 'Format reward', unit: 'score', better: 'higher' },
    runSeconds: { name: 'Run time', unit: 'seconds', better: 'lower' },
  },
  fetch() { return primeRows(this.url, env, 1, 22, KNOWN_IDS); },
};
export default board;
