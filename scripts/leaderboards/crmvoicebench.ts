import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// Table 2 names the speech recognizer and synthesizer for each LiveKit system.
// Section 4.1 identifies the ElevenLabs runs as the managed Realtime API.
// Section 4.3 reports independent timing runs for four systems. Their waits belong in a separate table.
const rows = [3, 4, 5, 7, 10, 12, 13, 15, 16, 18, 19];
export default publishedArxiv({
  benchmark: 'crmvoicebench',
  paper: '2612.23753',
  terms: 'The authors report these configurations and scores in Tables 2, 3 and 5 of their paper on arXiv.',
  headline: 'Task Success@1 counts cases in which the agent achieves every required outcome and respects every constraint. Each system has 160 cases. The authors used different judge versions across runs.',
  harnesses: 'system',
  aliases: { 'claude-haiku-4-5@20251001': 'claude-haiku-4-5' },
  stats: {
    business: { name: 'Business subgoals completed', unit: '%', better: 'higher', note: 'Each case with applicable subgoals has equal weight.' },
    policy: { name: 'Policy violation rate', unit: '%', better: 'lower', note: 'Cases with a violation as a share of cases with a policy requirement.' },
    communication: { name: 'Communication correctness', unit: '%', better: 'higher' },
    continuity: { name: 'Cross-call consistency', unit: '%', better: 'higher', note: 'The authors check the 48 cases that span multiple calls.' },
    speech: { name: 'Critical speech accuracy', unit: '%', better: 'higher', note: 'The number of applicable spoken items varies by system.' },
    speechCorrect: { name: 'Correct spoken items', unit: 'count' },
    speechItems: { name: 'Applicable spoken items', unit: 'count' },
    speechCases: { name: 'Cases with critical speech', unit: 'count' },
  },
  blocks: [{
    anchor: 'S5.T3', digest: 'e97b8f0d6b4234a77ac2', figureDigest: 'b5d8388e69b8034366b3',
    rows, model: 0, score: 1,
    names: {
      10: 'gpt-6-sol', 12: 'gemini-4-carbon', 13: 'gemini-3.8-flash',
      15: 'claude-opus-5-5', 16: 'claude-haiku-4-5@20251001',
    },
    harnessNames: {
      10: 'LiveKit', 12: 'LiveKit', 13: 'LiveKit', 15: 'LiveKit', 16: 'LiveKit',
      18: 'ElevenLabs Realtime API', 19: 'ElevenLabs Realtime API',
    },
    modelPools: {
      10: ['gpt-6-sol', 'gpt-transcribe', 'gpt-4o-mini-tts'],
      12: ['gemini-4-carbon', 'gemini-transcribe-1', 'gemini-3.8-flash-tts'],
      13: ['gemini-3.8-flash', 'gemini-transcribe-1', 'gemini-3.8-flash-lite-tts'],
      15: ['claude-opus-5-5', 'gpt-transcribe', 'gpt-4o-mini-tts'],
      16: ['claude-haiku-4-5@20251001', 'gpt-4o-mini-transcribe', 'gpt-4o-mini-tts'],
    },
    settings: {
      3: 'Judge V12, V13, V14, V15, V17', 4: 'Judge V27', 5: 'Judge V27',
      7: 'Judge V17, V18, V19, V20, V21', 10: 'Judge V27', 12: 'Judge V24',
      13: 'Judge V24, V26, V27', 15: 'Judge V27', 16: 'Judge V27',
      18: 'Judge V21, V22', 19: 'Judge V21',
    },
    metrics: { business: 2, policy: 3, communication: 4, continuity: 5, speech: 6 },
    supplements: [
      {
        anchor: 'S4.T2', digest: '408432334d0f0585412b', figureDigest: 'c8ae2fdf8ac674bad216',
        rows, model: 0, metrics: {},
      },
      {
        anchor: 'A1.T5', digest: '931d95aea1ffd2d6793f', figureDigest: '15e8dd90fca7a0bf820c',
        rows, model: 0, metrics: { speechCorrect: [2, 1, 'first'], speechItems: [2, 1, 'second'], speechCases: 3 },
      },
    ],
  }],
});
