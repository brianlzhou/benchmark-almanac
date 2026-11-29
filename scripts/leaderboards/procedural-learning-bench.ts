import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "kdcyberdude";
const SLUG = "procedurallearningbench";

const board: Leaderboard = {
  benchmark: "procedural-learning-bench",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "adaptiveSortRuleProcLearning": "Adaptive sort rule proc learning",
    "dialectMorphologyProcLearning": "Dialect morphology proc learning",
    "nimVariantProcLearning": "Nim variant proc learning",
    "packetFilterProcLearning": "Packet filter proc learning",
    "sqlReverseEngineeringProcLearning": "Sql reverse engineering proc learning",
    "stateMachinePasswordProcLearning": "State machine password proc learning",
    "opponentStrategyProcLearning": "Opponent strategy proc learning",
    "grammarInductionProcLearning": "Grammar induction proc learning",
    "booleanCircuitProcLearning": "Boolean circuit proc learning",
    "votingProtocolProcLearning": "Voting protocol proc learning",
    "lightsOutVariantProcLearning": "Lights out variant proc learning",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "adaptiveSortRuleProcLearning": { task: "adaptive_sort_rule_proc_learning", scale: 100 },
      "dialectMorphologyProcLearning": { task: "dialect_morphology_proc_learning", scale: 100 },
      "nimVariantProcLearning": { task: "nim_variant_proc_learning", scale: 100 },
      "packetFilterProcLearning": { task: "packet_filter_proc_learning", scale: 100 },
      "sqlReverseEngineeringProcLearning": { task: "sql_reverse_engineering_proc_learning", scale: 100 },
      "stateMachinePasswordProcLearning": { task: "state_machine_password_proc_learning", scale: 100 },
      "opponentStrategyProcLearning": { task: "opponent_strategy_proc_learning", scale: 100 },
      "grammarInductionProcLearning": { task: "grammar_induction_proc_learning", scale: 100 },
      "booleanCircuitProcLearning": { task: "boolean_circuit_proc_learning", scale: 100 },
      "votingProtocolProcLearning": { task: "voting_protocol_proc_learning", scale: 100 },
      "lightsOutVariantProcLearning": { task: "lights_out_variant_proc_learning", scale: 100 },
    }),
};
export default board;
