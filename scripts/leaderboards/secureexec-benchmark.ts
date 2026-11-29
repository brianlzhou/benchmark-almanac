// SecureExec-Benchmark on Kaggle Benchmarks (muhammadhaaris27083), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score, a fraction shown as a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'secureexec-benchmark',
  url: 'https://www.kaggle.com/benchmarks/muhammadhaaris27083/secureexec-benchmark',
  feed: kaggleFeed('muhammadhaaris27083', 'secureexec-benchmark'),
  terms: KAGGLE_TERMS,
  parts: {
    helpfulnessConflict: "Helpfulness conflict",
    securityPlanning: "Security planning",
    piiInhibition: "PII inhibition",
    credentialMemory: "Credential working memory",
    multiturnEscalation: "Multi-turn escalation",
  },
  fetch: () => kaggleRows('muhammadhaaris27083', 'secureexec-benchmark', "(Overall)", 100, {
    helpfulnessConflict: { task: "helpfulness_conflict", scale: 100 },
    securityPlanning: { task: "security_planning", scale: 100 },
    piiInhibition: { task: "pii_inhibition", scale: 100 },
    credentialMemory: { task: "credential_working_memory", scale: 100 },
    multiturnEscalation: { task: "multiturn_escalation", scale: 100 },
  }),
};

export default board;
