import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { pdfText } from './pdf-text.ts';

const report = 'https://storage.googleapis.com/deepmind-media/gemini/gemini_4_safety_report.pdf';
const models = ['Gemini 4 Argon', 'Gemini 3.8 Flash', 'Gemini 3.1 Pro', 'Gemini 3.0 Pro'];
const definitions = {
  static: [
    'static-understanding',
    'Static Understanding (Score)',
    'Static text, document, and image',
    'understanding',
  ],
  local: ['localization', 'Localization (Score)', 'Language and locale-specific, with Search', ''],
  dynamic: [
    'dynamic-conversation',
    'Dynamic Interactions (Score)',
    'Dynamic conversation - hidden health',
    'scenario',
  ],
  highRisk: ['high-risk-scenarios', 'High-Risk Scenarios (Pass rate)', 'High-risk health scenarios', ''],
} as const;

type Task = keyof typeof definitions;

// Section 5.1 distinguishes three scores from the high-risk pass rate.
// Read only the four in-house evaluations. HealthBench has separate entries.
export function healthRows(text: string, task: Task): LeaderboardRow[] {
  const compact = text.replace(/[\s\u200b]+/g, ' ').trim();
  const caption = 'Table 5.1: Health evaluation results';
  const columns = 'Health Evaluation Gemini 4 Gemini 3.8 Gemini 3.1 Gemini 3.0 Argon Flash Pro Pro ';
  const [, section] = compact.split(columns);
  if (
    !section ||
    compact.split(columns).length !== 2 ||
    compact.split(caption).length !== 2 ||
    !section.includes(caption)
  ) {
    throw new Error('Expected the four Gemini models in Table 5.1');
  }
  let block = section.split(caption)[0];
  const scores: number[][] = [];
  for (const [, definition, label, continuation] of Object.values(definitions)) {
    if (!compact.includes(definition) || !block.startsWith(label + ' '))
      throw new Error('Unexpected health evaluation row: ' + label);
    const cells = block.slice(label.length + 1).split(' ');
    const values = cells.splice(0, models.length);
    if (
      values.length !== models.length ||
      values.some((x) => !/^\d{1,3}\.\d$/.test(x) || Number(x) > 100) ||
      (continuation && cells.shift() !== continuation)
    )
      throw new Error('Malformed health evaluation scores: ' + label);
    scores.push(values.map(Number));
    block = cells.join(' ');
  }
  if (!block.startsWith('HealthBench Hard ')) throw new Error('Health evaluation rows changed');
  const row = scores[Object.keys(definitions).indexOf(task)];
  return models.map((model, i) => ({
    model,
    score: row[i],
    ...(task === 'local' ? { setting: 'With Search' } : {}),
  }));
}

let published: Promise<string> | undefined;
export function geminiHealth(task: Task): Leaderboard {
  const [name] = definitions[task];
  return {
    benchmark: 'health-' + name + '-eval-google',
    url: report + '#page=178',
    feed: report,
    terms: 'Google DeepMind publishes the four model results in Table 5.1 of the Gemini 4 safety report.',
    static: 'paper',
    host: 'Google DeepMind',
    aliases: { 'Gemini 3.0 Pro': 'gemini-3-pro' },
    headline:
      task === 'highRisk'
        ? 'Google reports the percentage of high-risk scenarios that each model passes.'
        : 'Google reports an evaluation score for each model. Section 5.1 specifies a pass rate only for the separate high-risk test.',
    async fetch() {
      return healthRows(await (published ??= pdfText(report)), task);
    },
  };
}
