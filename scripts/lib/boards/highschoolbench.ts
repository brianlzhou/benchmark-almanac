import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

type Exam = 'mcq' | 'oeq';
type Result = {
  id: string;
  model: string;
  detail: string;
  track: string;
  tuning: string;
  source: string;
  parameters_b: number | null;
  settings: Record<string, Record<string, unknown>>;
};
type Feed = {
  benchmark: Exam;
  protocol_version: string;
  dataset: { repo: string; revision: string; split: string; questions: { multimodal: number } };
  results: Result[];
};

function pct(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100)
    throw new Error('Invalid HighSchoolBench percentage');
  return value;
}

export async function highSchoolRows(url: string, exam: Exam): Promise<LeaderboardRow[]> {
  const feed = await fetchJson<Feed>(url);
  const mcq = exam === 'mcq';
  const revision = mcq ? '315f5b3ca0e6532a47b30e492e0f29b10d03b117' : '03e71029e848c1261981a59f156be4f9de25f881';
  if (feed.benchmark !== exam || feed.protocol_version !== 'highschoolbench-' + exam + '-v1' ||
      feed.dataset.repo !== 'SciKnowOrg/HighSchoolBench-' + exam.toUpperCase() ||
      feed.dataset.split !== 'test' || feed.dataset.revision !== revision ||
      feed.dataset.questions.multimodal !== (mcq ? 5519 : 2362))
    throw new Error('HighSchoolBench test or scoring protocol changed');

  const parts = mcq ? ['text', 'table', 'image'] : ['worked', 'description', 'multi_part', 'exact_short'];
  const rows: LeaderboardRow[] = [];
  const keys = new Set<string>();
  for (const result of feed.results) {
    // Six paper systems answered a smaller text-only subset.
    if (result.track === 'text-only') continue;
    if (result.track !== 'multimodal' || !['IT', 'R'].includes(result.tuning) || !result.model?.trim() || !result.id)
      throw new Error('Unknown HighSchoolBench entry');
    if (result.parameters_b !== null && !(typeof result.parameters_b === 'number' && result.parameters_b > 0))
      throw new Error('Invalid parameter count');

    const instruct = result.tuning === 'IT';
    let model = result.model.trim();
    // The paper abbreviates Gemma 4 and gives distinct Ministral 3 checkpoints the same label.
    if (result.source === 'paper' && /^Ministral-(3|8|14)B$/.test(model)) {
      if (result.detail !== model.replace('Ministral-', 'Ministral-3 ') + (instruct ? ', instruct mode' : ', reasoning mode'))
        throw new Error('Ambiguous Ministral version');
      // R denotes a separate checkpoint. A trailing “Reasoning” alone is parsed as an effort by the model resolver.
      model = result.detail.split(',')[0] + (instruct ? ' Instruct' : ' (R)');
    }
    if (result.source === 'paper' && model === 'Gemma-31B') {
      if (result.detail !== 'Gemma-4 31B') throw new Error('Ambiguous Gemma version');
      model = result.detail;
    }
    if (!Object.keys(result.settings).length) throw new Error('Missing shot setting');
    for (const [shot, value] of Object.entries(result.settings)) {
      if (!['zero-shot', '3-shot'].includes(shot)) throw new Error('Unknown shot setting');
      const setting = shot + (instruct ? ', instruction-tuned' : ', reasoning');
      const key = JSON.stringify([model, setting]);
      if (keys.has(key)) throw new Error('Duplicate HighSchoolBench result');
      keys.add(key);
      const score = pct(value[mcq ? 'accuracy' : 'overall']);
      const breakdown = value[mcq ? 'option_modality' : 'answer_form'] as Record<string, unknown>;
      if (!breakdown || Object.keys(breakdown).length !== parts.length) throw new Error('Changed test breakdown');
      const metrics = Object.fromEntries(parts.map(part => [part, pct(breakdown[part])]));
      rows.push({ model, setting, score, metrics, ...(result.parameters_b === null ? {} : { params: result.parameters_b }) });
    }
  }
  if (!rows.length) throw new Error('No full HighSchoolBench runs');
  return rows;
}
