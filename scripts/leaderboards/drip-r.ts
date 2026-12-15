// DRIP-R evaluates retail customer-service agents under ambiguous return policies via full-duplex dialogue simulation.
// Table 10 reports 1-to-5 judge scores across Policy Adherence, Dialogue Quality, Behavioral Alignment, Interest
// Alignment, and Task-Resolution Adherence for 4 LLMs (Table 15 specifies exact open-weight model IDs).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.522.pdf';

const MODELS = ['GPT-4.1', 'GPT-5', 'Qwen3.6-35B-A3B', 'gpt-oss-120b'] as const;

const METRIC_PATTERNS: [string, RegExp][] = [
  ['policyConv', /^Policy Support \(Conversation\):/],
  ['policyRes', /^Policy Support \(Resolution\):/],
  ['policyTurn', /^Policy Support \(Per-Turn\):/],
  ['verbosity', /^Verbosity:/],
  ['consistency', /^Consistency Drift \(Agent\):/],
  ['resolutionOriented', /^Resolution-Oriented Responses:/],
  ['agentBehavioralAlignment', /^Agent Behavioral Alignment:/],
  ['customerBehavioralAlignment', /^Customer Behavioral Alignment:/],
  ['companyInterestAlignment', /^Company Interest Alignment:/],
  ['customerGoalAlignment', /^Customer Goal Alignment:/],
  ['taskResolution', /^Outcome Addresses Customer Reason:/],
];

const board: Leaderboard = {
  benchmark: 'drip-r',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.522/',
  feed: FEED,
  terms: 'Tables 10 and 15 from the DRIP-R Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 10 reports four core agent evaluation dimensions on a 1 to 5 scale without a composite, so the headline is the unweighted mean of Policy Adherence, Dialogue Quality, Agent Behavioral Alignment, and Task-Resolution Adherence.',
  parts: {
    policyAdherence: {
      name: 'Policy Adherence',
      unit: 'score',
      note: 'Unweighted mean of Conversation, Resolution, and Per-Turn Policy Support scores (1 to 5).',
    },
    dialogueQuality: {
      name: 'Dialogue Quality',
      unit: 'score',
      note: 'Unweighted mean of Verbosity, Agent Consistency, and Resolution-Oriented Responses (1 to 5).',
    },
    agentBehavioralAlignment: {
      name: 'Agent Behavioral Alignment',
      unit: 'score',
    },
    taskResolution: {
      name: 'Task-Resolution Adherence',
      unit: 'score',
    },
  },
  stats: {
    policyConv: { name: 'Policy Support (Conversation)', unit: 'score', better: 'higher' },
    policyRes: { name: 'Policy Support (Resolution)', unit: 'score', better: 'higher' },
    policyTurn: { name: 'Policy Support (Per-Turn)', unit: 'score', better: 'higher' },
    verbosity: { name: 'Verbosity', unit: 'score', better: 'higher' },
    consistency: { name: 'Agent Consistency', unit: 'score', better: 'higher' },
    resolutionOriented: { name: 'Resolution-Oriented Responses', unit: 'score', better: 'higher' },
    companyInterestAlignment: { name: 'Company Interest Alignment', unit: 'score' },
    customerGoalAlignment: { name: 'Customer Goal Alignment', unit: 'score', better: 'higher' },
    customerBehavioralAlignment: { name: 'Customer Behavioral Alignment', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Metric and definition\s+GPT-4\.1\s+GPT-5\s+Qwen-3\.6\s+GPT-OSS/,
      /Table 10:\s*Evaluation of model performance/,
      5000,
    );
    const extracted = new Map<string, number[]>();
    for (const line of sec.split(/\r?\n/)) {
      const trimmed = line.trim();
      for (const [key, re] of METRIC_PATTERNS) {
        if (!re.test(trimmed)) continue;
        const m = trimmed.match(/(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
        if (m) extracted.set(key, m.slice(1).map(Number));
      }
    }
    if (extracted.size !== METRIC_PATTERNS.length) {
      throw new Error(`drip-r: expected ${METRIC_PATTERNS.length} metric rows, got ${extracted.size}`);
    }
    const rows: LeaderboardRow[] = MODELS.map((model, i) => {
      const get = (k: string) => extracted.get(k)![i];
      const policyAdherence = round((get('policyConv') + get('policyRes') + get('policyTurn')) / 3, 4);
      const dialogueQuality = round((get('verbosity') + get('consistency') + get('resolutionOriented')) / 3, 4);
      const agentBehavioralAlignment = get('agentBehavioralAlignment');
      const taskResolution = get('taskResolution');
      return {
        model,
        score: round((policyAdherence + dialogueQuality + agentBehavioralAlignment + taskResolution) / 4, 4),
        metrics: {
          policyAdherence,
          dialogueQuality,
          agentBehavioralAlignment,
          taskResolution,
          policyConv: get('policyConv'),
          policyRes: get('policyRes'),
          policyTurn: get('policyTurn'),
          verbosity: get('verbosity'),
          consistency: get('consistency'),
          resolutionOriented: get('resolutionOriented'),
          companyInterestAlignment: get('companyInterestAlignment'),
          customerGoalAlignment: get('customerGoalAlignment'),
          customerBehavioralAlignment: get('customerBehavioralAlignment'),
        },
      };
    });
    return rows;
  },
};

export default board;
