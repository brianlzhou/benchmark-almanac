import { jsonAt, nextFlight, tables } from '../html.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

export const chessSite = 'https://www.chess-bench.com';
export const tactics = { mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', fork: 'Fork', pin: 'Pin', hangingPiece: 'Hanging piece' };
type Track = keyof typeof tactics;
type Puzzle = { id: string; level: Track; ratingBucket: string };
type Run = {
  id: string; name: string; updatedAt: string; score: number; marks: string;
  breakdown: Record<Track, number>;
  runConfig: { reasoningEffort: string; maxTokens: number; temperature: number | null; revealTheme: boolean };
  summary: {
    total: number; correct: number; accuracy: number; totalCost: number;
    totalPromptTokens: number; totalCompletionTokens: number; totalReasoningTokens: number;
    avgLatencyMs: number; avgCompletionTokens: number;
  };
};
type Results = { datasetId: string; puzzles: Puzzle[]; models: Run[]; runCount: number };

function check(value: unknown, field: string): asserts value {
  if (!value) throw new Error('ChessBench v2 changed ' + field);
}

// The publisher uses the same harness version for an earlier, easier collection.
// The dataset ID and the 15 groups below distinguish the current 150 puzzles.
function groups(puzzles: Puzzle[]) {
  check(puzzles.length === 150 && puzzles.every(p => p.id && typeof p.id === 'string') && new Set(puzzles.map(p => p.id)).size === 150, 'puzzles');
  return (Object.keys(tactics) as Track[]).map(level => {
    const indices = puzzles.flatMap((p, i) => p.level === level ? [i] : []);
    for (const band of ['1200-1600', '1600-2000', '2000-2400']) {
      check(indices.filter(i => puzzles[i].ratingBucket === band).length === 10, 'rating bands');
    }
    check(indices.length === 30, 'tactic count');
    return { level, indices };
  });
}

export function chessRows(html: string): LeaderboardRow[] {
  const flight = nextFlight(html);
  const field = '"results":';
  const at = flight.indexOf(field);
  check(at >= 0 && at === flight.lastIndexOf(field), 'results payload');
  const data = jsonAt<Results>(flight, at + field.length);
  check(data.datasetId === 'lichess-089f2c83df37', 'dataset');
  const byTactic = groups(data.puzzles);
  const rows = tables(html).filter(t => t[0]?.[0]?.text === '# Model');
  check(rows.length === 1, 'standings');
  const [header, ...body] = rows[0];
  check(header.map(c => c.text).join('|') === '# Model|Accuracy|Mate in 1|Mate in 2|Fork|Pin|Hanging|Cost|Tokens', 'columns');
  check(data.runCount === body.length && data.models.length === body.length && body.length > 0, 'run count');
  // The table breaks ties differently from the underlying results array.
  const visible = new Map(body.map(cells => [cells[0].text.replace(/^Overall rank \d+ /, ''), cells]));
  check(visible.size === body.length, 'duplicate row');
  const seen = new Set<string>();
  const percent = (n: number, count: number) => Number((n / count * 100).toFixed(1));
  return data.models.map(r => {
    const { reasoningEffort: effort, maxTokens, temperature, revealTheme } = r.runConfig;
    const suffix = ' [' + effort + ']';
    check(/^(low|medium|high)$/.test(effort) && r.name.endsWith(suffix) && r.id.endsWith('-' + effort), 'effort');
    check(revealTheme === true && temperature === null && Number.isSafeInteger(maxTokens) && maxTokens > 0, 'settings');
    const name = r.name.slice(0, -suffix.length);
    const model = r.id.slice(0, -effort.length - 1);
    const display = model === 'mistralai/mistral-large-4-1t-a52b' ? 'Mistral Large 4' :
      model === 'nvidia/nemotron-3-ultra-550b-a55b:free' ? 'Nemotron 3 Ultra 550B' : model.split('/')[1];
    const normalize = (s: string) => s.toLowerCase().replace(/[-. ]/g, '');
    check(/^[a-z0-9-]+\/[a-z0-9.:-]+$/.test(model) && display && normalize(display) === normalize(name), 'model name');
    const label = name + ' ' + effort;
    const cells = visible.get(label);
    check(cells?.length === 9 && visible.delete(label) && !seen.has(r.id), 'identity');
    seen.add(r.id);
    const link = cells[0].html.match(/href="(\/models\/[a-z0-9.-]+)"/)?.[1];
    check(link && new Date(r.updatedAt).toISOString() === r.updatedAt, 'run link or date');
    const s = r.summary;
    check(s.total === 150 && /^[01]{150}$/.test(r.marks) && s.correct === r.marks.split('1').length - 1, 'outcomes');
    check(s.accuracy === s.correct / s.total && r.score === percent(s.correct, s.total), 'accuracy');
    check(Object.keys(r.breakdown).length === byTactic.length, 'tactics');
    for (const { level, indices } of byTactic) {
      const solved = indices.filter(i => r.marks[i] === '1').length;
      check(r.breakdown[level] === percent(solved, indices.length), level);
    }
    const percentages = [r.score, ...byTactic.map(g => r.breakdown[g.level])];
    check(percentages.every((v, i) => cells[i + 1].text.replace(/\s/g, '') === v.toFixed(1) + '%'), 'published scores');
    check([s.totalPromptTokens, s.totalCompletionTokens, s.totalReasoningTokens].every(n => Number.isSafeInteger(n) && n >= 0)
      && s.avgCompletionTokens === s.totalCompletionTokens / s.total
      && cells[8].text === (s.totalPromptTokens + s.totalCompletionTokens).toLocaleString('en-US'), 'tokens');
    check(Number.isFinite(s.avgLatencyMs) && s.avgLatencyMs >= 0 && Number.isFinite(s.totalCost) &&
      s.totalCost >= 0 && cells[7].text === '$' + s.totalCost.toFixed(2), 'usage');
    return {
      model, setting: effort + ' reasoning, ' + maxTokens.toLocaleString('en-US') + ' tokens per turn',
      date: r.updatedAt.slice(0, 10), link: chessSite + link, score: r.score,
      // Zeroes remain in the published total. They do not establish a free model price.
      cost: s.totalCost || undefined, tokens: s.avgCompletionTokens, preserveSourceNumbers: true, preserveCostPrecision: true,
      metrics: { ...r.breakdown, solved: s.correct, totalCost: s.totalCost, prompt: s.totalPromptTokens,
        completion: s.totalCompletionTokens, reasoning: s.totalReasoningTokens, avgOutput: s.avgCompletionTokens,
        latency: s.avgLatencyMs, limit: maxTokens },
    };
  });
}
